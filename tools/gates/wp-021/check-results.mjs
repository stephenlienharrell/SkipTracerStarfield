#!/usr/bin/env node
// docs/parts/WP-021/gate-results.md against the bor evidence. Modes:
//   --skeleton  (cloud, leaf-wp-021.1) every measured table holds exactly the rows the evidence readers give for an
//               empty evidence folder (all "not run"), the answer lines say "not recorded", the load message table is
//               "not run" and the Gaps section holds a GAP: line. Token RESULTS SKELETON OK.
//   --fill      (bor) writes the measured tables from --evidence into the doc in place. Load message: captures is
//               measured; a message cell already written by a person is kept, else it becomes "TO WRITE". Token
//               RESULTS FILLED <n> tables.
//   --check     (bor) every measured table equals what the evidence gives (E_TABLE_MISSING, E_ROW_MISSING,
//               E_ROW_MISMATCH); every load message cell is written (E_MESSAGE_EMPTY). Token RESULTS MATCH EVIDENCE.
//   --answer    (bor) G15-ANSWER is Yes/No/Partial and equals the rule in evidence-lib.mjs ruleAnswer (E_ANSWER_MISSING,
//               E_ANSWER_RULE; a Yes becomes Partial when the Load message table records that a removed or reload
//               load waited for a click); G15-BRANCH names "documented uninstall path" or "revert to a pre-install save" and
//               fits the answer (E_BRANCH); G15-EVIDENCE is written (E_EVIDENCE). Token G15 ANSWER RECORDED <answer>.
// Options: --doc FILE (default docs/parts/WP-021/gate-results.md), --at REV (read the doc as committed at git revision
// REV, read-only: --skeleton --at <the commit the cloud leaf handed to bor> checks the hand-off skeleton after the bor
// run has filled the doc), --evidence DIR, --must-flag CODE,... (control).
import path from "node:path";
import { writeFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { parseArgs, finish, finishControl, readText, tableUnder, row, splitRow, RESULTS_DOC, EVIDENCE, REPO_ROOT } from "./lib.mjs";
import { TABLES, tableMessageCaptures, ruleAnswer } from "./evidence-lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--doc", "--at", "--evidence", "--must-flag"]);
const doc = flags["--doc"] ? path.resolve(REPO_ROOT, flags["--doc"]) : RESULTS_DOC;
const NOWHERE = path.join(REPO_ROOT, "tests", "gates", "WP-021", "fixtures", "no-such-evidence");
const evidence = flags["--skeleton"] ? NOWHERE : (flags["--evidence"] ? path.resolve(REPO_ROOT, flags["--evidence"]) : EVIDENCE);
const findings = [];
const add = (code, msg) => findings.push({ code, msg });
const MESSAGE = "Load message";
const UNWRITTEN = /^(|not run|to write|-)$/i;

function answers(md) {
  const get = (k) => { const m = new RegExp("^" + k + ":[ \\t]*(.*)$", "m").exec(md); return m ? m[1].trim() : null; };
  return { answer: get("G15-ANSWER"), branch: get("G15-BRANCH"), evidence: get("G15-EVIDENCE") };
}

function expectedMessageRows(md, fill) {
  const have = new Map((tableUnder(md, MESSAGE) || []).map((r) => [r[0], r[2] || ""]));
  return tableMessageCaptures(evidence).map(([sid, caps]) => {
    if (caps === "not run") return [sid, "not run", "not run"];
    const cell = have.get(sid) || "";
    return [sid, caps, fill && UNWRITTEN.test(cell.trim()) ? "TO WRITE" : cell];
  });
}

function compare(md, heading, want, { messageCol = false } = {}) {
  const got = tableUnder(md, heading);
  if (!got) { add("E_TABLE_MISSING", `no table under "## ${heading}"`); return; }
  want.forEach((w, i) => {
    const g = got[i];
    if (!g) { add("E_ROW_MISSING", `${heading}: row ${i + 1} (${w[0]}) missing`); return; }
    const cmpW = messageCol ? w.slice(0, 2) : w, cmpG = messageCol ? g.slice(0, 2) : g;
    if (cmpW.join("\u0001") !== cmpG.join("\u0001")) add("E_ROW_MISMATCH", `${heading}: row ${i + 1} is ${row(g)}, evidence gives ${row(w)}`);
  });
  if (got.length > want.length) add("E_ROW_MISMATCH", `${heading}: ${got.length - want.length} extra row(s)`);
}

// Replace the body rows of the table under a heading, keeping its header and separator.
function replaceRows(md, heading, rows) {
  const lines = md.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim().toLowerCase() === ("## " + heading).toLowerCase());
  if (start < 0) throw new Error(`no heading "## ${heading}"`);
  let i = start + 1;
  while (i < lines.length && !lines[i].trim().startsWith("|")) { if (/^##\s/.test(lines[i])) throw new Error(`no table under "## ${heading}"`); i++; }
  const head = i, sep = i + 1;
  if (!splitRow(lines[sep] || "").every((c) => /^:?-{3,}:?$/.test(c))) throw new Error(`table under "## ${heading}" has no separator row`);
  let end = sep + 1;
  while (end < lines.length && lines[end].trim().startsWith("|")) end++;
  lines.splice(head + 2, end - (head + 2), ...rows.map(row));
  return lines.join("\n");
}

// The doc's text: the working file, or (--at REV) the blob committed at REV.
function docText() {
  if (!flags["--at"]) return existsSync(doc) ? readText(doc) : null;
  const relp = path.relative(REPO_ROOT, doc).split(path.sep).join("/");
  const r = spawnSync("git", ["show", `${flags["--at"]}:${relp}`], { cwd: REPO_ROOT, encoding: "utf8", windowsHide: true });
  return r.status === 0 ? r.stdout.replace(/\r\n/g, "\n") : null;
}
const docMd = docText();
if (flags["--at"] && flags["--fill"]) add("E_USAGE", "--fill writes the working file; it cannot take --at");
else if (docMd === null) add("E_TABLE_MISSING", `no results doc ${doc}${flags["--at"] ? " at " + flags["--at"] : ""}`);
else {
  let md = docMd;
  if (flags["--fill"]) {
    for (const [h, fn] of Object.entries(TABLES)) md = replaceRows(md, h, fn(evidence));
    md = replaceRows(md, MESSAGE, expectedMessageRows(md, true));
    writeFileSync(doc, md.replace(/\r\n/g, "\n"), "utf8");
    console.log(`RESULTS FILLED ${Object.keys(TABLES).length + 1} tables`);
  } else if (flags["--skeleton"] || flags["--check"]) {
    for (const [h, fn] of Object.entries(TABLES)) compare(md, h, fn(evidence));
    const msgWant = expectedMessageRows(md, false);
    compare(md, MESSAGE, msgWant, { messageCol: true });
    const got = tableUnder(md, MESSAGE) || [];
    for (const r of got) {
      if (flags["--skeleton"] && (r[1] !== "not run" || r[2] !== "not run")) add("E_ROW_MISMATCH", `${MESSAGE}: ${r[0]} should be "not run" in the skeleton`);
      if (flags["--check"] && r[1] !== "not run" && UNWRITTEN.test((r[2] || "").trim())) add("E_MESSAGE_EMPTY", `${MESSAGE}: ${r[0]} message not written ("${r[2] || ""}")`);
    }
    if (flags["--skeleton"]) {
      const a = answers(md);
      for (const k of ["answer", "branch", "evidence"]) if (a[k] !== "not recorded") add("E_ANSWER_SKELETON", `G15 ${k} line is "${a[k]}", expected "not recorded"`);
      if (!/^GAP: /m.test(md)) add("E_GAP_LINE", "no GAP: line under ## Gaps");
    }
  } else if (flags["--answer"]) {
    const a = answers(md);
    if (!a.answer || !/^(Yes|No|Partial)\b/.test(a.answer)) add("E_ANSWER_MISSING", `G15-ANSWER is "${a.answer}"`);
    else {
      // A load that waited for a click on a message is not a clean removal: a Yes of the evidence becomes Partial
      // when a person recorded such a click in the Load message table (removed or reload sessions).
      const clicked = (tableUnder(md, MESSAGE) || []).some((r) => r[0] !== "keep-a" && /\bclicked\b|waited for a click/i.test(r[2] || "")
        && !/no click|did not wait/i.test(r[2] || ""));
      const base = ruleAnswer(evidence), rule = base === "Yes" && clicked ? "Partial" : base;
      const given = /^(Yes|No|Partial)/.exec(a.answer)[1];
      if (given !== rule) add("E_ANSWER_RULE", `G15-ANSWER ${given} but the evidence gives ${rule}`);
      const b = (a.branch || "").toLowerCase();
      const doc_ = b.includes("documented uninstall path"), revert = b.includes("revert to a pre-install save");
      if (!doc_ && !revert) add("E_BRANCH", `G15-BRANCH "${a.branch}" names neither branch`);
      else if (given === "Yes" && !doc_) add("E_BRANCH", "answer Yes needs the documented uninstall path branch");
      else if (given === "No" && !revert) add("E_BRANCH", "answer No needs the revert to a pre-install save branch");
    }
    if (!a.evidence || a.evidence === "not recorded") add("E_EVIDENCE", "G15-EVIDENCE is not written");
  } else add("E_USAGE", "give --skeleton, --fill, --check or --answer");

}

if (flags["--must-flag"]) finishControl(new Set(findings.map((f) => f.code)), flags["--must-flag"]);
else if (flags["--fill"]) { if (findings.length) finish(findings.map((f) => `${f.code} ${f.msg}`), ""); }
else {
  const a = docMd !== null ? answers(docMd) : {};
  const token = flags["--skeleton"] ? "RESULTS SKELETON OK" : flags["--check"] ? "RESULTS MATCH EVIDENCE"
    : "G15 ANSWER RECORDED " + ((a.answer || "").split(/\s/)[0]);
  finish(findings.map((f) => `${f.code} ${f.msg}`), token);
}
