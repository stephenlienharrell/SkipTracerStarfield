// WP-002 clause (plan/03 group): "the dev setup matches `plan/03` §3.1 and §3.3: the profiles exist with
// `lockedorder.txt`, local saves and local INIs, and "Starfield (dev)" points at `Starfield.exe` (runnable on
// evidence files: a listing of the dev folder and each profile's `plugins.txt`, INI and executables)".
// Targets are parsed from tests/gates/WP-002/plan03-3.1-3.3.md: the layout block (folders, files, profiles), the
// StarfieldCustom.ini block, the SkTr-fresh rule and the three MO2 executable entries.
// Evidence: dev-listing.txt, dev-config/ModOrganizer.ini, dev-config/profiles/<profile>/{plugins.txt,
// lockedorder.txt, settings.ini, modlist.txt, StarfieldCustom.ini} (byte copies of the MO2 files).
//   node tools/gates/wp-002/check-dev-setup.mjs [--evidence DIR] [--must-flag CODE]     prints DEV SETUP MATCHES 3.1 3.3
import { readFileSync } from "node:fs";
import path from "node:path";
import { devLayout, devRoot, listingHas, mo2Dir, mo2Executables, parseIni, qsValue, run, snapshotText, stockGame, winKey } from "./lib.mjs";

const W = path.win32;

function section33() {
  const t = snapshotText("plan03-3.1-3.3.md");
  const ini = /`StarfieldCustom\.ini` \(dev profiles only\):\n\s*```\n([\s\S]*?)\n\s*```/.exec(t);
  if (!ini) throw new Error("plan03-3.1-3.3.md: StarfieldCustom.ini block missing");
  const block = parseIni(ini[1].split("\n").map((l) => l.trim()).join("\n"));
  const perRun = /`(\w+)` is set per run/.exec(t)?.[1]?.toLowerCase();
  const fresh = /`(SkTr-fresh)` gets a `StarfieldCustom\.ini` holding only the (\w+) `\[(\w+)\]` lines/.exec(t);
  if (!fresh) throw new Error("plan03-3.1-3.3.md: SkTr-fresh INI rule missing");
  const exe = {
    game: /An MO2 executable entry "([^"]+)" pointing at `([^`]+)` \(never `([^`]+)`\)/.exec(t),
    xedit: /"(SF1Edit \(dev\))" with `-D:"([^"]+)"` and `-P:"([^"]+)"`/.exec(t),
    ck: /An MO2 executable entry "(Creation Kit \(dev\))": `([^`]+)`, Steam AppID override (\d+)/.exec(t),
  };
  for (const [k, v] of Object.entries(exe)) if (!v) throw new Error(`plan03-3.1-3.3.md: executable rule ${k} missing`);
  return { block, perRun, fresh: { name: fresh[1], section: fresh[3].toLowerCase() }, exe };
}

run("DEV SETUP MATCHES 3.1 3.3", ({ ev, flag }) => {
  const dev = ev.listing("dev-listing.txt");
  if (winKey(dev.root) !== winKey(devRoot())) flag("E_LISTING", `dev-listing.txt lists ${dev.root}, not ${devRoot()}`);
  const { items, profiles } = devLayout();
  for (const it of items) {
    const e = listingHas(dev, W.join(devRoot(), it.rel));
    if (!e) flag("E_LAYOUT", `${it.rel} (plan/03 §3.1) is missing from the dev folder`);
    else if ((e.type === "D") !== it.isDir) flag("E_LAYOUT", `${it.rel} should be a ${it.isDir ? "folder" : "file"}`);
  }
  if (!listingHas(dev, W.join(mo2Dir(), "portable.txt"))) flag("E_LAYOUT", "MO2\\portable.txt missing: the dev MO2 is not a portable instance");
  const s33 = section33();
  const mo2ini = parseIni(ev.text("dev-config/ModOrganizer.ini"));
  const gen = mo2ini.get("general") ?? new Map();
  if ((gen.get("gamename") ?? "").toLowerCase() !== "starfield") flag("E_MO2", "ModOrganizer.ini gameName is not Starfield");
  if (winKey(qsValue(gen.get("gamepath"))) !== winKey(stockGame())) flag("E_MO2", `ModOrganizer.ini gamePath ${qsValue(gen.get("gamepath"))} is not ${stockGame()}`);

  for (const p of profiles) {
    const base = `dev-config/profiles/${p.name}`;
    const inListing = listingHas(dev, W.join(mo2Dir(), "profiles", p.name));
    if (!inListing) { if (!p.optional) flag("E_PROFILE", `profile ${p.name} missing from MO2\\profiles`); continue; }
    for (const f of ["plugins.txt", "lockedorder.txt", "settings.ini", "modlist.txt"]) {
      if (!ev.has(`${base}/${f}`)) { flag("E_PROFILE", `${p.name}: ${f} not in dev-config (copy it from the profile)`); continue; }
      if (!listingHas(dev, W.join(mo2Dir(), "profiles", p.name, f))) flag("E_PROFILE", `${p.name}: ${f} is not in the profile folder (dev-listing.txt)`);
    }
    if (!ev.has(`${base}/plugins.txt`) || !ev.has(`${base}/settings.ini`)) continue;
    const st = parseIni(ev.text(`${base}/settings.ini`)).get("general") ?? new Map();
    if (st.get("localsaves") !== "true") flag("E_LOCAL", `${p.name}: settings.ini LocalSaves is not true`);
    if (st.get("localsettings") !== "true") flag("E_LOCAL", `${p.name}: settings.ini LocalSettings is not true`);
    // lockedorder.txt for every enabled plugin; profile files with CRLF (plan/03 §2 rule 5, §3.3).
    const plugins = ev.text(`${base}/plugins.txt`).split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    const enabled = plugins.filter((l) => l.startsWith("*")).map((l) => l.slice(1).toLowerCase());
    if (!enabled.length) flag("E_PLUGINS", `${p.name}: plugins.txt enables no plugin`);
    if (ev.has(`${base}/lockedorder.txt`)) {
      const locked = new Set(ev.text(`${base}/lockedorder.txt`).split("\n").map((l) => l.split("|")[0].trim().toLowerCase()).filter(Boolean));
      for (const e of enabled) if (!locked.has(e)) flag("E_LOCKED", `${p.name}: ${e} is enabled but not in lockedorder.txt`);
      for (const f of ["plugins.txt", "lockedorder.txt"]) {
        const raw = readFileSync(ev.path(`${base}/${f}`)).toString("latin1").replace(/\u0000/g, "");
        if (/[^\r]\n/.test(raw) || /^\n/.test(raw)) flag("E_CRLF", `${p.name}: ${f} has LF-only line ends (plan/03 §2 rule 5: CRLF)`);
      }
    }
    // SkipTracer-work is enabled in SkTr-ck only (§3.1).
    const mods = ev.text(`${base}/modlist.txt`).split("\n").map((l) => l.trim());
    const workOn = mods.some((l) => l.toLowerCase() === "+skiptracer-work");
    if (p.name === "SkTr-ck" ? !workOn : workOn) flag("E_WORK_MOD", `${p.name}: SkipTracer-work is ${workOn ? "enabled" : "not enabled"} (§3.1: enabled in SkTr-ck only)`);
    // StarfieldCustom.ini: the §3.3 block in the dev profiles that run the game; only the [Papyrus] lines in SkTr-fresh.
    if (p.name === "SkTr-ck") continue;
    const sci = `${base}/StarfieldCustom.ini`;
    if (!ev.has(sci)) { flag("E_INI", `${p.name}: StarfieldCustom.ini not in dev-config`); continue; }
    const have = parseIni(ev.text(sci));
    const want = new Map([...s33.block].filter(([sec]) => (p.name === s33.fresh.name ? sec === s33.fresh.section : sec !== "")));
    for (const [sec, keys] of want) {
      for (const [k, v] of keys) {
        if (k === s33.perRun) continue;
        if (have.get(sec)?.get(k) !== v) flag("E_INI", `${p.name}: StarfieldCustom.ini [${sec}] ${k} is "${have.get(sec)?.get(k) ?? "missing"}", §3.3 says ${v}`);
      }
    }
    if (p.name === s33.fresh.name) {
      for (const [sec, keys] of have) for (const k of keys.keys()) if (!want.get(sec)?.has(k)) flag("E_INI", `${p.name}: StarfieldCustom.ini holds [${sec}] ${k}; §3.3 allows only the ${s33.fresh.section} lines`);
    }
  }

  const exes = mo2Executables(mo2ini).map((x) => ({ ...x, title: qsValue(x.title), binary: qsValue(x.binary), arguments: qsValue(x.arguments), steamappid: qsValue(x.steamAppID ?? x.steamappid) }));
  const byTitle = (t) => exes.find((x) => x.title === t);
  const g = byTitle(s33.exe.game[1]);
  if (!g) flag("E_EXE", `MO2 executable "${s33.exe.game[1]}" missing`);
  else if (winKey(g.binary) !== winKey(W.join(stockGame(), s33.exe.game[2]))) flag("E_EXE", `"${g.title}" points at ${g.binary}, not ${s33.exe.game[2]} in the dev copy`);
  for (const x of exes) if (W.basename(x.binary ?? "").toLowerCase() === s33.exe.game[3].toLowerCase()) flag("E_EXE", `MO2 executable "${x.title}" runs ${s33.exe.game[3]}`);
  const xe = byTitle(s33.exe.xedit[1]);
  if (!xe) flag("E_EXE", `MO2 executable "${s33.exe.xedit[1]}" missing`);
  else {
    const d = /-D:"?([^"]+?)"?(?=\s+-|$)/i.exec(xe.arguments)?.[1];
    const pp = /-P:"?([^"]+?)"?(?=\s+-|$)/i.exec(xe.arguments)?.[1];
    if (winKey(d) !== winKey(s33.exe.xedit[2])) flag("E_EXE", `"${xe.title}" -D: is ${d}, §3.3 says ${s33.exe.xedit[2]}`);
    if (winKey(pp) !== winKey(s33.exe.xedit[3])) flag("E_EXE", `"${xe.title}" -P: is ${pp}, §3.3 says ${s33.exe.xedit[3]}`);
  }
  const ck = byTitle(s33.exe.ck[1]);
  if (!ck) flag("E_EXE", `MO2 executable "${s33.exe.ck[1]}" missing`);
  else {
    if (winKey(ck.binary) !== winKey(W.join(devRoot(), s33.exe.ck[2]))) flag("E_EXE", `"${ck.title}" points at ${ck.binary}, not ${s33.exe.ck[2]}`);
    if (ck.steamappid !== s33.exe.ck[3]) flag("E_EXE", `"${ck.title}" steamAppID is ${ck.steamappid}, §3.3 says ${s33.exe.ck[3]}`);
  }
});
