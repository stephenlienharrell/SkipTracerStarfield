#!/usr/bin/env node
// WP-014 leaf-wp-014.1: writes the good fixture session logs of the prototype (tests/gates/WP-014/fixtures/session/good/)
// in the exact line formats of SkTr_Proto014.psc and SkTr_Proto014Core.psc, as a run where the engine behaves as the
// design expects (Method A catches every lethal threat, Method B misses the one-shot). They are inputs of the
// session checker's positive controls (check-session.mjs --controls), never evidence of a run.
//   node tools/gates/wp-014/make-fixtures.mjs          write them
//   node tools/gates/wp-014/make-fixtures.mjs --check  exit 1 if a committed fixture differs (prints FIXTURES FRESH)
import path from "node:path";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { REPO_ROOT, FIXTURES, USER_LOG, has } from "./lib.mjs";

const ROOT = path.resolve(REPO_ROOT, FIXTURES, "session", "good");
const CHEST_ITEMS = 7;

function Log(name, plan, method, opts = {}) {
  const L = [];
  let clock = 0;
  const t = () => { clock += 1; const s = clock % 60, m = Math.floor(clock / 60) % 60; return `[16:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}]`; };
  const line = (s) => L.push(`${t()} ${s}`);
  let n = 0, defeats = 0, captures = 0;
  const st = { line, get n() { return n; }, set n(v) { n = v; }, inc: (k) => { if (k === "d") defeats++; else captures++; } };
  if (!opts.load) {
    line("SkTr_Proto014 log opened (PC-64)");
    line("SKTR|H014|core|init loadreg=yes");
    line(`SKTR|H014|START plan=${plan} method=${method} trials=${opts.trials ?? 20} repeats=5 row=${opts.row ?? "none"}`);
    line("SKTR|H014|ready|p3d=true waited=0.000000");
    line("SKTR|H014|forms|core=[SkTr_Proto014Core <SkTr_Proto014_Core (FD090F01)>] hunter=[ActorBase < (FD080B0D)>] hostile=[ActorBase < (FD080B0C)>] mate=[ActorBase < (FD080B0E)>] nonhunter=[ActorBase < (FD080A01)>] kw=[Keyword <SkTr_KW_Spawned (FD080A14)>] expl=[Explosion <fragGrenadeExplosion (000E574F)>] brig=[Cell <SkTr_Proto014_Brig (FD090F05)>] marker=[ObjectReference < (FD090F07)>] chest=[ObjectReference < (FD090F09)>] ok=yes");
    const interior = opts.interior ? "yes" : "no";
    const cell = opts.interior ? "[Cell <SkTr_TestCell (FD080A05)>]" : "[Cell < (0000F2A1)>]";
    line(`SKTR|H014|where|when=start interior=${interior} cell=${cell} planet=[Planet <Jemison (0001A0B2)>] space=no ship=None sit=0`);
  }
  return { L, line, st, done: (p = plan) => line(`SKTR|DONE|H014|plan=${p} trials=${n} defeats=${defeats} captures=${captures} deaths=0`), cnt: () => ({ defeats, captures }), incD: () => defeats++, incC: () => captures++, nextN: () => ++n, curN: () => n };
}

function capture(g, n, tag, method, threat, qitem = "na") {
  g.line("SKTR|H014|lock|on owner=capture created=yes layers=1 move=false");
  g.line("SKTR|H014|lock|off reason=capture-end had=yes layers=0 move=true");
  const onp = qitem === "player" ? 1 : 0;
  g.line(`SKTR|H014|capture|n=${n} tag=${tag} method=${method} threat=${threat} ghost=yes faded=yes hostiles=${threat === "hostiles" ? 3 : threat === "nonhunter" ? 1 : 0} left=0 items=${CHEST_ITEMS + onp} onplayer=${onp} chest=${CHEST_ITEMS} qitem=${qitem} health=310.000000 incell=yes bleeding=no dead=no ghostend=no move=true lock=no essential=no secs=4.120000`);
  g.incC();
  g.line(`SKTR|H014|return|n=${n} back=${CHEST_ITEMS + onp} want=${CHEST_ITEMS + onp} ok=yes`);
}

function trial(g, method, threat, tag, caught = true, qitem = "na") {
  const n = g.nextN();
  g.line(`SKTR|H014|trial|n=${n} tag=${tag} method=${method} threat=${threat} maxhp=310.000000 net=${method === "B" ? "yes" : "no"}`);
  let detect = method === "A" ? "bleedout" : "threshold";
  let hp = method === "A" ? "0.000000" : "61.500000";
  if (!caught) { detect = "net"; hp = "0.000000"; }
  const by = threat === "hostiles" ? "hostile" : threat === "nonhunter" ? "nonhunter" : threat === "grenade" ? "explosion" : "none";
  g.line(`SKTR|H014|defeat|n=${n} defeat=yes detect=${detect} hp=${hp} by=${by} driver=no dead=no secs=6.250000 bleedafter=no hpnow=0.000000`);
  g.incD();
  capture(g, n, tag, method, threat, qitem);
}

function write(name, lines, exitReason = "SELF") {
  return { [name]: { log: lines.join("\n") + "\n", exit: `bat=...\nexit_reason=${exitReason.toLowerCase()}\nEXIT_REASON=${exitReason}\n` } };
}

export function goodSessions() {
  const out = {};
  for (const m of ["A", "B"]) {
    const g = Log("method-" + m.toLowerCase(), "methods", m);
    for (const th of ["hostiles", "grenade", "fall", "oneshot"]) for (let r = 0; r < 5; r++) trial(g, m, th, "methods", !(m === "B" && th === "oneshot"));
    g.done();
    Object.assign(out, write("method-" + m.toLowerCase(), g.L));
  }
  for (const [name, k, interior] of [["capture-planet", 20, false], ["capture-cell", 5, true]]) {
    const g = Log(name, "capture", "A", { trials: k, interior });
    for (let i = 0; i < k; i++) trial(g, "A", "hostiles", "capture");
    g.done();
    Object.assign(out, write(name, g.L));
  }
  {
    const g = Log("rows", "rows", "A");
    for (let i = 0; i < 5; i++) trial(g, "A", "oneshot", "qitem", true, "player");
    for (let i = 0; i < 5; i++) trial(g, "A", "nonhunter", "nonhunter");
    for (let i = 0; i < 5; i++) {
      trial(g, "A", "hostiles", "teammate");
      g.line(`SKTR|H014|row|n=${g.curN()} row=teammate matedead=no matebrig=no matedist=14.200000 matecombat=no`);
    }
    g.line("SKTR|H014|lock|on owner=rows-shutdown created=yes layers=1 move=false");
    g.line("SKTR|H014|shutdown|step=0 what=begin why=rows");
    g.line("SKTR|H014|lock|off reason=shutdown had=yes layers=0 move=true");
    g.line("SKTR|H014|shutdown|step=1 what=lock");
    g.line("SKTR|H014|shutdown|step=2 what=capture");
    g.line("SKTR|H014|shutdown|step=3 what=done move=true");
    g.line("SKTR|H014|row|n=0 row=shutdown move=true lock=no live=no essential=no");
    g.done();
    Object.assign(out, write("rows", g.L));
  }
  {
    const g = Log("survival", "survival", "A");
    for (const [mode, k] of [["hunt", 20], ["explosive", 5], ["teammate", 5]]) for (let i = 0; i < k; i++) {
      const n = g.nextN();
      g.line(`SKTR|H014|hunter|n=${n} mode=${mode} spawned=yes essential=yes`);
      const last = mode === "hunt" ? "hostile" : mode === "explosive" ? "explosion" : "teammate";
      g.line(`SKTR|H014|escape|n=${n} mode=${mode} bleed=yes lasthit=${last} dead=no ghost=yes hitsafter=2 disabled=yes standing=no driver=${mode === "explosive" ? "no" : "yes"} secs=24.500000`);
    }
    g.done();
    Object.assign(out, write("survival", g.L));
  }
  {
    const g = Log("yield", "yield", "A");
    for (let i = 0; i < 5; i++) { const n = g.nextN(); g.line(`SKTR|H014|yield|n=${n} indialogue=yes talking=yes target=yes others=2 otherscombat=2 huntercombat=no playercombat=yes`); }
    g.done();
    Object.assign(out, write("yield", g.L));
  }
  {
    const g = Log("save-stale", "savestale", "A");
    g.line("SKTR|H014|lock|on owner=stale created=yes layers=1 move=false");
    g.line("SKTR|H014|save|name=SkTr_WP014_stale kind=stale live=no lock=yes");
    g.done();
    Object.assign(out, write("save-stale", g.L));
  }
  {
    const g = Log("load-stale", "loadcheck", "A", { load: true });
    g.line("SKTR|H014|lock|load live=no had=yes layers=1 move=false");
    g.line("SKTR|H014|lock|off reason=load had=yes layers=0 move=true");
    g.line("SKTR|H014|forms|core=[SkTr_Proto014Core <SkTr_Proto014_Core (FD090F01)>] ok=yes");
    g.line("SKTR|H014|load|kind=stale move=true lock=no ghost=no essential=no");
    g.done("loadcheck");
    Object.assign(out, write("load-stale", g.L));
  }
  {
    const g = Log("save-fade", "savefade", "A");
    const n = g.nextN();
    g.line(`SKTR|H014|trial|n=${n} tag=savefade method=A threat=oneshot maxhp=310.000000 net=no`);
    g.line(`SKTR|H014|defeat|n=${n} defeat=yes detect=bleedout hp=0.000000 by=none driver=no dead=no secs=0.250000 bleedafter=no hpnow=0.000000`);
    g.incD();
    g.line("SKTR|H014|lock|on owner=capture created=yes layers=1 move=false");
    g.line("SKTR|H014|save|name=SkTr_WP014_fade kind=fade live=yes lock=yes");
    g.done();
    Object.assign(out, write("save-fade", g.L));
  }
  {
    const g = Log("load-fade", "loadcheck", "A", { load: true });
    g.nextN();
    g.line("SKTR|H014|lock|load live=yes had=yes layers=1 move=false");
    g.line("SKTR|H014|forms|core=[SkTr_Proto014Core <SkTr_Proto014_Core (FD090F01)>] ok=yes");
    g.line("SKTR|H014|lock|off reason=capture-end had=yes layers=0 move=true");
    g.line(`SKTR|H014|capture|n=1 tag=savefade method=A threat=oneshot ghost=yes faded=yes hostiles=0 left=0 items=${CHEST_ITEMS} onplayer=0 chest=${CHEST_ITEMS} qitem=na health=310.000000 incell=yes bleeding=no dead=no ghostend=no move=true lock=no essential=no secs=4.000000`);
    g.incC();
    g.line("SKTR|H014|load|kind=resumed incell=yes move=true lock=no ghost=no bleeding=no dead=no essential=no");
    g.done("loadcheck");
    Object.assign(out, write("load-fade", g.L));
  }
  return out;
}

function main() {
  const all = goodSessions();
  const stale = [];
  for (const [name, f] of Object.entries(all)) {
    const dir = path.join(ROOT, "session-" + name);
    const files = { [USER_LOG]: f.log, "exit.txt": f.exit };
    for (const [fn, text] of Object.entries(files)) {
      const p = path.join(dir, fn);
      if (has("--check")) { if (!existsSync(p) || readFileSync(p, "utf8").replace(/\r\n/g, "\n") !== text.replace(/\r\n/g, "\n")) stale.push(path.relative(REPO_ROOT, p)); }
      else { mkdirSync(dir, { recursive: true }); writeFileSync(p, text, "utf8"); }
    }
  }
  if (has("--check")) {
    if (stale.length) { for (const s of stale) console.error("FAIL stale fixture " + s); process.exitCode = 1; return; }
    console.log(`FIXTURES FRESH sessions=${Object.keys(all).length}`);
  } else console.log(`FIXTURES WRITTEN sessions=${Object.keys(all).length}`);
}
main();
