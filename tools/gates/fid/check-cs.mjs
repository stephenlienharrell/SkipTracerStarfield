#!/usr/bin/env node
// leaf-fid.1: the C# half of the FID change, read statically (the .NET SDK cannot run in the cloud; the PC runs the
// xunit tests, leaf-fid.2 B1). Checks:
//  - MediumEncoding.cs reaches Mutagen's SeparatedMasterPackage._starfieldMasters as a non-public static field, adds
//    the ModKey under a lock, and fails with E_MUTAGEN_MEDIUM if the field is missing (docs/parts/FID/research.md F3);
//  - Program.cs has the "esm" command, and Io.WriteMediumMaster refuses names other than Name.esp -> Name.esm
//    (E_CONVERT_NAME), a work file that already has header flags (E_FLAGS) and own IDs above FFFF (E_RANGE), then sets
//    IsMaster and IsMediumMaster and registers the mod BEFORE BeginWrite, and writes with NoModKeySync in both the
//    data-folder and the known-masters branch;
//  - the csproj still pins Mutagen.Bethesda.Starfield [0.54.4] (the version whose source was read);
//  - MediumEncodingTests.cs holds the named facts, and both test classes share one xunit collection (static state).
// Positive controls (always run): the same checks on in-memory copies with one fault each must flag it.
// Prints CS FID OK facts=<n>.
import { readText, fromRoot, finish } from "../wp-007/lib.mjs";

const rec = (p) => readText(fromRoot("tools/records/" + p));
const files = {
  enc: rec("SkTrRecords/MediumEncoding.cs"),
  prog: rec("SkTrRecords/Program.cs"),
  proj: rec("SkTrRecords/SkTrRecords.csproj"),
  tests: rec("SkTrRecords.Tests/MediumEncodingTests.cs"),
  rt: rec("SkTrRecords.Tests/RoundTripTests.cs"),
};
const FACTS = ["MutagenStillHasTheMediumListField", "OwnRecordHeadersAreFd01InTheEsmAnd01InTheWorkFile", "FormIdLabelledGroupsAreReencodedToo",
  "OnlyFlagsAndOwnFormIdsChange", "EsmReadsBackEqualToThePlan", "WritingTheEsmTwiceGivesIdenticalBytes",
  "WithoutRegistrationMutagenWritesTheFullStyle", "OwnObjectIdAboveFfffIsRefused", "NameRuleAndPlainWorkFileAreEnforced"];

function method(text, name) {
  const i = text.indexOf(name);
  if (i < 0) return "";
  const open = text.indexOf("{", i);
  let depth = 0;
  for (let j = open; j < text.length; j++) {
    if (text[j] === "{") depth++;
    else if (text[j] === "}" && --depth === 0) return text.slice(open, j + 1);
  }
  return "";
}

function problems(f) {
  const out = [];
  if (!/GetField\(FieldName,\s*BindingFlags\.NonPublic\s*\|\s*BindingFlags\.Static\)/.test(f.enc)) out.push("MediumEncoding: no non-public static GetField(FieldName)");
  if (!/FieldName = "_starfieldMasters"/.test(f.enc)) out.push("MediumEncoding: field name is not _starfieldMasters");
  if (!/typeof\(SeparatedMasterPackage\)/.test(f.enc)) out.push("MediumEncoding: not on SeparatedMasterPackage");
  if (!/is not HashSet<ModKey>[\s\S]{0,40}throw new InvalidOperationException\(\s*\$?"E_MUTAGEN_MEDIUM/.test(f.enc)) out.push("MediumEncoding: a missing field does not throw E_MUTAGEN_MEDIUM");
  if (!/lock \(Gate\) List\(\)\.Add\(modKey\)/.test(f.enc)) out.push("MediumEncoding: Register does not add under the lock");
  if (!/case "esm":[\s\S]{0,400}Io\.WriteMediumMaster\(inPath, outPath, plan, data\)/.test(f.prog)) out.push("Program: no esm command calling Io.WriteMediumMaster");
  const w = method(f.prog, "public static MediumReport WriteMediumMaster(");
  if (!w) out.push("Program: no WriteMediumMaster");
  else {
    const at = (re) => { const m = re.exec(w); return m ? m.index : -1; };
    const iName = at(/E_CONVERT_NAME/), iRead = at(/ReadMutable\(/), iFlags = at(/E_FLAGS/), iRange = at(/E_RANGE/),
      iMaster = at(/mod\.IsMaster = true;/), iMedium = at(/mod\.IsMediumMaster = true;/), iReg = at(/MediumEncoding\.Register\(mod\.ModKey\);/),
      iBegin = at(/mod\.BeginWrite/);
    if ([iName, iRead, iFlags, iRange, iMaster, iMedium, iReg, iBegin].some((x) => x < 0)) out.push("WriteMediumMaster: a step is missing (name rule, read, flags rule, range rule, IsMaster, IsMediumMaster, Register, BeginWrite)");
    else if (!(iName < iRead && iRead < iFlags && iFlags < iRange && iRange < iMaster && iMaster < iReg && iMedium < iReg && iReg < iBegin)) out.push("WriteMediumMaster: the steps are out of order (Register must come after the flags and before BeginWrite)");
    if ((w.match(/\.NoModKeySync\(\)\.Write\(\)/g) || []).length !== 2) out.push("WriteMediumMaster: NoModKeySync().Write() not in both branches");
    if (!/r\.FormKey\.ID > 0xFFFF/.test(w)) out.push("WriteMediumMaster: no own-ID range test");
  }
  if (!/\.Mutable\(\)\.Construct\(\)/.test(method(f.prog, "public static StarfieldMod ReadMutable("))) out.push("ReadMutable: not a mutable read");
  if (!/Include="Mutagen\.Bethesda\.Starfield" Version="\[0\.54\.4\]"/.test(f.proj)) out.push("csproj: Mutagen.Bethesda.Starfield is not pinned to [0.54.4]");
  for (const name of FACTS)
    if (!new RegExp("\\[Fact\\]\\s*public void " + name + "\\(").test(f.tests)) out.push("MediumEncodingTests: no fact " + name);
  if (!/\[Collection\(MutagenStaticState\.Name\)\]\s*public class MediumEncodingTests/.test(f.tests)) out.push("MediumEncodingTests: not in the shared collection");
  if (!/\[Collection\(MutagenStaticState\.Name\)\]\s*public class RoundTripTests/.test(f.rt)) out.push("RoundTripTests: not in the shared collection");
  return out;
}

const failures = problems(files);
const controls = [
  ["Register after BeginWrite", { prog: files.prog.replace("        MediumEncoding.Register(mod.ModKey);\n", "").replace("        var masters = PlanMasters(plan);\n        if (data != null) choice.WithDataFolder(data).WithExtraIncludedMasters(masters).NoModKeySync()", "        MediumEncoding.Register(mod.ModKey);\n        var masters = PlanMasters(plan);\n        if (data != null) choice.WithDataFolder(data).WithExtraIncludedMasters(masters).NoModKeySync()") }, "out of order"],
  ["no Register", { prog: files.prog.replace("MediumEncoding.Register(mod.ModKey);", "") }, "a step is missing"],
  ["one branch without NoModKeySync", { prog: files.prog.replace("WithKnownMasters(KnownMasters(plan)).WithExtraIncludedMasters(masters).NoModKeySync().Write()", "WithKnownMasters(KnownMasters(plan)).WithExtraIncludedMasters(masters).Write()") }, "both branches"],
  ["wrong field", { enc: files.enc.replace('"_starfieldMasters"', '"_mediumMasters"') }, "not _starfieldMasters"],
  ["unpinned Mutagen", { proj: files.proj.replace("[0.54.4]", "0.55.0") }, "pinned"],
  ["a fact missing", { tests: files.tests.replace("public void OnlyFlagsAndOwnFormIdsChange(", "public void Renamed(") }, "OnlyFlagsAndOwnFormIdsChange"],
];
for (const [label, patch, needle] of controls) {
  const got = problems({ ...files, ...patch });
  if (!got.some((p) => p.includes(needle))) failures.push(`control "${label}" not flagged (${JSON.stringify(got)})`);
  else console.log(`control flagged: ${label}`);
}
const facts = (files.tests.match(/\[Fact\]/g) || []).length;
finish(failures, `CS FID OK facts=${facts}`);
