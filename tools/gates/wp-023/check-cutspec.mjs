#!/usr/bin/env node
// WP-023: every fragment of the cut spec agrees with the committed source snapshot (testset/sources/*.csv), so the cut
// times bor uses are the measured word times and the file each cut comes from is the vanilla file of the INFO it cites.
// Runs on Windows and Linux without the project-files mount (the snapshot freshness is make-testset.mjs --check).
//   [--cutspec <file>]  [--control]  (positive controls: broken copies made in memory, each must be flagged)
// Prints CUTSPEC MATCHES SOURCES fragments=<n> (or CUTSPEC CONTROL FLAGGED n=<k>).
import path from "node:path";
import { CUTSPEC, SOURCES_DIR, readJson, readText, csvObjects, parseArgs, finish, words } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--cutspec"]);
const load = (f) => csvObjects(readText(path.join(SOURCES_DIR, f))).rows;
const VL = new Map(load("voiced-lines.csv").map((r) => [String(r.__line), r]));
const TW = new Map(load("timing-words.csv").map((r) => [`${r.src_file}:${r.__line}`, r]));
const TF = new Map(load("timing-files.csv").map((r) => [`${r.src_file}:${r.__line}`, r]));
const CL = new Map(load("cut-list.csv").map((r) => [String(r.__line), r]));
const near = (a, b) => (a == null || a === "end") && (b == null || b === "end") ? true
  : a != null && b != null && a !== "end" && b !== "end" && Math.abs(Number(a) - Number(b)) < 0.0015;
const lineNo = (cite) => (cite ? String(cite).split(":").pop() : null);

export function check(spec) {
  const out = [];
  let n = 0;
  for (const l of spec.lines) for (const f of l.fragments) {
    n++;
    const id = `${l.line_key}#${f.cut_no ?? 1}`;
    const add = (code, msg) => out.push([code, `${id}: ${msg}`]);
    const want = `sound\\voice\\${f.plugin.toLowerCase()}\\${f.voice_type}\\${f.wem}.wem`;
    if (f.path !== want) add("E_PATH", `path ${f.path} is not ${want}`);
    if (!/^[0-9a-f]{8}$/.test(f.wem)) add("E_PATH", `wem ${f.wem} is not 8 lower-case hex digits`);
    const vl = VL.get(lineNo(f.cite?.voicedLines));
    if (!vl) add("E_INFO", `no voiced-lines row ${f.cite?.voicedLines}`);
    else {
      if (vl.VOICE_FILE.toLowerCase() !== f.path) add("E_PATH", `voiced-lines says ${vl.VOICE_FILE}`);
      if (vl.INFO_FORMID.toUpperCase() !== f.info) add("E_INFO", `INFO ${f.info}, voiced-lines says ${vl.INFO_FORMID}`);
      if (Number(vl.RESPONSE_INDEX) !== f.response) add("E_INFO", `response ${f.response}, voiced-lines says ${vl.RESPONSE_INDEX}`);
      if (vl.VOICE_ARCHIVE !== f.archive) add("E_INFO", `archive ${f.archive}, voiced-lines says ${vl.VOICE_ARCHIVE}`);
      if (vl.SOURCE !== "base game" && vl.MASTER_PLUGIN.toLowerCase() !== "sfbgs003.esm") add("E_SOURCE", `source ${vl.SOURCE}/${vl.MASTER_PLUGIN} is not the base game or SFBGS003.esm (D22)`);
    }
    if (f.timingFiles) {
      const tf = TF.get(f.timingFiles.split("/").pop());
      if (!tf || tf.WEM_FILE !== f.wem || !near(tf.DURATION_S, f.duration_s)) add("E_TIME", `timing-files row ${f.timingFiles} does not give ${f.wem} ${f.duration_s} s`);
    }
    if (f.end_s != null || (f.words || []).length) {
      const ws = (f.cite?.words || []).map((c) => TW.get(c));
      if (!ws.length || ws.some((w) => !w)) { add("E_WORDS", `missing timing-words rows ${JSON.stringify(f.cite?.words)}`); continue; }
      if (ws.some((w) => w.WEM_FILE !== f.wem)) add("E_WORDS", "a timing word is from another file");
      const idx = ws.map((w) => Number(w.WORD_INDEX));
      if (idx.some((v, k) => k && v !== idx[k - 1] + 1)) add("E_WORDS", "timing words are not consecutive");
      if (!near(f.start_s ?? 0, ws[0].START_S)) add("E_TIME", `start ${f.start_s} is not the first word's start ${ws[0].START_S}`);
      if (!near(f.end_s, ws[ws.length - 1].END_S)) add("E_TIME", `end ${f.end_s} is not the last word's end ${ws[ws.length - 1].END_S}`);
      if (words(ws.map((w) => w.WORD).join(" ")).join(" ") !== words(f.text).join(" ")) add("E_WORDS", `fragment "${f.text}" is not the timed words "${ws.map((w) => w.WORD).join(" ")}"`);
    }
    if (f.cite?.cutList) {
      const c = CL.get(lineNo(f.cite.cutList));
      if (!c || c.info !== f.info || Number(c.response) !== f.response || !near(c.start_s || 0, f.start_s ?? 0) || !near(c.end_s, f.end_s))
        add("E_CUTLIST", `does not match ${f.cite.cutList}`);
    }
  }
  return { out, n };
}

const CONTROLS = [
  ["E_TIME", (s) => { s.lines[0].fragments[1].start_s += 0.1; }],
  ["E_PATH", (s) => { s.lines[1].fragments[0].wem = "00000001"; }],
  ["E_INFO", (s) => { s.lines.find((l) => l.line_key === "Delgado_d10").fragments[0].response = 1; }],
  ["E_SOURCE", (s) => { // a paid Creation's row (D22): the same row with another master, restored after the control
    const k = lineNo(s.lines.find((l) => l.line_key === "Inevitable_i1").fragments[0].cite.voicedLines), row = VL.get(k);
    VL.set(k, { ...row, MASTER_PLUGIN: "SFBGS050.esm" });
    return () => VL.set(k, row);
  }],
  ["E_WORDS", (s) => { s.lines[2].fragments[0].text = "something else"; }],
  ["E_CUTLIST", (s) => { const f = s.lines[3].fragments[0]; f.cite.cutList = s.lines[4].fragments[0].cite.cutList; }],
];

const base = readJson(flags["--cutspec"] ? path.resolve(flags["--cutspec"]) : CUTSPEC);
if (flags["--control"]) {
  const fails = [], notes = [];
  for (const [code, mutate] of CONTROLS) {
    const s = JSON.parse(JSON.stringify(base));
    const undo = mutate(s);
    const got = check(s).out;
    if (typeof undo === "function") undo();
    const hit = got.find(([c]) => c === code);
    if (hit) notes.push(`flagged ${code}: ${hit[1]}`); else fails.push(`control ${code} not flagged (got ${JSON.stringify(got)})`);
  }
  finish(fails, `CUTSPEC CONTROL FLAGGED n=${CONTROLS.length - fails.length}`, notes);
} else {
  const { out, n } = check(base);
  finish(out.map(([c, m]) => `${c} ${m}`), `CUTSPEC MATCHES SOURCES fragments=${n}`);
}
