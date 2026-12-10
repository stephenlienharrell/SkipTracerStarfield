#!/usr/bin/env node
// leaf-wp-006.1: the bor lookup script tests/gates/WP-006/bor/SkTr_Lookup006.pas passes the SF1Edit read-only rules
// (tools/pc/xedit/readonly-rules.json) through tools/pc/sktr_xedit.py check-script, the same refusal sktr_xedit.py run
// applies before it starts SF1Edit, and saves its report only under SkTr-reports\. Positive control (--control): a temp
// copy with one SetElementEditValues call is refused. Prints LOOKUP SCRIPT READ-ONLY (or CONTROL FLAGGED WRITE).
import path from "node:path";
import { writeFileSync, readFileSync } from "node:fs";
import { py, fromRoot, tmpDir, rmTree, finish } from "../wp-005/lib.mjs";

const PAS = fromRoot("tests", "gates", "WP-006", "bor", "SkTr_Lookup006.pas");
const tool = fromRoot("tools", "pc", "sktr_xedit.py");
if (process.argv.includes("--control")) {
  const d = tmpDir("sktr-wp006-pas-");
  try {
    const bad = path.join(d, "SkTr_Lookup006.pas");
    writeFileSync(bad, readFileSync(PAS, "utf8").replace("Report.Add(Line('marker', e));", "Report.Add(Line('marker', e)); SetElementEditValues(e, 'EDID', 'x');"));
    const r = py([tool, "check-script", bad]);
    finish(r.code !== 0 && /SetElementEditValues/.test(r.all) ? [] : ["the write call was not refused: " + r.all.trim()], "CONTROL FLAGGED WRITE");
  } finally { rmTree(d); }
} else {
  const r = py([tool, "check-script", PAS]);
  const text = readFileSync(PAS, "utf8");
  const probs = [];
  if (r.code !== 0 || !/READ-ONLY/.test(r.out)) probs.push(r.all.trim());
  if (!/SaveToFile\(ProgramPath \+ 'SkTr-reports\\SkTr_Lookup006\.txt'\)/.test(text)) probs.push("the report is not saved as SkTr-reports\\SkTr_Lookup006.txt");
  if (!/LOOKUP006 END/.test(text)) probs.push("no LOOKUP006 END line (render-cells.mjs pick needs it)");
  finish(probs, "LOOKUP SCRIPT READ-ONLY");
}
