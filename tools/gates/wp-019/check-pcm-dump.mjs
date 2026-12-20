#!/usr/bin/env node
// WP-019 leaf-wp-019.2 (and leaf-wp-019.1 on fixtures): the dev-only PCM test plugin SkTr_Proto_WP019_PCM.esm, made
// in the Creation Kit (docs/parts/WP-019/bor-run.md Part B, CK block), read from its SF1Edit text dump
// (tools/xedit/SkTr_DumpRecords.pas; tests/gates/WP-019/evidence/pcm-dump.txt). It must hold, as new records:
// a content node (PCCN) whose parent (PRTN) is a vanilla branch and whose content (PCCC) is an overlay worldspace or a
// pack-in, a location with LocTypeOverlay and SkTr_Proto019_OverlayKW, and an activator with the script
// SkTr_Proto019_OverlayProbe; and it must override no vanilla record (D26) and master only Starfield.esm and
// SFBGS003.esm (D214). Rules: tools/gates/wp-019/lib.mjs checkPcmPlugin.
//   --dump <file>   the dump (default the evidence one)    --plugin <name> (default SkTr_Proto_WP019_PCM.esm)
//   --must-flag     positive control: the dump must be refused (prints PCM PLUGIN CONTROL FLAGGED)
// Prints PCM PLUGIN OK own=<n> overrides=0 pccn=<n> parent=<ref> content=<sig> lctn=<n> acti=<n>.
import fs from "node:fs";
import path from "node:path";
import { args, checkPcmPlugin, EV, fromRepo, parsePluginDump, readText } from "./lib.mjs";

const { flags } = args();
const p = flags["--dump"] ? fromRepo(flags["--dump"]) : path.join(EV, "pcm-dump.txt");
const plugin = flags["--plugin"] || "SkTr_Proto_WP019_PCM.esm";
const d = fs.existsSync(p) ? parsePluginDump(readText(p), plugin) : { found: false, masters: [], records: [] };
const { fails, facts } = checkPcmPlugin(d);
if (!fs.existsSync(p)) fails.unshift(`missing ${p}`);
if (flags["--must-flag"]) {
  if (!fails.length) { console.error("FAIL control: the dump passes"); process.exit(1); }
  for (const f of fails) console.log("FLAG " + f);
  console.log("PCM PLUGIN CONTROL FLAGGED");
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`PCM PLUGIN OK own=${facts.own} overrides=${facts.overrides} pccn=${facts.pccn} parent=${facts.parent} content=${facts.content} lctn=${facts.lctn} acti=${facts.acti}`);
