#!/usr/bin/env node
// leaf-wp-033.1 record-spec gates, run on docs/dialogue-index.csv (or a fixture with --index):
//   --rule columns   the index has every column the WP names and one row per story line (keys equal the parse)
//   --rule cuts4     every line with 4+ cuts is staged only filtered (comms, hail, PA, helmet, after-escape)
//   --rule edid      every voiced INFO's EditorID contains its line ID (SkTr_INFO_<line key>); one response per INFO
//                    for SPLICE and TRIM rows (and every other INFO of ours)
//   --rule speaker   every non-scene voiced INFO (bark, crew, hello) has the speaker condition first, naming the
//                    row's own speaker; every other voiced INFO too
//   --rule debug     every voiced INFO in a shared topic has DebugSayOr(<its id>) right after the speaker condition;
//                    ids are unique 24-bit integers; Say Once is off on every INFO; played-once and rate caps are
//                    our own SkTr_ values and appear in the conditions
//   --rule emotion   every voiced row has an emotion and its source
//   --rule audiokey  no two rows with the same audio key point to different masters or files; one master per build
// With --must-flag k1,k2 (and optional --must-pass k3) the rule runs as a positive control on a fixture.
import { finish, run, argValue, loadIndex, indexPath, mustFlagList, mustPassList, controlResult, VOICED, resolveDirs } from "./lib.mjs";
import { parseDialogue, parseMinors, parseBroker } from "../../dialogue/lib/story.mjs";
import { FILTERED_STAGINGS, slug } from "../../dialogue/lib/model.mjs";

export const REQUIRED_COLUMNS = {
  "line ID": "line_key",
  speaker: "speaker",
  "voice type": "voice_type",
  tag: "tag",
  "source INFO IDs": "source_infos",
  "cut count": "cuts",
  scene: "scene",
  quest: "quest",
  stage: "stage",
  conditions: "conditions",
  staging: "staging",
  "QA status": "qa_status",
  emotion: "emotion",
  "INFO EditorID": "info_editorid",
  "audio key": "audio_key",
  "audio master": "audio_master",
};

const NON_SCENE = new Set(["bark", "crew", "hello"]);

function rule(name, idx, argv) {
  const flagged = []; // { key, why }
  const notes = [];
  const rows = idx.rows;
  const voiced = rows.filter((r) => VOICED.has(r.tag));
  if (name === "columns") {
    for (const [label, col] of Object.entries(REQUIRED_COLUMNS)) if (!idx.header.includes(col)) flagged.push({ key: "column:" + col, why: "missing column for " + label });
    if (!argv.includes("--no-story")) {
      const dirs = resolveDirs(argv);
      const keys = new Set([...parseDialogue(dirs.dialogue).rows, ...parseMinors(dirs.content).rows, ...parseBroker(dirs.dialogue)].map((r) => r.key));
      const have = new Map();
      for (const r of rows) have.set(r.line_key, (have.get(r.line_key) || 0) + 1);
      for (const k of keys) if (!have.has(k)) flagged.push({ key: k, why: "story line has no index row" });
      for (const [k, n] of have) {
        if (!keys.has(k)) flagged.push({ key: k, why: "index row has no story line" });
        if (n > 1) flagged.push({ key: k, why: "index row repeated " + n + " times" });
      }
      notes.push("story lines: " + keys.size + "; index rows: " + rows.length);
    }
    for (const r of rows) for (const col of Object.values(REQUIRED_COLUMNS)) if (VOICED.has(r.tag) && r[col] === "" && !(col === "cuts" && r.tag !== "SPLICE")) flagged.push({ key: r.line_key, why: "empty " + col });
  } else if (name === "cuts4") {
    const big = voiced.filter((r) => Number(r.cuts) >= 4);
    for (const r of big) {
      const parts = r.staging.split("/");
      if (!parts.length || parts.some((p) => !FILTERED_STAGINGS.has(p))) flagged.push({ key: r.line_key, why: r.cuts + " cuts staged '" + r.staging + "'" });
    }
    notes.push("lines with 4+ cuts: " + big.length + " (" + big.map((r) => r.line_key + "=" + r.staging).join(", ") + ")");
  } else if (name === "edid") {
    for (const r of rows) {
      if (r.tag === "TEXT") continue;
      if (r.info_editorid !== "SkTr_INFO_" + r.line_key) flagged.push({ key: r.line_key, why: "INFO EditorID '" + r.info_editorid + "' does not carry the line ID" });
      if (!/^SkTr_INFO_[A-Za-z0-9_]+$/.test(r.info_editorid)) flagged.push({ key: r.line_key, why: "INFO EditorID is not EditorID-safe" });
      if (r.info_responses !== "1") flagged.push({ key: r.line_key, why: "INFO has " + r.info_responses + " responses (one per INFO)" });
    }
    notes.push("INFO rows checked: " + rows.filter((r) => r.tag !== "TEXT").length + " (SPLICE " + rows.filter((r) => r.tag === "SPLICE").length + ", TRIM " + rows.filter((r) => r.tag === "TRIM").length + ")");
  } else if (name === "speaker") {
    let nonScene = 0;
    for (const r of voiced) {
      const first = r.conditions.split(" ; ")[0] || "";
      const alias = /^MIN\d\d_/.test(r.line_key) ? r.line_key.slice(0, 5) : slug(r.speaker);
      const m = /^Speaker\(([^)]*)\)$/.exec(first);
      if (NON_SCENE.has(r.record_kind)) nonScene++;
      if (!m) flagged.push({ key: r.line_key, why: "first condition is '" + first + "', not the speaker condition" + (NON_SCENE.has(r.record_kind) ? " (non-scene INFO)" : "") });
      else if (!m[1].split("|").some((a) => a === alias || a.endsWith("_" + alias))) flagged.push({ key: r.line_key, why: "speaker condition " + first + " does not name " + alias });
    }
    notes.push("voiced INFOs: " + voiced.length + ", of them non-scene (bark, crew, hello): " + nonScene);
  } else if (name === "debug") {
    const ids = new Map();
    let shared = 0;
    for (const r of rows) {
      if (r.tag === "TEXT") continue;
      if (r.engine_say_once !== "off") flagged.push({ key: r.line_key, why: "engine Say Once is '" + r.engine_say_once + "'" });
      for (const col of ["once_control", "rate_cap"]) {
        const v = r[col];
        if (v === "-" || v === "") continue;
        if (/^engine combat-dialogue timer/.test(v) && r.record_kind === "bark") continue;
        const m = /^own: (SkTr_[A-Za-z0-9_]+)/.exec(v);
        if (!m) flagged.push({ key: r.line_key, why: col + " is not one of our own values: '" + v + "'" });
        else if (!(r.conditions + " ; " + r.phase_conditions).includes(m[1])) flagged.push({ key: r.line_key, why: col + " value " + m[1] + " is not checked in the conditions" });
      }
      if (!VOICED.has(r.tag)) continue;
      const id = Number(r.debug_say_id);
      if (!Number.isInteger(id) || id < 1 || id > 0xffffff) flagged.push({ key: r.line_key, why: "debug say id '" + r.debug_say_id + "' is not a 24-bit integer" });
      else if (ids.has(id)) flagged.push({ key: r.line_key, why: "debug say id " + id + " also used by " + ids.get(id) });
      else ids.set(id, r.line_key);
      if (r.shared_topic === "yes") {
        shared++;
        const c = r.conditions.split(" ; ");
        if (c[1] !== "DebugSayOr(" + r.debug_say_id + ")") flagged.push({ key: r.line_key, why: "shared-topic INFO lacks DebugSayOr(" + r.debug_say_id + ") right after the speaker condition" });
      } else if (r.shared_topic !== "no") flagged.push({ key: r.line_key, why: "shared_topic is '" + r.shared_topic + "'" });
    }
    notes.push("voiced INFOs in shared topics: " + shared + "; debug ids: " + ids.size);
  } else if (name === "emotion") {
    for (const r of voiced) {
      if (!r.emotion) flagged.push({ key: r.line_key, why: "no emotion" });
      if (!r.emotion_source) flagged.push({ key: r.line_key, why: "no emotion source" });
    }
    const def = voiced.filter((r) => /default/.test(r.emotion_source)).length;
    notes.push("voiced rows: " + voiced.length + "; filled from the source: " + (voiced.length - def) + "; default Neutral (no source emotion): " + def);
  } else if (name === "audiokey") {
    const byKey = new Map();
    const byBuild = new Map();
    for (const r of voiced) {
      if (!r.audio_key || !r.audio_master) flagged.push({ key: r.line_key, why: "no audio key or master" });
      const a = byKey.get(r.audio_key);
      if (a && (a.master !== r.audio_master || a.files !== r.audio_files)) flagged.push({ key: r.line_key, why: "audio key " + r.audio_key + " points to " + r.audio_master + " but " + a.key + " to " + a.master });
      if (!a) byKey.set(r.audio_key, { key: r.line_key, master: r.audio_master, files: r.audio_files });
      const b = byBuild.get(r.build_hash);
      if (b && b.master !== r.audio_master) flagged.push({ key: r.line_key, why: "build " + r.build_hash + " has two masters" });
      if (!b) byBuild.set(r.build_hash, { master: r.audio_master });
      if (!r.audio_key.startsWith(r.build_hash + "@") || r.audio_key !== r.build_hash + "@" + r.staging) flagged.push({ key: r.line_key, why: "audio key is not build hash @ staging" });
    }
    const shared = [...byBuild].filter(([h]) => voiced.filter((r) => r.build_hash === h).length > 1 && !h.startsWith("vanilla:"));
    notes.push("audio keys: " + byKey.size + "; builds used by more than one row (SPLICE/TRIM): " + shared.length);
  } else throw new Error("unknown --rule " + name);
  return { flagged, notes };
}

run(async () => {
  const argv = process.argv.slice(2);
  const name = argValue(argv, "--rule", "");
  if (!name) throw new Error("--rule is required");
  const idx = loadIndex(indexPath(argv));
  const { flagged, notes } = rule(name, idx, argv);
  const mustFlag = mustFlagList(argv);
  if (mustFlag) {
    for (const f of flagged) console.log("flagged " + f.key + ": " + f.why);
    finish(controlResult(flagged.map((f) => f.key), mustFlag, mustPassList(argv)), "CONTROL FLAGGED " + name.toUpperCase());
    return;
  }
  finish(
    flagged.map((f) => f.key + ": " + f.why),
    { columns: "INDEX COLUMNS OK", cuts4: "4+ CUTS FILTERED", edid: "INFO EDITORIDS OK", speaker: "SPEAKER FIRST OK", debug: "DEBUG SAY AND ONCE OK", emotion: "EMOTION FILLED", audiokey: "AUDIO KEYS OK" }[name],
    notes,
  );
});
