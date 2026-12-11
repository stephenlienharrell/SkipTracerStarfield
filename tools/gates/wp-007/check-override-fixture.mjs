#!/usr/bin/env node
// leaf-wp-007.1:G10. make-override.mjs on generated plugins: a master holding a compressed GLOB (skipped), then two
// plain GLOBs, and a plugin with masters Starfield.esm, SFBGS003.esm and own GLOBs under index 01. The copy must differ
// from the plugin only by the inserted record (byte for byte the master's first plain GLOB), the raised GLOB group
// size and the HEDR count + 1; the Node header check (tools/build/esm-check.mjs) passes the plugin and flags the copy
// as an override of Starfield.esm. Second case: --sig KYWD (no KYWD group in the plugin) appends a new top group.
// Third: prepare-override.mjs (the bor inputs) on the same files writes an override plugin the header check flags, a
// harvest.json with its SHA-256, a config with esmFrom folder pointing at it, and the proto-mod copy.
// Prints OVERRIDE FIXTURE FLAGGED.
import path from "node:path";
import { spawnSync } from "node:child_process";
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { finish, tmpDir, rmTree, fromRoot } from "./lib.mjs";
import { pluginBytes, groupBytes, recordBytes, readPlugin, FLAG_COMPRESSED } from "../../build/esm.mjs";

const failures = [], notes = [];
const T = tmpDir();
try {
  const glob = (fid, v, flags = 0) => { const d = Buffer.alloc(10); d.write("FLTV", 0, "latin1"); d.writeUInt16LE(4, 4); d.writeFloatLE(v, 6); return recordBytes("GLOB", fid, d, flags); };
  const target = glob(0x00000038, 7);
  const master = pluginBytes({ flags: 0x1, masters: [], groups: [
    groupBytes("GLOB", [glob(0x00000010, 1, FLAG_COMPRESSED), target, glob(0x00000039, 8)]),
    groupBytes("KYWD", [recordBytes("KYWD", 0x00000101, Buffer.from("EDID\x04\x00Kw1\x00", "latin1"))]),
  ] });
  const plugin = pluginBytes({ groups: [groupBytes("GLOB", [glob(0xfd010800, 0), glob(0xfd010801, 3)])] });
  const m = path.join(T, "Starfield.esm"), p = path.join(T, "SkipTracer.esm");
  writeFileSync(m, master); writeFileSync(p, plugin);
  const check = (f) => spawnSync(process.execPath, [fromRoot("tools/build/esm-check.mjs"), f, "--masters", "Starfield.esm,SFBGS003.esm"], { encoding: "utf8" });
  const c0 = check(p);
  if (c0.status !== 0) failures.push("the plugin itself fails the header check: " + c0.stderr);
  for (const [sig, fid] of [["GLOB", "00000038"], ["KYWD", "00000101"]]) {
    const out = path.join(T, "over-" + sig + ".esm");
    const r = spawnSync(process.execPath, [fromRoot("tools/gates/wp-007/make-override.mjs"), "--master", m, "--plugin", p, "--out", out, "--sig", sig], { encoding: "utf8" });
    if (r.status !== 0 || !r.stdout.includes("OVERRIDE FIXTURE sig=" + sig + " formid=" + fid)) { failures.push(sig + ": make-override: " + r.stdout + r.stderr); continue; }
    const o = readFileSync(out);
    const op = readPlugin(o), pp = readPlugin(plugin);
    if (op.records.length !== pp.records.length + 1) failures.push(sig + ": record count " + op.records.length + ", want " + (pp.records.length + 1));
    const added = op.records.find((x) => x.formId === parseInt(fid, 16));
    if (!added) failures.push(sig + ": the copied record is not in the output");
    else {
      const len = 24 + o.readUInt32LE(added.offset + 4);
      const src = sig === "GLOB" ? target : recordBytes("KYWD", 0x00000101, Buffer.from("EDID\x04\x00Kw1\x00", "latin1"));
      if (!o.subarray(added.offset, added.offset + len).equals(src)) failures.push(sig + ": the copied bytes differ from the master's record");
      const without = Buffer.concat([o.subarray(0, added.offset), o.subarray(added.offset + len)]);
      // undo the two counters and (for KYWD) the new group header, then the rest must equal the plugin
      let diff = 0;
      const cmp = sig === "GLOB" ? without : without.subarray(0, without.length - 24);
      if (cmp.length !== plugin.length) failures.push(sig + ": size after removing the record " + cmp.length + ", plugin " + plugin.length);
      else for (let i = 0; i < cmp.length; i++) if (cmp[i] !== plugin[i]) diff++;
      if (diff !== (sig === "GLOB" ? 2 : 1)) failures.push(sig + ": " + diff + " other bytes changed (want the HEDR count" + (sig === "GLOB" ? " and the group size" : "") + ")");
    }
    const c = check(out);
    if (c.status === 0 || !new RegExp("override of Starfield\\.esm record " + sig + " " + fid).test(c.stderr)) failures.push(sig + ": the header check did not flag the override: " + c.stdout + c.stderr);
    else notes.push("flagged " + sig + " " + fid + ": " + c.stderr.trim().split("\n")[0]);
  }
  const ref = path.join(T, "SFBGS003.esm");
  writeFileSync(ref, pluginBytes({ masters: ["Starfield.esm"] }));
  const cfgIn = path.join(T, "cfg.json");
  writeFileSync(cfgIn, JSON.stringify({ plugin: "SkipTracer.esm", esmFrom: "generator", referenceMediumMaster: ref }));
  const dir = path.join(T, "ov"), mod = path.join(T, "mod");
  const pr = spawnSync(process.execPath, [fromRoot("tools/gates/wp-007/prepare-override.mjs"), "--config", cfgIn, "--plugin", p, "--dir", dir, "--proto-mod", mod], { encoding: "utf8" });
  if (pr.status !== 0 || !/OVERRIDE PREPARED formid=00000038 /.test(pr.stdout)) failures.push("prepare-override: " + pr.stdout + pr.stderr);
  else {
    const esm = path.join(dir, "esm", "SkipTracer.esm");
    const c = check(esm);
    if (c.status === 0) failures.push("prepare-override: the header check passed the override plugin");
    const h = JSON.parse(readFileSync(path.join(dir, "harvest.json"), "utf8")).files["SkipTracer.esm"];
    if (h !== createHash("sha256").update(readFileSync(esm)).digest("hex")) failures.push("prepare-override: harvest.json hash differs");
    const oc = JSON.parse(readFileSync(path.join(dir, "build.override.json"), "utf8"));
    if (oc.esmFrom !== "folder" || oc.esmSource !== path.join(dir, "esm") || oc.harvestManifest !== path.join(dir, "harvest.json")) failures.push("prepare-override: config " + JSON.stringify(oc));
    if (!existsSync(path.join(mod, "SkTr_Proto_WP007.esm")) || !readFileSync(path.join(mod, "SkTr_Proto_WP007.esm")).equals(readFileSync(esm))) failures.push("prepare-override: proto-mod copy missing or different");
    if (!failures.length) notes.push("prepare-override: override plugin, harvest.json, override config and proto-mod copy written; header check flags it");
  }
} catch (e) {
  failures.push(String(e.stack || e));
} finally {
  rmTree(T);
}
finish(failures, "OVERRIDE FIXTURE FLAGGED", notes);
