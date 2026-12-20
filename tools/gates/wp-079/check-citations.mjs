#!/usr/bin/env node
// leaf-wp-079.1 citation and faithfulness checks on docs/text/data/*.json.
//
//   --rule schema    every row has a unique SkTr_TXT_ id, a known category, record field and basis, non-empty text.
//   --rule cite      every row cites at least one D-ID, each a Decided row of story/decisions.md (read at run time),
//                    and at least one source; every cited file exists (project files, or repo: paths), every cited
//                    line is in range, and the row's quote is on its first cited line.
//   --rule verbatim  every row marked basis "verbatim" or "approved" is word-for-word in its first source: each line
//                    of the text is found in the cited line or the lines after it (normalised: markdown marks, quotes,
//                    dashes, spacing). "approved" rows are drafts Stephen approved (docs/parts/WP-079/approved-*.md, his
//                    answers in plan/asks/); they also cite the answer. Rows marked "adapted", "derived" or "drafted"
//                    only need the quote (rule cite).
//   --rule status    a row whose status names a question (question:Q-nn) points at a question that exists in
//                    docs/parts/WP-079/questions-for-stephen.md.
// Controls: --data <fixture folder> --must-flag k1,k2 --must-pass k3 (keys are row ids).
import path from "node:path";
import { run, argValue, projectDir, loadRows, loadDecisions, citeLines, norm, decide, readText, REPO_ROOT } from "./lib.mjs";

const CATS = new Set(["juno", "deal", "closing", "marrick", "merriday", "misc", "burned", "board", "mags", "minor", "dossier",
  "warnings", "quest", "betrayal", "firstmark", "callsign", "epilogue", "reward", "venator", "contact", "tells", "settings", "help"]);
const RECORDS = new Set(["QUST.FULL", "QUST.NNAM", "QUST.CNAM", "MESG.FULL", "MESG.DESC", "BOOK.DESC", "TMLM.BODY", "TMLM.ITEM", "PERK.DESC"]);
const BASES = new Set(["verbatim", "approved", "adapted", "derived", "drafted"]);

function questionIds(file) {
  const ids = new Set();
  for (const l of readText(file).split("\n")) {
    const m = /^## (Q-\d\d)\b/.exec(l);
    if (m) ids.add(m[1]);
  }
  return ids;
}

run(async () => {
  const argv = process.argv.slice(2);
  const rule = argValue(argv, "--rule", "");
  const project = projectDir(argv);
  const rows = loadRows(argv);
  const failures = [];
  const fail = (key, msg) => failures.push({ key, msg });
  const notes = [];

  if (rule === "schema") {
    const seen = new Set();
    for (const r of rows) {
      const k = r.id || "(no id) in " + r._file;
      if (!/^SkTr_TXT_[A-Za-z0-9_]+$/.test(r.id || "")) fail(k, "id is not SkTr_TXT_<name>");
      if (seen.has(r.id)) fail(k, "duplicate id");
      seen.add(r.id);
      if (!CATS.has(r.cat)) fail(k, "unknown category " + r.cat);
      if (!RECORDS.has(r.record)) fail(k, "unknown record field " + r.record);
      if (!BASES.has(r.basis)) fail(k, "unknown basis " + r.basis);
      if (typeof r.text !== "string" || !r.text.trim()) fail(k, "empty text");
      if (r.buttons && !Array.isArray(r.buttons)) fail(k, "buttons is not a list");
      if (!r.edid || !/^SkTr_[A-Za-z0-9_]+$/.test(r.edid)) fail(k, "missing or bad suggested EditorID");
    }
    notes.push("rows: " + rows.length + " in " + new Set(rows.map((r) => r._file)).size + " files");
    return decide(argv, failures, "TEXT SCHEMA OK", "CONTROL FLAGGED SCHEMA", notes);
  }

  if (rule === "cite") {
    const dec = loadDecisions(project);
    if (dec.size < 100) throw new Error("decisions.md parse found only " + dec.size + " rows");
    let cites = 0;
    for (const r of rows) {
      const k = r.id;
      if (!Array.isArray(r.d) || !r.d.length) fail(k, "no D-ID");
      for (const d of r.d || []) {
        const st = dec.get(d);
        if (!st) fail(k, d + " is not a row of story/decisions.md");
        else if (!/^Decided\b/.test(st) || /Proposed|Open/i.test(st)) fail(k, d + " is " + st + ", not Decided");
      }
      if (!Array.isArray(r.src) || !r.src.length) {
        fail(k, "no source");
        continue;
      }
      r.src.forEach((c, i) => {
        cites++;
        const res = citeLines(project, c);
        if (res.error) return fail(k, res.error);
        if (i === 0) {
          if (res.line === null) return fail(k, "first source has no line number: " + c);
          if (!r.quote || !norm(res.lines[res.line - 1]).includes(norm(r.quote))) fail(k, "quote not on " + c + ": " + r.quote);
        }
      });
    }
    notes.push("rows: " + rows.length + "; citations resolved: " + cites + "; decision rows read: " + dec.size);
    return decide(argv, failures, "TEXT CITATIONS OK", "CONTROL FLAGGED CITATIONS", notes);
  }

  if (rule === "verbatim") {
    let n = 0;
    for (const r of rows.filter((x) => x.basis === "verbatim" || x.basis === "approved")) {
      n++;
      const res = citeLines(project, r.src[0]);
      if (res.error || res.line === null) {
        fail(r.id, res.error || "no line");
        continue;
      }
      const parts = r.text.split("\n").map((s) => norm(s)).filter(Boolean);
      let at = res.line - 1;
      const limit = Math.min(res.lines.length, res.line - 1 + parts.length + 12);
      for (const p of parts) {
        let found = -1;
        for (let i = at; i < limit; i++) {
          if (norm(res.lines[i]).includes(p)) {
            found = i;
            break;
          }
        }
        if (found < 0) {
          fail(r.id, "not word-for-word in " + r.src[0] + ": " + p);
          break;
        }
        at = found;
      }
    }
    notes.push("verbatim and approved rows checked: " + n);
    return decide(argv, failures, "VERBATIM ROWS FAITHFUL", "CONTROL FLAGGED VERBATIM", notes);
  }

  if (rule === "status") {
    const qfile = path.resolve(REPO_ROOT, argValue(argv, "--questions", "docs/parts/WP-079/questions-for-stephen.md"));
    const qs = questionIds(qfile);
    let n = 0;
    for (const r of rows) {
      if (!r.status) continue;
      const m = /^question:(Q-\d\d)$/.exec(r.status);
      if (m) {
        n++;
        if (!qs.has(m[1])) fail(r.id, "status names " + m[1] + ", which is not in the questions file");
      } else if (r.status !== "for-review") fail(r.id, "unknown status " + r.status);
    }
    notes.push("rows waiting on a question: " + n + "; questions in the file: " + qs.size);
    return decide(argv, failures, "TEXT STATUS OK", "CONTROL FLAGGED STATUS", notes);
  }
  throw new Error("--rule must be schema, cite, verbatim or status");
});
