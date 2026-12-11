#!/usr/bin/env node
// leaf-wp-007.1:G19. PE-6: `tools/records/sktr_records.py header` with the shipped config (mastersExact: true)
// requires the masters to be exactly Starfield.esm, SFBGS003.esm. Synthetic plugins (TES4 header only, laid out the
// way tools/gates/wp-004/check-esm-pipeline.mjs builds them; copied, since importing that script runs it):
//  - both masters, Master + Medium flags: HEADER OK;
//  - positive controls: Starfield.esm only, and no master at all: exit 1 with E_MASTERS_EXACT;
//  - the WP-005 harness config (tests/gates/WP-005/bor/harness/records.config.json, no mastersExact) still takes a
//    one-master plugin, so the rule is the config's and not a hard-coded one;
//  - the shipped config carries "mastersExact": true.
// Python: lib.mjs pythonCmd() (SKTR_PYTHON, else the repo venv; on bor always the venv). Prints RECORDS HEADER EXACT OK.
import path from "node:path";
import { spawnSync } from "node:child_process";
import { writeFileSync, readFileSync } from "node:fs";
import { finish, tmpDir, rmTree, fromRoot, pythonCmd } from "./lib.mjs";

const sub = (type, body) => { const h = Buffer.alloc(6); h.write(type, 0, "latin1"); h.writeUInt16LE(body.length, 4); return Buffer.concat([h, body]); };
function synthPlugin(masters, flags) {
  const hedr = Buffer.alloc(12);
  hedr.writeFloatLE(0.96, 0);
  hedr.writeUInt32LE(0x800, 8);
  const parts = [sub("HEDR", hedr), sub("CNAM", Buffer.from("SkTr test\0", "latin1"))];
  for (const m of masters) parts.push(sub("MAST", Buffer.from(m + "\0", "latin1")), sub("DATA", Buffer.alloc(8)));
  const body = Buffer.concat(parts);
  const head = Buffer.alloc(24);
  head.write("TES4", 0, "latin1");
  head.writeUInt32LE(body.length, 4);
  head.writeUInt32LE(flags >>> 0, 8);
  head.writeUInt16LE(0x0237, 20);
  return Buffer.concat([head, body]);
}

const failures = [];
const T = tmpDir();
const header = (file, config) =>
  spawnSync(pythonCmd(), ["-X", "utf8", fromRoot("tools/records/sktr_records.py"), ...(config ? ["--config", config] : []), "header", "--plugin", file], { encoding: "utf8" });
try {
  const cfg = JSON.parse(readFileSync(fromRoot("tools/records/records.config.json"), "utf8"));
  if (cfg.mastersExact !== true) failures.push("tools/records/records.config.json has no \"mastersExact\": true");
  const mk = (name, masters) => { const p = path.join(T, name + ".esm"); writeFileSync(p, synthPlugin(masters, 0x401)); return p; };
  let r = header(mk("Pair", ["Starfield.esm", "SFBGS003.esm"]));
  if (r.status !== 0 || !/^HEADER OK /.test(r.stdout)) failures.push("pair not accepted: exit " + r.status + " " + r.stdout + r.stderr);
  else console.log("accepted: Starfield.esm + SFBGS003.esm");
  for (const [name, masters] of [["OneMaster", ["Starfield.esm"]], ["NoMaster", []]]) {
    r = header(mk(name, masters));
    if (r.status !== 1 || !/E_MASTERS_EXACT/.test(r.stdout)) failures.push(name + " not flagged: exit " + r.status + " " + r.stdout + r.stderr);
    else console.log("control flagged (" + name + "): " + r.stdout.trim().split("\n")[0]);
  }
  const harness = fromRoot("tests/gates/WP-005/bor/harness/records.config.json");
  r = header(mk("HarnessOne", ["Starfield.esm"]), harness);
  if (r.status !== 0) failures.push("harness config (no mastersExact) refused a one-master plugin: " + r.stdout + r.stderr);
  else console.log("harness config without mastersExact: one master accepted");
} finally {
  rmTree(T);
}
finish(failures, "RECORDS HEADER EXACT OK");
