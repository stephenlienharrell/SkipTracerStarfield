// WP-206 cloud fixtures: tiny plugins written byte for byte the way Mutagen.Bethesda.Starfield 0.54.4 writes a quest's
// alias section (READ from the 0.54.4 sources: Quest.cs WriteBinaryAliasParseCustom writes ANAM = max alias ID + 1,
// then per alias its fields in Quest.xml order and an empty ALED; QuestReferenceAlias_Generated.cs writes ALFG and VTCK
// only when set). Generated into a temp folder at check time: no binary enters git.
//   b12        the WP-021 b12 encounter quest: 2 reference aliases, ALST ALID FNAM ALED each (no ALFG, no VTCK)
//   generator  the fixed generator's layout: 4 reference aliases (one with ALUA) + 1 location alias, ALFG and VTCK
//   vanillaish a compressed record, a collection alias head, ALTM after VTCK, and a quest child group (type 10,
//              its DIAL record must be skipped) before a second quest (shapes of Starfield.esm)
//   noVtck     4 reference aliases with ALFG, no VTCK;  noAlfg  4 with VTCK, no ALFG;  anamLate  ANAM after the aliases
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";

const sub = (sig, data = Buffer.alloc(0)) => { const h = Buffer.alloc(6); h.write(sig, 0, "latin1"); h.writeUInt16LE(data.length, 4); return Buffer.concat([h, data]); };
const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0); return b; };
const f32 = (v) => { const b = Buffer.alloc(4); b.writeFloatLE(v); return b; };
const zstr = (s) => Buffer.from(s + "\0", "latin1");

function record(sig, formId, subs, compress = false) {
  let data = Buffer.concat(subs), flags = 0;
  if (compress) { data = Buffer.concat([u32(data.length), zlib.deflateSync(data)]); flags = 0x00040000; }
  const h = Buffer.alloc(24);
  h.write(sig, 0, "latin1"); h.writeUInt32LE(data.length, 4); h.writeUInt32LE(flags, 8); h.writeUInt32LE(formId, 12);
  h.writeUInt16LE(575, 20);
  return Buffer.concat([h, data]);
}

function group(label, body, type = 0) {
  const h = Buffer.alloc(24);
  h.write("GRUP", 0, "latin1"); h.writeUInt32LE(24 + body.length, 4);
  if (typeof label === "number") h.writeUInt32LE(label, 8); else h.write(label, 8, "latin1");
  h.writeInt32LE(type, 12);
  return Buffer.concat([h, body]);
}

// A quest's child group (type 10, labelled with the quest's FormID) holding a dialogue topic, as in Starfield.esm.
const children = (formId) => group(formId, record("DIAL", formId + 1, [sub("EDID", zstr("ChildTopic")), sub("ALST", u32(0))]), 10);

function plugin(quests) {
  const tes4 = record("TES4", 0, [sub("HEDR", Buffer.concat([f32(0.96), u32(quests.length), u32(0x800)])), sub("CNAM", zstr("WP-206 fixture")),
    sub("MAST", zstr("Starfield.esm")), sub("DATA", Buffer.alloc(8))]);
  return Buffer.concat([tes4, group("QUST", Buffer.concat(quests))]);
}

// A Mutagen-order quest: EDID, FULL, DNAM, NEXT, then the alias part (ANAM + aliases), as in the b12 SF1Edit dump.
function quest(edid, formId, aliases, { compress = false, anamLate = false, anam } = {}) {
  const head = [sub("EDID", zstr(edid)), sub("FULL", zstr(edid)), sub("DNAM", Buffer.alloc(16)), sub("NEXT")];
  const max = Math.max(...aliases.map((a) => a.id));
  const anamSub = sub("ANAM", u32(anam ?? max + 1));
  const body = aliases.flatMap((a) => {
    const s = [];
    if (a.collection) s.push(sub("ALCS", u32(a.collection)), sub("ALMI", Buffer.from([1])));
    s.push(sub(a.kind === "location" ? "ALLS" : "ALST", u32(a.id)), sub("ALID", zstr(a.name)), sub("FNAM", u32(2)));
    if (a.alfg) s.push(sub("ALFG", f32(0)));
    if (a.alua) s.push(sub("ALUA", u32(a.alua)));
    if (a.vtck) s.push(sub("VTCK", u32(0)));
    if (a.altm) s.push(sub("ALTM", u32(a.altm)));
    s.push(sub("ALED"));
    return s;
  });
  const subs = anamLate ? [...head, ...body, anamSub] : [...head, anamSub, ...body];
  return record("QUST", formId, subs, compress);
}

const refs = (n, opt) => Array.from({ length: n }, (_, i) => ({ id: i, name: "Ref" + i, ...opt }));
const V = { alfg: true, vtck: true };

export const FIXTURES = {
  b12: () => plugin([quest("SkTr_Proto021_Enc", 0x01000804, [{ id: 0, name: "StandInVanillaBase" }, { id: 1, name: "ProbeSecondAlias" }])]),
  generator: () => plugin([quest("SkTr_Test_AliasVanilla", 0x01000f00, [
    { id: 0, name: "R0", ...V }, { id: 1, name: "R1", alua: 0x01000801, ...V }, { id: 2, name: "R2", ...V }, { id: 3, name: "R3", ...V },
    { id: 4, name: "L4", kind: "location", alfg: true }])]),
  vanillaish: () => plugin([quest("Fixture_VanillaShape", 0x00012345, [
    { id: 1, name: "Player", alua: 7, ...V }, { id: 0, name: "Slate", ...V }, { id: 4, name: "Loc", kind: "location", alfg: true },
    { id: 7, name: "Term", altm: 0x99, ...V }, { id: 9, name: "InCollection", collection: 8, ...V }], { compress: true, anam: 10 }),
    children(0x00012345), quest("Fixture_Second", 0x00012400, [{ id: 0, name: "Only", ...V }])]),
  noVtck: () => plugin([quest("SkTr_Test_Alias_noVtck", 0x01000f02, refs(4, { alfg: true }))]),
  noAlfg: () => plugin([quest("SkTr_Test_Alias_noAlfg", 0x01000f03, refs(4, { vtck: true }))]),
  anamLate: () => plugin([quest("SkTr_Test_AnamLate", 0x01000f04, refs(4, V), { anamLate: true })]),
};

export function writeFixture(name) {
  if (!FIXTURES[name]) throw new Error(`unknown fixture ${name} (${Object.keys(FIXTURES).join(", ")})`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wp206-fixture-"));
  const file = path.join(dir, name + ".esp");
  fs.writeFileSync(file, FIXTURES[name]());
  return file;
}
