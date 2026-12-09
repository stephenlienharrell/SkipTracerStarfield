#!/usr/bin/env node
// leaf-wp-003.1:G13 (D220). The repo's first commit is on `main` of
// github.com/stephenlienharrell/SkipTracerStarfield, and `main` is the default branch.
// Network (git ls-remote); cloud only, like G6n.
//
//   node tools/gates/wp-003/check-first-commit.mjs [remote]      (default remote: origin)
//
// Asserts: the remote URL is that repo; the remote's HEAD points to refs/heads/main; this clone's
// HEAD has exactly one root commit R; the remote main tip is present locally (fetch it first) and
// its history also has exactly one root commit, R. So the first commit of main is the first commit
// of the work checked out here. Prints FIRST COMMIT ON MAIN <R> only after every assertion passes.
import { spawnSync } from "node:child_process";
import { git, finish, run } from "./lib.mjs";

const REPO = /^(https:\/\/|git@)github\.com[/:]stephenlienharrell\/skiptracerstarfield(\.git)?\/?$/i;

function lsRemote(args) {
  let last = "";
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = spawnSync("git", ["ls-remote", ...args], { encoding: "utf8", windowsHide: true });
    if (r.status === 0) return r.stdout;
    last = String(r.stderr || (r.error && r.error.message) || "").trim();
    if (attempt < 4) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000 * 2 ** (attempt - 1));
  }
  throw new Error("git ls-remote " + args.join(" ") + " failed: " + last);
}

const roots = (rev) => git(["rev-list", "--max-parents=0", rev]).split("\n").map((s) => s.trim()).filter(Boolean);

run(() => {
  const remote = process.argv[2] || "origin";
  const failures = [];
  const url = git(["remote", "get-url", remote]).trim();
  if (!REPO.test(url)) failures.push("remote " + remote + " is " + url + ", not github.com/stephenlienharrell/SkipTracerStarfield");

  const symref = lsRemote(["--symref", url, "HEAD"]);
  const head = /^ref: (\S+)\s+HEAD$/m.exec(symref);
  if (!head) failures.push("remote HEAD is not a symbolic ref (empty repo?)");
  else if (head[1] !== "refs/heads/main") failures.push("remote default branch is " + head[1] + ", not refs/heads/main");

  const mainLine = /^([0-9a-f]{40})\s+refs\/heads\/main$/m.exec(lsRemote([url, "refs/heads/main"]));
  if (!mainLine) throw new Error("remote has no refs/heads/main");
  const mainTip = mainLine[1];

  const localRoots = roots("HEAD");
  if (localRoots.length !== 1) failures.push("HEAD has " + localRoots.length + " root commits, expected 1");
  const present = spawnSync("git", ["cat-file", "-e", mainTip + "^{commit}"], { windowsHide: true }).status === 0;
  if (!present) throw new Error("remote main tip " + mainTip + " is not in this clone; run `git fetch " + remote + " main` first");
  const mainRoots = roots(mainTip);
  if (mainRoots.length !== 1) failures.push("main has " + mainRoots.length + " root commits, expected 1");
  if (localRoots[0] && mainRoots[0] && localRoots[0] !== mainRoots[0]) {
    failures.push("main's first commit " + mainRoots[0] + " is not HEAD's first commit " + localRoots[0]);
  }
  console.log("remote main tip " + mainTip + "; first commit " + (mainRoots[0] || "?"));
  finish(failures, "FIRST COMMIT ON MAIN " + (mainRoots[0] || ""));
});
