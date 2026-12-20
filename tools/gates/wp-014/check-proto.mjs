#!/usr/bin/env node
// WP-014 leaf-wp-014.1: the dev-only prototype plugin SkTr_Proto_WP014 as the records generator plans and builds it.
//   (default)   plans tests/gates/WP-014/bor/harness/records with its frozen lock (no FormID may change), judges the
//               plan (rules below), builds it in the cloud (--data none) exactly as wp014_runs.py build does on bor,
//               checks the .esm with the independent Node header check (masters exactly Starfield.esm, own == records:
//               no vanilla record edited, D26) and the WP-206 alias layout check (ALFG/VTCK on all seven aliases),
//               and judges the Mutagen read-back with the same rules.
//               -> "PROTO OK records=<n> own=<n> block=000F00-000FFF aliases=7 essential=PlayerEssential,Hunter readback=clean"
//   --controls  every committed one-line edit of the spec in fixtures/spec-controls.json is flagged with its code
//               (planned only; no build), a comment-only edit passes, and three edits of the real plan that no spec
//               edit can reach (a second master, a FormID outside the block, properties out of order) are flagged. -> "PROTO CONTROLS OK clean=pass flagged=<n>/<n>"
// Rules (codes):
//   P_MASTERS   masters exactly [Starfield.esm] (the prototype reaches SkipTracer.esm only by GetFormFromFile)
//   P_BLOCK     every FormID inside the WP-014 block 000F00-000FFF (records.config.json blocks)
//   P_START     both prototype quests start-game enabled
//   P_ALIASES   aliases 0..6 are PlayerEssential, Hunter, Hostile0-2, QuestItem, Teammate, all Optional; Essential
//               only on PlayerEssential (method A, filled only during a live strike) and Hunter (G-59); QuestObject
//               only on QuestItem
//   P_PROPS     each quest script's properties are in name order and equal the script's declared properties
//   P_IDS       every *Id property equals the lock's local FormID of its record (own lock or plugin/records lock), and
//               ExplosionId is fragGrenadeExplosion 0E574F of Starfield.esm (read in an SF1Edit dump)
//   P_YIELD     the dev greeting is said only while SkTr_Proto014_G_Yield == 1
//   P_PERSIST   the brig marker and the gear chest are persistent references (MoveTo and GetFormFromFile targets)
import path from "node:path";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { py, tmpDir, rmTree, fromRoot, readText, properties, has, finish, loadJson, REPO_ROOT,
  HARNESS_CONFIG, HARNESS_SPEC, HARNESS_LOCK, DRIVER_PSC, CORE_PSC, CORE_LOCK, FIXTURES } from "./lib.mjs";

const PLUGIN = "SkTr_Proto_WP014.esp";
export const OWN_IDS = { CoreQuestId: "SkTr_Proto014_Core", HarnessQuestId: "SkTr_Proto014_Quest", BrigCellId: "SkTr_Proto014_Brig",
  BrigMarkerId: "SkTr_Proto014_Brig_Marker", GearChestId: "SkTr_Proto014_Brig_GearChest", YieldGlobalId: "SkTr_Proto014_G_Yield" };
export const CORE_IDS = { HunterId: "SkTr_Grunt_T2_Tracker", HostileId: "SkTr_Grunt_T1_Fleet", TeammateId: "SkTr_Grunt_T2_Fleet",
  NonHunterId: "SkTr_Debug_AuditProbe", FacTrackerId: "SkTr_Fac_TrackerHunters", FacFleetId: "SkTr_Fac_FleetHunters", KwSpawnedId: "SkTr_KW_Spawned" };
const ALIASES = [["PlayerEssential", ["Essential", "Optional"]], ["Hunter", ["Essential", "Optional"]], ["Hostile0", ["Optional"]],
  ["Hostile1", ["Optional"]], ["Hostile2", ["Optional"]], ["QuestItem", ["Optional", "QuestObject"]], ["Teammate", ["Optional"]]];

function planSpecs(specDir, lockPath) {
  const d = tmpDir("wp014-plan-");
  try {
    const cfg = loadJson(HARNESS_CONFIG);
    const lock = path.join(d, "lock.json");
    copyFileSync(lockPath, lock);
    cfg.specDir = specDir; cfg.lockFile = lock; cfg.outDir = path.join(d, "out");
    const conf = path.join(d, "c.json");
    writeFileSync(conf, JSON.stringify(cfg));
    const out = path.join(d, "plan.json");
    const r = py([fromRoot("tools", "records", "sktr_records.py"), "--config", conf, "plan", "--frozen", "--no-lock-write", "--out", out]);
    if (r.code !== 0) return { error: r.all.trim().split(/\r?\n/).slice(-4).join(" | ") };
    return { plan: JSON.parse(readFileSync(out, "utf8")), out: r.out };
  } finally { rmTree(d); }
}

// Judges a plan (or a Mutagen read-back of the same shape) against the rules. Returns [[code, text], ...].
export function judge(plan, { driverPsc, corePsc, ownLock, coreLock }) {
  const f = [];
  const flag = (c, t) => f.push([c, t]);
  const recs = plan.records;
  const byEdid = Object.fromEntries(recs.map((r) => [r.editorId, r]));
  const masters = (plan.masters || []).map((m) => (typeof m === "string" ? m : m.name || m.master));
  if (JSON.stringify(masters) !== JSON.stringify(["Starfield.esm"])) flag("P_MASTERS", `masters ${JSON.stringify(masters)}`);
  for (const r of recs) { const n = parseInt(r.formId, 16); if (!(n >= 0xf00 && n <= 0xfff)) flag("P_BLOCK", `${r.editorId} ${r.formId} outside 000F00-000FFF`); }
  const scripts = { SkTr_Proto014_Quest: ["SkTr_Proto014", driverPsc], SkTr_Proto014_Core: ["SkTr_Proto014Core", corePsc] };
  for (const [q, [sname, psc]] of Object.entries(scripts)) {
    const r = byEdid[q];
    if (!r) { flag("P_START", `${q} missing`); continue; }
    if (!(r.flags || []).includes("StartGameEnabled")) flag("P_START", `${q} is not start-game enabled`);
    const s = (r.scripts || []).find((x) => x.name === sname);
    if (!s) { flag("P_PROPS", `${q} has no script ${sname}`); continue; }
    const names = s.properties.map((p) => p.name);
    const ord = (a, b) => (a.toLowerCase() < b.toLowerCase() ? -1 : a.toLowerCase() > b.toLowerCase() ? 1 : 0);
    const sorted = [...names].sort(ord);
    if (names.join() !== sorted.join()) flag("P_PROPS", `${q} properties not in name order`);
    const declared = properties(psc).filter((p) => p.kind === "auto").map((p) => p.name).sort(ord);
    if (sorted.join() !== declared.join()) flag("P_PROPS", `${q} properties [${sorted}] differ from ${sname}'s Auto properties [${declared}]`);
    for (const p of s.properties) {
      const ownE = OWN_IDS[p.name], coreE = CORE_IDS[p.name];
      if (ownE) { const id = ownLock.ids[ownE]; if (!id || Number(p.value) !== parseInt(id.formId, 16)) flag("P_IDS", `${p.name}=${p.value}, the lock has ${ownE} ${id ? id.formId : "none"}`); }
      if (coreE) { const id = coreLock.ids[coreE]; if (!id || Number(p.value) !== parseInt(id.formId, 16)) flag("P_IDS", `${p.name}=${p.value}, plugin/records lock has ${coreE} ${id ? id.formId : "none"}`); }
      if (p.name === "ExplosionId" && Number(p.value) !== 0x0e574f) flag("P_IDS", `ExplosionId=${p.value}, want 939855 (0E574F fragGrenadeExplosion)`);
      if (p.name === "ExplosionPlugin" && p.value !== "Starfield.esm") flag("P_IDS", `ExplosionPlugin=${p.value}`);
    }
  }
  const q = byEdid.SkTr_Proto014_Quest;
  const al = q ? [...(q.aliases || [])].sort((a, b) => a.id - b.id) : [];
  if (al.length !== ALIASES.length) flag("P_ALIASES", `${al.length} aliases, want ${ALIASES.length}`);
  ALIASES.forEach(([name, flags], i) => {
    const a = al[i];
    if (!a || a.id !== i || a.name !== name) { flag("P_ALIASES", `alias ${i} is ${a ? a.id + ":" + a.name : "missing"}, want ${i}:${name}`); return; }
    const got = [...(a.flags || [])].sort().join(",");
    if (got !== [...flags].sort().join(",")) flag("P_ALIASES", `alias ${name} flags [${got}], want [${flags}]`);
  });
  const info = byEdid.SkTr_Proto014_Info_Yield;
  const g = ownLock.ids.SkTr_Proto014_G_Yield;
  const okCond = info && (info.conditions || []).length >= 1 && info.conditions.every((c) => !c.or)
    && info.conditions.some((c) => c.function === "GetGlobalValue" && String(c.param1 || "").toUpperCase().startsWith(g.formId) && c.op === "EqualTo" && Number(c.value) === 1);
  if (!okCond) flag("P_YIELD", "the dev greeting is not limited to SkTr_Proto014_G_Yield == 1");
  for (const e of ["SkTr_Proto014_Brig_Marker", "SkTr_Proto014_Brig_GearChest"]) {
    const r = byEdid[e];
    if (!r || !(r.flags || []).includes("Persistent")) flag("P_PERSIST", `${e} is not persistent`);
  }
  return f;
}

function ctx() {
  return { driverPsc: readText(fromRoot(...DRIVER_PSC.split("/"))), corePsc: readText(fromRoot(...CORE_PSC.split("/"))),
    ownLock: loadJson(HARNESS_LOCK), coreLock: loadJson(CORE_LOCK) };
}

function main() {
  const fails = [];
  const specDir = path.resolve(REPO_ROOT, path.dirname(HARNESS_SPEC));
  const lockPath = path.resolve(REPO_ROOT, HARNESS_LOCK);
  if (has("--controls")) {
    const c = ctx();
    const base = readText(path.resolve(REPO_ROOT, HARNESS_SPEC)).replace(/\r\n/g, "\n");
    const muts = loadJson(path.join(FIXTURES, "spec-controls.json")).controls;
    const out = [];
    for (const m of [{ id: "comment-only", find: "# Properties in name order (PE-3).", replace: "# Properties in name order (PE-3). (edited)", code: null }, ...muts]) {
      const d = tmpDir("wp014-mut-");
      try {
        if (!base.includes(m.find)) { fails.push(`control ${m.id}: text not found: ${m.find}`); continue; }
        mkdirSync(path.join(d, "records"));
        writeFileSync(path.join(d, "records", "proto014.yaml"), base.replace(m.find, m.replace));
        const p = planSpecs(path.join(d, "records"), lockPath);
        const codes = p.error ? ["E_PLAN"] : judge(p.plan, c).map((x) => x[0]);
        if (m.code === null) { if (codes.length) fails.push(`comment-only edit flagged: ${codes}`); else out.push("clean=pass"); }
        else if (!codes.includes(m.code)) fails.push(`control ${m.id}: got [${codes}] (${p.error || ""}), want ${m.code}`);
        else out.push(`${m.id}=${m.code}`);
      } finally { rmTree(d); }
    }
    // Plan-level controls: the rules a spec edit cannot reach (the planner and the frozen lock refuse them first), applied
    // to the real plan as the judge also sees a read-back: a second master, a FormID outside the block, properties out of
    // order.
    const real = planSpecs(specDir, lockPath);
    const planMuts = [
      ["second-master", "P_MASTERS", (pl) => { pl.masters = [...(pl.masters || []), "SkipTracer.esm"]; }],
      ["formid-outside-block", "P_BLOCK", (pl) => { pl.records[0].formId = "001000"; }],
      ["properties-out-of-order", "P_PROPS", (pl) => { const q = pl.records.find((r) => r.editorId === "SkTr_Proto014_Quest"); const ps = q.scripts[0].properties; [ps[0], ps[1]] = [ps[1], ps[0]]; }],
    ];
    if (real.error) fails.push("plan of the real spec: " + real.error);
    else for (const [id, code, mut] of planMuts) {
      const pl = JSON.parse(JSON.stringify(real.plan));
      mut(pl);
      const codes = judge(pl, c).map((x) => x[0]);
      if (!codes.includes(code)) fails.push(`control ${id}: got [${codes}], want ${code}`); else out.push(`${id}=${code}`);
    }
    console.log(out.join("\n"));
    finish(fails, `PROTO CONTROLS OK clean=pass flagged=${out.length - 1}/${muts.length + planMuts.length}`);
    return;
  }
  const blk = (loadJson("tools/records/records.config.json").blocks || {})["WP-014"];
  const hc = loadJson(HARNESS_CONFIG);
  if (!blk || blk.first !== "000F00" || blk.last !== "000FFF") fails.push("tools/records/records.config.json has no WP-014 block 000F00-000FFF");
  else if (hc.firstFormId !== blk.first || hc.lastFormId !== blk.last) fails.push("the prototype config's FormID range is not the WP-014 block");
  for (const [k, b] of Object.entries(loadJson("tools/records/records.config.json").blocks || {})) {
    if (k === "WP-014") continue;
    if (!(parseInt(b.last, 16) < 0xf00 || parseInt(b.first, 16) > 0xfff)) fails.push(`block ${k} overlaps WP-014`);
  }
  const p = planSpecs(specDir, lockPath);
  if (p.error) { finish([`planner: ${p.error}`], ""); return; }
  if (!/lockChanged=false/.test(p.out)) fails.push("the frozen plan would change the lock");
  for (const [code, t] of judge(p.plan, ctx())) fails.push(`plan ${code} ${t}`);
  const d = tmpDir("wp014-build-");
  try {
    const out = path.join(d, "out");
    const b = py([fromRoot("tools", "records", "sktr_records.py"), "--config", path.resolve(REPO_ROOT, HARNESS_CONFIG), "build", "--frozen", "--data", "none", "--out", out], { timeout: 300000 });
    const esm = path.join(out, "SkTr_Proto_WP014.esm");
    if (b.code !== 0 || !/^BUILD OK /m.test(b.out)) { fails.push("build: " + b.all.trim().split(/\r?\n/).slice(-4).join(" | ")); finish(fails, ""); return; }
    if ((b.out.match(/^VERIFY OK /gm) || []).length < 2 || !/^HEADER OK /m.test(b.out)) fails.push("build output lacks two VERIFY OK and HEADER OK");
    const r = spawnSync(process.execPath, [fromRoot("tools", "build", "esm-check.mjs"), esm, "--masters", "Starfield.esm"], { encoding: "utf8" });
    const sum = /^records=(\d+) own=(\d+) /m.exec(r.stdout);
    if (r.status !== 0 || !/^ESM HEADER OK /m.test(r.stdout) || !sum) fails.push("esm-check: " + (r.stdout + r.stderr).trim().split(/\r?\n/).slice(-3).join(" | "));
    const n = sum ? Number(sum[1]) : -1, own = sum ? Number(sum[2]) : -2;
    if (n !== own) fails.push(`${n - own} record(s) are not our own (vanilla overrides)`);
    const al = spawnSync(process.execPath, [fromRoot("tools", "gates", "wp-206", "qust-alias-layout.mjs"), "--plugin", esm, "--quest", "SkTr_Proto014_Quest", "--min-aliases", "7", "--check"], { encoding: "utf8" });
    if (al.status !== 0 || !/^QUST ALIAS LAYOUT OK /m.test(al.stdout)) fails.push("alias layout (ALFG/VTCK, WP-206): " + (al.stdout + al.stderr).trim().split(/\r?\n/).slice(-3).join(" | "));
    const rb = JSON.parse(readFileSync(path.join(out, "dump-esm.json"), "utf8"));
    const rbf = judge(rb, ctx());
    for (const [code, t] of rbf) fails.push(`read-back ${code} ${t}`);
    finish(fails, `PROTO OK records=${n} own=${own} block=000F00-000FFF aliases=7 essential=PlayerEssential,Hunter readback=${rbf.length ? "findings" : "clean"}`);
  } finally { rmTree(d); }
}
main();
