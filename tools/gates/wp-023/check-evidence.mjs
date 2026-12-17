#!/usr/bin/env node
// WP-023 bor evidence checker (leaf-wp-023.2). Reads only the text evidence tests/gates/WP-023/bor/wp023_voice.py and
// the SF1Edit run write into tests/gates/WP-023/evidence/ (never audio), and the committed spec files it ran from.
//   --step <name> [--tag <session tag>] [--pack loose|main|voices] [--dir <evidence dir>]
//   --self-test   builds a good synthetic evidence folder in a temp dir, checks that every step passes on it, then
//                 checks that each broken copy is flagged with its code (the positive controls of every step)
// Steps (each prints "<STEP> EVIDENCE OK ..." or FAIL lines with a code):
//   index      every source .wem of the cut spec found in an allowed archive (base game or SFBGS003, English or
//              language-neutral voice, face-animation or '- Main' archives only, never sfta0x/DLC, D22); every
//              source without a vanilla lip had its plugin's lip-capable archives (face animation or Main) read  E_INDEX
//   extract    every indexed file extracted under E:\SFVoiceWork\ (never inside a Wabbajack folder), .wem RIFF  E_EXTRACT
//   decode     every source decoded, length within 50 ms of the timing transcript                            E_DECODE
//   player     the G-26c offline pre-check ran on both body types and names its verdict                      E_PLAYER
//   cut        a master for every splice/trim/encoded line, joins = cuts - 1, edges moved inside the search
//              window, peak at or below -0.9 dBFS                                                            E_CUT
//   filter     the three named chains (comms, PA, helmet) applied to their sample lines and every filtered
//              line, each narrowing the band (less energy outside it than the raw master)                    E_FILTER
//   abclip     the A/B clip of a vanilla line against itself decoded, re-encoded and decoded again exists     E_ABCLIP
//   convert    every master converted unattended by WwiseConsole in one run, time per file recorded          E_CONVERT
//   lips       at least 12 new lip files from one CK run, time per file, every fallback lip from a generic
//              folder of the speaker's sex, and the empty-WAV control found failed: rejected in the compiler log
//              with no lip, or (bor b16: ffxc compiles silence) its lip flat by the size rule while no real lip is
//              flat (a real lip under 2x the control's size is a failed lip). Since bor b17 (format /3): THIS run's
//              FaceFX log (newer than lipstage) reports at least one ffxanim made, and every lip is newer than
//              lipstage (b17 took b16's lips while the CK made 0)                                            E_LIPS
//   stage      every voice file of proto/voice-files.csv staged with its lip, only under our own plugin's
//              voice folder (FH-8), no .wav; a lipless_vanilla row only for a WHOLE comms/PA line whose source the
//              index searched and found no vanilla lip for                                                   E_STAGE, E_PATH, E_LIPLESS
//              [--before-lips]: the A6 state before the CK lip run: CK rows may lack their lip (only CK rows) E_STAGE
//   build      the generator built the test plugin (BUILD OK, VERIFY OK, exit 0)                              E_BUILD
//   patch      the current patches.json applied; the recorded hash is the patched file; DNAM/TROI visible;
//              every speaker NPC with its own voice type and sex, no Traits from its template, height 1 (b17)  E_PATCH
//   compile    the current harness source compiled, not -release                                             E_COMPILE
//   deploy     --pack loose: the recorded plugin and loose voice files under our folder; main / voices: no
//              loose voice file and no .wav, the BA2s read back (voices: Voices_en with compression None)   E_DEPLOY, E_PATH
//   session    --tag: THIS session's harness log (never the before-run copy; START at or after the recording
//              start) ran to DONE in the session's mode (START mode = the requested mode, written into the
//              plugin and the plugin restored), every line it should log for the mode was logged (variants
//              compared without letter case: Papyrus logged 'trim' as 'Trim', b16) with a speaker (none
//              'missing'), and a loopback recording exists                                                   E_SESSION
//   measure    --tag: measured from this session's log with the expected-WAV detector (format /2); the ambience
//              window (ready to ambience) at least 3 s and above the floor (the loopback hears the game); the
//              null control (no expected WAV matches that ambience) holds, its score under the threshold, and the
//              threshold at least the b17 retune (0.35: b17's ambience reached 0.150, decoys 0.286); every logged
//              line was measured                                                                            E_MEASURE
//   heard      --tag: every G-26a line (section L) played                                                     E_HEARD
//   answers    --tag: every G-26b/G-26c reference and copy variant and every G-38 speaker-model call measured, and the
//              no-file control silent (else a 'played' reference proves nothing); prints the answer table   E_ANSWERS
//   g26b       the SF1Edit read: both masters scanned, every wanted vanilla INFO found and dumped            E_G26B
// No step decides a Yes/No answer of G-26b/c or G-38: those come from measure + the manual marks (leaf-wp-023.2).
import path from "node:path";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from "node:fs";
import { EVIDENCE, CUTSPEC, PROTO_DIR, WP_DIR, readJson, readText, csvObjects, sha256File, sha256, parseArgs, finish, tmpDir, rmTree, expectedLines } from "./lib.mjs";

const PLUGIN = "SkTr_Proto_WP023.esm";
const HASH_RECORD = path.join(WP_DIR, "proto", PLUGIN + ".sha256");
const PATCHES = path.join(PROTO_DIR, "patches.json");
const PSC = path.join(PROTO_DIR, "SkTr_Proto023_Harness.psc");
const SPEC = readJson(CUTSPEC);
const ROWS = csvObjects(readText(path.join(PROTO_DIR, "voice-files.csv"))).rows;
const LIPFAIL = "00239901";
const norm = (p) => p.replace(/\//g, "\\").toLowerCase().replace(/^\\+/, "");
const SOURCES = [...new Map(SPEC.lines.flatMap((l) => l.fragments).map((f) => [f.path, f])).values()];
const MASTERS = SPEC.lines.filter((l) => ["splice", "trim"].includes(l.route) || l.variants.some((v) => v.encode)).map((l) => l.line_key);
const ENCODED = ROWS.filter((r) => r.source.startsWith("master:"));
const FILES = ROWS.filter((r) => r.source.startsWith("master:") || r.source.startsWith("bytecopy:"));
const CK_LIPS = ROWS.filter((r) => r.lip === "ck");
const LIPLESS_STAGING = ["comms", "PA"]; // the face is not seen: a WHOLE line whose vanilla source has no lip may go lipless
const lineOf = (k) => SPEC.lines.find((l) => l.line_key === k);
const FILTERED = [...new Set([...SPEC.lines.filter((l) => l.filter).map((l) => `${l.line_key}.${l.filter}`),
  ...Object.entries(SPEC.filterSamples || {}).map(([c, k]) => `${k}.${c}`)])];
const voicePath = (vt, wem, ext) => `Sound/Voice/${PLUGIN}/${vt}/${wem}${ext}`;

export function allowedArchive(name) {
  const n = name.toLowerCase();
  if (SOURCES.some((f) => f.archive === name)) return true;
  if (!/voices|faceanim| - main/.test(n)) return false;
  if (/^(sfta0\d|sfbgs050|shatteredspace|kgcdoom)/.test(n) || /_(de|es|fr|ja|it|pl|ptbr|zhhans)\.ba2$/.test(n)) return false;
  return n.startsWith("starfield - ") || n.startsWith("sfbgs003 - ");
}

const clock = (hms) => { const m = /(\d{1,2}):(\d{2}):(\d{2})/.exec(hms || ""); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null; };
const startOf = (text) => { const m = /^\[(\d{1,2}:\d{2}:\d{2})\].*SKTR\|P023\|START\b/m.exec(text); return m ? clock(m[1]) : null; };
// THIS session's harness log: never the before-run copy sktr_game.py keeps (b16 measured it), and its START at or
// after the recording start (within 12 h). Returns { path, why }.
function userLog(dir, tag, started) {
  const root = path.join(dir, "session-" + tag);
  const all = [];
  const walk = (d) => { if (!existsSync(d)) return; for (const n of readdirSync(d)) { const p = path.join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/^SkTr_Harness023.*\.log$/i.test(n)) all.push(p); } };
  walk(root);
  const rec = clock(String(started || "").split(" ")[1]);
  let best = null;
  for (const p of all.sort()) {
    if (/before-run/i.test(path.basename(p))) continue;
    const st = startOf(readText(p));
    if (st == null) continue;
    const d = rec == null ? 0 : (((st - rec) % 86400) + 86400) % 86400;
    if (d > 12 * 3600) continue;
    if (!best || d < best.d) best = { d, path: p };
  }
  if (best) return { path: best.path };
  return { path: null, why: all.length ? `no harness log of this session under session-${tag} (${all.map((p) => path.basename(p)).join(", ")}: before-run copies or a START before the recording)` : `no SkTr_Harness023 user log under session-${tag}` };
}
const lc = (v) => String(v || "").toLowerCase();
const SEX = Object.fromEntries(SPEC.lines.filter((l) => l.sex).map((l) => [l.voice_type, l.sex]));
SEX[ROWS.find((r) => r.lip === "ck-fail-expected")?.voice_type || "crimsonfleetmale01"] ??= "M";
const GENERIC = { M: "GenericMaleEvenToned", F: "GenericFemaleEvenToned" };
// the sex of a fallback voice folder (b16 GenericMale/FemaleEvenToned, b17 GenericCrowdMale04/Female04)
const folderSex = (f) => (/female/i.test(f || "") ? "F" : /male/i.test(f || "") ? "M" : null);
// the detector threshold retuned on the b17 recordings (wp023_dsp.NCC_MIN; docs/parts/WP-023/b17-analysis.md)
const NCC_MIN_B17 = 0.35;

export function checkStep(step, dir, o = {}) {
  const P = []; // [code, text]
  const add = (c, t) => P.push([c, t]);
  const j = (n) => { const p = path.join(dir, n); if (!existsSync(p)) { add("E_MISSING", `${n} is missing`); return null; } return JSON.parse(readText(p)); };
  const noProblems = (e, code) => { for (const pr of e.problems || []) add(code, "runner problem: " + pr); };
  let note = "";
  switch (step) {
    case "index": {
      const e = j("index.json"); if (!e) break;
      noProblems(e, "E_INDEX");
      if (e.sources !== SOURCES.length) add("E_INDEX", `sources=${e.sources}, the cut spec has ${SOURCES.length}`);
      for (const f of SOURCES) if (!e.entries?.[norm(f.path)]) add("E_INDEX", `no archive entry for ${f.path}`);
      for (const [k, v] of Object.entries(e.entries || {})) if (!allowedArchive(v.archive)) add("E_INDEX", `${k} read from ${v.archive}, not an allowed archive (D22)`);
      for (const a of Object.keys(e.archives || {})) if (!allowedArchive(a)) add("E_INDEX", `archive ${a} was read (not allowed, D22)`);
      if (e.format !== "sktr-wp023-index/2" || !e.lip_archives || !Array.isArray(e.no_vanilla_lip)) add("E_INDEX", "index.json predates the lip-archive search (format /2: lip_archives, no_vanilla_lip): re-run index");
      else for (const f of SOURCES) {
        const lip = norm(f.path).replace(/\.wem$/, ".ffxanim");
        const listed = e.no_vanilla_lip.includes(f.path);
        if (!e.entries?.[lip] && !listed) add("E_INDEX", `${f.path}: no lip entry and not listed in no_vanilla_lip`);
        if (e.entries?.[lip] && listed) add("E_INDEX", `${f.path}: listed without a vanilla lip, but the index holds ${lip}`);
        if (listed && !(e.lip_archives[f.plugin.toLowerCase()] || []).length) add("E_INDEX", `${f.path}: no face-animation or Main archive of ${f.plugin} was read, so its lip is unsearched, not absent`);
      }
      note = `sources=${e.sources} lips_found=${e.lips_found} no_vanilla_lip=${(e.no_vanilla_lip || []).length} lip_archives=${Object.entries(e.lip_archives || {}).map(([k, v]) => `${k}:${v.join("+") || "none"}`).join(",")}`;
      break;
    }
    case "extract": {
      const e = j("extract.json"), idx = j("index.json"); if (!e || !idx) break;
      noProblems(e, "E_EXTRACT");
      const w = String(e.work || "");
      if (!/^E:[\\/]SFVoiceWork[\\/]/i.test(w) || /wabbajack/i.test(w)) add("E_EXTRACT", `work folder ${w} is not under E:\\SFVoiceWork\\ (or is inside Wabbajack)`);
      for (const k of Object.keys(idx.entries || {})) {
        const f = e.files?.[k];
        if (!f) add("E_EXTRACT", `${k} not extracted`);
        else if (k.endsWith(".wem") && f.riff !== "RIFF") add("E_EXTRACT", `${k} is not RIFF`);
      }
      note = `files=${Object.keys(e.files || {}).length}`;
      break;
    }
    case "decode": {
      const e = j("decode.json"); if (!e) break;
      noProblems(e, "E_DECODE");
      for (const f of SOURCES) {
        const d = e.files?.[f.path];
        if (!d) { add("E_DECODE", `${f.path} not decoded`); continue; }
        if (f.duration_s && Math.abs(d.seconds - f.duration_s) > 0.05) add("E_DECODE", `${f.path} decodes to ${d.seconds} s, timing says ${f.duration_s}`);
      }
      note = `files=${Object.keys(e.files || {}).length}`;
      break;
    }
    case "player": {
      const e = j("player-precheck.json"); if (!e) break;
      const vts = Object.keys(e.files || {}).sort().join(",");
      if (vts !== "playervoicefemale01,playervoicemale01") add("E_PLAYER", `body types checked: ${vts || "none"}`);
      if (!["AUDIBLE", "SILENT", "MIXED"].includes(e.verdict)) add("E_PLAYER", `no verdict (${e.verdict})`);
      note = `verdict=${e.verdict}`;
      break;
    }
    case "cut": {
      const e = j("cut.json"); if (!e) break;
      noProblems(e, "E_CUT");
      for (const k of MASTERS) {
        const c = e.lines?.[k], ln = SPEC.lines.find((l) => l.line_key === k);
        if (!c) { add("E_CUT", `no master for ${k}`); continue; }
        if (ln.route === "splice" && (c.joins_s || []).length !== ln.cuts - 1) add("E_CUT", `${k}: ${(c.joins_s || []).length} joins for ${ln.cuts} cuts`);
        for (const fr of c.fragments || []) for (const mv of fr.moved_ms || []) if (mv != null && Math.abs(mv) > SPEC.edge_search_ms + SPEC.pad_ms + 1) add("E_CUT", `${k}: an edge moved ${mv} ms (window ${SPEC.edge_search_ms} + pad ${SPEC.pad_ms})`);
        if (c.peak_db > -0.9) add("E_CUT", `${k}: peak ${c.peak_db} dBFS (headroom lost)`);
      }
      note = `masters=${Object.keys(e.lines || {}).length}`;
      break;
    }
    case "filter": {
      const e = j("filter.json"); if (!e) break;
      noProblems(e, "E_FILTER");
      const chains = Object.keys(e.chains || {}).sort().join(",");
      if (chains !== "PA,comms,helmet") add("E_FILTER", `chains ${chains}, want comms, PA, helmet`);
      for (const k of FILTERED) {
        const f = e.files?.[k];
        if (!f) add("E_FILTER", `${k} not filtered`);
        else if (!(f.outside_band_share < f.outside_band_share_raw)) add("E_FILTER", `${k}: the chain did not narrow the band`);
      }
      note = `files=${Object.keys(e.files || {}).length} chains=${Object.values(e.chains || {}).join(",")}`;
      break;
    }
    case "abclip": {
      const e = j("abclip.json"); if (!e) break;
      noProblems(e, "E_ABCLIP");
      if (typeof e.correlation !== "number" || !e.listen || !e.a_sha256 || !e.b_sha256) add("E_ABCLIP", "no A/B clip recorded");
      note = `line=${e.line} correlation=${e.correlation}`;
      break;
    }
    case "convert": {
      const e = j("convert.json"); if (!e) break;
      noProblems(e, "E_CONVERT");
      if (e.unattended !== true) add("E_CONVERT", "not an unattended run");
      if (e.files !== ENCODED.length) add("E_CONVERT", `files=${e.files}, voice-files.csv encodes ${ENCODED.length}`);
      for (const r of ENCODED) if (!e.wem?.[r.wem_file]) add("E_CONVERT", `no .wem for ${r.wem_file} (${r.line_key} ${r.variant})`);
      if (!(e.seconds_per_file >= 0)) add("E_CONVERT", "no time per file");
      note = `files=${e.files} seconds=${e.seconds} per_file=${e.seconds_per_file}`;
      break;
    }
    case "lips": {
      const e = j("lips.json"); if (!e) break;
      noProblems(e, "E_LIPS");
      const made = Object.keys(e.files || {}).filter((k) => k !== LIPFAIL);
      if (made.length < 12) add("E_LIPS", `${made.length} new lip files, want at least 12`);
      for (const r of CK_LIPS) if (!e.files?.[r.wem_file]) add("E_LIPS", `no lip file for ${r.wem_file} (${r.line_key})`);
      // the fallback route (b16): a lip from GenericMale/FemaleEvenToned must come from the folder of the speaker's sex
      for (const [k, f] of Object.entries(e.files || {})) {
        if (f.route === "generic" && folderSex(f.from_folder) !== SEX[f.voice_type]) add("E_LIPS", `${k} (${f.voice_type}) took the fallback lip from ${f.from_folder}, the speaker is ${SEX[f.voice_type] || "?"}`);
      }
      // bor b17: lipharvest took b16's lips from the speaker folders while the CK made 0 ffxanim (a false pass)
      if (e.format !== "sktr-wp023-lips/3") add("E_LIPS", `lips.json is ${e.format || "unversioned"}, not sktr-wp023-lips/3: it cannot show the lips are this CK run's (b17 took older lips): run lipstage, the CK lip run and lipharvest again`);
      else {
        const ff = e.facefx_log || {};
        if (ff.found !== true) add("E_LIPS", "no FaceFX run log of this CK run");
        else {
          if (ff.fresh !== true) add("E_LIPS", "the FaceFX run log is older than lipstage (not this run's)");
          if (!(ff.copied > 0)) add("E_LIPS", `the CK run made ${ff.copied} ffxanim files (its log), yet lips were harvested: they are not this run's`);
        }
        if (typeof e.run_start_epoch !== "number") add("E_LIPS", "no run start (lipstage staged_epoch)");
        else for (const [k, f] of Object.entries(e.files || {})) if (!(f.mtime >= e.run_start_epoch)) add("E_LIPS", `${k}: its lip (${f.mtime}) is older than this run's lipstage (${e.run_start_epoch})`);
      }
      // the control (acceptance: a failed file found from the log). b16 PROVED ffxc compiles an empty WAV, so a lip
      // for it is allowed only when the flat-lip rule finds it flat and no real lip flat; else the rejection in the log
      const fr = e.flat_lip_rule || null;
      const rejected = e.control_failed_in_log === true && e.control_has_lip === false;
      const flatOk = !!fr && fr.control_flat === true && Array.isArray(fr.flat);
      if (!rejected && !flatOk) add("E_LIPS", `the empty-WAV control was neither rejected in the log nor found flat (control ${fr?.control_bytes ?? "?"} bytes, smallest real ${fr?.min_real_bytes ?? "?"}, ratio ${fr?.ratio ?? "?"})`);
      for (const k of fr?.flat || []) add("E_LIPS", `${k}: a flat lip (under ${fr.ratio}x the empty control's ${fr.control_bytes} bytes): the compiler failed on it`);
      if (e.seconds_per_file_from_mtimes == null && !(e.ffxc?.seconds_per_file > 0)) add("E_LIPS", "no time per file");
      note = `generated=${made.length} routes=${Object.entries(e.routes || {}).map(([r, v]) => `${r}:${v.length}`).join(",") || "?"} per_file=${e.ffxc?.seconds_per_file ?? e.seconds_per_file_from_mtimes} control=${rejected ? "rejected" : `flat ${fr?.control_bytes}/${fr?.min_real_bytes} bytes`}`;
      break;
    }
    case "stage": {
      const e = j("stage.json"); if (!e) break;
      noProblems(e, "E_STAGE");
      const ckIds = new Set(CK_LIPS.map((r) => `${r.line_key} ${r.variant}`));
      const missing = new Set(e.ck_lips_missing || []);
      for (const m of missing) {
        if (!ckIds.has(m)) add("E_STAGE", `${m} is listed as a missing CK lip but is not a CK row`);
        else if (!o.beforeLips) add("E_STAGE", `CK lip missing for ${m} (run lipharvest, then stage)`);
      }
      // lipless rows: each must be a vanilla-renamed row of a WHOLE line staged where the face is not seen, whose
      // source the index searched (its plugin's face-animation or Main archive read) and found no vanilla lip for
      const idx = existsSync(path.join(dir, "index.json")) ? JSON.parse(readText(path.join(dir, "index.json"))) : {};
      const lipless = new Set();
      for (const x of e.lipless_vanilla || []) {
        const id = `${x.line_key} ${x.variant}`;
        const r = ROWS.find((y) => y.line_key === x.line_key && y.variant === x.variant && y.voice_type === x.voice_type);
        const ln = lineOf(x.line_key);
        const src = r && (r.source.startsWith("bytecopy:") ? r.source.slice(9) : ln?.fragments[0]?.path);
        if (!r || r.lip !== "vanilla-renamed") { add("E_LIPLESS", `${id}: not a row that copies a vanilla lip`); continue; }
        if (ln.kind !== "WHOLE") add("E_LIPLESS", `${id}: a ${ln.kind} line may not go lipless`);
        if (!LIPLESS_STAGING.includes(ln.staging)) add("E_LIPLESS", `${id}: staged ${ln.staging}, the face is seen: an in-person line needs a lip`);
        if (!(idx.no_vanilla_lip || []).includes(src)) add("E_LIPLESS", `${id}: index.json does not list ${src} as having no vanilla lip`);
        const plugin = SOURCES.find((f) => f.path === src)?.plugin?.toLowerCase();
        if (!((idx.lip_archives || {})[plugin] || []).length) add("E_LIPLESS", `${id}: no face-animation or Main archive of ${plugin} was searched`);
        lipless.add(`${r.voice_type}/${r.wem_file}`);
      }
      const files = Object.keys(e.files || {});
      for (const r of FILES) {
        if (!e.files?.[voicePath(r.voice_type, r.wem_file, ".wem")]) add("E_STAGE", `${voicePath(r.voice_type, r.wem_file, ".wem")} not staged`);
        const lipOk = lipless.has(`${r.voice_type}/${r.wem_file}`) || (o.beforeLips && r.lip === "ck" && missing.has(`${r.line_key} ${r.variant}`));
        if (!lipOk && !e.files?.[voicePath(r.voice_type, r.wem_file, ".ffxanim")]) add("E_STAGE", `${voicePath(r.voice_type, r.wem_file, ".ffxanim")} not staged`);
        if (lipless.has(`${r.voice_type}/${r.wem_file}`) && e.files?.[voicePath(r.voice_type, r.wem_file, ".ffxanim")]) add("E_LIPLESS", `${r.wem_file} is listed lipless but has a lip file`);
      }
      for (const f of files) {
        if (!f.startsWith(`Sound/Voice/${PLUGIN}/`)) add("E_PATH", `${f} is outside our own voice folder (FH-8)`);
        if (/\.wav$/i.test(f)) add("E_STAGE", `${f}: a .wav is staged`);
      }
      note = `files=${files.length} lipless_vanilla=${lipless.size} ck_lips_missing=${missing.size}${o.beforeLips ? " (before the CK lip run)" : ""}`;
      break;
    }
    case "build": {
      const e = j("build.json"); if (!e) break;
      const t = existsSync(path.join(dir, "build.txt")) ? readText(path.join(dir, "build.txt")) : "";
      if (e.exit !== 0 || !/^[0-9a-f]{64}$/.test(e.sha256 || "")) add("E_BUILD", `exit ${e.exit}, sha256 ${e.sha256}`);
      if (!/BUILD OK/.test(t) || !/VERIFY OK/.test(t) || !/--frozen/.test(t)) add("E_BUILD", "build.txt lacks a frozen BUILD OK and VERIFY OK");
      note = `sha256=${e.sha256}`;
      break;
    }
    case "patch": {
      const e = j("patch.json"); if (!e) break;
      const pj = readJson(PATCHES).patches;
      const rec = existsSync(o.hashRecord || HASH_RECORD) ? readText(o.hashRecord || HASH_RECORD).split(/\s+/)[0] : "";
      const b = existsSync(path.join(dir, "build.json")) ? JSON.parse(readText(path.join(dir, "build.json"))) : {};
      if (e.patches_sha256 !== sha256File(PATCHES)) add("E_PATCH", "patched with another patches.json than the committed one");
      if ((e.ops || []).length !== pj.length) add("E_PATCH", `${(e.ops || []).length} ops for ${pj.length} patches`);
      if (e.patched_sha256 !== rec) add("E_PATCH", "the recorded hash is not the patched file's");
      if (e.built_sha256 !== b.sha256) add("E_PATCH", "patched another build than build.json's");
      const infos = existsSync(path.join(dir, "patched-infos.txt")) ? readText(path.join(dir, "patched-infos.txt")).replace(/\r\n/g, "\n") : "";
      for (const p of pj.filter((x) => x.op !== "strip" && x.op !== "height")) if (!new RegExp(`\\b${p.op.toUpperCase()} ${p.target}\\b`).test(infos)) add("E_PATCH", `patched-infos.txt shows no ${p.op.toUpperCase()} ${p.target}`);
      // the speaker NPCs (bor b17): their own voice type and sex, no Traits from the crowd template, height 1
      for (const p of pj.filter((x) => x.op === "height")) {
        const m = new RegExp(`^NPC_ ${p.npc} VTCK (\\S+) FEMALE (\\d) TEMPLATE_FLAGS \\S+ TRAITS (\\S+) HEIGHT (\\S+) (\\S+)$`, "m").exec(infos);
        if (!m) { add("E_PATCH", `patched-infos.txt shows no NPC_ ${p.npc} line`); continue; }
        if (m[1] !== p.voice) add("E_PATCH", `${p.npc}: VTCK ${m[1]}, its voice type is ${p.voice}`);
        if (m[2] !== (p.female ? "1" : "0")) add("E_PATCH", `${p.npc}: Female flag ${m[2]}, the voice is ${p.female ? "F" : "M"}`);
        if (m[3] !== "0") add("E_PATCH", `${p.npc}: takes Traits from its template (the CK and the game then use the template's voice type, b17)`);
        if (+m[4] !== p.value || +m[5] !== p.value) add("E_PATCH", `${p.npc}: height ${m[4]}-${m[5]}, want ${p.value}`);
      }
      note = `ops=${(e.ops || []).length} sha256=${e.patched_sha256}`;
      break;
    }
    case "compile": {
      const e = j("compile.json"); if (!e) break;
      if (e.exit !== 0 || !/^[0-9a-f]{64}$/.test(e.pex || "")) add("E_COMPILE", `exit ${e.exit}, pex ${e.pex}`);
      if (e.release_flag !== false) add("E_COMPILE", "compiled with -release");
      // .psc is CRLF in a Windows checkout and LF in the cloud (.gitattributes): accept the committed text in either form
      const psc = readFileSync(PSC, "latin1").replace(/\r\n/g, "\n");
      const forms = [psc, psc.replace(/\n/g, "\r\n")].map((t) => sha256(Buffer.from(t, "latin1")));
      if (!forms.includes(e.psc_sha256)) add("E_COMPILE", "compiled another harness source than the committed one");
      note = `pex=${e.pex}`;
      break;
    }
    case "deploy": {
      const pack = o.pack || "loose";
      const e = j(`deploy-${pack}.json`); if (!e) break;
      const rec = existsSync(o.hashRecord || HASH_RECORD) ? readText(o.hashRecord || HASH_RECORD).split(/\s+/)[0] : "";
      if (e.plugin_sha256 !== rec) add("E_DEPLOY", "the deployed plugin is not the recorded patched build");
      const files = Object.keys(e.files || {});
      for (const f of files) if (/^sound\//i.test(f) && !f.startsWith(`Sound/Voice/${PLUGIN}/`)) add("E_PATH", `${f} is outside our own voice folder (FH-8)`);
      if (e.wav_files !== 0) add("E_DEPLOY", `${e.wav_files} .wav files in the mod`);
      const stem = PLUGIN.slice(0, -4);
      if (pack === "loose") {
        for (const r of FILES) if (!e.files?.[voicePath(r.voice_type, r.wem_file, ".wem")]) add("E_DEPLOY", `loose ${r.wem_file}.wem missing`);
      } else {
        if (e.loose_voice_files !== 0) add("E_DEPLOY", `${e.loose_voice_files} loose voice files in a packed deploy`);
        const want = pack === "main" ? [`${stem} - Main.ba2`] : [`${stem} - Main.ba2`, `${stem} - Voices_en.ba2`];
        for (const w of want) if (!e.files?.[w]) add("E_DEPLOY", `${w} missing`);
        const rb = (e.archive2 || []).filter((l) => /^# read back:/.test(l));
        if (rb.length !== want.length) add("E_DEPLOY", `${rb.length} Archive2 read-backs for ${want.length} archives`);
        if (pack === "voices") {
          const vi = (e.archive2 || []).findIndex((l) => /Voices_en\.ba2/.test(l) && /-compression=None/.test(l));
          if (vi < 0 || !/packed=0\b/.test(e.archive2[vi + 1] || "")) add("E_DEPLOY", "Voices_en was not written with compression None (read-back packed=0)");
        } else if (!(e.archive2 || []).some((l) => /-compression=Default/.test(l))) add("E_DEPLOY", "Main was not written with default compression");
      }
      note = `pack=${pack} files=${files.length} loose_voice=${e.loose_voice_files}`;
      break;
    }
    case "session": {
      const tag = o.tag; const e = j(`session-${tag}/meta.json`); if (!e) break;
      const exp = expectedLines();
      const want = [];
      if (e.mode % 2 === 1) want.push(...exp.L.map((x) => ["L", x]));
      if (Math.floor(e.mode / 2) % 2 === 1) want.push(...exp.R.map((x) => ["R", x]));
      if (Math.floor(e.mode / 4) % 2 === 1) for (const x of exp.S) for (let k = 0; k < exp.sHows; k++) want.push(["S", x]);
      const ul = userLog(dir, tag, e.recording?.started_local);
      if (!ul.path) { add("E_SESSION", ul.why); break; }
      const lp = ul.path;
      const log = readText(lp);
      const sm = /SKTR\|P023\|START mode=(-?\d+)/.exec(log);
      if (!sm) add("E_SESSION", "no START line");
      else if (+sm[1] !== e.mode) add("E_SESSION", `the harness ran mode ${sm[1]}, the session asked for mode ${e.mode} (b16: the bat's 'set' never arrived)`);
      if (e.plugin_mode && e.plugin_mode.restored !== true) add("E_SESSION", "the plugin was not restored to the deployed build after the session");
      if (e.plugin_mode && e.plugin_mode.session_value !== e.mode) add("E_SESSION", `the plugin's mode global was ${e.plugin_mode.session_value}, not ${e.mode}`);
      if (!/SKTR\|P023\|ambience\|/.test(log)) add("E_SESSION", "no 'ambience' line: the harness did not leave its ambience window before the first line");
      if (!/SKTR\|P023\|ready\|p3d=TRUE/i.test(log)) add("E_SESSION", "the player's 3D never loaded (no ready p3d=TRUE)");
      const done = /SKTR\|DONE\|P023\|lines=(\d+)/.exec(log);
      if (!done) add("E_SESSION", "no DONE line (the session did not finish)");
      const lines = [...log.matchAll(/SKTR\|P023\|line\|sec=(\w) key=(\S+) v=(\S+) .*?how=(\w+)/g)].map((m) => ({ sec: m[1], key: m[2], v: lc(m[3]), how: m[4] }));
      for (const l of lines) if (l.how === "missing") add("E_SESSION", `${l.sec} ${l.key} ${l.v}: speaker or topic missing`);
      const count = (sec, x) => lines.filter((l) => l.sec === sec && l.key === x.key && l.v === lc(x.v)).length;
      const seen = new Map();
      for (const [sec, x] of want) {
        const id = `${sec} ${x.key} ${x.v}`;
        seen.set(id, (seen.get(id) || 0) + 1);
      }
      for (const [id, n] of seen) { const [sec, key, v] = id.split(" "); const got = count(sec, { key, v }); if (got < n) add("E_SESSION", `${id}: logged ${got} of ${n}`); }
      const said = (log.match(/SKTR\|P023\|said\|/g) || []).length;
      if (said < want.length) add("E_SESSION", `${said} 'said' lines for ${want.length} lines`);
      if (!e.recording?.sha256) add("E_SESSION", `no loopback recording (${e.recording?.error})`);
      note = `tag=${tag} mode=${e.mode} log=${path.basename(lp)} lines=${lines.length} want=${want.length} shots=${(e.shots || []).filter((x) => x.exit === 0).length}/${(e.shots || []).length}${e.shots_status && e.shots_status !== "on" ? " (" + e.shots_status + ")" : ""}`;
      break;
    }
    case "measure":
    case "heard": {
      const tag = o.tag; const e = j(`measure-${tag}.json`); if (!e) break;
      if (e.ambience_above_floor !== true) add("E_MEASURE", `ambience ${e.ambience?.rms_db} dBFS RMS is not above ${e.floor_rms_db}: the loopback did not hear the game, so 'not played' means nothing`);
      if (e.format !== "sktr-wp023-measure/2" || !e.detector) add("E_MEASURE", "not measured with the expected-WAV detector (format /2): b16's level-rise rule cannot hear a line over loud ambience; re-run measure");
      if (!(e.ambience_window_s >= 3)) add("E_MEASURE", `ambience window ${e.ambience_window_s} s, want at least 3 s between 'ready' and 'ambience'`);
      const thr = e.detector?.ncc_min;
      if (!(thr >= NCC_MIN_B17)) add("E_MEASURE", `detector threshold ${thr}, below the b17 retune ${NCC_MIN_B17} (b17: ambience alone scored 0.137-0.150, decoys up to 0.286): re-run measure`);
      if (!(e.null_control?.max_score < thr)) add("E_MEASURE", `null control: the ambience alone scored ${e.null_control?.max_score}, not below the threshold ${thr}`);
      if (e.null_control?.ok !== true) add("E_MEASURE", `null control failed: an expected WAV scored ${e.null_control?.max_score} on the ambience alone (ncc_min ${e.null_control?.ncc_min}): the detector cannot tell a line from the background`);
      if (/before-run/i.test(e.log || "")) add("E_MEASURE", `measured the previous session's log (${e.log})`);
      const meta = existsSync(path.join(dir, `session-${tag}`, "meta.json")) ? JSON.parse(readText(path.join(dir, `session-${tag}`, "meta.json"))) : {};
      const ul = userLog(dir, tag, meta.recording?.started_local);
      if (ul.path && e.log && path.basename(ul.path) !== e.log) add("E_MEASURE", `measured ${e.log}, this session's log is ${path.basename(ul.path)}`);
      const lp = ul.path;
      const logged = lp ? (readText(lp).match(/SKTR\|P023\|line\|/g) || []).length : -1;
      if ((e.lines || []).length !== logged) add("E_MEASURE", `${(e.lines || []).length} lines measured, ${logged} logged`);
      if (step === "heard") {
        // reference variants in section L (the WHOLE line by reference) are G-26b findings, not splice quality:
        // they are reported by the answers step, and the line's byte copy (section R) stands in for G-26a
        const L = (e.lines || []).filter((l) => l.sec === "L" && !/^ref-/.test(lc(l.v)));
        const exp = expectedLines().L.filter((x) => !/^ref-/.test(x.v));
        if (L.length !== exp.length) add("E_HEARD", `${L.length} G-26a lines measured, the harness has ${exp.length}`);
        for (const l of L) if (!l.played) add("E_HEARD", `${l.key} ${l.v} did not play (score ${l.score}, best decoy ${l.decoy_max}, rise ${l.rise_db} dB)`);
        note = `tag=${tag} played=${L.filter((l) => l.played).length}/${L.length}`;
      } else note = `tag=${tag} ambience=${e.ambience?.rms_db} null_max=${e.null_control?.max_score} lines=${(e.lines || []).length} played=${(e.lines || []).filter((l) => l.played).length}`;
      break;
    }
    case "answers": {
      const tag = o.tag; const e = j(`measure-${tag}.json`); if (!e) break;
      if (e.ambience_above_floor !== true) add("E_MEASURE", "the ambience positive control failed: no answer can be read");
      const ls = e.lines || [];
      const exp = expectedLines();
      const rows = [];
      for (const x of [...exp.L.filter((y) => /^ref-/.test(y.v)), ...exp.R]) {
        const m = ls.filter((l) => l.key === x.key && lc(l.v) === lc(x.v) && l.sec !== "S");
        if (!m.length) add("E_ANSWERS", `${x.key} ${x.v} not measured`);
        else rows.push(`${x.key} ${x.v}: ${m[0].played ? "PLAYED" : "silent"}`);
      }
      const ctl = ls.find((l) => /^ctl-/.test(lc(l.v)));
      if (ctl && ctl.played) add("E_ANSWERS", `the no-file control ${ctl.key} ${ctl.v} played: the engine found audio we did not stage (a vanilla-path fallback, contradicting FH-8a): every 'played' reference result is in doubt`);
      for (const x of exp.S) {
        const m = ls.filter((l) => l.sec === "S" && l.key === x.key && lc(l.v) === lc(x.v));
        if (m.length < exp.sHows) add("E_ANSWERS", `${x.key} ${x.v}: ${m.length} of ${exp.sHows} speaker-model calls measured`);
        rows.push(`G-38 ${x.key} ${x.v}: ${m.map((l) => (l.played ? "PLAYED" : "silent")).join(" ")}`);
      }
      note = rows.join("\n");
      break;
    }
    case "g26b": {
      const p = path.join(dir, "g26b-sharedinfo.txt");
      if (!existsSync(p)) { add("E_MISSING", "g26b-sharedinfo.txt is missing"); break; }
      const t = readText(p);
      if (!/^SKTR_WP023_SHAREDINFO v1/m.test(t) || !/^SKTR_WP023_SHAREDINFO_END files=2\b/m.test(t)) add("E_G26B", "header or END files=2 missing (the report is cut or a master was not loaded)");
      for (const f of ["Starfield.esm", "SFBGS003.esm"]) if (!new RegExp(`^@@FILE NAME=${f.replace(".", "\\.")} INFOS=[1-9]`, "m").test(t)) add("E_G26B", `no @@FILE line with INFOs for ${f}`);
      const wanted = ["0024EB0F", "0028B75F", "0024F993", "FD00E2DB", "FD00E29B", "FD000E4F", "FD000E0A"];
      for (const w of wanted) if (!new RegExp(`^@@WANTED KEY=${w} FOUND=1`, "m").test(t)) add("E_G26B", `wanted INFO ${w} not dumped`);
      if (!/WEM File = /.test(t)) add("E_G26B", "no 'WEM File' leaf line: the element paths did not resolve");
      const files = [...t.matchAll(/^@@FILE NAME=(\S+) INFOS=(\d+) DNAM=(\d+) DNAM_NORESP=(\d+) DNAM_WITHRESP=(\d+) TROI=(\d+)/gm)].map((m) => `${m[1]}: infos=${m[2]} dnam=${m[3]} (no responses ${m[4]}) troi=${m[6]}`);
      note = files.join("; ");
      break;
    }
    default:
      add("E_USAGE", `unknown step ${step}`);
  }
  return { P, note };
}

// ---------------------------------------------------------------- self-test
const NOLIP_VT = /npcfinevitable/; // as found on bor 2026-12-17: Inevitable's sources have no vanilla lip (comms lines)
function writeJ(dir, name, obj) { const p = path.join(dir, name); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(obj, null, 1)); }
function goodEvidence(dir) {
  const H = "a".repeat(64), H2 = "b".repeat(64);
  const entries = {};
  const noLip = SOURCES.filter((f) => NOLIP_VT.test(f.voice_type)).map((f) => f.path);
  for (const f of SOURCES) {
    entries[norm(f.path)] = { archive: f.archive, size: 100, packed: true };
    if (!noLip.includes(f.path)) entries[norm(f.path).replace(/\.wem$/, ".ffxanim")] = { archive: f.plugin === "SFBGS003.esm" ? "SFBGS003 - Main.ba2" : "Starfield - FaceAnimation01.ba2", size: 10, packed: true };
  }
  const archives = Object.fromEntries([...new Set([...SOURCES.map((f) => f.archive), "SFBGS003 - Main.ba2", "Starfield - FaceAnimation01.ba2"])].map((a) => [a, { version: 2 }]));
  writeJ(dir, "index.json", { format: "sktr-wp023-index/2", archives, entries, sources: SOURCES.length, lips_found: SOURCES.length - noLip.length, problems: [],
    lip_archives: { "starfield.esm": ["Starfield - FaceAnimation01.ba2"], "sfbgs003.esm": ["SFBGS003 - Main.ba2"] }, no_vanilla_lip: noLip });
  writeJ(dir, "extract.json", { work: "E:\\SFVoiceWork\\WP023", files: Object.fromEntries(Object.keys(entries).map((k) => [k, { riff: k.endsWith(".wem") ? "RIFF" : "FFXA" }])), problems: [] });
  writeJ(dir, "decode.json", { files: Object.fromEntries(SOURCES.map((f) => [f.path, { seconds: f.duration_s || 3 }])), problems: [] });
  writeJ(dir, "player-precheck.json", { files: { playervoicefemale01: {}, playervoicemale01: {} }, verdict: "AUDIBLE" });
  writeJ(dir, "cut.json", { lines: Object.fromEntries(MASTERS.map((k) => { const ln = SPEC.lines.find((l) => l.line_key === k); return [k, { joins_s: Array(Math.max(0, (ln.cuts || 1) - 1)).fill(1), fragments: [{ moved_ms: [3, -4] }], peak_db: -1 }]; })), problems: [] });
  writeJ(dir, "filter.json", { chains: { comms: "SkTr-Comms-v1", PA: "SkTr-PA-v1", helmet: "SkTr-Helmet-v1" }, files: Object.fromEntries(FILTERED.map((k) => [k, { outside_band_share: 0.01, outside_band_share_raw: 0.2 }])), problems: [] });
  writeJ(dir, "abclip.json", { line: "Harrow_p2", correlation: 0.97, listen: "E:\\SFVoiceWork\\WP023\\abclip\\A-then-B.wav", a_sha256: H, b_sha256: H2, problems: [] });
  writeJ(dir, "convert.json", { files: ENCODED.length, seconds: 3, seconds_per_file: 0.2, unattended: true, wem: Object.fromEntries(ENCODED.map((r) => [r.wem_file, { sha256: H }])), problems: [] });
  // lips as the b16 fix expects them: the generic fallback route by sex, the control compiled but flat
  const lipFiles = Object.fromEntries(CK_LIPS.map((r, k) => [r.wem_file, { sha256: H, voice_type: r.voice_type, route: "generic", from_folder: GENERIC[SEX[r.voice_type]], bytes: 9000 + k }]));
  lipFiles[LIPFAIL] = { sha256: H, voice_type: "crimsonfleetmale01", route: "generic", from_folder: "GenericMaleEvenToned", bytes: 2220 };
  for (const f of Object.values(lipFiles)) f.mtime = 1797548000.5;
  writeJ(dir, "lips.json", { format: "sktr-wp023-lips/3", run_start_epoch: 1797547283.1, facefx_log: { found: true, fresh: true, copied: 26, skipped: 22, done: true }, stale: {}, files: lipFiles, routes: { generic: Object.keys(lipFiles) }, control_failed_in_log: false, control_has_lip: true,
    flat_lip_rule: { control_bytes: 2220, min_real_bytes: 9000, ratio: 2, flat: [], control_flat: true }, seconds_per_file_from_mtimes: 0, ffxc: { animations: 26, seconds: 10.5, seconds_per_file: 0.404 }, failed_from_log: [], problems: [] });
  const staged = {}, lipless = [];
  for (const r of FILES) {
    staged[voicePath(r.voice_type, r.wem_file, ".wem")] = {};
    if (r.lip === "vanilla-renamed" && NOLIP_VT.test(r.voice_type)) lipless.push({ line_key: r.line_key, variant: r.variant, voice_type: r.voice_type, wem_file: r.wem_file, staging: lineOf(r.line_key).staging });
    else staged[voicePath(r.voice_type, r.wem_file, ".ffxanim")] = {};
  }
  writeJ(dir, "stage.json", { format: "sktr-wp023-stage/2", files: staged, problems: [], ck_lips_missing: [], lipless_vanilla: lipless });
  writeJ(dir, "build.json", { exit: 0, sha256: H });
  writeFileSync(path.join(dir, "build.txt"), "COMMAND=python sktr_records.py build --frozen\nEXIT=0\nBUILD OK x\nVERIFY OK\n");
  const pj = readJson(PATCHES).patches;
  writeJ(dir, "patch.json", { built_sha256: H, patched_sha256: H2, ops: pj.map((p) => p.op), patches_sha256: sha256File(PATCHES) });
  writeFileSync(path.join(dir, "patched-infos.txt"), [...pj.filter((p) => p.op !== "strip" && p.op !== "height").map((p) => `  ${p.op.toUpperCase()} ${p.target}`),
    ...pj.filter((p) => p.op === "height").map((p) => `NPC_ ${p.npc} VTCK ${p.voice} FEMALE ${p.female ? 1 : 0} TEMPLATE_FLAGS 0D72 TRAITS 0 HEIGHT 1.0 1.0`)].join("\n") + "\n");
  writeFileSync(path.join(dir, "hash.sha256"), `${H2}  ${PLUGIN}\n`);
  writeJ(dir, "compile.json", { exit: 0, release_flag: false, psc_sha256: sha256(Buffer.from(readFileSync(PSC, "latin1").replace(/\r?\n/g, "\r\n"), "latin1")), pex: H });
  const loose = { [PLUGIN]: H2, "Scripts/SkTr_Proto023_Harness.pex": H };
  for (const k of Object.keys(staged)) loose[k] = H;
  writeJ(dir, "deploy-loose.json", { pack: "loose", files: loose, loose_voice_files: Object.keys(staged).length, wav_files: 0, archive2: [], plugin_sha256: H2 });
  const stem = PLUGIN.slice(0, -4);
  writeJ(dir, "deploy-main.json", { pack: "main", files: { [PLUGIN]: H2, [`${stem} - Main.ba2`]: H }, loose_voice_files: 0, wav_files: 0, plugin_sha256: H2,
    archive2: [`Archive2.exe pack -create=${stem} - Main.ba2 -format=General -compression=Default`, "# read back: version=2 method=0 files=40 packed=40"] });
  writeJ(dir, "deploy-voices.json", { pack: "voices", files: { [PLUGIN]: H2, [`${stem} - Main.ba2`]: H, [`${stem} - Voices_en.ba2`]: H }, loose_voice_files: 0, wav_files: 0, plugin_sha256: H2,
    archive2: [`Archive2.exe s -create=${stem} - Main.ba2 -compression=Default`, "# read back: version=2 method=0 files=1 packed=1", `Archive2.exe v -create=${stem} - Voices_en.ba2 -compression=None`, "# read back: version=2 method=0 files=40 packed=0"] });
  // session: mode 7, every expected line logged and said, measured and played
  const exp = expectedLines();
  const log = ["[10:00:00] SKTR|P023|START mode=7", "[10:00:20] SKTR|P023|ready|p3d=TRUE waited=3.0 mode=7", "[10:00:28] SKTR|P023|ambience|secs=8.000000"];
  const ml = [];
  let t = 36000 + 30;
  const stamp = (s) => `[${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}]`;
  const emit = (sec, x, how) => { log.push(`${stamp(t)} SKTR|P023|line|sec=${sec} key=${x.key} v=${x.v} wem=0 stage=${x.stage} speaker=[Actor <x>] vt=[VoiceType <y>] how=${how}`); log.push(`${stamp(t + 5)} SKTR|P023|said|sec=${sec} key=${x.key} v=${x.v} talked=TRUE secs=4.0 said=TRUE ended=TRUE`); ml.push({ sec, key: x.key, v: x.v, played: !/^ctl-/.test(x.v), peak_db: -12, rise_db: 2, score: /^ctl-/.test(x.v) ? 0.04 : 0.4, decoy_max: 0.05 }); t += 8; };
  for (const x of exp.L) emit("L", x, "say");
  for (const x of exp.R) emit("R", x, x.call === "PlayerLine" ? "playersay" : "say");
  for (const x of exp.S) for (let k = 0; k < exp.sHows; k++) emit("S", x, ["near", "inhead", "disabled", "pa", "selfdisabled"][k] || "near");
  log.push(`${stamp(t)} SKTR|DONE|P023|lines=${ml.length}`);
  mkdirSync(path.join(dir, "session-all", "Logs"), { recursive: true });
  writeFileSync(path.join(dir, "session-all", "Logs", "SkTr_Harness023.0.log"), log.join("\n") + "\n");
  // the previous session's log, as sktr_game.py keeps it (b16 measured this one): complete, but an hour older
  writeFileSync(path.join(dir, "session-all", "SkTr_Harness023.before-run.log"), log.map((l) => l.replace(/^\[10:/, "[09:")).join("\n") + "\n");
  writeJ(dir, "session-all/meta.json", { format: "sktr-wp023-session/2", tag: "all", mode: 7, exit: 0, recording: { sha256: H, error: null, started_local: "2026-12-17 09:59:50.000000" },
    plugin_mode: { global: "SkTr_P023_G_Mode", built_value: 7, session_value: 7, restored: true }, shots: [], shots_status: "on" });
  writeJ(dir, "measure-all.json", { format: "sktr-wp023-measure/2", tag: "all", log: "SkTr_Harness023.0.log", ambience: { rms_db: -27 }, ambience_window_s: 7, ambience_above_floor: true, floor_rms_db: -70,
    null_control: { max_score: 0.15, ncc_min: NCC_MIN_B17, ok: true }, detector: { name: "ncc", ncc_min: NCC_MIN_B17, ratio: 2 }, lines: ml });
  const g = ["SKTR_WP023_SHAREDINFO v1", "@@FILE NAME=Starfield.esm INFOS=100 DNAM=3 DNAM_NORESP=2 DNAM_WITHRESP=1 TROI=4 TROI_SAMEWEM=4 TROI_OTHERWEM=0",
    "@@FILE NAME=SFBGS003.esm INFOS=10 DNAM=0 DNAM_NORESP=0 DNAM_WITHRESP=0 TROI=0 TROI_SAMEWEM=0 TROI_OTHERWEM=0"];
  for (const w of ["0024EB0F", "0028B75F", "0024F993", "FD00E2DB", "FD00E29B", "FD000E4F", "FD000E0A"]) g.push(`@@WANTED KEY=${w} FOUND=1 FILE=x EDID=y`, "Responses\\Response\\TRDA\\WEM File = 0017F885");
  g.push("SKTR_WP023_SHAREDINFO_END files=2");
  writeFileSync(path.join(dir, "g26b-sharedinfo.txt"), g.join("\n") + "\n");
}

const ALL = [["index"], ["extract"], ["decode"], ["player"], ["cut"], ["filter"], ["abclip"], ["convert"], ["lips"], ["stage"], ["stage", { beforeLips: true }], ["build"], ["patch"], ["compile"],
  ["deploy", { pack: "loose" }], ["deploy", { pack: "main" }], ["deploy", { pack: "voices" }], ["session", { tag: "all" }], ["measure", { tag: "all" }], ["heard", { tag: "all" }], ["answers", { tag: "all" }], ["g26b"]];
const edit = (dir, name, fn) => { const p = path.join(dir, name); const o = JSON.parse(readText(p)); fn(o); writeFileSync(p, JSON.stringify(o)); };
// the A6 state before the CK lip run: every CK row's lip missing (and not staged)
const beforeLips = (o) => { o.ck_lips_missing = CK_LIPS.map((r) => `${r.line_key} ${r.variant}`); for (const r of CK_LIPS) delete o.files[voicePath(r.voice_type, r.wem_file, ".ffxanim")]; };
// evidence states that must pass (beyond the plain good evidence)
const LOG = (d) => path.join(d, "session-all", "Logs", "SkTr_Harness023.0.log");
const editLog = (d, fn) => writeFileSync(LOG(d), fn(readText(LOG(d))));
const PASSES = [["stage", { beforeLips: true }, (d) => edit(d, "stage.json", beforeLips)],
  // b16 finding 7: Papyrus interns strings without case and logged the variant 'trim' as 'Trim': still the trim line
  ["session", { tag: "all" }, (d) => editLog(d, (t) => t.replace(/ v=trim /g, " v=Trim "))],
  ["heard", { tag: "all" }, (d) => edit(d, "measure-all.json", (o) => { for (const l of o.lines) if (l.v === "trim") l.v = "Trim"; })],
  // the compiler rejecting the control (no lip, failed in the log) is still a found failed file
  ["lips", {}, (d) => edit(d, "lips.json", (o) => { delete o.files[LIPFAIL]; o.control_has_lip = false; o.control_failed_in_log = true; o.flat_lip_rule = null; })]];
const B17 = path.join(WP_DIR, "fixtures", "b17"); // copies of the b17 evidence (re-run 2)
const CONTROLS = [
  ["index", {}, "E_INDEX", (d) => edit(d, "index.json", (o) => { const k = Object.keys(o.entries)[0]; o.entries[k].archive = "SFTA01 - Voices.ba2"; })],
  ["index", {}, "E_INDEX", (d) => edit(d, "index.json", (o) => { delete o.entries[Object.keys(o.entries)[0]]; })],
  ["extract", {}, "E_EXTRACT", (d) => edit(d, "extract.json", (o) => { o.work = "E:\\Wabbajack\\Starfield\\work"; })],
  ["decode", {}, "E_DECODE", (d) => edit(d, "decode.json", (o) => { const k = SOURCES.find((f) => f.duration_s).path; o.files[k].seconds += 0.3; })],
  ["player", {}, "E_PLAYER", (d) => edit(d, "player-precheck.json", (o) => { delete o.files.playervoicemale01; })],
  ["cut", {}, "E_CUT", (d) => edit(d, "cut.json", (o) => { o.lines.Mags_a1.peak_db = 0; })],
  ["cut", {}, "E_CUT", (d) => edit(d, "cut.json", (o) => { o.lines.Mags_h1.joins_s = [1]; })],
  ["filter", {}, "E_FILTER", (d) => edit(d, "filter.json", (o) => { delete o.chains.helmet; })],
  ["filter", {}, "E_FILTER", (d) => edit(d, "filter.json", (o) => { const k = Object.keys(o.files)[0]; o.files[k].outside_band_share = 0.5; })],
  ["abclip", {}, "E_ABCLIP", (d) => edit(d, "abclip.json", (o) => { delete o.correlation; })],
  ["convert", {}, "E_CONVERT", (d) => edit(d, "convert.json", (o) => { o.unattended = false; })],
  ["convert", {}, "E_CONVERT", (d) => edit(d, "convert.json", (o) => { delete o.wem[ENCODED[0].wem_file]; })],
  ["lips", {}, "E_LIPS", (d) => edit(d, "lips.json", (o) => { o.control_failed_in_log = false; o.flat_lip_rule = null; })],
  // b16 finding 2 exactly: the old format, the control compiled to a lip and nothing failed in the log
  ["lips", {}, "E_LIPS", (d) => edit(d, "lips.json", (o) => { o.format = "sktr-wp023-lips/1"; delete o.flat_lip_rule; o.control_has_lip = true; o.control_failed_in_log = false; })],
  ["lips", {}, "E_LIPS", (d) => edit(d, "lips.json", (o) => { o.flat_lip_rule.flat = [CK_LIPS[0].wem_file]; })],
  ["lips", {}, "E_LIPS", (d) => edit(d, "lips.json", (o) => { o.flat_lip_rule.control_flat = false; o.flat_lip_rule.min_real_bytes = 3000; })],
  // b16 finding 1: a fallback lip from the other sex's generic folder
  ["lips", {}, "E_LIPS", (d) => edit(d, "lips.json", (o) => { const k = CK_LIPS.find((r) => SEX[r.voice_type] === "F").wem_file; o.files[k].from_folder = "GenericMaleEvenToned"; })],
  ["lips", {}, "E_LIPS", (d) => edit(d, "lips.json", (o) => { for (const k of Object.keys(o.files).slice(0, 3)) delete o.files[k]; })],
  ["stage", {}, "E_PATH", (d) => edit(d, "stage.json", (o) => { o.files["Sound/Voice/Starfield.esm/npcmdelgado/0017f885.wem"] = {}; })],
  ["stage", {}, "E_STAGE", (d) => edit(d, "stage.json", (o) => { o.ck_lips_missing = ["Mags_a1 splice"]; })],
  ["stage", {}, "E_STAGE", (d) => edit(d, "stage.json", beforeLips)],
  ["stage", { beforeLips: true }, "E_STAGE", (d) => edit(d, "stage.json", (o) => { beforeLips(o); o.ck_lips_missing.push("Delgado_d10 bytecopy"); })],
  ["stage", { beforeLips: true }, "E_STAGE", (d) => edit(d, "stage.json", (o) => { beforeLips(o); delete o.files[voicePath("npcmdelgado", "00230d01", ".ffxanim")]; })],
  ["stage", {}, "E_LIPLESS", (d) => edit(d, "stage.json", (o) => { o.lipless_vanilla.push({ line_key: "Delgado_d10", variant: "bytecopy", voice_type: "npcmdelgado", wem_file: "00230d01" }); delete o.files[voicePath("npcmdelgado", "00230d01", ".ffxanim")]; })],
  ["stage", {}, "E_LIPLESS", (d) => { edit(d, "index.json", (o) => { o.no_vanilla_lip.push("sound\\voice\\starfield.esm\\eclipticfemale01\\00d52d27.wem"); });
    edit(d, "stage.json", (o) => { o.lipless_vanilla.push({ line_key: "Harrow_p2", variant: "bytecopy", voice_type: "eclipticfemale01", wem_file: "00230e04" }); delete o.files[voicePath("eclipticfemale01", "00230e04", ".ffxanim")]; }); }],
  ["stage", {}, "E_LIPLESS", (d) => edit(d, "index.json", (o) => { o.no_vanilla_lip = []; })],
  ["stage", {}, "E_LIPLESS", (d) => edit(d, "index.json", (o) => { o.lip_archives["sfbgs003.esm"] = []; })],
  ["index", {}, "E_INDEX", (d) => edit(d, "index.json", (o) => { o.lip_archives["sfbgs003.esm"] = []; })],
  ["index", {}, "E_INDEX", (d) => edit(d, "index.json", (o) => { o.format = "sktr-wp023-index/1"; delete o.lip_archives; delete o.no_vanilla_lip; })],
  ["build", {}, "E_BUILD", (d) => writeFileSync(path.join(d, "build.txt"), "EXIT=1\n")],
  ["patch", {}, "E_PATCH", (d) => edit(d, "patch.json", (o) => { o.patches_sha256 = "0".repeat(64); })],
  ["patch", {}, "E_PATCH", (d) => writeFileSync(path.join(d, "patched-infos.txt"), "nothing\n")],
  ["compile", {}, "E_COMPILE", (d) => edit(d, "compile.json", (o) => { o.release_flag = true; })],
  ["deploy", { pack: "main" }, "E_DEPLOY", (d) => edit(d, "deploy-main.json", (o) => { o.loose_voice_files = 3; })],
  ["deploy", { pack: "voices" }, "E_DEPLOY", (d) => edit(d, "deploy-voices.json", (o) => { o.archive2[3] = "# read back: version=2 method=0 files=40 packed=40"; })],
  ["deploy", { pack: "loose" }, "E_PATH", (d) => edit(d, "deploy-loose.json", (o) => { o.files["Sound/Voice/Starfield.esm/x/00000001.wem"] = "h"; })],
  ["session", { tag: "all" }, "E_SESSION", (d) => { const p = path.join(d, "session-all", "Logs", "SkTr_Harness023.0.log"); writeFileSync(p, readText(p).replace(/^.*SKTR\|DONE.*$/m, "")); }],
  ["session", { tag: "all" }, "E_SESSION", (d) => { const p = path.join(d, "session-all", "Logs", "SkTr_Harness023.0.log"); writeFileSync(p, readText(p).replace(/^.*\|line\|sec=R key=Harrow_p2 v=bytecopy.*$/m, "")); }],
  ["measure", { tag: "all" }, "E_MEASURE", (d) => edit(d, "measure-all.json", (o) => { o.ambience_above_floor = false; o.ambience.rms_db = -95; })],
  // b16 finding 3: only the previous session's log left (sorted first and measured on bor)
  ["session", { tag: "all" }, "E_SESSION", (d) => rmTree(path.join(d, "session-all", "Logs"))],
  ["measure", { tag: "all" }, "E_MEASURE", (d) => edit(d, "measure-all.json", (o) => { o.log = "SkTr_Harness023.before-run.log"; })],
  ["session", { tag: "all" }, "E_SESSION", (d) => edit(d, "session-all/meta.json", (o) => { o.recording.started_local = "2026-12-17 10:00:30.000000"; })],
  // b16 finding 6: asked for mode 1, the harness ran mode 7
  ["session", { tag: "all" }, "E_SESSION", (d) => edit(d, "session-all/meta.json", (o) => { o.mode = 1; o.plugin_mode.session_value = 1; })],
  ["session", { tag: "all" }, "E_SESSION", (d) => edit(d, "session-all/meta.json", (o) => { o.plugin_mode.restored = false; })],
  // b16 finding 4: no ambience window before the first line
  ["session", { tag: "all" }, "E_SESSION", (d) => editLog(d, (t) => t.replace(/^.*\|ambience\|.*$/m, ""))],
  ["measure", { tag: "all" }, "E_MEASURE", (d) => edit(d, "measure-all.json", (o) => { o.ambience_window_s = 1; })],
  // b16 finding 5: the level-rise rule (format /1, no detector), and a detector that matches the ambience alone
  ["measure", { tag: "all" }, "E_MEASURE", (d) => edit(d, "measure-all.json", (o) => { delete o.format; delete o.detector; delete o.null_control; })],
  ["measure", { tag: "all" }, "E_MEASURE", (d) => edit(d, "measure-all.json", (o) => { o.null_control = { max_score: 0.3, ncc_min: 0.1, ok: false }; })],
  ["heard", { tag: "all" }, "E_HEARD", (d) => edit(d, "measure-all.json", (o) => { o.lines[0].played = false; })],
  // b17 finding 2 exactly: b17's own lips.json (b16's lips taken from the speaker folders while the CK made 0)
  ["lips", {}, "E_LIPS", (d) => writeFileSync(path.join(d, "lips.json"), readText(path.join(B17, "lips.json")))],
  ["lips", {}, "E_LIPS", (d) => edit(d, "lips.json", (o) => { o.facefx_log.copied = 0; })],
  ["lips", {}, "E_LIPS", (d) => edit(d, "lips.json", (o) => { o.facefx_log.fresh = false; })],
  ["lips", {}, "E_LIPS", (d) => edit(d, "lips.json", (o) => { o.files[CK_LIPS[0].wem_file].mtime = o.run_start_epoch - 3060; })],
  // b17 finding 1: a speaker NPC still taking Traits (the template's voice type) from its crowd template
  ["patch", {}, "E_PATCH", (d) => { const p = path.join(d, "patched-infos.txt"); writeFileSync(p, readText(p).replace(/TRAITS 0 HEIGHT 1\.0 1\.0/, "TRAITS 1 HEIGHT 0.0 0.0")); }],
  // b17 finding 3 exactly: b17's measure of the lines session (threshold 0.10, the ambience alone scored 0.147)
  ["measure", { tag: "all" }, "E_MEASURE", (d) => writeFileSync(path.join(d, "measure-all.json"), readText(path.join(B17, "measure-lines.json")))],
  ["measure", { tag: "all" }, "E_MEASURE", (d) => edit(d, "measure-all.json", (o) => { o.detector.ncc_min = 0.1; o.null_control.ncc_min = 0.1; })],
  ["measure", { tag: "all" }, "E_MEASURE", (d) => edit(d, "measure-all.json", (o) => { o.null_control.max_score = 0.36; })],
  ["answers", { tag: "all" }, "E_ANSWERS", (d) => edit(d, "measure-all.json", (o) => { o.lines = o.lines.filter((l) => !(l.sec === "S" && l.v === "bytecopy")); })],
  ["answers", { tag: "all" }, "E_ANSWERS", (d) => edit(d, "measure-all.json", (o) => { for (const l of o.lines) if (/^ctl-/.test(l.v)) l.played = true; })],
  ["g26b", {}, "E_G26B", (d) => { const p = path.join(d, "g26b-sharedinfo.txt"); writeFileSync(p, readText(p).replace(/^@@WANTED KEY=FD000E0A.*$/m, "")); }],
];

const { flags } = parseArgs(process.argv.slice(2), ["--step", "--tag", "--pack", "--dir"]);
if (flags["--self-test"]) {
  const fails = [], notes = [];
  const fresh = () => { const d = tmpDir("sktr-wp023-ev-"); goodEvidence(d); return d; };
  const d0 = fresh();
  for (const [step, o = {}] of ALL) {
    const r = checkStep(step, d0, { ...o, hashRecord: path.join(d0, "hash.sha256") });
    if (r.P.length) fails.push(`good evidence fails ${step} ${JSON.stringify(o)}: ${r.P.map((p) => p.join(" ")).slice(0, 3).join(" | ")}`);
  }
  rmTree(d0);
  for (const [step, o, mutate] of PASSES) {
    const d = fresh();
    mutate(d);
    const r = checkStep(step, d, { ...o, hashRecord: path.join(d, "hash.sha256") });
    if (r.P.length) fails.push(`state that must pass fails ${step} ${JSON.stringify(o)}: ${r.P.map((p) => p.join(" ")).slice(0, 3).join(" | ")}`);
    else notes.push(`must-pass ${step} ${JSON.stringify(o)}: ${r.note}`);
    rmTree(d);
  }
  for (const [step, o, code, mutate] of CONTROLS) {
    const d = fresh();
    mutate(d);
    const r = checkStep(step, d, { ...o, hashRecord: path.join(d, "hash.sha256") });
    const hit = r.P.find(([c]) => c === code);
    if (hit) notes.push(`control ${step}: flagged ${hit.join(" ")}`); else fails.push(`control ${step} ${code} not flagged (got ${JSON.stringify(r.P)})`);
    rmTree(d);
  }
  finish(fails, `EVIDENCE SELF-TEST OK steps=${ALL.length} passes=${PASSES.length} controls=${CONTROLS.length}`, notes);
} else {
  const step = flags["--step"];
  const dir = flags["--dir"] ? path.resolve(flags["--dir"]) : EVIDENCE;
  const { P, note } = checkStep(step || "", dir, { tag: flags["--tag"], pack: flags["--pack"], beforeLips: !!flags["--before-lips"] });
  const label = (step || "").toUpperCase() + (flags["--pack"] ? " " + flags["--pack"].toUpperCase() : "");
  finish(P.map(([c, t]) => `${c} ${t}`), `${label} EVIDENCE OK`, note ? [note] : []);
}
