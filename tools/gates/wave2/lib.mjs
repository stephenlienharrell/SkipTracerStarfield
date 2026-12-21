// Shared helpers for the wave-2 integration gates (leaf-wave2-integrate.1).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { pythonCmd } from "../common/python.mjs";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const BASE = "a68793d"; // origin/claude/project-thread-ali0ob when wave 2 was integrated

// The wave-2 branches as merged (tips pinned: the PC run adds evidence commits to some of them later).
// 2026-12-21: WP-201 re-pinned 198e471 -> 45b6b90 (b22 evidence 9905111 + the cloud fix: vanilla-shaped generated scenes,
// so the WP-201 prototype plugin's hash changes on purpose: G4 compares it at the new tip) and WP-018 re-pinned
// 881a36c -> 677aeaf (b22 evidence ba15cda + the engine-value allow-list of the vanilla-key checker; prototype unchanged).
// 2026-12-21 (b23): WP-017 re-pinned 76fcb06 -> 0243e9f (b22 harness audit 786337a + the b23 master-name case fix: the
// generator compares master names without case and writes the config's spelling; WP-017's stand-in SFBGS003.esm now
// names its master "starfield.esm" and its mission quest links a Starfield.esm record, as the game's does, so the
// cloud-built WP-017 prototype hashes change on purpose; G4 compares them at the new tip). WP-015 re-pinned
// 6b7c678 -> 6debba9 (b22 harness audit 767c9d3 + the b23 redesign: childless blueprint-cell copies, sized landing
// markers, the inspect layout; the WP-015 ship tool changed on purpose, G4 compares it at the new tip; the
// tools/records-built WP-015 harness plugin is unchanged). Neither had PC evidence of those prototypes yet.
export const BRANCHES = [
  ["wp-006-fixes-b21", "f632d37"], ["wp-201-quest-lifecycle", "45b6b90"], ["wp-016-ship-reads", "0e1d174"],
  ["wp-018-security-scanner-bounty", "677aeaf"], ["wp-012-persist-names", "7346511"], ["wp-013-crime-events", "393309a"],
  ["wp-014-capture", "ad4c1c6"], ["wp-019-cruise-pcm", "74a643f"], ["wp-011-tracker-terminal", "7e0d037"],
  ["wp-017-boards", "0243e9f"], ["wp-015-ships", "6debba9"], ["wp-023-tone", "eca9b7d"], ["wp-023-voice", "578ded6"],
];

// Every dev-only prototype plugin a wave-2 cloud leaf builds with tools/records: [WP, branch, config, data].
// data "none" = no game data; "standin017" = the stand-in masters WP-017's ProtoBuildTests write (SKTR_WP017_STANDIN);
// "standinCopy" = a stand-in Starfield.esm with one record per copyFrom of the config's plan (tools/gates/wave2/standin;
// these prototypes copy vanilla records and otherwise build only on bor with the game's Data folder).
export const PROTOS = [
  ["WP-201", "wp-201-quest-lifecycle", "tests/gates/WP-201/bor/proto/records.config.json", "none"],
  ["WP-016", "wp-016-ship-reads", "tests/gates/WP-016/bor/proto/records.config.json", "none"],
  ["WP-018", "wp-018-security-scanner-bounty", "tests/gates/WP-018/bor/proto/records.config.json", "none"],
  ["WP-012", "wp-012-persist-names", "tests/gates/WP-012/bor/proto/records.config.json", "standinCopy"],
  ["WP-012", "wp-012-persist-names", "tests/gates/WP-012/fixtures/generator/records.config.json", "none"],
  ["WP-013", "wp-013-crime-events", "tests/gates/WP-013/bor/proto/records.config.json", "none"],
  ["WP-014", "wp-014-capture", "tests/gates/WP-014/bor/harness/records.config.json", "none"],
  ["WP-019", "wp-019-cruise-pcm", "tests/gates/WP-019/bor/proto/records.config.json", "none"],
  ["WP-011", "wp-011-tracker-terminal", "tests/gates/WP-011/bor/proto/records.config.json", "standinCopy"],
  ["WP-011", "wp-011-tracker-terminal", "tests/gates/WP-011/bor/auto/records.config.json", "none"],
  ["WP-017", "wp-017-boards", "tests/gates/WP-017/bor/proto/records.config.json", "standin017"],
  ["WP-017", "wp-017-boards", "tests/gates/WP-017/bor/protob/records.config.json", "standin017"],
  ["WP-015", "wp-015-ships", "tests/gates/WP-015/bor/proto/records.config.json", "none"],
];

// Prototype plugins that a WP's own tool writes (not tools/records): [WP, branch, paths that must not differ].
export const OWN_TOOLS = [
  ["WP-015", "wp-015-ships", ["tools/gates/wp-015/ships", "tools/gates/wp-015/ships.Tests", "tests/gates/WP-015/bor"]],
  ["WP-016", "wp-016-ship-reads", ["tests/gates/WP-016/bor"]],
];

export const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
export const shaFile = (f) => sha256(fs.readFileSync(f));
export const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28, windowsHide: true, ...opts });
  return { code: r.status, out: r.stdout || "", err: r.stderr || "", all: (r.stdout || "") + (r.stderr || "") + (r.error ? String(r.error) : "") };
};
export const git = (args, cwd = REPO) => run("git", args, { cwd });
export const PY = () => pythonCmd();
export const tmpDir = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));
export const tailOf = (s, n = 6) => s.trim().split(/\r?\n/).slice(-n).join(" | ");

// Extract the tree of a commit (or "WORKTREE" = the current checkout's tracked files) into dir.
export function exportTree(rev, dir) {
  fs.mkdirSync(dir, { recursive: true });
  if (rev === "WORKTREE") {
    const files = git(["ls-files", "-z"]).out.split("\0").filter(Boolean);
    for (const f of files) {
      const src = path.join(REPO, f);
      if (!fs.existsSync(src) || fs.lstatSync(src).isDirectory()) continue;
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.copyFileSync(src, path.join(dir, f));
    }
    return;
  }
  const tar = path.join(dir, "..", path.basename(dir) + ".tar");
  const a = git(["archive", "--format=tar", "-o", tar, rev]);
  if (a.code !== 0) throw new Error(`git archive ${rev}: ${a.all}`);
  const x = run("tar", ["-xf", tar, "-C", dir]);
  fs.rmSync(tar, { force: true });
  if (x.code !== 0) throw new Error(`tar ${rev}: ${x.all}`);
}

// Build one records config in a tree with that tree's generator; returns {ok, files: {name: sha256}, log}.
export function buildIn(tree, config, data) {
  const out = path.join(tree, "..", path.basename(tree) + "-out-" + sha256(config + data).slice(0, 8));
  fs.rmSync(out, { recursive: true, force: true });
  const r = run(PY(), ["-X", "utf8", path.join(tree, "tools", "records", "sktr_records.py"), "--config", path.join(tree, config), "build",
    "--frozen", "--out", out, "--data", data], { cwd: tree, timeout: 900000 });
  const files = {};
  if (fs.existsSync(out)) for (const f of fs.readdirSync(out).sort()) if (/\.(esm|esp)$/i.test(f)) files[f] = shaFile(path.join(out, f));
  return { ok: r.code === 0 && /^BUILD OK /m.test(r.out) && Object.keys(files).length > 0, files, log: r.all, out };
}

// Write WP-017's stand-in masters with a tree's own test code.
export function standin017(tree, dest) {
  const r = run(process.env.SKTR_DOTNET || "dotnet", ["test", path.join(tree, "tools", "records", "SkTrRecords.Tests"), "--filter",
    "FullyQualifiedName~ProtoBuildTests"], { env: { ...process.env, SKTR_WP017_STANDIN: dest }, timeout: 900000 });
  if (r.code !== 0 || !fs.existsSync(path.join(dest, "Starfield.esm"))) throw new Error("stand-in: " + tailOf(r.all));
  return Object.fromEntries(fs.readdirSync(dest).sort().filter((f) => /\.esm$/i.test(f)).map((f) => [f, shaFile(path.join(dest, f))]));
}

// A stand-in Starfield.esm for a config whose records copy vanilla ones: plan it in `tree` (frozen), then run the
// stand-in writer from a temp copy of tools/gates/wave2/standin (no build output in the repo). Returns {dir, sha256}.
export function standinCopy(tree, config, dest) {
  const plan = path.join(dest + "-plan.json");
  const p = run(PY(), ["-X", "utf8", path.join(tree, "tools", "records", "sktr_records.py"), "--config", path.join(tree, config), "plan", "--frozen",
    "--out", plan], { cwd: tree, timeout: 600000 });
  if (p.code !== 0) throw new Error("stand-in plan: " + tailOf(p.all));
  const proj = dest + "-src";
  fs.cpSync(path.join(REPO, "tools", "gates", "wave2", "standin"), proj, { recursive: true });
  const r = run(process.env.SKTR_DOTNET || "dotnet", ["run", "--project", proj, "-c", "Release", "--", "--out", dest, "--plan", plan], { timeout: 900000 });
  if (r.code !== 0 || !/^STANDIN OK /m.test(r.out)) throw new Error("stand-in writer: " + tailOf(r.all));
  return { dir: dest, sha256: shaFile(path.join(dest, "Starfield.esm")) };
}
