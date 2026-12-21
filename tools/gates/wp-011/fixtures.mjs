#!/usr/bin/env node
// WP-011: write the synthetic session logs the cloud gates use to test check-session.mjs and record-answer.mjs
// (tests/gates/WP-011/fixtures/sessions/). They copy the line formats of tests/gates/WP-011/bor/scripts/*.psc.
// One good log per session kind and one bad log per check, each bad log differing from the good one in the one fact
// the check must catch. usage: node fixtures.mjs [--check]   (--check: the committed files equal a fresh render ->
// FIXTURES CURRENT; else writes them -> FIXTURES WRITTEN)
import fs from "node:fs";
import path from "node:path";

const DIR = "tests/gates/WP-011/fixtures/sessions";
const T = (s) => `[12/20/2026 - 10:00:00AM] ${s}`;
const ctx = (o) => `interior=${o.interior ?? "False"} combat=${o.combat ?? "False"} gravity=${o.gravity ?? "1.000000"} controls=${o.controls ?? "True"} space=${o.space ?? "False"} pilot=${o.pilot ?? "False"} ship=${o.ship ?? "none"} devices=2`;

function s1(mut = {}) {
  const L = [T("SKTR|H011|START when=onquestinit"), T("SKTR|H011|ready|p3d=True waited=4 device=" + (mut.noDevice ? "False" : "True")),
    T("SKTR|H011|init|weapon=1 aid=1"), T("SKTR|H011|phase|name=P0")];
  let seq = 0;
  const open = (scenario, route, o = {}) => {
    seq++;
    const entries = mut.shortEntries && seq === 3 ? 25 : 40;
    L.push(T(`SKTR|H011|built|seq=${seq} term=copy entries=${entries} page1=20 page2=${entries - 20} bodies=4 lastnum=${entries - 1}.000000 ms=40`));
    const loaded = mut.loaded && seq === 2 ? "True" : "False";
    L.push(T(`SKTR|H011|open|seq=${seq} route=${route} scenario=${scenario} term=copy method=moveto act=True menu=True entered=True checks=1 ms=900 termLoaded=${loaded} sameCell=False ${ctx(o)}`));
    L.push(T(`SKTR|H011|enter|seq=${seq} menu=home term=copy`));
    L.push(T(`SKTR|H011|close|seq=${seq} how=movehome closed=True ms=300`));
  };
  for (const r of ["direct"]) { open("probe", r); L.push(T(`SKTR|H011|result|scenario=probe route=${r} term=copy method=moveto opened=True closed=True closer=movehome`)); }
  L.push(T("SKTR|H011|best|term=copy method=moveto closer=movehome"));
  const scen = [["city", {}], ["combat", { combat: mut.noCombat ? "False" : "True" }], ["zerog", { interior: "True", gravity: "0.000000" }],
    ["captured", { interior: "True", controls: "False" }]];
  for (const [s, o] of scen) {
    L.push(T(`SKTR|H011|phase|name=P scenario=${s}`));
    if (s === "combat") L.push(T("SKTR|H011|scene|name=combat enemy=True playerCombat=True waited=3"));
    for (const r of ["item_aid", "item_weapon"]) {
      L.push(T(`SKTR|H011|equip|seq=${seq + 1} base=${r === "item_aid" ? "aid" : "weapon"} auto=True`));
      open(s, r, o);
      L.push(T(`SKTR|H011|result|scenario=${s} route=${r} term=copy method=moveto opened=True closed=True closer=movehome`));
    }
  }
  L.push(T("SKTR|H011|phase|name=P3 scenario=cycles n=50"));
  const n = mut.fewCycles ? 49 : 50;
  for (let i = 1; i <= 50; i++) { open("cycles", "item_aid"); L.push(T(`SKTR|H011|cycle|n=${i} opened=${i <= n} closed=${i <= n}`)); }
  if (!mut.noDone) L.push(T(`SKTR|DONE|H011|opens=${seq} closes=${seq} results=10 cycles=${n}/50 stuck=False`));
  return L.join("\n") + "\n";
}

function d(mut = {}) {
  const L = [T("SKTR|H011|init|weapon=1 aid=1")];
  let seq = 0;
  const open = (route, o) => {
    seq++;
    L.push(T(`SKTR|H011|equip|seq=${seq} base=${route === "item_aid" ? "aid" : "weapon"} auto=False`));
    L.push(T(`SKTR|H011|built|seq=${seq} term=copy entries=40 page1=20 page2=20 bodies=4 lastnum=39.000000 ms=40`));
    L.push(T(`SKTR|H011|open|seq=${seq} route=${route} scenario=person term=copy method=moveto act=True menu=True entered=True checks=1 ms=900 termLoaded=False sameCell=False ${ctx(o)}`));
    L.push(T(`SKTR|H011|enter|seq=${seq} menu=home term=copy`));
  };
  const close = () => L.push(T(`SKTR|H011|close|seq=${seq} how=person closed=True ms=5000`));
  open("item_weapon", { interior: "False", pilot: "True", ship: "home" }); close();
  if (!mut.noSpace) { open("item_aid", { interior: "False", pilot: "True", space: "True", ship: "home" }); close(); }
  open("item_aid", { interior: "True", ship: "other" });
  for (const m of ["page1", "page2", "dossier", "home"]) L.push(T(`SKTR|H011|enter|seq=${seq} menu=${m} term=copy`));
  L.push(T(`SKTR|H011|itemrun|id=9 menu=home term=copy`)); close();
  L.push(T(`SKTR|DONE|H011D|opens=${seq} closes=${seq}`));
  return L.join("\n") + "\n";
}

const papyrusGood = [T("SkTr_Proto011_Device SKTR|H011|init|weapon=1 aid=1"), T("warning: Property X on script Y attached to Z cannot be initialized because the script no longer contains that property")].join("\n") + "\n";
// the shape of a Papyrus error with its stack, as sktr_game.py keeps it (lines with sktr/error/warning; "stack:" is
// dropped, the frames of our scripts stay); one vanilla error without our frames, which must not count
const papyrusBad = papyrusGood + T("error: Cannot call AddDynamicMenuItem() on a None object, aborting function call") + "\n"
  + "\t[SkTr_P011_Device (FD000C24)].SkTr_Proto011_Device.Rebuild() - \"SkTr_Proto011_Device.psc\" Line 362\n"
  + "\t[SkTr_P011_Device (FD000C24)].SkTr_Proto011_Device.TryOpen() - \"SkTr_Proto011_Device.psc\" Line 290\n";
const papyrusVanillaOnly = papyrusGood + T("error: Unable to bind script SomeVanillaScript to SomeRef because their base types do not match") + "\n"
  + T("SkTr_Proto011_Device SKTR|H011|built|seq=1") + "\n";

// The game logs a string literal in the case it first met anywhere in the Papyrus VM (bor b22: "ref" printed "Ref"):
// the same good logs with their value tokens (and two keys) in other cases must pass; the folded S1 log with one
// genuinely wrong scenario token ("Kombat") must still be refused (the control).
const fold = (t) => t.replace(/scenario=city/g, "scenario=City").replace(/scenario=combat/g, "scenario=COMBAT")
  .replace(/route=item_aid/g, "route=Item_Aid").replace(/route=item_weapon/g, "route=ITEM_WEAPON").replace(/scenario=person/g, "scenario=Person")
  .replace(/how=person/g, "how=Person").replace(/menu=page1/g, "menu=Page1").replace(/menu=dossier/g, "menu=Dossier")
  .replace(/ship=other/g, "ship=Other").replace(/termLoaded=/g, "TermLoaded=").replace(/SKTR\|H011\|START/g, "SKTR|H011|Start");
const files = {
  "s1-casefold.log": fold(s1()), "s1-casefold-wrong.log": fold(s1()).replace(/scenario=COMBAT/g, "scenario=Kombat"), "d-casefold.log": fold(d()),
  "s1-good.log": s1(), "s1-no-device.log": s1({ noDevice: true }), "s1-no-done.log": s1({ noDone: true }),
  "s1-no-combat.log": s1({ noCombat: true }), "s1-loaded.log": s1({ loaded: true }), "s1-short.log": s1({ shortEntries: true }),
  "s1-few-cycles.log": s1({ fewCycles: true }), "d-good.log": d(), "d-no-space.log": d({ noSpace: true }),
  "papyrus-good.log": papyrusGood, "papyrus-errors.log": papyrusBad, "papyrus-vanilla-error.log": papyrusVanillaOnly,
};
const check = process.argv.includes("--check");
let bad = 0;
for (const [n, body] of Object.entries(files)) {
  const p = path.join(DIR, n);
  if (check) { if (!fs.existsSync(p) || fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n") !== body) { console.error(`STALE ${p}`); bad++; } }
  else { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(p, body); }
}
if (check) { if (bad) process.exit(1); console.log(`FIXTURES CURRENT files=${Object.keys(files).length}`); }
else console.log(`FIXTURES WRITTEN files=${Object.keys(files).length}`);

// A synthetic bor evidence folder (tests/gates/WP-011/fixtures/evidence-good/) on which every check-bor-evidence.mjs
// mode passes, so the cloud gates show the checker can pass as well as refuse. Hashes are made up.
const H = (c) => c.repeat(64);
const ev = {
  "vanilla.json.meta": JSON.stringify({ format: "sktr-wp011-vanilla-meta/1", exit: 0, sha256: H("a"), path: "scratch/WP011/vanilla.json" }) + "\n",
  "vanilla.txt": "COMMAND=dotnet run ... vanilla\nEXIT=0\nVANILLA OK menus=900 templateMenus=12 taggedMenus=300 weapons=800 ingestibles=900 terminals=200 stringsOk=4000\n",
  "vanilla-tags.json": JSON.stringify({ format: "sktr-wp011-vanilla-tags/1", vanillaSha256: H("a"), counts: { templateMenus: 12 } }) + "\n",
  "build.json": JSON.stringify({ format: "sktr-wp011-build/1", plugins: { "SkTr_Proto_WP011.esm": { exit: 0, sha256: H("b") }, "SkTr_Proto_WP011_Auto.esm": { exit: 0, sha256: H("c") } } }) + "\n",
  "build-proto.txt": "EXIT=0\nVERIFY OK records=37\nBUILD OK SkTr_Proto_WP011.esm\n",
  "build-auto.txt": "EXIT=0\nVERIFY OK records=1\nBUILD OK SkTr_Proto_WP011_Auto.esm\n",
  "render.txt": "EXIT=0\nRENDER OK tests/gates/WP-011/bor/proto/records/proto011-items.json\n",
  "compile.json": JSON.stringify({ format: "sktr-wp011-compile/1", release_flag: false, scripts: { "SkTr_Proto011_Device.psc": { exit: 0, pex: H("d") }, "SkTr_Proto011_Auto.psc": { exit: 0, pex: H("e") } } }) + "\n",
  "compile.txt": "COMMAND=PapyrusCompiler.exe SkTr_Proto011_Device.psc -f=Starfield_Papyrus_Flags.flg\nEXIT=0\n",
  "deploy.json": JSON.stringify({ format: "sktr-wp011-deploy/1", mod: "SkTr-Proto-WP011", files: { "SkTr_Proto_WP011.esm": H("b"), "SkTr_Proto_WP011_Auto.esm": H("c"), "Scripts/SkTr_Proto011_Device.pex": H("d"), "Scripts/SkTr_Proto011_Auto.pex": H("e") } }) + "\n",
  "s1/exit.txt": "EXIT_REASON=SELF\n", "s1/SkTr_Harness011.user.log": files["s1-good.log"], "run-s1-console.txt": "COMMAND=...\nEXIT=0\n",
  "s1-shots.json": JSON.stringify({ format: "sktr-wp011-shots/1", shots: [{ name: "probe-copy-moveto", exit: 0, sha256: H("f") }] }) + "\n",
  "d/exit.txt": "EXIT_REASON=SELF\n", "d/SkTr_Harness011.user.log": files["d-good.log"], "run-d-console.txt": "COMMAND=...\nEXIT=0\n",
  "proto/SkTr_Proto_WP011.esm.sha256": `${H("b")}  SkTr_Proto_WP011.esm\n`, "proto/SkTr_Proto_WP011_Auto.esm.sha256": `${H("c")}  SkTr_Proto_WP011_Auto.esm\n`,
};
const EVD = "tests/gates/WP-011/fixtures/evidence-good";
let evBad = 0;
for (const [n, body] of Object.entries(ev)) {
  const p = path.join(EVD, n);
  if (check) { if (!fs.existsSync(p) || fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n") !== body) { console.error(`STALE ${p}`); evBad++; } }
  else { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); }
}
if (check && evBad) process.exit(1);
if (check) console.log(`EVIDENCE FIXTURE CURRENT files=${Object.keys(ev).length}`);
