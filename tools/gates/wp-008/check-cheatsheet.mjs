// WP-008 acceptance: "every console command marked [Unverified-SF] in plan/03 §8.4 (§8.1-§8.3: ...) is tried ...
// and recorded in the cheat sheet as working, with the exact syntax, or not working (runnable: a Node script checks
// the cheat sheet has a result row for every command in that list)", plus the rows of the added clauses (namespaced
// cgf, cgf timing, DumpPapyrusStacks, bEnableProfiling, the Time row).
// The required list is read from the snapshots (tests/gates/WP-008/wp-008-block.md and plan03-snapshot.md), not typed
// here: the backticked commands inside the block's "(§8.1-§8.3: ...)" list, and every [Unverified-SF] command of the
// plan/03 §8.1 and §8.3 snapshot; a command the key table cannot map is an error.
//   node tools/gates/wp-008/check-cheatsheet.mjs [--sheet FILE] [--mode skeleton|results] [--evidence DIR]
//        [--time-row] [--must-flag CODE]
// skeleton: one row per key; Works is yes, no, partial or "not run"; syntax and evidence cells are filled.
// results (bor): Works is yes, no or partial (the wait-menu method may be "not run": Stephen absent); every row the
//   evidence can decide agrees with tools/gates/wp-008/derive.mjs; every Evidence cell names a file under
//   tests/gates/WP-008/evidence/ that exists, or a screenshot name that a run.json records with its SHA-256.
// --time-row: the Time methods table has one row per method of plan/03 §8.3 and the main table's `time` row lists
//   exactly the methods whose Works is yes, in the plan's order, joined by " > " ("none" if none work).
// Tokens: CHEATSHEET ROWS OK <n> keys | CHEATSHEET RESULTS OK <n> keys | TIME ROW OK <methods>
import path from "node:path";
import { derive } from "./derive.mjs";
import { DEFAULT_EVIDENCE, PARTS_DIR, TIME_KEYS, WORKS, mdTable, readText, repoPath, run } from "./lib08.mjs";
import { evidenceOk, requiredKeys } from "./sheet08.mjs";

run("CHEATSHEET", ({ opt, flag }) => {
  const sheetPath = repoPath(opt.sheet || path.join(PARTS_DIR, "console-cheatsheet.md"));
  const text = readText(sheetPath);
  const mode = opt.mode || "skeleton";
  const keys = requiredKeys(flag);
  const rows = mdTable(text, ["Key", "Command", "Exact syntax", "Works", "How tried", "Result", "Evidence"]);
  if (!rows) { flag("E_TABLE", "no main table with Key | Command | Exact syntax | Works | How tried | Result | Evidence"); return; }
  const trows = mdTable(text, ["Method", "How", "game_days before", "game_days after", "Hours passed", "Timer fired", "Works", "Evidence"]);
  if (!trows) { flag("E_TABLE", "no Time methods table"); return; }
  const byKey = new Map();
  for (const r of rows) {
    const k = r.Key.replace(/`/g, "");
    if (byKey.has(k)) flag("E_DUP", `key ${k} has two rows (line ${r.__line})`);
    byKey.set(k, r);
  }
  for (const k of keys) if (!byKey.has(k)) flag("E_MISSING_ROW", `no row for ${k}`);
  const ev = repoPath(opt.evidence || DEFAULT_EVIDENCE);
  const d = mode === "results" ? derive(ev) : null;
  for (const [k, r] of byKey) {
    if (!r["Exact syntax"]) flag("E_SYNTAX", `${k}: Exact syntax is empty`);
    if (!r.Evidence) flag("E_EVIDENCE", `${k}: Evidence is empty`);
    if (!WORKS.includes(r.Works)) flag("E_WORKS", `${k}: Works is "${r.Works}", not one of ${WORKS.join(", ")}`);
    if (mode === "results") {
      if (r.Works === "not run") flag("E_NOT_RUN", `${k}: not run`);
      if (!r.Result) flag("E_RESULT", `${k}: Result is empty`);
      const fact = d.facts[k];
      if (fact && fact.works && fact.works !== r.Works) flag("E_DISAGREES", `${k}: sheet says ${r.Works}, the evidence says ${fact.works} (${fact.why})`);
      if (k === "cgf-timing" && fact && fact.when && !(fact.when === "open" ? /at once/i : /after/i).test(r.Result)) flag("E_DISAGREES", `cgf-timing: the Result must say ${fact.when === "open" ? "at once" : "after"} (${fact.why})`);
      const e = evidenceOk(r.Evidence, d.runs, ev);
      if (e) flag("E_EVIDENCE", `${k}: ${e}`);
    }
  }
  const tk = new Map(trows.map((r) => [r.Method.replace(/`/g, ""), r]));
  for (const m of TIME_KEYS) if (!tk.has(m)) flag("E_MISSING_ROW", `no Time methods row for ${m}`);
  for (const [m, r] of tk) {
    if (!WORKS.includes(r.Works)) flag("E_WORKS", `time ${m}: Works is "${r.Works}"`);
    if (mode === "results") {
      if (r.Works === "not run" && m !== "waitmenu-stephen") flag("E_NOT_RUN", `time ${m}: not run`);
      const t = d.time[m];
      if (!t) flag("E_NO_TIME_EVIDENCE", `time ${m}: no SKTR|W08|time|${m} line in any run`);
      else if (t.works !== r.Works) flag("E_DISAGREES", `time ${m}: sheet says ${r.Works}, the evidence says ${t.works} (${t.why})`);
      else if (t.works !== "not run" && t.gttimer !== "na" && r["Timer fired"] !== (t.gttimer === "1" ? "yes" : "no")) flag("E_DISAGREES", `time ${m}: Timer fired says ${r["Timer fired"]}, the evidence says gttimer=${t.gttimer}`);
      const e = evidenceOk(r.Evidence, d.runs, ev);
      if (e) flag("E_EVIDENCE", `time ${m}: ${e}`);
    }
  }
  if (opt["time-row"]) {
    const timeRow = byKey.get("time");
    if (!timeRow) return;
    const want = TIME_KEYS.filter((m) => tk.get(m) && tk.get(m).Works === "yes");
    if (timeRow.Works === "not run" && mode !== "results" && !want.length) return "TIME ROW OK not run (skeleton)";
    const got = timeRow["Exact syntax"].replace(/`/g, "").split(">").map((s) => s.trim()).filter(Boolean);
    const expect = want.length ? want : ["none"];
    if (got.join("|") !== expect.join("|")) flag("E_TIME_ROW", `time row lists "${got.join(" > ")}", the methods that work in plan order are "${expect.join(" > ")}"`);
    return `TIME ROW OK ${expect.join(" > ")}`;
  }
  return mode === "results" ? `RESULTS OK ${byKey.size} keys` : `ROWS OK ${byKey.size} keys`;
});
