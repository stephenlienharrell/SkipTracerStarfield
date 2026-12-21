// The ledgers the wave-2 integration re-runs on the merged tree (leaf-wave2-integrate.1 G1), and the gates that were
// already unmet on the integration base a68793d before wave 2 (each re-run there by its CHECK; not regressions).
import fs from "node:fs";
import path from "node:path";
import { REPO, sha256, git } from "./lib.mjs";

export const LEDGERS = [
  "tests/gates/WP-006/leaf-wp-006.1.md", "tests/gates/WP-044/leaf-wp-044.1.md", "tests/gates/WP-141/leaf-wp-141.1.md",
  "tests/gates/WP-141/leaf-wp-141.2.md", "tests/gates/WP-141/leaf-wp-141.3.md", "tests/gates/WP-206/leaf-wp-206.1.md",
  "tests/gates/WP-005/leaf-wp-005.1.md", "tests/gates/WP-006/leaf-fix-b21.1.md", "tests/gates/WP-201/leaf-wp-201.1.md",
  "tests/gates/WP-016/leaf-wp-016.1.md", "tests/gates/WP-018/leaf-wp-018.1.md", "tests/gates/WP-012/leaf-wp-012.1.md",
  "tests/gates/WP-013/leaf-wp-013.1.md", "tests/gates/WP-014/leaf-wp-014.1.md", "tests/gates/WP-019/leaf-wp-019.1.md",
  "tests/gates/WP-011/leaf-wp-011.1.md", "tests/gates/WP-017/leaf-wp-017.1.md", "tests/gates/WP-015/leaf-wp-015.1.md",
  "tests/gates/WP-023/leaf-wp-023.1.md", "tests/gates/WP-023/leaf-wp-023.4.md",
  // informational: listed for their pre-wave-2 unmet gates
  "tests/gates/WP-006/leaf-prep-b1.1.md", "tests/gates/WP-004/leaf-wp-004.1.md",
];

export const PRE_EXISTING = {
  "leaf-wp-141.1": ["G4"], "leaf-wp-141.2": ["G9", "G16"], "leaf-prep-b1.1": ["G3"], "leaf-wp-004.1": ["G17", "G21"],
};

export const EVIDENCE_DIR = "tests/gates/WAVE2/evidence/ledgers";
const EXCLUDE = ["tests/gates/WAVE2/", "tools/gates/wave2/"];

// sha256 over "path\nsha256(bytes, CRLF->LF)\n" of every tracked file outside the wave-2 integration's own folders,
// so the evidence goes stale when anything it ran over changes.
export function sourceHash(root = REPO, override = {}) {
  const files = git(["ls-files", "-z"], root).out.split("\0").filter((f) => f && !EXCLUDE.some((e) => f.startsWith(e))).sort();
  const h = [];
  for (const f of files) {
    const p = path.join(root, f);
    if (!fs.existsSync(p) || fs.lstatSync(p).isDirectory()) continue;
    const bytes = f in override ? Buffer.from(override[f]) : fs.readFileSync(p);
    h.push(`${f}\n${sha256(bytes.toString("latin1").replace(/\r\n/g, "\n"))}\n`);
  }
  return sha256(h.join(""));
}

export const gateIds = (ledgerText) => [...ledgerText.matchAll(/^- \[[ x]\] (G\w+):/gm)].map((m) => m[1]);
// gates with a CHECK (gate-check re-runs only these; a manual gate keeps its recorded evidence, e.g. leaf-wp-004.1 G20)
// (a gate's block runs from its "- [ ]" line to the next one; its title may wrap over several lines)
export const runnableIds = (ledgerText) => ledgerText.split(/^(?=- \[[ x]\] G\w+:)/m)
  .map((b) => [/^- \[[ x]\] (G\w+):/.exec(b), /^\s+CHECK:/m.test(b)]).filter(([m, c]) => m && c).map(([m]) => m[1]);

// Judge one gate-check output against its ledger: {ok, met, total, unmet, problems}.
export function judge(name, ledgerText, output, preExisting = PRE_EXISTING) {
  const problems = [];
  const total = gateIds(ledgerText).length, runnable = runnableIds(ledgerText).length;
  const head = new RegExp(`^${name.replace(/[.]/g, "\\.")}\\.md: (\\d+) gates$`, "m").exec(output);
  if (!head) problems.push("E_NO_SUMMARY: no '<ledger>: N gates' line");
  else if (Number(head[1]) !== total) problems.push(`E_COUNT: gate-check saw ${head[1]} gates, the committed ledger has ${total}`);
  let met = NaN, unmet = [];
  const all = /^ALL MET \((\d+) met, reran: (\d+)/m.exec(output);
  const um = /^UNMET: (\d+) \(met: (\d+), reran: (\d+)[^\n]*\n\s+([^\n]+)/m.exec(output);
  if (all) { met = Number(all[1]); if (Number(all[2]) !== runnable) problems.push(`E_RERAN: reran ${all[2]} of ${runnable} runnable`); }
  else if (um) {
    met = Number(um[2]);
    unmet = um[4].split(",").map((s) => s.trim().replace(/^.*:/, "")).filter(Boolean);
    if (Number(um[3]) !== runnable) problems.push(`E_RERAN: reran ${um[3]} of ${runnable} runnable`);
  } else problems.push("E_NO_RESULT: neither ALL MET nor UNMET");
  if (met + unmet.length !== total) problems.push(`E_COUNT: met ${met} + unmet ${unmet.length} != ${total}`);
  const allowed = new Set(preExisting[name] || []);
  const regress = unmet.filter((g) => !allowed.has(g));
  if (regress.length) problems.push(`E_UNMET: ${regress.join(",")} (not unmet before wave 2)`);
  return { ok: problems.length === 0, met, total, unmet, problems };
}
