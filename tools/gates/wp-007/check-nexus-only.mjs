#!/usr/bin/env node
// leaf-wp-007.1:G30 (D216). No packaging step targets anything but Nexus:
//   - tools/build.ps1 and every file under packaging/ hold no Bethesda.net, Creations, Creation Club, CK upload,
//     Steam Workshop or mod.io target (comments of build.ps1 may name Nexus, the one venue);
//   - in the code of tools/build.ps1 (comments removed) nothing is written to the dist folder but the zip (through
//     tools/build/zip.mjs --refuse-existing), its .sha256, copies of the out folder, changelog-entry.md and
//     build-summary.json: the zip is the only release artifact; the build has no publish or upload call.
// Positive control: build.ps1 with a Bethesda.net upload step added is flagged. Prints NEXUS ONLY OK.
import path from "node:path";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { finish, fromRoot, psCode } from "./lib.mjs";

const VENUE = /bethesda\.net|\bbnet\b|\bcreations?\b(?! kit)|creation club|steam ?workshop|mod\.io|\bpublish\w*/i;
const failures = [];

function scanBuild(text, name) {
  const p = [];
  const code = psCode(text);
  const m = VENUE.exec(code);
  if (m) p.push(name + ": a release target other than Nexus: " + m[0]);
  if (/\bupload\b|Invoke-WebRequest|Invoke-RestMethod/i.test(code)) p.push(name + ": an upload call in the code");
  const distWrites = code.split("\n").filter((l) => /\$DistDir\b/.test(l) && /(Set-Content|Copy-Item|Out-File|New-Item|Move-Item|Invoke-Step)/.test(l));
  for (const l of distWrites) {
    const ok = /New-Item -ItemType Directory -Path \$DistDir/.test(l) || /Copy-Item -LiteralPath \$f\.FullName -Destination \$DistDir/.test(l) ||
      /J \$DistDir 'changelog-entry\.md'/.test(l) || /J \$DistDir 'build-summary\.json'/.test(l);
    if (!ok) p.push(name + ": unexpected write to the dist folder: " + l.trim());
  }
  if (!/zip\.mjs'\), '--dir', \$Package, '--out', \$ZipPath, '--refuse-existing'/.test(code)) p.push(name + ": the zip step is not zip.mjs --refuse-existing into $ZipPath");
  if (!/\$ZipPath = J \$DistDir/.test(code)) p.push(name + ": the zip path is not in the dist folder");
  return p;
}

const build = readFileSync(fromRoot("tools/build.ps1"), "utf8");
failures.push(...scanBuild(build, "tools/build.ps1"));
const walk = (d) => readdirSync(d).flatMap((n) => { const p = path.join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of walk(fromRoot("packaging"))) {
  const t = readFileSync(f, "utf8");
  const m = VENUE.exec(t);
  if (m) failures.push(path.relative(fromRoot("."), f) + ": names a release target other than Nexus: " + m[0]);
}
const ctl = scanBuild(build + "\r\n& $Node (J $Src 'tools/build/bnet-upload.mjs') --target 'Bethesda.net' $ZipPath\r\n", "fixture build.ps1");
if (!ctl.some((x) => /Bethesda\.net|bnet/i.test(x))) failures.push("control: a Bethesda.net upload step was not flagged");
else console.log("control flagged: " + ctl[0]);
finish(failures, "NEXUS ONLY OK");
