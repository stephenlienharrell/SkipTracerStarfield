// WP-010 Acceptance clause 1: "every item has a FormID (plugin-local, 4 hex digits for an FD medium plugin, 3 for a
// small master), EditorID and source plugin, or "not found" with the search used". Checks a results CSV (schema in
// results-lib.mjs) against the lookup list:
//   --complete   every list item must have a found row or a not-found row (the bor leaf 010.2, on the merged file);
//                without it only the rows present are checked (the cloud answers in leaf 010.1).
//   node tools/gates/wp-010/check-results.mjs <results.csv> [--complete] [--list F] [--must-flag CODE,...]
// Prints RESULTS COMPLETE (with --complete) or RESULTS ROWS VALID.
import { Fail, LIST_CSV, csvObjects, loadList, readText, repoPath, run } from "./lib.mjs";
import { RESULT_HEAD, validateResults } from "./results-lib.mjs";

const complete = process.argv.includes("--complete");
run(complete ? "RESULTS COMPLETE" : "RESULTS ROWS VALID", (args, problem) => {
  const file = args._[0];
  if (!file) throw new Fail("E_USAGE", "usage: check-results.mjs <results.csv> [--complete]");
  const rows = csvObjects(readText(repoPath(file)), file);
  const text = readText(repoPath(file));
  const head = text.split("\n")[0].split(",");
  if (head.join(",") !== RESULT_HEAD.join(",")) problem("E_HEADER", `header is ${head.join(",")}, want ${RESULT_HEAD.join(",")}`);
  if (!rows.length) problem("E_EMPTY", "no rows");
  const list = loadList(args.list ? repoPath(args.list) : LIST_CSV);
  for (const [code, msg] of validateResults(rows, list.map((r) => r.id), { complete })) problem(code, msg);
  const found = new Set(rows.filter((r) => r.status === "found").map((r) => r.id));
  const nf = new Set(rows.filter((r) => r.status === "not-found").map((r) => r.id));
  console.log(`items=${list.length} found=${found.size} not-found-only=${[...nf].filter((i) => !found.has(i)).length} rows=${rows.length}`);
});
