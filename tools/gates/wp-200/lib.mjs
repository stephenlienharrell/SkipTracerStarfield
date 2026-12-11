// Shared helpers of the WP-200 gate scripts (Node 18+, Windows and Linux: node:path, CRLF and LF).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, readText } from "../../papyrus-check/lib.mjs";

export { REPO_ROOT, readText };
export const WP_DIR = path.join(REPO_ROOT, "tests", "gates", "WP-200");
export const SAMPLES_JSON = path.join(WP_DIR, "samples", "samples.json");
export const CLOUD_CSV = path.join(WP_DIR, "results", "cloud.csv");
export function fromRoot(p) { return path.resolve(REPO_ROOT, p); }
export function loadSamples() { return JSON.parse(readText(SAMPLES_JSON)); }

// The planted line of a sample: the 1-based line holding "; PLANTED:" (or "; PROBE:"), with its class text.
export function markerLines(file, tag = "PLANTED") {
  const out = [];
  const lines = readText(file).split(/\r?\n/);
  const re = new RegExp(";\\s*" + tag + ":\\s*(.+)$");
  lines.forEach((l, i) => { const m = re.exec(l); if (m) out.push({ line: i + 1, text: m[1].trim() }); });
  return out;
}

export function finish(failures, token) {
  if (failures.length) {
    for (const f of failures) console.error("FAIL: " + f);
    process.exitCode = 1;
    return false;
  }
  console.log(token);
  return true;
}
export function exists(p) { return existsSync(p); }
export function readJson(p) { return JSON.parse(readFileSync(p, "utf8")); }
