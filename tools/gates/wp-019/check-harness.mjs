#!/usr/bin/env node
// WP-019 leaf-wp-019.1: the dev-only test plugin spec, its lock, the harness, the overlay probe, the bor runner and
// the decision rules (lib.mjs) agree, statically:
//   spec: one quest SkTr_Proto019_Harness, start-game enabled, script SkTr_Proto019_Harness; config FormIDs inside the
//         WP-019 block 001500-0015FF, masters Starfield.esm only; every lock ID in the block;
//   harness: waits on Game.IsCruiseModeActive, creates an InputEnableLayer, tries the methods in lib.METHODS order
//         (EnableCruiseMode(False); SetCruiseModeRequiresFarTravel(True) + EnableFarTravel(False); MoveTo), places
//         the arrival initially disabled and uses EnableWithGravJump, then DisableWithGravJump and Delete; restores the
//         layer (EnableCruiseMode(True), EnableFarTravel(True)) and deletes it; registers and unregisters
//         OnLocationChange; starts its long run from a one-shot timer, not inside OnQuestInit; quits with Debug.QuitGame; prints every line kind the session checker parses; no
//         Debug.Notification or MessageBox; the PCM plugin name equals the runner's;
//   probe: OnLoad writes the overlay line with overlay_kw and test_kw to the same user log.
// Prints HARNESS STATIC OK.
import fs from "node:fs";
import path from "node:path";
import { METHODS, REPO, readText } from "./lib.mjs";

const P = (...p) => path.join(REPO, "tests", "gates", "WP-019", "bor", ...p);
const fails = [];
const need = (ok, what) => { if (!ok) fails.push(what); };
const spec = readText(P("proto", "records", "proto019.yaml"));
const cfg = JSON.parse(readText(P("proto", "records.config.json")));
const lock = JSON.parse(readText(P("proto", "formids.lock.json")));
const h = readText(P("proto", "SkTr_Proto019_Harness.psc"));
const probe = readText(P("proto", "SkTr_Proto019_OverlayProbe.psc"));
const runner = readText(P("wp019_runs.py"));
const code = (t) => t.replace(/\{[\s\S]*?\}/, "").split(/\r?\n/).map((l) => l.replace(/;.*$/, "")).join("\n");
const hc = code(h), pc = code(probe);

const edids = [...spec.matchAll(/editorId: (\S+)/g)].map((m) => m[1]);
need(edids.length === 1 && edids[0] === "SkTr_Proto019_Harness", `spec records: ${edids.join(",")} (expected only SkTr_Proto019_Harness)`);
need(/flags: \[StartGameEnabled\]/.test(spec) && /- name: SkTr_Proto019_Harness\s*$/m.test(spec), "spec: harness quest not start-game enabled with its script");
need(/^masters: \[Starfield\.esm\]\s*$/m.test(spec) && JSON.stringify(Object.keys(cfg.allowedMasters)) === '["Starfield.esm"]', "masters other than Starfield.esm");
need(cfg.firstFormId === "001500" && cfg.lastFormId === "0015FF", `config FormID range ${cfg.firstFormId}-${cfg.lastFormId} is not the WP-019 block`);
need(cfg.esm === "SkTr_Proto_WP019.esm" && !cfg.allowAliasLayoutProbe, "config plugin name or a probe layout flag");
for (const [k, v] of Object.entries(lock.ids)) need(parseInt(v.formId, 16) >= 0x1500 && parseInt(v.formId, 16) <= 0x15ff, `lock ${k} ${v.formId} outside 001500-0015FF`);
need(Object.keys(lock.ids).join() === "SkTr_Proto019_Harness", "lock holds other records");

need(/^ScriptName SkTr_Proto019_Harness extends Quest/m.test(h), "harness header");
need(/Game\.IsCruiseModeActive\(\)/.test(hc) && /InputEnableLayer\.Create\(\)/.test(hc), "harness: no cruise poll or layer");
const order = [...hc.matchAll(/TryExit\("(\w+)"\)/g)].map((m) => m[1]);
need(order.join() === METHODS.join(), `harness method order ${order.join()} differs from lib ${METHODS.join()}`);
need(/layer\.EnableCruiseMode\(False\)[\s\S]*TryExit\("layer"\)/.test(hc), "layer method: EnableCruiseMode(False) before its TryExit");
need(/SetCruiseModeRequiresFarTravel\(True\)[\s\S]*EnableFarTravel\(False\)[\s\S]*TryExit\("fartravel"\)/.test(hc), "fartravel method calls");
need(/ship\.MoveTo\(ship\)[\s\S]*TryExit\("moveto"\)/.test(hc), "moveto method call");
need(/PlaceShipAtMeOffset\([^)]*True, False, True, True\)/.test(hc), "arrival not placed initially disabled (abInitiallyDisabled True) with deleteWhenAble");
need(/EnableWithGravJump\(\)/.test(hc) && /DisableWithGravJump\(\)/.test(hc) && /other\.Delete\(\)/.test(hc), "arrival grav jump in/out and delete");
need(/layer\.EnableCruiseMode\(True\)/.test(hc) && /layer\.EnableFarTravel\(True\)/.test(hc) && /layer\.Delete\(\)/.test(hc), "layer not restored and deleted");
need(/RegisterForRemoteEvent\(p, "OnLocationChange"\)/.test(hc) && /UnregisterForRemoteEvent\(p, "OnLocationChange"\)/.test(hc), "location registration not paired");
need(/Debug\.QuitGame\(\)/.test(hc), "no Debug.QuitGame");
const initBody = (/Event OnQuestInit\(\)([\s\S]*?)EndEvent/.exec(hc) || [])[1] || "";
const timerBody = (/Event OnTimer\(Int aiTimerID\)([\s\S]*?)EndEvent/.exec(hc) || [])[1] || "";
need(/StartTimer\(/.test(initBody) && !/Run\(\)/.test(initBody) && /Run\(\)/.test(timerBody), "the long run must start from a timer, not inside OnQuestInit");
need(!/Debug\.(Notification|MessageBox)/.test(hc + pc), "Debug.Notification or MessageBox used");
for (const kind of ["START when=", "ready|p3d=", "env|controls=", "wait|active=", "cruise|seen=", "hold|active=", "exit|method=", "arrival|base=", "arrival|removed=", "restore|controls=", "reentry|active=", "loc|n=", "overlay|plugin="])
  need(h.includes(`"SKTR|H019|${kind}`), `harness has no line SKTR|H019|${kind}`);
need(h.includes('"SKTR|DONE|H019|cruise="') && /pcm=/.test(h) && /landings=/.test(h), "DONE line fields");
const pcmName = (/PcmPlugin = "([^"]+)"/.exec(h) || [])[1];
need(pcmName && runner.includes(`PCM_PLUGIN = "${pcmName}"`), `harness PcmPlugin ${pcmName} differs from the runner`);
need(/^ScriptName SkTr_Proto019_OverlayProbe extends ObjectReference/m.test(probe) && /Event OnLoad\(\)/.test(pc), "probe header or OnLoad");
need(probe.includes('"SKTR|H019|overlay|loaded ref="') && /overlay_kw=/.test(probe) && /test_kw=/.test(probe), "probe line fields");
need(/LogName = "SkTr_Harness019"/.test(probe) && /LogName = "SkTr_Harness019"/.test(h), "probe and harness user log differ");
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log("HARNESS STATIC OK");
