// Shared helpers for the WP-033 gate scripts. Node 16+, standard library only, portable (no shell, path module).
// Every gate prints one success token only after all of its assertions pass; with --must-flag it runs the
// same check on a fixture and prints its control token only if every planted fault is flagged.
import path from "node:path";
import { existsSync } from "node:fs";
import { parseCsv, readText, REPO_ROOT, argValue } from "../../dialogue/lib/util.mjs";

export { finish, run, argValue, resolveDirs, REPO_ROOT, fromRoot, readText, parseCsv, normWords } from "../../dialogue/lib/util.mjs";

export function loadIndex(file) {
  const abs = path.resolve(REPO_ROOT, file);
  if (!existsSync(abs)) throw new Error("index not found: " + abs);
  return parseCsv(readText(abs));
}

export function indexPath(argv) {
  return argValue(argv, "--index", path.join("docs", "dialogue-index.csv"));
}

export function mustFlagList(argv) {
  const v = argValue(argv, "--must-flag", "");
  return v ? v.split(",").map((s) => s.trim()).filter(Boolean) : null;
}

export function mustPassList(argv) {
  const v = argValue(argv, "--must-pass", "");
  return v ? v.split(",").map((s) => s.trim()).filter(Boolean) : [];
}

// Control mode: every key in mustFlag must appear among the flagged keys, no key in mustPass may.
export function controlResult(flaggedKeys, mustFlag, mustPass) {
  const failures = [];
  const flagged = new Set(flaggedKeys);
  for (const k of mustFlag) if (!flagged.has(k)) failures.push("control fault not flagged: " + k);
  for (const k of mustPass) if (flagged.has(k)) failures.push("false positive on a clean control row: " + k);
  return failures;
}

export const VOICED = new Set(["WHOLE", "TRIM", "SPLICE"]);
