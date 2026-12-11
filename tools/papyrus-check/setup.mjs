#!/usr/bin/env node
// Sets up the cloud Papyrus checker (WP-200) in the Linux cloud container, into the ignored cache tools/papyrus-check/.cache/:
//   1. build dependencies: clang++, cmake, git and the Boost/fmt/pugixml headers (apt-get install when missing and
//      running as root, unless --no-install);
//   2. Caprica at the pinned commit (pins.json), shallow fetch by SHA, plus the committed patch (Linux port and the
//      final Starfield syntax), whose SHA-256 must equal the pin;
//   3. a Release build with clang++ (the patch's -msse4.2 CRC32 hashing), binary copied to .cache/bin/Caprica, stamp written;
//   4. the vanilla Starfield script sources from the public mirror at the pinned commit (read at check time only,
//      never committed: D220);
//   5. a smoke run: the binary prints the pinned version line and lists starfield as its default game.
// Re-running is cheap: a stamp that matches the pins skips the build. --rebuild forces it.
// Prints SETUP OK caprica=<sha12> patch=<sha12> vanilla=<sha12> version=<v> on success.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
import path from "node:path";
import {
  TOOL_DIR, CACHE_DIR, PINS, CAPRICA_SRC, CAPRICA_BUILD, CAPRICA_BIN, BUILD_STAMP, VANILLA_DIR, VANILLA_SOURCE,
  VANILLA_FLAGS, sha256File, walk, isPsc,
} from "./lib.mjs";

const argv = process.argv.slice(2);
const REBUILD = argv.includes("--rebuild");
const NO_INSTALL = argv.includes("--no-install");
const QUIET = argv.includes("--quiet");

function log(s) { if (!QUIET) console.error("[setup] " + s); }
function die(msg) { console.error("FAIL: " + msg); process.exit(1); }
function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...opts });
  if (r.error) return { status: -1, out: String(r.error.message) };
  return { status: r.status, out: (r.stdout || "") + (r.stderr || "") };
}
function must(cmd, args, opts = {}, what = cmd + " " + args.join(" ")) {
  const r = run(cmd, args, opts);
  if (r.status !== 0) die(`${what} exited ${r.status}:\n${r.out.split("\n").slice(-25).join("\n")}`);
  return r.out;
}
function have(cmd) { return run(cmd, ["--version"]).status === 0; }

if (process.platform !== "linux") die("the cloud checker is built and run in the Linux cloud container only (bor uses the CK compiler, docs/parts/WP-200/bor-run.md)");

// ---------------------------------------------------------------- 1. dependencies
const HEADERS = ["/usr/include/boost/program_options.hpp", "/usr/include/boost/filesystem.hpp", "/usr/include/boost/container/vector.hpp", "/usr/include/fmt/format.h", "/usr/include/pugixml.hpp"];
const missingHeaders = () => HEADERS.filter((h) => !existsSync(h));
const missingTools = () => ["git", "cmake", PINS.build.compiler].filter((t) => !have(t));
if (missingHeaders().length || missingTools().length) {
  const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
  if (NO_INSTALL || !isRoot || !have("apt-get")) {
    die(`missing build dependencies: ${[...missingTools(), ...missingHeaders()].join(", ")}; install: apt-get install -y clang cmake ninja-build git ${PINS.build.aptPackages.join(" ")}`);
  }
  log("installing build dependencies with apt-get");
  const pkgs = ["clang", "cmake", "ninja-build", "git", ...PINS.build.aptPackages];
  let r = run("apt-get", ["install", "-y", "-q", ...pkgs], { env: { ...process.env, DEBIAN_FRONTEND: "noninteractive" } });
  if (r.status !== 0) {
    must("apt-get", ["update", "-q"], { env: { ...process.env, DEBIAN_FRONTEND: "noninteractive" } });
    must("apt-get", ["install", "-y", "-q", ...pkgs], { env: { ...process.env, DEBIAN_FRONTEND: "noninteractive" } });
  }
  if (missingHeaders().length || missingTools().length) die(`still missing after apt-get: ${[...missingTools(), ...missingHeaders()].join(", ")}`);
}

// ---------------------------------------------------------------- shallow fetch of one pinned commit
function fetchPinned(dir, repo, commit) {
  mkdirSync(dir, { recursive: true });
  if (!existsSync(path.join(dir, ".git"))) {
    must("git", ["init", "-q"], { cwd: dir });
    must("git", ["remote", "add", "origin", repo], { cwd: dir });
  }
  const head = run("git", ["rev-parse", "HEAD"], { cwd: dir });
  if (head.status === 0 && head.out.trim() === commit) {
    must("git", ["reset", "-q", "--hard", commit], { cwd: dir });
    must("git", ["clean", "-qfdx"], { cwd: dir });
    return;
  }
  let lastErr = "";
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = run("git", ["fetch", "-q", "--depth", "1", "origin", commit], { cwd: dir });
    if (r.status === 0) { lastErr = ""; break; }
    lastErr = r.out;
    log(`fetch of ${repo} failed (attempt ${attempt}), retrying`);
    spawnSync("sleep", [String(2 ** attempt)]);
  }
  if (lastErr) die(`git fetch ${repo} ${commit}: ${lastErr}`);
  must("git", ["checkout", "-q", "--force", "FETCH_HEAD"], { cwd: dir });
  must("git", ["clean", "-qfdx"], { cwd: dir });
  const now = must("git", ["rev-parse", "HEAD"], { cwd: dir }).trim();
  if (now !== commit) die(`${repo}: HEAD is ${now}, pin is ${commit}`);
}

// ---------------------------------------------------------------- 2. + 3. Caprica
const patchFile = path.join(TOOL_DIR, ...PINS.patch.file.split("/"));
if (!existsSync(patchFile)) die(`patch file missing: ${PINS.patch.file}`);
const patchSha = sha256File(patchFile);
if (patchSha !== PINS.patch.sha256) die(`patch SHA-256 ${patchSha} does not equal the pin ${PINS.patch.sha256}`);

let stamp = null;
try { stamp = JSON.parse(readFileSync(BUILD_STAMP, "utf8")); } catch { stamp = null; }
const stampOk = stamp && stamp.capricaCommit === PINS.caprica.commit && stamp.patchSha256 === patchSha &&
  existsSync(CAPRICA_BIN) && sha256File(CAPRICA_BIN) === stamp.binarySha256;
if (REBUILD || !stampOk) {
  log(`fetching Caprica ${PINS.caprica.commit}`);
  fetchPinned(CAPRICA_SRC, PINS.caprica.repo, PINS.caprica.commit);
  log("applying the patch");
  must("git", ["apply", "--whitespace=nowarn", patchFile], { cwd: CAPRICA_SRC }, "git apply " + PINS.patch.file);
  const gen = have("ninja") ? ["-G", "Ninja"] : [];
  log("configuring");
  must("cmake", ["-S", CAPRICA_SRC, "-B", CAPRICA_BUILD, ...gen, `-DCMAKE_BUILD_TYPE=${PINS.build.buildType}`,
    `-DCMAKE_CXX_COMPILER=${PINS.build.compiler}`, `-DCMAKE_CXX_FLAGS=${PINS.build.cxxFlags}`]);
  log("building (a few minutes on a fresh cache)");
  must("cmake", ["--build", CAPRICA_BUILD, "--parallel"]);
  const built = path.join(CAPRICA_BUILD, "Caprica", "Caprica");
  if (!existsSync(built)) die(`build produced no binary at ${built}`);
  mkdirSync(path.dirname(CAPRICA_BIN), { recursive: true });
  copyFileSync(built, CAPRICA_BIN);
  chmodSync(CAPRICA_BIN, 0o755);
  stamp = {
    capricaRepo: PINS.caprica.repo,
    capricaCommit: PINS.caprica.commit,
    patchFile: PINS.patch.file,
    patchSha256: patchSha,
    compiler: must(PINS.build.compiler, ["--version"]).split("\n")[0].trim(),
    cxxFlags: PINS.build.cxxFlags,
    binarySha256: sha256File(CAPRICA_BIN),
    builtUtc: new Date().toISOString(),
  };
  writeFileSync(BUILD_STAMP, JSON.stringify(stamp, null, 2) + "\n");
} else {
  log("Caprica build is current (stamp matches the pins)");
}

// ---------------------------------------------------------------- 4. vanilla sources (ignored cache, D220)
log(`fetching the vanilla script mirror ${PINS.vanilla.commit}`);
fetchPinned(VANILLA_DIR, PINS.vanilla.repo, PINS.vanilla.commit);
if (!existsSync(VANILLA_FLAGS)) die(`vanilla flags file missing: ${PINS.vanilla.flagsFile}`);
const vanillaCount = walk(VANILLA_SOURCE, isPsc).length;
if (vanillaCount < 1000) die(`only ${vanillaCount} vanilla .psc files under ${PINS.vanilla.sourceDir}`);

// ---------------------------------------------------------------- 5. smoke run
const help = run(CAPRICA_BIN, ["--help"]);
const first = help.out.split("\n")[0].trim();
if (first !== PINS.caprica.versionLine) die(`binary prints '${first}', pin is '${PINS.caprica.versionLine}'`);
if (!/Valid values are: starfield[\s\S]*?\(default:\s*starfield\)/.test(help.out.replace(/\s+/g, " "))) die("binary does not list starfield as its default game");

console.log(`SETUP OK caprica=${PINS.caprica.commit.slice(0, 12)} patch=${patchSha.slice(0, 12)} vanilla=${PINS.vanilla.commit.slice(0, 12)} version=${first.replace(/^.* v/, "v")} vanilla_psc=${vanillaCount} cache=${path.relative(process.cwd(), CACHE_DIR) || "."}`);
