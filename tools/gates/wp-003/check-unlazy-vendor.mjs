#!/usr/bin/env node
// leaf-wp-003.1:G6 and G6n. The vendored unlazy copy in tools/unlazy/ against tools/unlazy/UPSTREAM.
//
//   --offline  every file in tools/unlazy (UPSTREAM itself aside) has the SHA-256 and byte count
//              UPSTREAM lists, LICENSE included, and no file is missing or extra. Needs no network,
//              so any re-verify (cloud or bor) can run it. Prints
//              VENDOR MATCHES UPSTREAM <commit>
//   --network  fetches the pinned commit from the repo URL in UPSTREAM with git (into a throwaway
//              repo in the OS temp folder; git honours the proxy settings), and checks that every
//              path UPSTREAM lists exists there as a blob with the same SHA-256 and byte count, and
//              that the LICENSE is MIT. Cloud only. Prints
//              UPSTREAM MATCHES <commit>
import { readFileSync, readdirSync, mkdtempSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fromRoot, git, readLines, finish, run } from "./lib.mjs";

const VENDOR = fromRoot("tools", "unlazy");
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function readUpstream() {
  const meta = {};
  const files = [];
  let inFiles = false;
  for (const raw of readLines(path.join(VENDOR, "UPSTREAM"))) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (inFiles) {
      const m = /^([0-9a-f]{64})\s+(\d+)\s+(\S.*)$/.exec(line);
      if (!m) throw new Error("malformed UPSTREAM file line: " + line);
      files.push({ sha: m[1], bytes: Number(m[2]), path: m[3] });
      continue;
    }
    const m = /^([a-z-]+):\s*(.*)$/.exec(line);
    if (!m) throw new Error("malformed UPSTREAM header line: " + line);
    if (m[1] === "files") inFiles = true;
    else meta[m[1]] = m[2];
  }
  if (!/^[0-9a-f]{40}$/.test(meta.commit || "")) throw new Error("UPSTREAM commit is not a full 40-hex SHA");
  if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(meta.repo || "")) throw new Error("UPSTREAM repo is not a GitHub https URL");
  if (!files.length) throw new Error("UPSTREAM lists no files");
  return { meta, files };
}

function walk(dir, rel = []) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const relPath = [...rel, entry.name];
    if (entry.isDirectory()) out.push(...walk(path.join(dir, entry.name), relPath));
    else out.push(relPath.join("/"));
  }
  return out;
}

function offline() {
  const { meta, files } = readUpstream();
  const failures = [];
  const listed = new Set(files.map((f) => f.path));
  if (listed.size !== files.length) failures.push("UPSTREAM lists a path twice");
  if (!listed.has("LICENSE")) failures.push("UPSTREAM does not list LICENSE");
  const present = walk(VENDOR).filter((p) => p !== "UPSTREAM");
  for (const p of present) if (!listed.has(p)) failures.push("extra file not in UPSTREAM: tools/unlazy/" + p);
  for (const f of files) {
    const abs = path.join(VENDOR, ...f.path.split("/"));
    let buf;
    try { buf = readFileSync(abs); } catch { failures.push("missing: tools/unlazy/" + f.path); continue; }
    if (buf.length !== f.bytes) failures.push(f.path + ": " + buf.length + " bytes, UPSTREAM says " + f.bytes + " (line endings converted?)");
    if (sha256(buf) !== f.sha) failures.push(f.path + ": SHA-256 differs from UPSTREAM");
  }
  console.log("checked " + files.length + " vendored files against tools/unlazy/UPSTREAM");
  finish(failures, "VENDOR MATCHES UPSTREAM " + meta.commit);
}

function network() {
  const { meta, files } = readUpstream();
  const failures = [];
  const temp = mkdtempSync(path.join(os.tmpdir(), "sktr-wp003-upstream-"));
  try {
    git(["init", "-q"], { cwd: temp });
    let fetched = false;
    let lastError = "";
    for (let attempt = 1; attempt <= 4 && !fetched; attempt++) {
      const r = spawnSync("git", ["fetch", "-q", "--depth", "1", meta.repo, meta.commit], { cwd: temp, encoding: "utf8", windowsHide: true });
      if (r.status === 0) fetched = true;
      else {
        lastError = String(r.stderr || (r.error && r.error.message) || "").trim();
        if (attempt < 4) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000 * 2 ** (attempt - 1));
      }
    }
    if (!fetched) throw new Error("git fetch of " + meta.repo + " " + meta.commit + " failed: " + lastError);
    const commit = git(["rev-parse", "FETCH_HEAD^{commit}"], { cwd: temp }).trim();
    if (commit !== meta.commit) failures.push("fetched commit " + commit + " is not " + meta.commit);
    for (const f of files) {
      const r = spawnSync("git", ["cat-file", "blob", meta.commit + ":" + f.path], { cwd: temp, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
      if (r.status !== 0) { failures.push("not in upstream at the pinned commit: " + f.path); continue; }
      if (r.stdout.length !== f.bytes) failures.push(f.path + ": upstream has " + r.stdout.length + " bytes, UPSTREAM says " + f.bytes);
      if (sha256(r.stdout) !== f.sha) failures.push(f.path + ": upstream SHA-256 differs from UPSTREAM");
      if (f.path === "LICENSE" && !/^MIT License/.test(r.stdout.toString("utf8"))) failures.push("upstream LICENSE is not MIT");
    }
    const tree = git(["ls-tree", "-r", "--name-only", meta.commit], { cwd: temp }).split("\n").filter(Boolean);
    console.log("upstream tree at " + meta.commit.slice(0, 8) + " has " + tree.length + " files; " + files.length + " are vendored");
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  finish(failures, "UPSTREAM MATCHES " + meta.commit);
}

run(() => {
  const mode = process.argv.slice(2);
  if (mode.length !== 1 || !["--offline", "--network"].includes(mode[0])) throw new Error("usage: check-unlazy-vendor.mjs --offline | --network");
  if (mode[0] === "--offline") offline();
  else network();
});
