#!/usr/bin/env node
// WP-044 leaf-wp-044.1: the real plugin, built in the cloud exactly as tools\build.ps1 step 1 builds it on bor
// (tools/records/sktr_records.py build --frozen; --data none: the grunt records copy nothing from game data).
// Since the WP-006 merge the specs hold one record that copies game data (SkTr_TERM_Debug copyFrom a vanilla
// terminal: E_NO_DATA without --data), so the build reads a temp copy of the specs and the frozen lock in which only
// Terminal copyFrom fields are dropped (lib.mjs cloudBuildSpecs); every record and FormID is the committed one. The
// real plugin with the copied terminal and the CK navmesh is built on bor (docs/parts/WP-006/integration-bor.md).
//   (default)  builds plugin/records into a temp folder; the build must print BUILD OK (with its two VERIFY OK and
//              HEADER OK); the independent Node header check tools/build/esm-check.mjs (masters exactly Starfield.esm,
//              SFBGS003.esm) must pass with own == records (zero vanilla overrides: no vanilla list or record is
//              edited, F-22) and the signature counts must hold our LVLN 4, NPC_ 4, OTFT 2, FACT 5; the .esm read
//              back by Mutagen (dump-esm.json) must pass the same rules as the plan (spec-lib.mjs, P-29 included); the
//              slot quest's aliases carry ALFG and VTCK in the vanilla layout (tools/gates/wp-206/qust-alias-layout.mjs).
//              -> "GRUNT BUILD OK records=<n> own=<n> overrides=0 LVLN=<n> NPC_=<n> OTFT=<n> FACT=<n> readback=clean slot_aliases=vanilla-layout"
//   --control  positive control: the same build, then one LVLN record's FormID in a copy of the .esm is rewritten to
//              master index 00 (an edit of a Starfield.esm record) and one grunt's read-back loses SkTr_KW_Spawned;
//              esm-check must refuse the copy and the read-back rules must flag E_KW_SPAWNED.
//              -> "BUILD CONTROL FLAGGED override=LVLN:<formid> readback=E_KW_SPAWNED"
import path from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { py, tmpDir, rmTree, fromRoot, readText, has, finish, SLOT_PSC, cloudBuildSpecs } from "./lib.mjs";
import { judgeSpec } from "./spec-lib.mjs";

const fails = [];
const d = tmpDir("sktr-wp044-build-");
let cloud = null;
const esmCheck = (file) => spawnSync(process.execPath, [fromRoot("tools", "build", "esm-check.mjs"), file, "--masters", "Starfield.esm,SFBGS003.esm"], { encoding: "utf8" });

// The record headers of a plugin: [{sig, offset, formId}] for every record (not GRUP) in the file.
function records(buf) {
  const out = [];
  const walk = (start, end) => {
    let o = start;
    while (o + 24 <= end) {
      const sig = buf.toString("latin1", o, o + 4);
      const size = buf.readUInt32LE(o + 4);
      if (sig === "GRUP") { walk(o + 24, o + size); o += size; }
      else { out.push({ sig, offset: o, formId: buf.readUInt32LE(o + 12) }); o += 24 + size; }
    }
  };
  walk(0, buf.length);
  return out;
}

try {
  const out = path.join(d, "out");
  cloud = cloudBuildSpecs();
  const b = py([fromRoot("tools", "records", "sktr_records.py"), "--config", cloud.config, "build", "--frozen", "--data", "none", "--out", out], { timeout: 300000 });
  const esm = path.join(out, "SkipTracer.esm");
  if (b.code !== 0 || !/^BUILD OK /m.test(b.out)) fails.push("build failed: " + b.all.trim().split(/\r?\n/).slice(-5).join(" | "));
  else {
    if ((b.out.match(/^VERIFY OK /gm) || []).length < 2 || !/^HEADER OK /m.test(b.out)) fails.push("build output lacks two VERIFY OK and HEADER OK");
    const readback = JSON.parse(readFileSync(path.join(out, "dump-esm.json"), "utf8"));
    const psc = readText(fromRoot(...SLOT_PSC.split("/"))).replace(/\r\n/g, "\n");
    if (!has("--control")) {
      const r = esmCheck(esm);
      const sum = /^records=(\d+) own=(\d+) .*sigs=(\S+)$/m.exec(r.stdout);
      if (r.status !== 0 || !/^ESM HEADER OK /m.test(r.stdout) || !sum) fails.push("esm-check: " + (r.stdout + r.stderr).trim());
      else {
        const [n, own] = [Number(sum[1]), Number(sum[2])];
        const sigs = Object.fromEntries(sum[3].split(";").map((x) => x.split(":")).map(([k, v]) => [k, Number(v)]));
        if (n !== own) fails.push(`${n - own} record(s) are not our own (vanilla overrides)`);
        for (const [s, min] of [["LVLN", 4], ["NPC_", 4], ["OTFT", 2], ["FACT", 5]]) if (!(sigs[s] >= min)) fails.push(`${s}=${sigs[s] || 0}, want >= ${min}`);
        if (n !== readback.records.length) fails.push(`esm-check counts ${n} records, the read-back ${readback.records.length}`);
        const al = spawnSync(process.execPath, [fromRoot("tools", "gates", "wp-206", "qust-alias-layout.mjs"), "--plugin", esm, "--quest", "SkTr_Test_GruntSlots", "--min-aliases", "4", "--check"], { encoding: "utf8" });
        if (al.status !== 0 || !/^QUST ALIAS LAYOUT OK /m.test(al.stdout)) fails.push("slot quest alias layout (ALFG/VTCK, WP-206): " + (al.stdout + al.stderr).trim().split(/\r?\n/).slice(-3).join(" | "));
        const j = judgeSpec(readback, psc);
        for (const [code, text] of j.findings) fails.push(`read-back ${code} ${text}`);
        finish(fails, `GRUNT BUILD OK records=${n} own=${own} overrides=${n - own} LVLN=${sigs.LVLN} NPC_=${sigs.NPC_} OTFT=${sigs.OTFT} FACT=${sigs.FACT} readback=${j.findings.length ? "findings" : "clean"} slot_aliases=vanilla-layout`);
      }
    } else {
      const buf = readFileSync(esm);
      const lv = records(buf).find((x) => x.sig === "LVLN");
      if (!lv) fails.push("no LVLN record in the built plugin");
      else {
        const bad = path.join(d, "SkipTracer.esm");
        const copy = Buffer.from(buf);
        copy.writeUInt32LE(lv.formId & 0xffff, lv.offset + 12); // master index 00 = Starfield.esm
        writeFileSync(bad, copy);
        const r = esmCheck(bad);
        if (r.status === 0 || !/override of Starfield\.esm record/.test(r.stderr)) fails.push("esm-check did not refuse the plugin that edits a Starfield.esm record: " + (r.stdout + r.stderr).trim());
        const g = readback.records.find((x) => x.kind === "Npc");
        g.keywords = (g.keywords || []).filter((k) => !/^000A14:/i.test(k));
        const codes = judgeSpec(readback, psc).findings.map((x) => x[0]);
        if (!codes.includes("E_KW_SPAWNED")) fails.push(`read-back without SkTr_KW_Spawned not flagged (${codes.join(",") || "nothing"})`);
        finish(fails, `BUILD CONTROL FLAGGED override=LVLN:${lv.formId.toString(16).toUpperCase().padStart(8, "0")} readback=E_KW_SPAWNED`);
      }
    }
  }
  if (fails.length && !process.exitCode) finish(fails, "");
} finally {
  rmTree(d);
  if (cloud) rmTree(cloud.dir);
}
