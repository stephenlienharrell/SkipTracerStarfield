#!/usr/bin/env node
// WP-016: the answers to G-03, G-05, G-21 and G-22 (Yes, Partial or No, with the reason and the branch it selects),
// computed from the harness session log by lib.mjs answers() (rules in docs/parts/WP-016/gate-results.md).
//   --log <file>      the user log (default tests/gates/WP-016/evidence/session/SkTr_Harness016.user.log)
//   --answer <file>   the answer file (default tests/gates/WP-016/evidence/answer.json)
//   --write           compute from the log and write the answer file (bor, after the session); with --update-doc
//                     also rewrites the answers block of docs/parts/WP-016/gate-results.md (--doc <file>)
//   --doc-check       with --check: the answers block of the doc must equal the one rendered from the answer
//   --must-flag       positive control for --check: the given log/answer/doc must be refused; prints
//                     ANSWER CONTROL FLAGGED (exit 0) only when a check fails, and fails when everything passes
//   --check           recompute and require the file to be equal; with --gate G-xx prints ANSWER RECORDED G-xx=<answer>,
//                     else ANSWER RECORDED <G-03>/<G-05>/<G-21>/<G-22>
// The session must be complete (lib.mjs validity) for an answer to be recorded at all; the in-game controls are their
// own gate (check-session.mjs --part controls) and their result is written into the file (controls_ok).
import fs from "node:fs";
import path from "node:path";
import { argv, parseLog, validity, controls, answers, read, REPO } from "./lib.mjs";

const a = argv();
const MUST = a.has("--must-flag");
if (MUST && a.has("--write")) { console.error("FAIL --must-flag goes with --check only"); process.exit(2); }
function fail(m, code = 1) {
  if (MUST) { console.log("flagged: " + m); console.log("ANSWER CONTROL FLAGGED"); process.exit(0); }
  console.error("FAIL " + m); process.exit(code);
}
const log = path.resolve(REPO, a.opt("--log", "tests/gates/WP-016/evidence/session/SkTr_Harness016.user.log"));
const file = path.resolve(REPO, a.opt("--answer", "tests/gates/WP-016/evidence/answer.json"));
const ev = parseLog(read(log));
const missing = validity(ev);
if (missing.length) fail("session incomplete: " + missing.join("; "));
const ctl = controls(ev);
const res = { format: "sktr-wp016-answer/1", log: path.relative(REPO, log).split(path.sep).join("/"), controls_ok: ctl.length === 0, control_notes: ctl, gates: answers(ev) };
const text = JSON.stringify(res, null, 1) + "\n";
const ids = ["G-03", "G-05", "G-21", "G-22"];
// the measured block of docs/parts/WP-016/gate-results.md (between the answers markers), rendered from the answers
const docPath = path.resolve(REPO, a.opt("--doc", "docs/parts/WP-016/gate-results.md"));
const BEGIN = "<!-- answers:begin -->", END = "<!-- answers:end -->";
const block = [BEGIN, "", `Measured on bor from \`${res.log}\` (controls ${res.controls_ok ? "ok" : "FAILED: " + ctl.join("; ")}).`, "",
  "| Gate | Answer | Why | Branch |", "|---|---|---|---|",
  ...ids.map((g) => `| ${g} | **${res.gates[g].answer}** | ${res.gates[g].why.replace(/\|/g, "/")} | ${res.gates[g].branch.replace(/\|/g, "/")} |`), "",
  `G-03 transponder module (F-59): ${res.gates["G-03"].transponder_module}. G-05 power ${res.gates["G-05"].power}, speed ${res.gates["G-05"].speed}. G-21 change ${res.gates["G-21"].change}, unregistered ${res.gates["G-21"].unregistered}.`, "", END].join("\n");
const docText = () => fs.readFileSync(docPath, "utf8").replace(/\r\n/g, "\n");
const docBlock = (t) => { const i = t.indexOf(BEGIN), j = t.indexOf(END); return i >= 0 && j > i ? t.slice(i, j + END.length) : null; };
if (a.has("--write")) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  if (a.has("--update-doc")) {
    const t = docText();
    if (!docBlock(t)) { fail(`${path.relative(REPO, docPath)} has no answers markers`, 1); }
    fs.writeFileSync(docPath, t.replace(docBlock(t), block));
    console.log(`updated ${path.relative(REPO, docPath)}`);
  }
  for (const g of ids) console.log(`${g}: ${res.gates[g].answer} - ${res.gates[g].why}`);
  console.log(`ANSWER WRITTEN ${ids.map((g) => res.gates[g].answer).join("/")}`);
  process.exit(0);
}
if (!fs.existsSync(file)) { fail(`no answer file ${path.relative(REPO, file)} (run --write on bor)`, 1); }
const have = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
if (have !== text) { fail("the answer file differs from the answer computed from the log (rerun --write, or the log changed)", 1); }
if (a.has("--doc-check") && docBlock(docText()) !== block) { fail(`the answers block of ${path.relative(REPO, docPath)} differs from the answer (rerun --write --update-doc)`, 1); }
const g = a.opt("--gate");
const done = (line) => { if (MUST) { console.error("FAIL control: everything passed"); process.exit(1); } console.log(line); };
if (g) {
  if (!ids.includes(g)) { fail("--gate G-03 | G-05 | G-21 | G-22", 2); }
  const x = res.gates[g];
  if (!["Yes", "Partial", "No"].includes(x.answer) || !x.why || !x.branch) { fail(`${g} has no Yes/Partial/No with a reason and a branch`, 1); }
  if (!MUST) console.log(`${g} branch: ${x.branch}`);
  done(`ANSWER RECORDED ${g}=${x.answer}`);
} else done(`ANSWER RECORDED ${ids.map((i) => res.gates[i].answer).join("/")}`);
