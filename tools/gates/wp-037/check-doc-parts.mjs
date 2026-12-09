// leaf-wp-037.1:G29. docs/parts/WP-037/matrix.md and regression.md are skeletons the orchestrator can merge:
//  - the matrix holds every F-69 case (tests/gates/WP-037/f69-snapshot.md: save cases incl. the audit ones,
//    compatibility, soak, playtest bar, console-safety lint), in tables with the fixed columns;
//  - the regression part has the R-line columns and one R-E1 row per E1 line marked with the regression sign
//    in plan/02 (the snapshot given), whose From cell is that line ID.
import path from "node:path";
import { readText, finish, positional, REPO_ROOT } from "./lib.mjs";

const snap = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/plan02-e1-snapshot.md");
const parts = path.join(REPO_ROOT, "docs", "parts", "WP-037");
const matrix = readText(path.join(parts, "matrix.md")), regression = readText(path.join(parts, "regression.md"));
const f69 = readText(path.join(REPO_ROOT, "tests", "gates", "WP-037", "f69-snapshot.md"));
const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };

const rowsOf = (t) => t.split(/\r?\n/).filter((l) => /^\|\s*(M-[SCPB]\d|R-E\d)/.test(l)).map((l) => l.trim().slice(1, -1).split("|").map((c) => c.trim()));
expect(/^# Part of `tests\/matrix\.md` from WP-037/.test(matrix), "matrix.md must start with its part header");
expect(/^# Part of `tests\/regression\.md` from WP-037/.test(regression), "regression.md must start with its part header");

// F-69 items: [phrase in the snapshot, regex a matrix row must match]
const ITEMS = [
  ["new game", /New game from the main menu/i], ["mid-save install", /Mid-playthrough install/i], ["CF states", /Crimson Fleet states/i],
  ["NG+", /NG\+/], ["DataVersion bump", /DataVersion bump/i], ["removal", /Removal: plugin removed/i],
  ["sfta owned/not", /sfta01-06 owned/i], ["sfta owned/not", /sfta01-06 not present/i], ["Shattered Space", /Shattered Space owned/i],
  ["Shattered Space", /Shattered Space absent/i], ["Terran Armada", /Terran Armada/i], ["transponder-moving ship mod", /moves or adds the Mantis transponder/i],
  ["TA HQ mods", /Trackers Alliance HQ mod/i], ["soak", /soak/i], ["playtest bar", /name a hunter/i],
  ["Console-safety lint", /Console-safety lint/i], ["P-15", /audit P-15/], ["P-14", /mid-encounter and mid-capture/i],
  ["P-14", /mid-strike/i], ["P-13", /update matrix/i], ["P-39b", /Load-order shift/i],
];
const mrows = rowsOf(matrix);
for (const [phrase, re] of ITEMS) {
  expect(f69.toLowerCase().includes(phrase.toLowerCase()), "snapshot no longer names " + phrase + " (refresh the item map)");
  expect(mrows.some((r) => re.test(r.join(" | "))), "matrix has no row for F-69 item " + phrase + " (" + re + ")");
}
const ids = mrows.map((r) => r[0]);
expect(new Set(ids).size === ids.length, "duplicate matrix IDs");
expect(ids.every((id) => /^M-[SCPB]\d{2}$/.test(id)), "matrix IDs must be M-S/C/P/Bnn");
for (const h of ["| ID | Case | Save | Profile | First run | Case file | Last result |", "| ID | Case | Who | First run | Evidence | Last result |"])
  expect(matrix.includes(h), "matrix lacks the header " + h);
for (const l of matrix.split(/\r?\n/).filter((x) => /^\| M-[SCP]/.test(x))) expect(l.split("|").length === 9, "matrix row with the wrong cell count: " + l.slice(0, 40));
expect(!/\bpython3?\s/.test(matrix), "matrix calls a bare python");

const header = "| R-ID | Action | Expected | From | Systems | Case file | Last run |";
expect(regression.includes(header), "regression part lacks the header " + header);
const marked = [...readText(snap).matchAll(/^- \[ \] (E1-[A-Z]\d+[a-z]?) ⟳/gm)].map((m) => m[1]);
expect(marked.length > 0, "no regression-marked line in the snapshot");
const rrows = rowsOf(regression);
for (const id of marked) {
  const row = rrows.filter((r) => r[3] === id);
  expect(row.length === 1, "want exactly one R-E1 row from " + id + ", have " + row.length);
  if (row.length === 1) expect(/^R-E1-\d{2}$/.test(row[0][0]) && row[0][5].includes(id + ".txt"), "bad row for " + id + ": " + row[0].join(" | "));
}
expect(rrows.length === marked.length, "regression rows (" + rrows.length + ") must equal the marked E1 lines (" + marked.length + ")");
expect(new Set(rrows.map((r) => r[0])).size === rrows.length, "duplicate R-IDs");
for (const r of rrows) expect(r.length === 7 && r.every((c) => c.length > 0), "empty or missing cell in " + r[0]);
finish(failures, "DOC PARTS OK");
