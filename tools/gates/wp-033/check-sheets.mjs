#!/usr/bin/env node
// leaf-wp-033.1 build sheets (VO-03/VO-06; the SPLICE rows of the index carry their fragments from these sheets).
// For every [SPLICE] row of story/dialogue/: a build sheet entry exists (or the tag names its one source,
// "1 cut from <INFO>"); the entry's fragment count equals the tag's cut count; the fragments, joined in order,
// give the line's words; the entry's own text equals the line. Every build sheet entry belongs to a SPLICE row
// (no orphans). Every SPLICE row of the index lists the same fragments in source_infos. Read only.
//
//   --story <dir> [--allow-missing] [--index <csv>]   run on a fixture tree.
//   --must-flag k1,k2 [--must-pass k3]   positive control: CONTROL FLAGGED SHEETS only if every k is flagged.
import { run, finish, resolveDirs, normWords, loadIndex, indexPath, mustFlagList, mustPassList, controlResult } from "./lib.mjs";
import { parseDialogue } from "../../dialogue/lib/story.mjs";

run(async () => {
  const argv = process.argv.slice(2);
  const dirs = resolveDirs(argv);
  const d = parseDialogue(dirs.dialogue, { allowMissing: argv.includes("--allow-missing") });
  const flagged = [];
  const flag = (key, why) => flagged.push({ key, why });
  const words = (t) => normWords(t).join(" ");
  for (const p of d.problems) flag("(parse)", p);
  const splices = d.rows.filter((r) => r.kind === "SPLICE");
  const used = new Set();
  let fragTotal = 0;
  for (const r of splices) {
    if (!r.sheet) {
      flag(r.key, "SPLICE with no build sheet entry (" + r.file + ":" + r.ln + ")");
      continue;
    }
    used.add(r.file + "|" + r.sheet.speaker + "|" + r.sheet.id);
    const n = r.sheet.frags.length;
    fragTotal += n;
    if (!n) flag(r.key, "build sheet entry names no fragment (" + r.file + ":" + r.sheet.ln + ")");
    if (r.cuts === null) flag(r.key, "SPLICE tag states no cut count: " + r.tag);
    else if (r.cuts !== n) flag(r.key, "tag says " + r.cuts + " cuts, build sheet has " + n + " fragments");
    const joined = words(r.sheet.frags.map((f) => f.frag).join(" "));
    if (joined !== words(r.text)) flag(r.key, "fragments join to '" + joined + "', the line is '" + words(r.text) + "'");
    if (words(r.sheet.text) !== words(r.text)) flag(r.key, "build sheet text '" + r.sheet.text + "' differs from the line '" + r.text + "'");
  }
  for (const [k, s] of d.sheets) if (!used.has(k)) flag("SHEET:" + s.speaker + "_" + s.id, "build sheet entry with no SPLICE row (" + s.file + ":" + s.ln + ")");

  // The index carries the same fragments (INFO ids, in order).
  const idx = argv.includes("--no-index") ? [] : loadIndex(indexPath(argv)).rows;
  const byKey = new Map(idx.map((r) => [r.line_key, r]));
  if (idx.length)
    for (const r of splices) {
      if (!r.sheet) continue;
      const row = byKey.get(r.key);
      if (!row) {
        flag(r.key, "SPLICE row missing from the index");
        continue;
      }
      const got = row.source_infos.split(" + ").map((x) => x.split("#")[0]);
      const want = r.sheet.frags.map((f) => f.info);
      if (got.join(",") !== want.join(",")) flag(r.key, "index source_infos " + got.join(",") + " differ from the build sheet " + want.join(","));
    }

  const notes = ["SPLICE rows: " + splices.length + "; build sheet entries: " + d.sheets.size + "; fragments: " + fragTotal];
  const mustFlag = mustFlagList(argv);
  if (mustFlag) {
    for (const f of flagged) console.log("flagged " + f.key + ": " + f.why);
    finish(controlResult(flagged.map((f) => f.key), mustFlag, mustPassList(argv)), "CONTROL FLAGGED SHEETS", notes);
    return;
  }
  finish(flagged.map((f) => f.key + ": " + f.why), "BUILD SHEETS OK", notes);
});
