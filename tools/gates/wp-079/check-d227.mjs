#!/usr/bin/env node
// leaf-wp-079.1 D227 check: the two Broker slates for betrayers (debt slate and receipt).
//
// Asserts, on docs/text/data/*.json (or a --data fixture):
//   - both rows exist (SkTr_TXT_D227_DebtSlate, SkTr_TXT_D227_Receipt), are Broker cards, cite D227 and D155,
//     and wait for Stephen's review (status for-review, question Q-01 in the questions file);
//   - both name the Counting Room's orbit: they print the [orbit] token and their "when" defines [orbit] as the
//     Counting Room orbit;
//   - neither says "paid in full" (in any spacing, case or hyphenation) nor "paid up";
//   - the debt slate carries the D155 route (buying the paper back), the receipt reads as a receipt (RECEIPT,
//     the D119 COLLECTED stamp) and says the room is open;
//   - both are placed on SkTr_Story_Betrayal's stage map.
// Controls: --data <fixture> --stage-maps <fixture> --must-flag k1,k2 [--must-pass k3].
import path from "node:path";
import { run, argValue, loadRows, loadStageMaps, readText, decide, rowStrings, REPO_ROOT } from "./lib.mjs";

const IDS = { debt: "SkTr_TXT_D227_DebtSlate", receipt: "SkTr_TXT_D227_Receipt" };

run(async () => {
  const argv = process.argv.slice(2);
  const rows = loadRows(argv);
  const maps = loadStageMaps(argv);
  const questions = readText(path.resolve(REPO_ROOT, argValue(argv, "--questions", "docs/parts/WP-079/questions-for-stephen.md")));
  const failures = [];
  const fail = (key, msg) => failures.push({ key, msg });
  const betrayal = maps.find((m) => m.quest === "SkTr_Story_Betrayal");
  const placed = new Set((betrayal ? betrayal.stages : []).flatMap((s) => s.texts || []));

  for (const [kind, id] of Object.entries(IDS)) {
    const r = rows.find((x) => x.id === id);
    if (!r) {
      fail(id, "row missing");
      continue;
    }
    const all = rowStrings(r).join("\n");
    if (r.speaker !== "Broker") fail(id, "not a Broker card");
    for (const d of ["D227", "D155"]) if (!(r.d || []).includes(d)) fail(id, "does not cite " + d);
    if (r.status !== "for-review") fail(id, "status is not for-review");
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
