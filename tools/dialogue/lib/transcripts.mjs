// Streaming readers for the vanilla transcripts (research/vanilla-voices/transcripts/). The .gz files are
// 8-11 MB compressed, so they are streamed row by row and only the rows the caller asks for are kept.
//
// Sources (each used for what it is good at):
//   vanilla_voiced_lines.csv.gz           one row per voiced response: VOICE_TYPE, VOICE_FILE, SOURCE, MASTER_PLUGIN,
//                                         CATEGORY, SUBTYPE, INFO_FORMID, RESPONSE_INDEX, EMOTION, RESPONSE_TEXT, CONDITIONS
//   raw/dialogue_with_voicetypes.csv.gz   the xEdit dialogue export: MASTER_PLUGIN and WINNING_PLUGIN per INFO response
//                                         (shows an override by another plugin)
//   raw/all_voiced_lines.csv.gz           the BA2 voice-file list: which plugin's archive holds each .wem
import path from "node:path";
import { streamCsv } from "./util.mjs";

export const TRANSCRIPT_FILES = {
  voiced: ["vanilla_voiced_lines.csv.gz"],
  dialogue: ["raw", "dialogue_with_voicetypes.csv.gz"],
  files: ["raw", "all_voiced_lines.csv.gz"],
};

export function transcriptPath(transcriptsDir, which) {
  return path.join(transcriptsDir, ...TRANSCRIPT_FILES[which]);
}

// Allowed audio (README "Allowed audio", D22, D25): SOURCE "base game", or MASTER_PLUGIN sfbgs003.esm
// (the free Trackers Alliance update). Never a paid Creation (sfta01-06), never paid DLC.
export const ALLOWED_PLUGINS = new Set(["starfield.esm", "sfbgs003.esm"]);

export function allowedVoicedRow(r) {
  const src = String(r.SOURCE || "").toLowerCase();
  const mp = String(r.MASTER_PLUGIN || "").toLowerCase();
  if (src === "base game" && mp === "starfield.esm") return true;
  if (mp === "sfbgs003.esm" && !src.includes("paid")) return true;
  return false;
}

export const normPath = (p) => String(p || "").toLowerCase().replace(/\\/g, "/").replace(/^\/+/, "");

// Rows of vanilla_voiced_lines for the given INFO ids (upper-case 8-hex), all voice types.
export async function loadVoicedByInfo(transcriptsDir, infoIds) {
  const want = new Set([...infoIds].map((x) => x.toUpperCase()));
  const byInfo = new Map();
  await streamCsv(transcriptPath(transcriptsDir, "voiced"), (r) => {
    const id = String(r.INFO_FORMID || "").toUpperCase();
    if (!want.has(id)) return;
    const keep = {
      VOICE_TYPE: String(r.VOICE_TYPE || "").toLowerCase(),
      VOICE_FILE: r.VOICE_FILE,
      SOURCE: r.SOURCE,
      MASTER_PLUGIN: r.MASTER_PLUGIN,
      QUEST_EDID: r.QUEST_EDID,
      CATEGORY: r.CATEGORY,
      SUBTYPE: r.SUBTYPE,
      INFO_FORMID: id,
      RESPONSE_INDEX: r.RESPONSE_INDEX,
      EMOTION: r.EMOTION,
      RESPONSE_TEXT: r.RESPONSE_TEXT,
    };
    if (!byInfo.has(id)) byInfo.set(id, []);
    byInfo.get(id).push(keep);
  });
  return byInfo;
}

// Every bark-category row (not Scene, not Topic) of the given voice types, for the bark policy.
export async function loadBarksByVoiceType(transcriptsDir, voiceTypes) {
  const want = new Set([...voiceTypes].map((x) => x.toLowerCase()));
  const out = new Map();
  await streamCsv(transcriptPath(transcriptsDir, "voiced"), (r) => {
    const vt = String(r.VOICE_TYPE || "").toLowerCase();
    if (!want.has(vt)) return;
    if (!out.has(vt)) out.set(vt, []);
    out.get(vt).push({
      SOURCE: r.SOURCE,
      MASTER_PLUGIN: r.MASTER_PLUGIN,
      QUEST_EDID: r.QUEST_EDID,
      TOPIC_EDID: r.TOPIC_EDID,
      CATEGORY: r.CATEGORY,
      SUBTYPE: r.SUBTYPE,
      INFO_FORMID: String(r.INFO_FORMID || "").toUpperCase(),
      RESPONSE_TEXT: r.RESPONSE_TEXT,
      CONDITIONS: r.CONDITIONS || "",
    });
  });
  return out;
}

// Master and winning plugin per INFO from the xEdit dialogue export.
export async function loadDialogueExport(transcriptsDir, infoIds) {
  const want = new Set([...infoIds].map((x) => x.toUpperCase()));
  const byInfo = new Map();
  await streamCsv(transcriptPath(transcriptsDir, "dialogue"), (r) => {
    const id = String(r.INFO_FORMID || "").toUpperCase();
    if (!want.has(id)) return;
    if (!byInfo.has(id)) byInfo.set(id, []);
    byInfo.get(id).push({ MASTER_PLUGIN: r.MASTER_PLUGIN, WINNING_PLUGIN: r.WINNING_PLUGIN, VOICE_TYPE: String(r.VOICE_TYPE || "").toLowerCase(), RESPONSE_INDEX: r.RESPONSE_INDEX });
  });
  return byInfo;
}

// Plugin per voice-file path from the BA2 list.
export async function loadVoiceFilePlugins(transcriptsDir, paths) {
  const want = new Set([...paths].map(normPath));
  const byPath = new Map();
  await streamCsv(transcriptPath(transcriptsDir, "files"), (r) => {
    const p = normPath(r.GameFile);
    if (!want.has(p)) return;
    if (!byPath.has(p)) byPath.set(p, []);
    byPath.get(p).push(String(r.Plugin || "").replace(/^﻿/, ""));
  });
  return byPath;
}
