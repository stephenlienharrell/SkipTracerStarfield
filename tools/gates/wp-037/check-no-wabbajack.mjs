// leaf-wp-037.1:G12 and G13. No tool under tools/pc writes under E:\Wabbajack\, or reuses or calls anything
// from there.
//  Static: a line that names the Wabbajack tree (any case, either slash) is allowed only in
//  tools/pc/sktr_common.py (the guard itself) or as refusal-test input in a tests/ file, and only with an
//  sktr-guard marker; a tests/ line that also writes is flagged.
//  Run time (tools/pc only): every tool that writes or runs something is pointed at the modlist's _project
//  folder (and other subfolders) and must refuse with the guard's message, leaving a temp working folder empty.
//   --must-flag  positive control: every file in the folder must be flagged (prints CONTROL FLAGGED)
import path from "node:path";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { py, tool, tmpDir, rmTree, writeText, listFiles, readText, finish, positional, REPO_ROOT, FIX, rel } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tools/pc");
const mustFlag = process.argv.includes("--must-flag");
const TREE = /wabbajack/i;
const WRITE = /write_text|write_bytes|\bopen\s*\(|copy|move|mkdir|rename|unlink|rmtree|Set-Content|Out-File|Add-Content|New-Item|Copy-Item|Move-Item|Remove-Item|subprocess|Popen|os\.system|&\s*['"]/i;
const TEXT_EXT = /\.(py|ps1|psm1|cmd|bat|md|txt|json|pas|csv|ini|mjs|js)$/i;

function staticScan(root) {
  const flagged = new Map();
  for (const f of listFiles(root)) {
    if (!TEXT_EXT.test(f)) continue;
    const r = path.relative(root, f).split(path.sep);
    const inTests = r.slice(0, -1).includes("tests");
    const isGuard = r.length === 1 && r[0] === "sktr_common.py";
    readText(f).split(/\r?\n/).forEach((line, i) => {
      if (!TREE.test(line)) return;
      const marked = /sktr-guard/.test(line);
      const ok = marked && (isGuard || (inTests && !WRITE.test(line)));
      if (!ok) flagged.set(path.basename(f), (flagged.get(path.basename(f)) || []).concat(rel(f) + ":" + (i + 1)));
    });
  }
  return flagged;
}

const failures = [];
const flagged = staticScan(dir);
if (mustFlag) {
  const files = listFiles(dir).filter((f) => TEXT_EXT.test(f)).map((f) => path.basename(f));
  if (files.length < 3) failures.push("control folder needs at least 3 files (writer, caller, marked reference)");
  for (const f of files) if (!flagged.has(f)) failures.push("control not flagged: " + f);
  finish(failures, "CONTROL FLAGGED");
} else {
  for (const [, where] of flagged) failures.push("names the Wabbajack tree outside the guard: " + where.join(", "));
  const guard = readText(path.join(dir, "sktr_common.py"));
  if (!/def guard_write/.test(guard) || !/def guard_exec/.test(guard)) failures.push("sktr_common.py has no guard_write/guard_exec");

  // Run time.
  const cwd = tmpDir(), work = tmpDir();
  // In the cloud the literal E:\ paths are harmless relative names (and the empty working folder proves nothing
  // was written). On bor E: is real, so a broken guard must not be able to write into the modlist: there the
  // same tree is spelled under the temp folder, which the guard refuses just the same (any drive, any depth).
  const WJ = process.platform === "win32" ? path.join(work, "Wabbajack", "My Starfield List") : "E:\\Wabbajack\\My Starfield List";
  const PJ = WJ + "\\_project";
  try {
    const lib = path.join(work, "SaveLibrary");
    writeText(path.join(lib, "NEW", "NEW.sfs"), "SFS");
    writeText(path.join(lib, "NEW", "meta.json"), JSON.stringify({ hash: createHash("sha256").update("SFS").digest("hex") }));
    const V = path.join(FIX, "voice");
    const cases = [
      ["sktr_log.py", "mark", "E1-X01", "--state-dir", PJ + "\\evidence\\marks", "--log-dir", work],
      ["sktr_save.py", "backup", "--backup-dir", PJ + "\\backup", "--saves-dir", work, "--dev-root", work],
      ["sktr_save.py", "restore", "NEW", "--library", lib, "--saves-dir", WJ.replace(/\\/g, "/").replace("Wabbajack", "wabbajack") + "/profiles/Odyssey/saves"],
      ["sktr_xedit.py", "run", "SkTr_Report.pas", "--out", PJ + "\\evidence\\r.txt", "--work", work],
      ["sktr_xedit.py", "run", "SkTr_Report.pas", "--work", PJ + "\\work"],
      ["sktr_xedit.py", "run", "SkTr_Report.pas", "--launch", "direct", "--work", work, "--out", path.join(work, "r.txt"),
        "--overwrite", path.join(work, "ow"), "--sf1edit", WJ + "\\tools\\SF1Edit\\SF1Edit64.exe"],
      ["sktr_ck_harvest.py", "--repo", PJ, "--overwrite", path.join(work, "ow"), "--mods", path.join(work, "mods")],
      ["sktr_ck_harvest.py", "--mods", WJ + "\\mods", "--overwrite", path.join(work, "ow"), "--repo", work],
      ["sktr_shot.py", "E1-X01", "shot", "--epoch", "E1", "--out-root", PJ + "\\evidence"],
      ["sktr_rec.py", "start", "E1-X01", "clip", "--epoch", "E1", "--out-root", PJ + "\\evidence", "--port", "9"],
      ["sktr_rec.py", "start", "E1-X01", "clip", "--epoch", "E1", "--out-root", work, "--state", PJ + "\\rec.json", "--port", "9"],
      ["sktr_audio.py", "level", "--seconds", "0.1", "--save", PJ + "\\a.wav"],
      ["sktr_voice_cover.py", "--manifest", path.join(V, "manifest.csv"), "--log", path.join(V, "session.log"), "--no-lip", "--out", PJ + "\\v.csv"],
      ["sktr_bat.py", "E1-X01", "--line", "tgm", "--game-root", WJ + "\\Stock Game"],
    ];
    for (const c of cases) {
      const r = py([tool(c[0]), ...c.slice(1)], { cwd });
      if (r.code === 0 || !/inside the Wabbajack tree/.test(r.err)) failures.push("not refused: " + c.join(" ") + " :: exit " + r.code + " " + r.all.trim().slice(-300));
    }
    const left = listFiles(cwd);
    if (left.length) failures.push("files appeared in the working folder: " + left.map((f) => path.basename(f)).join(", "));
    if (existsSync(path.join(lib, "NEW", "x"))) failures.push("library touched");
  } finally { rmTree(cwd); rmTree(work); }
  finish(failures, "NO WABBAJACK WRITES");
}
