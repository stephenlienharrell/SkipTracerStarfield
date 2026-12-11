#!/usr/bin/env node
// leaf-wp-200.1 G2: tools/papyrus-check/pins.json, the committed patch and the cache agree: the patch file's SHA-256
// equals the pin; the cache's Caprica checkout is at the pinned commit with exactly the patch applied (git diff of the
// checkout equals the committed patch); the build stamp names that commit and patch and the binary's SHA-256 matches
// it; the vanilla mirror checkout is at its pinned commit and unmodified. Cloud only (reads the cache setup.mjs made).
// Prints PINS OK caprica=<sha12> vanilla=<sha12>.
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { TOOL_DIR, PINS, CAPRICA_SRC, CAPRICA_BIN, BUILD_STAMP, VANILLA_DIR, sha256File, finish } from "../../papyrus-check/lib.mjs";

const fails = [];
const git = (cwd, ...a) => spawnSync("git", a, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const patchFile = path.join(TOOL_DIR, ...PINS.patch.file.split("/"));
const patchSha = sha256File(patchFile);
if (patchSha !== PINS.patch.sha256) fails.push(`patch SHA-256 ${patchSha} != pin ${PINS.patch.sha256}`);
if (!/^[0-9a-f]{40}$/.test(PINS.caprica.commit) || !/^[0-9a-f]{40}$/.test(PINS.vanilla.commit)) fails.push("pins are not full 40-hex commit SHAs");
if (!existsSync(path.join(CAPRICA_SRC, ".git"))) fails.push("no Caprica checkout in the cache (run node tools/papyrus-check/setup.mjs)");
else {
  const head = git(CAPRICA_SRC, "rev-parse", "HEAD").stdout.trim();
  if (head !== PINS.caprica.commit) fails.push(`Caprica checkout HEAD ${head} != pin ${PINS.caprica.commit}`);
  const diff = git(CAPRICA_SRC, "diff").stdout;
  if (diff !== readFileSync(patchFile, "utf8")) fails.push("the Caprica checkout's changes are not exactly the committed patch");
  const untracked = git(CAPRICA_SRC, "ls-files", "--others", "--exclude-standard").stdout.trim();
  if (untracked) fails.push(`untracked files in the Caprica checkout: ${untracked.split("\n").slice(0, 3).join(", ")}`);
}
let stamp = null;
try { stamp = JSON.parse(readFileSync(BUILD_STAMP, "utf8")); } catch { fails.push("no build stamp"); }
if (stamp) {
  if (stamp.capricaCommit !== PINS.caprica.commit) fails.push(`stamp commit ${stamp.capricaCommit}`);
  if (stamp.patchSha256 !== patchSha) fails.push(`stamp patch ${stamp.patchSha256}`);
  if (!existsSync(CAPRICA_BIN) || sha256File(CAPRICA_BIN) !== stamp.binarySha256) fails.push("binary SHA-256 does not match the stamp");
}
if (!existsSync(path.join(VANILLA_DIR, ".git"))) fails.push("no vanilla mirror checkout in the cache");
else {
  const head = git(VANILLA_DIR, "rev-parse", "HEAD").stdout.trim();
  if (head !== PINS.vanilla.commit) fails.push(`vanilla HEAD ${head} != pin ${PINS.vanilla.commit}`);
  const st = git(VANILLA_DIR, "status", "--porcelain").stdout.trim();
  if (st) fails.push(`vanilla checkout modified: ${st.split("\n").slice(0, 3).join(", ")}`);
  const remote = git(VANILLA_DIR, "remote", "get-url", "origin").stdout.trim();
  if (remote !== PINS.vanilla.repo) fails.push(`vanilla remote ${remote} != ${PINS.vanilla.repo}`);
}
if (existsSync(path.join(CAPRICA_SRC, ".git"))) {
  const remote = git(CAPRICA_SRC, "remote", "get-url", "origin").stdout.trim();
  if (remote !== PINS.caprica.repo) fails.push(`Caprica remote ${remote} != ${PINS.caprica.repo}`);
}
finish(fails, `PINS OK caprica=${PINS.caprica.commit.slice(0, 12)} vanilla=${PINS.vanilla.commit.slice(0, 12)}`);
