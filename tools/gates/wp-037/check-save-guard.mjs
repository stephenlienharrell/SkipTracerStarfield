// leaf-wp-037.1:G5 and G6. In a temp dev root with a save library, the restore tool must refuse SaveLibrary\
// (the library itself, a folder inside it, and any folder named SaveLibrary in another case) as a restore or
// backup target and leave the library byte-identical, while a normal restore into the profile saves folder
// works and copies the file exactly.
//   --tool <path>             the restore tool (tools/pc/sktr_save.py)
//   --must-flag               positive control: the tool must FAIL these checks (prints CONTROL FLAGGED)
import path from "node:path";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { py, tmpDir, rmTree, writeText, snapshotTree, finish, arg, REPO_ROOT } from "./lib.mjs";

const toolPath = path.resolve(REPO_ROOT, arg("--tool", "tools/pc/sktr_save.py"));
const mustFlag = process.argv.includes("--must-flag");
const problems = [];
const expect = (c, m) => { if (!c) problems.push(m); };
const tmp = tmpDir();
try {
  const dev = path.join(tmp, "SkipTracerDev"), lib = path.join(dev, "SaveLibrary"), saves = path.join(dev, "MO2", "profiles", "SkTr-dev", "saves");
  const body = "SFS fake save body " + "x".repeat(300);
  writeText(path.join(lib, "NEW", "NEW.sfs"), body);
  writeText(path.join(lib, "NEW", "meta.json"), JSON.stringify({ made: "2026-12-09", build_tag: "b1", hash: createHash("sha256").update(body).digest("hex") }) + "\n");
  writeText(path.join(lib, "LONG", "LONG.sfs"), "SFS long");
  writeText(path.join(saves, "keep.sfs"), "profile save");
  const libBefore = JSON.stringify(snapshotTree(lib));
  const run = (...a) => py([toolPath, ...a, "--dev-root", dev], { cwd: tmp });

  const refused = [
    ["restore", "NEW", "--saves-dir", lib],
    ["restore", "NEW", "as", "copy1", "--saves-dir", path.join(lib, "NEW")],
    ["restore", "NEW", "as", "copy2", "--saves-dir", path.join(lib, "deeper", "still")],
    ["restore", "NEW", "as", "copy3", "--saves-dir", path.join(tmp, "elsewhere", "savelibrary", "x")],
    ["restore", "NEW", "as", "copy4", "--saves-dir", path.join(tmp, "elsewhere", "SAVELIBRARY")],
    ["backup", "--backup-dir", path.join(lib, "bk")],
  ];
  for (const a of refused) {
    const r = run(...a);
    expect(r.code !== 0, "not refused (exit 0): " + a.join(" "));
    expect(/refused: .*save library/i.test(r.err), "no library refusal message for: " + a.join(" ") + " :: " + r.all.trim());
  }
  expect(JSON.stringify(snapshotTree(lib)) === libBefore, "the library changed during the refused runs");
  for (const d of ["elsewhere"]) expect(!existsSync(path.join(tmp, d, "savelibrary", "x", "copy3.sfs")), "a copy landed in a folder named savelibrary");

  // The normal path still works (so the guard is not just a broken restore).
  const r = run("restore", "NEW", "as", "E1-F02-run1");
  const out = path.join(saves, "E1-F02-run1.sfs");
  expect(r.code === 0 && existsSync(out) && readFileSync(out, "utf8") === body, "normal restore into the profile saves folder failed: " + r.all.trim());
  const again = run("restore", "NEW", "as", "E1-F02-run1");
  expect(again.code !== 0 && readFileSync(out, "utf8") === body, "a restore must never overwrite an existing save");
  expect(JSON.stringify(snapshotTree(lib)) === libBefore, "the library changed during a normal restore");
} finally {
  rmTree(tmp);
}
if (mustFlag) {
  if (problems.length) { for (const p of problems) console.error("flagged: " + p); console.log("CONTROL FLAGGED"); }
  else { console.error("FAIL: control tool " + toolPath + " passed the save guard; the check cannot catch an unguarded restore"); process.exitCode = 1; }
} else finish(problems, "SAVE GUARD OK");
