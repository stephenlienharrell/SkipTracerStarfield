#!/usr/bin/env node
// WP-013 leaf-wp-013.1: the probe, the driver and the test plugin spec agree (static; the compile is the bor gate).
//   - the spec's masters are Starfield.esm only, every record is in the WP-013 block 000E00-000EFF (lock), both quests
//     are start-game enabled, and every vanilla FormKey in the spec is cited in its header comment;
//   - every spec property is declared in its script with the matching type, and every script property is in the spec;
//   - the probe registers, and handles through Ev(), each trigger the acceptance names: on the player OnLocationChange,
//     OnPlayerLoadGame, OnKill, OnHomeShipSet, OnPlayerCrimeGold; on the home ship OnShipGravJump, OnShipLanding,
//     OnShipTakeOff, OnShipDock, OnShipUndock and OnKill; plus the teleport and wait registrations;
//   - one wake entry: the debounce timer is started only in Wake(), Evaluate() is called only from OnTimer, the mute
//     flag is read in Wake() and the timer reason bypasses it; the fallback timer re-arms itself;
//   - the home ship is re-pointed on OnHomeShipSet, on load and on every wake (CheckHomeShip in Evaluate and on load),
//     and the old ship's registrations are dropped (UnregisterShip);
//   - the driver's console lookup 0xE03 is SkTr_Proto013_Driver in the lock, its kind names (1-based codes) equal the
//     trial sheet's (docs/parts/WP-013/bor-run.md) and the kinds of tools/gates/wp-013/session-lib.mjs;
//   - no Debug.Notification or Debug.MessageBox, no PASS or FAIL literal (facts only), no -release anywhere.
//   --control: the same checks on temp copies with CONTROL_EDITS applied (a dropped dock registration, a wrong console
//              FormID, a debounce timer started outside Wake) must flag exactly those three.
// Prints HARNESS STATIC OK checks=<n>.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PRIMARY } from "./session-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const PROTO = path.join(REPO, "tests", "gates", "WP-013", "bor", "proto");
const SHEET = path.join(REPO, "docs", "parts", "WP-013", "bor-run.md");

export const CONTROL_EDITS = [
  ["SkTr_Proto013_Probe.psc", '\tRegisterForRemoteEvent(akShip, "OnShipDock")\n', ""],
  ["SkTr_Proto013_Driver.psc", "Return Game.GetFormFromFile(0xE03,", "Return Game.GetFormFromFile(0xE04,"],
  ["SkTr_Proto013_Probe.psc", "Function Evaluate()\n", "Function Evaluate()\n\tStartTimer(DebounceSeconds, DEBOUNCE_ID)\n"],
];

const PLAYER_EVENTS = ["OnLocationChange", "OnPlayerLoadGame", "OnKill", "OnHomeShipSet", "OnPlayerCrimeGold"];
const SHIP_EVENTS = ["OnShipGravJump", "OnShipLanding", "OnShipTakeOff", "OnShipDock", "OnShipUndock", "OnKill"];
const TYPE = { object: null, int: "Int", float: "Float", bool: "Bool", string: "String" };

function body(src, name) {
  const m = src.match(new RegExp(`\\n(?:[\\w\\[\\]]+\\s+)?(?:Function|Event)\\s+${name.replace(".", "\\.")}\\s*\\([^\\n]*\\n([\\s\\S]*?)\\n(?:EndFunction|EndEvent)`));
  return m ? m[1] : null;
}

export function check(dir, sheetPath = SHEET) {
  const p = [];
  let n = 0;
  const ok = (cond, msg) => { n++; if (!cond) p.push(msg); };
  const probe = fs.readFileSync(path.join(dir, "SkTr_Proto013_Probe.psc"), "utf8").replace(/\r\n/g, "\n");
  const driver = fs.readFileSync(path.join(dir, "SkTr_Proto013_Driver.psc"), "utf8").replace(/\r\n/g, "\n");
  const specText = fs.readFileSync(path.join(dir, "records", "proto013.yaml"), "utf8");
  const lock = JSON.parse(fs.readFileSync(path.join(dir, "formids.lock.json"), "utf8")).ids;
  const cfg = JSON.parse(fs.readFileSync(path.join(dir, "records.config.json"), "utf8"));

  // spec, lock, config
  ok(JSON.stringify(Object.keys(cfg.allowedMasters)) === '["Starfield.esm"]', "config masters are not Starfield.esm only");
  ok(cfg.firstFormId === "000E00" && cfg.lastFormId === "000EFF", "config FormID range is not the WP-013 block");
  ok(/^masters:\s*\[Starfield\.esm\]\s*$/m.test(specText), "spec masters are not [Starfield.esm]");
  for (const [edid, v] of Object.entries(lock)) {
    const id = parseInt(v.formId, 16);
    ok(id >= 0xE00 && id <= 0xEFF, `lock ${edid} ${v.formId} outside 000E00-000EFF`);
  }
  for (const q of ["SkTr_Proto013_Probe", "SkTr_Proto013_Driver"]) {
    const blk = specText.split(/\n  - kind: /).find((b) => b.includes(`editorId: ${q}\n`)) || "";
    ok(/flags: \[StartGameEnabled\]/.test(blk), `${q} is not start-game enabled`);
  }
  const header = specText.split("\nmasters:")[0];
  for (const m of specText.matchAll(/"([0-9A-F]{6}):Starfield\.esm"/g)) ok(header.includes(m[1]), `vanilla ${m[1]} is not cited in the spec header`);

  // spec properties <-> script properties
  for (const [script, src] of [["SkTr_Proto013_Probe", probe], ["SkTr_Proto013_Driver", driver]]) {
    const blk = specText.split(`- name: ${script}\n`)[1] || "";
    const props = [...blk.split(/\n  - kind:/)[0].matchAll(/\{name: (\w+), type: (\w+), value: [^}]*\}/g)].map((m) => [m[1], m[2]]);
    ok(props.length > 0, `${script}: no spec properties`);
    const declared = [...src.matchAll(/^([\w:]+)\s+Property\s+(\w+)\b/gm)].map((m) => [m[2], m[1]]);
    for (const [name, t] of props) {
      const d = declared.find(([x]) => x === name);
      ok(!!d, `${script}: spec property ${name} is not declared`);
      if (d && TYPE[t]) ok(d[1].toLowerCase() === TYPE[t].toLowerCase(), `${script}: ${name} is ${d[1]} in the script, ${t} in the spec`);
      if (d && t === "object") ok(!["int", "float", "bool", "string"].includes(d[1].toLowerCase()), `${script}: ${name} object in the spec, ${d[1]} in the script`);
    }
    for (const [name] of declared) ok(props.some(([x]) => x === name), `${script}: property ${name} is not in the spec`);
    ok(!/Debug\.(Notification|MessageBox)/.test(src), `${script}: Debug.Notification or MessageBox`);
    ok(!/"[^"\n]*\b(PASS|FAIL)\b[^"\n]*"/.test(src), `${script}: a PASS or FAIL literal (facts only)`);
  }

  // registrations and handlers
  const init = body(probe, "OnQuestInit") || "";
  for (const e of PLAYER_EVENTS) {
    ok(new RegExp(`RegisterForRemoteEvent\\(player, "${e}"\\)`).test(init), `probe does not register player ${e} in OnQuestInit`);
    const h = body(probe, `Actor.${e}`);
    ok(h !== null && /\bEv\(/.test(h), `probe has no Actor.${e} handler calling Ev()`);
  }
  const reg = body(probe, "RegisterShip") || "", unreg = body(probe, "UnregisterShip") || "";
  for (const e of SHIP_EVENTS) {
    ok(reg.includes(`RegisterForRemoteEvent(akShip, "${e}")`), `probe does not register ship ${e}`);
    ok(unreg.includes(`UnregisterForRemoteEvent(akShip, "${e}")`), `probe does not unregister ship ${e}`);
    const h = body(probe, `SpaceshipReference.${e}`);
    ok(h !== null && /\bEv\(/.test(h) && /ShipSrc\(akSender\)/.test(h), `probe has no SpaceshipReference.${e} handler calling Ev() with ShipSrc`);
  }
  ok(/RegisterForPlayerTeleport\(\)/.test(init) && /RegisterForPlayerWait\(\)/.test(init), "probe misses the teleport or wait registration");

  // one wake entry
  const starts = [...probe.matchAll(/StartTimer\(DebounceSeconds, DEBOUNCE_ID\)/g)].length;
  const wake = body(probe, "Wake") || "";
  ok(starts === 1 && wake.includes("StartTimer(DebounceSeconds, DEBOUNCE_ID)"), `debounce timer started ${starts} times, or outside Wake()`);
  ok(/MuteEvents\.GetValueInt\(\) == 1/.test(wake) && /asReason != "timer"/.test(wake), "Wake() does not read the mute flag with the timer bypass");
  const evalCalls = [...probe.matchAll(/\bEvaluate\(\)/g)].length;
  const onTimer = body(probe, "OnTimer") || "";
  ok(evalCalls === 2 && onTimer.includes("Evaluate()"), "Evaluate() is called outside OnTimer");
  ok(/Wake\("timer"\)\s*\n\s*StartTimer\(FallbackSeconds, FALLBACK_ID\)/.test(onTimer), "the fallback timer does not wake and re-arm itself");
  ok((body(probe, "Evaluate") || "").includes('CheckHomeShip("wake")'), "Evaluate() does not check the home ship");
  ok((body(probe, "Actor.OnPlayerLoadGame") || "").includes('CheckHomeShip("load")'), "load does not check the home ship");
  ok(/Repoint\(akShip, "homeshipset"\)/.test(body(probe, "Actor.OnHomeShipSet") || ""), "OnHomeShipSet does not re-point");
  ok(/UnregisterShip\(old\)/.test(body(probe, "Repoint") || ""), "Repoint does not drop the old ship");

  // driver console lookup and kinds
  const m = driver.match(/Return Game\.GetFormFromFile\((0x[0-9A-Fa-f]+), "SkTr_Proto_WP013\.esm"\)/);
  ok(!!m && lock.SkTr_Proto013_Driver && parseInt(m[1], 16) === parseInt(lock.SkTr_Proto013_Driver.formId, 16), `driver console lookup ${m ? m[1] : "missing"} is not SkTr_Proto013_Driver ${lock.SkTr_Proto013_Driver && lock.SkTr_Proto013_Driver.formId}`);
  const kinds = [...driver.matchAll(/kindNames\[(\d+)\] = "([\w-]+)"/g)].map((x) => [Number(x[1]) + 1, x[2]]);
  ok(kinds.length === 17, `driver has ${kinds.length} kinds (want 17)`);
  for (const [, k] of kinds) ok(k in PRIMARY, `driver kind ${k} has no PRIMARY in session-lib.mjs`);
  if (fs.existsSync(sheetPath)) {
    const sheet = fs.readFileSync(sheetPath, "utf8");
    for (const [code, k] of kinds) ok(new RegExp(`\\|\\s*${code}\\s*\\|\\s*${k}\\s*\\|`).test(sheet), `trial sheet row "| ${code} | ${k} |" missing`);
  } else ok(false, "no trial sheet docs/parts/WP-013/bor-run.md");
  ok(![probe, driver].some((s) => /-release/.test(s)), "a -release flag in a script");
  return { problems: p, n };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--control")) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp013-harness-"));
    fs.cpSync(PROTO, tmp, { recursive: true });
    for (const [f, from, to] of CONTROL_EDITS) {
      const p = path.join(tmp, f), t = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
      if (t.split(from).length !== 2) { console.error(`FAIL control edit does not apply once in ${f}`); process.exit(1); }
      fs.writeFileSync(p, t.replace(from, to));
    }
    const { problems } = check(tmp);
    fs.rmSync(tmp, { recursive: true, force: true });
    for (const x of problems) console.log("flagged " + x);
    const want = [/does not register ship OnShipDock/, /driver console lookup 0xE04/, /debounce timer started 2 times/];
    const missed = want.filter((re) => !problems.some((x) => re.test(x)));
    if (missed.length || problems.length !== 3) { console.error(`FAIL control: ${problems.length} problems, missed ${missed.map(String)}`); process.exit(1); }
    console.log("HARNESS CONTROL FLAGGED dock-registration console-formid debounce");
    process.exit(0);
  }
  const { problems, n } = check(PROTO);
  if (problems.length) { for (const x of problems) console.error("FAIL " + x); process.exit(1); }
  console.log(`HARNESS STATIC OK checks=${n}`);
}
