#!/usr/bin/env node
// WP-206 leaf-wp-206.2: the WP's yes/no answer from the session evidence, written to
// tests/gates/WP-206/evidence/answer.json (no --check) or compared with it (--check).
//   Yes      every vanilla-layout test quest resolves (check-session.mjs default mode passes)
//   Partial  the quest with 4 reference aliases in ID order resolves, another vanilla-layout quest does not
//   No       that quest does not resolve: fallback, quests with several aliases are authored in the CK and harvested
//            (WP-205 route, MASTER-PLAN 2.2)
// It also records the probes (which of ALFG and VTCK the game needs) and whether the b12 control reproduced.
// Prints ANSWER RECORDED <answer> (and the facts) when the file equals the recomputation (--check) or was written.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseSpec, parseLog, judge } from "./session-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const logFile = path.resolve(REPO, opt("--log", "tests/gates/WP-206/evidence/session/SkTr_Harness206.user.log"));
const ansFile = path.resolve(REPO, opt("--answer", "tests/gates/WP-206/evidence/answer.json"));
const spec = parseSpec(fs.readFileSync(path.join(REPO, "tests/gates/WP-206/bor/proto/records/proto206.yaml"), "utf8"));
if (!fs.existsSync(logFile)) { console.error(`FAIL no session log ${path.relative(REPO, logFile)}`); process.exit(1); }
const ev = parseLog(fs.readFileSync(logFile, "utf8"));
if (!ev.done) { console.error("FAIL the session log has no DONE line"); process.exit(1); }
const aliasCount = Number(ev.done.aliascount);
const res = Object.fromEntries(spec.map((q) => [q.tag, judge(q, ev, aliasCount)]));
const layoutOf = (q) => [...new Set(q.aliases.map((a) => a.layout))].join("+");
const vanilla = spec.filter((q) => layoutOf(q) === "vanilla");
const ordered = vanilla.find((q) => q.aliases.filter((a) => a.type === "reference").length >= 4 && q.aliases.every((a, i) => a.id === i));
const allOk = vanilla.every((q) => res[q.tag].ok);
const answer = allOk ? "Yes" : ordered && res[ordered.tag].ok ? "Partial" : "No";
const probe = (l) => { const q = spec.find((x) => layoutOf(x) === l); return q ? (res[q.tag].ok ? "resolves" : "broken") : "absent"; };
const facts = {
  format: "sktr-wp206-answer/1", answer,
  branch: answer === "Yes" ? "generator writes multi-alias quests (vanilla alias layout)" : "fallback: quests with several aliases authored in the CK and harvested (WP-205 route)",
  quests: Object.fromEntries(spec.map((q) => [q.tag, { layout: layoutOf(q), resolved: `${res[q.tag].resolved}/${res[q.tag].n}`, ok: res[q.tag].ok }])),
  probes: { noVtck: probe("noVtck"), noAlfg: probe("noAlfg"), b12: probe("b12") },
  log_sha_note: "computed from " + path.relative(REPO, logFile).split(path.sep).join("/"),
};
const text = JSON.stringify(facts, null, 1) + "\n";
if (argv.includes("--check")) {
  if (!fs.existsSync(ansFile) || fs.readFileSync(ansFile, "utf8").replace(/\r\n/g, "\n") !== text) { console.error("FAIL answer.json is missing or differs from the evidence"); process.exit(1); }
} else fs.writeFileSync(ansFile, text);
console.log(`ANSWER RECORDED ${answer} noVtck=${facts.probes.noVtck} noAlfg=${facts.probes.noAlfg} b12=${facts.probes.b12}`);
