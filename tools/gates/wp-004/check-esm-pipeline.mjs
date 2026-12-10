#!/usr/bin/env node
// leaf-wp-004.1: the header half of the generator chain on a synthetic empty plugin (WP-004 acceptance "the header
// gate ... fails on a fixture with LOCALIZED=1 and on one with a third master"; MASTER-PLAN sections 2.2, 2.3, 2.5
// step 3; final audit P-06, P-07). No .NET here, so the work file is synthesized the way the Mutagen writer lays out
// an empty plugin's TES4 (HEDR, CNAM, MAST/DATA per master, no records); then:
//  1. tools/records/sktr_records.py convert turns SkipTracer.esp into SkipTracer.esm (Master + Medium flags only);
//  2. tools/records/sktr_records.py header accepts it;
//  3. tools/build/esm-check.mjs --masters Starfield.esm,SFBGS003.esm (the independent Node check) prints ESM HEADER OK.
// Built-in positive controls, each must be flagged or the gate fails:
//  - the converted .esm with the Localized bit (0x80) set: esm-check fails;
//  - a work file with a third master (sfta01.esm): convert refuses with E_MASTER_NOT_ALLOWED, and esm-check fails on
//    the same header with the Master and Medium bits set by hand;
//  - an .esm with only Starfield.esm as master: esm-check (exactly two masters) fails;
//  - the .esm without the Medium bit: esm-check fails.
// Prints ESM PIPELINE OK controls=<n>.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { finish, tmpDir, rmTree, REPO_ROOT, python } from "./lib.mjs";

const MASTERS = ["Starfield.esm", "SFBGS003.esm"];

function sub(type, body) {
  const h = Buffer.alloc(6);
  h.write(type, 0, "latin1");
  h.writeUInt16LE(body.length, 4);
  return Buffer.concat([h, body]);
}

export function synthPlugin(masters, flags = 0) {
  const hedr = Buffer.alloc(12);
  hedr.writeFloatLE(0.96, 0);
  hedr.writeUInt32LE(0, 4);
  hedr.writeUInt32LE(0x800, 8);
  const parts = [sub("HEDR", hedr), sub("CNAM", Buffer.from("Skip Tracer: Settled Systems (records generator)\0", "latin1"))];
  for (const m of masters) parts.push(sub("MAST", Buffer.from(m + "\0", "latin1")), sub("DATA", Buffer.alloc(8)));
  const body = Buffer.concat(parts);
  const head = Buffer.alloc(24);
  head.write("TES4", 0, "latin1");
  head.writeUInt32LE(body.length, 4);
  head.writeUInt32LE(flags >>> 0, 8);
  head.writeUInt16LE(0x0237, 20);
  return Buffer.concat([head, body]);
}

function run(exe, args) {
  const r = spawnSync(exe, args, { cwd: REPO_ROOT, encoding: "utf8" });
  return { code: r.status, out: ((r.stdout || "") + (r.stderr || "")).trim(), error: r.error };
}

const py = python();
const records = (...a) => run(py[0], [...py.slice(1), path.join(REPO_ROOT, "tools", "records", "sktr_records.py"), ...a]);
const esmCheck = (file, masters = MASTERS) => run(process.execPath, [path.join(REPO_ROOT, "tools", "build", "esm-check.mjs"), file, "--masters", masters.join(",")]);

const fails = [];
const notes = [];
let controls = 0;
const d = tmpDir("sktr-wp004-esm-");
try {
  const esp = path.join(d, "SkipTracer.esp"), esm = path.join(d, "SkipTracer.esm");
  writeFileSync(esp, synthPlugin(MASTERS));
  const c = records("convert", "--in", esp, "--out", esm);
  if (c.code !== 0 || !/^CONVERT OK /m.test(c.out)) fails.push(`convert failed: ${c.out || c.error}`);
  else {
    const rep = JSON.parse(c.out.split("\n").find((l) => l.startsWith("CONVERT OK ")).slice(11));
    if (rep.flagsAfter !== "0x401") fails.push(`convert flags ${rep.flagsAfter}, expected 0x401`);
    if (rep.masters.join(",") !== MASTERS.join(",")) fails.push(`convert masters ${rep.masters.join(",")}`);
    const h = records("header", "--plugin", esm);
    if (h.code !== 0 || !/^HEADER OK /m.test(h.out)) fails.push(`header check failed: ${h.out}`);
    const e = esmCheck(esm);
    if (e.code !== 0 || !/ESM HEADER OK/.test(e.out)) fails.push(`esm-check failed on the converted plugin: ${e.out}`);
    else notes.push("good: " + e.out.split("\n").find((l) => l.includes("ESM HEADER OK")));

    const variants = [];
    const loc = Buffer.from(readFileSync(esm)); loc.writeUInt32LE(loc.readUInt32LE(8) | 0x80, 8);
    variants.push(["LOCALIZED=1", loc, /locali[sz]ed/i]);
    variants.push(["third master", synthPlugin([...MASTERS, "sfta01.esm"], 0x401), /master/i]);
    variants.push(["one master", synthPlugin(["Starfield.esm"], 0x401), /master/i]);
    const noMed = Buffer.from(readFileSync(esm)); noMed.writeUInt32LE(noMed.readUInt32LE(8) & ~0x400, 8);
    variants.push(["no medium flag", noMed, /medium/i]);
    for (const [name, buf, why] of variants) {
      const f = path.join(d, "control", name.replace(/\W+/g, "_"), "SkipTracer.esm");
      mkdirSync(path.dirname(f), { recursive: true });
      writeFileSync(f, buf);
      const r = esmCheck(f);
      const reason = r.out.split("\n").filter((l) => !/ESM HEADER|^records=/.test(l)).join(" | ");
      if (r.code === 0) fails.push(`control not flagged by esm-check: ${name}`);
      else if (!why.test(reason)) fails.push(`control ${name} flagged for another reason: ${reason}`);
      else { controls++; notes.push(`control flagged (${name}): ${reason}`); }
    }
    const esp3 = path.join(d, "third", "SkipTracer.esp");
    mkdirSync(path.dirname(esp3), { recursive: true });
    writeFileSync(esp3, synthPlugin([...MASTERS, "sfta01.esm"]));
    const c3 = records("convert", "--in", esp3, "--out", path.join(d, "third", "SkipTracer.esm"));
    if (c3.code === 0 || !/E_MASTER_NOT_ALLOWED/.test(c3.out)) fails.push(`control not flagged by convert: third master (${c3.out})`);
    else { controls++; notes.push("control flagged (convert, third master): " + c3.out.split("\n")[0]); }
  }
} finally { rmTree(d); }

finish(fails, `ESM PIPELINE OK controls=${controls}`, notes);
