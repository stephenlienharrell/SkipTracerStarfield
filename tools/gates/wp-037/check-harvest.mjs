// leaf-wp-037.1:G18. sktr_ck_harvest.py on fixture folders (built in a temp copy from the JSON specs, since
// plugin and voice extensions are never tracked):
//  - one unknown file in overwrite (positive control): exit 5, the file named, nothing moved, nothing deleted;
//  - the clean set: every known path moved into SkipTracer-work (or its proto mod, or the repo for sources),
//    the header gate run, SHA-256 hashes recorded in the manifest, overwrite left empty;
//  - a failing header gate: exit 8 and no manifest.
import path from "node:path";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, mkdirSync } from "node:fs";
import { py, tool, tmpDir, rmTree, writeText, readText, snapshotTree, listFiles, finish, positional, REPO_ROOT, FIX } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/fixtures/harvest");
const GOOD = path.join(FIX, "xedit", "good-report.txt"), BAD = path.join(FIX, "xedit", "bad-report.txt");
const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };

function build(specName) {
  const d = tmpDir();
  let spec = JSON.parse(readText(path.join(dir, specName)));
  let extra = null;
  if (spec.base) { extra = [spec.unknownFile, spec.unknownContent]; spec = JSON.parse(readText(path.join(dir, spec.base))); }
  for (const [p, t] of Object.entries(spec.overwrite)) writeText(path.join(d, "overwrite", p), t);
  for (const [p, t] of Object.entries(spec.work)) writeText(path.join(d, "mods", "SkipTracer-work", p), t);
  if (extra) writeText(path.join(d, "overwrite", extra[0]), extra[1]);
  mkdirSync(path.join(d, "repo"));
  return { d, spec, extra };
}
const H = (d, ...a) => py([tool("sktr_ck_harvest.py"), "--overwrite", path.join(d, "overwrite"), "--mods", path.join(d, "mods"),
  "--repo", path.join(d, "repo"), "--skip-dump", ...a]);

let B = build("unknown.json");
try {
  const before = JSON.stringify([snapshotTree(path.join(B.d, "overwrite")), snapshotTree(path.join(B.d, "mods"))]);
  const r = H(B.d, "--header-report", GOOD);
  expect(r.code === 5, "unknown path must stop with exit 5, got " + r.code + ": " + r.all);
  expect(r.err.replace(/\\/g, "/").includes("UNKNOWN " + B.extra[0]), "the unknown file must be named: " + r.err);
  expect(JSON.stringify([snapshotTree(path.join(B.d, "overwrite")), snapshotTree(path.join(B.d, "mods"))]) === before, "something was moved or deleted");
  expect(listFiles(path.join(B.d, "repo")).length === 0, "the repo was written");
} finally { rmTree(B.d); }

B = build("clean.json");
try {
  const r = H(B.d, "--header-report", GOOD);
  expect(r.code === 0 && /HARVEST OK moved=\d+ repo_files=2 overwrite=empty/.test(r.out) && /HEADER GATE OK slot=FD01/.test(r.out), "clean harvest: " + r.all);
  expect(listFiles(path.join(B.d, "overwrite")).length === 0, "overwrite not empty after the harvest");
  const work = path.join(B.d, "mods", "SkipTracer-work");
  for (const p of B.spec.expectWork) expect(existsSync(path.join(work, p)), "not in SkipTracer-work: " + p);
  expect(readFileSync(path.join(work, "SkipTracer.esm"), "utf8") === B.spec.overwrite["SkipTracer.esm"], "the new plugin did not replace the old one");
  for (const p of B.spec.expectMods) expect(existsSync(path.join(B.d, "mods", p)), "not in its proto mod: " + p);
  for (const p of B.spec.expectRepo) expect(existsSync(path.join(B.d, "repo", p)), "source not copied to the repo: " + p);
  const manPath = path.join(B.d, "repo", "plugin", "harvest-manifest.json");
  expect(existsSync(manPath), "no manifest");
  if (existsSync(manPath)) {
    const man = JSON.parse(readText(manPath));
    const files = man.files || {};
    expect(Object.keys(files).length === B.spec.expectWork.length, "manifest lists " + Object.keys(files).length + " files, want " + B.spec.expectWork.length);
    const sha = createHash("sha256").update(readFileSync(path.join(work, "SkipTracer.esm"))).digest("hex");
    expect(JSON.stringify(files).toLowerCase().includes(sha), "manifest lacks the plugin's SHA-256");
    expect(JSON.stringify(man.sigcounts) === JSON.stringify({ GLOB: 2, QUST: 10 }), "manifest lacks the header-gate record counts");
  }
} finally { rmTree(B.d); }

B = build("clean.json");
try {
  const r = H(B.d, "--header-report", BAD);
  expect(r.code === 8 && /HEADER GATE: /.test(r.err), "failing header gate must stop with exit 8: " + r.all);
  expect(!existsSync(path.join(B.d, "repo", "plugin", "harvest-manifest.json")), "a manifest was written after a failed header gate");
} finally { rmTree(B.d); }
finish(failures, "HARVEST OK");
