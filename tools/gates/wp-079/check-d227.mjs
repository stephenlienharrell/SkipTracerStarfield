#!/usr/bin/env node
// leaf-wp-079.1 D227 check: the two Broker slates for betrayers (debt slate and receipt).
//
// Asserts, on docs/text/data/*.json (or a --data fixture):
//   - both rows exist (SkTr_TXT_D227_DebtSlate, SkTr_TXT_D227_Receipt), are Broker cards, cite D227 and D155;
//   - both are approved by Stephen (Q-01 a, 2026-12-20): no open status, basis "approved", and one source is a line of
//     the answers file (plan/asks/2026-12-17-story-text-questions.md, project files) that says "Q-01 (a)" and
//     "approved", inside its "## Answers" section, whose Verbatim line holds Stephen's "1 a"; the question Q-01
//     stays in the questions file;
//   - both name the Counting Room's orbit: they print the [orbit] token and their "when" defines [orbit] as the
//     Counting Room orbit;
//   - neither says "paid in full" (in any spacing, case or hyphenation) nor "paid up";
//   - the debt slate carries the D155 route (buying the paper back), the receipt reads as a receipt (RECEIPT,
//     the D119 COLLECTED stamp) and says the room is open;
//   - both are placed on SkTr_Story_Betrayal's stage map.
// With --approval-words it checks instead the manual half of the D227 gate from Stephen's recorded words: the
// Answers section of the answers file quotes his reply verbatim, its first answer is "1 a", the reading of it says
// "Q-01 (a) both D227 slates approved as written", option (a) of Q-01 in the questions file is "approve both as
// written", and each row's text is the Q-01 draft word for word (the " / " of the question is a line break).
// Controls: --data <fixture> --stage-maps <fixture> --must-flag k1,k2 [--must-pass k3].
import path from "node:path";
import { run, argValue, projectDir, loadRows, loadStageMaps, readText, citeLines, decide, rowStrings, REPO_ROOT } from "./lib.mjs";

const ANSWERS = "plan/asks/2026-12-17-story-text-questions.md";

// The cited answer line is an approval of Q-01 only if it sits in the Answers section and that section quotes
// Stephen's "1 a" on its Verbatim line.
function approvalCited(project, r) {
  for (const c of r.src || []) {
    if (!c.startsWith(ANSWERS + ":")) continue;
    const res = citeLines(project, c);
    if (res.error || res.line === null) continue;
    const head = res.lines.slice(0, res.line).map((l, i) => [l, i]).filter(([l]) => /^## /.test(l)).pop();
    if (!head || !/^## Answers\b/.test(head[0])) continue;
    const section = res.lines.slice(head[1], res.line);
    const verbatim = section.find((l) => /^Verbatim: /.test(l));
    const line = res.lines[res.line - 1];
    if (verbatim && /"1 a,/.test(verbatim) && /Q-01 \(a\)/.test(line) && /approved/i.test(line)) return true;
  }
  return false;
}

const IDS = { debt: "SkTr_TXT_D227_DebtSlate", receipt: "SkTr_TXT_D227_Receipt" };

run(async () => {
  const argv = process.argv.slice(2);
  const rows = loadRows(argv);
  const maps = loadStageMaps(argv);
  const project = projectDir(argv);
  const questions = readText(path.resolve(REPO_ROOT, argValue(argv, "--questions", "docs/parts/WP-079/questions-for-stephen.md")));
  const failures = [];
  const fail = (key, msg) => failures.push({ key, msg });
  const betrayal = maps.find((m) => m.quest === "SkTr_Story_Betrayal");
  const placed = new Set((betrayal ? betrayal.stages : []).flatMap((s) => s.texts || []));

  if (argv.includes("--approval-words")) {
    const lines = readText(path.join(project, ...ANSWERS.split("/"))).split("\n");
    const at = lines.findIndex((l) => /^## Answers\b/.test(l));
    if (at < 0) fail("answers", "no Answers section in " + ANSWERS);
    const next = at < 0 ? -1 : lines.findIndex((l, i) => i > at && /^## /.test(l));
    const section = at < 0 ? [] : lines.slice(at + 1, next < 0 ? lines.length : next);
    const verbatim = section.find((l) => /^Verbatim: "/.test(l));
    if (!verbatim) fail("answers", "the Answers section quotes no Verbatim reply");
    else if (!/^Verbatim: "1 a,/.test(verbatim)) fail("answers", "Stephen's first answer is not 1 a: " + verbatim);
    if (!section.some((l) => /^- Q-01 \(a\) both D227 slates approved as written\.$/.test(l))) fail("answers", "no reading of 1 a as Q-01 (a) approved as written");
    const q01 = questions.split("\n## ").find((b) => b.startsWith("Q-01 ")) || "";
    if (!/^Options: \(a\) approve both as written;/m.test(q01)) fail("Q-01", "option (a) of Q-01 is not approve both as written");
    for (const [kind, label] of [["debt", "Debt slate"], ["receipt", "Receipt"]]) {
      const m = new RegExp("^- " + label + " \\([^)]*\\): \"(.*)\"$", "m").exec(q01);
      const r = rows.find((x) => x.id === IDS[kind]);
      if (!m) fail(IDS[kind], "no " + label + " draft in Q-01");
      else if (!r) fail(IDS[kind], "row missing");
      else if (r.text !== m[1].split(" / ").join("\n")) fail(IDS[kind], "row text is not the Q-01 draft Stephen approved as written");
    }
    return decide(argv, failures, "D227 APPROVED AS WRITTEN", "CONTROL FLAGGED D227 APPROVAL", ["Stephen's reply (" + ANSWERS + "): " + (verbatim || "none")]);
  }

  for (const [kind, id] of Object.entries(IDS)) {
    const r = rows.find((x) => x.id === id);
    if (!r) {
      fail(id, "row missing");
      continue;
    }
    const all = rowStrings(r).join("\n");
    if (r.speaker !== "Broker") fail(id, "not a Broker card");
    for (const d of ["D227", "D155"]) if (!(r.d || []).includes(d)) fail(id, "does not cite " + d);
    if (r.status) fail(id, "still waits (status " + r.status + "); Stephen approved Q-01");
    if (r.basis !== "approved") fail(id, "basis is not approved");
    if (!approvalCited(project, r)) fail(id, "does not cite Stephen's Q-01 approval in the Answers section of " + ANSWERS);
    if (!/\[orbit\]/.test(r.text)) fail(id, "does not name the orbit ([orbit] token)");
    if (!/\[orbit\] = the Counting Room orbit/.test(r.when || "")) fail(id, "[orbit] is not defined as the Counting Room orbit");
    if (/paid[\s-]*in[\s-]*full/i.test(all) || /paid[\s-]*up\b/i.test(all)) fail(id, "says paid in full");
    if (!/room's open/i.test(r.text)) fail(id, "does not say the room is open");
    if (kind === "debt" && !/buy my own paper back/i.test(r.text)) fail(id, "debt slate lacks the D155 route (buy my own paper back)");
    if (kind === "receipt" && (!/^RECEIPT\b/.test(r.text) || !/COLLECTED/.test(r.text))) fail(id, "receipt does not read as the Broker's receipt (RECEIPT, COLLECTED)");
    if (!placed.has(id)) fail(id, "not on SkTr_Story_Betrayal's stage map");
  }
  if (!/^## Q-01 .*D227/m.test(questions)) fail("Q-01", "no review question for the D227 texts");
  return decide(argv, failures, "D227 SLATES OK", "CONTROL FLAGGED D227", ["D227 rows checked: " + Object.values(IDS).join(", ")]);
});
