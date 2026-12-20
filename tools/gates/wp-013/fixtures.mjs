#!/usr/bin/env node
// WP-013: synthetic probe logs for the cloud gates of the bor checkers (leaf-wp-013.1). They follow the line grammar of
// SkTr_Proto013_Probe.psc / SkTr_Proto013_Driver.psc and the game's word case (Bools as true/false, forms as
// "[Type <EditorID (FormID)>]"). Fixture sets under tests/gates/WP-013/fixtures/:
//   sessions-good/   every part as hoped: API facts right, 20 load sessions, FT 20+20, two wait places, a PLAY session
//                    with 20 trials of every kind, the three home-ship cases and a Crimson Fleet kill priced once.
//   sessions-bad/    the same with injected faults: the mute window lets an event wake through and a Crimson Fleet
//                    kill is priced twice (API); load03 logs no LOADGAME; a stale-ship event after the switch-back; every
//                    Cydonia trial misses its location change and is woken only by teleport (a single source); the
//                    fleet kill priced twice; one place's 24-hour timer fires twice; the first grav jump logs no state 1.
//   sessions-partial/ good, except that the Cydonia trials miss OnLocationChange (the reported bug) and only teleport
//                    wakes them: the answer must be Partial, not Yes and not No.
// Usage: node tools/gates/wp-013/fixtures.mjs --write | --check (the committed files equal a fresh generation).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const OUT = path.join(REPO, "tests", "gates", "WP-013", "fixtures");
const FRONTIER = "[SpaceshipReference <Frontier_ModularREF (0003F7E8)>]";
const BOUGHT = "[SpaceshipReference < (FF00A1B2)>]";
const TAKEN = "[SpaceshipReference < (FF00A2C3)>]";

class Log {
  constructor() { this.lines = []; this.rt = 100.0; this.gt = 1.5; this.e = 0; this.wake = 0; this.sec = 0; }
  stamp() { return ` rt=${this.rt.toFixed(3)} gt=${this.gt.toFixed(6)}`; }
  tick(s = 1) { this.rt += s; this.gt += s / 86400 * 20; this.sec += s; }
  clock() { const t = 12 * 3600 + Math.floor(this.sec); const h = String(Math.floor(t / 3600) % 24).padStart(2, "0"), m = String(Math.floor(t / 60) % 60).padStart(2, "0"), s = String(t % 60).padStart(2, "0"); return `[${h}:${m}:${s}]`; }
  add(s) { this.lines.push(`${this.clock()} SKTR|${s}`); }
  ev(kind, detail, src, wake) { this.e++; this.add(`EV|${kind}|${detail} src=${src} e=${this.e}${this.stamp()}`); this.tick(0.2); return wake; }
  wakeLine(reasons, extra = "") { this.wake++; this.tick(2); this.add(`WAKE|n=${this.wake} reasons=${reasons.join("+")} bounty=0 price=${extra || 0}${this.stamp()}`); }
  text() { return this.lines.join("\n") + "\n"; }
}

function head(log, mode, sid) {
  log.add(`PROBE|init fallback=30.0 debounce=2.0${log.stamp()}`);
  log.add(`SHIP|repoint why=init from=None to=None alias=true${log.stamp()}`);
  log.tick(12);
  log.add(`DRIVER|start mode=${mode} session=${sid} when=start waited=3.0 place=na cell=[Cell <NewAtlantisSpaceport (00012345)>]${log.stamp()}`);
}
function giveShip(log) {
  log.ev("HOMESHIPSET", `ship=${FRONTIER} previous=None`, "na");
  log.add(`SHIP|repoint why=homeshipset from=None to=${FRONTIER} alias=true${log.stamp()}`);
  log.wakeLine(["homeship"]);
  log.tick(5);
  log.add(`DRIVER|homeship given=true ship=${FRONTIER} cell=[Cell < (0001ABCD)>]${log.stamp()}`);
}
function done(log, mode, sid) { log.add(`DONE|P013|mode=${mode} session=${sid} when=start${log.stamp()}`); }

function api(fault) {
  const log = new Log();
  head(log, "API", "api");
  giveShip(log);
  for (const fac of ["uc", "freestar"]) {
    log.tick(7);
    log.add(`API|crime fac=${fac} t0=0 nv0=0 v0=0 t1=250 nv1=250 v1=0 t2=400 nv2=250 v2=150 t3=0 nv3=0 v3=0 t4=0${log.stamp()}`);
  }
  let price = 0;
  const kill = (tag, fleet, muted) => {
    const p0 = price;
    log.tick(2);
    const victim = `[Actor < (FF00C${String(tag.length)}${tag[tag.length - 1] === "1" ? "01" : tag[tag.length - 1] === "2" ? "02" : "09"})>]`;
    log.ev("KILL", `victim=${victim} fleet=${fleet}`, "na");
    if (muted) log.add(`MUTED|kill|${log.stamp()}`);
    if (fleet) {
      price += 100;
      log.add(`PRICE|add=100 via=player victim=${victim} total=${price}${log.stamp()}`);
      if (fault === "bad") { price += 100; log.add(`PRICE|add=100 via=ship victim=${victim} total=${price}${log.stamp()}`); }
    }
    if (!muted) log.wakeLine(["kill"], price);
    log.tick(3);
    log.add(`API|kill tag=${tag} spawned=true victim=${victim} fleet=${fleet} dead=true price0=${p0} price1=${price}${log.stamp()}`);
  };
  kill("cf1", true); kill("cf2", true); kill("spacer", false);
  log.add(`MUTE|on period=30.0${log.stamp()}`);
  kill("muted", false, true);
  log.tick(25);
  log.wakeLine(["timer"], price);
  if (fault === "bad") { log.tick(3); log.ev("LOCCHANGE", "old=None new=None", "na"); log.wakeLine(["loc"], price); }
  log.tick(28);
  log.wakeLine(["timer"], price);
  log.tick(20);
  log.add(`MUTE|off${log.stamp()}`);
  log.tick(8);
  log.add(`DRIVER|save requested name=SkTr013_api${log.stamp()}`);
  done(log, "API", "api");
  return log.text();
}

function load(i, fault) {
  const log = new Log();
  log.tick(i);
  if (!(fault === "bad" && i === 3)) { log.ev("LOADGAME", `ship=${FRONTIER}`, "na"); log.ev("LOCCHANGE", "old=None new=[Location < (00012345)>]", "na"); log.wakeLine(["loc", "load"]); }
  log.tick(10);
  log.add(`DRIVER|start mode=LOAD session=load${String(i).padStart(2, "0")} when=load waited=1.0 place=na cell=[Cell < (00012345)>]${log.stamp()}`);
  log.add(`TRIAL|kind=load n=1 home=${FRONTIER} piloted=None${log.stamp()}`);
  log.tick(5);
  done(log, "LOAD", `load${String(i).padStart(2, "0")}`);
  return log.text();
}

function ft() {
  const log = new Log();
  head(log, "FT", "ft");
  giveShip(log);
  for (let i = 1; i <= 20; i++) {
    for (const k of ["ft-ship", "ft-interior"]) {
      log.add(`TRIAL|kind=${k} n=${i} home=${FRONTIER} piloted=None${log.stamp()}`);
      log.tick(6);
      log.ev("TELEPORT", "loc=[Location < (00012345)>]", "na");
      log.ev("LOCCHANGE", "old=[Location < (1)>] new=[Location < (2)>]", "na");
      log.wakeLine(["loc", "teleport"]);
      log.tick(10);
      log.add(`ARRIVE|kind=${k} n=${i} waited=5.0 dist=12.0 cell=[Cell < (1)>]${log.stamp()}`);
    }
  }
  done(log, "FT", "ft");
  return log.text();
}

function wait(place, fault) {
  const log = new Log();
  head(log, "WAIT", "wait" + place);
  log.add(`WAITT|place=${place} phase=before gh=10.000000${log.stamp()}`);
  log.tick(6); log.gt += 1 / 24;
  log.add(`WAITT|place=${place} phase=after1 hours=1 gh=${place === "na" ? "10.020000" : "10.040000"} timer24=0${log.stamp()}`);
  log.tick(6); log.gt += 26 / 24;
  log.add(`WAITT|place=${place} timer24 fired count=1${log.stamp()}`);
  if (fault === "bad" && place === "slow") log.add(`WAITT|place=${place} timer24 fired count=2${log.stamp()}`);
  log.tick(10);
  const n = fault === "bad" && place === "slow" ? 2 : 1;
  log.add(`WAITT|place=${place} phase=after26 hours=26 gh=12.000000 timer24=${n}${log.stamp()}`);
  log.tick(10);
  log.add(`WAITT|place=${place} phase=final timer24=${n}${log.stamp()}`);
  done(log, "WAIT", "wait" + place);
  return log.text();
}

function play(fault) {
  const log = new Log();
  log.add(`DRIVER|start mode=PLAY session=play when=load waited=1.0 place=na cell=[Cell < (1)>]${log.stamp()}`);
  let home = FRONTIER;
  const counts = {};
  const mark = (k) => { counts[k] = (counts[k] || 0) + 1; log.add(`TRIAL|kind=${k} n=${counts[k]} home=${home} piloted=None${log.stamp()}`); log.tick(5); };
  const trial = (k) => {
    mark(k);
    switch (k) {
      case "gravjump":
        for (const s of (fault === "bad" && counts.gravjump === 1 ? [0, 2] : [0, 1, 2])) log.ev("GRAVJUMP", `state=${s} dest=[Location < (3)>]`, "current");
        log.ev("LOCCHANGE", "old=[Location < (1)>] new=[Location < (3)>]", "na");
        log.wakeLine(["loc", "jump"]); break;
      case "landing": case "takeoff":
        log.ev(k.toUpperCase(), "complete=false", "current"); log.ev(k.toUpperCase(), "complete=true", "current");
        log.ev("LOCCHANGE", "old=[Location < (1)>] new=[Location < (4)>]", "na");
        log.wakeLine(["loc", k]); break;
      case "dock-station": case "dock-ship": case "undock-station": case "undock-ship": {
        const ev = k.startsWith("dock") ? "DOCK" : "UNDOCK";
        log.ev(ev, "complete=false docking=x parent=y", "current"); log.ev(ev, "complete=true docking=x parent=y", "current");
        if (ev === "DOCK") log.ev("SHIPEXIT", "ship=x", "na");
        log.ev("TELEPORT", "loc=[Location < (5)>]", "na");
        log.wakeLine([ev.toLowerCase(), "teleport"]); break;
      }
      case "ft-ship": case "loaddoor": case "lift":
        log.ev("TELEPORT", "loc=[Location < (6)>]", "na"); log.ev("LOCCHANGE", "old=a new=b", "na");
        log.wakeLine(["loc", "teleport"]); break;
      case "cydonia":
        log.ev("TELEPORT", "loc=[Location < (7)>]", "na");
        if (fault === "good") { log.ev("LOCCHANGE", "old=a new=b", "na"); log.wakeLine(["loc", "teleport"]); }
        else log.wakeLine(["teleport"]);
        break;
      case "buy":
        log.ev("BUYSHIP", `ship=${BOUGHT}`, "na");
        log.ev("HOMESHIPSET", `ship=${BOUGHT} previous=${home}`, "na");
        log.add(`SHIP|repoint why=homeshipset from=${home} to=${BOUGHT} alias=true${log.stamp()}`); home = BOUGHT;
        log.wakeLine(["homeship"]); break;
      case "capture":
        log.add(`CASE|capture placed=true ship=${TAKEN} previous=${home} set=true home=${TAKEN}${log.stamp()}`);
        log.ev("HOMESHIPSET", `ship=${TAKEN} previous=${home}`, "na");
        log.add(`SHIP|repoint why=homeshipset from=${home} to=${TAKEN} alias=true${log.stamp()}`); home = TAKEN;
        log.wakeLine(["homeship"]); break;
      case "switchback":
        log.ev("HOMESHIPSET", `ship=${FRONTIER} previous=${home}`, "na");
        log.add(`SHIP|repoint why=homeshipset from=${home} to=${FRONTIER} alias=true${log.stamp()}`); home = FRONTIER;
        log.wakeLine(["homeship"]);
        if (fault === "bad") log.ev("LANDING", "complete=true", "stale");
        break;
      case "fleetkill":
        log.ev("SHIPKILL", "victim=[SpaceshipReference < (FF00B001)>] fleet=true", "current");
        log.add(`PRICE|add=100 via=ship victim=[SpaceshipReference < (FF00B001)>] total=100${log.stamp()}`);
        if (fault === "bad") log.add(`PRICE|add=100 via=player victim=[SpaceshipReference < (FF00B002)>] total=200${log.stamp()}`);
        else log.add(`PRICE|again via=player victim=[SpaceshipReference < (FF00B001)>] total=100${log.stamp()}`);
        log.ev("KILL", "victim=[SpaceshipReference < (FF00B001)>] fleet=true", "na");
        log.wakeLine(["kill"]); break;
      case "crime":
        log.ev("CRIMEGOLD", "faction=[Faction <CrimeFactionUC (0005BD93)>] gold=25 type=1", "na");
        log.wakeLine(["crime"]); break;
      default: break;
    }
    log.tick(20);
  };
  const twenty = ["gravjump", "ft-ship", "landing", "takeoff", "dock-station", "undock-station", "dock-ship", "undock-ship", "loaddoor", "cydonia", "lift"];
  for (let i = 0; i < 20; i++) for (const k of twenty) trial(k);
  for (const c of ["buy", "capture", "switchback"]) { trial(c); trial("gravjump"); trial("landing"); trial("dock-station"); }
  trial("fleetkill");
  trial("crime");
  log.add(`DONE|P013|mode=PLAY session=play when=load${log.stamp()}`);
  return log.text();
}

export function generate() {
  const sets = {};
  for (const [name, fault] of [["sessions-good", "good"], ["sessions-bad", "bad"], ["sessions-partial", "partial"]]) {
    const f = {};
    const put = (sid, text) => { f[`${sid}/SkTr_Probe013.user.log`] = text; };
    put("api", api(fault === "bad" ? "bad" : "good"));
    for (let i = 1; i <= 20; i++) put(`load${String(i).padStart(2, "0")}`, load(i, fault));
    put("ft", ft());
    put("waitna", wait("na", fault));
    put("waitslow", wait("slow", fault));
    put("play", play(fault));
    sets[name] = f;
  }
  return sets;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sets = generate();
  let stale = 0, files = 0;
  for (const [set, f] of Object.entries(sets)) for (const [rel, text] of Object.entries(f)) {
    const p = path.join(OUT, set, ...rel.split("/"));
    files++;
    if (process.argv.includes("--write")) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); }
    else if (!fs.existsSync(p) || fs.readFileSync(p, "utf8") !== text) { console.error(`FAIL stale fixture ${path.relative(REPO, p)}`); stale++; }
  }
  if (stale) process.exit(1);
  console.log(`FIXTURES ${process.argv.includes("--write") ? "WRITTEN" : "CURRENT"} files=${files}`);
}
