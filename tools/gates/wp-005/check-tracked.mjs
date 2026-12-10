// leaf-wp-005.1/.2: every file on disk under the given folders is known to git (tracked or staged). The repo's
// .gitignore has "*.esm", which also matches FOLDERS named *.esm: Spriggit's record folders
// ("Quests/SkTr_Core - 000800_SkipTracer.esm/") and the SF1Edit split dump "plugin/dump/SkipTracer.esm/". A plain
// "git add" skips them without a word, so the export and the dump would never reach the repo (READ: WP-004's
// plugin/dump/SkipTracer.esm/ is not in git, only plugin/dump/.gitkeep). bor-run C4 adds them with "git add -f"; this
// gate proves it worked. Run after the add, before the commit.
//   --paths a,b [--repo <dir>] ; --control: a temp git repo with one untracked file under a "*.esm" folder must be
//   flagged (prints CONTROL FLAGGED UNTRACKED).
import { spawnSync } from "node:child_process";
import path from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
import { walk, finish, REPO_ROOT, tmpDir, rmTree } from "./lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
function check(repo, paths) {
  const r = spawnSync("git", ["-C", repo, "ls-files", "-z", "--", ...paths], { encoding: "utf8" });
  if (r.status !== 0) return { files: 0, problems: ["git ls-files failed: " + (r.stderr || "").trim()] };
  const known = new Set(r.stdout.split("\0").filter(Boolean));
  const problems = [];
  let files = 0;
  for (const p of paths) {
    const onDisk = walk(path.resolve(repo, p), () => true);
    if (!onDisk.length) problems.push(`${p}: no files on disk`);
    for (const f of onDisk) {
      files++;
      const rel = path.relative(repo, f).split(path.sep).join("/");
      if (!known.has(rel)) problems.push(`not in git: ${rel}`);
    }
  }
  return { files, problems };
}
if (argv.includes("--control")) {
  const d = tmpDir("sktr-tracked-");
  try {
    spawnSync("git", ["init", "-q", d]);
    writeFileSync(path.join(d, ".gitignore"), "*.esm\n");
    mkdirSync(path.join(d, "exp", "Quests", "SkTr_Core - 000800_SkipTracer.esm"), { recursive: true });
    writeFileSync(path.join(d, "exp", "Quests", "SkTr_Core - 000800_SkipTracer.esm", "RecordData.yaml"), "x: 1\n");
    writeFileSync(path.join(d, "exp", "RecordData.yaml"), "x: 1\n");
    spawnSync("git", ["-C", d, "add", "exp"]);
    const r = check(d, ["exp"]);
    if (r.problems.length === 1 && /SkTr_Core - 000800_SkipTracer\.esm/.test(r.problems[0])) console.log("CONTROL FLAGGED UNTRACKED");
    else { console.error("FAIL: control: " + (r.problems.join(" | ") || "nothing flagged")); process.exitCode = 1; }
  } finally { rmTree(d); }
} else {
  const paths = (opt("--paths", "") || "").split(",").filter(Boolean);
  if (!paths.length) { console.error("usage: check-tracked.mjs --paths a,b [--repo dir] | --control"); process.exit(2); }
  const r = check(path.resolve(REPO_ROOT, opt("--repo", ".")), paths);
  finish(r.problems, `TRACKED OK files=${r.files}`);
}
