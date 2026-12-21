#!/usr/bin/env node
// WP-023 tone rework (leaf-wp-023.4 cloud, leaf-wp-023.5 bor): one delivery per spliced line, as a hard rule.
// Reads only text: the picker's JSON outputs under tests/gates/WP-023/delivery/ and evidence-tone/, the dialogue index
// docs/dialogue-index.csv and the tone run sheet. Steps (each prints "<STEP> OK ..." or FAIL lines with a code):
//   --step coverage [--file <json>] [--measured]
//        the picker's coverage of every voiced line of the index: counts equal the index (WHOLE, TRIM, SPLICE, MIN rows
//        left out), every single-delivery set has one class, says exactly the line's words, has no more pieces than its
//        staging allows, no question piece outside a question, and (measured) every inner cut in a pause; WHOLE and TRIM
//        rows carry no text (vanilla text stays out of the public repo)        E_TOTALS E_MIXED E_WORDS E_SIZE E_TYPE E_EDGE E_TEXT E_NONE E_BASIS
//   --step rerun        (cloud only) the committed coverage-cloud.json is what the picker writes now            E_STALE
//   --step rewrites     rewrite-options.json: the lines with no single-delivery set (05, 10, 11) have 2-3 options
//        A..C, every option a new wording in one speaking class (never yell), naming no other speaker (D139); the
//        estimates re-checked by the picker (cloud: --timing from the project files); the ask file lists every option
//                                                                              E_REWRITE E_D139 E_ASK E_ESTIMATE
//   --step runsheet [--sheet <md>]  docs/parts/WP-023/bor-run-tone.md is runnable: every script, subcommand and step it
//        names exists; windowless and window parts marked; the game only in the part that needs "PC free"; the CK only in
//        the Stephen block; the tone evidence folder set before any wp023_voice.py step; gate-check only redacted; no
//        bare python, grep or downloads                                         E_SHEET
//   --step proposal     (bor) proposal-tone.json and edge-calibration.json: every chosen set one class with measured
//        clean cuts and inward offsets only; every test line and every option tried; each b20 set the recognizer heard
//        with a stray syllable is refused by the new rules or was built with outward pad (the positive control on real
//        recordings)                                                             E_PROPOSAL E_CALIB
//   --step classes      (bor) classes.json classifies every voice a SPLICE line is cast in (barks against talk
//        AUC at least 0.75, a radio flag; eclipticfemale01 radio), each with its sentence and edge tables  E_CLASSES
//   --step ab           (bor) ab-tone.json: a TONE file per test line with a set, an option file per built option,
//        written under E:\SFVoiceWork (never the repo)                           E_AB
//   --step masters      (bor) evidence-tone/cut-tone.json: one class per master, the others kept as b20 masters  E_MASTERS
//   --step session      (bor) evidence-tone/session-tone: this session's harness log ran mode 15 in qasmoke and played
//        at least one line                                                       E_SESSION
//   --control           with --step: the step's check on broken copies (built in memory) must flag each code;
//                       prints <STEP> CONTROL FLAGGED n=<k>
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { REPO_ROOT, WP_DIR, DOCS_DIR, PROJECT, readText, readJson, csvObjects, words, parseArgs, finish, tmpDir, rmTree, python } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--step", "--file", "--sheet", "--timing"]);
const STEP = flags["--step"];
const CONTROL = !!flags["--control"];
const DEL = path.join(WP_DIR, "delivery");
const EVT = path.join(WP_DIR, "evidence-tone");
const CLASSES = ["quiet", "normal", "raised", "yell"];
const PICK = path.join(WP_DIR, "bor", "wp023_pick.py");
const TIMING = flags["--timing"] || path.join(PROJECT, "research", "vanilla-voices", "transcripts", "timing");
const CUTLIST = path.join(PROJECT, "research", "vanilla-voices", "07-resolved-cut-list.csv");
const ASK = path.join(PROJECT, "plan", "asks", "2026-12-21-voice-rewrite-options.md");
const INDEX = csvObjects(readText(path.join(REPO_ROOT, "docs", "dialogue-index.csv"))).rows;
const kindOf = (r) => r.tag || r.kind;
const VOICED = INDEX.filter((r) => ["WHOLE", "TRIM", "SPLICE"].includes(kindOf(r)) && !r.line_key.startsWith("MIN"));
const stopOf = (w) => { w = String(w).replace(/["'\u201d)]+$/, ""); if (!w) return ""; if (w.endsWith("?")) return "?"; if (/[.!]$/.test(w)) return "."; return /[,;:\-\u2014\u2026]$/.test(w) ? "," : ""; };
const maxPieces = (st) => (/comms|PA|helmet|hail|after-escape/.test(st || "") && !/in-person/.test(st || "") ? 5 : 3);
const read = (f) => readJson(f);

// One chosen set against the hard rules. pieces: [{text, cls, src_stop, gap_before_s, gap_after_s, dip_in_db, dip_out_db}]
function setProblems(pieces, text, staging, measured, rules, add, tag) {
  const cls = new Set(pieces.map((p) => p.cls));
  if (cls.size !== 1 || !CLASSES.includes([...cls][0])) add("E_MIXED", `${tag}: classes ${[...cls].join(",")}`);
  if (words(pieces.map((p) => p.text).join(" ")).join(" ") !== words(text).join(" ")) add("E_WORDS", `${tag}: the pieces say "${pieces.map((p) => p.text).join(" ")}", the line is "${text}"`);
  if (pieces.length > maxPieces(staging)) add("E_SIZE", `${tag}: ${pieces.length} pieces for ${staging}`);
  const toks = String(text).split(/\s+/).filter((t) => words(t).length);
  let k = 0;
  for (const p of pieces) {
    k += String(p.text).split(/\s+/).filter((t) => words(t).length).length;
    const want = stopOf(toks[k - 1] || "");
    if ((want === "?") !== (p.src_stop === "?")) add("E_TYPE", `${tag}: "${p.text}" from a source ending '${p.src_stop}' where the line has '${want}'`);
    if (measured) for (const [g, d, side] of [[p.gap_before_s, p.dip_in_db, "in"], [p.gap_after_s, p.dip_out_db, "out"]]) {
      if (g === null || g === undefined) continue;
      if (!(g >= rules.MIN_GAP_S || (typeof d === "number" && d >= rules.MIN_DIP_DB))) add("E_EDGE", `${tag}: "${p.text}" cut ${side} with gap ${g} s and dip ${d} dB`);
    }
  }
}

export function checkCoverage(cov, { measured = false } = {}) {
  const P = [];
  const add = (c, t) => P.push([c, t]);
  const t = cov.totals || {};
  const n = (k) => VOICED.filter((r) => kindOf(r) === k).length;
  const want = { voiced: VOICED.length, whole: n("WHOLE"), trim: n("TRIM"), splice: n("SPLICE") };
  for (const [k, v] of Object.entries(want)) if (t[k] !== v) add("E_TOTALS", `totals.${k}=${t[k]}, the index has ${v}`);
  if ((cov.lines || []).length !== VOICED.length) add("E_TOTALS", `${(cov.lines || []).length} lines, the index has ${VOICED.length}`);
  const keys = new Set((cov.lines || []).map((l) => l.line_key));
  for (const r of VOICED) if (!keys.has(r.line_key)) add("E_TOTALS", `${r.line_key} missing`);
  const sp = (cov.lines || []).filter((l) => l.kind === "SPLICE");
  if (t.single_today !== t.whole + t.trim + sp.filter((l) => l.result === "single").length) add("E_TOTALS", `single_today=${t.single_today} is not WHOLE + TRIM + single SPLICE`);
  if (measured && !/^measured/.test(t.basis || "")) add("E_BASIS", `basis '${t.basis}', want measured`);
  if (measured && Object.values(cov.voices || {}).some((v) => v !== "sentence")) add("E_BASIS", `voices not measured per sentence: ${JSON.stringify(cov.voices)}`);
  const idx = Object.fromEntries(VOICED.map((r) => [r.line_key, r]));
  for (const l of cov.lines || []) {
    if (l.kind !== "SPLICE" && "text" in l) add("E_TEXT", `${l.line_key} (${l.kind}) carries text`);
    if (l.kind !== "SPLICE") continue;
    const ix = idx[l.line_key];
    if (ix && l.text !== ix.text) add("E_WORDS", `${l.line_key}: text differs from the index`);
    for (const mode of ["measured", "off"]) {
      const r = l[mode];
      if (!r) continue;
      if (r.result === "single") setProblems(r.pieces || [], l.text, l.staging, mode === "measured", cov.rules || {}, add, `${l.line_key}/${mode}`);
      else if ((r.pieces || []).length) add("E_NONE", `${l.line_key}/${mode}: result ${r.result} with pieces`);
    }
    const best = l.measured || l.off;
    if (best && l.result !== best.result) add("E_TOTALS", `${l.line_key}: result ${l.result}, its set says ${best.result}`);
  }
  return P;
}

export function checkRewrites(rw, ask) {
  const P = [];
  const add = (c, t) => P.push([c, t]);
  const speakers = [...new Set(INDEX.map((r) => r.speaker).filter((s) => s && !/^(PLAYER|TEXT)/.test(s)))];
  const lines = rw.lines || [];
  for (const k of ["Harrow_p5", "Brask_s1", "Marrick_m2"]) {
    const l = lines.find((x) => x.line_key === k);
    if (!l) { add("E_REWRITE", `no options for ${k}`); continue; }
    if (l.need !== "needed") add("E_REWRITE", `${k}: need '${l.need}', want needed`);
    if (l.options.length < 2 || l.options.length > 3) add("E_REWRITE", `${k}: ${l.options.length} options (2-3)`);
  }
  for (const l of lines) {
    const ix = VOICED.find((r) => r.line_key === l.line_key);
    if (!ix) { add("E_REWRITE", `${l.line_key} is not a voiced line of the index`); continue; }
    if (ix.text !== l.text || ix.voice_type !== l.voice_type || ix.staging !== l.staging) add("E_REWRITE", `${l.line_key}: text, voice or staging differ from the index`);
    const letters = l.options.map((o) => o.option).join("");
    if (!"ABC".startsWith(letters) || !letters) add("E_REWRITE", `${l.line_key}: options ${letters}, want A, B[, C]`);
    for (const o of l.options) {
      if (words(o.text).join(" ") === words(l.text).join(" ")) add("E_REWRITE", `${l.line_key} ${o.option}: same words as the line`);
      if (!o.classes?.length || o.classes.some((c) => !["quiet", "normal", "raised"].includes(c))) add("E_REWRITE", `${l.line_key} ${o.option}: classes ${o.classes}`);
      if (!o.estimate || !o.classes?.includes(o.estimate.delivery) || !(o.estimate.pieces >= 1 && o.estimate.pieces <= maxPieces(l.staging))) add("E_REWRITE", `${l.line_key} ${o.option}: estimate ${JSON.stringify(o.estimate)}`);
      for (const s of speakers) if (s !== l.speaker && new RegExp(`\\b${s.replace(/[^A-Za-z]/g, "")}\\b`, "i").test(o.text)) add("E_D139", `${l.line_key} ${o.option} names ${s}`);
      if (ask !== null && !ask.includes(`"${o.text}"`)) add("E_ASK", `the ask file does not list ${l.line_key} ${o.option} "${o.text}"`);
    }
  }
  return P;
}

const SHEET = path.join(DOCS_DIR, "bor-run-tone.md");
export function checkSheet(sheet) {
  const P = [];
  const add = (t) => P.push(["E_SHEET", t]);
  sheet = sheet.replace(/\r\n/g, "\n");
  const voice = readText(path.join(WP_DIR, "bor", "wp023_voice.py"));
  const deliv = readText(path.join(WP_DIR, "bor", "wp023_delivery.py"));
  const evid = readText(path.join(REPO_ROOT, "tools", "gates", "wp-023", "check-evidence.mjs"));
  const self = readText(path.join(REPO_ROOT, "tools", "gates", "wp-023", "check-tone.mjs"));
  const parts = sheet.split(/^## /m).slice(1).map((s) => [s.split("\n")[0], s]);
  const cmdsOf = (txt) => [...txt.matchAll(/```\n([\s\S]*?)```/g)].flatMap((m) => m[1].split("\n").map((l) => l.trim()).filter(Boolean));
  let all = 0;
  for (const [h, txt] of parts) {
    const cs = cmdsOf(txt);
    all += cs.length;
    if (cs.length && !/windowless|opens a window|GUI/.test(h)) add(`part '${h}' does not say windowless or that it opens a window`);
    let ev = false;
    for (const c of cs) {
      for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py|pas|ps1))/g)) if (!fs.existsSync(path.join(REPO_ROOT, ...m[1].split("\\")))) add(`missing script ${m[1]}`);
      const v = /wp023_voice\.py (\w+)/.exec(c);
      if (v && !new RegExp(`"${v[1]}": cmd_${v[1]}`).test(voice)) add(`wp023_voice.py has no command ${v[1]}`);
      const d = /wp023_delivery\.py (\w+)/.exec(c);
      if (d && !new RegExp(`"${d[1]}": cmd_${d[1]}`).test(deliv)) add(`wp023_delivery.py has no command ${d[1]}`);
      const e = /check-evidence\.mjs --step (\w+)/.exec(c);
      if (e && !new RegExp(`case "${e[1]}"`).test(evid)) add(`check-evidence.mjs has no step ${e[1]}`);
      if (e && !/--dir tests\\gates\\WP-023\\evidence-tone/.test(c)) add(`check-evidence without --dir evidence-tone: ${c}`);
      const t = /check-tone\.mjs --step (\w+)/.exec(c);
      if (t && !self.includes(`case "${t[1]}"`)) add(`check-tone.mjs has no step ${t[1]}`);
      if (/^set SKTR_WP023_EVIDENCE=evidence-tone$/.test(c)) ev = true;
      if (v && !ev) add(`wp023_voice.py ${v[1]} runs before 'set SKTR_WP023_EVIDENCE=evidence-tone' in part '${h}'`);
      if (v && v[1] === "run" && !/PC free/.test(h)) add(`a game session outside a part that needs PC free (${h})`);
      if (/sktr_mo2\.py run .*Creation Kit/.test(c) && !/Stephen block/.test(h)) add(`the CK starts outside the Stephen block (${h})`);
      if (/(^|\s)(grep|tail|findstr|python3?|curl|wget|Invoke-WebRequest)(\s|$)/.test(c)) add(`shell tool, download or bare python: ${c}`);
      if (/(^|[\\/\s])gate-check\.mjs/.test(c)) add(`gate-check called directly: ${c}`);
      if (/push .*(-f|--force)/.test(c)) add(`force push: ${c}`);
      if (/wabbajack/i.test(c)) add(`Wabbajack folder: ${c}`);
    }
  }
  for (const want of ["Part T", "Part L", "Part G", "Part E"]) if (!parts.some(([h]) => h.startsWith(want))) add(`no ${want}`);
  if (!parts.some(([h, txt]) => /PC free/.test(h) && cmdsOf(txt).some((c) => /wp023_voice\.py run --tag tone --mode 15 --cell qasmoke/.test(c)))) add("no paced session (run --tag tone --mode 15 --cell qasmoke) in a PC-free part");
  if (!/redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-023\\leaf-wp-023\.5\.md --out /.test(sheet)) add("no redacted gate-check of leaf-wp-023.5");
  if ((sheet.match(/^Expected/gm) || []).length < 5) add("fewer than 5 'Expected' blocks");
  return [P, all];
}

export function checkProposal(prop, cal, rw, testLines) {
  const P = [];
  const add = (c, t) => P.push([c, t]);
  const rules = prop.rules || {};
  if (!(rules.MIN_DIP_DB > 0 && rules.MIN_GAP_S > 0)) add("E_PROPOSAL", "no edge rules recorded");
  if ((rules.OFFSETS_MS || []).some((o) => o < 0)) add("E_PROPOSAL", `an outward offset in ${rules.OFFSETS_MS}`);
  const got = prop.lines || [];
  for (const k of testLines) if (!got.some((r) => r.line_key === k && !("option" in r))) add("E_PROPOSAL", `test line ${k} not tried`);
  for (const l of rw.lines || []) for (const o of l.options) if (!got.some((r) => r.line_key === l.line_key && r.option === o.option)) add("E_PROPOSAL", `option ${l.line_key} ${o.option} not tried`);
  for (const r of got) {
    const tag = r.line_key + (r.option ? "." + r.option : "");
    if (!(r.new || []).length) { if (r.result !== "no consistent set: rewrite") add("E_PROPOSAL", `${tag}: no set but result '${r.result}'`); continue; }
    setProblems(r.new, r.text, r.staging, true, rules, (c, t) => add(c === "E_WORDS" || c === "E_MIXED" || c === "E_EDGE" || c === "E_TYPE" || c === "E_SIZE" ? "E_PROPOSAL" : c, `${c} ${t}`), tag);
    if (!(r.wanted || []).includes(r.delivery)) add("E_PROPOSAL", `${tag}: delivery ${r.delivery} not wanted ${r.wanted}`);
    if (!((rules.OFFSETS_MS || []).includes(r.offset_ms))) add("E_PROPOSAL", `${tag}: offset ${r.offset_ms}`);
    if (typeof r.heard !== "string") add("E_PROPOSAL", `${tag}: not heard by the recognizer`);
  }
  const wrong = (cal.lines || []).filter((c) => c.heard_match !== null && c.heard_match < 1);
  if (!wrong.length) add("E_CALIB", "no b20 set heard wrong in the calibration (the control has nothing to catch)");
  for (const c of wrong) if (!(c.new_rules || []).length && !(c.pad_ms_b20 > 0)) add("E_CALIB", `${c.line_key}: heard "${c.heard_match}" in b20, but the new rules keep its set and it had no outward pad`);
  return P;
}

// classes.json and the per-sentence tables cover every voice a SPLICE line of the index is cast in
export function checkClasses(meta, have) {
  const P = [];
  const add = (t) => P.push(["E_CLASSES", t]);
  const need = [...new Set(VOICED.filter((r) => kindOf(r) === "SPLICE").map((r) => r.voice_type))].sort();
  for (const vt of need) {
    const v = (meta.voices || {})[vt];
    if (!v) { add(`${vt} not classified`); continue; }
    if (!(v.separation_auc >= 0.75)) add(`${vt}: separation_auc ${v.separation_auc} (barks against talk under 0.75)`);
    if (typeof v.radio !== "boolean") add(`${vt}: no radio flag`);
    if (!(have[vt]?.sentences > 0 && have[vt]?.edges > 0)) add(`${vt}: no sentence or edge table`);
  }
  if (meta.voices?.eclipticfemale01 && meta.voices.eclipticfemale01.radio !== true) add("eclipticfemale01 (helmet radio) not marked radio");
  return P;
}

export function checkAb(ab, prop) {
  const P = [];
  const add = (t) => P.push(["E_AB", t]);
  if (!/^[A-Za-z]:\\SFVoiceWork\\/i.test(ab.folder || "")) add(`folder ${ab.folder} is not under E:\\SFVoiceWork`);
  for (const r of prop.lines || []) {
    if (!(r.new || []).length) continue;
    const name = `${String(r.n).padStart(2, "0")}_${r.line_key}_${r.option ? "option-" + r.option : "TONE"}`;
    const f = (ab.files || {})[name];
    if (!f) add(`no ${name}.wav`);
    else if (f.delivery !== r.delivery || !(f.seconds > 0)) add(`${name}: ${JSON.stringify(f)}`);
  }
  return P;
}

export function checkMasters(cut, prop) {
  const P = [];
  const add = (t) => P.push(["E_MASTERS", t]);
  const tl = (prop.lines || []).filter((r) => !r.option);
  for (const r of tl) {
    const c = (cut.lines || {})[r.line_key];
    if ((r.new || []).length) {
      if (!c) { add(`no master for ${r.line_key}`); continue; }
      const cls = new Set((c.fragments || []).map((f) => f.cls));
      if (cls.size !== 1 || [...cls][0] !== r.delivery) add(`${r.line_key}: classes ${[...cls]}`);
      if ((c.joins_s || []).length !== (c.fragments || []).length - 1) add(`${r.line_key}: ${(c.joins_s || []).length} joins for ${(c.fragments || []).length} pieces`);
      if (!(c.peak_db <= -0.9)) add(`${r.line_key}: peak ${c.peak_db}`);
    } else if (!(cut.kept_b20 || []).includes(r.line_key)) add(`${r.line_key} has no set and is not kept`);
  }
  return P;
}

export function checkSession(meta, log) {
  const P = [];
  const add = (t) => P.push(["E_SESSION", t]);
  if (meta.mode !== 15 || meta.cell !== "qasmoke" || meta.tag !== "tone") add(`session mode ${meta.mode} cell ${meta.cell} tag ${meta.tag}`);
  if (!meta.plugin_mode || meta.plugin_mode.restored !== true) add("the plugin's mode was not restored");
  if (!/SKTR\|P023\|START mode=15/.test(log)) add("the log has no START mode=15");
  if (!/SKTR\|P023\|said\|.*said=true/.test(log)) add("no line was said");
  return P;
}

const userLog = (dir) => {
  const out = [];
  const walk = (d) => { if (!fs.existsSync(d)) return; for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) walk(p); else if (/^SkTr_Harness023.*\.log$/i.test(n) && !/before-run/i.test(n)) out.push(p); } };
  walk(dir);
  return out.sort().map(readText).join("\n");
};
const testLinesOf = () => readJson(path.join(WP_DIR, "testset", "cutspec.json")).lines.filter((l) => l.route === "splice" && l.fragments.length > 1).map((l) => l.line_key);

function report(P, token) {
  finish(P.map(([c, t]) => `${c} ${t}`), token);
}
function control(name, cases) {
  // cases: [[code, problems]]: each must contain its code
  const miss = cases.filter(([code, P]) => !P.some(([c]) => c === code)).map(([code]) => `control not flagged: ${code}`);
  finish(miss, `${name} CONTROL FLAGGED n=${cases.length}`);
}
const clone = (o) => JSON.parse(JSON.stringify(o));

switch (STEP) {
  case "coverage": {
    const file = flags["--file"] ? path.resolve(REPO_ROOT, flags["--file"]) : path.join(DEL, "coverage-cloud.json");
    const cov = read(file);
    const measured = !!flags["--measured"];
    if (!CONTROL) {
      const t = cov.totals;
      report(checkCoverage(cov, { measured }), `COVERAGE OK voiced=${t.voiced} whole=${t.whole} trim=${t.trim} splice=${t.splice} measured_voices=${t.splice_measured} single_today=${t.single_today} none=${t.splice_none_measured ?? t.splice_none_off} not_measured=${t.splice_not_measured}`);
      break;
    }
    const mode = measured ? "measured" : "off";
    const one = cov.lines.findIndex((l) => l[mode]?.result === "single" && l[mode].pieces.length >= 2);
    const mut = (f) => { const c = clone(cov); f(c, c.lines[one][mode]); return checkCoverage(c, { measured: true }); };
    const base = checkCoverage(clone(cov), { measured });
    if (base.length) { report(base, ""); break; }
    const tight = (c, r) => { r.pieces[1].gap_before_s = 0; r.pieces[1].dip_in_db = 1.0; if (!c.lines[one].measured) c.lines[one].measured = r; };
    control("COVERAGE", [
      ["E_MIXED", mut((c, r) => { r.pieces[1].cls = r.pieces[0].cls === "yell" ? "normal" : "yell"; })],
      ["E_WORDS", mut((c, r) => { r.pieces[0].text = "banana"; })],
      ["E_SIZE", mut((c, r) => { r.pieces.push(...Array(5).fill(clone(r.pieces[0]))); })],
      ["E_TYPE", mut((c, r) => { r.pieces[0].src_stop = "?"; })],
      ["E_EDGE", mut(tight)],
      ["E_TOTALS", mut((c) => { c.lines.pop(); })],
      ["E_TEXT", mut((c) => { c.lines.find((l) => l.kind === "WHOLE").text = "vanilla words"; })],
      ["E_NONE", mut((c, r) => { const n = c.lines.find((l) => l.off?.result === "none" || l.measured?.result === "none"); (n.measured || n.off).pieces = [r.pieces[0]]; })],
      ["E_BASIS", mut((c) => { c.totals.basis = "estimate"; })],
    ]);
    break;
  }
  case "rerun": {
    const d = tmpDir("wp023-tone-");
    const out = path.join(d, "cov.json");
    const r = spawnSync(python()[0], [...python().slice(1), PICK, "coverage", "--timing", TIMING, "--cutlist", CUTLIST, "--out", out], { encoding: "utf8" });
    const P = [];
    if (r.status !== 0) P.push(["E_STALE", `picker exit ${r.status}: ${(r.stderr || "").slice(-400)}`]);
    else if (readText(out) !== readText(path.join(DEL, "coverage-cloud.json"))) P.push(["E_STALE", "coverage-cloud.json is not what the picker writes now (run it and review the diff)"]);
    rmTree(d);
    report(P, `RERUN OK ${(r.stdout || "").trim().split("\n")[0]}`);
    break;
  }
  case "rewrites": {
    const rw = read(path.join(DEL, "rewrite-options.json"));
    const ask = fs.existsSync(ASK) ? readText(ASK) : null;
    if (!CONTROL) {
      const P = checkRewrites(rw, ask);
      if (ask === null) P.push(["E_ASK", `no ask file ${ASK}`]);
      const r = spawnSync(python()[0], [...python().slice(1), PICK, "options", "--timing", TIMING], { encoding: "utf8" });
      if (r.status !== 0 || !/^OPTIONS OK/m.test(r.stdout)) P.push(["E_ESTIMATE", `${r.stdout}${r.stderr}`.trim().slice(-600)]);
      report(P, `REWRITES OK lines=${rw.lines.length} options=${rw.lines.reduce((s, l) => s + l.options.length, 0)}`);
      break;
    }
    const mut = (f, a = ask ?? "") => { const c = clone(rw); f(c); return checkRewrites(c, a); };
    control("REWRITES", [
      ["E_REWRITE", mut((c) => { c.lines = c.lines.filter((l) => l.line_key !== "Brask_s1"); })],
      ["E_REWRITE", mut((c) => { c.lines[0].options[0].classes = ["yell"]; })],
      ["E_REWRITE", mut((c) => { const l = c.lines.find((x) => x.line_key === "Harrow_p5"); l.options[0].text = l.text; })],
      ["E_D139", mut((c) => { const l = c.lines.find((x) => x.line_key === "Harrow_p5"); l.options[0].text = "Brask made it this far."; })],
      ["E_ASK", mut(() => {}, "an ask file that lists nothing")],
    ]);
    break;
  }
  case "runsheet": {
    const file = flags["--sheet"] ? path.resolve(REPO_ROOT, flags["--sheet"]) : SHEET;
    const sheet = readText(file);
    if (!CONTROL) { const [P, n] = checkSheet(sheet); report(P, `TONE RUNSHEET OK commands=${n}`); break; }
    const bad = (from, to) => checkSheet(sheet.replace(from, to))[0];
    control("TONE RUNSHEET", [
      ["E_SHEET", bad(/^set SKTR_WP023_EVIDENCE=evidence-tone$/m, "rem no evidence folder")],
      ["E_SHEET", bad(/run --tag tone --mode 15 --cell qasmoke/g, "run --tag tone --mode 7 --cell qasmoke")],
      ["E_SHEET", bad(/wp023_delivery\.py select$/m, "wp023_delivery.py pickall")],
      ["E_SHEET", bad(/node tools\\gates\\wp-200\\redact-gate-check\.mjs/g, "node tools\\unlazy\\scripts\\gate-check.mjs")],
      ["E_SHEET", bad(".venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py features", "python tests\\gates\\WP-023\\bor\\wp023_delivery.py features")],
    ]);
    break;
  }
  case "proposal": {
    const rw = read(path.join(DEL, "rewrite-options.json"));
    const tls = testLinesOf();
    if (!CONTROL) {
      const prop = read(path.join(DEL, "proposal-tone.json")), cal = read(path.join(DEL, "edge-calibration.json"));
      const tl = prop.lines.filter((r) => !r.option);
      report(checkProposal(prop, cal, rw, tls), `PROPOSAL OK lines=${tl.length} one_tone=${tl.filter((r) => r.new.length).length} heard_right=${tl.filter((r) => r.heard_match === 1).length} options_built=${prop.lines.filter((r) => r.option && r.new.length).length} calibration=${cal.lines.map((c) => c.line_key + ":" + (c.new_rules.length ? "refused" : "kept")).join(",")}`);
      break;
    }
    // synthetic good proposal: every test line and option with a clean two-piece set; calibration with one caught set
    const pc = (text, extra = {}) => ({ text, cls: "normal", score: 0.1, src_stop: stopOf(text), gap_before_s: 0.0, dip_in_db: 9.0, gap_after_s: null, dip_out_db: null, ...extra });
    const entry = (k, opt) => ({ line_key: k, ...(opt ? { option: opt } : {}), n: 1, text: "Hold position.", staging: "in-person", wanted: ["normal"], delivery: "normal", offset_ms: 0, heard: "Hold position.", heard_match: 1,
      new: [pc("Hold", { src_stop: "", gap_before_s: null, dip_in_db: null, gap_after_s: 0.0, dip_out_db: 8.0 }), pc("position.")], result: "consistent" });
    const good = { rules: { MIN_DIP_DB: 6, MIN_GAP_S: 0.03, OFFSETS_MS: [0, 15, 30] }, lines: [...tls.map((k) => entry(k)), ...rw.lines.flatMap((l) => l.options.map((o) => entry(l.line_key, o.option)))] };
    const cal = { lines: [{ line_key: "Brask_k1", heard_match: 0.89, pad_ms_b20: -30, new_rules: ["R_EDGE 'at home.'"] }] };
    const base = checkProposal(good, cal, rw, tls);
    if (base.length) { report(base, ""); break; }
    const mut = (f, c2 = cal) => { const g = clone(good); f(g); return checkProposal(g, c2, rw, tls); };
    control("PROPOSAL", [
      ["E_PROPOSAL", mut((g) => { g.lines[0].new[1].cls = "yell"; })],
      ["E_PROPOSAL", mut((g) => { g.lines[0].new[1].dip_in_db = 2.0; })],
      ["E_PROPOSAL", mut((g) => { g.lines[0].offset_ms = -20; })],
      ["E_PROPOSAL", mut((g) => { g.lines.pop(); })],
      ["E_CALIB", mut(() => {}, { lines: [{ line_key: "Brask_k1", heard_match: 0.89, pad_ms_b20: -30, new_rules: [] }] })],
      ["E_CALIB", mut(() => {}, { lines: [] })],
    ]);
    break;
  }
  case "classes": {
    const need = [...new Set(VOICED.filter((r) => kindOf(r) === "SPLICE").map((r) => r.voice_type))].sort();
    const rowsOf = (f) => (fs.existsSync(f) ? readText(f).split("\n").filter(Boolean).length - 1 : 0);
    if (!CONTROL) {
      const meta = read(path.join(DEL, "classes.json"));
      const have = Object.fromEntries(need.map((vt) => [vt, { sentences: rowsOf(path.join(DEL, "sentences", vt + ".csv")), edges: rowsOf(path.join(DEL, "edges", vt + ".csv")) }]));
      report(checkClasses(meta, have), `CLASSES OK voices=${need.length} radio=${need.filter((vt) => meta.voices[vt]?.radio).join(",") || "none"}`);
      break;
    }
    const meta = { voices: Object.fromEntries(need.map((vt) => [vt, { separation_auc: 0.9, radio: vt === "eclipticfemale01" }])) };
    const have = Object.fromEntries(need.map((vt) => [vt, { sentences: 10, edges: 20 }]));
    if (checkClasses(meta, have).length) { report(checkClasses(meta, have), ""); break; }
    const mut = (f) => { const m = clone(meta), h = clone(have); f(m, h); return checkClasses(m, h); };
    control("CLASSES", [
      ["E_CLASSES", mut((m) => { delete m.voices.spacermale01; })],
      ["E_CLASSES", mut((m) => { m.voices.genericmale02.separation_auc = 0.6; })],
      ["E_CLASSES", mut((m, h) => { h.eclipticmale01.edges = 0; })],
      ["E_CLASSES", mut((m) => { m.voices.eclipticfemale01.radio = false; })],
    ]);
    break;
  }
  case "ab": {
    if (!CONTROL) {
      const ab = read(path.join(DEL, "ab-tone.json")), prop = read(path.join(DEL, "proposal-tone.json"));
      report(checkAb(ab, prop), `AB OK files=${Object.keys(ab.files).length} folder=${ab.folder}`);
      break;
    }
    const prop = { lines: [{ n: 1, line_key: "Mags_a1", delivery: "normal", new: [{}] }, { n: 5, line_key: "Harrow_p5", option: "A", delivery: "raised", new: [{}] }] };
    const ab = { folder: "E:\\SFVoiceWork\\WP023\\delivery-ab-tone", files: { "01_Mags_a1_TONE": { delivery: "normal", seconds: 1.2 }, "05_Harrow_p5_option-A": { delivery: "raised", seconds: 1.4 } } };
    if (checkAb(ab, prop).length) { report(checkAb(ab, prop), ""); break; }
    control("AB", [
      ["E_AB", checkAb({ ...ab, folder: "C:\\repo\\tests" }, prop)],
      ["E_AB", checkAb({ ...ab, files: { "01_Mags_a1_TONE": ab.files["01_Mags_a1_TONE"] } }, prop)],
      ["E_AB", checkAb({ ...ab, files: { ...ab.files, "01_Mags_a1_TONE": { delivery: "yell", seconds: 1 } } }, prop)],
    ]);
    break;
  }
  case "masters": {
    if (!CONTROL) {
      const cut = read(path.join(EVT, "cut-tone.json")), prop = read(path.join(DEL, "proposal-tone.json"));
      report(checkMasters(cut, prop), `MASTERS OK new=${Object.keys(cut.lines).length} kept_b20=${cut.kept_b20.join(",") || "none"}`);
      break;
    }
    const prop = { lines: [{ line_key: "Mags_a1", delivery: "normal", new: [{}, {}] }, { line_key: "Harrow_p5", delivery: null, new: [] }] };
    const cut = { lines: { Mags_a1: { fragments: [{ cls: "normal" }, { cls: "normal" }], joins_s: [0.5], peak_db: -1.0 } }, kept_b20: ["Harrow_p5"] };
    if (checkMasters(cut, prop).length) { report(checkMasters(cut, prop), ""); break; }
    const mut = (f) => { const c = clone(cut); f(c); return checkMasters(c, prop); };
    control("MASTERS", [
      ["E_MASTERS", mut((c) => { c.lines.Mags_a1.fragments[1].cls = "yell"; })],
      ["E_MASTERS", mut((c) => { c.kept_b20 = []; })],
      ["E_MASTERS", mut((c) => { delete c.lines.Mags_a1; })],
      ["E_MASTERS", mut((c) => { c.lines.Mags_a1.peak_db = 0.0; })],
    ]);
    break;
  }
  case "session": {
    if (!CONTROL) {
      const dir = path.join(EVT, "session-tone");
      const meta = read(path.join(dir, "meta.json"));
      const log = userLog(dir);
      report(checkSession(meta, log), `SESSION OK said=${(log.match(/\|said\|/g) || []).length} choices=${(log.match(/\|choice\|/g) || []).length}`);
      break;
    }
    const meta = { mode: 15, cell: "qasmoke", tag: "tone", plugin_mode: { restored: true } };
    const log = "SKTR|P023|START mode=15\nSKTR|P023|said|sec=L key=Mags_a1 v=splice talked=true said=true ended=true\n";
    if (checkSession(meta, log).length) { report(checkSession(meta, log), ""); break; }
    control("SESSION", [
      ["E_SESSION", checkSession({ ...meta, mode: 7 }, log)],
      ["E_SESSION", checkSession(meta, log.replace("mode=15", "mode=7"))],
      ["E_SESSION", checkSession(meta, "SKTR|P023|START mode=15\n")],
      ["E_SESSION", checkSession({ ...meta, plugin_mode: { restored: false } }, log)],
    ]);
    break;
  }
  default:
    finish([`unknown --step ${STEP}`], "");
}
