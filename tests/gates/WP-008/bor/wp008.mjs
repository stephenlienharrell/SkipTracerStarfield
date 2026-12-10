// wp008.mjs: the bor tool of WP-008 (console cookbook check and first NEW save). Run from E:\SkipTracerDev\repo with
// the Node WP-002 recorded. Every step and its order: docs/parts/WP-008/bor-run.md. Commands:
//
//   lookup-pick  --report <SkTr_W08Lookup.txt> --out <lookups.json> [--bed EDID] [--w1 EDID] [--w2 EDID]
//   make-spec    --lookups <lookups.json> --out <dir>          writes <dir>\main\wp008.json, <dir>\selector\selector.json
//   make-bats    --lookups <lookups.json> --out <dir> [--scratch-exists]
//   run          --run <ID> --bats <dir> --ev <evidence root> [--make-scratch] [--dry-run]
//   catalog      --out <file>                               SHA-256 of %LOCALAPPDATA%\Starfield\ContentCatalog.txt
//   note         --run <ID> --ev <root> --text "<what was done>"   (computer-use actions of the C run, UTC stamped)
//   library-add  --code <NEW|TUT-1|TUT-2|NEW-BASE> --save <file.sfs> --profile <P> --how natural --made-by <who>
//                --what "<where the save was made>"
//   library-doc  [--library <dir>] [--out docs\parts\WP-008\save-library.md]
//
// run: one game session through tools\pc\sktr_game.ps1 (the WP-141 loop: per-run startup bat, MO2 run -e, harness log,
// self quit, ContentCatalog.txt backed up and restored, lists and INIs restored). While the game runs it reads the
// harness log SkTr_W08.0.log: a SKTR|W08|SHOT|<name> line gets a shell capture of the game window only
// (tools\pc\sktr_shot.py --window Starfield.exe, WP-205 P3; no input); READY1/READY2 lines of the C run get the
// console-visit bats sktr_W08-C1.txt / sktr_W08-C2.txt written into the game root. After the game it collects into
// <ev>\runs\<ID>\: run.json, papyrus-sktr.log (the SKTR and SkTr_W08 lines of Papyrus.0.log), dumpstacks.txt,
// script-logs.txt (what the game wrote under Logs\Script\), profiling\ (new files there), the scof output if any,
// saves-new.txt (new saves in the profile, with SHA-256). Paths of the user's profile are written as C:\Users\USER.
//
// Paths: SKTR_DEV_ROOT (E:\SkipTracerDev), SKTR_MYGAMES (the shell's Documents\My Games\Starfield; on bor Documents is
// redirected to OneDrive, WP-141 finding F7), SKTR_LOCALAPPDATA (%LOCALAPPDATA%\Starfield), SKTR_PROFILE (SkTr-dev).
// Test hooks (never set on bor): --game-cmd "<program> <args>" replaces powershell + sktr_game.ps1; --shot-cmd
// "<program> <args>" replaces the venv Python + sktr_shot.py; SKTR_FAKE_DOCUMENTS replaces the PowerShell lookup.
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  G, MOD, PLUGIN, REPO_ROOT, RUNS, SCRATCH, SEL, USER_LOG, c1Bat, c2Bat, cStartBat, loadBat, mainBat, parseSktr,
  readMaybe, readText, sha256File, waitBat,
} from "../../../../tools/gates/wp-008/lib08.mjs";

const isWin = process.platform === "win32";
const W = isWin ? path.win32 : path;

function args() {
  const a = process.argv.slice(2);
  const o = { cmd: a[0] };
  for (let i = 1; i < a.length; i++) {
    if (!a[i].startsWith("--")) continue;
    const k = a[i].slice(2);
    o[k] = a[i + 1] !== undefined && !a[i + 1].startsWith("--") ? a[++i] : true;
  }
  return o;
}
function die(msg, code = 2) {
  console.error(`ERROR: ${msg}`);
  process.exit(code);
}
function utc() {
  return new Date().toISOString();
}
function writeCrlf(file, lines) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, lines.join("\r\n") + "\r\n");
}
function writeLf(file, text) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text.endsWith("\n") ? text : text + "\n");
}
function redact(text) {
  const prof = process.env.USERPROFILE;
  if (!prof || prof.length < 4) return text;
  const esc = prof.replace(/[\\/]+$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(esc, "gi"), "C:\\Users\\USER");
}

// ---------------------------------------------------------------- paths
function devRoot() {
  return process.env.SKTR_DEV_ROOT || "E:\\SkipTracerDev";
}
function profileName() {
  return process.env.SKTR_PROFILE || "SkTr-dev";
}
function gameRoot() {
  return W.join(devRoot(), "Stock Game");
}
function profileDir(p = profileName()) {
  return W.join(devRoot(), "MO2", "profiles", p);
}
function documents() {
  if (process.env.SKTR_FAKE_DOCUMENTS) return process.env.SKTR_FAKE_DOCUMENTS;
  if (!isWin) return path.join(process.env.HOME || ".", "Documents");
  const r = spawnSync("powershell", ["-NoProfile", "-Command", "[Environment]::GetFolderPath('MyDocuments')"], { encoding: "utf8" });
  const d = (r.stdout || "").trim();
  if (!d) die("could not read the Documents folder from the shell");
  return d;
}
function myGames() {
  return process.env.SKTR_MYGAMES || W.join(documents(), "My Games", "Starfield");
}
function localAppData() {
  return process.env.SKTR_LOCALAPPDATA || W.join(process.env.LOCALAPPDATA || "", "Starfield");
}

// ---------------------------------------------------------------- lookup-pick
// Report lines: LOOKUP<TAB>sig<TAB>id6<TAB>edid<TAB>full (SkTr_W08Lookup.pas).
export function parseLookupReport(text) {
  const rows = [];
  for (const line of text.split("\n")) {
    const c = line.replace(/\r$/, "").split("\t");
    if (c[0] === "LOOKUP" && c.length >= 4) rows.push({ sig: c[1], id: c[2].toUpperCase(), edid: c[3], full: c[4] || "" });
  }
  return rows;
}
const BED_EXCLUDE = /(marker|sit|chair|bench|couch|sofa|nav|dummy|test|debug|crib|pet|dog|cat|med|surgery|ship|cot|hammock)/i;
export function pickLookups(rows, over = {}) {
  const by = (sig, edid) => rows.find((r) => r.sig === sig && r.edid.toLowerCase() === edid.toLowerCase());
  const exact = (sig, edid) => {
    const r = by(sig, edid);
    return r ? { id: r.id, edid: r.edid } : null;
  };
  const pick = (cands, rule) => {
    const sorted = [...cands].sort((a, b) => a.edid.length - b.edid.length || a.id.localeCompare(b.id));
    return sorted.length ? { id: sorted[0].id, edid: sorted[0].edid, full: sorted[0].full, rule, candidates: sorted.length } : null;
  };
  const byId = (sig, id) => {
    const r = rows.find((x) => x.sig === sig && x.id === id);
    return r ? { id: r.id, edid: r.edid } : null;
  };
  const override = (sig, edid, what) => {
    const r = by(sig, edid);
    if (!r) throw new Error(`--${what} ${edid}: no ${sig} with that EditorID in the report`);
    return { id: r.id, edid: r.edid, full: r.full, rule: "override" };
  };
  const furn = rows.filter((r) => r.sig === "FURN");
  const beds = furn.filter((r) => /bed/i.test(r.edid) && !BED_EXCLUDE.test(r.edid));
  const preferred = beds.filter((r) => /(single|double|bunk)/i.test(r.edid));
  const cells = rows.filter((r) => r.sig === "CELL");
  const w1 = cells.filter((r) => /lodge/i.test(r.edid) || /lodge/i.test(r.full));
  const w2 = cells.filter((r) => /akila/i.test(r.edid) && /(rock|bar|saloon)/i.test(r.edid + " " + r.full));
  return {
    format: "sktr-wp008-lookups/1",
    gameHour: exact("GLOB", "GameHour"),
    gameDaysPassed: exact("GLOB", "GameDaysPassed"),
    timeScale: exact("GLOB", "TimeScale"),
    carryWeight: exact("AVIF", "CarryWeight"),
    credits: byId("MISC", "00000F"),
    npc: byId("NPC_", "005787"),
    bed: over.bed ? override("FURN", over.bed, "bed") : pick(preferred.length ? preferred : beds, preferred.length ? "FURN with Bed and Single/Double/Bunk, shortest EditorID" : "FURN with Bed, shortest EditorID"),
    w1: over.w1 ? override("CELL", over.w1, "w1") : pick(w1, "interior CELL with Lodge in EditorID or name, shortest EditorID"),
    w2: over.w2 ? override("CELL", over.w2, "w2") : pick(w2, "interior CELL with Akila and Rock/Bar/Saloon, shortest EditorID"),
  };
}

// ---------------------------------------------------------------- make-spec
const fk = (x) => (x ? `${x.id}:Starfield.esm` : null);
export function mainSpec(lk) {
  const need = ["gameHour", "gameDaysPassed", "timeScale", "carryWeight", "credits", "npc", "bed", "w1", "w2"];
  const missing = need.filter((k) => !lk[k]);
  if (missing.length) throw new Error(`lookups.json lacks ${missing.join(", ")} (rerun lookup-pick, or pass an override)`);
  const glob = (edid) => ({ kind: "Global", editorId: edid, value: 0 });
  const obj = (name, value) => ({ name, type: "object", value });
  const str = (name, value) => ({ name, type: "string", value });
  const sels = [str("SelW", SEL.W), str("SelLoad", SEL.LOAD), str("SelC", SEL.C)];
  return {
    records: [
      glob(G.Marker), glob(G.Order), glob(G.PreCoc), glob(G.PostStart), glob(G.ConsoleDone),
      glob(G.SeqRequest), glob(G.SeqStarter), glob(G.RatioDone), glob(G.Phase), glob(G.EchoCount),
      {
        kind: "Quest", editorId: "SkTr_Proto_W08_Seq", name: "SkTr WP-008 sequence (dev only)", flags: ["StartGameEnabled"], priority: 50,
        scripts: [{ name: "SkTrProto:W08Seq", properties: [obj("SeqRequest", G.SeqRequest), obj("SeqStarter", G.SeqStarter), str("LogName", USER_LOG)] }],
        stages: [{ index: 0, log: "Started" }],
      },
      {
        kind: "Quest", editorId: "SkTr_Proto_W08_Main", name: "SkTr WP-008 harness (dev only)", flags: ["StartGameEnabled"], priority: 50,
        scripts: [{
          name: "SkTrProto:W08Main",
          properties: [
            str("LogName", USER_LOG), ...sels,
            obj("Credits", fk(lk.credits)), obj("CarryWeight", fk(lk.carryWeight)), obj("BedBase", fk(lk.bed)), obj("NpcBase", fk(lk.npc)),
            obj("GameHour", fk(lk.gameHour)), obj("GameDaysPassed", fk(lk.gameDaysPassed)), obj("TimeScale", fk(lk.timeScale)),
            obj("G_Marker", G.Marker), obj("G_Order", G.Order), obj("G_PreCoc", G.PreCoc), obj("G_PostStart", G.PostStart),
            obj("G_ConsoleDone", G.ConsoleDone), obj("G_SeqRequest", G.SeqRequest), obj("G_SeqStarter", G.SeqStarter),
            obj("G_RatioDone", G.RatioDone), obj("G_Phase", G.Phase), obj("G_EchoCount", G.EchoCount),
          ],
        }],
        stages: [{ index: 0, log: "Started" }],
      },
      {
        kind: "Quest", editorId: "SkTr_Proto_W08_Prof", name: "SkTr WP-008 profiling (dev only)", flags: ["StartGameEnabled"], priority: 50,
        scripts: [{ name: "SkTrProto:W08Prof", properties: [obj("G_Phase", G.Phase), ...sels] }],
        stages: [{ index: 0, log: "Started" }],
      },
      {
        kind: "Quest", editorId: "SkTr_Proto_W08_Ratio", name: "SkTr WP-008 wait-place ratio (dev only)", flags: ["StartGameEnabled"], priority: 50,
        scripts: [{ name: "SkTrProto:W08Ratio", properties: [str("SelW", SEL.W), obj("GameHour", fk(lk.gameHour)), obj("G_RatioDone", G.RatioDone), obj("WaitCellW1", fk(lk.w1)), obj("WaitCellW2", fk(lk.w2))] }],
        stages: [{ index: 0, log: "Started" }],
      },
    ],
  };
}
export const SELECTOR_SPEC = { records: [{ kind: "Global", editorId: "SkTr_Proto_W08_Selector", value: 1 }] };

// ---------------------------------------------------------------- make-bats
export function batSet(lk, scratchExists) {
  if (!lk.w1 || !lk.w2) throw new Error("lookups.json lacks w1 or w2");
  return {
    "W08-MAIN": mainBat(),
    "W08-W1": waitBat(lk.w1.edid),
    "W08-W2": waitBat(lk.w2.edid),
    "W08-LOAD": loadBat(),
    "W08-C": cStartBat(scratchExists),
  };
}

// ---------------------------------------------------------------- run
function splitCmd(s) {
  const out = [];
  let cur = "", q = false;
  for (const ch of s) {
    if (ch === '"') { q = !q; continue; }
    if (ch === " " && !q) { if (cur) out.push(cur); cur = ""; continue; }
    cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}
export function gameCommand(def, batFile, outDir, hook) {
  const ps = ["-Id", def.id, "-BatFile", batFile, "-UserLog", USER_LOG, "-Timeout", String(def.timeout), "-Mod", MOD, "-Plugin", PLUGIN, "-Out", outDir, "--quit-grace", String(def.quitGrace)];
  // No bare "--": powershell.exe 5.1 -File reads it as a parameter with an empty name and stops (bor W08-MAIN try 1,
  // 2026-12-10). Arguments that start with "--" still go to sktr_game.ps1's $Rest unchanged.
  const extra = def.plugins.slice(1);
  if (hook) {
    for (const p of extra) ps.push("--plugin", p);
    for (const i of def.ini || []) ps.push("--ini", i);
    const h = splitCmd(hook);
    return { prog: h[0], argv: [...h.slice(1), ...ps] };
  }
  // powershell.exe -File binds "--plugin" to -Plugin, so a second plugin made "-Plugin specified more than once"
  // (bor W08-W1 try 2, 2026-12-10). sktr_game.ps1 splits a comma list given to -Plugin instead.
  if (extra.length) ps[ps.indexOf("-Plugin") + 1] = [PLUGIN, ...extra].join(",");
  for (const i of def.ini || []) ps.push("--ini", i);
  return { prog: "powershell", argv: ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", W.join(REPO_ROOT, "tools", "pc", "sktr_game.ps1"), ...ps] };
}
function shotCommand(id, name, hook) {
  const a = [id, name, "--epoch", "WP008", "--window", "Starfield.exe"];
  if (hook) {
    const h = splitCmd(hook);
    return { prog: h[0], argv: [...h.slice(1), ...a] };
  }
  return { prog: W.join(REPO_ROOT, ".venv", "Scripts", "python.exe"), argv: [W.join(REPO_ROOT, "tools", "pc", "sktr_shot.py"), ...a] };
}
function listScriptLogs(dir) {
  const rows = [];
  const walk = (d, rel) => {
    let ents = [];
    try { ents = readdirSync(d); } catch { return; }
    for (const n of ents.sort()) {
      const p = W.join(d, n), r = rel ? `${rel}\\${n}` : n;
      const st = statSync(p);
      if (st.isDirectory()) walk(p, r);
      else rows.push({ rel: r, size: st.size, mtime: st.mtimeMs });
    }
  };
  walk(dir, "");
  return rows;
}
function listSaves(dir) {
  const out = {};
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    const p = W.join(dir, n);
    if (statSync(p).isFile()) out[n] = { size: statSync(p).size, mtime: statSync(p).mtimeMs };
  }
  return out;
}
export function npcHexOf(formText) {
  const m = /\(([0-9A-Fa-f]{8})\)/.exec(formText || "");
  return m ? m[1].toUpperCase() : null;
}

async function cmdRun(o) {
  const def = RUNS.find((r) => r.id === o.run);
  if (!def) die(`unknown --run ${o.run}; one of ${RUNS.map((r) => r.id).join(", ")}`);
  if (!o.bats || !o.ev) die("run needs --bats and --ev");
  const batFile = W.join(o.bats, `${def.id}.txt`);
  if (!existsSync(batFile)) die(`no ${batFile} (make-bats first)`);
  const runDir = W.join(o.ev, "runs", def.id);
  if (existsSync(W.join(runDir, "run.json")) && !o.again) die(`${runDir}\\run.json exists; a run is never overwritten (use --again to keep the old one as run-<n>)`);
  if (existsSync(runDir) && o.again) renameSync(runDir, `${runDir}-${Date.now()}`);
  mkdirSync(runDir, { recursive: true });
  const outDir = W.join(runDir, "game");
  const cmd = gameCommand(def, batFile, outDir, o["game-cmd"]);
  const batLines = readText(batFile).split("\n").filter((l) => l.trim());
  const rec = {
    format: "sktr-wp008-run/1", id: def.id, session: def.session, input: def.input, profile: profileName(),
    plugins: def.plugins, ini: def.ini || [], bat_lines: batLines, command: [cmd.prog, ...cmd.argv].join(" "),
    planned_minutes: def.minutes, shots: [], console_bats: [], notes: [],
  };
  if (o["dry-run"]) {
    console.log(JSON.stringify(rec, null, 1));
    return 0;
  }
  const logs = W.join(myGames(), "Logs", "Script");
  const userLog = W.join(logs, "User", `${USER_LOG}.0.log`);
  const savesDir = W.join(profileDir(), "saves");
  const savesBefore = listSaves(savesDir);
  const logsBefore = new Map(listScriptLogs(logs).map((r) => [r.rel, r]));
  if (existsSync(userLog)) { // copy + delete, not rename: My Games (C:) and the repo (E:) are on different drives on bor (EXDEV)
    copyFileSync(userLog, W.join(runDir, "user-log-before-run.log"));
    unlinkSync(userLog);
  }
  rec.started_utc = utc();
  const t0 = Date.now();
  const child = spawn(cmd.prog, cmd.argv, { stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
  let seen = 0;
  const handled = new Set();
  const pending = [];
  const onLine = (raw) => {
    const s = parseSktr(raw);
    if (!s) return;
    const key = s.raw;
    if (handled.has(key)) return;
    handled.add(key);
    if (s.parts[1] === "W08" && s.parts[2] === "SHOT") {
      const name = `${def.id}-${s.parts[3]}`;
      const sc = shotCommand("W08", name, o["shot-cmd"]);
      const r = spawnSync(sc.prog, sc.argv, { encoding: "utf8" });
      const m = /SHOT (.+?) via=.*?sha256=([0-9a-f]{64})/.exec(r.stdout || "");
      rec.shots.push({ name, utc: utc(), exit: r.status, path: m ? redact(m[1]) : null, sha256: m ? m[2] : null, out: redact(((r.stdout || "") + (r.stderr || "")).trim()).slice(0, 400) });
    }
    if (def.id === "W08-C" && s.parts[2] === "C" && (s.parts[3] === "READY1" || s.parts[3] === "READY2")) {
      const n = s.parts[3] === "READY1" ? 1 : 2;
      const lines = n === 1 ? c1Bat({ npcHex: npcHexOf(s.kv.npc), hour: s.kv.hour, makeScratch: !!o["make-scratch"] }) : c2Bat({ days: s.kv.days });
      const file = W.join(gameRoot(), `sktr_W08-C${n}.txt`);
      writeCrlf(file, lines);
      rec.console_bats.push({ name: `sktr_W08-C${n}`, utc: utc(), lines });
      console.log(`\n=== console visit ${n} ready: open the console, type   bat sktr_W08-C${n}   press Enter, capture, close the console ===`);
      console.log(lines.map((l) => `    ${l}`).join("\n"));
      pending.push(file);
    }
    if (s.parts[2] === "C" && s.parts[3] === "READY3") console.log("\n=== wait menu: Stephen presses the wait key and waits 1 hour (or does nothing: recorded as not run) ===");
  };
  const poll = setInterval(() => {
    const text = readMaybe(userLog);
    const lines = text.split("\n");
    for (let i = seen; i < lines.length - 1; i++) onLine(lines[i]);
    seen = Math.max(seen, lines.length - 1);
  }, 1000);
  const code = await new Promise((res) => child.on("close", (c) => res(c)));
  clearInterval(poll);
  for (const line of readMaybe(userLog).split("\n")) onLine(line);
  rec.finished_utc = utc();
  rec.elapsed_s = Math.round((Date.now() - t0) / 1000);
  rec.exit_code = code;
  writeLf(W.join(runDir, "sktr_game-output.txt"), redact(out));
  // the console-visit bats are our own sktr_*.txt files (plan/03 section 2 rule 3): kept as evidence, removed from the game root
  for (const f of pending) if (existsSync(f)) { copyFileSync(f, W.join(runDir, path.basename(f))); unlinkSync(f); }

  // Papyrus.0.log: the SKTR / SkTr_W08 lines and the stack-dump lines
  const pap = readMaybe(W.join(logs, "Papyrus.0.log"));
  writeLf(W.join(runDir, "papyrus-sktr.log"), redact(pap.split("\n").filter((l) => /SKTR|SkTr_W08|SkTrProto|SkTr_FH12/.test(l)).join("\n")));
  writeLf(W.join(runDir, "dumpstacks.txt"), redact(pap.split("\n").filter((l) => /dump|stack/i.test(l)).join("\n")));
  rec.papyrus_lines = pap.split("\n").length;
  // what the game wrote under Logs\Script (profiling output among it)
  const after = listScriptLogs(logs);
  const changed = after.filter((r) => { const b = logsBefore.get(r.rel); return !b || b.size !== r.size || b.mtime !== r.mtime; });
  writeLf(W.join(runDir, "script-logs.txt"), changed.map((r) => `${r.rel}\t${r.size}`).join("\n"));
  rec.profiling_files = [];
  for (const r of changed.filter((x) => /^profiling\\/i.test(x.rel))) {
    const dst = W.join(runDir, "profiling", r.rel.split("\\").slice(1).join("_"));
    mkdirSync(path.dirname(dst), { recursive: true });
    copyFileSync(W.join(logs, ...r.rel.split("\\")), dst);
    rec.profiling_files.push({ rel: r.rel, size: r.size, sha256: sha256File(dst) });
  }
  // scof output: looked for wherever the game could have written it; moved out of the game folders
  rec.scof = { found: false, searched: [] };
  const scofName = `sktr_${def.id}_scof.txt`.toLowerCase();
  for (const d of [gameRoot(), W.join(gameRoot(), "Data"), myGames(), W.join(devRoot(), "MO2", "overwrite"), W.join(devRoot(), "MO2", "overwrite", "Data")]) {
    rec.scof.searched.push(redact(d));
    let ents = [];
    try { ents = readdirSync(d); } catch { continue; }
    for (const n of ents) if (n.toLowerCase() === scofName) {
      const dst = W.join(runDir, n);
      copyFileSync(W.join(d, n), dst);
      unlinkSync(W.join(d, n)); // our own sktr_*.txt file; MO2 overwrite must be empty again (plan/03 section 2 rule 3)
      rec.scof = { ...rec.scof, found: true, where: redact(d), sha256: sha256File(dst), bytes: statSync(dst).size };
    }
  }
  // new saves in the profile
  const savesAfter = listSaves(savesDir);
  const fresh = Object.keys(savesAfter).filter((n) => !savesBefore[n] || savesBefore[n].mtime !== savesAfter[n].mtime);
  rec.new_saves = fresh.map((n) => ({ name: n, size: savesAfter[n].size, sha256: sha256File(W.join(savesDir, n)) }));
  writeLf(W.join(runDir, "saves-new.txt"), rec.new_saves.map((s) => `${s.name}\t${s.size}\t${s.sha256}`).join("\n"));
  rec.scratch_made = rec.new_saves.some((s) => s.name.toLowerCase().startsWith(SCRATCH.toLowerCase()) && s.name.toLowerCase().endsWith(".sfs"));
  const ul = readMaybe(W.join(outDir, `${USER_LOG}.user.log`));
  rec.done_line = (ul.split("\n").find((l) => l.includes("SKTR|DONE|")) || "").trim();
  writeLf(W.join(runDir, "run.json"), redact(JSON.stringify(rec, null, 1)));
  console.log(`RUN ${def.id} exit=${code} done=${rec.done_line ? "yes" : "no"} shots=${rec.shots.length} new_saves=${rec.new_saves.length} scratch=${rec.scratch_made} scof=${rec.scof.found} profiling_files=${rec.profiling_files.length}`);
  return rec.done_line ? 0 : 1;
}

// ---------------------------------------------------------------- library
function exeVersion() {
  const exe = W.join(gameRoot(), "Starfield.exe");
  if (!isWin) return process.env.SKTR_FAKE_GAME_VERSION || "unknown";
  const r = spawnSync("powershell", ["-NoProfile", "-Command", `(Get-Item -LiteralPath '${exe}').VersionInfo.FileVersion`], { encoding: "utf8" });
  return (r.stdout || "").trim() || "unknown";
}
const LIB_CODES = ["NEW", "TUT-1", "TUT-2", "NEW-BASE"];
export const LIB_PROFILE = { NEW: "SkTr-vanilla", "TUT-1": "SkTr-vanilla", "TUT-2": "SkTr-vanilla", "NEW-BASE": "SkTr-base" };
function cmdLibraryAdd(o) {
  if (!LIB_CODES.includes(o.code)) die(`--code must be one of ${LIB_CODES.join(", ")} (WP-008's saves)`);
  if (!o.save || !existsSync(o.save) || !/\.sfs$/i.test(o.save)) die("--save must name an existing .sfs file");
  if (!o.profile || !o.how || !o["made-by"] || !o.what) die("library-add needs --profile, --how, --made-by and --what");
  if (o.how !== "natural" && /^(NEW|TUT-1|TUT-2|NEW-BASE)$/.test(o.code)) die("WP-008's saves are made by play (N25): --how natural only; a console-built save never takes these names");
  const wantProfile = LIB_PROFILE[o.code];
  if (o.profile !== wantProfile) die(`${o.code} is made in the ${wantProfile} profile (plan/03 section 7.3), not ${o.profile}`);
  const lib = o.library || W.join(devRoot(), "SaveLibrary");
  const folder = W.join(lib, o.code);
  if (existsSync(folder)) die(`${folder} exists; a library save is never overwritten (plan/03 section 2 rule 4)`);
  mkdirSync(folder, { recursive: true });
  const dst = W.join(folder, path.basename(o.save));
  copyFileSync(o.save, dst);
  const plugins = readMaybe(W.join(profileDir(o.profile), "plugins.txt")).split("\n").map((l) => l.trim()).filter((l) => l.startsWith("*")).map((l) => l.slice(1));
  const meta = {
    code: o.code, file: path.basename(o.save), hash: sha256File(dst), game_version: exeVersion(), profile: o.profile,
    plugins, made: o.how, made_by: o["made-by"], what: o.what, console_lines: [], build_tag: "-", date: utc(),
  };
  writeLf(W.join(folder, "meta.json"), JSON.stringify(meta, null, 1));
  console.log(`LIBRARY ADD ${o.code} ${meta.file} sha256=${meta.hash}`);
  return 0;
}
export function libraryDoc(metas) {
  const head = [
    "# WP-008 save library rows (merged into tests/save-library.md by the orchestrator)",
    "",
    "One row per WP-008 save. `NEW`, `TUT-1`, `TUT-2` (profile `SkTr-vanilla`) and `NEW-BASE` (profile `SkTr-base`) are made by Stephen at the PC by play (MASTER-PLAN §1.2 N25; plan/03 §7.3);",
    "until he has made one its row says `not made` and has no hash. No console-built save ever takes these names.",
    "Rows are written by `node tests/gates/WP-008/bor/wp008.mjs library-doc` from each folder's `meta.json`;",
    "`tools/gates/wp-008/check-save-index.mjs` compares every hash with a listing of `E:\\SkipTracerDev\\SaveLibrary\\`.",
    "",
    "| Code | File | File hash (SHA-256) | Game version | Plugin list | How made | Made by | Console lines | Status |",
    "|---|---|---|---|---|---|---|---|---|",
  ];
  const rows = LIB_CODES.map((code) => {
    const m = metas.find((x) => x.code === code);
    if (!m) return `| ${code} | - | - | - | - | natural on ${LIB_PROFILE[code]} (by play, Stephen) | Stephen | none | not made |`;
    return `| ${code} | ${m.file} | ${m.hash} | ${m.game_version} | ${m.plugins.join(", ")} | ${m.made} on ${m.profile}: ${m.what} | ${m.made_by} | ${m.console_lines.length ? m.console_lines.join("; ") : "none"} | made |`;
  });
  return head.concat(rows).join("\n") + "\n";
}
function cmdLibraryDoc(o) {
  const lib = o.library || W.join(devRoot(), "SaveLibrary");
  const metas = [];
  for (const code of LIB_CODES) {
    const f = W.join(lib, code, "meta.json");
    if (existsSync(f)) metas.push(JSON.parse(readText(f)));
  }
  const out = o.out || path.join(REPO_ROOT, "docs", "parts", "WP-008", "save-library.md");
  writeLf(out, libraryDoc(metas));
  console.log(`LIBRARY DOC rows=${LIB_CODES.length} made=${metas.length} -> ${out}`);
  return 0;
}

// ---------------------------------------------------------------- main
async function main() {
  const o = args();
  switch (o.cmd) {
    case "lookup-pick": {
      if (!o.report || !o.out) die("lookup-pick needs --report and --out");
      const lk = pickLookups(parseLookupReport(readText(o.report)), { bed: o.bed, w1: o.w1, w2: o.w2 });
      writeLf(o.out, JSON.stringify(lk, null, 1));
      const missing = Object.entries(lk).filter(([k, v]) => k !== "format" && !v).map(([k]) => k);
      console.log(missing.length ? `LOOKUPS INCOMPLETE missing=${missing.join(",")}` : `LOOKUPS OK bed=${lk.bed.edid} w1=${lk.w1.edid} w2=${lk.w2.edid}`);
      return missing.length ? 1 : 0;
    }
    case "make-spec": {
      if (!o.lookups || !o.out) die("make-spec needs --lookups and --out");
      const lk = JSON.parse(readText(o.lookups));
      writeLf(W.join(o.out, "main", "wp008.json"), JSON.stringify(mainSpec(lk), null, 1));
      writeLf(W.join(o.out, "selector", "selector.json"), JSON.stringify(SELECTOR_SPEC, null, 1));
      console.log(`SPECS OK ${W.join(o.out, "main", "wp008.json")} ${W.join(o.out, "selector", "selector.json")}`);
      return 0;
    }
    case "make-bats": {
      if (!o.lookups || !o.out) die("make-bats needs --lookups and --out");
      const set = batSet(JSON.parse(readText(o.lookups)), !!o["scratch-exists"]);
      for (const [id, lines] of Object.entries(set)) writeCrlf(W.join(o.out, `${id}.txt`), lines);
      console.log(`BATS OK ${Object.keys(set).join(" ")}`);
      return 0;
    }
    case "run":
      return cmdRun(o);
    case "catalog": {
      if (!o.out) die("catalog needs --out");
      const f = W.join(localAppData(), "ContentCatalog.txt");
      if (!existsSync(f)) die(`no ${f}`);
      appendFileSync(o.out, `${utc()}\t${o.phase || "-"}\tContentCatalog.txt\t${sha256File(f)}\n`);
      console.log(`CATALOG ${o.phase || "-"} ${sha256File(f)}`);
      return 0;
    }
    case "note": {
      if (!o.run || !o.ev || !o.text) die("note needs --run, --ev and --text");
      const f = W.join(o.ev, "runs", o.run, "cu-actions.txt");
      mkdirSync(path.dirname(f), { recursive: true });
      appendFileSync(f, `${utc()}\t${o.text}\n`);
      return 0;
    }
    case "library-add":
      return cmdLibraryAdd(o);
    case "library-doc":
      return cmdLibraryDoc(o);
    default:
      die("usage: wp008.mjs lookup-pick|make-spec|make-bats|run|catalog|note|library-add|library-doc ... (see the header)");
  }
  return 0;
}

const invoked = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) main().then((c) => process.exit(c || 0), (e) => { console.error(e.stack || String(e)); process.exit(1); });
