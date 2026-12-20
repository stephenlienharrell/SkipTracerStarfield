#!/usr/bin/env node
// leaf-wp-006.1: check-bor006.mjs (the bor evidence decisions of leaf-wp-006.2) passes a good evidence file and fails a
// bad one in every mode. The evidence files are made here in a temp folder in the shapes wp006_runs.py,
// sktr_records.py build and SkTr_ListHoldingCellLinks.pas write; nothing is committed. Prints BOR006 CHECKS PROVEN.
import path from "node:path";
import { writeFileSync, readFileSync } from "node:fs";
import crypto from "node:crypto";
import { node, tmpDir, rmTree, fromRoot, walk, isPsc, finish, py } from "../wp-005/lib.mjs";

const C = fromRoot("tools", "gates", "wp-006", "check-bor006.mjs");
const failures = [];
const tmp = tmpDir("sktr-wp006-bor-");
const w = (n, t) => { const p = path.join(tmp, n); writeFileSync(p, typeof t === "string" ? t : JSON.stringify(t, null, 1)); return p; };
const run = (name, args, want, token) => {
  const r = node([C, ...args]);
  const ok = r.code === 0 && r.out.includes(token);
  console.log(`${name}: ${ok ? "pass" : "fail"} (want ${want ? "pass" : "fail"})`);
  if (ok !== want) failures.push(`${name} should ${want ? "pass" : "fail"}: ${r.all.trim()}`);
};
try {
  const pscs = walk(fromRoot("scripts", "Source"), isPsc).map((f) => path.relative(fromRoot("scripts", "Source"), f));
  const H = "a".repeat(64);
  const dev = pscs.map((s) => ({ script: s, release: false, exit: 0, pex: H, log: "x" }));
  const harness = { script: "SkTr_Harness006.psc", release: false, exit: 0, pex: H, log: "y" };
  const cg = w("compile-good.json", { dev, harness });
  run("compile good", ["compile", cg], true, "COMPILE OK");
  run("compile bad", ["compile", w("compile-bad.json", { dev: [...dev.slice(1), { ...dev[0], exit: 1, pex: "MISSING" }], harness })], false, "COMPILE OK");
  run("compile short", ["compile", w("compile-short.json", { dev: dev.slice(1), harness })], false, "COMPILE OK");

  const r = py(["-c", "import sys,json; sys.path.insert(0, sys.argv[1]); import wp006_runs as w; print(json.dumps([s.id for s in w.SESSIONS]))", fromRoot("tests", "gates", "WP-006", "bor")]);
  const sessions = JSON.parse(r.out);
  const rows = sessions.map((s) => ({ session: s, exit: 0, sha256: H }));
  run("variants good", ["variants", w("v-good.json", { variants: rows })], true, "VARIANTS OK");
  run("variants bad", ["variants", w("v-bad.json", { variants: rows.slice(1) })], false, "VARIANTS OK");

  const esm = w("SkipTracer.esm", "not a plugin, a hash fixture");
  const esmSha = crypto.createHash("sha256").update(readFileSync(esm)).digest("hex");
  const pex = dev.map((d) => ({ file: "Scripts/" + d.script.replace(/\.psc$/, ".pex"), sha256: H }));
  run("deploy good", ["deploy", w("d-good.json", { esm_sha256: esmSha, pex, harness_pex_sha256: H }), "--esm", esm, "--compile", cg], true, "DEPLOY OK");
  run("deploy bad", ["deploy", w("d-bad.json", { esm_sha256: H, pex, harness_pex_sha256: H }), "--esm", esm, "--compile", cg], false, "DEPLOY OK");

  const lock = JSON.parse(readFileSync(fromRoot("plugin", "records", "formids.lock.json"), "utf8"));
  lock.reserved = { "000AF0": "NavigationMesh of SkTr_TestCell", "000AF1": "NavigationMesh of SkTr_HoldingCell" };
  const lk = w("lock.json", lock);
  const build = (cells) => cells.join("\n") + "\nVERIFY OK\nBUILD OK tools\\records\\out\\wp006\\SkipTracer.esm\n";
  run("navmesh good", ["navmesh", w("b-good.txt", build(["NAVMESH SkTr_TestCell count=1 ids=000AF0", "NAVMESH SkTr_HoldingCell count=1 ids=000AF1"])), "--lock", lk], true, "NAVMESH OK");
  run("navmesh missing", ["navmesh", w("b-miss.txt", build(["NAVMESH SkTr_TestCell count=1 ids=000AF0"])), "--lock", lk], false, "NAVMESH OK");
  run("navmesh unreserved", ["navmesh", w("b-unres.txt", build(["NAVMESH SkTr_TestCell count=1 ids=000AF0", "NAVMESH SkTr_HoldingCell count=1 ids=000AF2"])), "--lock", lk], false, "NAVMESH OK");

  run("holding good", ["holding", w("h-good.txt", "HOLDINGCELL_LINKS=0 ALLOWED=0 CELL_FOUND=1\r\n")], true, "HOLDING CELL UNREACHABLE");
  run("holding link", ["holding", w("h-link.txt", "LINK kind=door from=SkTr_X to=Y fromcell=Z allowed=0\r\nHOLDINGCELL_LINKS=1 ALLOWED=0 CELL_FOUND=1\r\n")], false, "HOLDING CELL UNREACHABLE");
  run("holding no cell", ["holding", w("h-nocell.txt", "HOLDINGCELL_LINKS=0 ALLOWED=0 CELL_FOUND=0\r\n")], false, "HOLDING CELL UNREACHABLE");

  const good = ["[16:36:51] Papyrus log opened (PC-64)", "[16:37:29] SkTr_Harness006 SKTR|H006|cell-form|PASS id=2562", "[16:37:29] SkTr_Harness006 SKTR|H006|coc-cell|PASS",
    "[16:37:29] SkTr_Harness006 SKTR|H006|coc-3d|PASS", "[16:37:34] SkTr_Harness006 SKTR|H006|coc-floor|PASS z0=1 z1=1", "[16:37:34] SkTr_Harness006 SKTR|DONE|H006|mode=Cell pass=4 fail=0"].join("\r\n") + "\r\n";
  run("harness good", ["harness", "cell", "--log", w("p-good.log", good)], true, "HARNESS OK session=cell");
  run("harness fail", ["harness", "cell", "--log", w("p-bad.log", good.replace("coc-floor|PASS", "coc-floor|FAIL").replace("fail=0", "fail=1"))], false, "HARNESS OK");
} finally { rmTree(tmp); }
finish(failures, "BOR006 CHECKS PROVEN");
