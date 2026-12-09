#!/usr/bin/env node
// leaf-prep-b1-tooling:G7, G8 (WP-004 draft; D26: zero vanilla overrides; MASTER-PLAN s.2.3). Reads a SKTR_DUMP v1
// stream and checks that every record of the plugin is its own: OWN=1, MASTERFILE is the plugin, and the master
// index in the FormID's top byte equals the number of masters. A record that fails any of the three is an override.
//   <dump.txt> [--file <plugin>]      prints NO VANILLA OVERRIDES own=<n>
//   --must-flag                       positive control: passes (CONTROL FLAGGED) only if an override of a record of
//                                     every master is flagged, by all three tests.
import { parseArgs, finish, fromRoot, readText } from "./lib.mjs";
import { parseDump } from "../../xedit/dump-format.mjs";

export function overrides(file) {
  const ownIdx = file.masters.length;
  const out = [];
  for (const r of file.records) {
    const why = [];
    if (!r.own) why.push("OWN=0");
    if (r.masterFile.toLowerCase() !== file.name.toLowerCase()) why.push("MASTERFILE=" + r.masterFile);
    if (parseInt(r.fid.slice(0, 2), 16) !== ownIdx) why.push("master index " + r.fid.slice(0, 2) + " != " + ownIdx.toString(16).padStart(2, "0").toUpperCase());
    if (why.length) out.push({ rec: r, why });
  }
  return out;
}

const { pos, flags } = parseArgs(process.argv.slice(2), ["--file"]);
const dump = parseDump(readText(fromRoot(pos[0])));
const name = flags["--file"] || (dump.files.length === 1 ? dump.files[0].name : "SkipTracer.esm");
const file = dump.files.find((f) => f.name.toLowerCase() === name.toLowerCase());
const failures = [];
if (!file) failures.push("dump has no file " + name);
else if (!file.records.length) failures.push("dump of " + name + " has no records (nothing was checked)");
const found = file ? overrides(file) : [];
const lines = found.map((o) => o.rec.sig + " " + o.rec.fid + " " + o.rec.edid + " (" + o.why.join(", ") + ")");
if (flags["--must-flag"]) {
  for (const m of file ? file.masters : []) {
    const hit = found.find((o) => o.rec.masterFile.toLowerCase() === m.toLowerCase());
    if (!hit) failures.push("no override of a " + m + " record was flagged");
    else if (hit.why.length !== 3) failures.push("override of " + m + " caught by " + hit.why.length + " of 3 tests: " + hit.why.join(", "));
  }
  finish(failures, "CONTROL FLAGGED", lines.map((l) => "flagged: " + l));
} else {
  finish([...failures, ...lines.map((l) => "override: " + l)], "NO VANILLA OVERRIDES own=" + (file ? file.records.length : 0));
}
