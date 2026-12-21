#!/usr/bin/env node
// WP-012 leaf-wp-012.2 (bor evidence) and leaf-wp-012.1 (the same checks on the committed fixture logs).
//   --gate run|arrays|fill|kill|persist|hold|reset|eyes-run   which question to judge
//   [--dir tests/gates/WP-012/evidence/sessions]               one folder per session (apply reload aged aliasv2 eyes)
//   [--fixture]                                                 use tests/gates/WP-012/fixtures/sessions instead
//   [--mutate <name>] --must-flag                               positive control: break the good logs one way and
//                                                               require a finding (MUTATIONS below)
// Prints "<GATE> OK ..." with the measured facts, or FAIL lines and exit 1.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as L from "./session-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const gate = opt("--gate");
const dir = path.resolve(REPO, argv.includes("--fixture") ? "tests/gates/WP-012/fixtures/sessions" : opt("--dir", "tests/gates/WP-012/evidence/sessions"));

export const MUTATIONS = {
  "no-done": ["apply", (t) => t.replace(/^.*SKTR\|DONE\|H012\|.*$/m, "")],
  "struct-short": ["apply", (t) => t.replace("struct-array|rows=40", "struct-array|rows=39")],
  "fill-miss": ["apply", (t) => t.replace(/(fill\|tag=sge-flags .*?)match=True/, "$1match=False")],
  "v2-miss": ["aliasv2", (t) => t.replace(/(fill\|tag=v2-added-by-script .*?)match=True/, "$1match=False")],
  "guard-lost": ["apply", (t) => t.replace(/(kill\|round=3 .*?)guarded=20/, "$1guarded=19")],
  "stack-dump": ["apply", null],
  "av-lost": ["reload", (t) => t.replace(/(read\|tag=reload-front who=A av_plain=)7\.000000/, "$10.000000")],
  "days-short": ["reload", (t) => t.replace(/passed=31\.\d+/, "passed=2.000000")],
  "dead-revived": ["aged", (t) => t.replace(/(read\|tag=aged-front who=B .*?)dead=True/, "$1dead=False")],
  "reset-missing": ["apply", (t) => t.replace(/^.*reset-pos.*$/m, "")],
  "shot-missing": ["eyes", (t) => t.replace(/^.*shot\|name=notice.*$/m, "")],
};

const S = L.loadSessions(dir);
const mut = opt("--mutate");
if (mut) {
  if (!MUTATIONS[mut]) { console.error(`FAIL unknown mutation ${mut}`); process.exit(2); }
  const [sid, fn] = MUTATIONS[mut];
  if (fn) {
    const t = fn(S[sid].raw);
    if (t === S[sid].raw) { console.error(`FAIL mutation ${mut} changed nothing (the fixture lacks its line)`); process.exit(2); }
    S[sid].raw = t; S[sid].log = L.parseLog(t);
  } else S[sid].papyrus += "\n[12/20/2026 - 10:00:00PM] Suspended stack count is over our warning threshold, dumping stacks:\n";
}

let res;
switch (gate) {
  case "run": res = { f: L.SESSIONS.filter((s) => s !== "eyes").flatMap((s) => L.judgeRun(S, s)), facts: {} }; break;
  case "arrays": res = L.judgeArrays(S); break;
  case "fill": {
    res = L.judgeFill(S);
    for (const k of ["sge-flags", "dead-flags", "v2-added-by-script"]) if (res.facts[k] && !res.facts[k].match) res.f.push(`${k}: the alias did not hold its actor`);
    break;
  }
  case "kill": res = L.judgeKill(S); break;
  case "persist": res = L.judgePersist(S); break;
  case "hold": res = L.judgeHold(S); break;
  case "reset": res = L.judgeReset(S); break;
  case "eyes-run": res = { ...L.judgeEyesRun(S), f: [...L.judgeRun(S, "eyes"), ...L.judgeEyesRun(S).f] }; break;
  default: console.error("usage: check-session.mjs --gate run|arrays|fill|kill|persist|hold|reset|eyes-run [--fixture|--dir D] [--mutate M --must-flag]"); process.exit(2);
}
const NAME = { run: "SESSIONS RAN", arrays: "ARRAYS RECORDED", fill: "ALIAS FILL OK", kill: "KILL COUNTER EXACT", persist: "PERSISTENCE OK",
  hold: "HOLDING CELL KEPT", reset: "RESET RECORDED", "eyes-run": "EYES SESSION OK" }[gate];
const facts = Object.entries(res.facts || {}).map(([k, v]) => `${k}=${typeof v === "object" ? JSON.stringify(v) : v}`).join(" ");
if (argv.includes("--must-flag")) {
  if (!res.f.length) { console.error(`FAIL control ${mut}: nothing flagged`); process.exit(1); }
  console.log(`CONTROL FLAGGED ${gate} ${mut}: ${res.f[0]}`);
  process.exit(0);
}
if (res.f.length) { for (const x of res.f) console.error("FAIL " + x); process.exit(1); }
console.log(`${NAME} ${facts}`.trim());
