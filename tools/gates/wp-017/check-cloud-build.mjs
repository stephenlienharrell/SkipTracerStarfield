#!/usr/bin/env node
// WP-017 leaf-wp-017.1 G3/G3c: both prototype plugins built in the cloud the way bor builds them, against a stand-in
// game Data folder. The C# test ProtoBuildTests writes Starfield.esm/SFBGS003.esm stand-ins holding every record the
// plans copy (same FormKeys and types, no game content) and, with SKTR_WP017_STANDIN set, keeps that folder; then
// tools/records/sktr_records.py build --frozen --data <stand-in> builds A and B (BUILD OK, two VERIFY OK, HEADER OK);
// the independent Node header check tools/build/esm-check.mjs passes each with own == records (zero overrides) and
// A: SMQN 4, QUST 6, KYWD 2, MISC 3, CONT 1, ACTI 1; B: SMQN 2, QUST 2, KYWD 2; the Mutagen read-back of each
// (dump-esm.json) passes the check-proto rules (proto-lib.mjs judgeProto, copy sources aside: not stored in a record).
// b23: the stand-in SFBGS003.esm names its master "starfield.esm" in lower case, as the game's does (A2 failed with
// E_MASTERS_DIFF on the PC); the check requires that and requires our headers to spell "Starfield.esm" (the config's).
//   (default) -> "PROTO BUILD OK A=<n>/<own> B=<n>/<own> overrides=0 readback=clean masters=canonical"
//   --control  the same build; a copy of A with one SMQN record's FormID rewritten to master index 00 (an edit of a
//              Starfield.esm record) must be refused by esm-check, and A's read-back with NodeKey's previous sibling
//              set to a middle child (19B985) must be flagged E_LAST; a copy of A with its master respelled
//              "starfield.esm" must pass esm-check (Windows file names) and one respelled "Starfiele.esm" (another
//              file) must be refused -> "PROTO BUILD CONTROL FLAGGED override=SMQN readback=E_LAST lowercase=pass othermaster=refused"
import path from "node:path";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { py, tmpDir, rmTree, fromRoot, readText, has, finish, loadJson, lf, rp, exists, PROTO_A, PROTO_B, HARNESS_PSC, CHILDREN } from "./lib.mjs";
import { judgeProto } from "./proto-lib.mjs";

const POSTER_PSC = fromRoot("tools", "papyrus-check", ".cache", "vanilla", "Scripts", "Source", "SFBGS003", "SFBGS003_WantedPosterQuestScript.psc");
const esmCheck = (file) => spawnSync(process.execPath, [fromRoot("tools", "build", "esm-check.mjs"), file, "--masters", "Starfield.esm,SFBGS003.esm"], { encoding: "utf8" });
const WANT = { a: { SMQN: 4, QUST: 6, KYWD: 2, MISC: 3, CONT: 1, ACTI: 1 }, b: { SMQN: 2, QUST: 2, KYWD: 2 } };

function records(buf) {
  const out = [];
  const walk = (start, end) => {
    let o = start;
    while (o + 24 <= end) {
      const sig = buf.toString("latin1", o, o + 4);
      const size = buf.readUInt32LE(o + 4);
      if (sig === "GRUP") { walk(o + 24, o + size); o += size; } else { out.push({ sig, offset: o, formId: buf.readUInt32LE(o + 12) }); o += 24 + size; }
    }
  };
  walk(0, buf.length);
  return out;
}

// The MAST names of a plugin's TES4 header, with the byte offset of each name.
function masts(buf) {
  const out = [];
  const end = 24 + buf.readUInt32LE(4);
  let o = 24;
  while (o + 6 <= end) {
    const t = buf.toString("latin1", o, o + 4);
    const n = buf.readUInt16LE(o + 4);
    if (t === "MAST") out.push({ name: buf.toString("latin1", o + 6, o + 6 + n).replace(/\0+$/, ""), offset: o + 6 });
    o += 6 + n;
  }
  return out;
}
function respelled(buf, from, to) {
  const c = Buffer.from(buf);
  const m = masts(c).find((x) => x.name === from);
  if (!m || from.length !== to.length) throw new Error(`no master ${from} to respell`);
  c.write(to, m.offset, "latin1");
  return c;
}

const fails = [];
const d = tmpDir("sktr-wp017-cloud-");
try {
  const data = path.join(d, "data");
  const t = spawnSync(process.env.SKTR_DOTNET || "dotnet", ["test", fromRoot("tools", "records", "SkTrRecords.Tests"), "--filter", "FullyQualifiedName~ProtoBuildTests"],
    { encoding: "utf8", env: { ...process.env, SKTR_WP017_STANDIN: data }, timeout: 600000, windowsHide: true });
  if (t.status !== 0 || !exists(path.join(data, "Starfield.esm"))) throw new Error("ProtoBuildTests / stand-in data: " + (t.stdout + t.stderr).trim().split(/\r?\n/).slice(-4).join(" | "));
  const dlcMasters = masts(readFileSync(path.join(data, "SFBGS003.esm"))).map((x) => x.name).join(",");
  if (dlcMasters !== "starfield.esm") fails.push(`stand-in SFBGS003.esm masters ${dlcMasters}, want starfield.esm (lower case, as the game's)`);
  const built = {};
  for (const [w, P] of [["a", PROTO_A], ["b", PROTO_B]]) {
    const out = path.join(d, "out-" + w);
    const b = py([fromRoot("tools", "records", "sktr_records.py"), "--config", rp(P.config), "build", "--frozen", "--data", data, "--out", out], { timeout: 300000 });
    if (b.code !== 0 || !/^BUILD OK /m.test(b.out)) { fails.push(`${w}: build failed: ` + b.all.trim().split(/\r?\n/).slice(-4).join(" | ")); continue; }
    if ((b.out.match(/^VERIFY OK /gm) || []).length < 2 || !/^HEADER OK /m.test(b.out)) fails.push(`${w}: build output lacks two VERIFY OK and HEADER OK`);
    built[w] = { esm: path.join(out, P.plugin), readback: JSON.parse(readFileSync(path.join(out, "dump-esm.json"), "utf8")) };
  }
  const harness = lf(readText(rp(HARNESS_PSC)));
  const poster = exists(POSTER_PSC) ? readText(POSTER_PSC) : null;
  if (built.a && built.b) {
    if (!has("--control")) {
      const counts = {};
      for (const w of ["a", "b"]) {
        const r = esmCheck(built[w].esm);
        const sum = /^records=(\d+) own=(\d+) .*sigs=(\S+)$/m.exec(r.stdout);
        if (r.status !== 0 || !/^ESM HEADER OK /m.test(r.stdout) || !sum) { fails.push(`${w}: esm-check: ` + (r.stdout + r.stderr).trim()); continue; }
        const [n, own] = [Number(sum[1]), Number(sum[2])];
        counts[w] = `${n}/${own}`;
        const spelled = masts(readFileSync(built[w].esm)).map((x) => x.name).join(",");
        if (spelled !== "Starfield.esm,SFBGS003.esm") fails.push(`${w}: header masters ${spelled}, want the config's spelling Starfield.esm,SFBGS003.esm`);
        if (n !== own) fails.push(`${w}: ${n - own} record(s) are not our own (overrides)`);
        const sigs = Object.fromEntries(sum[3].split(";").map((x) => x.split(":")).map(([k, v]) => [k, Number(v)]));
        for (const [s, c] of Object.entries(WANT[w])) if (sigs[s] !== c) fails.push(`${w}: ${s}=${sigs[s] || 0}, want ${c}`);
        if (n !== built[w].readback.records.length) fails.push(`${w}: esm-check counts ${n} records, the read-back ${built[w].readback.records.length}`);
      }
      const j = judgeProto(built.a.readback, built.b.readback, harness, poster, loadJson(CHILDREN), { readback: true });
      for (const [c, x] of j.findings) fails.push(`read-back ${c} ${x}`);
      finish(fails, `PROTO BUILD OK A=${counts.a} B=${counts.b} overrides=0 readback=${j.findings.length ? "findings" : "clean"} masters=canonical`);
    } else {
      const buf = readFileSync(built.a.esm);
      const sm = records(buf).find((x) => x.sig === "SMQN");
      const bad = path.join(d, "SkTr_Proto_WP017.esm");
      const copy = Buffer.from(buf);
      copy.writeUInt32LE(sm.formId & 0xffff, sm.offset + 12);
      writeFileSync(bad, copy);
      const r = esmCheck(bad);
      if (r.status === 0 || !/override of Starfield\.esm record/.test(r.stderr)) fails.push("esm-check did not refuse the plugin that edits a Starfield.esm record: " + (r.stdout + r.stderr).trim());
      const rb = JSON.parse(JSON.stringify(built.a.readback));
      rb.records.find((x) => x.editorId === "SkTr_Proto017_NodeKey").previousSibling = "19B985:Starfield.esm";
      const codes = judgeProto(rb, built.b.readback, harness, poster, loadJson(CHILDREN), { readback: true }).findings.map((x) => x[0]);
      if (!codes.includes("E_LAST")) fails.push(`read-back with a middle child not flagged (${codes.join(",") || "nothing"})`);
      const low = path.join(d, "lower", "SkTr_Proto_WP017.esm");
      const other = path.join(d, "other", "SkTr_Proto_WP017.esm");
      for (const [f, to] of [[low, "starfield.esm"], [other, "Starfiele.esm"]]) {
        mkdirSync(path.dirname(f), { recursive: true });
        writeFileSync(f, respelled(buf, "Starfield.esm", to));
      }
      const rl = esmCheck(low), ro = esmCheck(other);
      if (rl.status !== 0) fails.push("esm-check refused the lower-case spelling of Starfield.esm: " + (rl.stdout + rl.stderr).trim());
      if (ro.status === 0 || !/masters Starfiele\.esm/.test(ro.stderr + ro.stdout)) fails.push("esm-check did not refuse a different master: " + (ro.stdout + ro.stderr).trim());
      finish(fails, `PROTO BUILD CONTROL FLAGGED override=SMQN readback=E_LAST lowercase=${rl.status === 0 ? "pass" : "refused"} othermaster=${ro.status !== 0 ? "refused" : "pass"}`);
    }
  } else finish(fails, "");
} catch (e) {
  finish([String(e.message || e)], "");
} finally {
  rmTree(d);
}
