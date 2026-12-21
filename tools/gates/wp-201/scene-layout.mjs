#!/usr/bin/env node
// WP-201: the subrecord layout of SCEN records, read straight from a plugin's bytes (no Mutagen, no xEdit). The
// generator writes timer scenes for the WP-201 test plugin (allowSceneProbe). b22 found that the first, timer-only shape
// never played and that no vanilla scene is timer-only (0 of 7613): every vanilla timer action holds ALID and FNAM and
// every vanilla phase WNAM. The generator now writes a vanilla-shaped scene (an actor bound to a quest alias, phases with
// WNAM, timer actions with ALID = that actor's alias and FNAM); this tool checks our bytes for that shape and compares
// them with the vanilla scenes of Starfield.esm (read-only) that hold a timer action.
//   --plugin <file> [--out <file>] [--expect-sha256-file <f>] [--min-scenes <n>] [--vanilla-shaped] [--timer-only]
//        list every SCEN (and check the plugin's hash and count): EditorID, FormID, subrecord signatures (ANAM shows
//        its action type: ANAM:2 = Timer, ANAM: = the closing ANAM). --vanilla-shaped: every scene has an actor whose
//        ALID is an alias ID of the quest its PNAM names, only timer actions, each holding FNAM and an ALID that is one of
//        the scene's actors, and every phase holds WNAM (prints SCENES VANILLA-SHAPED count=<n>). --timer-only: the old
//        b22 shape (no actors, only timer actions), kept for the control.
//   --plugin <file> --stats [--out <file>]   Starfield.esm: how many scenes, how many are timer-only, and for the scenes
//        that hold a timer action the share holding each scene-, phase-, actor- and timer-action-level subrecord, plus
//        the values (timer ALID: a scene actor / -1 / other; FNAM, WNAM, LNAM, DNAM, scene FNAM: the most common);
//        prints SCENE STATS RECORDED scenes=<n> timerScenes=<n> timerActions=<n>
//   --plugin <ours> --compare <vanilla stats json> [--out <file>]  for each of our scenes, the subrecords that at least
//        90 % of the vanilla timer scenes (phases, actors, timer actions) hold and ours lacks ("missing"), and the ones
//        ours holds that none holds ("extra"), then our values beside vanilla's most common ones (facts); prints
//        SCENE LAYOUT MATCHED scenes=<n> missing=none extra=none, else FAIL (the session decides whether it plays)
//   --fixture   the built-in byte fixtures: the vanilla-shaped scene as Mutagen 0.54.4 writes it (compressed and plain),
//        the b22 timer-only scene (flagged by --vanilla-shaped and by --compare), and a small vanilla-like set for
//        --stats; prints SCENE LAYOUT SELF-TEST OK cases=<n>.
// File format notes as in tools/gates/wp-206/layout-lib.mjs. A quest's child group (type 10) holds its scenes and
// dialogue; this walk reads QUST (alias IDs) and SCEN records and skips everything else header by header.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { subrecords, recordData, COMPRESSED } from "../wp-206/layout-lib.mjs";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const out = [];
const say = (l) => { out.push(l); console.log(l); };
const write = () => { const o = opt("--out"); if (o) fs.writeFileSync(path.resolve(o), out.join("\n") + "\n"); };

/** Every SCEN record of the plugin: {edid, formId, quest, sigs, scene, phases, actors, actions, values}; and
 *  scenes.questAliases: quest FormID (as in the file) -> Set of its alias IDs. */
export function readScenes(file) {
  const fd = fs.openSync(file, "r");
  try {
    const size = fs.fstatSync(fd).size;
    const head = Buffer.alloc(24);
    fs.readSync(fd, head, 0, 24, 0);
    if (head.toString("latin1", 0, 4) !== "TES4") throw new Error(`${file}: not a plugin`);
    let p = 24 + head.readUInt32LE(4);
    const scenes = [];
    scenes.questAliases = new Map();
    while (p + 24 <= size) {
      fs.readSync(fd, head, 0, 24, p);
      if (head.toString("latin1", 0, 4) !== "GRUP") throw new Error(`${file}: top-level record at ${p} is not a group`);
      const gsize = head.readUInt32LE(4);
      if (head.readInt32LE(12) === 0 && head.toString("latin1", 8, 12) === "QUST") walk(fd, p + 24, p + gsize, scenes);
      p += gsize;
    }
    return scenes;
  } finally { fs.closeSync(fd); }
}

/** The alias IDs of a QUST record: the data of each ALST (reference alias) and ALLS (location alias); the ALID after
 *  it is the alias's name (as in WP-206's layout-lib). */
export function questAliasIds(subs) {
  const ids = new Set();
  for (const s of subs) if ((s.sig === "ALST" || s.sig === "ALLS") && s.data.length >= 4) ids.add(s.data.readInt32LE(0));
  return ids;
}

function walk(fd, start, end, scenes) {
  const h = Buffer.alloc(24);
  let p = start;
  while (p + 24 <= end) {
    fs.readSync(fd, h, 0, 24, p);
    const sig = h.toString("latin1", 0, 4);
    const size = h.readUInt32LE(4);
    if (sig === "GRUP") {
      if (size < 24) throw new Error(`group at ${p} has size ${size}`);
      const type = h.readInt32LE(12);
      if (type === 10) walk(fd, p + 24, p + size, scenes); // a quest's children: scenes, dialogue
      p += size;
      continue;
    }
    if (sig === "SCEN" || sig === "QUST") {
      const flags = h.readUInt32LE(8), formId = h.readUInt32LE(12);
      const raw = Buffer.alloc(size);
      fs.readSync(fd, raw, 0, size, p + 24);
      const subs = subrecords(recordData(flags, raw));
      if (sig === "SCEN") scenes.push(describeScene(subs, formId));
      else scenes.questAliases.set(formId, questAliasIds(subs));
    }
    p += 24 + size;
  }
}

const u32 = (d) => (d.length >= 4 ? d.readUInt32LE(0) : null);
const i32 = (d) => (d.length >= 4 ? d.readInt32LE(0) : null);

/** Splits a scene's subrecords: scene-level signatures, phases (HNAM .. HNAM), actors (ALID LNAM DNAM) and one entry
 *  per action (ANAM type .. closing ANAM), with the values the comparison reports. */
export function describeScene(subs, formId) {
  const e = subs.find((s) => s.sig === "EDID");
  const sigs = [], scene = [], actions = [], phases = [], actors = [];
  let cur = null, phase = null, actor = null, fnam = null, quest = null;
  for (const s of subs) {
    if (s.sig === "ANAM") {
      if (!cur && s.data.length >= 2) { cur = { type: s.data.readUInt16LE(0), sigs: [], alid: null, fnam: null }; sigs.push("ANAM:" + cur.type); actor = null; continue; }
      if (cur && s.data.length === 0) { actions.push(cur); cur = null; sigs.push("ANAM:"); continue; }
    }
    sigs.push(s.sig);
    if (cur) {
      cur.sigs.push(s.sig);
      if (s.sig === "ALID") cur.alid = i32(s.data);
      if (s.sig === "FNAM") cur.fnam = u32(s.data);
      continue;
    }
    if (s.sig === "HNAM") {
      actor = null;
      if (!phase) { phase = { sigs: [], wnam: null }; phases.push(phase); } else phase = null;
      continue;
    }
    if (phase) { phase.sigs.push(s.sig); if (s.sig === "WNAM") phase.wnam = u32(s.data); continue; }
    if (s.sig === "ALID") { actor = { sigs: ["ALID"], alid: i32(s.data), lnam: null, dnam: null }; actors.push(actor); continue; }
    if (actor && (s.sig === "LNAM" || s.sig === "DNAM")) { actor.sigs.push(s.sig); actor[s.sig.toLowerCase()] = u32(s.data); continue; }
    actor = null;
    scene.push(s.sig);
    if (s.sig === "FNAM") fnam = u32(s.data);
    if (s.sig === "PNAM") quest = u32(s.data);
  }
  if (cur) actions.push({ ...cur, unterminated: true });
  if (phase) phase.unterminated = true;
  return { edid: e ? e.data.toString("latin1").replace(/\0+$/, "") : "", formId, quest, fnam, sigs, scene, phases, actors, actions,
    actorCount: actors.length };
}

const isTimerOnly = (s) => s.actions.length > 0 && s.actors.length === 0 && s.actions.every((a) => a.type === 2 && !a.unterminated);
const hasTimer = (s) => s.actions.some((a) => a.type === 2 && !a.unterminated);

/** Why a scene of ours is not vanilla-shaped ([] = it is). questAliases: quest FormID -> Set of alias IDs. */
export function shapeProblems(s, questAliases) {
  const r = [];
  if (!s.actors.length) r.push("no actor");
  const aliases = questAliases && questAliases.get(s.quest);
  for (const a of s.actors) if (!aliases || !aliases.has(a.alid)) r.push(`actor ALID ${a.alid} is not an alias of its quest`);
  if (!s.actions.length) r.push("no action");
  const actorIds = new Set(s.actors.map((a) => a.alid));
  for (const a of s.actions) {
    if (a.type !== 2 || a.unterminated) { r.push(`action type ${a.type} is not a timer`); continue; }
    if (a.alid === null) r.push("a timer action without ALID");
    else if (!actorIds.has(a.alid)) r.push(`a timer action's ALID ${a.alid} is not a scene actor`);
    if (a.fnam === null) r.push("a timer action without FNAM");
  }
  if (!s.phases.length) r.push("no phase");
  for (const p of s.phases) if (p.wnam === null) r.push("a phase without WNAM");
  return r;
}

function share(list, pick) {
  const n = list.length, counts = {};
  for (const x of list) for (const sig of new Set(pick(x))) counts[sig] = (counts[sig] || 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort().map(([k, v]) => [k, Number((v / n).toFixed(3))]));
}

/** The most common values (at most 8), as {value: share}. */
function top(values) {
  const n = values.length, counts = new Map();
  for (const v of values) counts.set(String(v), (counts.get(String(v)) || 0) + 1);
  return Object.fromEntries([...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 8).map(([k, c]) => [k, Number((c / n).toFixed(3))]));
}
const hex = (v) => (v === null || v === undefined ? "none" : "0x" + (v >>> 0).toString(16).toUpperCase());

export function stats(scenes, plugin) {
  const t = scenes.filter(hasTimer);
  const timers = t.flatMap((s) => s.actions.filter((a) => a.type === 2).map((a) => ({ a, s })));
  const phases = t.flatMap((s) => s.phases), actors = t.flatMap((s) => s.actors);
  const alidKind = ({ a, s }) => (a.alid === null ? "none" : a.alid === -1 ? "-1" : s.actors.some((x) => x.alid === a.alid) ? "a scene actor" : "other");
  return {
    format: "sktr-wp201-scene-stats/2", plugin, scenes: scenes.length, timerOnly: scenes.filter(isTimerOnly).length,
    timerScenes: t.length, timerActions: timers.length, phases: phases.length, actors: actors.length,
    sceneLevel: share(t, (s) => s.scene.filter((x) => x !== "EDID")),
    phaseLevel: share(phases, (p) => p.sigs),
    actorLevel: share(actors, (a) => a.sigs),
    timerActionLevel: share(timers, ({ a }) => a.sigs),
    values: {
      timerAlid: top(timers.map(alidKind)), timerFnam: top(timers.map(({ a }) => hex(a.fnam))),
      phaseWnam: top(phases.map((p) => (p.wnam === null ? "none" : p.wnam))), actorLnam: top(actors.map((a) => hex(a.lnam))),
      actorDnam: top(actors.map((a) => hex(a.dnam))), sceneFnam: top(t.map((s) => hex(s.fnam))),
      actorsPerScene: top(t.map((s) => s.actors.length)),
    },
    examples: t.slice(0, 5).map(line),
  };
}

/** Our scenes against the vanilla stats: {missing, extra, facts}. */
export function compare(ours, v) {
  const missing = new Set(), extra = new Set(), facts = [];
  const levels = [["scene", v.sceneLevel, (s) => [s.scene.filter((x) => x !== "EDID")]], ["phase", v.phaseLevel, (s) => s.phases.map((p) => p.sigs)],
    ["actor", v.actorLevel, (s) => s.actors.map((a) => a.sigs)], ["action", v.timerActionLevel, (s) => s.actions.map((a) => a.sigs)]];
  for (const s of ours) {
    for (const [lvl, shares, pick] of levels) {
      const items = pick(s);
      if (!items.length && Object.values(shares || {}).some((r) => r >= 0.9)) missing.add(`${lvl}:(none)`);
      for (const it of items) {
        const have = new Set(it);
        for (const [sig, r] of Object.entries(shares || {})) if (r >= 0.9 && !have.has(sig)) missing.add(`${lvl}:${sig}`);
        for (const sig of have) if (!((shares || {})[sig] > 0)) extra.add(`${lvl}:${sig}`);
      }
    }
  }
  const s0 = ours[0], vv = v.values || {};
  if (s0) {
    const a0 = s0.actions[0] || {}, p0 = s0.phases[0] || {}, c0 = s0.actors[0] || {};
    const kind = a0.alid === null || a0.alid === undefined ? "none" : a0.alid === -1 ? "-1" : s0.actors.some((x) => x.alid === a0.alid) ? "a scene actor" : "other";
    facts.push(`VALUE timerAlid ours=${kind} vanilla=${JSON.stringify(vv.timerAlid || {})}`);
    facts.push(`VALUE timerFnam ours=${hex(a0.fnam)} vanilla=${JSON.stringify(vv.timerFnam || {})}`);
    facts.push(`VALUE phaseWnam ours=${p0.wnam ?? "none"} vanilla=${JSON.stringify(vv.phaseWnam || {})}`);
    facts.push(`VALUE actorLnam ours=${hex(c0.lnam)} vanilla=${JSON.stringify(vv.actorLnam || {})}`);
    facts.push(`VALUE actorDnam ours=${hex(c0.dnam)} vanilla=${JSON.stringify(vv.actorDnam || {})}`);
    facts.push(`VALUE sceneFnam ours=${hex(s0.fnam)} vanilla=${JSON.stringify(vv.sceneFnam || {})}`);
    facts.push(`VALUE actorsPerScene ours=${s0.actors.length} vanilla=${JSON.stringify(vv.actorsPerScene || {})}`);
  }
  return { missing: [...missing].sort(), extra: [...extra].sort(), facts };
}

function line(s) {
  return `SCEN ${s.edid} formid=${s.formId.toString(16).toUpperCase().padStart(8, "0")} actors=${s.actors.length} actions=${s.actions.map((a) => a.type).join(",") || "-"} | ${s.sigs.join(" ")}`;
}

// ------------------------------------------------------------------ byte fixtures
const sub = (sig, data) => { const b = Buffer.alloc(6 + data.length); b.write(sig, 0, "latin1"); b.writeUInt16LE(data.length, 4); data.copy(b, 6); return b; };
const U32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0); return b; };
const I32 = (v) => { const b = Buffer.alloc(4); b.writeInt32LE(v); return b; };
const U16 = (v) => { const b = Buffer.alloc(2); b.writeUInt16LE(v); return b; };
const F32 = (v) => { const b = Buffer.alloc(4); b.writeFloatLE(v); return b; };
const Z = (s) => Buffer.from(s + "\0", "latin1");
const E = Buffer.alloc(0);

/** A scene's subrecords. shape: "ours" (the generator since b22: actor, WNAM, timer ALID + FNAM), "b22" (timer-only),
 *  "vanilla" (a vanilla-like timer scene: as ours plus a scene-level XNAM; alid sets the timer's ALID). */
function sceneSubs(edid, shape, questFid, { alid = 2, actorAlid = 2 } = {}) {
  const ours = shape !== "b22";
  const parts = [sub("EDID", Z(edid)), sub("FNAM", U32(0)), sub("HNAM", E), sub("NAM0", Z("Hold")), sub("NEXT", E), sub("NEXT", E)];
  if (ours) parts.push(sub("WNAM", U32(350)));
  parts.push(sub("HNAM", E));
  if (ours) parts.push(sub("ALID", I32(actorAlid)), sub("LNAM", U32(0)), sub("DNAM", U32(0x55)));
  parts.push(sub("ANAM", U16(2)), sub("NAM0", Z("Hold")));
  if (ours) parts.push(sub("ALID", I32(alid)));
  parts.push(sub("INAM", U32(1)));
  if (ours) parts.push(sub("FNAM", U32(0)));
  parts.push(sub("SNAM", U32(0)), sub("ENAM", U32(0)), sub("SNAM", F32(3600)), sub("TNAM", F32(3600)), sub("ANAM", E), sub("PNAM", U32(questFid)), sub("INAM", U32(1)));
  if (shape === "vanilla") parts.push(sub("XNAM", U32(7)));
  return Buffer.concat(parts);
}

/** A plugin: one QUST (alias IDs 0 and 2) whose child group holds the given scenes. */
function pluginBytes(sceneDatas, compress) {
  const QF = 0x01000800;
  const recs = sceneDatas.map((data, i) => {
    let d = data, flags = 0;
    if (compress) { d = Buffer.concat([U32(data.length), zlib.deflateSync(data)]); flags = COMPRESSED; }
    const rec = Buffer.alloc(24); rec.write("SCEN", 0, "latin1"); rec.writeUInt32LE(d.length, 4); rec.writeUInt32LE(flags, 8); rec.writeUInt32LE(QF + 1 + i, 12);
    return Buffer.concat([rec, d]);
  });
  const scen = Buffer.concat(recs);
  const child = Buffer.alloc(24); child.write("GRUP", 0, "latin1"); child.writeUInt32LE(24 + scen.length, 4); child.writeUInt32LE(QF, 8); child.writeInt32LE(10, 12);
  const qdata = Buffer.concat([sub("EDID", Z("SkTr_Fixture_Q")), sub("ANAM", U32(3)), sub("ALST", U32(0)), sub("ALID", Z("Hold")), sub("ALED", E),
    sub("ALST", U32(2)), sub("ALID", Z("Actor")), sub("ALED", E)]);
  const qrec = Buffer.alloc(24); qrec.write("QUST", 0, "latin1"); qrec.writeUInt32LE(qdata.length, 4); qrec.writeUInt32LE(QF, 12);
  const inner = Buffer.concat([qrec, qdata, child, scen]);
  const topg = Buffer.alloc(24); topg.write("GRUP", 0, "latin1"); topg.writeUInt32LE(24 + inner.length, 4); topg.write("QUST", 8, "latin1"); topg.writeInt32LE(0, 12);
  const tes4 = Buffer.alloc(24); tes4.write("TES4", 0, "latin1");
  return Buffer.concat([tes4, topg, inner]);
}

function selfTest() {
  const QF = 0x01000800;
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "wp201-scen-"));
  const fails = [];
  let cases = 0;
  const read = (name, datas, compress = false) => { const f = path.join(dir, name); fs.writeFileSync(f, pluginBytes(datas, compress)); return readScenes(f); };
  try {
    const want = "FNAM HNAM NAM0 NEXT NEXT WNAM HNAM ALID LNAM DNAM ANAM:2 NAM0 ALID INAM FNAM SNAM ENAM SNAM TNAM ANAM: PNAM INAM";
    for (const c of [false, true]) {
      cases++;
      const sc = read(`ours${c ? "z" : ""}.esm`, [sceneSubs("SkTr_Fixture_Scene", "ours", QF)], c);
      const got = sc.length === 1 ? sc[0].sigs.filter((x) => x !== "EDID").join(" ") : `${sc.length} scenes`;
      if (got !== want) fails.push(`${c ? "compressed" : "plain"}: ${got}`);
      else {
        const p = shapeProblems(sc[0], sc.questAliases);
        if (p.length) fails.push(`the vanilla-shaped fixture is flagged: ${p.join("; ")}`);
        if (sc[0].phases[0].wnam !== 350 || sc[0].actions[0].alid !== 2 || sc[0].actions[0].fnam !== 0 || sc[0].actors[0].dnam !== 0x55) fails.push("fixture values misread");
      }
    }
    // controls: the b22 shape, an action bound to no actor, an actor that is no alias of its quest
    cases++;
    const b22 = read("b22.esm", [sceneSubs("SkTr_Fixture_B22", "b22", QF)]);
    const pb = shapeProblems(b22[0], b22.questAliases);
    for (const w of ["no actor", "a timer action without ALID", "a timer action without FNAM", "a phase without WNAM"]) if (!pb.includes(w)) fails.push(`b22 shape not flagged: ${w}`);
    if (!isTimerOnly(b22[0])) fails.push("the b22 fixture is not seen as timer-only");
    cases++;
    const stray = read("stray.esm", [sceneSubs("SkTr_Fixture_Stray", "ours", QF, { alid: 0 })]);
    if (!shapeProblems(stray[0], stray.questAliases).some((x) => x.includes("is not a scene actor"))) fails.push("a timer ALID that is no scene actor is not flagged");
    cases++;
    const noAlias = read("noalias.esm", [sceneSubs("SkTr_Fixture_NoAlias", "ours", QF, { alid: 5, actorAlid: 5 })]);
    if (!shapeProblems(noAlias[0], noAlias.questAliases).some((x) => x.includes("not an alias of its quest"))) fails.push("an actor that is no quest alias is not flagged");
    // stats and compare: three vanilla-like timer scenes (one with ALID -1) and one b22-shaped scene
    cases++;
    const van = read("van.esm", [sceneSubs("V1", "vanilla", QF), sceneSubs("V2", "vanilla", QF), sceneSubs("V3", "vanilla", QF, { alid: -1 }), sceneSubs("V4", "b22", QF)]);
    const st = stats(van, "fixture");
    if (st.timerScenes !== 4 || st.timerOnly !== 1 || st.timerActions !== 4) fails.push(`stats counts ${st.timerScenes}/${st.timerOnly}/${st.timerActions}`);
    if (st.timerActionLevel.ALID !== 0.75 || st.phaseLevel.WNAM !== 0.75 || st.values.timerAlid["a scene actor"] !== 0.5) fails.push("stats shares misread");
    const ours = read("ours2.esm", [sceneSubs("SkTr_Fixture_Scene", "ours", QF)]);
    const st90 = { ...st, sceneLevel: { ...st.sceneLevel, XNAM: 1 }, timerActionLevel: { ...st.timerActionLevel, ALID: 1, FNAM: 1 }, phaseLevel: { ...st.phaseLevel, WNAM: 1 } };
    const cm = compare(ours, st90);
    if (cm.missing.join(",") !== "scene:XNAM" || cm.extra.length) fails.push(`compare ours: missing=${cm.missing} extra=${cm.extra}`);
    cases++;
    const cb = compare(b22, st90);
    for (const w of ["action:ALID", "action:FNAM", "phase:WNAM", "actor:(none)"]) if (!cb.missing.includes(w)) fails.push(`compare b22: ${w} not missing (${cb.missing})`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(`SCENE LAYOUT SELF-TEST OK cases=${cases}`);
}

function main() {
  if (has("--fixture")) return selfTest();
  const plugin = opt("--plugin");
  if (!plugin) { console.error("FAIL: --plugin <file>"); process.exit(2); }
  const scenes = readScenes(path.resolve(plugin));
  if (has("--stats")) {
    const st = stats(scenes, path.basename(plugin));
    const o = opt("--out");
    if (o) fs.writeFileSync(path.resolve(o), JSON.stringify(st, null, 1) + "\n");
    if (!st.timerScenes) { console.error(`FAIL no scene with a timer action among ${scenes.length} scenes`); process.exit(1); }
    console.log(`SCENE STATS RECORDED scenes=${st.scenes} timerScenes=${st.timerScenes} timerActions=${st.timerActions}`);
    return;
  }
  if (opt("--compare")) {
    const v = JSON.parse(fs.readFileSync(path.resolve(opt("--compare")), "utf8"));
    if (!scenes.length) { say("FAIL no SCEN record in " + plugin); write(); process.exit(1); }
    if (v.format !== "sktr-wp201-scene-stats/2" || !v.timerScenes) { say(`FAIL ${opt("--compare")} is not vanilla stats of format 2 with timer scenes (re-run --stats)`); write(); process.exit(1); }
    for (const s of scenes) say(line(s));
    const c = compare(scenes, v);
    for (const f of c.facts) say(f);
    const tail = `scenes=${scenes.length} vanillaTimerScenes=${v.timerScenes} missing=${c.missing.join(",") || "none"} extra=${c.extra.join(",") || "none"}`;
    if (c.missing.length || c.extra.length) { say(`FAIL SCENE LAYOUT DIFFERS ${tail}`); write(); process.exit(1); }
    say(`SCENE LAYOUT MATCHED ${tail}`);
    return write();
  }
  for (const s of scenes) say(line(s));
  const fails = [];
  const shaFile = opt("--expect-sha256-file");
  if (shaFile) {
    const want = fs.readFileSync(path.resolve(shaFile), "utf8").trim().split(/\s+/)[0];
    const got = crypto.createHash("sha256").update(fs.readFileSync(path.resolve(plugin))).digest("hex");
    if (got !== want) fails.push(`the plugin hashes to ${got}, not the recorded ${want}`);
  }
  const min = Number(opt("--min-scenes", "0"));
  if (scenes.length < min) fails.push(`${scenes.length} scenes, expected at least ${min}`);
  if (has("--timer-only")) for (const s of scenes) if (!isTimerOnly(s)) fails.push(`${s.edid} is not a timer-only scene`);
  if (has("--vanilla-shaped")) for (const s of scenes) for (const p of shapeProblems(s, scenes.questAliases)) fails.push(`${s.edid}: ${p}`);
  for (const f of fails) say("FAIL " + f);
  write();
  if (fails.length) process.exit(1);
  say(has("--vanilla-shaped") ? `SCENES VANILLA-SHAPED count=${scenes.length}` : `SCENES LISTED count=${scenes.length}`);
  write();
}
main();
