#!/usr/bin/env node
// leaf-wp-007.1:G29 (D205). The build has no Xbox archive and no console upload step:
//   - tools/build.ps1, tools/build.config.example.json and packaging/archive2-manifest.json name no Xbox format,
//     compression or platform (XBox, XBoxDDS, GNMF, Xbox Series, Scarlett, Durango, GDK, -platform=);
//   - every archive of the manifest is PC: format General or DDS, type GNRL or DX10, compression Default or None;
//   - the code of tools/build.ps1 (comments removed) has no upload or network step (upload, Invoke-WebRequest,
//     Invoke-RestMethod, curl, wget, an http(s) URL, Bethesda.net).
// Positive controls (temp files): a manifest with an XBoxDDS archive and a build script with an upload step are
// each flagged. Prints NO XBOX STEP OK archives=<n>.
import path from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { finish, fromRoot, tmpDir, rmTree, psCode } from "./lib.mjs";

const XBOX = /\bxbox\w*|\bGNMF\b|\bscarlett\b|\bdurango\b|\bGDK\b|-platform=|xbox series/i;
const NET = /\bupload\b|Invoke-WebRequest|Invoke-RestMethod|\bcurl(\.exe)?\b|\bwget\b|https?:\/\/|bethesda\.net|\bbnet\b/i;


function scanManifest(pack, name) {
  const p = [];
  const archives = Object.entries(pack.archives || {});
  if (!archives.length) p.push(name + ": no archives");
  for (const [an, a] of archives) {
    if (!["General", "DDS"].includes(a.format)) p.push(`${name}: archive ${an} format ${a.format} (PC only: General or DDS)`);
    if (!["GNRL", "DX10"].includes(a.type)) p.push(`${name}: archive ${an} type ${a.type}`);
    if (!["Default", "None"].includes(a.compression)) p.push(`${name}: archive ${an} compression ${a.compression}`);
  }
  if (XBOX.test(JSON.stringify(pack))) p.push(name + ": names an Xbox format or platform: " + XBOX.exec(JSON.stringify(pack))[0]);
  return { problems: p, archives: archives.length };
}

function scanScript(text, name) {
  const p = [];
  if (XBOX.test(text)) p.push(name + ": names an Xbox format or platform: " + XBOX.exec(text)[0]);
  const code = psCode(text);
  const m = NET.exec(code);
  if (m) p.push(name + ": upload or network step in the code: " + m[0]);
  return p;
}

const failures = [];
const pack = JSON.parse(readFileSync(fromRoot("packaging/archive2-manifest.json"), "utf8"));
const man = scanManifest(pack, "packaging/archive2-manifest.json");
failures.push(...man.problems);
failures.push(...scanScript(readFileSync(fromRoot("tools/build.ps1"), "utf8"), "tools/build.ps1"));
const cfg = readFileSync(fromRoot("tools/build.config.example.json"), "utf8");
if (XBOX.test(cfg)) failures.push("tools/build.config.example.json names an Xbox format or platform");
const T = tmpDir();
try {
  const badPack = JSON.parse(JSON.stringify(pack));
  badPack.archives.Textures = { ...badPack.archives.Textures, format: "XBoxDDS", compression: "XBox" };
  writeFileSync(path.join(T, "m.json"), JSON.stringify(badPack));
  const c1 = scanManifest(JSON.parse(readFileSync(path.join(T, "m.json"), "utf8")), "fixture manifest");
  if (!c1.problems.some((x) => /format XBoxDDS/.test(x))) failures.push("control: an XBoxDDS archive was not flagged");
  else console.log("control flagged: " + c1.problems[0]);
  const badPs = readFileSync(fromRoot("tools/build.ps1"), "utf8") + "\r\nInvoke-RestMethod -Method Post -InFile $ZipPath -Uri $UploadUri\r\n";
  const c2 = scanScript(badPs, "fixture build.ps1");
  if (!c2.length) failures.push("control: an upload step was not flagged");
  else console.log("control flagged: " + c2[0]);
} finally { rmTree(T); }
finish(failures, "NO XBOX STEP OK archives=" + man.archives);
