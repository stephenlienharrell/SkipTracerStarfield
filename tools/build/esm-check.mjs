#!/usr/bin/env node
// esm-check.mjs: the independent Node check of the plugin's record headers (MASTER-PLAN s.2.3, s.2.5 step 3;
// final audit P-07; WP-007 draft, leaf-prep-b1-tooling). Reads the binary ESM itself (no SF1Edit).
//   node tools/build/esm-check.mjs <SkipTracer.esm> [--masters Starfield.esm,SFBGS003.esm] [--medium SFBGS003.esm,SkipTracer.esm]
//        [--reference <SFBGS003.esm>]
// Fails on: masters other than exactly the list; no ESM or medium flag; the Localized flag; any record whose
// FormID's master index is not the plugin's own (an override of a master record, or an invalid index); any own
// object ID above FFFF. --reference: a known medium master (the game's SFBGS003.esm, read only) whose header must
// carry the assumed medium bit 0x400. --medium: the masters that are medium plugins (default SFBGS003.esm; a
// BlueprintShips companion also lists SkipTracer.esm, RT-23); they take no full master index (esm.mjs). Prints ESM HEADER OK records=<n> own=<n> masters=<list> flags=0x<hex>.
import path from "node:path";
import { checkPlugin, hex8 } from "./esm.mjs";
import { argMap } from "./common.mjs";

const { pos, flags } = argMap(process.argv.slice(2), ["--masters", "--reference", "--medium"]);
if (!pos[0]) { console.error("usage: esm-check.mjs <plugin.esm> [--masters a,b] [--reference <medium master>]"); process.exit(2); }
try {
  const res = checkPlugin(pos[0], { masters: flags["--masters"] ? flags["--masters"].split(",") : undefined, reference: flags["--reference"],
    mediumMasters: flags["--medium"] ? flags["--medium"].split(",").filter(Boolean) : undefined });
  for (const p of res.problems) console.error("ESM: " + p);
  const s = res.summary;
  console.log("records=" + s.records + " own=" + s.own + " masters=" + s.masters.join(",") + " flags=0x" + hex8(s.flags) + " maxobj=" + s.maxObj.toString(16).toUpperCase() + " sigs=" + Object.entries(s.bySig).sort().map(([k, v]) => k + ":" + v).join(";"));
  if (res.problems.length) process.exit(1);
  console.log("ESM HEADER OK records=" + s.records + " own=" + s.own + " masters=" + s.masters.join(",") + " flags=0x" + hex8(s.flags) + " file=" + path.basename(pos[0]));
} catch (e) {
  console.error("ESM: cannot read " + pos[0] + ": " + e.message);
  process.exit(1);
}
