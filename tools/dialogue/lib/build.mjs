// Builds the dialogue index rows (docs/dialogue-index.csv) from the story files, the vanilla transcripts and
// the research cut list. Pure computation: build-index.mjs writes the files, the gates call buildIndex() to
// regenerate in memory and compare.
import path from "node:path";
import { existsSync } from "node:fs";
import { parseDialogue, parseMinors, parseBroker } from "./story.mjs";
import { findRule, minorPlacement, selectionConditions, crewSlot } from "./placement.mjs";
import { VOICED_KINDS, FILTERED_STAGINGS, REMOTE_STAGINGS, speakerSource, slug } from "./model.mjs";
import { loadVoicedByInfo } from "./transcripts.mjs";
import { normWords, parseCsv, readText, sha256 } from "./util.mjs";

export const INDEX_COLUMNS = [
  "line_key",
  "speaker",
  "voice_type",
  "tag",
  "cuts",
  "text",
  "staging",
  "speaker_source",
  "source_infos",
  "route",
  "quest",
  "stage",
  "scene",
  "record_kind",
  "topic",
  "shared_topic",
  "info_editorid",
  "info_responses",
  "conditions",
  "phase_conditions",
  "debug_say_id",
  "once_control",
  "rate_cap",
  "engine_say_once",
  "build_hash",
  "audio_key",
  "audio_master",
  "audio_files",
  "emotion",
  "emotion_source",
  "qa_status",
  "source_ref",
];

// 24-bit FNV-1a of the line key: an integer a float global holds exactly (dbg say <line ID> sets
// SkTr_G_DebugSay to it). Uniqueness is checked on every build.
export function debugSayId(key) {
  let h = 0x811c9dc5;
  for (const ch of Buffer.from(key, "utf8")) {
    h ^= ch;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h & 0xffffff) || 1;
}

function containsSeq(hay, needle) {
  if (!needle.length) return false;
  outer: for (let i = 0; i + needle.length <= hay.length; i++) {
    for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
}

function stagingParts(staging) {
  return staging ? staging.split("/") : [];
}

function mostCommon(values) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
  let best = "";
  let n = 0;
  for (const v of values) {
    const c = counts.get(v);
    if (c > n) {
      best = v;
      n = c;
    }
  }
  return best;
}

function speakerToken(row, ownerAlias) {
  const parts = stagingParts(row.staging);
  const aliases = [];
  if (parts.some((p) => p === "in-person" || p === "helmet")) aliases.push(ownerAlias);
  if (parts.some((p) => p === "hail" || p === "comms" || p === "after-escape")) aliases.push("SpeakerActor_" + ownerAlias);
  if (parts.includes("PA")) aliases.push("PA_" + ownerAlias);
  return "Speaker(" + (aliases.length ? aliases : [ownerAlias]).join("|") + ")";
}

export async function buildIndex(dirs, opts = {}) {
  const dlg = parseDialogue(dirs.dialogue);
  const minors = parseMinors(dirs.content);
  const broker = parseBroker(dirs.dialogue);
  const problems = [...dlg.problems];
  const story = [...dlg.rows, ...minors.rows];

  // ----- transcripts: every INFO any row or fragment names -----
  const infoIds = new Set();
  for (const r of story) {
    if (r.info) infoIds.add(r.info);
    if (r.sheet) for (const f of r.sheet.frags) infoIds.add(f.info);
    if (r.oneCutInfo) infoIds.add(r.oneCutInfo);
  }
  const byInfo = opts.byInfo || (await loadVoicedByInfo(dirs.transcripts, infoIds));
  const responses = (info, vt) => (byInfo.get(info) || []).filter((x) => x.VOICE_TYPE === vt).sort((a, b) => Number(a.RESPONSE_INDEX) - Number(b.RESPONSE_INDEX));

  // ----- research cut list: screening grade per cut (OK / LISTEN / ...), keyed by line key -----
  const cutGrades = new Map();
  const cutFile = path.join(dirs.voices, "07-resolved-cut-list.csv");
  if (existsSync(cutFile)) {
    for (const c of parseCsv(readText(cutFile)).rows) {
      if (!cutGrades.has(c.line_key)) cutGrades.set(c.line_key, []);
      cutGrades.get(c.line_key).push(c.check || "");
    }
  } else problems.push("research cut list missing: " + cutFile);

  // ----- writer's emotion overrides -----
  const overrides = new Map();
  const ovFile = opts.overridesFile;
  if (ovFile && existsSync(ovFile)) for (const o of parseCsv(readText(ovFile)).rows) if (o.line_key && o.emotion) overrides.set(o.line_key, o);

  const out = [];
  for (const r of [...story, ...broker]) {
    const voiced = VOICED_KINDS.has(r.kind);
    const o = {
      line_key: r.key,
      speaker: r.speaker,
      voice_type: r.voiceType,
      tag: r.kind,
      cuts: r.kind === "SPLICE" ? String(r.cuts || 1) : "",
      text: r.text,
      staging: r.staging,
      speaker_source: speakerSource(r.staging),
      source_ref: (r.file.startsWith("../") ? "story/content/" + path.basename(r.file) : "story/dialogue/" + r.file) + ":" + r.ln,
      engine_say_once: r.kind === "TEXT" ? "-" : "off",
    };

    // ----- placement -----
    let place;
    if (r.minor) place = minorPlacement(r);
    else if (r.file === "broker.md") place = { quest: "SkTr_Ledger", stage: r.section, mode: "prop", scene: "-" };
    else place = findRule(r);
    if (!place) {
      problems.push(o.source_ref + " " + r.key + ": no placement rule for section '" + r.section + "'" + (r.block ? " / '" + r.block + "'" : ""));
      place = { quest: "?", stage: "?", mode: "scene", scene: "?" };
    }
    const speakerAlias = r.minor ? "MIN" + String(r.minor.num).padStart(2, "0") : slug(voiced ? r.speaker : ownerName(r));
    const owner = r.minor ? speakerAlias : place.owner || slug(ownerName(r));
    o.quest = place.quest;
    o.stage = place.stage;
    const sceneId = place.scene === "-" ? "-" : place.scene.startsWith("SkTr_") ? place.scene : "SkTr_SCN_" + (place.owner ? "" : owner + "_") + place.scene;
    o.scene = r.kind === "TEXT" && r.file === "broker.md" ? "-" : sceneId;

    // ----- record kind, topic, INFO -----
    let recordKind;
    let topic;
    let shared = false;
    if (r.kind === "TEXT") {
      recordKind = "prop";
      topic = "-";
    } else if (r.kind === "PLAYER" || r.kind === "SILENT") {
      recordKind = "player";
      topic = "SkTr_TOP_" + r.key;
    } else if (place.mode === "combat") {
      recordKind = "bark";
      topic = "SkTr_TOP_" + owner + "_Combat";
      shared = true;
    } else if (place.mode === "crew") {
      recordKind = "crew";
      topic = "SkTr_TOP_Crew_" + crewSlot(r);
      shared = true;
    } else if (place.mode === "hello") {
      recordKind = "hello";
      topic = "SkTr_TOP_" + (place.purpose || owner + "_Hello");
      shared = true;
    } else if (place.mode === "select") {
      recordKind = "scene-select";
      topic = place.topic || "SkTr_TOP_" + owner + "_" + (place.purpose || "Select");
      shared = true;
    } else {
      recordKind = "scene";
      topic = "SkTr_TOP_" + r.key;
    }
    o.record_kind = recordKind;
    o.topic = topic;
    o.shared_topic = r.kind === "TEXT" ? "-" : shared ? "yes" : "no";
    o.info_editorid = r.kind === "TEXT" ? "-" : "SkTr_INFO_" + r.key;
    o.info_responses = r.kind === "TEXT" ? "-" : "1";
    o.debug_say_id = voiced ? String(debugSayId(r.key)) : "";

    // ----- conditions -----
    const sel = r.kind === "TEXT" ? [] : selectionConditions(r, place);
    if (r.kind === "TEXT") {
      o.conditions = "-";
      o.phase_conditions = sel.join(" ; ") || "-";
    } else if (r.kind === "PLAYER" || r.kind === "SILENT") {
      o.conditions = "-";
      o.phase_conditions = ["Phase(player choice)", ...sel].join(" ; ");
    } else {
      const conds = [speakerToken(r, speakerAlias)];
      if (shared) {
        conds.push("DebugSayOr(" + o.debug_say_id + ")");
        conds.push(...sel);
        o.phase_conditions = "-";
      } else {
        o.phase_conditions = sel.join(" ; ") || "-";
      }
      o.conditions = conds.join(" ; ");
    }

    // ----- once and rate caps (our own resettable values, never the engine's Say Once flag) -----
    o.once_control = "-";
    o.rate_cap = "-";
    if (voiced && place.purpose === "Return") {
      o.once_control = "own: SkTr_AV_ReturnSaid on the hunter (0 = unsaid; reset when the encounter ends)";
      o.rate_cap = "own: SkTr_G_CallbackReady (director clears it on play, sets it after the cooldown)";
    } else if (voiced && place.purpose === "TipOff") {
      o.once_control = "own: SkTr_G_TipOffStrike (holds the id of the last strike tipped off: one tip-off per strike)";
      o.rate_cap = "own: SkTr_G_TipOffReady (same cap as Broker hails, D61)";
    } else if (voiced && /once per encounter/i.test(r.notes || "")) {
      o.once_control = "own: SkTr_AV_LineSaid_" + r.id + " on the hunter (reset when the encounter ends)";
    } else if (voiced && recordKind === "bark") {
      o.rate_cap = "engine combat-dialogue timer (no Say Once flag)";
    }
    if (o.once_control.startsWith("own:") || o.rate_cap.startsWith("own:")) {
      const guards = [];
      if (o.once_control.startsWith("own:")) guards.push("NotSaid(" + o.once_control.replace(/^own: /, "").split(" ")[0] + ")");
      if (o.rate_cap.startsWith("own:")) guards.push("RateReady(" + o.rate_cap.replace(/^own: /, "").split(" ")[0] + ")");
      if (shared) o.conditions += " ; " + guards.join(" ; ");
      else o.phase_conditions = [o.phase_conditions === "-" ? null : o.phase_conditions, ...guards].filter(Boolean).join(" ; ");
    }

    // ----- sources, route, emotion, build hash -----
    let infos = "";
    let route = "";
    let emotions = [];
    let buildHash = "";
    const vt = r.voiceType;
    if (r.kind === "WHOLE") {
      const rs = responses(r.info, vt);
      infos = r.info;
      route = "reference (G-26b); fallback byte copy";
      emotions = rs.map((x) => x.EMOTION).filter((e) => e && e !== "-");
      buildHash = "vanilla:" + r.info;
      if (!rs.length) problems.push(r.key + ": WHOLE " + r.info + " not found for " + vt);
      else if (new Set(rs.map((x) => x.RESPONSE_INDEX)).size !== 1) problems.push(r.key + ": WHOLE " + r.info + " has more than one response");
      else if (normWords(rs[0].RESPONSE_TEXT).join(" ") !== normWords(r.text).join(" ")) problems.push(r.key + ": WHOLE text differs from " + r.info);
    } else if (r.kind === "TRIM") {
      const rs = responses(r.info, vt).filter((x) => !r.resp || x.RESPONSE_INDEX === r.resp);
      infos = r.info + "#" + (r.resp || "1");
      const whole = rs.length === 1 && normWords(rs[0].RESPONSE_TEXT).join(" ") === normWords(r.text).join(" ");
      route = whole ? "whole response: reference if one response can be referenced alone (WP-023), else byte copy" : "sentence trim: cut and re-encode";
      emotions = rs.map((x) => x.EMOTION).filter((e) => e && e !== "-");
      buildHash = sha256(vt + "|" + infos + ":" + normWords(r.text).join(" ")).slice(0, 12);
      if (!rs.length) problems.push(r.key + ": TRIM " + infos + " not found for " + vt);
    } else if (r.kind === "SPLICE") {
      const frags = r.sheet ? r.sheet.frags : [];
      const resolved = [];
      for (const f of frags) {
        const fw = normWords(f.frag);
        let rs = responses(f.info, vt);
        if (f.resp) rs = rs.filter((x) => x.RESPONSE_INDEX === f.resp);
        const hit = rs.find((x) => containsSeq(normWords(x.RESPONSE_TEXT), fw));
        if (!hit) problems.push(r.key + ": fragment '" + f.frag + "' not in " + f.info + (f.resp ? "#" + f.resp : "") + " (" + vt + ")");
        resolved.push({ info: f.info, resp: hit ? hit.RESPONSE_INDEX : f.resp || "?", words: fw, emotion: hit ? hit.EMOTION : "", whole: hit ? normWords(hit.RESPONSE_TEXT).join(" ") === fw.join(" ") : false, nresp: responses(f.info, vt).length });
      }
      infos = resolved.map((x) => x.info + "#" + x.resp).join(" + ");
      const wholeResponse = resolved.length === 1 && resolved[0].whole && resolved[0].nresp > 1;
      route = wholeResponse ? "whole response: reference if one response can be referenced alone (WP-023), else byte copy" : "built by the splice builder (WP-114)";
      emotions = resolved.map((x) => x.emotion).filter((e) => e && e !== "-");
      buildHash = sha256(vt + "|" + resolved.map((x) => x.info + "#" + x.resp + ":" + x.words.join(" ")).join("|")).slice(0, 12);
    } else if (r.kind === "PLAYER") {
      infos = r.info;
      route = "reference if G-26c passes; else a text-only choice (N20 e, D223)";
    } else if (r.kind === "SILENT") route = "text-only choice";
    else if (r.kind === "TEXT") route = "prop (text)";
    o.source_infos = infos;
    o.route = route;
    o.build_hash = buildHash;

    // ----- audio key and masters: one master per distinct build, one file per (build, staging) -----
    if (voiced) {
      o.audio_key = buildHash + "@" + r.staging;
      const master = r.kind === "WHOLE" ? "vanilla:" + r.info : "M_" + vt + "_" + buildHash;
      o.audio_master = master;
      o.audio_files = stagingParts(r.staging)
        .map((p) => (FILTERED_STAGINGS.has(p) ? master + "+" + (p === "after-escape" || p === "hail" ? "comms" : p) : master))
        .filter((v, i, a) => a.indexOf(v) === i)
        .join(" ; ");
    } else {
      o.audio_key = "";
      o.audio_master = "";
      o.audio_files = "";
    }

    // ----- emotion: most common emotion of the source responses; the writer may override -----
    if (voiced) {
      const e = mostCommon(emotions);
      o.emotion = e || "Neutral";
      o.emotion_source = e ? "script: source " + (emotions.length > 1 ? "fragments" : "response") : "script: default (no emotion in the source)";
      const ov = overrides.get(r.key);
      if (ov) {
        o.emotion = ov.emotion;
        o.emotion_source = "writer" + (ov.reason ? ": " + ov.reason : "");
      }
    } else {
      o.emotion = "";
      o.emotion_source = "";
    }

    // ----- QA status (F-78): nothing is heard yet -----
    if (r.kind === "WHOLE") o.qa_status = "vanilla take; reference check pending (G-26b)";
    else if (r.kind === "TRIM" || r.kind === "SPLICE") {
      const grades = cutGrades.get(r.key) || [];
      const listen = grades.filter((g) => /LISTEN|WEAK|FAIL/.test(g)).length;
      const nodata = grades.filter((g) => /NO-DATA|NOTIMING|NO-TIMING/.test(g)).length;
      const screen = !grades.length ? "unscreened" : listen ? "screen LISTEN (" + listen + " of " + grades.length + " cuts)" : nodata ? "by ear (no word timing)" : "screen OK";
      o.qa_status = "unheard; " + screen;
    } else if (r.kind === "PLAYER") o.qa_status = "pending G-26c";
    else o.qa_status = "-";

    out.push(o);
  }

  // ----- invariants checked on every build -----
  const keys = new Map();
  for (const o of out) keys.set(o.line_key, (keys.get(o.line_key) || 0) + 1);
  for (const [k, n] of keys) if (n > 1) problems.push("duplicate line key " + k);
  const ids = new Map();
  for (const o of out) if (o.debug_say_id) {
    if (ids.has(o.debug_say_id)) problems.push("debug say id collision " + o.debug_say_id + ": " + ids.get(o.debug_say_id) + " and " + o.line_key);
    ids.set(o.debug_say_id, o.line_key);
  }
  return { rows: out, problems, parsed: { dialogue: dlg, minors, broker } };
}

function ownerName(r) {
  if (VOICED_KINDS.has(r.kind)) return r.speaker;
  const m = /^PLAYER_(\w+?)_|^TEXT_(\w+?)_/.exec(r.key);
  return m ? m[1] || m[2] : r.speaker;
}

// Totals the README states, computed from the parsed rows. Keys match parseReadme()'s fact names.
export function computeTotals(rows) {
  const story = rows.filter((o) => !o.line_key.startsWith("MIN") && !o.line_key.startsWith("TEXT_Broker_"));
  const voiced = story.filter((o) => VOICED_KINDS.has(o.tag));
  const t = new Map();
  const inc = (k, n = 1) => t.set(k, (t.get(k) || 0) + n);
  const vanilla = new Set(["agent no. 1", "delgado", "inevitable", "shinya", "sarah", "barrett", "betty", "kidnapper", "walter", "andreja", "sam", "roach"]);
  const readmeName = { juno: "juno sayle" };
  for (const o of voiced) {
    const who = o.speaker.toLowerCase();
    const label = vanilla.has(who) ? "@vanilla" : readmeName[who] || who;
    for (const scope of [label, "@all"]) {
      inc("voiced:" + scope);
      inc(o.tag + ":" + scope);
    }
    if (vanilla.has(who)) inc("voiced:" + who);
  }
  for (const k of ["WHOLE", "TRIM", "SPLICE"]) for (const scope of new Set([...t.keys()].filter((x) => x.startsWith("voiced:")).map((x) => x.slice(7)))) if (!t.has(k + ":" + scope) && !vanilla.has(scope)) t.set(k + ":" + scope, 0);
  t.set("voiced:@all-again", t.get("voiced:@all") || 0);
  const player = story.filter((o) => o.tag === "PLAYER" || o.tag === "SILENT");
  t.set("player:all", player.length);
  t.set("player:PLAYER", player.filter((o) => o.tag === "PLAYER").length);
  t.set("player:SILENT", player.filter((o) => o.tag === "SILENT").length);
  t.set("text:character-files", story.filter((o) => o.tag === "TEXT").length);
  for (let n = 1; n <= 5; n++) t.set("splice-size:" + n, voiced.filter((o) => o.tag === "SPLICE" && Number(o.cuts) === n).length);
  const built = voiced.filter((o) => o.tag === "SPLICE" || o.tag === "TRIM");
  t.set("built-rows", built.length);
  t.set("distinct-masters", new Set(built.map((o) => o.audio_master)).size);
  const minors = rows.filter((o) => o.line_key.startsWith("MIN"));
  t.set("minor:lines", minors.length);
  t.set("minor:hunters", new Set(minors.map((o) => o.line_key.slice(0, 5))).size);
  const per = new Map();
  for (const o of minors) per.set(o.line_key.slice(0, 5), (per.get(o.line_key.slice(0, 5)) || 0) + 1);
  const perSet = new Set(per.values());
  t.set("minor:per-hunter", perSet.size === 1 ? [...perSet][0] : -1);
  t.set("whole-filtered", voiced.filter((o) => o.tag === "WHOLE" && stagingParts(o.staging).some((p) => FILTERED_STAGINGS.has(p))).length);
  t.set("remote", voiced.filter((o) => stagingParts(o.staging).some((p) => REMOTE_STAGINGS.has(p))).length);
  for (const o of voiced) inc("staging:" + o.staging);
  const srcName = { "own ref": "own reference", "speaker actor": "speaker actor", "own ref/speaker actor": "own reference or speaker actor", "talking activator": "talking activator" };
  for (const o of voiced) inc("source:" + (srcName[o.speaker_source] || o.speaker_source));
  return t;
}
