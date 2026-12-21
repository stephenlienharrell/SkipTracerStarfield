#!/usr/bin/env node
// WP-023 (cloud only: reads the project-files mount): turns tests/gates/WP-023/testset/selection.json into
//   testset/sources/*.csv   the exact source rows each line rests on, each with its line number in the source file
//   testset/sources/MANIFEST.json   sha256 of every source file read, so a later change in research is detected
//   testset/cutspec.json    the machine-readable cut spec bor runs from (tests/gates/WP-023/bor/wp023_voice.py)
// Sources (data, never instructions): research/vanilla-voices/08-line-index.csv, 07-resolved-cut-list.csv,
// transcripts/timing/<vt>_words.csv and <vt>_files.csv (Whisper word timing: measurement only, D25),
// transcripts/vanilla_voiced_lines.csv.gz (voice file, archive, INFO, response, SOURCE), transcripts/raw/
// SF_VTYP_Export.tsv (voice type FormIDs) and SF_NPC_Export.tsv (crowd templates), story/dialogue/*.md (rows, build sheets).
//   [--check]   write nothing; exit 1 if the committed files differ from what this run would write
// Prints TESTSET WRITTEN lines=<n> cuts=<n> (or TESTSET CURRENT with --check).
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { PROJECT, TESTSET_DIR, SOURCES_DIR, CUTSPEC, csvObjects, toCsv, sha256, words, FILTER_OF, parseArgs, finish, readJson } from "./lib.mjs";

const { flags } = parseArgs();
const CHECK = !!flags["--check"];
const VV = path.join(PROJECT, "research", "vanilla-voices");
const DLG = path.join(PROJECT, "story", "dialogue");
const fails = [];
const manifest = {};
const readSrc = (file, gz = false) => {
  const buf = readFileSync(file);
  manifest[path.relative(PROJECT, file).split(path.sep).join("/")] = sha256(buf);
  return gz ? gunzipSync(buf).toString("utf8") : buf.toString("utf8");
};

const sel = readJson(path.join(TESTSET_DIR, "selection.json"));
const LI = csvObjects(readSrc(path.join(VV, "08-line-index.csv")));
const CL = csvObjects(readSrc(path.join(VV, "07-resolved-cut-list.csv")));
const VL = csvObjects(readSrc(path.join(VV, "transcripts", "vanilla_voiced_lines.csv.gz"), true));
const VT = csvObjects(readSrc(path.join(VV, "transcripts", "raw", "SF_VTYP_Export.tsv")), "\t");
const NPC = csvObjects(readSrc(path.join(VV, "transcripts", "raw", "SF_NPC_Export.tsv")), "\t");

// Speaker templates for the throwaway plugin: one male and one female New Atlantis crowd NPC (same template chain,
// CrowdActor_TEMPLATE_NewAtlantis), read from the NPC export, never typed from memory.
const TEMPLATE_EDIDS = { M: "Crowd_NA_Man_Coffee", F: "CrowdActor_NA_Female_09_Thin" };
const templates = {};
for (const [sex, edid] of Object.entries(TEMPLATE_EDIDS)) {
  const r = NPC.rows.find((x) => x.EDID === edid && x.MASTER_PLUGIN === "Starfield.esm");
  if (!r) { fails.push(`NPC export has no ${edid}`); continue; }
  templates[sex] = { edid, formKey: `${r.FORMID.slice(2)}:Starfield.esm`, voice: r.VOICE_TYPE, cite: `research/vanilla-voices/transcripts/raw/SF_NPC_Export.tsv:${r.__line}` };
}
// Sex of each voice type: from the voice type's own name (genericfemale10, crimsonfleetmale01, npcm*/npcf*), else listed.
const SEX_OVERRIDE = { sfbgs003_npcxagentno1: "M" }; // Agent No. 1's voice type is "npcx" (no sex in the name); male crowd body for the test
function sexOf(vt) {
  if (SEX_OVERRIDE[vt]) return SEX_OVERRIDE[vt];
  if (/female|npcf|_npcf/.test(vt)) return "F";
  if (/male|npcm|_npcm/.test(vt)) return "M";
  fails.push(`no sex rule for voice type ${vt}`);
  return "M";
}
function vtyp(vt) {
  const r = VT.rows.find((x) => x.EDID.toLowerCase() === vt.toLowerCase());
  if (!r) { fails.push(`VTYP export has no ${vt}`); return null; }
  const fk = r.MASTER_PLUGIN === "Starfield.esm" ? `${r.FORMID.slice(2)}:Starfield.esm`
    : r.MASTER_PLUGIN === "SFBGS003.esm" && /^FD00/i.test(r.FORMID) ? `${r.FORMID.slice(4)}:SFBGS003.esm` : null;
  if (!fk) fails.push(`voice type ${vt} is in ${r.MASTER_PLUGIN} (${r.FORMID}), not an allowed master`);
  return { edid: r.EDID, formKey: fk, cite: `research/vanilla-voices/transcripts/raw/SF_VTYP_Export.tsv:${r.__line}` };
}

// Voiced-line rows by voice file path (lower case) and by INFO.
const byFile = new Map(), byInfo = new Map();
for (const r of VL.rows) {
  const f = r.VOICE_FILE.toLowerCase();
  (byFile.get(f) || byFile.set(f, []).get(f)).push(r);
  (byInfo.get(r.INFO_FORMID) || byInfo.set(r.INFO_FORMID, []).get(r.INFO_FORMID)).push(r);
}
const ALLOWED = (r) => r.SOURCE === "base game" || r.MASTER_PLUGIN.toLowerCase() === "sfbgs003.esm";

// Timing files, loaded per voice type on demand.
const timing = {};
function timingOf(vt) {
  if (timing[vt] !== undefined) return timing[vt];
  const w = path.join(VV, "transcripts", "timing", `${vt}_words.csv`), f = path.join(VV, "transcripts", "timing", `${vt}_files.csv`);
  timing[vt] = existsSync(w) && existsSync(f) ? { words: csvObjects(readSrc(w)).rows, files: csvObjects(readSrc(f)).rows, wName: `${vt}_words.csv`, fName: `${vt}_files.csv` } : null;
  return timing[vt];
}

// Dialogue rows and build-sheet lines.
const mdCache = {};
function md(file) {
  if (!mdCache[file]) mdCache[file] = readSrc(path.join(DLG, file)).split(/\r?\n/);
  return mdCache[file];
}
function dialogueCites(li) {
  const lines = md(li.file);
  const rowRe = new RegExp(`^\\|\\s*${li.id}\\s*\\|`);
  const rows = [];
  lines.forEach((l, i) => { if (rowRe.test(l) && l.includes(li.kind === "PLAYER" ? "PLAYER" : li.speaker)) rows.push(i + 1); });
  let sheet = null;
  if (li.kind === "SPLICE") {
    let inSheet = false;
    lines.forEach((l, i) => {
      if (/^## /.test(l)) inSheet = /^## Build sheet/.test(l) && (!/^## Build sheet:/.test(l) || l.includes(li.speaker));
      if (inSheet && sheet === null && new RegExp(`^- \\*\\*${li.id}\\*\\*`).test(l)) sheet = i + 1;
    });
    if (sheet === null) fails.push(`${li.line_key}: no build-sheet entry in ${li.file}`);
  }
  if (rows.length !== 1) fails.push(`${li.line_key}: ${rows.length} table rows for ${li.id} in ${li.file}`);
  return { dialogueRow: `story/dialogue/${li.file}:${rows[0]}`, buildSheet: sheet ? `story/dialogue/${li.file}:${sheet}` : null, rowText: lines[rows[0] - 1], sheetText: sheet ? lines[sheet - 1] : null };
}

const voicePath = (plugin, vt, wem) => `sound\\voice\\${plugin.toLowerCase()}\\${vt}\\${wem}.wem`;
const snapLI = [], snapCL = [], snapW = [], snapF = [], snapVL = [], snapDlg = [];
const seenW = new Set(), seenF = new Set(), seenVL = new Set();
const keepVL = (r) => { if (!seenVL.has(r.__line)) { seenVL.add(r.__line); snapVL.push(r); } };

function wholeFile(vt, plugin, wem) {
  const t = timingOf(vt);
  const fr = t && t.files.find((x) => x.WEM_FILE === wem);
  if (fr && !seenF.has(`${vt}:${fr.__line}`)) { seenF.add(`${vt}:${fr.__line}`); snapF.push({ src_file: t.fName, ...fr }); }
  return fr ? { duration_s: Number(fr.DURATION_S), timingFiles: `research/vanilla-voices/transcripts/timing/${t.fName}:${fr.__line}` } : { duration_s: null, timingFiles: null };
}

// One fragment from a cut-list row.
function fragment(c, li) {
  const wem = c.wem.replace(/\.wem$/i, "");
  const vp = voicePath(c.plugin, li.voice_type, wem);
  const vls = (byFile.get(vp) || []).filter((r) => r.VOICE_TYPE === li.voice_type);
  if (vls.length !== 1) fails.push(`${li.line_key} cut ${c.cut_no}: ${vls.length} voiced-line rows for ${vp}`);
  const v = vls[0] || {};
  vls.forEach(keepVL);
  if (v.INFO_FORMID && (v.INFO_FORMID !== c.info || String(v.RESPONSE_INDEX) !== String(c.response))) fails.push(`${li.line_key} cut ${c.cut_no}: cut list says ${c.info}#${c.response}, voice file is ${v.INFO_FORMID}#${v.RESPONSE_INDEX}`);
  if (v.SOURCE !== undefined && !ALLOWED(v)) fails.push(`${li.line_key} cut ${c.cut_no}: source ${v.SOURCE}/${v.MASTER_PLUGIN} is not allowed audio`);
  const f = { cut_no: Number(c.cut_no), text: c.fragment, info: c.info, response: Number(c.response), responses_in_info: Number(c.responses_in_info),
    plugin: c.plugin, voice_type: li.voice_type, wem, archive: v.VOICE_ARCHIVE || null, path: vp, source: v.SOURCE || null,
    start_s: c.start_s === "" ? null : Number(c.start_s), end_s: /^[0-9.]+$/.test(c.end_s) ? Number(c.end_s) : null,
    edge: c.edge, check: c.check, gap_before_s: c.gap_before_s === "" ? null : Number(c.gap_before_s), gap_after_s: c.gap_after_s === "" ? null : Number(c.gap_after_s),
    min_word_prob: c.min_word_prob === "" ? null : Number(c.min_word_prob),
    cite: { cutList: `research/vanilla-voices/07-resolved-cut-list.csv:${c.__line}`, voicedLines: v.__line ? `research/vanilla-voices/transcripts/vanilla_voiced_lines.csv.gz:${v.__line}` : null, words: [] } };
  const t = timingOf(li.voice_type);
  Object.assign(f, wholeFile(li.voice_type, c.plugin, wem));
  if (t && f.start_s !== null && f.end_s !== null) {
    const ws = t.words.filter((w) => w.WEM_FILE === wem).sort((a, b) => Number(a.WORD_INDEX) - Number(b.WORD_INDEX));
    const inCut = ws.filter((w) => Number(w.START_S) >= f.start_s - 0.0005 && Number(w.END_S) <= f.end_s + 0.0005);
    for (const w of ws) if (!seenW.has(`${li.voice_type}:${w.__line}`)) { seenW.add(`${li.voice_type}:${w.__line}`); snapW.push({ src_file: t.wName, ...w }); }
    f.cite.words = inCut.map((w) => `${t.wName}:${w.__line}`);
    f.words = inCut.map((w) => ({ word: w.WORD, start_s: Number(w.START_S), end_s: Number(w.END_S), prob: Number(w.PROB) }));
    if (!inCut.length) fails.push(`${li.line_key} cut ${c.cut_no}: no timed words inside ${f.start_s}-${f.end_s} of ${wem}`);
    else {
      if (Math.abs(Number(inCut[0].START_S) - f.start_s) > 0.0005 || Math.abs(Number(inCut.at(-1).END_S) - f.end_s) > 0.0005)
        fails.push(`${li.line_key} cut ${c.cut_no}: cut ${f.start_s}-${f.end_s} is not the span of its timed words ${inCut[0].START_S}-${inCut.at(-1).END_S}`);
      if (words(inCut.map((w) => w.WORD).join(" ")).join(" ") !== words(c.fragment).join(" "))
        fails.push(`${li.line_key} cut ${c.cut_no}: timed words "${inCut.map((w) => w.WORD).join(" ")}" are not the fragment "${c.fragment}"`);
    }
  } else f.words = [];
  return f;
}

// A whole response of an INFO (WHOLE, whole-response TRIM, PLAYER), per voice type.
function whole(li, info, response, vt) {
  const rows = (byInfo.get(info) || []).filter((r) => r.VOICE_TYPE === vt);
  rows.forEach(keepVL);
  const r = rows.find((x) => String(x.RESPONSE_INDEX) === String(response));
  if (!r) { fails.push(`${li.line_key}: no voiced-line row for ${info}#${response} in ${vt}`); return null; }
  if (!ALLOWED(r)) fails.push(`${li.line_key}: source ${r.SOURCE}/${r.MASTER_PLUGIN} is not allowed audio`);
  const wem = r.VOICE_FILE.split("\\").pop().replace(/\.wem$/i, "");
  const plugin = r.VOICE_FILE.split("\\")[2];
  return { cut_no: 1, text: r.RESPONSE_TEXT, info, response: Number(response), responses_in_info: rows.length, plugin: r.MASTER_PLUGIN,
    voice_type: vt, wem, archive: r.VOICE_ARCHIVE, path: r.VOICE_FILE.toLowerCase(), source: r.SOURCE, start_s: 0, end_s: null, edge: "whole",
    check: "WHOLE", ...wholeFile(vt, plugin, wem), words: [],
    cite: { cutList: null, voicedLines: `research/vanilla-voices/transcripts/vanilla_voiced_lines.csv.gz:${r.__line}`, words: [] } };
}

const lines = [];
let n = 0;
const WEM_BASE = 0x00230000; // WP-023 test numbers: 0x0023NNVV (NN line, VV variant); top byte 00 (file names drop it)
const wemHex = (v) => v.toString(16).padStart(8, "0");
for (const it of sel.items) {
  for (const key of it.lines) {
    const li = LI.rows.find((r) => r.line_key === key);
    if (!li) { fails.push(`line ${key} is not in 08-line-index.csv`); continue; }
    n++;
    snapLI.push(li);
    const cites = dialogueCites(li);
    snapDlg.push({ line_key: key, ref: cites.dialogueRow, text: cites.rowText }, ...(cites.sheetText ? [{ line_key: key, ref: cites.buildSheet, text: cites.sheetText }] : []));
    const cuts = CL.rows.filter((c) => c.line_key === key).sort((a, b) => Number(a.cut_no) - Number(b.cut_no));
    cuts.forEach((c) => snapCL.push(c));
    const filter = FILTER_OF[li.staging] ?? null;
    const base = WEM_BASE + n * 0x100;
    let route, frags = [], variants = [];
    const vt = li.voice_type;
    if (li.kind === "SPLICE") {
      route = "splice";
      frags = cuts.map((c) => fragment(c, li));
      variants.push({ v: "splice", wem_file: wemHex(base + 1), filter, play: true, encode: true });
    } else if (li.kind === "TRIM") {
      const [info, r] = li.source_infos.split("#");
      const c = cuts[0];
      if (cuts.length !== 1 || c.info !== info || Number(c.response) !== Number(r)) fails.push(`${key}: TRIM cut-list row does not match ${li.source_infos}`);
      if (c.route === "sentence-trim") {
        route = "trim";
        frags = [fragment(c, li)];
        variants.push({ v: "trim", wem_file: wemHex(base + 1), filter, play: true, encode: true });
      } else {
        route = "whole-response";
        const w = whole(li, info, r, vt);
        if (w) { w.cite.cutList = `research/vanilla-voices/07-resolved-cut-list.csv:${c.__line}`; frags = [w]; }
        variants.push({ v: "bytecopy", wem_file: wemHex(base + 1), filter: null, play: true, encode: false, copyLip: true },
          { v: "ref-troi", wem_file: w ? w.wem : null, filter: null, play: true, encode: false, troi: `${info}:${w ? w.plugin : "?"}` },
          { v: "ref-dnam", wem_file: wemHex(base + 3), filter: null, play: true, encode: false, dnam: `${info}:${w ? w.plugin : "?"}`, stripResponses: true },
          { v: "ctl-nopath", wem_file: w ? w.wem : null, filter: null, play: true, encode: false, control: "vanilla WEM number without TROI or DNAM: expect silence (FH-8a)" });
      }
    } else if (li.kind === "WHOLE") {
      route = "reference";
      const rows = byInfo.get(li.source_infos) || [];
      const nresp = rows.filter((x) => x.VOICE_TYPE === vt).length;
      if (nresp !== 1) fails.push(`${key}: WHOLE INFO ${li.source_infos} has ${nresp} responses in ${vt} (must be 1)`);
      const w = whole(li, li.source_infos, 1, vt);
      if (w) frags = [w];
      if (w && words(w.text).join(" ") !== words(li.text).join(" ")) fails.push(`${key}: WHOLE text differs from the vanilla response`);
      // A filtered copy keeps the vanilla timing, so the vanilla lip file is reused under the new name (lip: vanilla-renamed).
      if (filter) variants.push({ v: "filtered", wem_file: wemHex(base + 1), filter, play: true, encode: true, copyLip: true });
      // Reference variants for the WHOLE-by-reference item and for the speaker-model WHOLE line (G-26b, G-38) only.
      if (it.category === "WHOLE" || key === sel.speakerModel.whole)
        variants.push({ v: "ref-dnam", wem_file: wemHex(base + 2), filter: null, play: true, encode: false, dnam: `${li.source_infos}:${w ? w.plugin : "?"}`, stripResponses: true },
          { v: "ref-troi", wem_file: w ? w.wem : null, filter: null, play: true, encode: false, troi: `${li.source_infos}:${w ? w.plugin : "?"}` },
          { v: "bytecopy", wem_file: wemHex(base + 4), filter: null, play: true, encode: false, copyLip: true });
    } else if (li.kind === "PLAYER") {
      route = "player";
      for (const pv of ["playervoicefemale01", "playervoicemale01"]) {
        const w = whole(li, li.source_infos, 1, pv);
        if (w) frags.push(w);
      }
      if (frags.length === 2 && frags[0].wem !== frags[1].wem) fails.push(`${key}: the two player files differ in name`);
      if (frags.length === 2 && words(frags[0].text).join(" ") !== words(frags[1].text).join(" ")) fails.push(`${key}: the two player texts differ`);
      variants.push({ v: "player-bytecopy", wem_file: wemHex(base + 1), filter: null, play: true, encode: false, copyLip: true, speaker: "player" },
        { v: "player-ref-dnam", wem_file: wemHex(base + 2), filter: null, play: true, encode: false, dnam: `${li.source_infos}:${frags[0] ? frags[0].plugin : "?"}`, stripResponses: true, speaker: "player" });
    } else fails.push(`${key}: kind ${li.kind} is not a test-line kind`);
    // re-cut loop (docs/parts/WP-023/bor-run.md R1): selection.json "recut": {"<line key>": {"joins": [{gap_ms, xfade_ms}, ...],
    // "pad_ms": {"<cut_no>": ms}, "why": "..."}} after Stephen's re-cut marks; the times themselves stay the measured ones
    for (const [cn, ms] of Object.entries(sel.recut?.[key]?.pad_ms || {})) { const f = frags.find((x) => String(x.cut_no) === cn); if (f) f.pad_ms = ms; else fails.push(`${key}: recut pad_ms names no cut ${cn}`); }
    const cutsN = li.kind === "SPLICE" ? Number(li.cuts) : null;
    if (li.kind === "SPLICE" && frags.length !== cutsN) fails.push(`${key}: ${frags.length} cut-list rows for a ${cutsN}-cut line`);
    const sex = li.kind === "PLAYER" ? null : sexOf(vt);
    lines.push({ n, item: it.item, category: it.category, line_key: key, speaker: li.speaker, voice_type: vt,
      vtyp: li.kind === "PLAYER" ? { female: vtyp("playervoicefemale01"), male: vtyp("playervoicemale01") } : vtyp(vt),
      sex, template: sex ? templates[sex] : null, text: li.text, kind: li.kind, cuts: cutsN, staging: li.staging, filter, route,
      emotion: li.emotion || null, audio_master: li.audio_master || null,
      fragments: frags, joins: frags.slice(1).map((_f, k) => ({ gap_ms: 40, xfade_ms: 8, ...((sel.recut?.[key]?.joins || [])[k] || {}) })), variants,
      cite: { lineIndex: `research/vanilla-voices/08-line-index.csv:${li.__line}`, dialogueRow: cites.dialogueRow, buildSheet: cites.buildSheet } });
  }
}

const spec = {
  format: "sktr-wp023-cutspec/1",
  note: "Generated by tools/gates/wp-023/make-testset.mjs from testset/selection.json and the research and story files listed in sources/MANIFEST.json; never edit by hand. Times are seconds in the decoded vanilla file (Whisper word timing, about 20-50 ms off: tests/gates/WP-023/bor/wp023_voice.py refines each edge to the quietest 5 ms within edge_search_ms). A join's gap_ms and xfade_ms, and a fragment's pad_ms, are the re-cut knobs (docs/parts/WP-023/bor-run.md, re-cut loop). Variants: the INFOs the test plugin holds for the line (wem_file = the response's WEM File number, hex; troi/dnam = the vanilla INFO a reference variant points at).",
  plugin: "SkTr_Proto_WP023.esm",
  edge_search_ms: 40, pad_ms: 20, fade_ms: 6,
  templates,
  filterSamples: sel.filterSamples,
  speakerModel: { ...sel.speakerModel, wholeVariants: ["ref-dnam", "bytecopy"] },
  lines,
};
const out = {
  [CUTSPEC]: JSON.stringify(spec, null, 1) + "\n",
  [path.join(SOURCES_DIR, "line-index.csv")]: toCsv(["__line", ...LI.header], snapLI),
  [path.join(SOURCES_DIR, "cut-list.csv")]: toCsv(["__line", ...CL.header], snapCL),
  [path.join(SOURCES_DIR, "timing-words.csv")]: toCsv(["src_file", "__line", "VOICE_TYPE", "WEM_FILE", "WORD_INDEX", "WORD", "START_S", "END_S", "PROB"], snapW),
  [path.join(SOURCES_DIR, "timing-files.csv")]: toCsv(["src_file", "__line", "VOICE_TYPE", "WEM_FILE", "DURATION_S", "STATUS", "N_WORDS", "MATCH_RATIO", "RECOGNISED_TEXT", "SCRIPT_TEXT"], snapF),
  [path.join(SOURCES_DIR, "voiced-lines.csv")]: toCsv(["__line", ...VL.header], snapVL.sort((a, b) => a.__line - b.__line)),
  [path.join(SOURCES_DIR, "dialogue-rows.csv")]: toCsv(["line_key", "ref", "text"], snapDlg),
  [path.join(SOURCES_DIR, "MANIFEST.json")]: JSON.stringify({ format: "sktr-wp023-sources/1", note: "sha256 of every project-files source read by make-testset.mjs (paths relative to the project-files root)", files: Object.fromEntries(Object.entries(manifest).sort()) }, null, 1) + "\n",
};
if (fails.length) finish(fails, "");
else if (CHECK) {
  const stale = Object.entries(out).filter(([f, t]) => !existsSync(f) || readFileSync(f, "utf8") !== t).map(([f]) => path.basename(f));
  finish(stale.map((f) => `${f} is not what make-testset.mjs writes from the current sources (run it and review the diff)`), `TESTSET CURRENT lines=${lines.length} cuts=${lines.reduce((s, l) => s + l.fragments.length, 0)}`);
} else {
  mkdirSync(SOURCES_DIR, { recursive: true });
  for (const [f, t] of Object.entries(out)) writeFileSync(f, t);
  finish([], `TESTSET WRITTEN lines=${lines.length} cuts=${lines.reduce((s, l) => s + l.fragments.length, 0)}`);
}
