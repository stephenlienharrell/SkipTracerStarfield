#!/usr/bin/env node
// Regenerates the WP-033 dialogue outputs from the story files (F-76, final audit P-30, P-31, P-38, P-41, P-44, P-45):
//   docs/dialogue-index.csv           one row per line (story/dialogue/ and the minor hunters' picked lines)
//   docs/dialogue-index.sources.json  the inputs (SHA-256) and the totals the script computed from them
//   docs/dialogue-records.md          record spec: scene and INFO layout, conditions, voice types (DRAFT until WP-023)
//   docs/bark-policy.md               per voice type and subtype: inherit, mask or accept silence
//
// Usage (Node 16+, no dependencies; reads the project files, never writes them):
//   node tools/dialogue/build-index.mjs                 write the four files
//   node tools/dialogue/build-index.mjs --check         regenerate in memory; exit 1 if any file differs
//   node tools/dialogue/build-index.mjs --totals        print the computed totals
// Options: --story <dir> --research <dir> (defaults: SKTR_STORY_DIR / SKTR_RESEARCH_DIR, else
// <SKTR_PROJECT_FILES or /mnt/project-files>/story and /research).
import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { resolveDirs, fromRoot, toCsv, sha256File, sha256, run, REPO_ROOT } from "./lib/util.mjs";
import { buildIndex, computeTotals, INDEX_COLUMNS } from "./lib/build.mjs";
import { renderRecords, renderBarkPolicy, barkVoiceTypes, hunterNameRegex } from "./lib/docs.mjs";
import { parseReadmeVoiceTable } from "./lib/story.mjs";
import { loadBarksByVoiceType, transcriptPath } from "./lib/transcripts.mjs";
import { CHARACTER_FILES } from "./lib/model.mjs";

export const OUTPUTS = {
  index: ["docs", "dialogue-index.csv"],
  sources: ["docs", "dialogue-index.sources.json"],
  records: ["docs", "dialogue-records.md"],
  barks: ["docs", "bark-policy.md"],
};

export function inputFiles(dirs) {
  const list = [];
  for (const f of [...CHARACTER_FILES, "broker.md", "README.md"]) list.push(["story/dialogue/" + f, path.join(dirs.dialogue, f)]);
  list.push(["story/content/minor-hunters.md", path.join(dirs.content, "minor-hunters.md")]);
  list.push(["research/vanilla-voices/07-resolved-cut-list.csv", path.join(dirs.voices, "07-resolved-cut-list.csv")]);
  list.push(["research/vanilla-voices/transcripts/vanilla_voiced_lines.csv.gz", transcriptPath(dirs.transcripts, "voiced")]);
  return list;
}

// Build every output in memory. Returns { files: Map(relPath -> text), problems, rows, totals }.
export async function generate(dirs) {
  const overridesFile = fromRoot("tools", "dialogue", "emotion-overrides.csv");
  const built = await buildIndex(dirs, { overridesFile });
  const rows = built.rows;
  const totals = computeTotals(rows);
  // Text inputs are hashed with LF line ends, so a CRLF copy of the project files (Windows) gives the same hash.
  const hashInput = (abs) => (!existsSync(abs) ? "MISSING" : abs.endsWith(".gz") ? sha256File(abs) : sha256(readFileSync(abs, "utf8").replace(/\r\n/g, "\n")));
  const inputs = inputFiles(dirs).map(([rel, abs]) => ({ path: rel, sha256: hashInput(abs) }));
  const files = new Map();
  files.set(OUTPUTS.index.join("/"), toCsv(INDEX_COLUMNS, rows));
  files.set(
    OUTPUTS.sources.join("/"),
    JSON.stringify(
      {
        generator: "tools/dialogue/build-index.mjs",
        note: "Inputs are project files (story/ and research/), read only. --check fails when any hash or output differs.",
        inputs,
        overrides: path.relative(REPO_ROOT, overridesFile).split(path.sep).join("/"),
        totals: Object.fromEntries([...totals].sort((a, b) => a[0].localeCompare(b[0]))),
      },
      null,
      2,
    ) + "\n",
  );
  const sourcesNote =
    "Inputs (project files, read only; SHA-256 in `docs/dialogue-index.sources.json`): " +
    inputs.map((i) => "`" + i.path + "`").join(", ") +
    ". The README totals check is `tools/gates/wp-033/check-totals.mjs`.";
  files.set(OUTPUTS.records.join("/"), renderRecords(rows, { sourcesNote }));

  const vtList = barkVoiceTypes(parseReadmeVoiceTable(dirs.dialogue), built.parsed.minors.hunters);
  const barks = await loadBarksByVoiceType(dirs.transcripts, vtList.filter((v) => v.role !== "vanilla").map((v) => v.vt));
  const tauntVts = new Set(rows.filter((o) => o.record_kind === "bark").map((o) => o.voice_type));
  files.set(OUTPUTS.barks.join("/"), renderBarkPolicy(vtList, barks, hunterNameRegex(built.parsed.minors.hunters), tauntVts));
  return { files, problems: built.problems, rows, totals, vtList, barks };
}

async function main() {
  const argv = process.argv.slice(2);
  const dirs = resolveDirs(argv);
  const g = await generate(dirs);
  if (g.problems.length) {
    for (const p of g.problems) console.error("PROBLEM: " + p);
    console.error(g.problems.length + " problem(s); nothing written");
    process.exitCode = 1;
    return;
  }
  if (argv.includes("--totals")) {
    for (const [k, v] of [...g.totals].sort((a, b) => a[0].localeCompare(b[0]))) console.log(k + " = " + v);
    return;
  }
  if (argv.includes("--check")) {
    const diffs = [];
    for (const [rel, text] of g.files) {
      const abs = path.join(REPO_ROOT, ...rel.split("/"));
      if (!existsSync(abs)) diffs.push(rel + " is missing");
      else if (readFileSync(abs, "utf8").replace(/\r\n/g, "\n") !== text) diffs.push(rel + " differs from a fresh build (rerun node tools/dialogue/build-index.mjs)");
    }
    for (const d of diffs) console.error("FAIL: " + d);
    if (diffs.length) {
      process.exitCode = 1;
      return;
    }
    console.log("checked " + g.files.size + " files, " + g.rows.length + " index rows");
    console.log("DIALOGUE DOCS IN SYNC");
    return;
  }
  for (const [rel, text] of g.files) {
    const abs = path.join(REPO_ROOT, ...rel.split("/"));
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, text, "utf8");
    console.log("wrote " + rel);
  }
  console.log(g.rows.length + " index rows");
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fromRoot("tools", "dialogue", "build-index.mjs"))) run(main);
