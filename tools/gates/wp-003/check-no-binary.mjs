#!/usr/bin/env node
// leaf-wp-003.1:G11 and G12 (D220). No binary is tracked in git and no Git LFS filter is set.
//
//   node tools/gates/wp-003/check-no-binary.mjs
//       scans the repo; prints NO TRACKED BINARY only if every assertion passes.
//   node tools/gates/wp-003/check-no-binary.mjs --control
//       positive control: builds a throwaway git repo in the OS temp folder with this repo's
//       .gitignore and .gitattributes, writes a tiny fake .esm (a few made-up bytes, not a plugin),
//       checks that a plain `git add` is refused by .gitignore, force-adds it (as a careless commit
//       would) together with a renamed copy and a plain text file, runs the SAME scan, and prints
//       CONTROL FLAGGED only if both fake binaries are flagged and the text file is not.
//
// A tracked file is flagged when:
//   B1 its extension is one of .esm .esp .esl .ba2 .nif .mesh .dds .wem .ffxanim .mkv .png
//      (the D220 list, plus the .esp/.esl plugin forms) or .pex .lip .wav .mp4 .jpg .zip .7z;
//   B2 its first bytes are a known binary signature (TES4 plugin header, BTDX archive, DDS, PNG,
//      RIFF audio, Matroska, ZIP, 7z), whatever its name;
//   B3 it holds a NUL byte in its first 8000 bytes (git's own binary test) and is not UTF-16 text
//      with a byte-order mark.
// LFS: no tracked file, and none of the binary types above, may resolve to filter=lfs through
// `git check-attr`, and no .lfsconfig may be tracked.
import { readFileSync, writeFileSync, mkdtempSync, rmSync, openSync, readSync, closeSync, copyFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, git, trackedFiles, finish, run } from "./lib.mjs";

const D220_EXTENSIONS = [".esm", ".ba2", ".nif", ".mesh", ".dds", ".wem", ".ffxanim", ".mkv", ".png"];
const EXTRA_EXTENSIONS = [".esp", ".esl", ".pex", ".lip", ".wav", ".mp4", ".jpg", ".zip", ".7z"];
const BINARY_EXTENSIONS = new Set([...D220_EXTENSIONS, ...EXTRA_EXTENSIONS]);
const SIGNATURES = [
  ["TES4 plugin header", Buffer.from("TES4", "latin1")],
  ["BA2 archive", Buffer.from("BTDX", "latin1")],
  ["DDS texture", Buffer.from("DDS ", "latin1")],
  ["PNG image", Buffer.from([0x89, 0x50, 0x4e, 0x47])],
  ["RIFF audio (wav/wem)", Buffer.from("RIFF", "latin1")],
  ["Matroska video", Buffer.from([0x1a, 0x45, 0xdf, 0xa3])],
  ["ZIP archive", Buffer.from([0x50, 0x4b, 0x03, 0x04])],
  ["7z archive", Buffer.from([0x37, 0x7a, 0xbc, 0xaf])],
];

function head(file, size = 8000) {
  const fd = openSync(file, "r");
  try {
    const buf = Buffer.alloc(size);
    const n = readSync(fd, buf, 0, size, 0);
    return buf.subarray(0, n);
  } finally {
    closeSync(fd);
  }
}

function scan(cwd) {
  const flagged = [];
  const files = trackedFiles(cwd);
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) flagged.push(file + ": B1 binary extension " + ext);
    const bytes = head(path.join(cwd, ...file.split("/")));
    for (const [name, sig] of SIGNATURES) {
      if (bytes.length >= sig.length && bytes.subarray(0, sig.length).equals(sig)) flagged.push(file + ": B2 " + name + " signature");
    }
    const utf16 = bytes.length >= 2 && ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff));
    if (!utf16 && bytes.includes(0)) flagged.push(file + ": B3 NUL byte (binary content)");
  }

  // LFS: ask git which filter each tracked file and each binary type resolves to.
  const probes = [...files, ...[...BINARY_EXTENSIONS].map((e) => "probe/SkipTracer" + e)];
  const out = git(["check-attr", "-z", "--stdin", "filter"], { cwd, input: probes.join("\0") + "\0" });
  const fields = out.split("\0");
  for (let i = 0; i + 2 < fields.length; i += 3) {
    if (fields[i + 2] === "lfs") flagged.push(fields[i] + ": resolves to filter=lfs (no Git LFS, D220)");
  }
  for (const file of files) if (path.basename(file) === ".lfsconfig") flagged.push(file + ": .lfsconfig is tracked");
  return { flagged, count: files.length };
}

function control() {
  const temp = mkdtempSync(path.join(os.tmpdir(), "sktr-wp003-binary-"));
  try {
    const failures = [];
    git(["init", "-q"], { cwd: temp });
    copyFileSync(path.join(REPO_ROOT, ".gitignore"), path.join(temp, ".gitignore"));
    copyFileSync(path.join(REPO_ROOT, ".gitattributes"), path.join(temp, ".gitattributes"));
    // 32 made-up bytes: a TES4 tag, zeros and a label. Not a real plugin.
    const fake = Buffer.concat([Buffer.from("TES4", "latin1"), Buffer.alloc(8), Buffer.from("FAKE WP-003 CONTROL ", "latin1")]);
    writeFileSync(path.join(temp, "SkTr_Control.esm"), fake);
    writeFileSync(path.join(temp, "renamed-plugin.dat"), fake);
    writeFileSync(path.join(temp, "notes.md"), "plain text, must not be flagged\n");

    const plain = spawnSync("git", ["add", "SkTr_Control.esm"], { cwd: temp, encoding: "utf8", windowsHide: true });
    if (plain.status === 0) failures.push(".gitignore did not refuse a plain git add of SkTr_Control.esm");
    else console.log(".gitignore refused a plain git add of SkTr_Control.esm");
    git(["add", "-f", "SkTr_Control.esm", "renamed-plugin.dat", "notes.md", ".gitignore", ".gitattributes"], { cwd: temp });

    const { flagged } = scan(temp);
    for (const line of flagged) console.log("flagged " + line);
    const has = (prefix) => flagged.some((line) => line.startsWith(prefix + ":"));
    if (!flagged.some((l) => l.startsWith("SkTr_Control.esm: B1"))) failures.push("fake .esm not flagged by extension");
    if (!flagged.some((l) => l.startsWith("SkTr_Control.esm: B2"))) failures.push("fake .esm not flagged by signature");
    if (!has("renamed-plugin.dat")) failures.push("renamed fake plugin not flagged");
    if (has("notes.md") || has(".gitignore") || has(".gitattributes")) failures.push("false positive on a text file");
    finish(failures, "CONTROL FLAGGED");
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

run(() => {
  const argv = process.argv.slice(2);
  if (argv.length > 1 || (argv.length === 1 && argv[0] !== "--control")) throw new Error("usage: check-no-binary.mjs [--control]");
  if (argv[0] === "--control") return control();
  const gitattributes = readFileSync(path.join(REPO_ROOT, ".gitattributes"), "utf8");
  const failures = [];
  if (/filter\s*=\s*lfs/i.test(gitattributes.split(/\r?\n/).filter((l) => !l.trim().startsWith("#")).join("\n"))) {
    failures.push(".gitattributes sets filter=lfs");
  }
  const { flagged, count } = scan(REPO_ROOT);
  console.log("scanned " + count + " tracked files");
  finish([...failures, ...flagged], "NO TRACKED BINARY");
});
