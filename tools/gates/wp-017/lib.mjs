// WP-017 gate helpers (leaf-wp-017.1 cloud, leaf-wp-017.2 bor). Node 16+, no dependencies, Windows and Linux.
// Re-exports the shared helpers of WP-005/WP-044 so every WP-017 checker reads files, runs Python and reports the
// same way (FAIL lines on stderr, one token line on stdout, exit 1 on any finding).
import path from "node:path";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { py, node, tmpDir, rmTree, REPO_ROOT, fromRoot, readText, properties, papyrusLines, blocks } from "../wp-005/lib.mjs";
import { opt, has, finish } from "../wp-044/lib.mjs";

export { py, node, tmpDir, rmTree, REPO_ROOT, fromRoot, readText, properties, papyrusLines, blocks, opt, has, finish };

export const WP = "tests/gates/WP-017";
export const PROTO_A = { config: "tests/gates/WP-017/bor/proto/records.config.json", specs: "tests/gates/WP-017/bor/proto/records",
  lock: "tests/gates/WP-017/bor/proto/formids.lock.json", plan: "tests/gates/WP-017/fixtures/proto-plan.json",
  plugin: "SkTr_Proto_WP017.esm", prefix: "SkTr_Proto017_" };
export const PROTO_B = { config: "tests/gates/WP-017/bor/protob/records.config.json", specs: "tests/gates/WP-017/bor/protob/records",
  lock: "tests/gates/WP-017/bor/protob/formids.lock.json", plan: "tests/gates/WP-017/fixtures/protob-plan.json",
  plugin: "SkTr_Proto_WP017b.esm", prefix: "SkTr_Proto017b_" };
export const HARNESS_PSC = "tests/gates/WP-017/bor/proto/SkTr_Proto017.psc";
export const G35_DOC = "docs/parts/WP-017/g35-poster-scripts.md";
export const CHILDREN = "tests/gates/WP-017/fixtures/missionbranch-children.json";
export const BLOCK = [0x001300, 0x0013ff];

export const rp = (rel) => path.resolve(REPO_ROOT, ...rel.split("/"));
export const loadJson = (rel) => JSON.parse(readText(path.isAbsolute(rel) ? rel : rp(rel)));
export const exists = (rel) => existsSync(path.isAbsolute(rel) ? rel : rp(rel));
export const lf = (t) => t.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
export const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
// SHA-256 of a text file with LF line ends (so a CRLF copy on Windows hashes like the LF mirror).
export const sha256Lf = (file) => sha256(Buffer.from(lf(readFileSync(file, "utf8")), "utf8"));

export function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) walkFiles(p, out); else out.push(p);
  }
  return out;
}

// Plan a spec folder with the generator's own planner: lock given = --frozen --no-lock-write (no FormID may change).
export function makePlan({ specs, lock, config }) {
  const d = tmpDir("sktr-wp017-plan-");
  try {
    const out = path.join(d, "plan.json");
    const args = [fromRoot("tools", "records", "sktr_records.py")];
    if (config) args.push("--config", path.resolve(REPO_ROOT, config));
    args.push("plan", "--specs", path.resolve(REPO_ROOT, specs), "--lock", path.resolve(REPO_ROOT, lock), "--out", out, "--frozen", "--no-lock-write");
    const r = py(args);
    if (r.code !== 0) return { error: "planner failed: " + r.all.trim().split(/\r?\n/).slice(-6).join(" | ") };
    return { plan: JSON.parse(readFileSync(out, "utf8")), out: r.out.trim() };
  } finally {
    rmTree(d);
  }
}
