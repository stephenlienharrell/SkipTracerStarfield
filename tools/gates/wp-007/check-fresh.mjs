#!/usr/bin/env node
// leaf-wp-007.1:G26/G27, leaf-wp-007.2 (bor). The packed-clean install evidence that
// tests/gates/WP-007/bor/wp007_fresh.py writes (plan/03 section 6.6; WP-007 acceptance "the zip installed through MO2
// loads with no errors"):
//   profile.json  SkTr-fresh recreated from its template: StarfieldCustom.ini exactly the three [Papyrus] lines; no
//                 dev mod (SkipTracer-work, SkTr-*) and no SkTr_* plugin on; the installed mod on and SkipTracer.esm
//                 active after Starfield.esm and SFBGS003.esm in the engine order; MO2 overwrite empty; the zip is a
//                 tagged one (SkipTracer-<tag>.zip, not dev-*) with the name and SHA-256 of the stored build
//                 (build-summary.json copied from beside the zip); the installed files are exactly the zip's entries,
//                 and those are the plugin and BA2s only (no loose file, so the scripts come from the archive);
//                 every plugin of the zip is active;
//   run.json      the session exit 0, profile lists restored, Papyrus log copied;
//   session/      sktr_game.py's exit.txt EXIT_REASON=SELF, restore_ok=yes, overwrite_after=EMPTY, log_fail=0;
//                 the harness user log has core-ready PASS, a DONE line and no FAIL line; papyrus.log has one
//                 "[Core] init" line per quest of the section 2.10 table (tools/gates/wp-005/check-init-log.mjs
//                 --only count) and no SkTr script error ("Cannot open store", "Unable to bind" naming SkTr), no
//                 archive error naming SkipTracer and no missing-master line.
// Usage: check-fresh.mjs <evidence dir> [--only profile]   prints FRESH INSTALL OK (with --only profile: the
//        profile.json and build-summary.json part alone, before the game session; prints FRESH PROFILE OK)
//        check-fresh.mjs --controls <bad dir>   every case of <bad dir>/cases.json, applied to <bad dir>/../good,
//                                               must be flagged; prints CONTROL FLAGGED cases=<n>
import path from "node:path";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync, cpSync } from "node:fs";
import { parseArgs, finish, fromRoot, readText, tmpDir, rmTree } from "./lib.mjs";

const PAPYRUS = ["[Papyrus]", "bEnableLogging=1", "bEnableTrace=1", "bLoadDebugInformation=1"];
const DEV_MOD = /^(SkipTracer-work|SkTr-.*)$/i;
const PLUGIN = "SkipTracer.esm";

export function checkFresh(dir, only = null) {
  const p = [];
  const f = (rel) => path.join(dir, rel);
  const need = (rel) => { if (!existsSync(f(rel))) { p.push("missing " + rel); return null; } return readText(f(rel)); };
  const profText = only === "run" ? null : need("profile.json"), runText = only === "profile" ? null : need("run.json");
  if (profText) {
    const pr = JSON.parse(profText);
    if (pr.format !== "sktr-wp007-fresh-profile/1") p.push("profile.json format " + pr.format);
    const ini = String(pr.custom_ini || "").replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim());
    if (JSON.stringify(ini) !== JSON.stringify(PAPYRUS)) p.push("StarfieldCustom.ini is not exactly the three [Papyrus] lines: " + JSON.stringify(ini));
    const mods = pr.mods_enabled || [];
    for (const m of mods) if (DEV_MOD.test(m)) p.push("dev mod enabled in the fresh profile: " + m);
    if (!mods.includes(pr.mod)) p.push("installed mod " + pr.mod + " not enabled");
    const act = (pr.plugins_active || []).map((x) => x.toLowerCase());
    if (!act.includes(PLUGIN.toLowerCase())) p.push(PLUGIN + " not active");
    for (const x of pr.plugins_active || []) if (/^SkTr_/i.test(x)) p.push("test plugin active in the fresh profile: " + x);
    const order = (pr.load_order || []).map((x) => x.toLowerCase());
    const at = (n) => order.indexOf(n.toLowerCase());
    if (at(PLUGIN) < 0 || at("Starfield.esm") < 0 || at("SFBGS003.esm") < 0 || at("Starfield.esm") > at(PLUGIN) || at("SFBGS003.esm") > at(PLUGIN))
      p.push("load order: " + PLUGIN + " must follow Starfield.esm and SFBGS003.esm: " + (pr.load_order || []).join(","));
    if (pr.overwrite_files !== 0) p.push("MO2 overwrite not empty: " + pr.overwrite_files);
    if (!/^SkipTracer-(?!dev-)[A-Za-z0-9._-]+\.zip$/.test(pr.zip || "")) p.push("not a tagged zip: " + pr.zip);
    const files = (pr.installed || []).map((r) => r.split(/\s{2,}/)[0]);
    if (!files.length) p.push("no installed file listed");
    for (const x of files) if (!(x === PLUGIN || /^SkipTracer - [A-Za-z0-9_]+\.ba2$/.test(x))) p.push("loose or unexpected file installed: " + x);
    const entries = pr.zip_entries || [];
    if (JSON.stringify([...files].sort()) !== JSON.stringify([...entries].sort()))
      p.push("installed files differ from the zip: installed " + files.join(",") + " zip " + entries.join(","));
    for (const e of entries) if (/\.(esm|esp|esl)$/i.test(e) && !e.includes("/") && !act.includes(e.toLowerCase())) p.push("zip plugin not active: " + e);
    const sumText = need("build-summary.json");
    if (sumText) {
      const s = JSON.parse(sumText);
      if (s.zip !== pr.zip || s.zipSha256 !== pr.zip_sha256) p.push(`zip hash or name differs from the stored build: installed ${pr.zip} ${pr.zip_sha256}, stored ${s.zip} ${s.zipSha256}`);
    }
  }
  if (runText) {
    const r = JSON.parse(runText);
    if (r.exit !== 0) p.push("run exit " + r.exit);
    if (r.lists_restored !== true) p.push("profile lists not restored after the run");
    if (r.papyrus_copied !== true) p.push("Papyrus log not copied");
  }
  if (only === "profile") return p;
  const exit = need("session/exit.txt");
  if (exit) {
    const kv = Object.fromEntries(exit.split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
    if (kv.EXIT_REASON !== "SELF") p.push("EXIT_REASON=" + kv.EXIT_REASON);
    if (kv.restore_ok !== "yes") p.push("restore_ok=" + kv.restore_ok);
    if (kv.overwrite_after !== "EMPTY") p.push("overwrite_after=" + kv.overwrite_after);
    if (kv.log_fail !== "0" || !(Number(kv.log_done) >= 1)) p.push(`log_done=${kv.log_done} log_fail=${kv.log_fail}`);
  }
  const ul = need("session/SkTr_Harness005.user.log");
  if (ul) {
    if (!/SKTR\|H005\|core-ready\|PASS/.test(ul)) p.push("harness log has no core-ready PASS");
    if (!/SKTR\|DONE\|/.test(ul)) p.push("harness log has no DONE line");
    if (/\|FAIL\b/.test(ul)) p.push("harness log has a FAIL line: " + ul.split(/\r?\n/).find((l) => /\|FAIL\b/.test(l)));
  }
  const pap = need("session/papyrus.log");
  if (pap) {
    const r = spawnSync(process.execPath, [fromRoot("tools/gates/wp-005/check-init-log.mjs"), "--only", "count", f("session/papyrus.log")], { encoding: "utf8" });
    if (r.status !== 0) p.push("init count: " + (r.stdout + r.stderr).trim().split(/\r?\n/).slice(-3).join(" | "));
    for (const l of pap.split(/\r?\n/)) {
      if (/(cannot open store|unable to bind|error:)/i.test(l) && /sktr|skiptracer/i.test(l)) p.push("SkTr script error: " + l.trim());
      if (/missing master/i.test(l)) p.push("missing master: " + l.trim());
      if (/archive|\.ba2/i.test(l) && /skiptracer/i.test(l) && /(fail|error|cannot|invalid|unable)/i.test(l)) p.push("archive error: " + l.trim());
    }
  }
  return p;
}

function applyCase(dir, c) {
  const file = path.join(dir, c.file);
  if (c.json) {
    const j = JSON.parse(readFileSync(file, "utf8"));
    j[c.json[0]] = c.json[1];
    writeFileSync(file, JSON.stringify(j, null, 1) + "\n");
  } else if (c.replace) {
    const t = readFileSync(file, "utf8");
    if (!t.includes(c.replace[0])) throw new Error(c.name + ": text to replace not in " + c.file);
    writeFileSync(file, t.replace(c.replace[0], c.replace[1]));
  } else if (c.append) {
    writeFileSync(file, readFileSync(file, "utf8") + c.append);
  } else throw new Error(c.name + ": no change given");
}

const { pos, flags } = parseArgs(process.argv.slice(2), ["--only"]);
if (!pos.length) { console.error("usage: check-fresh.mjs <evidence dir> | --controls <bad dir>"); process.exit(2); }
const target = path.resolve(pos[0]);
if (flags["--controls"]) {
  const failures = [];
  const good = path.join(target, "..", "good");
  const pre = checkFresh(good);
  if (pre.length) failures.push("good fixture not clean: " + pre.join("; "));
  const cases = JSON.parse(readFileSync(path.join(target, "cases.json"), "utf8")).cases;
  const T = tmpDir();
  try {
    cases.forEach((c, i) => {
      const d = path.join(T, String(i));
      mkdirSync(d);
      cpSync(good, d, { recursive: true });
      applyCase(d, c);
      const got = checkFresh(d);
      const hit = got.find((m) => m.includes(c.expect));
      if (!hit) failures.push(`${c.name}: not flagged with "${c.expect}" (got: ${got.join("; ") || "nothing"})`);
      else console.log("flagged (" + c.name + "): " + hit);
    });
  } finally { rmTree(T); }
  if (cases.length < 10) failures.push("only " + cases.length + " control cases");
  finish(failures, "CONTROL FLAGGED cases=" + cases.length);
} else {
  const only = flags["--only"] || null;
  if (only && only !== "profile") { console.error("--only takes: profile"); process.exit(2); }
  finish(checkFresh(target, only), only ? "FRESH PROFILE OK" : "FRESH INSTALL OK");
}
