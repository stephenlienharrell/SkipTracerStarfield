// WP-002 clause (final audit §6): "the first-hour tests of §3.7 "B1 step 0" each have a recorded result in
// `docs/parts/WP-002/first-hour.md` before WP-004 starts (runnable: a Node check that every row of the table has a
// result and an evidence path)".
// The FH ids and the codes each test settles are parsed from first-hour-3.7.md (the committed §3.7 snapshot); MASTER-PLAN
// §3.7 numbering is used (plan/03 §3.6 lists tests 10-12 in another order: its 10 is FH-12, its 11 is FH-11, its 12 is FH-10).
// Table columns: FH | Test | Settles | Result | Evidence | Contradicts plan. Each FH id once; Settles must name the
// first code §3.7 gives (so a row cannot carry another test's result); Result not empty or pending; Evidence one or
// more paths (separated by ";" or "<br>") that each exist: relative to the evidence folder, repo-relative
// (tests/..., docs/...), or E:\SkipTracerDev\evidence\WP-002\... (mapped to the evidence folder); Contradicts plan yes or no.
// m0 contract rev 5 (wp-002-block.md): FH-8b is outside the row check (firstHourExempt(): it may be listed or not, and
// is not checked), and FH-4's result may be "blocked: no .NET SDK (§1.2 N24), §2.2 default mode" (any recorded result
// that is not pending passes). Control for the exemption staying narrow: fixtures/bad-first-hour-fh8-missing (E_ROW).
//   node tools/gates/wp-002/check-first-hour.mjs [--evidence DIR] [--table FILE] [--must-flag CODE]   prints FIRST HOUR TABLE COMPLETE
import { existsSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, devRoot, firstHourExempt, parseTables, readTextFile, run, snapshotText, winInside, winNorm } from "./lib.mjs";

run("FIRST HOUR TABLE COMPLETE", ({ ev, args, flag }) => {
  const spec = parseTables(snapshotText("first-hour-3.7.md")).find((t) => /^#$/.test(t.header[0]));
  if (!spec) throw new Error("first-hour-3.7.md: table missing");
  const exempt = firstHourExempt();
  const want = spec.rows.filter((r) => !exempt.includes(r[0])).map((r) => ({ id: r[0], code: /\b((?:P|TP)-\d+b?)\b/.exec(r[2])?.[1] }));
  if (want.length < 2 || want.some((w) => !/^FH-\d+$/.test(w.id) || !w.code)) throw new Error("first-hour-3.7.md: rows not parsed");
  const text = args.table ? readTextFile(path.resolve(process.cwd(), args.table)) : ev.text("first-hour.md");
  const t = parseTables(text).find((x) => /^fh$/i.test(x.header[0]));
  if (!t) return flag("E_TABLE", "no table whose first column is FH");
  const col = (re) => t.header.findIndex((h) => re.test(h));
  const c = { settles: col(/^settles$/i), result: col(/^result$/i), evidence: col(/^evidence$/i), contra: col(/^contradicts plan$/i) };
  for (const [k, i] of Object.entries(c)) if (i < 0) return flag("E_TABLE", `column ${k} missing (FH | Test | Settles | Result | Evidence | Contradicts plan)`);
  const evDir = ev.dir;
  const evWin = path.win32.join(devRoot(), "evidence", "WP-002");
  const exists = (p) => {
    const w = winNorm(p);
    if (/^[A-Za-z]:\\/.test(w)) {
      if (!winInside(w, evWin)) return false;
      const rel = path.win32.relative(evWin, w).split("\\").join("/");
      return ev.has(rel);
    }
    const posix = p.replace(/\\/g, "/").replace(/^\.\//, "");
    if (posix.split("/").includes("..")) return false;
    if (/^(tests|docs|tools)\//.test(posix)) return existsSync(path.join(REPO_ROOT, ...posix.split("/")));
    return ev.has(posix) || existsSync(path.join(evDir, ...posix.split("/")));
  };
  for (const w of want) {
    const rows = t.rows.filter((r) => r[0] === w.id);
    if (rows.length !== 1) { flag("E_ROW", `${w.id}: ${rows.length} rows (need exactly one)`); continue; }
    const r = rows[0];
    if (!new RegExp(`\\b${w.code}\\b`).test(r[c.settles] ?? "")) flag("E_WRONG_TEST", `${w.id}: Settles "${r[c.settles]}" does not name ${w.code}; the row may hold another test (see the numbering note)`);
    if (!r[c.result] || /^(pending|tbd|todo|not run|-|n\/a)$/i.test(r[c.result])) flag("E_NO_RESULT", `${w.id}: no result`);
    const paths = (r[c.evidence] ?? "").split(/\s*(?:;|<br\s*\/?>)\s*/i).map((s) => s.replace(/^`|`$/g, "").trim()).filter(Boolean);
    if (!paths.length) flag("E_NO_EVIDENCE", `${w.id}: no evidence path`);
    for (const p of paths) if (!exists(p)) flag("E_EVIDENCE_MISSING", `${w.id}: evidence ${p} does not exist`);
    if (!/^(yes|no)$/i.test(r[c.contra] ?? "")) flag("E_CONTRA", `${w.id}: Contradicts plan must be yes or no`);
  }
  for (const r of t.rows) if (!want.some((w) => w.id === r[0]) && !exempt.includes(r[0])) flag("E_ROW", `unknown row ${r[0]}`);
});
