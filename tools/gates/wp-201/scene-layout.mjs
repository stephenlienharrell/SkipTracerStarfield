#!/usr/bin/env node
// WP-201: the subrecord layout of SCEN records, read straight from a plugin's bytes (no Mutagen, no xEdit). The
// generator learned to write timer-only scenes for the WP-201 test plugin (allowSceneProbe); WP-206 showed that a
// Mutagen-written layout can differ from vanilla in ways the game minds (ALFG/VTCK), so the bor run compares our scenes
// with the vanilla scenes of Starfield.esm (read-only) that have no actors and only timer actions.
//   --plugin <file> [--out <file>] [--expect-sha256-file <f>] [--min-scenes <n>] [--timer-only]
//                                            list every SCEN (and check the plugin's hash, count and kind): EditorID, FormID, subrecord signatures (ANAM shows its
//                                            action type: ANAM:2 = Timer, ANAM: = the closing ANAM)
//   --plugin <file> --stats [--out <file>]   Starfield.esm: how many scenes, how many timer-only scenes without actors,
//                                            and for those the share of scenes that hold each scene-level and
//                                            timer-action-level subrecord; prints SCENE STATS RECORDED scenes=<n> timerOnly=<n>
//   --plugin <ours> --compare <vanilla stats json> [--out <file>]  for each of our scenes, the subrecords that at least
//                                            90 % of the vanilla timer-only scenes hold and ours lacks, and the ones ours
//                                            holds that no vanilla timer-only scene holds; prints SCENE LAYOUT COMPARED
//                                            scenes=<n> missing=<list or none> extra=<list or none> (a record of facts:
//                                            the in-game session decides whether the scene plays)
//   --fixture   the built-in byte fixtures (a timer scene shaped as Mutagen 0.54.4 writes it inside a quest child group, compressed and
//               plain): prints SCENE LAYOUT SELF-TEST OK when they parse to the expected sequences.
// File format notes as in tools/gates/wp-206/layout-lib.mjs. A quest's child group (type 10) holds its scenes and
// dialogue; this walk reads SCEN records and skips everything else header by header.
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

/** Every SCEN record of the plugin: {edid, formId, sigs: ["FNAM", "ANAM:2", ...], scene: [...], actions: [[...]]} */
export function readScenes(file) {
  const fd = fs.openSync(file, "r");
  try {
    const size = fs.fstatSync(fd).size;
    const head = Buffer.alloc(24);
    fs.readSync(fd, head, 0, 24, 0);
    if (head.toString("latin1", 0, 4) !== "TES4") throw new Error(`${file}: not a plugin`);
    let p = 24 + head.readUInt32LE(4);
    const scenes = [];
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
    if (sig === "SCEN") {
      const flags = h.readUInt32LE(8), formId = h.readUInt32LE(12);
      const raw = Buffer.alloc(size);
      fs.readSync(fd, raw, 0, size, p + 24);
      scenes.push(describeScene(subrecords(recordData(flags, raw)), formId));
    }
    p += 24 + size;
  }
}

/** Splits a scene's subrecords into scene-level signatures and one list per action (ANAM type .. closing ANAM). */
export function describeScene(subs, formId) {
  const e = subs.find((s) => s.sig === "EDID");
  const sigs = [], scene = [], actions = [];
  let cur = null, actorCount = 0;
  for (const s of subs) {
    if (s.sig === "ANAM") {
      if (!cur && s.data.length >= 2) { cur = { type: s.data.readUInt16LE(0), sigs: [] }; sigs.push("ANAM:" + cur.type); continue; }
      if (cur && s.data.length === 0) { actions.push(cur); cur = null; sigs.push("ANAM:"); continue; }
    }
    sigs.push(s.sig);
    if (cur) cur.sigs.push(s.sig);
    else { scene.push(s.sig); if (s.sig === "ALID") actorCount++; }
  }
  if (cur) actions.push({ ...cur, unterminated: true });
  return { edid: e ? e.data.toString("latin1").replace(/\0+$/, "") : "", formId, sigs, scene, actions, actorCount };
}

const isTimerOnly = (s) => s.actions.length > 0 && s.actorCount === 0 && s.actions.every((a) => a.type === 2 && !a.unterminated);

function share(list, pick) {
  const n = list.length, counts = {};
  for (const x of list) for (const sig of new Set(pick(x))) counts[sig] = (counts[sig] || 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort().map(([k, v]) => [k, Number((v / n).toFixed(3))]));
}

function line(s) {
  return `SCEN ${s.edid} formid=${s.formId.toString(16).toUpperCase().padStart(8, "0")} actors=${s.actorCount} actions=${s.actions.map((a) => a.type).join(",") || "-"} | ${s.sigs.join(" ")}`;
}

function fixtureBytes(compress) {
  const sub = (sig, data) => { const b = Buffer.alloc(6 + data.length); b.write(sig, 0, "latin1"); b.writeUInt16LE(data.length, 4); data.copy(b, 6); return b; };
  const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; };
  const u16 = (v) => { const b = Buffer.alloc(2); b.writeUInt16LE(v); return b; };
  const f32 = (v) => { const b = Buffer.alloc(4); b.writeFloatLE(v); return b; };
  const z = (s) => Buffer.from(s + "\0", "latin1");
  let data = Buffer.concat([sub("EDID", z("SkTr_Fixture_Scene")), sub("FNAM", u32(0)), sub("HNAM", Buffer.alloc(0)), sub("NAM0", z("Hold")),
    sub("NEXT", Buffer.alloc(0)), sub("NEXT", Buffer.alloc(0)), sub("HNAM", Buffer.alloc(0)), sub("ANAM", u16(2)), sub("NAM0", z("Hold")), sub("INAM", u32(1)), sub("SNAM", u32(0)), sub("ENAM", u32(0)),
    sub("SNAM", f32(3600)), sub("TNAM", f32(3600)), sub("ANAM", Buffer.alloc(0)), sub("PNAM", u32(0x01000800)), sub("INAM", u32(1))]);
  let flags = 0;
  if (compress) { const zl = zlib.deflateSync(data); data = Buffer.concat([u32(data.length), zl]); flags = COMPRESSED; }
  const rec = Buffer.alloc(24); rec.write("SCEN", 0, "latin1"); rec.writeUInt32LE(data.length, 4); rec.writeUInt32LE(flags, 8); rec.writeUInt32LE(0x01000801, 12);
  const scen = Buffer.concat([rec, data]);
  const child = Buffer.alloc(24); child.write("GRUP", 0, "latin1"); child.writeUInt32LE(24 + scen.length, 4); child.writeUInt32LE(0x01000800, 8); child.writeInt32LE(10, 12);
  const qdata = sub("EDID", z("SkTr_Fixture_Q"));
  const qrec = Buffer.alloc(24); qrec.write("QUST", 0, "latin1"); qrec.writeUInt32LE(qdata.length, 4); qrec.writeUInt32LE(0x01000800, 12);
  const inner = Buffer.concat([qrec, qdata, child, scen]);
  const top = Buffer.alloc(24); top.write("GRUP", 0, "latin1"); top.writeUInt32LE(24 + inner.length, 4); top.write("QUST", 8, "latin1"); top.writeInt32LE(0, 12);
  const tes4 = Buffer.alloc(24); tes4.write("TES4", 0, "latin1");
  return Buffer.concat([tes4, top, inner]);
}

function main() {
  if (has("--fixture")) {
    const want = "FNAM HNAM NAM0 NEXT NEXT HNAM ANAM:2 NAM0 INAM SNAM ENAM SNAM TNAM ANAM: PNAM INAM";
    const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "wp201-scen-"));
    const fails = [];
    for (const c of [false, true]) {
      const f = path.join(dir, `f${c ? "z" : ""}.esm`);
      fs.writeFileSync(f, fixtureBytes(c));
      const s = readScenes(f);
      const got = s.length === 1 ? s[0].sigs.filter((x) => x !== "EDID").join(" ") : `${s.length} scenes`;
      if (got !== want) fails.push(`${c ? "compressed" : "plain"}: ${got}`);
      if (s.length === 1 && !isTimerOnly(s[0])) fails.push("the fixture scene is not seen as timer-only");
    }
    fs.rmSync(dir, { recursive: true, force: true });
    if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
    console.log("SCENE LAYOUT SELF-TEST OK cases=2");
    return;
  }
  const plugin = opt("--plugin");
  if (!plugin) { console.error("FAIL: --plugin <file>"); process.exit(2); }
  const scenes = readScenes(path.resolve(plugin));
  if (has("--stats")) {
    const t = scenes.filter(isTimerOnly);
    const stats = { format: "sktr-wp201-scene-stats/1", plugin: path.basename(plugin), scenes: scenes.length, timerOnly: t.length,
      sceneLevel: share(t, (s) => s.scene.filter((x) => x !== "EDID")), timerActionLevel: share(t.flatMap((s) => s.actions), (a) => a.sigs),
      examples: t.slice(0, 5).map(line) };
    const o = opt("--out");
    if (o) fs.writeFileSync(path.resolve(o), JSON.stringify(stats, null, 1) + "\n");
    if (!t.length) { console.error(`FAIL no timer-only scene among ${scenes.length} scenes`); process.exit(1); }
    console.log(`SCENE STATS RECORDED scenes=${scenes.length} timerOnly=${t.length}`);
    return;
  }
  if (opt("--compare")) {
    const v = JSON.parse(fs.readFileSync(path.resolve(opt("--compare")), "utf8"));
    const ours = scenes;
    if (!ours.length) { say("FAIL no SCEN record in " + plugin); write(); process.exit(1); }
    const missing = new Set(), extra = new Set();
    for (const s of ours) {
      say(line(s));
      const sl = new Set(s.scene), al = new Set(s.actions.flatMap((a) => a.sigs));
      for (const [sig, r] of Object.entries(v.sceneLevel)) if (r >= 0.9 && !sl.has(sig)) missing.add("scene:" + sig);
      for (const [sig, r] of Object.entries(v.timerActionLevel)) if (r >= 0.9 && !al.has(sig)) missing.add("action:" + sig);
      for (const sig of sl) if (sig !== "EDID" && !(sig in v.sceneLevel)) extra.add("scene:" + sig);
      for (const sig of al) if (!(sig in v.timerActionLevel)) extra.add("action:" + sig);
    }
    say(`SCENE LAYOUT COMPARED scenes=${ours.length} vanillaTimerOnly=${v.timerOnly} missing=${[...missing].sort().join(",") || "none"} extra=${[...extra].sort().join(",") || "none"}`);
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
  for (const f of fails) say("FAIL " + f);
  write();
  if (fails.length) process.exit(1);
  say(`SCENES LISTED count=${scenes.length}`);
  write();
}
main();
