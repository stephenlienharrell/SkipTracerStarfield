#!/usr/bin/env node
// WP-023 (network, cloud only): re-reads xEdit's Starfield record definitions (TES5Edit dev-4.1.6,
// Core/wbDefinitionsSF1.pas) and checks the INFO facts the G-26b plan (docs/parts/WP-023/g26b-plan.md) rests on:
//   INFO has DNAM 'Shared INFO' [INFO] and GNAM 'INFO group' [INFO], before the Responses array;
//   each Response is TRDA 'Response Data' (Emotion, 'WEM File' u32, Emotion Out), TROT, then TROI 'Original INFO' [INFO]
//   (a per-response reference), then NAM1 'Response Text';
//   the ENAM response flags include 'No LIP File' (bit 11) and 'Audio Output Override' (bit 13).
//   [--control]  positive control: the same source with TROI renamed and DNAM moved after the responses must fail
//   [--file <local copy>]  read a saved copy instead (the bor run sheet does not need this gate)
// Prints XEDIT INFO DEFINITION CONFIRMED.
import { readFileSync } from "node:fs";
import { parseArgs, finish } from "./lib.mjs";

const XE = "https://raw.githubusercontent.com/TES5Edit/TES5Edit/dev-4.1.6/Core/wbDefinitionsSF1.pas";
const { flags } = parseArgs(process.argv.slice(2), ["--file"]);
const fails = [];
async function get(u) {
  for (let k = 0; k < 4; k++) {
    try { const r = await fetch(u); if (r.ok) return await r.text(); fails.push(`${u}: HTTP ${r.status}`); return ""; }
    catch (e) { if (k === 3) { fails.push(`${u}: ${e.message}`); return ""; } await new Promise((s) => setTimeout(s, 1000 * 2 ** k)); }
  }
  return "";
}
const src = flags["--file"] ? readFileSync(flags["--file"], "utf8") : await get(XE);
let info = (src.split("RegisterRecordDef(INFO, 'Dialog response'")[1] || "").split("RegisterRecordDef(")[0];
if (flags["--control"]) info = info.replace("wbFormIDCk(TROI, 'Original INFO', [INFO])", "wbFormIDCk(TROI, 'Unknown', [INFO])")
  .replace(/\s*wbFormIDCk\(DNAM, 'Shared INFO', \[INFO\]\),/, "")
  .replace("wbLStringKC(NAM1, 'Response Text'", "wbFormIDCk(DNAM, 'Shared INFO', [INFO]), wbLStringKC(NAM1, 'Response Text'");
const need = (ok, what) => { if (!ok) fails.push("not found: " + what); };
need(info.length > 1000, "the INFO record definition");
const at = (re) => { const m = re.exec(info); return m ? m.index : -1; };
const dnam = at(/wbFormIDCk\(DNAM, 'Shared INFO', \[INFO\]\)/);
const gnam = at(/wbFormIDCk\(GNAM, 'INFO group', \[INFO\]\)/);
const resp = at(/wbRArray\('Responses'/);
const trda = at(/wbStruct\(TRDA, 'Response Data', \[/);
const wem = at(/wbInteger\('WEM File', itU32/);
const trot = at(/wbStruct\(TROT,/);
const troi = at(/wbFormIDCk\(TROI, 'Original INFO', \[INFO\]\)/);
const nam1 = at(/wbLStringKC\(NAM1, 'Response Text'/);
need(dnam >= 0, "DNAM 'Shared INFO' [INFO]");
need(gnam >= 0, "GNAM 'INFO group' [INFO]");
need(resp >= 0 && dnam < resp && gnam < resp, "DNAM and GNAM ahead of the Responses array");
need(trda > resp && wem > trda, "TRDA 'Response Data' with 'WEM File' u32 inside Responses");
need(troi > trot && trot > trda && nam1 > troi, "TROI 'Original INFO' inside each Response, after TRDA/TROT and before NAM1");
need(/\{11\}\s*'No LIP File'/.test(info), "ENAM flag 11 'No LIP File'");
need(/\{13\}\s*'Audio Output Override'/.test(info), "ENAM flag 13 'Audio Output Override'");
if (flags["--control"]) {
  const want = ["TROI 'Original INFO'", "DNAM and GNAM ahead"];
  const miss = want.filter((w) => !fails.some((f) => f.includes(w)));
  finish(miss.map((m) => "control not flagged: " + m), "XEDIT CONTROL FLAGGED", fails.map((f) => "flagged: " + f));
} else finish(fails, "XEDIT INFO DEFINITION CONFIRMED", [`source: ${flags["--file"] ? flags["--file"] : XE} (${src.length} bytes)`]);
