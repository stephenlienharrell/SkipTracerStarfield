#!/usr/bin/env node
// WP-023 leaf-wp-023.1: the WP-023 documents say what the code does.
//   docs/parts/WP-023/g26b-plan.md: has the three steps (the SF1Edit read, the single-response test, the answer and the
//     byte-copy fallback with the renamed lip check); names every reference, copy and control variant that
//     tests/gates/WP-023/bor/proto/voice-files.csv holds, with its WEM File number; names every INFO the read dumps   E_PLAN
//   docs/parts/WP-023/voice-conversion.md: the Wwise version and conversion name are the ones tools/pc/sktr_wwise.py
//     uses                                                                                                          E_CONV
//   docs/parts/WP-023/gate-results.md: a row for G-26a, G-26b, G-26c, G-38 and the pipeline facts                  E_RESULTS
//   docs/parts/WP-002/first-hour.md: FH-8b's result is recorded before the packing test (PASS for own-plugin voice,
//     the file name is the response's WEM File value): the digits a medium plugin's voice file uses                 E_FH8B
//   --control: the same checks on copies broken in memory must flag each code; prints DOCS CONTROL FLAGGED n=<k>
// Prints WP023 DOCS OK.
import path from "node:path";
import { REPO_ROOT, DOCS_DIR, PROTO_DIR, readText, csvObjects, parseArgs, finish } from "./lib.mjs";

const { flags } = parseArgs();
const load = () => ({
  plan: readText(path.join(DOCS_DIR, "g26b-plan.md")),
  conv: readText(path.join(DOCS_DIR, "voice-conversion.md")),
  res: readText(path.join(DOCS_DIR, "gate-results.md")),
  fh: readText(path.join(REPO_ROOT, "docs", "parts", "WP-002", "first-hour.md")),
  wwise: readText(path.join(REPO_ROOT, "tools", "pc", "sktr_wwise.py")),
  pas: readText(path.join(REPO_ROOT, "tests", "gates", "WP-023", "bor", "xedit", "SkTr_WP023SharedInfo.pas")),
});
const ROWS = csvObjects(readText(path.join(PROTO_DIR, "voice-files.csv"))).rows;
export function check(d) {
  const P = [];
  const add = (c, t) => P.push([c, t]);
  for (const h of ["## Step 1", "## Step 2", "## Step 3"]) if (!d.plan.includes(h)) add("E_PLAN", `g26b-plan.md has no '${h}'`);
  if (!/byte copy/i.test(d.plan) || !/drives the face/.test(d.plan)) add("E_PLAN", "g26b-plan.md does not give the byte-copy fallback and the renamed-lip check");
  for (const r of ROWS.filter((x) => /^(ref-|ctl-|bytecopy|player-)/.test(x.variant))) {
    if (!d.plan.includes("`" + r.variant + "`")) add("E_PLAN", `g26b-plan.md does not name the variant ${r.variant}`);
    if (!new RegExp(r.wem_file, "i").test(d.plan) && !/^player-/.test(r.variant) && r.line_key !== "Inevitable_i1") add("E_PLAN", `g26b-plan.md does not give ${r.line_key} ${r.variant}'s WEM File ${r.wem_file}`);
  }
  const wanted = (/WANTED = ',([^']*),'/.exec(d.pas) || [, ""])[1].split(",").filter(Boolean);
  if (!wanted.length) add("E_PLAN", "the SF1Edit script has no wanted list");
  for (const w of wanted) if (!d.plan.includes(w)) add("E_PLAN", `g26b-plan.md does not name the dumped INFO ${w}`);
  const ver = (/Wwise(\d+\.\d+\.\d+\.\d+)/.exec(d.wwise) || [])[1], conv = (/DEFAULT_CONVERSION = "([^"]+)"/.exec(d.wwise) || [])[1];
  if (!ver || !d.conv.includes(ver)) add("E_CONV", `voice-conversion.md does not give the Wwise version ${ver}`);
  if (!conv || !d.conv.includes(conv)) add("E_CONV", `voice-conversion.md does not give the conversion ${conv}`);
  for (const g of ["G-26a", "G-26b", "G-26c", "G-38", "pipeline"]) if (!new RegExp(`^\\| ${g} \\|`, "m").test(d.res)) add("E_RESULTS", `gate-results.md has no row for ${g}`);
  const row = d.fh.split("\n").find((l) => /^\| FH-8 \|/.test(l)) || "";
  if (!/FH-8b/.test(row) || !/PASS/.test(row) || !/WEM File/.test(row)) add("E_FH8B", "first-hour.md's FH-8 row does not record FH-8b PASS and the WEM File naming");
  return P;
}
if (flags["--control"]) {
  const muts = [
    ["E_PLAN", (d) => { d.plan = d.plan.replace(/`ctl-nopath`/g, "the control"); }],
    ["E_PLAN", (d) => { d.plan = d.plan.replace("## Step 3", "## Afterwards"); }],
    ["E_CONV", (d) => { d.conv = d.conv.replace(/2021\.1\.10\.7883/g, "2023.1.0.1"); }],
    ["E_RESULTS", (d) => { d.res = d.res.replace(/^\| G-26c \|.*$/m, ""); }],
    ["E_FH8B", (d) => { d.fh = d.fh.replace(/^(\| FH-8 \|.*)PASS/m, "$1FAIL"); }],
  ];
  const fails = [], notes = [];
  for (const [code, m] of muts) {
    const d = load(); m(d);
    const hit = check(d).find(([c]) => c === code);
    if (hit) notes.push("flagged: " + hit.join(" ")); else fails.push(`control ${code} not flagged`);
  }
  finish(fails, `DOCS CONTROL FLAGGED n=${muts.length - fails.length}`, notes);
} else finish(check(load()).map((p) => p.join(" ")), "WP023 DOCS OK");
