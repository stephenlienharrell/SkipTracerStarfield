#!/usr/bin/env node
// leaf-prep-b1-tooling:G5, G6 (WP-004 draft; MASTER-PLAN s.2.2 header gate after every CK save, s.2.3; plan/03 s.6.5
// step 4; final audit P-04, P-06, P-07). Reads a SKTR_HEADERGATE v1 report written by tools/xedit/SkTr_HeaderGate.pas.
//   <report> [--file SkipTracer.esm] [--previous <last committed report>] [--allow-decrease]
//       passes only when: masters are exactly Starfield.esm,SFBGS003.esm in that order; the ESM flag and the medium
//       flag are set and Localized is not (by SF1Edit's flag names; with no names, by bits 0x1, 0x400 and 0x80,
//       and then the REF line of SFBGS003.esm must carry 0x400 too); OVERRIDES=0; HITME=0; OUTOFRANGE=0 and
//       MAXOBJ <= FFFF; OWN+OVERRIDES=RECORDS=sum of the SIG lines; and, with --previous, no signature count fell.
//       Prints HEADER GATE OK medium-by=<name|bit>.
//   --controls <dir>
//       positive controls: <dir>/controls.json maps each bad report to the reason it must fail for; each must fail
//       with that reason, and <dir>/good.txt must pass. Prints CONTROL FLAGGED.
import path from "node:path";
import { parseArgs, finish, fromRoot, readText } from "./lib.mjs";
import { parseHeaderReport } from "../../xedit/dump-format.mjs";

const WANT_MASTERS = ["Starfield.esm", "SFBGS003.esm"];
const BIT_ESM = 0x1, BIT_LOCALIZED = 0x80, BIT_MEDIUM = 0x400;

export function evaluate(reportText, plugin = "SkipTracer.esm", previousText = null, allowDecrease = false) {
  const out = [];
  const rep = parseHeaderReport(reportText);
  const f = rep.files[plugin.toLowerCase()];
  if (!f) return { problems: ["report has no FILE=" + plugin], mediumBy: null };
  if (JSON.stringify(f.masters) !== JSON.stringify(WANT_MASTERS)) out.push("MASTERS=" + (f.masters || []).join(",") + ", want exactly " + WANT_MASTERS.join(","));
  let mediumBy;
  if (f.flagNames.length) {
    mediumBy = "name";
    if (!f.flagNames.some((n) => /^esm$|master/i.test(n))) out.push("ESM flag not set (flags: " + f.flagNames.join(";") + ")");
    if (!f.flagNames.some((n) => /medium/i.test(n))) out.push("medium flag not set (flags: " + f.flagNames.join(";") + ")");
    if (f.flagNames.some((n) => /locali[sz]ed/i.test(n))) out.push("LOCALIZED=1 (v1 is not localized, P-06)");
  } else {
    mediumBy = "bit";
    if (!(f.flags & BIT_ESM)) out.push("ESM flag not set (FLAGS=0x" + f.flags.toString(16) + ")");
    if (!(f.flags & BIT_MEDIUM)) out.push("medium flag not set (FLAGS=0x" + f.flags.toString(16) + ")");
    if (f.flags & BIT_LOCALIZED) out.push("LOCALIZED=1 (v1 is not localized, P-06)");
    if (!rep.ref) out.push("no REF line for SFBGS003.esm: the medium bit 0x400 cannot be cross-checked");
    else if (!(rep.ref.flags & BIT_MEDIUM)) out.push("SFBGS003.esm (a medium master) lacks bit 0x400: the assumed medium bit is wrong");
  }
  const c = f.counts;
  for (const k of ["RECORDS", "OWN", "OVERRIDES", "HITME", "OUTOFRANGE", "MAXOBJ"]) if (typeof c[k] !== "number" || Number.isNaN(c[k])) out.push("COUNTS has no " + k);
  if (c.OVERRIDES !== 0) out.push("OVERRIDES=" + c.OVERRIDES + " (zero vanilla overrides, D26): " + f.overrides.map((o) => o.SIG + " " + o.FID + " " + o.MASTERFILE + " " + (o.EDID || "")).join("; "));
  if (c.HITME !== 0) out.push("HITME=" + c.HITME + " (FormIDs with an invalid master index)");
  if (c.OUTOFRANGE !== 0 || c.MAXOBJ > 0xffff) out.push("OUTOFRANGE=" + c.OUTOFRANGE + " MAXOBJ=" + (c.MAXOBJ || 0).toString(16).toUpperCase() + " (own IDs must be 4 hex digits)");
  if (c.OVERRIDES !== f.overrides.length || c.OUTOFRANGE !== f.outOfRange.length || c.HITME !== f.hitme.length) out.push("COUNTS disagree with the detail lines");
  const sum = Object.values(f.sigs).reduce((a, b) => a + b, 0);
  if (sum !== c.RECORDS || c.OWN + c.OVERRIDES !== c.RECORDS) out.push("RECORDS=" + c.RECORDS + " but SIG lines sum to " + sum + " and OWN+OVERRIDES=" + (c.OWN + c.OVERRIDES));
  if (previousText) {
    const prev = parseHeaderReport(previousText).files[plugin.toLowerCase()];
    if (!prev) out.push("previous report has no FILE=" + plugin);
    else for (const [sig, n] of Object.entries(prev.sigs)) {
      const now = f.sigs[sig] || 0;
      if (now < n) (allowDecrease ? console.log("NOTE: " + sig + " fell " + n + " -> " + now) : out.push("record count " + sig + " fell " + n + " -> " + now + " since the previous report"));
    }
  }
  return { problems: out, mediumBy };
}

const { pos, flags } = parseArgs(process.argv.slice(2), ["--file", "--previous", "--controls"]);
const plugin = flags["--file"] || "SkipTracer.esm";
if (flags["--controls"]) {
  const dir = fromRoot(flags["--controls"]);
  const controls = JSON.parse(readText(path.join(dir, "controls.json")));
  const failures = [];
  const good = evaluate(readText(path.join(dir, "good.txt")), plugin, readText(path.join(dir, "previous.txt")));
  if (good.problems.length) failures.push("good.txt does not pass: " + good.problems.join("; "));
  for (const file of controls.passes || []) {
    const res = evaluate(readText(path.join(dir, file)), plugin);
    if (res.problems.length) failures.push(file + " must pass: " + res.problems.join("; "));
    else console.log("passes " + file + " medium-by=" + res.mediumBy);
  }
  const entries = Object.entries(controls.cases);
  if (entries.length < 7) failures.push("only " + entries.length + " control cases");
  for (const [file, c] of entries) {
    let res;
    try { res = evaluate(readText(path.join(dir, file)), plugin, c.previous ? readText(path.join(dir, c.previous)) : null); }
    catch (e) { failures.push(file + ": parse error " + e.message); continue; }
    if (!res.problems.some((p) => p.includes(c.reason))) failures.push(file + " not flagged for '" + c.reason + "' (got " + JSON.stringify(res.problems) + ")");
    else console.log("flagged " + file + ": " + c.reason);
  }
  finish(failures, "CONTROL FLAGGED");
} else {
  const report = fromRoot(pos[0]);
  const res = evaluate(readText(report), plugin, flags["--previous"] ? readText(fromRoot(flags["--previous"])) : null, !!flags["--allow-decrease"]);
  finish(res.problems.map((p) => "HEADER GATE: " + p), "HEADER GATE OK medium-by=" + res.mediumBy);
}
