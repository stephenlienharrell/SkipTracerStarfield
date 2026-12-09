#!/usr/bin/env node
// Writes the positive-control index fixtures for leaf-wp-033.1 from rows of docs/dialogue-index.csv, each with
// one planted fault and a key that names it (FX_<rule>_...). FX_ok rows are clean and must never be flagged.
// Run once after the index changes shape: node tests/gates/WP-033/fixtures/make-index-fixtures.mjs
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv, readText, toCsv } from "../../../../tools/dialogue/lib/util.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..", "..", "..");
const idx = parseCsv(readText(path.join(root, "docs", "dialogue-index.csv")));
const get = (k) => ({ ...idx.rows.find((r) => r.line_key === k) });
const as = (row, key, patch) => {
  const r = { ...row, ...patch, line_key: key };
  if (!("info_editorid" in patch)) r.info_editorid = "SkTr_INFO_" + key;
  return r;
};
const bark = get("Brask_t2");
const splice4 = get("Patience_q2");
const select = get("Brask_r2");
const rows = [
  as(bark, "FX_ok_bark", { debug_say_id: "101", conditions: "Speaker(Brask) ; DebugSayOr(101) ; Band(1..2)", audio_key: "vanilla:00064065@in-person" }),
  as(select, "FX_ok_select", { debug_say_id: "102", conditions: select.conditions.replace(/DebugSayOr\(\d+\)/, "DebugSayOr(102)") }),
  as(splice4, "FX_cuts4_inperson", { staging: "in-person", debug_say_id: "103", audio_key: splice4.build_hash + "@in-person" }),
  as(bark, "FX_edid_wrong", { info_editorid: "SkTr_INFO_SomethingElse", debug_say_id: "104" }),
  as(splice4, "FX_edid_tworesp", { info_responses: "2", debug_say_id: "105" }),
  as(bark, "FX_speaker_notfirst", { conditions: "DebugSayOr(106) ; Speaker(Brask) ; Band(1..2)", debug_say_id: "106" }),
  as(bark, "FX_speaker_other", { conditions: "Speaker(Patience) ; DebugSayOr(107)", debug_say_id: "107" }),
  as(bark, "FX_debug_missing", { conditions: "Speaker(Brask) ; Band(1..2)", debug_say_id: "108" }),
  as(select, "FX_debug_engineonce", { engine_say_once: "on", debug_say_id: "109", conditions: select.conditions.replace(/DebugSayOr\(\d+\)/, "DebugSayOr(109)") }),
  as(select, "FX_debug_notown", { once_control: "engine Say Once flag", debug_say_id: "110", conditions: select.conditions.replace(/DebugSayOr\(\d+\)/, "DebugSayOr(110)") }),
  as(bark, "FX_debug_dupid", { debug_say_id: "101", conditions: "Speaker(Brask) ; DebugSayOr(101)" }),
  as(bark, "FX_emotion_empty", { emotion: "", emotion_source: "", debug_say_id: "111", conditions: "Speaker(Brask) ; DebugSayOr(111)" }),
  as(splice4, "FX_audiokey_a", { debug_say_id: "112", audio_master: "M_genericfemale10_aaaaaaaaaaaa" }),
  as(splice4, "FX_audiokey_b", { debug_say_id: "113", audio_master: "M_genericfemale10_bbbbbbbbbbbb" }),
];
writeFileSync(path.join(here, "index-bad.csv"), toCsv(idx.header, rows), "utf8");
// A second fixture: a real slice of the index with the staging column dropped (columns rule; Brask_c1 is absent).
const cols = idx.header.filter((c) => c !== "staging");
writeFileSync(path.join(here, "index-missing-column.csv"), toCsv(cols, [get("Brask_c2"), get("Brask_c3")]), "utf8");
console.log("wrote index-bad.csv (" + rows.length + " rows) and index-missing-column.csv");

// Source-check control: real vanilla INFOs from paid Creations (sfta03, sfta06) and paid DLC (Shattered Space),
// a FormID that does not exist, a real INFO under the wrong voice type, a SPLICE built from a paid fragment,
// and one clean WHOLE row (Brask_c2) that must pass.
const base = get("Brask_c2");
const src = (key, patch) => ({ ...base, ...patch, line_key: key, info_editorid: "SkTr_INFO_" + key });
const srcRows = [
  src("FX_ok_whole", {}),
  src("FX_paid_sfta03", { voice_type: "crimsonfleetfemale01", source_infos: "FD017A18", text: "The Mantis! We take it down, we're rich!" }),
  src("FX_paid_sfta06", { voice_type: "sfbgs003_npcxagentno1", source_infos: "FD011653", text: "Before setting out, I advise you to speak with me for additional details." }),
  src("FX_dlc_shatteredspace", { voice_type: "spacermale01", source_infos: "011141CC" }),
  src("FX_missing_info", { source_infos: "00ABCDEF" }),
  src("FX_wrong_voicetype", { voice_type: "genericfemale10" }),
  src("FX_splice_paid_fragment", { tag: "SPLICE", cuts: "2", voice_type: "crimsonfleetfemale01", source_infos: "FD017A18#1 + 001D21D7#1", text: "The Mantis! You're not" }),
];
writeFileSync(path.join(here, "sources-bad.csv"), toCsv(idx.header, srcRows), "utf8");
console.log("wrote sources-bad.csv (" + srcRows.length + " rows)");
