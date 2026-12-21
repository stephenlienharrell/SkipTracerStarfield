// Keeps committed ledgers out of gate-check's reach (WP-006 b21 fix 3).
//
// gate-check.mjs writes every ledger it runs: it ticks or un-ticks each gate and rewrites its EVIDENCE line (with the
// machine's cwd, e.g. E:\SkipTracerDev\repo). On bor (2026-12-20) "gate-check --reverify --approve
// tests\gates\WP-0NN\leaf-*.md" through a redacting wrapper therefore rewrote the committed cloud ledgers: gates met in
// the cloud but not runnable on bor were un-ticked and E:\ paths were written in. The bor wrappers
// (tools/gates/wp-006/gate-check-redacted.mjs, tools/gates/wp-200/redact-gate-check.mjs,
// tools/gates/wp-021/gate-check-redacted.mjs) now hand gate-check a copy of every ledger argument instead:
//   - each positional gate-check argument that names an existing .md file (relative to --root, as gate-check reads it)
//     is copied to
//     <os temp>/sktr-gate-check-ledgers/<12 hex of its absolute path>/<same file name> (a fixed place per ledger, so
//     approvals, which gate-check keys to the ledger path, carry over between runs) and the argument is replaced;
//   - gate-check anchors CHECK commands beside an explicitly named ledger unless --cwd is given, so without --cwd the
//     wrapper adds "--cwd <folder of the original ledger>" (two ledgers in different folders and no --cwd: E_CWD);
//   - after the run, every original is compared byte for byte with what it held before (sha256); a changed one is put
//     back and reported as E_LEDGER_CHANGED (the wrapper then exits 2).
// The committed ledger is never modified by a wrapper run; the ticked copy stays in the temp folder for reference.
// One kind of ledger is written back: a bor ledger (file name leaf-*.2.md, the PC half of a work package, whose ticks
// and EVIDENCE lines recorded on bor are the point of the run and are committed by the bor run sheets) is replaced by
// the run's copy after gate-check, its text redacted by the wrapper's own redact function (LEDGER UPDATED). Every other
// ledger (the cloud ledgers leaf-*.1.md, the fix ledgers) is never modified.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const FLAG_OPTIONS = new Set(["--status", "--reverify", "--approve", "--claim", "--release", "--list-scopes", "--help", "-h"]);
const VALUE_OPTIONS = new Set(["--scope", "--leaf", "--timeout", "--jobs", "--cwd", "--root", "--log", "--bind", "--shell"]);
const sha = (b) => createHash("sha256").update(b).digest("hex");

export function shieldDir() {
  return path.join(os.tmpdir(), "sktr-gate-check-ledgers");
}

// args: gate-check arguments. Returns { args, copies: [{ original, copy, sha256, bytes }], error }.
export function shieldLedgers(args, { cwd = process.cwd(), dir = shieldDir() } = {}) {
  const out = [], copies = [];
  let positional = false, hasCwd = false, root = cwd;
  for (let i = 0; i < args.length && args[i] !== "--"; i++) {  // gate-check resolves ledger paths against --root
    if (args[i] === "--root" && i + 1 < args.length) root = path.resolve(cwd, args[i + 1]);
    else if (args[i].startsWith("--root=")) root = path.resolve(cwd, args[i].slice(7));
  }
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!positional && a === "--") { positional = true; out.push(a); continue; }
    if (!positional && FLAG_OPTIONS.has(a)) { out.push(a); continue; }
    if (!positional && a.startsWith("--")) {
      const name = a.includes("=") ? a.slice(0, a.indexOf("=")) : a;
      if (name === "--cwd") hasCwd = true;
      out.push(a);
      if (!a.includes("=") && VALUE_OPTIONS.has(name) && i + 1 < args.length) out.push(args[++i]);
      continue;
    }
    const abs = path.resolve(root, a);
    if (/\.md$/i.test(a) && existsSync(abs) && statSync(abs).isFile()) {
      const bytes = readFileSync(abs);
      const copyDir = path.join(dir, sha(abs).slice(0, 12));
      mkdirSync(copyDir, { recursive: true });
      const copy = path.join(copyDir, path.basename(abs));
      copyFileSync(abs, copy);
      copies.push({ original: abs, copy, sha256: sha(bytes), bytes });
      out.push(copy);
    } else out.push(a);
  }
  if (copies.length && !hasCwd) {
    const dirs = [...new Set(copies.map((c) => path.dirname(c.original)))];
    if (dirs.length > 1) return { args: out, copies, error: "E_CWD: ledgers in different folders and no --cwd; pass --cwd" };
    out.unshift("--cwd", dirs[0]);
  }
  return { args: out, copies, error: "" };
}

export const BOR_LEDGER = /^leaf-.+\.2\.md$/i;

// After gate-check: every original must be unchanged during the run (a changed one is restored: E_LEDGER_CHANGED);
// then each bor ledger is replaced by redact(text of the run's copy). Returns report lines and problems.
export function verifyShield(copies, { redact = (t) => t } = {}) {
  const lines = [], problems = [];
  for (const c of copies) {
    const now = existsSync(c.original) ? readFileSync(c.original) : Buffer.alloc(0);
    if (sha(now) !== c.sha256) {
      writeFileSync(c.original, c.bytes);
      problems.push("E_LEDGER_CHANGED: " + c.original + " was modified during the run; restored");
    } else if (BOR_LEDGER.test(path.basename(c.original))) {
      const text = redact(readFileSync(c.copy, "utf8"));
      writeFileSync(c.original, text, "utf8");
      lines.push("LEDGER UPDATED " + path.basename(c.original) + " from the run's copy (bor ledger leaf-*.2.md)");
    } else lines.push("LEDGER UNCHANGED " + path.basename(c.original) + " sha256=" + c.sha256.slice(0, 12) +
      " (gate-check ran on a temp copy: " + c.copy + ")");
  }
  return { lines, problems };
}
