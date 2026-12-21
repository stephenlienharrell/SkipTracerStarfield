#!/usr/bin/env node
// WP-019 leaf-wp-019.1 (network, cloud only): re-reads the upstream sources docs/parts/WP-019/research.md cites and
// checks each fact it uses.
//   Vanilla Papyrus sources, mirror rux616/modding-sf1-scripts-vanilla at 35607beb (game / CK 1.16.244, the commit
//   tools/papyrus-check pins):
//     InputEnableLayer.psc  EnableCruiseMode, SetCruiseModeRequiresFarTravel, EnableFarTravel, IsCruiseModeEnabled
//     Game.psc              IsCruiseModeActive and IsCruiseModeControlsEnabled (native global), IsPluginInstalled
//     SpaceshipReference.psc EnableWithGravJump, DisableWithGravJump, Event OnShipCruiseArrival
//     SEScript.psc          OnStoryChangeLocationEx(..., bool abIsSpaceCruiseEvent) and the cruise POI lifespan timer
//     SFBGS00D/SFBGS00D_CruiseMode_Tutorial_Script.psc  hides cruise with InputEnableLayer.Create + EnableCruiseMode
//     SFBGS00D/SFFL_SE_JG04_ShipSpawnerScript.psc       the interdiction arrival: EnableWithGravJump then StartCombat
//     SFBGS00D/Fragments/Quests/QF_SFFL_SE_JG04_B_CF_Interdi_0106E249.psc  alias Alias_InterdictionSat, no cruise call
//   xEdit (TES5Edit dev-4.1.6 at 286490d9) Core/wbDefinitionsSF1.pas: PCBN holds a child list (PCCB 'Nodes') and a
//     parent (PRTN) and previous node (PRVN); PCCN has content PCCC [WRLD, LVLP, PKIN], PRTN and PRVN, and no child
//     list; PCMT (root) holds a child list of branches only.
// Prints SOURCES CONFIRM CRUISE PCM files=<n>.
// --control: offline positive control of the one absence check (no exit-cruise native): the same pattern must
// flag a synthetic declaration; prints SOURCES CONTROL FLAGGED.
const NO_EXIT = /Function \w*(Exit|Stop|End)\w*Cruise\w*\(/i;
if (process.argv.includes("--control")) {
  const hits = ["Function ExitCruiseMode() native global", "bool Function EndCruise(bool ab = true) Native"].filter((s) => NO_EXIT.test(s));
  if (hits.length !== 2 || NO_EXIT.test("Function EnableCruiseMode(bool abEnable = true) Native")) { console.error("FAIL control"); process.exit(1); }
  console.log("SOURCES CONTROL FLAGGED");
  process.exit(0);
}
const V = "https://raw.githubusercontent.com/rux616/modding-sf1-scripts-vanilla/35607bebe68411be3ac9e962df0254244490470d/Scripts/Source/";
const XE = "https://raw.githubusercontent.com/TES5Edit/TES5Edit/286490d99a8a9dd26cdcaedfed8fa4bbdd375509/Core/wbDefinitionsSF1.pas";
const fails = [];
async function get(u) {
  for (let k = 0; k < 4; k++) {
    try { const r = await fetch(u); if (r.ok) return await r.text(); if (k === 3) fails.push(`${u}: HTTP ${r.status}`); }
    catch (e) { if (k === 3) { fails.push(`${u}: ${e.message}`); return ""; } }
    await new Promise((s) => setTimeout(s, 1000 * 2 ** k));
  }
  return "";
}
const names = ["InputEnableLayer.psc", "Game.psc", "SpaceshipReference.psc", "SEScript.psc",
  "SFBGS00D/SFBGS00D_CruiseMode_Tutorial_Script.psc", "SFBGS00D/SFFL_SE_JG04_ShipSpawnerScript.psc",
  "SFBGS00D/Fragments/Quests/QF_SFFL_SE_JG04_B_CF_Interdi_0106E249.psc"];
const texts = await Promise.all([...names.map((n) => get(V + n)), get(XE)]);
const [iel, game, ship, se, tut, spawn, frag, xe] = texts;
const need = (ok, what) => { if (!ok) fails.push(what); };
need(/Function EnableCruiseMode\(bool abEnable = true\) Native/.test(iel), "InputEnableLayer.EnableCruiseMode");
need(/Function SetCruiseModeRequiresFarTravel\(bool abEnable = true\) Native/.test(iel), "InputEnableLayer.SetCruiseModeRequiresFarTravel");
need(/Function EnableFarTravel\(bool abEnable = true\) Native/.test(iel) && /bool Function IsCruiseModeEnabled\(\) Native/.test(iel), "InputEnableLayer.EnableFarTravel / IsCruiseModeEnabled");
need(/InputEnableLayer Function Create\(\) Native Global/.test(iel) && /Function Delete\(\) Native/.test(iel), "InputEnableLayer.Create / Delete");
need(/bool Function IsCruiseModeActive\(\) native global/.test(game) && /bool Function IsCruiseModeControlsEnabled\(\) native global/.test(game), "Game.IsCruiseModeActive / IsCruiseModeControlsEnabled");
need(/bool Function IsPluginInstalled\(string asName\) native global/.test(game), "Game.IsPluginInstalled");
need(!NO_EXIT.test(game + ship + iel), "a direct exit-cruise native exists after all (the research says none)");
need(/bool Function EnableWithGravJump\(\) native/.test(ship) && /Function DisableWithGravJump\(\) native/.test(ship) && /Event OnShipCruiseArrival\(\)/.test(ship), "SpaceshipReference grav jump and OnShipCruiseArrival");
need(/bool abIsSpaceCruiseEvent\)/.test(se) && /CruisePOILifespanTimer/.test(se), "SEScript cruise event and POI lifespan timer");
need(/InputEnableLayer\.Create\(\)/.test(tut) && /CruiseEnableLayer\.EnableCruiseMode\(CruiseModeOn\)/.test(tut), "cruise tutorial hides cruise with a layer");
need(/EnemyShip\.EnableWithGravJump\(\)[\s\S]*EnemyShip\.StartCombat\(/.test(spawn), "interdiction arrival: EnableWithGravJump then StartCombat");
need(/Alias_InterdictionSat/.test(frag) && !/Cruise/i.test(frag), "CF interdiction fragment: InterdictionSat alias and no cruise call");
const def = (sig) => (xe.split(`RegisterRecordDef(${sig},`)[1] || "").split("RegisterRecordDef(")[0];
const pcbn = def("PCBN"), pccn = def("PCCN"), pcmt = def("PCMT");
need(/wbRArray\('Nodes', wbFormIDCk\(PCCB, 'Node', \[PCBN, PCCN\]\)\)/.test(pcbn) && /wbFormIDCk\(PRTN, 'Parent Node'/.test(pcbn) && /wbFormIDCk\(PRVN, 'Previous Node'/.test(pcbn), "xEdit PCBN: child list PCCB, PRTN, PRVN");
need(/wbFormIDCk\(PCCC, 'Content', \[WRLD, LVLP, PKIN\]/.test(pccn) && /wbFormIDCk\(PRTN, 'Parent Node', \[PCBN, NULL\]\)/.test(pccn) && !/PCCB/.test(pccn), "xEdit PCCN: content, parent, no child list");
need(/wbRArray\('Nodes', wbFormIDCk\(PCCB, 'Node', \[PCBN\]\)\)/.test(pcmt), "xEdit PCMT: child list of branches");
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`SOURCES CONFIRM CRUISE PCM files=${texts.length}`);
