#!/usr/bin/env node
// leaf-wp-033.1:G6 and G7. Every WHOLE, TRIM and PLAYER INFO in docs/dialogue-index.csv exists in the vanilla
// transcripts with source base game or SFBGS003 (never a paid Creation, never DLC; D22, D25, README "Allowed
// audio"); so does every SPLICE fragment's INFO. Three independent sources are read, streamed:
//   transcripts/vanilla_voiced_lines.csv.gz         the INFO and response for the row's voice type, its SOURCE and
//                                                   MASTER_PLUGIN, response count (WHOLE: one) and text
//   transcripts/raw/dialogue_with_voicetypes.csv.gz the xEdit export: MASTER_PLUGIN and WINNING_PLUGIN of the INFO
//                                                   are Starfield.esm or SFBGS003.esm (no paid or DLC override)
//   transcripts/raw/all_voiced_lines.csv.gz         the BA2 file list: each voice file the row plays is in the
//                                                   archive of Starfield.esm or SFBGS003.esm
// PLAYER rows: the INFO exists for both playervoicefemale01 and playervoicemale01 with the same text.
//
//   node tools/gates/wp-033/check-sources.mjs                                   prints SOURCES OK
//   node tools/gates/wp-033/check-sources.mjs --index <fixture> --must-flag k1,k2 [--must-pass k3]
//                                                                                prints CONTROL FLAGGED SOURCES
import { finish, run, loadIndex, indexPath, mustFlagList, mustPassList, controlResult, resolveDirs, normWords } from "./lib.mjs";
import { loadVoicedByInfo, loadDialogueExport, loadVoiceFilePlugins, allowedVoicedRow, ALLOWED_PLUGINS, normPath } from "../../dialogue/lib/transcripts.mjs";

const PLAYER_VTS = ["playervoicefemale01", "playervoicemale01"];

function refsOf(r) {
  // [{ info, resp }] the row plays or is built from
  if (r.tag === "WHOLE" || r.tag === "PLAYER") return [{ info: r.source_infos, resp: "" }];
  if (r.tag === "TRIM" || r.tag === "SPLICE")
    return r.source_infos.split(" + ").map((s) => {
      const [info, resp] = s.split("#");
      return { info, resp: resp || "" };
    });
  return [];
}

run(async () => {
  const argv = process.argv.slice(2);
  const dirs = resolveDirs(argv);
  const idx = loadIndex(indexPath(argv));
  const rows = idx.rows.filter((r) => ["WHOLE", "TRIM", "PLAYER", "SPLICE"].includes(r.tag));
  const infos = new Set();
  for (const r of rows) for (const x of refsOf(r)) if (/^[0-9A-F]{8}$/.test(x.info)) infos.add(x.info);
  const voiced = await loadVoicedByInfo(dirs.transcripts, infos);
  const exportRows = await loadDialogueExport(dirs.transcripts, infos);
  const filePaths = new Set();
  const used = new Map(); // line_key -> [voiced rows]
  const flagged = [];
  const seenFlags = new Set();
  const flag = (k, why) => {
    if (seenFlags.has(k + "|" + why)) return;
    seenFlags.add(k + "|" + why);
    flagged.push({ key: k, why });
  };
  const counts = { WHOLE: 0, TRIM: 0, PLAYER: 0, SPLICE: 0 };

  for (const r of rows) {
    counts[r.tag]++;
    const vts = r.tag === "PLAYER" ? PLAYER_VTS : [r.voice_type];
    const mine = [];
    for (const { info, resp } of refsOf(r)) {
      if (!/^[0-9A-F]{8}$/.test(info)) {
        flag(r.line_key, "source INFO '" + info + "' is not an 8-digit FormID");
        continue;
      }
      for (const vt of vts) {
        let rs = (voiced.get(info) || []).filter((x) => x.VOICE_TYPE === vt);
        if (!rs.length) {
          flag(r.line_key, info + " has no " + vt + " response in vanilla_voiced_lines");
          continue;
        }
        const bad = rs.filter((x) => !allowedVoicedRow(x));
        if (bad.length) flag(r.line_key, info + " (" + vt + ") comes from " + bad[0].MASTER_PLUGIN + " (" + bad[0].SOURCE + "): not base game or SFBGS003");
        if (resp) {
          rs = rs.filter((x) => x.RESPONSE_INDEX === resp);
          if (!rs.length) flag(r.line_key, info + " has no response " + resp + " for " + vt);
        }
        if (r.tag === "WHOLE" && new Set(rs.map((x) => x.RESPONSE_INDEX)).size > 1) flag(r.line_key, "WHOLE " + info + " has more than one response");
        if (r.tag === "WHOLE" && rs.length && normWords(rs.map((x) => x.RESPONSE_TEXT).join(" ")).join(" ") !== normWords(r.text).join(" ")) flag(r.line_key, "WHOLE " + info + " text differs from the line");
        if (r.tag === "TRIM" && rs.length) {
          const full = normWords(rs[0].RESPONSE_TEXT).join(" ");
          const t = normWords(r.text).join(" ");
          if (!(full.startsWith(t) || full.endsWith(t))) flag(r.line_key, "TRIM text is not at the start or end of " + info + "#" + resp);
        }
        if (r.tag === "PLAYER" && rs.length && normWords(rs[0].RESPONSE_TEXT).join(" ") !== normWords(r.text).join(" ")) flag(r.line_key, "PLAYER " + info + " (" + vt + ") text differs from the choice");
        mine.push(...rs);
      }
      const ex = exportRows.get(info) || [];
      if (!ex.length) flag(r.line_key, info + " is not in raw/dialogue_with_voicetypes");
      for (const e of ex) {
        if (!ALLOWED_PLUGINS.has(String(e.MASTER_PLUGIN).toLowerCase())) flag(r.line_key, info + " master plugin " + e.MASTER_PLUGIN + " in the xEdit export");
        if (!ALLOWED_PLUGINS.has(String(e.WINNING_PLUGIN).toLowerCase())) flag(r.line_key, info + " is overridden by " + e.WINNING_PLUGIN + " in the xEdit export");
      }
    }
    for (const x of mine) filePaths.add(normPath(x.VOICE_FILE));
    used.set(r.line_key, mine);
  }
  const files = await loadVoiceFilePlugins(dirs.transcripts, filePaths);
  for (const r of rows) {
    for (const x of used.get(r.line_key) || []) {
      const plugins = files.get(normPath(x.VOICE_FILE)) || [];
      if (!plugins.length) flag(r.line_key, "voice file " + x.VOICE_FILE + " is not in raw/all_voiced_lines");
      else if (!plugins.some((p) => ALLOWED_PLUGINS.has(p.toLowerCase()))) flag(r.line_key, "voice file " + x.VOICE_FILE + " is only in " + plugins.join(", "));
    }
  }
  const notes = [
    "rows checked: WHOLE " + counts.WHOLE + ", TRIM " + counts.TRIM + ", PLAYER " + counts.PLAYER + " (both player voices), SPLICE " + counts.SPLICE + " (every fragment)",
    "INFOs: " + infos.size + "; voice files cross-checked in the BA2 list: " + filePaths.size,
  ];
  const mustFlag = mustFlagList(argv);
  if (mustFlag) {
    for (const f of flagged) console.log("flagged " + f.key + ": " + f.why);
    finish(controlResult(flagged.map((f) => f.key), mustFlag, mustPassList(argv)), "CONTROL FLAGGED SOURCES", notes);
    return;
  }
  finish(flagged.map((f) => f.key + ": " + f.why), "SOURCES OK", notes);
});
