#!/usr/bin/env node
// leaf-wp-200.1 G4: docs/parts/WP-200/toolchain.md states the tool, its version (as the built binary prints it), the
// source repo and pinned commit, the upstream repo, the license (MIT, as the fetched LICENSE says), the patch file with
// its SHA-256 (measured from the committed file and equal to the pin), the patch size (files, lines added and removed,
// measured from the patch), and the vanilla mirror with its pinned commit. Prints TOOLCHAIN DOC OK.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, TOOL_DIR, PINS, CAPRICA_BIN, CAPRICA_SRC, sha256File, finish } from "../../papyrus-check/lib.mjs";

const doc = readFileSync(path.join(REPO_ROOT, "docs", "parts", "WP-200", "toolchain.md"), "utf8");
const fails = [];
const need = (s, what) => { if (!doc.includes(s)) fails.push(`toolchain.md lacks ${what}: ${s}`); };
if (!existsSync(CAPRICA_BIN)) fails.push("no built binary (run node tools/papyrus-check/setup.mjs)");
else {
  const v = (spawnSync(CAPRICA_BIN, ["--help"], { encoding: "utf8" }).stdout || "").split("\n")[0].trim();
  if (v !== PINS.caprica.versionLine) fails.push(`binary prints '${v}', pin '${PINS.caprica.versionLine}'`);
  need("`" + v + "`", "the version line");
}
const lic = path.join(CAPRICA_SRC, "LICENSE");
if (existsSync(lic) && /^The MIT License \(MIT\)/.test(readFileSync(lic, "utf8").trim())) need("MIT", "the license");
else fails.push("cannot read an MIT LICENSE in the cache");
need(PINS.caprica.repo, "the source repo");
need("`" + PINS.caprica.commit + "`", "the pinned commit");
need(PINS.caprica.upstream, "the upstream repo");
need("`" + PINS.caprica.upstreamMasterCommit + "`", "the upstream master commit");
const patch = path.join(TOOL_DIR, ...PINS.patch.file.split("/"));
const sha = sha256File(patch);
if (sha !== PINS.patch.sha256) fails.push(`patch SHA-256 ${sha} != pin`);
need("tools/papyrus-check/" + PINS.patch.file, "the patch path");
need("`" + sha + "`", "the patch SHA-256");
const lines = readFileSync(patch, "utf8").split("\n");
const files = lines.filter((l) => l.startsWith("diff --git ")).length;
const added = lines.filter((l) => l.startsWith("+") && !l.startsWith("+++ ")).length;
const removed = lines.filter((l) => l.startsWith("-") && !l.startsWith("--- ")).length;
need(`${files} files of the compiler, ${added} lines added and ${removed} removed`, "the measured patch size");
need(PINS.vanilla.repo, "the vanilla mirror");
need("`" + PINS.vanilla.commit + "`", "the vanilla commit");
finish(fails, `TOOLCHAIN DOC OK files=${files} added=${added} removed=${removed}`);
