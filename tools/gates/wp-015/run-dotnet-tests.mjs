#!/usr/bin/env node
// WP-015: builds the ship tool and runs its xunit tests (tools/gates/wp-015/ships.Tests; in-memory, no game files)
// with the .NET 10 SDK, and reads the results from a TRX file (every [Fact] by name, so a skipped or missing test
// counts as not passed).
//   default     the real sources: every one of the eighteen facts must pass -> DOTNET SHIPS TESTS PASSED facts=18
//   --mutant    positive control: a temp copy of the tool with the link remap in ShipCopier.cs taken out
//               (rec.RemapLinks(map) deleted) must make CopyOwnsChildlessBlueprintCellsAndRemapsTheShipLinks and (b26)
//               FullCellCopyKeepsEveryChildUnderNewKeysAndRemapsInnerLinks and (b27) DefaultCopyKeepsFullCellsAndCopiesTheTemplateLocation fail
//               -> DOTNET SHIPS MUTANT FLAGGED failed=<required> also=<other failed facts or ->
// Needs dotnet on PATH (or DOTNET_ROOT); the first restore downloads the pinned NuGet packages.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { HERE } from "./lib.mjs";

// b23: childless blueprint cells (the WP-016 design PROVEN on bor b22) and the landing marker picked by size.
const FACTS = [
  "CopyOwnsChildlessBlueprintCellsAndRemapsTheShipLinks", "CellCopyClearsItsLinksOutsideTheAllowedMasters",
  "WithoutTheCellTheLinkAndItsMasterStay", "StaleLinkCheckFindsAMissedRemap",
  "AllocatorRefusesToLeaveTheBlock", "WrittenPluginIsAMediumMasterOnStarfieldOnlyAndTakesTheBlueprintFlag", "ModePluginHoldsOneGlobalAndNoMasters",
  "LandingMarkerIsPickedBySizeFromTheConfigList",
  // b24: the pilot variant and the diff of each written copy against its vanilla source
  "WrittenCopyDiffersFromVanillaOnlyInTheNameAndTheCaptainOnlyInNameAndScripts", "DiffNamesAChangedWeaponBindingAndAnUnmappedPilot",
  "VanillaPilotVariantKeepsTheVanillaPilotLink", "PilotVariantIsBuiltOnlyWithThePlanOptionAndTheBuildReportsTheDiff",
  // b26: dev-only full-cell copies (the blueprint cells keep their refs, navmeshes and snap links under new keys)
  "FullCellCopyKeepsEveryChildUnderNewKeysAndRemapsInnerLinks", "ExteriorOnlyCopyKeepsTheExteriorChildrenAndClearsLinksIntoTheChildlessInterior",
  "FullCellVariantsAreBuiltOnlyWithThePlanOptionIntoTheirOwnPlugin",
  // b27 (D235): full copies are the default (template locations copied, external links classified, per-ship ID ranges)
  "DefaultCopyKeepsFullCellsAndCopiesTheTemplateLocation", "ExternalLinksAreClassifiedByTargetType",
  "ShipsTakeIdsFromTheirPlanRangesAndChildlessIsOnlyExplicit",
];
const MUTANT_MUST_FAIL = ["CopyOwnsChildlessBlueprintCellsAndRemapsTheShipLinks", "FullCellCopyKeepsEveryChildUnderNewKeysAndRemapsInnerLinks",
  "DefaultCopyKeepsFullCellsAndCopiesTheTemplateLocation"];

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (["bin", "obj", "out", "TestResults"].includes(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

function run(root) {
  const res = fs.mkdtempSync(path.join(os.tmpdir(), "wp015-trx-"));
  const dotnet = process.env.DOTNET_ROOT ? path.join(process.env.DOTNET_ROOT, process.platform === "win32" ? "dotnet.exe" : "dotnet") : "dotnet";
  const r = spawnSync(dotnet, ["test", path.join(root, "ships.Tests"), "--logger", "trx;LogFileName=wp015.trx", "--results-directory", res, "-nologo"],
    { encoding: "utf8", timeout: 900_000, env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: "1", DOTNET_NOLOGO: "1" } });
  const trx = path.join(res, "wp015.trx");
  const outcomes = {};
  if (fs.existsSync(trx)) {
    for (const m of fs.readFileSync(trx, "utf8").matchAll(/<UnitTestResult [^>]*testName="([^"]+)"[^>]*outcome="(\w+)"/g)) outcomes[m[1].split(".").pop()] = m[2];
  }
  fs.rmSync(res, { recursive: true, force: true });
  return { status: r.status, outcomes, tail: ((r.stdout || "") + (r.stderr || "")).split("\n").slice(-15).join("\n") };
}

const argv = process.argv.slice(2);
if (argv.includes("--mutant")) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp015-mutant-"));
  copyDir(path.join(HERE, "ships"), path.join(tmp, "ships"));
  copyDir(path.join(HERE, "ships.Tests"), path.join(tmp, "ships.Tests"));
  const f = path.join(tmp, "ships", "ShipCopier.cs");
  const src = fs.readFileSync(f, "utf8");
  if (!src.includes("rec.RemapLinks(map);")) { console.error("FAIL control: rec.RemapLinks(map); is not in ShipCopier.cs (stale control)"); process.exit(1); }
  fs.writeFileSync(f, src.replace("rec.RemapLinks(map);", "{ /* mutant: no remap */ }"));
  const r = run(tmp);
  fs.rmSync(tmp, { recursive: true, force: true });
  const failed = Object.entries(r.outcomes).filter(([, o]) => o !== "Passed").map(([n]) => n);
  if (!Object.keys(r.outcomes).length) { console.error("FAIL control: the mutant did not build or run\n" + r.tail); process.exit(1); }
  const missed = MUTANT_MUST_FAIL.filter((n) => !failed.includes(n));
  if (missed.length) { console.error(`FAIL control: the mutant passed ${missed.join(",")}`); process.exit(1); }
  // the required names first, in a fixed order, so the EXPECT does not depend on TRX order; other facts the mutant
  // also breaks (the written plugin then keeps the blueprint master) are listed after "also="
  const also = failed.filter((n) => !MUTANT_MUST_FAIL.includes(n));
  console.log(`DOTNET SHIPS MUTANT FLAGGED failed=${MUTANT_MUST_FAIL.join(",")} also=${also.join(",") || "-"}`);
  process.exit(0);
}
const r = run(HERE);
const bad = FACTS.filter((n) => r.outcomes[n] !== "Passed");
const extra = Object.keys(r.outcomes).filter((n) => !FACTS.includes(n));
for (const n of FACTS) console.log(`${(r.outcomes[n] || "Missing").padEnd(8)} ${n}`);
if (r.status !== 0 || bad.length) { console.error(`FAIL dotnet test exit ${r.status}; not passed: ${bad.join(",") || "-"}\n${r.tail}`); process.exit(1); }
console.log(`DOTNET SHIPS TESTS PASSED facts=${FACTS.length}${extra.length ? " extra=" + extra.join(",") : ""}`);
