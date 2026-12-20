#!/usr/bin/env node
// WP-013 leaf-wp-013.1 G6/G6c: the throwaway test plugin builds from its spec and its frozen lock (records generator,
// .NET 10 + Mutagen 0.54.4, no game data), and the built SkTr_Proto_WP013.esm
//   - has only new records: masters exactly Starfield.esm, every record's FormID the plugin's own (no override of a
//     vanilla record, so no vanilla root or branch is touched; the independent Node header check
//     tools/build/esm-check.mjs, no SF1Edit; no Story Manager node is used, see docs/parts/WP-013/gate-results.md);
//   - writes the probe quest's home-ship alias in the vanilla layout (ALFG + VTCK, WP-206: tools/gates/wp-206/
//     qust-alias-layout.mjs);
//   - hashes to tests/gates/WP-013/proto/SkTr_Proto_WP013.esm.sha256 and reads back to tests/gates/WP-013/proto/
//     dump-esm.json (the generator's text dump of the built file). The build is deterministic, so bor's build of the
//     api variant must give the same hash (leaf-wp-013.2 B1).
//   --python <exe>  the Python to run tools/records with (default python3; on bor .venv\Scripts\python.exe)
//   --write         record the hash and the dump instead of comparing (after a deliberate spec change)
//   --control       positive control: a copy of the built plugin holding one record copied from a synthetic
//                   Starfield.esm (tools/gates/wp-007/make-override.mjs) must be refused by the header check, and a
//                   spec copy with FallbackSeconds changed must give another hash; prints PROTO CONTROL FLAGGED.
// Prints PROTO BUILD OK sha256=<12> records=<n> overrides=0.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const CONFIG = path.join(REPO, "tests", "gates", "WP-013", "bor", "proto", "records.config.json");
const SPEC = path.join(REPO, "tests", "gates", "WP-013", "bor", "proto", "records", "proto013.yaml");
const HASH = path.join(REPO, "tests", "gates", "WP-013", "proto", "SkTr_Proto_WP013.esm.sha256");
const DUMP = path.join(REPO, "tests", "gates", "WP-013", "proto", "dump-esm.json");
const PLUGIN = "SkTr_Proto_WP013.esm";
const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const PY = arg("--python", process.platform === "win32" ? path.join(REPO, ".venv", "Scripts", "python.exe") : "python3");
const sha = (f) => createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const run = (cmd, args) => spawnSync(cmd, args, { cwd: REPO, encoding: "utf8", maxBuffer: 1 << 26 });

function build(specDir, out) {
  const args = [path.join(REPO, "tools", "records", "sktr_records.py"), "--config", CONFIG, "build", "--frozen", "--out", out, "--data", "none"];
  if (specDir) args.splice(4, 0, "--specs", specDir);
  const r = run(PY, args);
  return { ok: r.status === 0 && fs.existsSync(path.join(out, PLUGIN)), log: (r.stdout || "") + (r.stderr || "") };
}
const esmCheck = (f) => run(process.execPath, [path.join(REPO, "tools", "build", "esm-check.mjs"), f, "--masters", "Starfield.esm", "--medium", ""]);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp013-proto-"));
const fail = (m) => { console.error("FAIL " + m); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(1); };
try {
  const out = path.join(tmp, "out");
  const b = build(null, out);
  if (!b.ok) fail("build failed:\n" + b.log.split("\n").slice(-15).join("\n"));
  const esm = path.join(out, PLUGIN);
  if (process.argv.includes("--control")) {
    // 1. an override must be refused
    const { pluginBytes, groupBytes, recordBytes } = await import("../../build/esm.mjs");
    const d = Buffer.alloc(10); d.write("FLTV", 0, "latin1"); d.writeUInt16LE(4, 4); d.writeFloatLE(7, 6);
    const master = path.join(tmp, "Starfield.esm");
    fs.writeFileSync(master, pluginBytes({ flags: 0x1, masters: [], groups: [groupBytes("GLOB", [recordBytes("GLOB", 0x00000038, d)])] }));
    const bad = path.join(tmp, "override.esm");
    const mo = run(process.execPath, [path.join(REPO, "tools", "gates", "wp-007", "make-override.mjs"), "--master", master, "--plugin", esm, "--out", bad, "--sig", "GLOB"]);
    if (mo.status !== 0) fail("make-override: " + mo.stdout + mo.stderr);
    const c = esmCheck(bad);
    if (c.status === 0) fail("the header check passed a plugin holding an override");
    // 2. a spec change must change the hash
    const specDir = path.join(tmp, "specs");
    fs.mkdirSync(specDir);
    const t = fs.readFileSync(SPEC, "utf8");
    const from = "{name: FallbackSeconds, type: float, value: 30.0}";
    if (t.split(from).length !== 2) fail("control edit does not apply once");
    fs.writeFileSync(path.join(specDir, "proto013.yaml"), t.replace(from, "{name: FallbackSeconds, type: float, value: 31.0}"));
    const b2 = build(specDir, path.join(tmp, "out2"));
    if (!b2.ok) fail("control build failed");
    if (sha(path.join(tmp, "out2", PLUGIN)) === sha(esm)) fail("a changed spec gave the same hash");
    console.log("flagged override: " + (c.stdout + c.stderr).split("\n").find((l) => /^ESM:/.test(l)));
    console.log("PROTO CONTROL FLAGGED override hash");
  } else {
    const c = esmCheck(esm);
    if (c.status !== 0) fail("header check: " + c.stdout + c.stderr);
    const lay = run(process.execPath, [path.join(REPO, "tools", "gates", "wp-206", "qust-alias-layout.mjs"), "--plugin", esm, "--quest", "SkTr_Proto013_Probe", "--min-aliases", "1", "--check"]);
    if (lay.status !== 0 || !/QUST ALIAS LAYOUT OK/.test(lay.stdout)) fail("alias layout: " + lay.stdout + lay.stderr);
    const h = sha(esm);
    const dump = fs.readFileSync(path.join(out, "dump-esm.json"), "utf8").replace(/\r\n/g, "\n");
    if (process.argv.includes("--write")) {
      fs.mkdirSync(path.dirname(HASH), { recursive: true });
      fs.writeFileSync(HASH, `${h}  ${PLUGIN}\n`);
      fs.writeFileSync(DUMP, dump);
    } else {
      const want = fs.existsSync(HASH) ? fs.readFileSync(HASH, "utf8").split(/\s+/)[0] : "";
      if (want !== h) fail(`hash ${h} != recorded ${want || "none"} (tests/gates/WP-013/proto/SkTr_Proto_WP013.esm.sha256)`);
      const have = fs.existsSync(DUMP) ? fs.readFileSync(DUMP, "utf8").replace(/\r\n/g, "\n") : "";
      if (have !== dump) fail("dump differs from tests/gates/WP-013/proto/dump-esm.json");
    }
    const recs = (c.stdout.match(/records=(\d+)/) || [])[1];
    console.log(`PROTO BUILD OK sha256=${h.slice(0, 12)} records=${recs} overrides=0`);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
