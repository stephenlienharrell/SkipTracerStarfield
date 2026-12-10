// leaf-wp-005.1: the dev-only harness of the in-game runs (tests/gates/WP-005/bor/harness/) is well formed and never
// part of the shipped build:
//  E_PLACE   the harness script is not under scripts/Source (tools/build.ps1 compiles only that tree) and no file under
//            scripts/Source names SkTr_Harness005;
//  E_IDS     the spec's CoreFormId / DebugModeFormId equal the local IDs of SkTr_Core / SkTr_G_DebugMode in
//            plugin/records/formids.lock.json (the harness reaches Skip Tracer only through GetFormFromFile);
//  E_PROPS   the spec's properties are the script's, in name order (PE-3), with the script's types;
//  E_MASTERS the harness config allows Starfield.esm only and the spec plans with the frozen harness lock;
//  E_PROTO   every line the harness writes starts SKTR|H005| or SKTR|DONE|H005| (the PC gates parse these) and the
//            script ends with Debug.QuitGame.
//   [--spec <harness yaml>] [--must-flag]: with --must-flag, pass (CONTROL FLAGGED <codes>) only when the spec fails.
import path from "node:path";
import { readText, walk, isPsc, properties, papyrusLines, fromRoot, REPO_ROOT, rel, py, tmpDir, rmTree, writeText } from "./lib.mjs";

const argv = process.argv.slice(2);
const specArg = argv.includes("--spec") ? argv[argv.indexOf("--spec") + 1] : "tests/gates/WP-005/bor/harness/records/harness005.yaml";
const mustFlag = argv.includes("--must-flag");
const HDIR = fromRoot("tests", "gates", "WP-005", "bor", "harness");
const PSC = path.join(HDIR, "SkTr_Harness005.psc");
const CONFIG = path.join(HDIR, "records.config.json");
const problems = [];
const add = (code, msg) => problems.push(`${code}: ${msg}`);

// E_PLACE
for (const f of walk(fromRoot("scripts", "Source"), () => true)) {
  if (/harness/i.test(path.basename(f))) add("E_PLACE", `${rel(f)} looks like a harness file in the shipped source tree`);
  else if (isPsc(f) && /SkTr_Harness005/i.test(readText(f))) add("E_PLACE", `${rel(f)} names SkTr_Harness005`);
}
if (rel(PSC).startsWith("scripts/")) add("E_PLACE", "harness script under scripts/");

// spec properties
const specText = readText(path.resolve(REPO_ROOT, specArg));
const specProps = [...specText.matchAll(/\{name: (\w+), type: (\w+), value: ([^}]*)\}/g)].map((m) => ({ name: m[1], type: m[2], value: m[3].trim() }));
const byName = Object.fromEntries(specProps.map((p) => [p.name, p]));
const lock = JSON.parse(readText(fromRoot("plugin", "records", "formids.lock.json"))).ids;
for (const [prop, edid] of [["CoreFormId", "SkTr_Core"], ["DebugModeFormId", "SkTr_G_DebugMode"]]) {
  const want = parseInt(lock[edid].formId, 16);
  const got = byName[prop] ? Number(byName[prop].value) : NaN;
  if (got !== want) add("E_IDS", `${prop}=${byName[prop] ? byName[prop].value : "missing"} but the lock gives ${edid}=${want} (0x${lock[edid].formId})`);
}

// E_PROPS
const psc = readText(PSC);
const scriptProps = properties(psc);
const TYPE = { int: "int", float: "float", string: "string", bool: "bool" };
const names = specProps.map((p) => p.name);
if (names.join(",") !== [...names].sort().join(",")) add("E_PROPS", "spec properties not in name order: " + names.join(" "));
const sNames = scriptProps.map((p) => p.name).sort();
if (sNames.join(",") !== [...names].sort().join(",")) add("E_PROPS", `script properties ${sNames.join(" ")} vs spec ${names.join(" ")}`);
for (const sp of scriptProps) {
  const p = byName[sp.name];
  if (p && TYPE[p.type] !== sp.type.toLowerCase()) add("E_PROPS", `${sp.name}: spec type ${p.type}, script type ${sp.type}`);
}

// E_MASTERS
const cfg = JSON.parse(readText(CONFIG));
if (Object.keys(cfg.allowedMasters).join(",") !== "Starfield.esm") add("E_MASTERS", "harness config masters: " + Object.keys(cfg.allowedMasters).join(","));
const d = tmpDir("sktr-h005-");
try {
  writeText(path.join(d, "specs", "h.yaml"), specText);
  const r = py([fromRoot("tools", "records", "sktr_records.py"), "--config", CONFIG, "plan", "--frozen", "--no-lock-write", "--specs", path.join(d, "specs"), "--out", path.join(d, "plan.json")]);
  if (r.code !== 0) add("E_MASTERS", "harness spec does not plan with the frozen harness lock: " + r.all.trim().split(/\r?\n/).slice(-1)[0]);
  else if (!/masters=Starfield\.esm\b/.test(r.out)) add("E_MASTERS", "plan masters: " + r.out.trim());
} finally { rmTree(d); }

// E_PROTO
const lines = papyrusLines(psc);
for (const l of lines) {
  const m = l.code.match(/\bLine\(\s*"([^"]*)"/);
  if (m && !/^SKTR\|(H005|DONE\|H005)\|/.test(m[1])) add("E_PROTO", `line ${l.n}: harness line "${m[1]}" does not start SKTR|H005| or SKTR|DONE|H005|`);
}
if (!lines.some((l) => /\bDebug\.QuitGame\(\)/.test(l.masked))) add("E_PROTO", "no Debug.QuitGame()");

if (mustFlag) {
  if (!problems.length) { console.error("FAIL: control spec passed"); process.exitCode = 1; }
  else console.log("CONTROL FLAGGED " + [...new Set(problems.map((p) => p.split(":")[0]))].sort().join(","));
} else if (problems.length) {
  for (const p of problems) console.error("FAIL: " + p);
  process.exitCode = 1;
} else console.log(`HARNESS OK props=${specProps.length} core=${byName.CoreFormId.value} debugmode=${byName.DebugModeFormId.value}`);
