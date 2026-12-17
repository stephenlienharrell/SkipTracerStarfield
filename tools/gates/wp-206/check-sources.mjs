#!/usr/bin/env node
// WP-206 leaf-wp-206.1 (network, cloud only): re-reads the upstream sources the finding rests on and checks the facts
// docs/parts/WP-206/bor-run.md (background) cites from them.
//   Mutagen.Bethesda.Starfield at tag 0.54.4 (the pinned generator version, tools/records/records.config.json):
//     Quest.xml: QuestReferenceAlias has ALFG (UInt32) and VTCK (VoiceTypes) fields, QuestLocationAlias ALFG;
//     Quest.cs: WriteBinaryAliasParseCustom writes ANAM = max alias ID + 1 and an empty ALED after each alias;
//     QuestReferenceAlias_Generated.cs: ALFG is a nullable UInt32 written by WriteNullable, VoiceTypes a
//       FormLinkNullable written with the VTCK header (so neither is written unless set);
//   xEdit (TES5Edit dev-4.1.6) Core/wbDefinitionsSF1.pas: Reference Alias VTCK 'Voice Types' .SetRequired and
//     ALFG 'Orbit Altitude Mult' a float, both in the reference and the location alias.
// Prints SOURCES CONFIRM ALFG VTCK files=4.
const MUT = "https://raw.githubusercontent.com/Mutagen-Modding/Mutagen/" +
  JSON.parse((await import("node:fs")).readFileSync(new URL("../../records/records.config.json", import.meta.url), "utf8")).mutagen +
  "/Mutagen.Bethesda.Starfield/Records/Major%20Records/";
const XE = "https://raw.githubusercontent.com/TES5Edit/TES5Edit/dev-4.1.6/Core/wbDefinitionsSF1.pas";
const fails = [];
async function get(u) {
  for (let k = 0; k < 4; k++) {
    try { const r = await fetch(u); if (r.ok) return await r.text(); fails.push(`${u}: HTTP ${r.status}`); return ""; }
    catch (e) { if (k === 3) { fails.push(`${u}: ${e.message}`); return ""; } await new Promise((s) => setTimeout(s, 1000 * 2 ** k)); }
  }
  return "";
}
const [xml, cs, gen, xe] = await Promise.all([get(MUT + "Quest.xml"), get(MUT + "Quest.cs"), get(MUT + "QuestReferenceAlias_Generated.cs"), get(XE)]);
const need = (ok, what) => { if (!ok) fails.push(what); };
const refObj = (xml.split('<Object name="QuestReferenceAlias"')[1] || "").split("</Object>")[0];
const locObj = (xml.split('<Object name="QuestLocationAlias"')[1] || "").split("</Object>")[0];
need(/<UInt32 name="ALFG" recordType="ALFG"/.test(refObj), "Quest.xml: QuestReferenceAlias ALFG UInt32");
need(/name="VoiceTypes" recordType="VTCK"/.test(refObj), "Quest.xml: QuestReferenceAlias VoiceTypes VTCK");
need(/name="ALFG" recordType="ALFG"/.test(locObj), "Quest.xml: QuestLocationAlias ALFG");
const w = (cs.split("WriteBinaryAliasParseCustom")[1] || "").split("WriteSubgroupsLogic")[0];
need(/RecordTypes\.ANAM/.test(w) && /writer\.Write\(max \+ 1\)/.test(w), "Quest.cs: ANAM = max + 1");
need(/HeaderExport\.Subrecord\(writer, RecordTypes\.ALED\)\) \{ \}/.test(w), "Quest.cs: empty ALED after each alias");
need(/public UInt32\? ALFG \{ get; set; \}/.test(gen), "generated: UInt32? ALFG");
need(/WriteNullable\(\s*writer: writer,\s*item: item\.ALFG,/.test(gen), "generated: ALFG written by WriteNullable");
need(/FormLinkNullable<IAliasVoiceTypeGetter>/.test(gen) && /RecordTypes\.VTCK\)/.test(gen), "generated: VoiceTypes FormLinkNullable, VTCK header");
const xRef = (xe.split("var lReferenceAlias :=")[1] || "").split("var lLocationAlias :=")[0];
const xLoc = (xe.split("var lLocationAlias :=")[1] || "").split("var lRefCollectionAlias :=")[0];
need(/wbFormIDCk\(VTCK, 'Voice Types', \[[^\]]*\]\)\.SetRequired/.test(xRef), "xEdit: Reference Alias VTCK SetRequired");
need(/wbFloat\(ALFG, 'Orbit Altitude Mult'\)/.test(xRef) && /wbFloat\(ALFG, 'Orbit Altitude Mult'\)/.test(xLoc), "xEdit: ALFG float in reference and location alias");
need(/wbEmpty\(ALED, 'Alias End Marker'\)\.SetRequired/.test(xRef), "xEdit: ALED required");
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log("SOURCES CONFIRM ALFG VTCK files=4");
