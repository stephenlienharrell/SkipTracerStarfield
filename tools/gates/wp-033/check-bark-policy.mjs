#!/usr/bin/env node
// leaf-wp-033.1 bark policy coverage (final audit P-38, VO-12) on docs/bark-policy.md (read only).
// Every voice type in the cast (story/dialogue/README.md voice table, the companions' "own voices" included) and
// each minor hunter's voice type (story/content/minor-hunters.md) has a summary row and a "### `<vt>`" section.
// A section for an actor we create lists every bark subtype (CATEGORY Combat, Detection, Miscellaneous; not
// Shared Info) that voice type has in research/vanilla-voices/transcripts/vanilla_voiced_lines.csv.gz, read here
// by streaming, with the base-game/SFBGS003 line count; every row's decision is inherit, mask or accept silence;
// the D24 guard subtypes (Ally Killed, Detect Friend Die, Notice Corpse) are masked; the summary counts equal
// the section's decisions. A vanilla actor's section says its barks stay untouched.
//
//   --doc <md>                     run on a fixture.
//   --no-transcripts               skip the transcript comparison (structure only).
//   --must-flag k1,k2 [--must-pass k3]   positive control: CONTROL FLAGGED BARKS only if every k is flagged.
import path from "node:path";
import { run, finish, argValue, resolveDirs, readText, fromRoot, mustFlagList, mustPassList, controlResult } from "./lib.mjs";
import { parseReadmeVoiceTable, parseMinors } from "../../dialogue/lib/story.mjs";
import { VOICE_TYPE } from "../../dialogue/lib/model.mjs";
import { loadBarksByVoiceType, allowedVoicedRow } from "../../dialogue/lib/transcripts.mjs";

const DECISIONS = new Set(["inherit", "mask", "accept silence"]);
const GUARD = new Set(["Ally Killed", "Detect Friend Die", "Notice Corpse"]);
const CATS = new Set(["Combat", "Detection", "Miscellaneous"]);
const cells = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((x) => x.trim());

run(async () => {
  const argv = process.argv.slice(2);
  const dirs = resolveDirs(argv);
  const docFile = path.resolve(fromRoot(), argValue(argv, "--doc", path.join("docs", "bark-policy.md")));
  const lines = readText(docFile).split(/\r?\n/);
  const flagged = [];
  const flag = (key, why) => flagged.push({ key, why });

  // Voice types that must be covered, from the story files.
  const want = new Map(); // vt -> who
  for (const r of parseReadmeVoiceTable(dirs.dialogue)) {
    if (r.voiceType) want.set(r.voiceType, r.character);
    else if (/own voices/i.test(r.raw))
      for (const n of r.character.split(",").map((x) => x.trim())) {
        if (!VOICE_TYPE[n]) flag("vt:" + n, "README 'own voices' character with no known voice type");
        else want.set(VOICE_TYPE[n], n);
      }
  }
  for (const h of parseMinors(dirs.content).hunters) {
    if (!h.voiceType) flag("vt:MIN" + h.num, "minor hunter with no voice type in minor-hunters.md");
    else if (!want.has(h.voiceType)) want.set(h.voiceType, h.name);
  }

  // Summary table and sections of the doc.
  const sumStart = lines.findIndex((l) => /^\| Voice type \| Who \| Role \|/.test(l));
  const summary = new Map();
  if (sumStart < 0) flag("summary", "no summary table");
  else for (let j = sumStart + 2; j < lines.length && lines[j].startsWith("|"); j++) {
    const c = cells(lines[j]);
    summary.set(c[0], { role: c[2], inherit: c[3], mask: c[4], silence: c[5] });
  }
  const sections = new Map();
  let cur = null;
  lines.forEach((l, i) => {
    const h = /^### `([^`]+)`/.exec(l);
    if (h) {
      cur = { vt: h[1], ln: i + 1, text: [], rows: [] };
      if (sections.has(h[1])) flag("vt:" + h[1], "two sections");
      sections.set(h[1], cur);
      return;
    }
    if (/^##? /.test(l)) {
      cur = null;
      return;
    }
    if (!cur) return;
    cur.text.push(l);
    if (l.startsWith("|") && !/^\|\s*-/.test(l) && !/^\| Category \|/.test(l)) cur.rows.push({ c: cells(l), ln: i + 1 });
  });

  for (const [vt, who] of want) {
    if (!summary.has(vt)) flag("vt:" + vt, "no summary row (" + who + ")");
    if (!sections.has(vt)) flag("vt:" + vt, "no section (" + who + ")");
  }
  for (const vt of sections.keys()) if (!want.has(vt)) flag("vt:" + vt, "section for a voice type no cast member or minor uses");

  const barks = argv.includes("--no-transcripts") ? null : await loadBarksByVoiceType(dirs.transcripts, [...sections.keys()]);
  let rowsChecked = 0;
  for (const [vt, s] of sections) {
    const sum = summary.get(vt);
    if (sum && sum.role === "vanilla") {
      if (!/stay untouched/.test(s.text.join("\n"))) flag("vt:" + vt, "vanilla actor section does not say its barks stay untouched");
      if (s.rows.length) flag("vt:" + vt, "vanilla actor section has decision rows");
      continue;
    }
    if (!s.rows.length) flag("vt:" + vt, "no subtype rows");
    const counts = { inherit: 0, mask: 0, "accept silence": 0 };
    const docSubs = new Map();
    for (const { c, ln } of s.rows) {
      rowsChecked++;
      const [cat, sub, lines_, , , decision] = c;
      const key = vt + ":" + sub;
      docSubs.set(cat + "|" + sub, Number(lines_));
      if (!DECISIONS.has(decision)) flag(key, "decision '" + decision + "' at line " + ln);
      else counts[decision]++;
      if (GUARD.has(sub) && decision !== "mask") flag(key, "D24 guard subtype not masked (" + decision + ")");
      if (!c[6]) flag(key, "no reason");
    }
    if (sum && (Number(sum.inherit) !== counts.inherit || Number(sum.mask) !== counts.mask || Number(sum.silence) !== counts["accept silence"]))
      flag("vt:" + vt, "summary " + sum.inherit + "/" + sum.mask + "/" + sum.silence + " differs from the section's " + counts.inherit + "/" + counts.mask + "/" + counts["accept silence"]);
    if (barks) {
      const tr = new Map(); // cat|sub -> allowed line count
      for (const r of barks.get(vt.toLowerCase()) || []) {
        if (!CATS.has(r.CATEGORY) || r.SUBTYPE === "Shared Info") continue;
        const k = r.CATEGORY + "|" + r.SUBTYPE;
        tr.set(k, (tr.get(k) || 0) + (allowedVoicedRow(r) ? 1 : 0));
      }
      for (const [k, n] of tr) {
        if (!docSubs.has(k)) flag(vt + ":" + k.split("|")[1], "subtype in the transcripts has no row");
        else if (docSubs.get(k) !== n) flag(vt + ":" + k.split("|")[1], "doc says " + docSubs.get(k) + " lines, the transcripts have " + n);
      }
      for (const k of docSubs.keys()) if (!tr.has(k)) flag(vt + ":" + k.split("|")[1], "row for a subtype the transcripts do not have");
    }
  }

  const notes = ["voice types required: " + want.size + "; sections: " + sections.size + "; subtype rows checked: " + rowsChecked + (barks ? "; compared with vanilla_voiced_lines.csv.gz" : "; transcripts skipped")];
  const mustFlag = mustFlagList(argv);
  if (mustFlag) {
    for (const f of flagged) console.log("flagged " + f.key + ": " + f.why);
    finish(controlResult(flagged.map((f) => f.key), mustFlag, mustPassList(argv)), "CONTROL FLAGGED BARKS", notes);
    return;
  }
  finish(flagged.map((f) => f.key + ": " + f.why), "BARK POLICY COVERS CAST", notes);
});
