#!/usr/bin/env node
// WP-018: writes the synthetic harness logs under tests/gates/WP-018/fixtures/ that the cloud gates of leaf-wp-018.1
// run the session checker and the answer recorder on (good, a well-evidenced No, and incomplete logs as positive
// controls). The lines follow SkTr_Proto018_Harness.psc's formats; Bools as the game prints them (True/False).
// --check: compare with the committed files instead of writing (prints FIXTURES FRESH files=<n>).
import fs from "node:fs";
import path from "node:path";
import { WP, args } from "./lib.mjs";

const { has } = args();
const OUT = path.join(WP, "fixtures");
const T = (i) => `[12/20/2026 - 09:00:${String(i % 60).padStart(2, "0")}PM]`;
function log(lines) { return lines.map((l, i) => `${T(i)} ${l}`).join("\n") + "\n"; }

function bounty({ surrenderOk = true } = {}) {
  return [
    "SKTR|H018|bounty|case=alive step=setup started=True target=[Actor < (FF000D01)>] filled=yes wantedav=3.000000 kwdead=no kwalive=yes amount=1234.000000 spawnchance=41.000000",
    "SKTR|H018|bounty|case=alive step=combat incombat=yes enemyfac=yes",
    `SKTR|H018|bounty|case=alive step=surrender incombat=${surrenderOk ? "no" : "yes"} enemyfac=no kwsurr=yes furn=yes furnbase=yes furndist=12 using=no sitstate=0 stage600=True`,
    "SKTR|H018|bounty|case=alive step=reward before=0 after=1234 delta=1234 amount=1234 wantedav=4.000000 total=0.000000",
    "SKTR|H018|bounty|case=dead step=setup started=True target=[Actor < (FF000D02)>] filled=yes wantedav=2.000000 kwdead=yes kwalive=no amount=2345.000000 spawnchance=30.000000",
    "SKTR|H018|bounty|case=dead step=kill dead=yes stage700=True stage950=False waited=0.500000",
    "SKTR|H018|bounty|case=dead step=reward before=0 after=2345 delta=2345 amount=2345 wantedav=4.000000 total=0.000000",
    "SKTR|H018|bounty|case=control step=setup started=True target=[Actor < (FF000D03)>] filled=yes wantedav=3.000000 kwdead=no kwalive=yes amount=3456.000000 spawnchance=21.000000",
    "SKTR|H018|bounty|case=control step=kill dead=yes stage700=False stage950=True waited=0.500000",
    "SKTR|H018|bounty|case=control step=reward before=0 after=0 delta=0 amount=3456 wantedav=4.000000 total=0.000000",
  ];
}

function city(name, { allyJoin = 2, enemyJoin = 3, restoredJoin = 0 } = {}) {
  const gh = (rel) => (rel === "ally" ? 2 : rel === "enemy" ? 1 : 0);
  const ph = (p, rel, watch, joined) =>
    `SKTR|H018|phase|city=${name} name=${p} relation=${rel} hunter=yes quarry=${watch === "quarry" ? "yes" : "no"} react_gh=${gh(rel)} react_hg=${gh(rel)} watch=${watch} joined=${joined} maxjoined=${joined} incombat=${joined} guards=4 samples=40`;
  return [
    `SKTR|H018|city|name=${name} moved=yes p3d=True interior=no waited=4.500000`,
    `SKTR|H018|guard|city=${name} i=0 ref=[Actor < (00123456)>] real=yes fac=yes dead=no dist=2100`,
    `SKTR|H018|guard|city=${name} i=1 ref=[Actor < (00123457)>] real=yes fac=yes dead=no dist=3400`,
    `SKTR|H018|guard|city=${name} i=2 ref=[Actor < (FF000E01)>] real=no fac=yes dead=no dist=700`,
    `SKTR|H018|guard|city=${name} i=3 ref=[Actor < (FF000E02)>] real=no fac=yes dead=no dist=710`,
    `SKTR|H018|guards|city=${name} real=2 spawned=2 total=4 samples=300`,
    ph("baseline", "none", "quarry", 0),
    ph("ally", "ally", "quarry", allyJoin),
    `SKTR|H018|linger|city=${name} after=ally targeting=1 incombat=2`,
    ph("ally_restored", "neutral", "quarry", restoredJoin),
    ph("enemy", "enemy", "hunter", enemyJoin),
    `SKTR|H018|linger|city=${name} after=enemy targeting=2 incombat=2`,
    ph("enemy_restored", "neutral", "hunter", restoredJoin),
  ];
}

const head = (mode) => ["SKTR|H018|START when=start", `SKTR|H018|ready|p3d=True waited=3.000000 interior=${mode === "scan" ? "yes" : "no"} mode=${mode}`,
  "SKTR|H018|forms|missing=0 names="];

function scan(ans, { scanned = ["A", "B", "C", "D"] } = {}) {
  const setups = { A: "control", B: "crimes", C: "crimes_wanted", D: "wanted" };
  const lines = [];
  for (const [l, s] of Object.entries(setups)) {
    const w = s.includes("wanted") ? "1.000000" : "0.000000";
    const amt = s.includes("crimes") ? "500.000000" : "0.000000";
    lines.push(`SKTR|H018|scanactor|label=${l} setup=${s} ref=[Actor < (FF000F0${l.charCodeAt(0) - 64})>] wantedav=${w} amount=${amt} scannedav=0.000000 kwdead=${w === "1.000000" ? "yes" : "no"} kwalive=${w === "1.000000" ? "yes" : "no"} sfta00done=False`);
  }
  for (const l of scanned) lines.push(`SKTR|H018|scanned|label=${l} ref=[Actor < (FF000F0${l.charCodeAt(0) - 64})>]`);
  const btn = { red: 0, notred: 1, unsure: 2 };
  for (const [l, a] of Object.entries(ans)) lines.push(`SKTR|H018|scananswer|label=${l} button=${btn[a]} answer=${a}`);
  lines.push(ans.B === "red" || ans.C === "red" || ans.D === "red" ? "SKTR|H018|scandetail|button=0 answer=details" : "SKTR|H018|scandetail|button=2 answer=nonered");
  for (const l of Object.keys(setups)) lines.push(`SKTR|H018|scanstate|label=${l} isscanned=${scanned.includes(l) ? "yes" : "no"} scannedav=0.000000 events=${scanned.includes(l) ? 1 : 0}`);
  lines.push(`SKTR|DONE|H018|mode=scan answers=4 scanned=${scanned.length}`);
  return lines;
}

const files = {
  "session-sec-good.user.log": log([...head("sec"), ...bounty(), ...city("na"), ...city("akila"), "SKTR|DONE|H018|mode=sec bounty=3 cities=2"]),
  "session-sec-weak.user.log": log([...head("sec"), ...bounty({ surrenderOk: false }), ...city("na", { allyJoin: 0, enemyJoin: 0 }), ...city("akila", { allyJoin: 0, enemyJoin: 0 }), "SKTR|DONE|H018|mode=sec bounty=3 cities=2"]),
  "session-sec-incomplete.user.log": log([...head("sec"), ...bounty().filter((l) => !/case=control/.test(l)), ...city("na").filter((l) => !/name=enemy_restored/.test(l)), "SKTR|DONE|H018|mode=sec bounty=2 cities=1"]),
  "session-scan-good.user.log": log([...head("scan"), ...scan({ A: "notred", B: "red", C: "red", D: "notred" })]),
  "session-scan-nored.user.log": log([...head("scan"), ...scan({ A: "notred", B: "notred", C: "notred", D: "notred" })]),
  "session-scan-controlred.user.log": log([...head("scan"), ...scan({ A: "red", B: "red", C: "red", D: "red" })]),
};
fs.mkdirSync(OUT, { recursive: true });
let stale = 0;
for (const [n, body] of Object.entries(files)) {
  const p = path.join(OUT, n);
  if (has("--check")) { if (!fs.existsSync(p) || fs.readFileSync(p, "utf8") !== body) { console.error(`FAIL stale fixture ${n} (run make-fixtures.mjs)`); stale++; } }
  else fs.writeFileSync(p, body);
}
if (stale) process.exit(1);
console.log(has("--check") ? `FIXTURES FRESH files=${Object.keys(files).length}` : `FIXTURES WRITTEN files=${Object.keys(files).length}`);
