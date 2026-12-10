// WP-008 cloud gate: docs/parts/WP-008/bor-run.md is runnable as written and keeps the window budget.
//   node tools/gates/wp-008/check-runbook.mjs [--doc FILE] [--must-flag CODE]
// Checks:
//   E_RUN_ROW   the Run table has one row per RUNS entry (lib08.mjs) and one for the SF1Edit lookup, same session,
//               same input and same minutes
//   E_COMMAND   each game run's Command is exactly `node tests\gates\WP-008\bor\wp008.mjs run --run <ID> --bats ...
//               --ev tests\gates\WP-008\evidence`, and the same command appears in its session's section
//   E_PC_FREE   every no-input window row says "needs PC free"; the Stephen run says "Stephen present"
//   E_BUDGET    the window minutes add up to at most WINDOW_BUDGET_MINUTES (20), and the "Total:" line says the sum
//   E_CATALOG   each window session (W, S) hashes ContentCatalog.txt with `catalog ... session-catalog-<S>.txt --phase
//               start` before its first window command and `--phase end` after its last (plan/03 section 2 rule 11)
//   E_STEPHEN   the "What Stephen does himself" section names NEW, TUT-1, TUT-2, NEW-BASE and the console visits, and
//               the runbook never has Claude make those saves (no `save NEW`-style console line, library-add --how natural only)
// Control: fixtures/runbook/over-budget.md (E_BUDGET).
// Prints RUNBOOK OK <n> window runs <m> minutes
import path from "node:path";
import { PARTS_DIR, RUNS, WINDOW_BUDGET_MINUTES, XEDIT_MINUTES, mdTable, readText, repoPath, run } from "./lib08.mjs";

function section(text, title) {
  const i = text.search(new RegExp(`^## ${title}`, "m"));
  if (i < 0) return "";
  const rest = text.slice(i + 3);
  const j = rest.search(/^## /m);
  return j < 0 ? rest : rest.slice(0, j);
}

run("RUNBOOK OK", ({ opt, flag }) => {
  const doc = repoPath(opt.doc || path.join(PARTS_DIR, "bor-run.md"));
  const text = readText(doc);
  const rows = mdTable(text, ["Run", "Session", "Window", "Input", "Minutes", "Command"]);
  if (!rows) { flag("E_RUN_ROW", "no Run table"); return; }
  const want = [{ id: "SF1Edit lookup", session: "W", input: "none", minutes: XEDIT_MINUTES }, ...RUNS];
  let sum = 0;
  for (const w of want) {
    const r = rows.filter((x) => x.Run === w.id);
    if (r.length !== 1) { flag("E_RUN_ROW", `${w.id}: ${r.length} rows`); continue; }
    const row = r[0];
    if (row.Session !== w.session) flag("E_RUN_ROW", `${w.id}: session ${row.Session}, RUNS says ${w.session}`);
    if (row.Input !== w.input) flag("E_RUN_ROW", `${w.id}: input "${row.Input}", RUNS says "${w.input}"`);
    if (Number(row.Minutes) !== w.minutes) flag("E_RUN_ROW", `${w.id}: ${row.Minutes} minutes, RUNS says ${w.minutes}`);
    sum += Number(row.Minutes) || 0;
    if (w.input === "none" && !/needs PC free/.test(row.Window)) flag("E_PC_FREE", `${w.id}: window "${row.Window}" does not say needs PC free`);
    if (w.input !== "none" && !/Stephen present/.test(row.Window)) flag("E_PC_FREE", `${w.id}: window "${row.Window}" does not say Stephen present`);
    if (w.id !== "SF1Edit lookup") {
      const cmd = `node tests\\gates\\WP-008\\bor\\wp008.mjs run --run ${w.id} --bats E:\\SkipTracerDev\\scratch\\WP008\\bats --ev tests\\gates\\WP-008\\evidence`;
      if (row.Command.replace(/`/g, "") !== cmd) flag("E_COMMAND", `${w.id}: command is not "${cmd}"`);
      const sec = section(text, `Session ${w.session}`);
      if (!sec.includes(cmd)) flag("E_COMMAND", `${w.id}: the session ${w.session} section does not run it`);
    }
  }
  for (const r of rows) if (!want.some((w) => w.id === r.Run)) flag("E_RUN_ROW", `${r.Run}: a row RUNS does not know`);
  if (sum > WINDOW_BUDGET_MINUTES) flag("E_BUDGET", `${sum} minutes of windows, budget ${WINDOW_BUDGET_MINUTES}`);
  const total = /^Total: (\d+) minutes/m.exec(text);
  if (!total || Number(total[1]) !== sum) flag("E_BUDGET", `the Total line says ${total ? total[1] : "nothing"}, the table adds up to ${sum}`);

  for (const s of ["W", "S"]) {
    const sec = section(text, `Session ${s}`);
    if (!sec) { flag("E_CATALOG", `no "## Session ${s}" section`); continue; }
    const start = sec.indexOf(`session-catalog-${s}.txt --phase start`), end = sec.lastIndexOf(`session-catalog-${s}.txt --phase end`);
    const windows = [...sec.matchAll(/wp008\.mjs run --run |sktr_xedit\.py run /g)].map((m) => m.index);
    if (start < 0 || end < 0) { flag("E_CATALOG", `session ${s}: no catalog start and end`); continue; }
    if (windows.length && (start > Math.min(...windows) || end < Math.max(...windows))) flag("E_CATALOG", `session ${s}: a window command is outside the catalog start and end`);
  }
  const st = section(text, "What Stephen does himself");
  for (const k of ["NEW", "TUT-1", "TUT-2", "NEW-BASE", "console visits"]) if (!st.includes(k)) flag("E_STEPHEN", `the Stephen section does not name ${k}`);
  if (/^\s*save (NEW|TUT|NEW-BASE)\b/im.test(text)) flag("E_STEPHEN", "a console line saves under a library name");
  for (const m of text.matchAll(/library-add [^\n]*/g)) if (!/--how natural\b/.test(m[0]) || !/--made-by Stephen\b/.test(m[0])) flag("E_STEPHEN", `library-add without --how natural --made-by Stephen: ${m[0].slice(0, 80)}`);
  return `${want.length} window runs ${sum} minutes`;
});
