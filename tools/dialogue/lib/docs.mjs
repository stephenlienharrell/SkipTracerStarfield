// Renders docs/dialogue-records.md and docs/bark-policy.md from the index rows. The prose lives in
// tools/dialogue/templates/*.md; this module fills its {{TOKENS}} with generated tables.
import path from "node:path";
import { readText, fromRoot } from "./util.mjs";
import { VOICED_KINDS, FILTERED_STAGINGS, VOICE_TYPE, NAMED_HUNTERS } from "./model.mjs";
import { decide, subtypesOf } from "./barks.mjs";

const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " / ");

function table(header, rows) {
  return ["| " + header.join(" | ") + " |", "|" + header.map(() => "---").join("|") + "|", ...rows.map((r) => "| " + r.map(cell).join(" | ") + " |")].join("\n");
}

function fill(template, tokens) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => {
    if (!(k in tokens)) throw new Error("template token without a value: " + k);
    return tokens[k];
  });
}

const words = (t) => String(t).split(/\s+/).filter(Boolean).length;
const lineSeconds = (o) => words(o.text) / 2.5 + 1.5; // spoken at about 2.5 words a second, plus a 1.5 s pad

export function sceneTable(rows) {
  const scenes = new Map();
  for (const o of rows) {
    if (!o.scene || o.scene === "-") continue;
    if (!scenes.has(o.scene)) scenes.set(o.scene, []);
    scenes.get(o.scene).push(o);
  }
  const out = [];
  for (const [scene, rs] of [...scenes].sort((a, b) => a[0].localeCompare(b[0]))) {
    const voiced = rs.filter((o) => VOICED_KINDS.has(o.tag));
    const choices = rs.filter((o) => o.tag === "PLAYER" || o.tag === "SILENT");
    const props = rs.filter((o) => o.tag === "TEXT");
    const quests = [...new Set(rs.map((o) => o.quest))];
    const select = rs.some((o) => o.record_kind === "scene-select");
    const est = select ? Math.max(0, ...voiced.map(lineSeconds)) * 2 + 10 : voiced.reduce((s, o) => s + lineSeconds(o), 0) * 1.5 + 10;
    const timeout = Math.max(15, Math.ceil(est / 5) * 5);
    const base = scene.replace(/^SkTr_SCN_/, "");
    out.push({
      scene,
      quest: quests.join(", "),
      lines: voiced.length + " voiced / " + choices.length + " choices / " + props.length + " props",
      stagings: [...new Set(voiced.map((o) => o.staging))].join(", ") || "-",
      owner: "SkTr:Dialogue:SceneOwner",
      result: base + "_Done",
      abort: base + "_Aborted",
      timeout: String(timeout),
      stopBeforeDisable: "yes",
      phaseStage: "none",
    });
  }
  return out;
}

export const SCENE_HEADER = ["Scene", "Quest", "Lines", "Stagings", "Owner script", "Result stage (on end and on timeout)", "Abort stage (speaker death or unload)", "Timeout (s)", "Stop before disable", "Stage set by a phase"];

export function renderRecords(rows, ctx) {
  const voiced = rows.filter((o) => VOICED_KINDS.has(o.tag));
  const filteredWhole = voiced.filter((o) => o.tag === "WHOLE" && o.staging.split("/").some((p) => FILTERED_STAGINGS.has(p)));
  const filteredWholeFiles = filteredWhole.reduce((n, o) => n + o.staging.split("/").filter((p) => FILTERED_STAGINGS.has(p)).length, 0);
  const byQuest = new Map();
  for (const o of rows) {
    if (o.record_kind === "prop" && o.line_key.startsWith("TEXT_Broker_")) continue;
    for (const q of o.quest.split("|")) {
      if (!byQuest.has(q)) byQuest.set(q, { rows: 0, voiced: 0, scenes: new Set(), topics: new Set() });
      const e = byQuest.get(q);
      e.rows++;
      if (VOICED_KINDS.has(o.tag)) e.voiced++;
      if (o.scene !== "-") e.scenes.add(o.scene);
      if (o.shared_topic === "yes") e.topics.add(o.topic);
    }
  }
  const questTable = table(
    ["Quest", "Index rows", "Voiced", "Scenes", "Shared topics"],
    [...byQuest].sort((a, b) => a[0].localeCompare(b[0])).map(([q, e]) => [q, e.rows, e.voiced, e.scenes.size, [...e.topics].join(", ") || "-"]),
  );

  // Voice types: one row per speaker that has voiced lines.
  const speakers = new Map();
  for (const o of voiced) {
    const k = o.line_key.startsWith("MIN") ? o.line_key.slice(0, 5) + " " + o.speaker : o.speaker;
    if (!speakers.has(k)) speakers.set(k, { vt: o.voice_type, n: 0, src: o.line_key.startsWith("MIN") ? "story/content/minor-hunters.md" : "story/dialogue/README.md voice table" });
    speakers.get(k).n++;
  }
  const vtTable = table(["Speaker", "Voice type", "Voiced rows", "Assignment source"], [...speakers].map(([k, v]) => [k, "`" + v.vt + "`", v.n, v.src]));

  // Per character: scenes and shared topics.
  const perChar = [];
  const owners = new Map();
  for (const o of rows) {
    if (o.line_key.startsWith("TEXT_Broker_")) continue;
    const who = o.line_key.startsWith("MIN") ? "Minor hunters" : o.line_key.replace(/^(PLAYER|TEXT)_/, "").replace(/_[^_]+$/, "");
    if (!owners.has(who)) owners.set(who, []);
    owners.get(who).push(o);
  }
  for (const [who, rs] of owners) {
    const v = rs.filter((o) => VOICED_KINDS.has(o.tag));
    perChar.push("### " + who + "\n");
    perChar.push(
      "Voice type: " + ([...new Set(v.map((o) => "`" + o.voice_type + "`"))].join(", ") || "none") + ". Rows: " + rs.length + " (" + v.length + " voiced). Quests: " + [...new Set(rs.map((o) => o.quest))].join(", ") + ".\n",
    );
    const groups = new Map();
    for (const o of rs) {
      const g = o.scene !== "-" ? "scene " + o.scene : "topic " + o.topic;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(o);
    }
    perChar.push(
      table(
        ["Scene or topic", "Kind", "Stage", "Rows (line keys)"],
        [...groups].map(([g, gs]) => [g, [...new Set(gs.map((o) => o.record_kind))].join(", "), gs[0].stage, gs.map((o) => o.line_key.replace(/^MIN/, "MIN")).join(" ")]),
      ) + "\n",
    );
  }

  const scenes = sceneTable(rows);
  const sceneMd = table(
    SCENE_HEADER,
    scenes.map((s) => [s.scene, s.quest, s.lines, s.stagings, s.owner, s.result, s.abort, s.timeout, s.stopBeforeDisable, s.phaseStage]),
  );

  const kinds = new Map();
  for (const o of rows) kinds.set(o.record_kind, (kinds.get(o.record_kind) || 0) + 1);
  const tokens = {
    ROW_COUNT: String(rows.length),
    VOICED_COUNT: String(voiced.length),
    KIND_TABLE: table(["Record kind", "Rows"], [...kinds]),
    FILTERED_WHOLE_COUNT: String(filteredWhole.length),
    FILTERED_WHOLE_STORY: String(filteredWhole.filter((o) => !o.line_key.startsWith("MIN")).length),
    FILTERED_WHOLE_MINOR: String(filteredWhole.filter((o) => o.line_key.startsWith("MIN")).length),
    FILTERED_WHOLE_FILES: String(filteredWholeFiles),
    FILTERED_WHOLE_BY_STAGING: table(
      ["Staging", "WHOLE rows"],
      [...filteredWhole.reduce((m, o) => m.set(o.staging, (m.get(o.staging) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]),
    ),
    QUEST_TABLE: questTable,
    VOICE_TYPE_TABLE: vtTable,
    SCENE_COUNT: String(scenes.length),
    SCENE_TABLE: sceneMd,
    PER_CHARACTER: perChar.join("\n"),
    SOURCES: ctx.sourcesNote,
  };
  return fill(readText(fromRoot("tools", "dialogue", "templates", "dialogue-records.md")), tokens);
}

// ---------- bark policy ----------

export function barkVoiceTypes(readmeVoiceTable, minorsHunters) {
  // role: story = our authored character; template = our generic actor; minor = minor hunter;
  // vanilla = a vanilla actor we do not create (its barks are vanilla's and stay untouched, D26).
  const list = [];
  const seen = new Set();
  const add = (vt, who, role, src) => {
    if (!vt) return;
    if (seen.has(vt)) {
      list.find((x) => x.vt === vt).who += ", " + who;
      return;
    }
    seen.add(vt);
    list.push({ vt, who, role, src });
  };
  const vanillaSpeakers = new Set(["Agent No. 1", "Inevitable", "Shinya", "Delgado", "Sarah", "Walter", "Andreja", "Sam", "Barrett", "Roach", "Betty"]);
  for (const r of readmeVoiceTable) {
    if (r.character === "The Broker") continue;
    const names = r.voiceType ? [r.character] : [];
    if (!r.voiceType) {
      // "own voices" row: the companions, whose voice types the model holds.
      for (const n of r.character.split(",").map((x) => x.trim())) add(VOICE_TYPE[n], n, "vanilla", "README voice table (own voice)");
      continue;
    }
    const speaker = Object.keys(VOICE_TYPE).find((k) => VOICE_TYPE[k] === r.voiceType);
    const role = speaker && vanillaSpeakers.has(speaker) ? "vanilla" : r.character === "Template kidnapper" ? "template" : "story";
    for (const n of names) add(r.voiceType, n, role, "README voice table");
  }
  for (const h of minorsHunters) add(h.voiceType, h.name + ' "' + h.codename + '"', "minor", "story/content/minor-hunters.md");
  return list;
}

export function renderBarkPolicy(vtList, barksByVt, hunterNameRe, hasTauntSet) {
  const sections = [];
  const summary = [];
  for (const v of vtList) {
    if (v.role === "vanilla") {
      summary.push([v.vt, v.who, v.role, "-", "-", "-", "vanilla actor: barks untouched"]);
      sections.push("### `" + v.vt + "` (" + v.who + ")\n\nVanilla actor, not created by us. Its barks are vanilla's and stay untouched (D26: no vanilla record overrides). Our INFOs on this actor are scene lines only, each with the speaker condition first.\n");
      continue;
    }
    const groups = subtypesOf(barksByVt.get(v.vt) || []);
    const rows = [];
    const counts = { inherit: 0, mask: 0, "accept silence": 0 };
    for (const [k, rs] of [...groups].sort((a, b) => a[0].localeCompare(b[0]))) {
      const [cat, sub] = k.split("|");
      const d = decide({ vt: v.vt, sub, cat, rows: rs, role: v.role === "story" ? "story" : "generic", hasTauntSet: hasTauntSet.has(v.vt), hunterNameRe });
      counts[d.decision]++;
      rows.push([cat, sub, d.lines, d.inheritable, d.gated, d.decision, d.reason]);
    }
    summary.push([v.vt, v.who, v.role, counts.inherit, counts.mask, counts["accept silence"], rows.length + " subtypes"]);
    sections.push("### `" + v.vt + "` (" + v.who + ")\n\nRole: " + v.role + ". Source: " + v.src + ".\n\n" + table(["Category", "Subtype", "Lines", "Inheritable", "Gated", "Decision", "Reason"], rows) + "\n");
  }
  const tokens = {
    SUMMARY_TABLE: table(["Voice type", "Who", "Role", "Inherit", "Mask", "Accept silence", "Covered"], summary),
    VOICE_TYPE_SECTIONS: sections.join("\n"),
    VT_COUNT: String(vtList.length),
  };
  return fill(readText(fromRoot("tools", "dialogue", "templates", "bark-policy.md")), tokens);
}

// Names a vanilla bark could carry that would point at one of our hunters: the named hunters' name tokens and
// the minors' full names. (Minor codenames such as "Lucky" or "Saint" are ordinary words in vanilla barks;
// the per-line D139 lint, tools/gates/wp-033/lint-dialogue.mjs, checks them in our own lines.)
export function hunterNameRegex(minorsHunters) {
  const tokens = new Set();
  for (const list of Object.values(NAMED_HUNTERS)) for (const t of list) tokens.add(t);
  for (const h of minorsHunters) tokens.add(h.name);
  const esc = [...tokens].map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp("\\b(" + esc.join("|") + ")\\b");
}

export const _internal = { table, path };
