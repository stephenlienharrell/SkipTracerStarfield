// leaf-wp-010.2 B7: every [Unverified] row of the xEdit API tables (docs/parts/WP-010/xedit-api.md) is confirmed in
// tests/gates/WP-010/evidence/api-confirm.md by a report line that really says what the row quotes.
//  - each table row whose Evidence column says [Unverified] has a row in api-confirm.md naming the same first
//    backticked identifier (for example `ElementByName`, `#9`)                                          E_MISSING
//  - "Data-shape assumption 1" (the quest child-group walk that HAIL-SCENES depends on) has a row too       E_MISSING
//  - every such row, and every other "Data-shape assumption N" row present, has a Result starting "held"
//    ("failed", "not exercised" and the rest keep B7 unmet: a failed row is fixed and the run repeated)   E_NOTHELD
//  - every held row cites at least one report line as <file>:<line> followed by a backticked quote        E_NOCITE
//  - every such citation is true: line <line> of evidence/<file> holds the quoted text, TABs read as
//    spaces, " ... " standing for any gap, the parts in order                                            E_CITE
//   node tools/gates/wp-010/check-api-confirm.mjs [--api F] [--confirm F] [--evidence DIR] [--must-flag ...]
// Prints API ROWS CONFIRMED.
import path from "node:path";
import { existsSync } from "node:fs";
import { GATE_DIR, readText, repoPath, run } from "./lib.mjs";

function tableRows(md) {
  return md.split("\n").filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l)).map((l) => l.replace(/^\|/, "").replace(/\|\s*$/, "").split(" | ").map((c) => c.trim()));
}

const firstTick = (s) => { const m = /`([^`]+)`/.exec(s); return m ? m[1] : null; };

// The [Unverified] identifiers of the API and language-feature tables, by their first backticked name.
export function unverifiedRows(apiMd) {
  const out = [];
  for (const cells of tableRows(apiMd)) {
    if (cells.length < 3) continue;
    const ev = cells[cells.length - 1];
    if (!/\[Unverified\]/.test(ev)) continue;
    const id = firstTick(cells[0]);
    if (id) out.push(id);
  }
  return out;
}

export function checkCitation(evidenceDir, file, line, quote) {
  const p = path.join(evidenceDir, ...file.split(/[\\/]/));
  if (!existsSync(p)) return `cited file ${file} is not in ${evidenceDir}`;
  const lines = readText(p).split("\n");
  const text = (lines[line - 1] ?? "").replace(/\t/g, " ").replace(/ +/g, " ");
  let at = 0;
  for (const part of quote.split(" ... ")) {
    const want = part.replace(/\t/g, " ").replace(/ +/g, " ").trim();
    const i = text.indexOf(want, at);
    if (i < 0) return `${file}:${line} does not hold "${want}" (line is "${text.slice(0, 160)}")`;
    at = i + want.length;
  }
  return null;
}

run("API ROWS CONFIRMED", (args, problem) => {
  const api = readText(repoPath(args.api || "docs/parts/WP-010/xedit-api.md"));
  const confirmFile = repoPath(args.confirm || path.join(GATE_DIR, "evidence", "api-confirm.md"));
  const evidenceDir = repoPath(args.evidence || path.join(GATE_DIR, "evidence"));
  const rows = tableRows(readText(confirmFile)).filter((c) => c.length >= 3 && !/^Row$/i.test(c[0]));
  const want = unverifiedRows(api);
  if (want.length < 3) problem("E_MISSING", `only ${want.length} [Unverified] rows found in the API doc`);
  const byId = new Map();
  for (const c of rows) {
    const id = /^Data-shape assumption \d+/i.test(c[0]) ? c[0].match(/^Data-shape assumption \d+/i)[0].toLowerCase() : firstTick(c[0]);
    if (id) byId.set(id, c);
  }
  const needed = [...want, "data-shape assumption 1"];
  for (const id of needed) if (!byId.has(id)) problem("E_MISSING", `no api-confirm row for ${id}`);
  const judged = new Set(needed);
  for (const id of byId.keys()) if (/^data-shape assumption/.test(id)) judged.add(id);
  let held = 0, cites = 0;
  for (const id of judged) {
    const c = byId.get(id);
    if (!c) continue;
    if (!/^held\b/i.test(c[1])) { problem("E_NOTHELD", `${id}: result "${c[1]}"`); continue; }
    held++;
    const ev = c.slice(2).join(" | ");
    const found = [...ev.matchAll(/`?([\w./\\-]+\.txt):(\d+)`?\s+`([^`]+)`/g)];
    if (!found.length) { problem("E_NOCITE", `${id}: held, but no <file>:<line> \`quote\` citation`); continue; }
    for (const m of found) {
      cites++;
      const bad = checkCitation(evidenceDir, m[1], Number(m[2]), m[3]);
      if (bad) problem("E_CITE", `${id}: ${bad}`);
    }
  }
  console.log(`rows=${judged.size} held=${held} citations=${cites}`);
});
