// leaf-wp-002.1 (cloud): proves the live options the PC ledger uses on bor, which the static fixtures cannot reach:
//   check-node --live              the running Node must be the recorded one
//   check-tool-versions --live     a recorded sha256 is re-hashed from the file
//   check-owned-snapshot --live    every snapshot file is re-hashed from the mod folder (--live-root here)
//   check-toolchain-part --current-path   the PATH digest must be this process's PATH
// Each is run once on a temp copy of fixtures/good made to match this machine (must pass) and once with one thing
// changed (must fail with the expected code). It also runs the collectors list-tree.mjs and record-freespace.mjs on a
// temp tree and reads their output back with the gate library (format round trip, output file left out of its own
// listing, --max-depth and --full honoured, a changed file seen). Temp files are removed. Prints LIVE MODES AND COLLECTORS OK.
//   node tools/gates/wp-002/selftest-live.mjs
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { FIXTURE_DIR, REPO_ROOT, parseCsv, parseListing, readTextFile } from "./lib.mjs";
import { ownedFiles } from "./make-fixtures.mjs";

const sha = (b) => createHash("sha256").update(b).digest("hex");
const tmp = mkdtempSync(path.join(os.tmpdir(), "wp002-live-"));
const problems = [];
const run = (script, ev, extra, wantCode) => {
  const r = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "gates", "wp-002", script), "--evidence", ev, ...extra], { encoding: "utf8", cwd: REPO_ROOT });
  const out = r.stdout + r.stderr;
  if (wantCode === null) { if (r.status !== 0) problems.push(`${script} ${extra.join(" ")} should pass:\n${out}`); }
  else if (r.status === 0 || !out.includes(`[${wantCode}]`)) problems.push(`${script} ${extra.join(" ")} should fail with ${wantCode}:\n${out}`);
};
try {
  const ev = path.join(tmp, "ev");
  cpSync(path.join(FIXTURE_DIR, "good"), ev, { recursive: true });
  // Node: record this machine's Node.
  const nv = path.join(ev, "node-version.txt");
  const nvText = readFileSync(nv, "utf8");
  const setNode = (ver) => writeFileSync(nv, nvText.replace(/^node_version: .*$/m, `node_version: ${ver}`).replace(/^(node_path|where_node): .*$/gm, (m, k) => `${k}: ${process.platform === "win32" ? process.execPath : "C:\\fixture\\node.exe"}`));
  setNode(process.version);
  run("check-node.mjs", ev, ["--live"], null);
  setNode(process.version === "v22.0.0" ? "v22.0.1" : "v22.0.0");
  run("check-node.mjs", ev, ["--live"], "E_LIVE");
  // Tool versions: point SF1Edit at a temp file with that file's hash.
  const exe = path.join(tmp, "SF1Edit64.exe");
  writeFileSync(exe, "fixture exe bytes");
  const tvPath = path.join(ev, "tool-versions.json");
  const tv = JSON.parse(readFileSync(tvPath, "utf8").replace(/^\uFEFF/, ""));
  const sf = tv.tools.find((t) => t.name === "SF1Edit");
  sf.path = exe; sf.sha256 = sha(readFileSync(exe));
  writeFileSync(tvPath, JSON.stringify(tv, null, 2));
  // the path is outside the dev root, so the listing check skips it; SF1Edit's own rule wants Tools\SF1Edit, so only
  // E_LIVE is asserted on the failing run and the passing run is judged on E_LIVE alone.
  const r1 = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools/gates/wp-002/check-tool-versions.mjs"), "--evidence", ev, "--live"], { encoding: "utf8" });
  if (r1.stdout.includes("[E_LIVE]")) problems.push(`check-tool-versions --live flagged a matching file:\n${r1.stdout}`);
  writeFileSync(exe, "changed bytes");
  run("check-tool-versions.mjs", ev, ["--live"], "E_LIVE");
  // Owned snapshot: rebuild the mod folder's files.
  const live = path.join(tmp, "owned");
  mkdirSync(live);
  for (const [n, c] of Object.entries(ownedFiles())) writeFileSync(path.join(live, n), c);
  run("check-owned-snapshot.mjs", ev, ["--live", "--live-root", live], null);
  writeFileSync(path.join(live, "sfta02.esm"), "tampered\n");
  run("check-owned-snapshot.mjs", ev, ["--live", "--live-root", live], "E_LIVE");
  // Toolchain part: PATH digest of this process (tool-versions.json restored first, the part shows its hashes).
  cpSync(path.join(FIXTURE_DIR, "good", "tool-versions.json"), tvPath);
  const tcPath = path.join(ev, "toolchain.md");
  const tc = readFileSync(tcPath, "utf8");
  run("check-toolchain-part.mjs", ev, ["--current-path"], "E_PATH");
  const digest = sha(Buffer.from(process.env.PATH ?? "", "utf8"));
  writeFileSync(tcPath, tc.replace(/(\| PATH digest[^|]*\| )[0-9a-f]{64}/, `$1${digest}`));
  run("check-toolchain-part.mjs", ev, ["--current-path"], null);
  // Collectors.
  const tree = path.join(tmp, "tree");
  for (const [rel, c] of [["profiles/P1/modlist.txt", "+a\r\n"], ["deep/a/b.txt", "b"], ["ModOrganizer.ini", "[General]\r\n"]]) {
    mkdirSync(path.dirname(path.join(tree, ...rel.split("/"))), { recursive: true });
    writeFileSync(path.join(tree, ...rel.split("/")), c);
  }
  mkdirSync(path.join(tree, "ev"));
  const lt = (out, extra) => spawnSync(process.execPath, [path.join(REPO_ROOT, "tools/gates/wp-002/list-tree.mjs"), "--root", tree, "--out", out, ...extra], { encoding: "utf8" });
  const o1 = path.join(tree, "ev", "l1.txt");
  if (lt(o1, ["--hash", "--max-depth", "1", "--full", "profiles"]).status !== 0) problems.push("list-tree failed");
  const l1 = parseListing(readTextFile(o1));
  const keys = [...l1.entries.keys()].sort().join(",");
  if (l1.problems.length || keys !== "deep,ev,modorganizer.ini,profiles,profiles\\p1,profiles\\p1\\modlist.txt") problems.push(`list-tree listing wrong: ${l1.problems.join(";")} keys=${keys}`);
  if (!l1.entries.get("profiles\\p1\\modlist.txt")?.sha) problems.push("list-tree --hash wrote no hash");
  writeFileSync(path.join(tree, "profiles", "P1", "modlist.txt"), "+b\r\n");
  const o2 = path.join(tmp, "l2.txt");
  lt(o2, ["--hash", "--max-depth", "1", "--full", "profiles"]);
  const l2 = parseListing(readTextFile(o2));
  if (l2.entries.get("profiles\\p1\\modlist.txt")?.sha === l1.entries.get("profiles\\p1\\modlist.txt")?.sha) problems.push("list-tree did not see a changed file");
  const o3 = path.join(tmp, "o.csv");
  lt(o3, ["--csv"]);
  const csv = parseCsv(readTextFile(o3));
  if (csv[0].join(",") !== "path,size,sha256" || csv.length !== 5) problems.push(`list-tree --csv wrong: ${JSON.stringify(csv)}`);
  const fsOut = path.join(tmp, "free.txt");
  const rf = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools/gates/wp-002/record-freespace.mjs"), "--drive", process.platform === "win32" ? "C:" : "/", "--out", fsOut], { encoding: "utf8" });
  if (rf.status !== 0 || !/^free_bytes: \d+$/m.test(readTextFile(fsOut))) problems.push(`record-freespace failed: ${rf.stdout}${rf.stderr}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
if (problems.length) {
  for (const p of problems) console.log("[E_SELFTEST] " + p);
  console.log(`FAILED: ${problems.length}`);
  process.exit(1);
}
console.log("LIVE MODES AND COLLECTORS OK");
