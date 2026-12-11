// leaf-wp-010.1: the lookup list covers every clause of the WP-010 Outputs lines.
// Reads the block snapshot (tests/gates/WP-010/wp-010-block.md, kept equal to the plan by check-block.mjs), the
// clause map (tests/gates/WP-010/clause-map.md) and the lookup list (tools/xedit/wp010-lookups.csv), and checks:
//   E_QUOTE    every quoted clause occurs verbatim in the "Outputs", "Outputs (repo ...)" and "Added outputs" lines;
//   E_LEFTOVER removing every quote (longest first) leaves only punctuation and the words and/the/for/of/with;
//   E_NOITEM   every clause key other than "-" and "dropped" has at least one lookup item;
//   E_UNMAPPED every clause key the list uses is in the map;
//   E_LISTROW  every list row has an id, a known kind, a signature and a target.
//   node tools/gates/wp-010/check-clauses.mjs [--block F] [--map F] [--list F]   prints CLAUSES COVERED
import path from "node:path";
import { Fail, GATE_DIR, LIST_CSV, loadList, readText, repoPath, run } from "./lib.mjs";

export const KINDS = ["edid", "prefix", "contains", "has", "haskw", "hasvalue", "childof", "refs", "cellrefs", "refby"];
const STOP = new Set(["and", "the", "for", "of", "with"]);

export function outputsText(block) {
  return block.split("\n").filter((l) => /^- (Outputs|Added outputs)/.test(l)).join("\n");
}

export function parseMap(text) {
  const m = /```\n([\s\S]*?)\n```/.exec(text);
  if (!m) throw new Fail("E_MAP", "clause map has no fenced block");
  return m[1].split("\n").filter((l) => l.trim()).map((l, i) => {
    const t = l.lastIndexOf("\t");
    if (t < 0) throw new Fail("E_MAP", `clause map line ${i + 1} has no tab`);
    return { quote: l.slice(0, t), key: l.slice(t + 1).trim() };
  });
}

run("CLAUSES COVERED", (args, problem) => {
  const block = readText(args.block ? repoPath(args.block) : path.join(GATE_DIR, "wp-010-block.md"));
  const map = parseMap(readText(args.map ? repoPath(args.map) : path.join(GATE_DIR, "clause-map.md")));
  const list = loadList(args.list ? repoPath(args.list) : LIST_CSV);
  let text = outputsText(block);
  if (!text) throw new Fail("E_BLOCK", "no Outputs lines in the block snapshot");
  for (const { quote } of map) if (!text.includes(quote)) problem("E_QUOTE", `not in the Outputs lines: ${JSON.stringify(quote)}`);
  for (const { quote } of [...map].sort((a, b) => b.quote.length - a.quote.length)) text = text.split(quote).join(" ");
  const words = text.split(/[^A-Za-z0-9_*.\-/+`]+/).map((w) => w.replace(/^[.`*\-]+|[.`*\-]+$/g, "")).filter(Boolean);
  const left = words.filter((w) => !STOP.has(w.toLowerCase()));
  if (left.length) problem("E_LEFTOVER", `text no clause quotes: ${left.join(" ")}`);
  const keys = new Set(map.map((r) => r.key));
  const listKeys = new Set(list.map((r) => r.clause));
  for (const k of keys) if (k !== "-" && k !== "dropped" && !listKeys.has(k)) problem("E_NOITEM", `clause key ${k} has no lookup item`);
  for (const k of listKeys) if (!keys.has(k)) problem("E_UNMAPPED", `list clause ${k} is not in the clause map`);
  const ids = new Set();
  for (const r of list) {
    if (!/^[A-Z0-9][A-Z0-9-]*$/.test(r.id || "")) problem("E_LISTROW", `line ${r.__line}: bad id ${r.id}`);
    if (ids.has(r.id)) problem("E_LISTROW", `duplicate id ${r.id}`);
    ids.add(r.id);
    if (!KINDS.includes(r.kind)) problem("E_LISTROW", `${r.id}: unknown kind ${r.kind}`);
    if (!/^([A-Z_]{4}|\*)(\/[A-Z_]{4})*$/.test(r.sig || "")) problem("E_LISTROW", `${r.id}: bad signature ${r.sig}`);
    if (!r.target) problem("E_LISTROW", `${r.id}: empty target`);
    if (r.limit && !/^\d+$/.test(r.limit)) problem("E_LISTROW", `${r.id}: bad limit ${r.limit}`);
    if (/[']/.test(r.target + r.cell + r.dump)) problem("E_LISTROW", `${r.id}: a quote character would break the generated Pascal`);
  }
});
