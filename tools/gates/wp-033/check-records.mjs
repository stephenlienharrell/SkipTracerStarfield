#!/usr/bin/env node
// leaf-wp-033.1 record spec checks on docs/dialogue-records.md (read only).
//
//   --rule draft       the spec says DRAFT until WP-023 has a G-26a/b/c and G-38 result (final audit P-41).
//   --rule scenes      VO-19: every scene named in the index has one row in the scene table, and every row has the
//                      owner script, a result stage (scene end and timeout), a separate abort stage (speaker death
//                      or unload), a timeout > 0 s, "yes" for stop-before-disable and "none" for a stage set by a
//                      phase; the rules above the table name all four triggers and StopScenesFor.
//   --rule filtered    VO-22: the reported number of WHOLE rows with a filtered staging equals the count from the
//                      index, its story part equals the README's statement, and the per-staging table sums to it.
//   --rule choice      VO-20: the spec has the timing table for a player-choice phase with no audio (phase end,
//                      hold, timeout while waiting, the G-26c pass and fail cases).
//   --rule voicetypes  the voice-type table matches the README's voice table, each minor's voice type and the
//                      index's voice_type and voiced-row count per speaker.
//
//   --doc <md> [--index <csv>]               run on a fixture.
//   --must-flag k1,k2 [--must-pass k3]       positive control: CONTROL FLAGGED <RULE> only if every k is flagged.
import path from "node:path";
import { run, finish, argValue, resolveDirs, readText, fromRoot, loadIndex, indexPath, mustFlagList, mustPassList, controlResult, VOICED } from "./lib.mjs";
import { parseReadme, parseReadmeVoiceTable, parseMinors } from "../../dialogue/lib/story.mjs";
import { SCENE_HEADER } from "../../dialogue/lib/docs.mjs";
import { README_CHARACTER, FILTERED_STAGINGS } from "../../dialogue/lib/model.mjs";

// Markdown table cells; "\|" inside a cell is a literal pipe.
const cells = (l) =>
  l.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((x) => x.trim().replace(/\\\|/g, "|"));

// The lines of one "## n." section of the doc.
function section(lines, re) {
  const i = lines.findIndex((l) => re.test(l));
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !/^## /.test(lines[j])) j++;
  return { start: i, lines: lines.slice(i, j) };
}

// A markdown table that starts at the header row matching headRe: { header, rows: [{cells, ln}] }.
function tableAfter(lines, headRe, base = 0) {
  const i = lines.findIndex((l) => headRe.test(l));
  if (i < 0) return null;
  const rows = [];
  for (let j = i + 2; j < lines.length && lines[j].startsWith("|"); j++) rows.push({ cells: cells(lines[j]), ln: base + j + 1 });
  return { header: cells(lines[i]), rows };
}

const stagingParts = (s) => String(s).split("/").map((x) => x.trim()).filter(Boolean);

run(async () => {
  const argv = process.argv.slice(2);
  const name = argValue(argv, "--rule", "");
  const docFile = path.resolve(fromRoot(), argValue(argv, "--doc", path.join("docs", "dialogue-records.md")));
  const lines = readText(docFile).split(/\r?\n/);
  const text = lines.join("\n");
  const flagged = [];
  const notes = [];
  const flag = (key, why) => flagged.push({ key, why });
  const needIndex = () => loadIndex(indexPath(argv)).rows;

  if (name === "draft") {
    const head = lines.slice(0, 10).join("\n");
    if (!/\bDRAFT\b/.test(head)) flag("draft:marker", "no DRAFT marker in the first 10 lines");
    const draftLine = lines.slice(0, 10).find((l) => /\bDRAFT\b/.test(l)) || "";
    for (const g of ["WP-023", "G-26a", "G-26b", "G-26c", "G-38"]) if (!new RegExp("\\b" + g + "\\b").test(draftLine)) flag("draft:" + g, "the DRAFT line does not name " + g);
    notes.push("draft line: " + (lines.slice(0, 10).find((l) => /\bDRAFT\b/.test(l)) || "(none)"));
  } else if (name === "scenes") {
    const sec = section(lines, /^## \d+\. Scenes and their owner scripts/);
    if (!sec) flag("scenes:section", "no '## n. Scenes and their owner scripts' section");
    else {
      const rules = sec.lines.join("\n");
      const triggers = { "scenes:rule-end": /on scene end, sets the scene's result stage/, "scenes:rule-death": /death or unload[^\n]*stops the scene and sets the abort stage/, "scenes:rule-timeout": /timeout[^\n]*stops the scene and sets the result stage/, "scenes:rule-disable": /StopScenesFor\(actor\)[^\n]*only then is the speaker disabled/, "scenes:rule-phase": /Phase and action fragments never call `SetStage`/ };
      for (const [k, re] of Object.entries(triggers)) if (!re.test(rules)) flag(k, "the scene rules do not state: " + re.source);
      const t = tableAfter(sec.lines, /^\| Scene \| Quest \|/, sec.start);
      if (!t) flag("scenes:table", "no scene table");
      else {
        if (t.header.join("|") !== SCENE_HEADER.join("|")) flag("scenes:header", "scene table header is '" + t.header.join("|") + "'");
        const col = (h) => SCENE_HEADER.indexOf(h);
        const seen = new Map();
        for (const { cells: c, ln } of t.rows) {
          const sc = c[0];
          if (seen.has(sc)) flag(sc, "scene listed twice (lines " + seen.get(sc) + ", " + ln + ")");
          seen.set(sc, ln);
          if (c.length !== SCENE_HEADER.length) {
            flag(sc, "row has " + c.length + " cells");
            continue;
          }
          const owner = c[col("Owner script")];
          const result = c[col("Result stage (on end and on timeout)")];
          const abort = c[col("Abort stage (speaker death or unload)")];
          const timeout = Number(c[col("Timeout (s)")]);
          if (!/^SkTr:Dialogue:SceneOwner$/.test(owner)) flag(sc, "owner script is '" + owner + "'");
          if (!result || result === "-") flag(sc, "no result stage");
          if (!abort || abort === "-") flag(sc, "no abort stage");
          if (result && result === abort) flag(sc, "abort stage equals the result stage");
          if (!(timeout > 0)) flag(sc, "timeout is '" + c[col("Timeout (s)")] + "'");
          if (c[col("Stop before disable")] !== "yes") flag(sc, "stop before disable is '" + c[col("Stop before disable")] + "'");
          if (c[col("Stage set by a phase")] !== "none") flag(sc, "a phase sets a stage: '" + c[col("Stage set by a phase")] + "'");
        }
        const idxScenes = new Set(needIndex().map((r) => r.scene).filter((s) => s && s !== "-"));
        for (const s of idxScenes) if (!seen.has(s)) flag(s, "scene in the index has no row in the scene table");
        for (const s of seen.keys()) if (!idxScenes.has(s)) flag(s, "scene table row for a scene the index does not use");
        const stated = /^(\d+) scenes:/m.exec(sec.lines.join("\n"));
        if (!stated || Number(stated[1]) !== seen.size) flag("scenes:count", "stated scene count " + (stated ? stated[1] : "(none)") + " differs from the table's " + seen.size);
        notes.push("scenes in the index: " + idxScenes.size + "; scene table rows: " + seen.size);
      }
    }
  } else if (name === "filtered") {
    const rows = needIndex().filter((r) => r.tag === "WHOLE" && stagingParts(r.staging).some((p) => FILTERED_STAGINGS.has(p)));
    const minor = rows.filter((r) => /^MIN\d+_/.test(r.line_key)).length;
    const story = rows.length - minor;
    const m = /WHOLE rows with a filtered staging \(VO-22\): \*\*(\d+)\*\* in all: \*\*(\d+)\*\* story lines[^\n]*?\*\*(\d+)\*\* minor-hunter lines/.exec(text);
    if (!m) flag("filtered:statement", "no 'WHOLE rows with a filtered staging (VO-22): **N** in all: **S** story lines ... **M** minor-hunter lines' statement");
    else {
      if (Number(m[1]) !== rows.length) flag("filtered:total", "doc says " + m[1] + ", the index has " + rows.length);
      if (Number(m[2]) !== story) flag("filtered:story", "doc says " + m[2] + " story lines, the index has " + story);
      if (Number(m[3]) !== minor) flag("filtered:minor", "doc says " + m[3] + " minor lines, the index has " + minor);
      if (Number(m[2]) + Number(m[3]) !== Number(m[1])) flag("filtered:sum", "story + minor differs from the total");
    }
    const dirs = resolveDirs(argv);
    if (!argv.includes("--no-readme")) {
      const fact = parseReadme(dirs.dialogue).facts.find((f) => f.name === "whole-filtered");
      if (!fact) flag("filtered:readme", "the README states no filtered WHOLE figure");
      else if (fact.value !== story) flag("filtered:readme", "README says " + fact.value + " (" + fact.where + "), the index has " + story + " story rows");
      else notes.push("README filtered WHOLE: " + fact.value + " (" + fact.where + ")");
    }
    const sec = section(lines, /^## \d+\. WHOLE rows in a filtered staging/);
    const t = sec && tableAfter(sec.lines, /^\| Staging \| WHOLE rows \|/, sec.start);
    if (!t) flag("filtered:table", "no per-staging table");
    else {
      const want = new Map();
      for (const r of rows) want.set(r.staging, (want.get(r.staging) || 0) + 1);
      let sum = 0;
      for (const { cells: c } of t.rows) {
        sum += Number(c[1]);
        if (want.get(c[0]) !== Number(c[1])) flag("filtered:staging:" + c[0], "table says " + c[1] + ", the index has " + (want.get(c[0]) || 0));
      }
      for (const s of want.keys()) if (!t.rows.some((r) => r.cells[0] === s)) flag("filtered:staging:" + s, "staging missing from the table");
      if (sum !== rows.length) flag("filtered:table-sum", "table sums to " + sum + ", the index has " + rows.length);
    }
    notes.push("filtered WHOLE rows in the index: " + rows.length + " (story " + story + ", minor " + minor + ")");
  } else if (name === "choice") {
    const sec = section(lines, /^## \d+\. Player-choice phases with no audio/);
    if (!sec) flag("choice:section", "no '## n. Player-choice phases with no audio' section");
    else {
      const t = tableAfter(sec.lines, /^\| Rule \| Value \|/, sec.start);
      const need = ["phase ends", "hold before the next line", "timeout while waiting", "if G-26c passes", "if G-26c fails"];
      for (const k of need) {
        const row = t && t.rows.find((r) => r.cells[0] === k);
        if (!row) flag("choice:" + k, "timing row '" + k + "' missing");
        else if (!row.cells[1] || row.cells[1].length < 20) flag("choice:" + k, "timing row '" + k + "' has no rule");
      }
      const hold = t && t.rows.find((r) => r.cells[0] === "hold before the next line");
      if (hold && !/\d+(\.\d+)? s\b/.test(hold.cells[1])) flag("choice:hold-value", "the hold names no time in seconds");
      notes.push("choice timing rows: " + (t ? t.rows.length : 0));
    }
  } else if (name === "voicetypes") {
    const sec = section(lines, /^## \d+\. Voice-type assignments/);
    const t = sec && tableAfter(sec.lines, /^\| Speaker \| Voice type \|/, sec.start);
    if (!t) flag("voicetypes:table", "no voice-type table");
    else {
      const doc = new Map(t.rows.map((r) => [r.cells[0], { vt: (/`([^`]+)`/.exec(r.cells[1]) || [])[1] || "", n: Number(r.cells[2]) }]));
      const dirs = resolveDirs(argv);
      if (!argv.includes("--no-readme")) {
        for (const r of parseReadmeVoiceTable(dirs.dialogue)) {
          if (!r.voiceType) continue; // "none" (the Broker) and "own voices" (companions, listed under their own names)
          const speakers = README_CHARACTER[r.character];
          if (!speakers) {
            flag("voicetypes:readme:" + r.character, "README character with no speaker mapping");
            continue;
          }
          for (const s of speakers) {
            const d = doc.get(s);
            if (!d) flag("voicetypes:" + s, "README speaker missing from the table");
            else if (d.vt !== r.voiceType) flag("voicetypes:" + s, "table says " + d.vt + ", README says " + r.voiceType);
          }
        }
        for (const h of parseMinors(dirs.content).hunters) {
          const label = "MIN" + String(h.num).padStart(2, "0") + " " + h.name;
          const d = doc.get(label);
          if (!d) flag("voicetypes:" + label, "minor hunter missing from the table");
          else if (d.vt !== h.voiceType) flag("voicetypes:" + label, "table says " + d.vt + ", minor-hunters.md says " + h.voiceType);
        }
      }
      // the index agrees with the table
      const byLabel = new Map();
      for (const r of needIndex()) {
        if (!VOICED.has(r.tag)) continue;
        const mm = /^(MIN\d+)_/.exec(r.line_key);
        const label = mm ? [...doc.keys()].find((k) => k.startsWith(mm[1] + " ")) || mm[1] : r.speaker;
        const e = byLabel.get(label) || { n: 0, vts: new Set() };
        e.n++;
        e.vts.add(r.voice_type);
        byLabel.set(label, e);
      }
      for (const [label, e] of byLabel) {
        const d = doc.get(label);
        if (!d) flag("voicetypes:" + label, "speaker in the index missing from the table");
        else {
          if (e.vts.size !== 1 || !e.vts.has(d.vt)) flag("voicetypes:" + label, "index voice types " + [...e.vts].join(",") + " differ from the table's " + d.vt);
          if (e.n !== d.n) flag("voicetypes:" + label, "table says " + d.n + " voiced rows, the index has " + e.n);
        }
      }
      for (const label of doc.keys()) if (!byLabel.has(label)) flag("voicetypes:" + label, "table row for a speaker with no voiced row");
      notes.push("voice-type table rows: " + doc.size + "; speakers in the index: " + byLabel.size);
    }
  } else throw new Error("--rule must be draft, scenes, filtered, choice or voicetypes");

  const mustFlag = mustFlagList(argv);
  if (mustFlag) {
    for (const f of flagged) console.log("flagged " + f.key + ": " + f.why);
    finish(controlResult(flagged.map((f) => f.key), mustFlag, mustPassList(argv)), "CONTROL FLAGGED " + name.toUpperCase(), notes);
    return;
  }
  const tokens = { draft: "RECORDS DRAFT MARKED", scenes: "SCENE OWNERS OK", filtered: "FILTERED WHOLE REPORTED", choice: "SILENT CHOICE TIMING OK", voicetypes: "VOICE TYPES MATCH" };
  finish(flagged.map((f) => f.key + ": " + f.why), tokens[name], notes);
});
