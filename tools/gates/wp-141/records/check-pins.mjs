#!/usr/bin/env node
// G1/G1c: every version the generator depends on is pinned exactly.
// usage: node check-pins.mjs --root tools/records --p5 tools/pc/probe/mutagen/SkTrWp205Gen.csproj [--must-flag CODE]
import fs from "node:fs";
import path from "node:path";
import { args, readJson, readText, repoPath, reporter, walk } from "./lib.mjs";

const { opt } = args();
const root = repoPath(opt("--root", "tools/records"));
const p5 = repoPath(opt("--p5", "tools/pc/probe/mutagen/SkTrWp205Gen.csproj"));
const r = reporter("RECORDS PINS OK");

const p5Text = fs.existsSync(p5) ? readText(p5) : "";
const p5m = p5Text.match(/Include="Mutagen\.Bethesda\.Starfield"\s+Version="([^"]+)"/);
if (!p5m) r.flag("E_P5", `no Mutagen.Bethesda.Starfield version in ${p5}`);
const p5Version = p5m ? p5m[1].replace(/[[\]]/g, "") : null;

const projects = walk(root).filter((f) => f.endsWith(".csproj"));
if (!projects.length) r.flag("E_NO_PROJECT", `no .csproj under ${root}`);
const exact = /^\[(\d+\.\d+\.\d+)\]$/;
let mutagen = 0;
for (const f of projects) {
  const t = readText(f);
  const tf = t.match(/<TargetFramework>([^<]+)<\/TargetFramework>/);
  if (!tf || tf[1] !== "net10.0") r.flag("E_TARGET", `${path.basename(f)}: TargetFramework must be net10.0 (got ${tf ? tf[1] : "none"})`);
  for (const m of t.matchAll(/<PackageReference\s+Include="([^"]+)"(?:\s+Version="([^"]*)")?/g)) {
    const [, pkg, ver] = m;
    if (!ver || /[*]/.test(ver) || !exact.test(ver)) { r.flag("E_FLOATING_VERSION", `${path.basename(f)}: ${pkg} version "${ver ?? ""}" is not an exact [x.y.z] pin`); continue; }
    if (pkg === "Mutagen.Bethesda.Starfield") {
      mutagen++;
      const v = ver.match(exact)[1];
      if (p5Version && v !== p5Version) r.flag("E_MUTAGEN_VERSION", `Mutagen.Bethesda.Starfield ${v} differs from the P5-proven ${p5Version}`);
    }
  }
}
if (projects.length && !mutagen) r.flag("E_MUTAGEN_VERSION", "no project references Mutagen.Bethesda.Starfield");

const gj = path.join(root, "global.json");
if (!fs.existsSync(gj)) r.flag("E_SDK_PIN", "global.json missing");
else {
  const g = readJson(gj).sdk || {};
  if (!/^10\.0\.\d{3}$/.test(g.version || "")) r.flag("E_SDK_PIN", `global.json sdk.version ${g.version} is not a 10.0.x SDK`);
  if (!["latestPatch", "latestFeature", "disable"].includes(g.rollForward)) r.flag("E_SDK_PIN", `global.json rollForward ${g.rollForward} may leave .NET 10`);
  if (g.allowPrerelease !== false) r.flag("E_SDK_PIN", "global.json must set allowPrerelease false");
}

const req = path.join(root, "requirements.txt");
if (!fs.existsSync(req)) r.flag("E_PY_PIN", "requirements.txt missing");
else for (const line of readText(req).split(/\r?\n/)) {
  const l = line.trim();
  if (!l || l.startsWith("#")) continue;
  if (!/^[A-Za-z0-9_.-]+==\d+(\.\d+)*$/.test(l)) r.flag("E_FLOATING_VERSION", `requirements.txt: "${l}" is not pinned with ==`);
}

const cfgPath = path.join(root, "records.config.json");
if (!fs.existsSync(cfgPath)) r.flag("E_CONFIG", "records.config.json missing");
else {
  const c = readJson(cfgPath);
  if (c.mutagen !== p5Version) r.flag("E_MUTAGEN_VERSION", `config mutagen ${c.mutagen} differs from ${p5Version}`);
  if (c.spriggit?.version !== "0.41.0") r.flag("E_SPRIGGIT_PIN", `config spriggit.version ${c.spriggit?.version} is not the P5-proven 0.41.0`);
  if (c.spriggit?.package !== "Spriggit.Yaml.Starfield") r.flag("E_SPRIGGIT_PIN", "config spriggit.package must be Spriggit.Yaml.Starfield");
  const enums = path.join(root, "schema", "enums.json");
  if (fs.existsSync(enums) && readJson(enums).mutagenVersion !== c.mutagen) r.flag("E_MUTAGEN_VERSION", "schema/enums.json was extracted from another Mutagen version");
}
r.finish();
