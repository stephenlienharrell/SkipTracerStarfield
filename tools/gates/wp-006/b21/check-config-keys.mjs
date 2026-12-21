#!/usr/bin/env node
// leaf-fix-b21.1 G3 (WP-006 b21 fix 2): the example build config carries the navmesh keys build.ps1 reads.
//   [--config tools/build.config.example.json] [--ps1 tools/build.ps1]
// navmeshFrom names the CK-saved work .esp (tools\records\out\wp006-ck\SkipTracer.esp, relative to the repo),
// navmeshBlock is WP-006, esmFrom is generator, build.ps1 reads both keys with Get-CfgOpt and passes them to the
// generator as --navmesh-from/--navmesh-block, and the config comment tells bor how to add missing keys
// (tools\build\config-update.mjs). Prints CONFIG NAVMESH KEYS OK.
import path from "node:path";
import { readFileSync } from "node:fs";
import { REPO_ROOT } from "../../common/python.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return path.resolve(REPO_ROOT, i >= 0 ? process.argv[i + 1] : d); };
const cfg = JSON.parse(readFileSync(arg("--config", "tools/build.config.example.json"), "utf8").replace(/^\uFEFF/, ""));
const ps1 = readFileSync(arg("--ps1", "tools/build.ps1"), "latin1");
const fails = [];
if (cfg.navmeshFrom !== "tools\\records\\out\\wp006-ck\\SkipTracer.esp") fails.push("navmeshFrom is " + JSON.stringify(cfg.navmeshFrom));
if (cfg.navmeshBlock !== "WP-006") fails.push("navmeshBlock is " + JSON.stringify(cfg.navmeshBlock));
if (cfg.esmFrom !== "generator") fails.push("esmFrom is " + cfg.esmFrom + ", want generator (navmeshFrom applies to generator builds)");
for (const k of ["navmeshFrom", "navmeshBlock"]) if (!new RegExp("Get-CfgOpt '" + k + "' ''").test(ps1)) fails.push("build.ps1 does not read " + k + " with Get-CfgOpt");
if (!/'--navmesh-from', \$NavmeshFrom, '--navmesh-block', \$NavmeshBlock/.test(ps1)) fails.push("build.ps1 does not pass --navmesh-from/--navmesh-block");
if (!/config-update\.mjs/.test(cfg.comment || "")) fails.push("the config comment does not name tools\\build\\config-update.mjs");
if (fails.length) { for (const f of fails) console.error("FAIL: " + f); process.exit(1); }
console.log("CONFIG NAVMESH KEYS OK");
