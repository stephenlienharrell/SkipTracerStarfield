// Writes the WP-010 gate fixtures into tests/gates/WP-010/fixtures/ (leaf-wp-010.1). Deterministic: the same lookup
// list gives the same bytes. Run again after the lookup list changes:  node tools/gates/wp-010/make-fixtures.mjs
//   reports/records.txt, refs.txt, refby.txt   fake SF1Edit reports (SKTR_WP010 v1) covering every list item, with
//                                              full, medium and small plugins, one stage dump, refs and BY lines
//   reports/records-cut.txt                    the records report without its END line (parse-report control)
//   expected.json                              what parse-report + check-results must give for those reports
//   results-bad.csv                            a results file breaking each Acceptance rule (check-results control)
//   list-stale.csv                             the lookup list plus one row (check-pas E_STALE control)
//   clause-map-bad.md                          the clause map minus one line, plus a quote not in the block
//   listing-before.txt / listing-after-changed.txt   sktr-listing v1 snapshots that differ (check-unchanged control)
//   banned-control.txt                         the banned word, stored reversed (check-banned control)
//   api-confirm-bad.md                         an api-confirm table with a missing row, an unheld row, a held row
//                                              without a citation and a false citation (check-api-confirm control,
//                                              cites reports/records.txt)
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FIXTURES, GATE_DIR, LIST_CSV, loadList, readText, toCsv } from "./lib.mjs";
import { RESULT_HEAD } from "./results-lib.mjs";

const SCRIPT_OF = { edid: "records", prefix: "records", contains: "records", has: "records", haskw: "records", hasvalue: "records", childof: "records", refs: "refs", cellrefs: "refs", refby: "refby" };
const NAME = { records: "SkTr_WP010Records", refs: "SkTr_WP010Refs", refby: "SkTr_WP010RefBy" };
const FILES = [
  "FILE\tStarfield.esm\t0x00000081\tESM;Localized\t",
  "FILE\tSFBGS003.esm\t0x00000481\tESM;Localized;Medium\tStarfield.esm",
  "FILE\tSkTrFixtureSmall.esm\t0x00000101\tESM;Light\tStarfield.esm",
];
const PLUG = [
  { file: "Starfield.esm", fid: (n) => (0x100000 + n).toString(16).toUpperCase().padStart(8, "0") },
  { file: "SFBGS003.esm", fid: (n) => "FD00" + (0x1000 + n).toString(16).toUpperCase().padStart(4, "0") },
  { file: "SkTrFixtureSmall.esm", fid: (n) => "FE000" + (0x100 + n).toString(16).toUpperCase().padStart(3, "0") },
];

export function build(list) {
  const reps = { records: [], refs: [], refby: [] };
  const exp = { found: [], notFound: [], stages: 0, rows: 0 };
  for (const w of Object.keys(reps)) reps[w].push(`SKTR_WP010 v1\t${NAME[w]}`, ...FILES);
  const qs = list.map((r, i) => ({ r, i, w: SCRIPT_OF[r.kind] }));
  for (const { r, w } of qs) reps[w].push(["Q", r.id, r.kind, r.sig, r.target, r.cell || "", r.dump || "", r.limit || "0"].join("\t"));
  const done = { records: [], refs: [], refby: [] };
  for (const { r, i, w } of qs) {
    const sig = r.sig.split("/")[0] === "*" ? "QUST" : r.sig.split("/")[0];
    const p = PLUG[i % 3];
    const hit = i % 4 !== 3;
    const fid = p.fid(i);
    if (hit) {
      exp.found.push(r.id);
      if (w === "records") {
        reps.records.push(["HIT", r.id, sig, fid, p.file, p.file, `Fix_${r.id.replace(/-/g, "_")}`, `Fixture ${r.id}`].join("\t"));
        exp.rows++;
        if (exp.stages === 0 && sig === "QUST") {
          reps.records.push(`D\t${r.id}\t${fid}\tStages\\Stage[0]\\INDX - Stage Index\\Stage Index\t100`,
            `D\t${r.id}\t${fid}\tStages\\Stage[0]\\Log Entries\\Log Entry\\QSDT - Stage Flags\\Complete Quest\t1`,
            `D\t${r.id}\t${fid}\tStages\\Stage[0]\\Log Entries\\Log Entry\\NAM2 - Note\tfixture note`,
            `D\t${r.id}\t${fid}\tStages\\Stage[1]\\INDX - Stage Index\\Stage Index\t200`);
          exp.stages = 2;
        }
      } else if (w === "refs") {
        reps.refs.push(["REF", r.id, "match", fid, "REFR", p.file, i % 2 ? "" : `FixRef_${i}`, sig, "00012345", "FixBase", "0001535A", "FixCell"].join("\t"));
        exp.rows++;
      } else {
        reps.refby.push(["HIT", r.id, sig, fid, p.file, p.file, `Fix_${r.id.replace(/-/g, "_")}`, "referencedby=2"].join("\t"),
          ["BY", r.id, fid, `Fix_${r.id.replace(/-/g, "_")}`, "INFO", "00200001", "Starfield.esm", "", "fixture info"].join("\t"),
          ["BY", r.id, fid, `Fix_${r.id.replace(/-/g, "_")}`, "QUST", "00200002", "Starfield.esm", "FixQuest", "FixQuest \"Fixture\""].join("\t"));
        exp.rows += 3;
      }
    } else { exp.notFound.push(r.id); exp.rows++; }
    done[w].push(["DONE", r.id, hit ? "1" : "0", "0"].join("\t"));
  }
  for (const w of Object.keys(reps)) {
    const hits = done[w].filter((l) => l.split("\t")[2] !== "0").length;
    reps[w].push(...done[w], `SKTR_WP010_END\t${NAME[w]}\tqueries=${done[w].length}\thits=${hits}`);
  }
  return { reps, exp };
}

function badResults(list) {
  const id = (k) => list.find((r) => r.kind === k).id;
  const row = (o) => ({ status: "found", sig: "QUST", editor_id: "FixQuest", formid: "", local_id: "", plugin: "Starfield.esm", plugin_kind: "full", detail: "", search: "", source: "fixture", ...o });
  return [
    row({ id: id("edid"), local_id: "1234", plugin: "SFBGS003.esm", plugin_kind: "medium", formid: "FD001234" }), // good row
    row({ id: id("prefix"), local_id: "01234", plugin: "SFBGS003.esm", plugin_kind: "medium" }), // E_DIGITS (5 for medium)
    row({ id: id("contains"), local_id: "1234", formid: "01001234", plugin: "SFBGS003.esm", plugin_kind: "medium" }), // E_SLOT
    row({ id: id("has"), local_id: "001234", formid: "00009999" }), // E_LOCALMISMATCH
    row({ id: id("haskw"), status: "not-found", sig: "", editor_id: "", plugin: "", plugin_kind: "" }), // E_NOSEARCH
    row({ id: "NOT-IN-LIST", local_id: "001234" }), // E_UNKNOWN_ID
    row({ id: id("hasvalue"), local_id: "123", plugin: "SFBGS003.esm", plugin_kind: "small" }), // E_KINDCLASH
    row({ id: id("refs"), editor_id: "", local_id: "001234" }), // E_EDID
    row({ id: id("refby"), local_id: "123", plugin: "SkTrFixtureSmall.esm", plugin_kind: "small", formid: "FD000123" }), // E_SLOT (small)
  ];
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const list = loadList();
  const { reps, exp } = build(list);
  const dir = path.join(FIXTURES, "reports");
  mkdirSync(dir, { recursive: true });
  for (const [w, lines] of Object.entries(reps)) writeFileSync(path.join(dir, `${w}.txt`), lines.join("\r\n") + "\r\n");
  writeFileSync(path.join(dir, "records-cut.txt"), reps.records.slice(0, -1).join("\r\n") + "\r\n");
  writeFileSync(path.join(FIXTURES, "expected.json"), JSON.stringify({ items: list.length, found: exp.found.length, notFound: exp.notFound.length, rows: exp.rows, stages: exp.stages }, null, 2) + "\n");
  writeFileSync(path.join(FIXTURES, "results-bad.csv"), toCsv(RESULT_HEAD, badResults(list)));
  const listText = readText(LIST_CSV);
  writeFileSync(path.join(FIXTURES, "list-stale.csv"), listText.replace(/\n?$/, "\n") + "FIX-STALE,artifact-list,fixture row,edid,QUST,FixtureStale,,,1,control only\n");
  const map = readText(path.join(GATE_DIR, "clause-map.md")).split("\n");
  const cut = map.findIndex((l) => /\tartifact-held$/.test(l));
  map.splice(cut, 1, "A quote that is not in the Outputs lines\tartifact-held");
  writeFileSync(path.join(FIXTURES, "clause-map-bad.md"), map.join("\n"));
  const listing = ["# format: sktr-listing v1\n# root: E:\\Fixture\\Data", "F\tStarfield.esm\t100\t2026-01-01T00:00:00Z\t" + "a".repeat(64), "F\tSFBGS003.esm\t200\t2026-01-01T00:00:00Z\t" + "b".repeat(64)];
  writeFileSync(path.join(FIXTURES, "listing-before.txt"), listing.join("\n") + "\n");
  writeFileSync(path.join(FIXTURES, "listing-after-changed.txt"), [listing[0], listing[1], "F\tSFBGS003.esm\t201\t2026-01-02T00:00:00Z\t" + "c".repeat(64), "F\tSkTr_WP010Records.esp\t10\t2026-01-02T00:00:00Z\t" + "d".repeat(64)].join("\n") + "\n");
  writeFileSync(path.join(FIXTURES, "banned-control.txt"), ["sisemen", "a line that names the patent system: " + "metsys sisemen"].join("\n") + "\n");
  writeFileSync(path.join(FIXTURES, "api-confirm-bad.md"), [
    "# api-confirm fixture (check-api-confirm control; cites tests/gates/WP-010/fixtures/reports)", "",
    "| Row | Result | Report line that shows it |", "|---|---|---|",
    "| `ElementByName` (Cell of a REFR / ACHR) | held | `records.txt:1` `SKTR_WP010 v1 SkTr_WP010Refs` |",
    "| `ChildrenOf` (persistent-reference fallback of `CellOf`) | not exercised | none |",
    "| `ReferencedByCount` | held | as for the others |",
    "| `ReferencedByIndex` | held | `records.txt:1` `SKTR_WP010 v1 ... SkTr_WP010Records` |",
    "| Data-shape assumption 1 (QUST child groups) | failed | `records.txt:1` `SKTR_WP010 v1` |",
  ].join("\n") + "\n");
  const bad = path.join(FIXTURES, "project-bad", "research");
  mkdirSync(path.join(bad, "xedit-lookups"), { recursive: true });
  writeFileSync(path.join(bad, "INDEX.md"), "| File | Topic | Status | Updated | Summary |\n|---|---|---|---|---|\n| `xedit-lookups/README.md` (+ CSVs, dumps) | first pass only | data v1 | 2026-12-08 | no second pass |\n");
  writeFileSync(path.join(bad, "xedit-lookups", "README.md"), "# xEdit lookups\n\n## 6. Affinity\n\n## Not found / not done\n");
  writeFileSync(path.join(bad, "xedit-lookups", "7_second_pass_cloud.csv"), "id,status\n");
  console.log(`FIXTURES WRITTEN items=${list.length} found=${exp.found.length} not-found=${exp.notFound.length}`);
}
