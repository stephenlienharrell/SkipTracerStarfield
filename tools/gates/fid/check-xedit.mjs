#!/usr/bin/env node
// leaf-fid.1: the SF1Edit report scripts count a HITME the way SF1Edit warns about one, so the CK-native FD01xxxx own
// records of the medium SkipTracer.esm give HITME=0 and OUTOFRANGE=0 (docs/parts/FID/research.md F1):
//  - tools/pc/xedit/SkTr_Report.pas and tools/xedit/SkTr_HeaderGate.pas test `fid <> FixedFormID(e)` (xEdit's
//    "internal file FormID is a HITME" condition), no longer `(fid shr 24) > MasterCount` (which counts every FD
//    FormID), and take the object ID of an FD FormID from its low 16 bits;
//  - FixedFormID is documented in docs/parts/WP-004/xedit-api.md (check-pas.mjs refuses undocumented calls);
//  - the WP-004 read-only check passes tools/xedit (spawned), and both files stay ASCII and CRLF.
// Positive controls: the old HITME line and an undocumented FixedFormID are flagged. Prints XEDIT FID OK.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { readText, fromRoot, finish, REPO_ROOT } from "../wp-007/lib.mjs";

const report = readFileSync(fromRoot("tools/pc/xedit/SkTr_Report.pas"), "latin1");
const gate = readFileSync(fromRoot("tools/xedit/SkTr_HeaderGate.pas"), "latin1");
const api = readText(fromRoot("docs/parts/WP-004/xedit-api.md"));

function problems(r, g, a) {
  const out = [];
  for (const [name, t] of [["SkTr_Report.pas", r], ["SkTr_HeaderGate.pas", g]]) {
    if (!/if fid <> FixedFormID\(e\) then/.test(t)) out.push(name + ": HITME is not FormID <> FixedFormID");
    if (/shr 24\) > ownIdx|ownIdx := MasterCount/.test(t)) out.push(name + ": still counts HITME as master index > MasterCount");
    if (/[^\x00-\x7f]/.test(t)) out.push(name + ": non-ASCII");
    const lf = (t.match(/\n/g) || []).length, crlf = (t.match(/\r\n/g) || []).length;
    if (lf !== crlf) out.push(name + ": not CRLF");
  }
  if (!/\(fid shr 24\) = \$FD then obj := fid and \$FFFF else obj := fid and \$FFFFFF/.test(g)) out.push("SkTr_HeaderGate.pas: object ID of an FD FormID is not its low 16 bits");
  if (!/\(\(fid shr 24\) <> \$FD\) and \(\(fid and \$00FFFFFF\) > \$FFFF\)/.test(r)) out.push("SkTr_Report.pas: OUTOFRANGE counts FD FormIDs");
  if (!/^\| `FixedFormID` \|/m.test(a)) out.push("xedit-api.md: FixedFormID not documented");
  return out;
}

const failures = problems(report, gate, api);
const old = report.replace("if fid <> FixedFormID(e) then Inc(hitme);", "if (fid shr 24) > ownIdx then Inc(hitme);");
if (!problems(old, gate, api).some((p) => p.includes("SkTr_Report.pas: HITME"))) failures.push("control: the old HITME rule was not flagged");
else console.log("control flagged: the old HITME rule in SkTr_Report.pas");
if (!problems(report, gate, api.replace(/^\| `FixedFormID` \|.*$/m, "")).some((p) => p.includes("FixedFormID not documented"))) failures.push("control: undocumented FixedFormID not flagged");
else console.log("control flagged: FixedFormID missing from xedit-api.md");
const pas = spawnSync(process.execPath, [fromRoot("tools/gates/wp-004/check-pas.mjs"), "tools/xedit"], { encoding: "utf8", cwd: REPO_ROOT });
if (pas.status !== 0 || !/XEDIT DRAFTS OK/.test(pas.stdout)) failures.push("check-pas.mjs tools/xedit: " + (pas.stdout + pas.stderr).trim().split(/\r?\n/).slice(-3).join(" | "));
else console.log("check-pas.mjs tools/xedit: XEDIT DRAFTS OK");
finish(failures, "XEDIT FID OK");
