// Builds the leaf-wp-141.1 control fixtures from the real map and snapshots (run once by the builder; the outputs
// are committed). Each fixture breaks exactly one rule:
//   bad-failed-probe.md     CK-10 routed text on the FAILED probe P8              -> E_PROBE_NOT_PROVEN
//   bad-missing-row.md      the OS-03 row removed                                 -> E_MISSING_ROW (inventory)
//   bad-no-reason.md        CK-08 (screen) with reason "-"                        -> E_NO_REASON
//   bad-no-evidence.md      GM-07 cites a file that does not exist                -> E_NO_EVIDENCE
//   bad-missing-wp.md       the WP-059 row removed                                -> E_MISSING_ROW (wp)
//   bad-missing-section.md  the P03-12 row removed                                -> E_MISSING_ROW (plan03)
//   bad-screen-list.md      CK-07 removed from part D                             -> E_SCREEN_LIST
//   bad-plan-edits.md       the proposed plan edits without the GM-07 entry       -> E_NOT_COVERED
//   stale-project/          the project tree with one inventory line changed      -> E_STALE (plans equal)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..", "..", "..", "..", "..");
const map = readFileSync(path.join(repo, "docs/parts/WP-141/gui-step-map.md"), "utf8");
const lines = map.split("\n");
const rowIdx = (id, from = 0) => lines.findIndex((l, i) => i >= from && l.startsWith(`| ${id} |`));
function edit(name, fn) {
  const copy = [...lines];
  fn(copy);
  writeFileSync(path.join(here, name), copy.join("\n"));
}
const must = (i, what) => { if (i < 0) throw new Error("row not found: " + what); return i; };
edit("bad-failed-probe.md", (c) => { const i = must(rowIdx("CK-10"), "CK-10"); c[i] = "| CK-10 | FaceFX lip files | M | text | LipGenerator.exe from the shell | `tests/gates/WP-205/evidence/P8/` | - |"; });
edit("bad-missing-row.md", (c) => { c.splice(must(rowIdx("OS-03"), "OS-03"), 1); });
edit("bad-no-reason.md", (c) => { const i = must(rowIdx("CK-08"), "CK-08"); c[i] = c[i].replace(/\| V: faces \|$/, "| - |"); if (c[i] === lines[i]) throw new Error("CK-08 reason not replaced"); });
edit("bad-no-evidence.md", (c) => { const i = must(rowIdx("GM-07"), "GM-07"); c[i] = c[i].replace("`tests/gates/WP-205/evidence/P2d/`", "`tests/gates/WP-205/evidence/P2d/no-such-file.txt`"); if (c[i] === lines[i]) throw new Error("GM-07 evidence not replaced"); });
edit("bad-missing-wp.md", (c) => { c.splice(must(rowIdx("WP-059"), "WP-059"), 1); });
edit("bad-missing-section.md", (c) => { c.splice(must(rowIdx("P03-12"), "P03-12"), 1); });
edit("bad-screen-list.md", (c) => { const d = lines.findIndex((l) => l.startsWith("## D.")); c.splice(must(rowIdx("CK-07", d), "CK-07 in D"), 1); });

const edits = readFileSync(path.join(repo, "docs/parts/WP-141/plan-edits-141.1.md"), "utf8").split("\n");
const gi = edits.findIndex((l) => l.startsWith("| GM-07 |"));
if (gi < 0) throw new Error("GM-07 not in plan edits");
writeFileSync(path.join(here, "bad-plan-edits.md"), edits.filter((_, i) => i !== gi).join("\n"));

// stale-project: inventory with one changed line; plan files rebuilt from the snapshots so they render equal.
const snap = (n) => readFileSync(path.join(repo, "tests/gates/WP-141/snapshots", n), "utf8");
const sp = path.join(here, "stale-project");
mkdirSync(path.join(sp, "research/tooling/parts"), { recursive: true });
mkdirSync(path.join(sp, "plan"), { recursive: true });
writeFileSync(path.join(sp, "research/tooling/parts/00-gui-step-inventory.md"), snap("00-gui-step-inventory.md").replace("| GM-07 | Passing game time", "| GM-07 | Passing game time (changed)"));
const heads = snap("plan03-sections.md").split("\n").filter((l) => l.startsWith("- P03-")).map((l) => {
  const [, num, title] = /^- P03-([\d.]+) \| (.*)$/.exec(l);
  return num.includes(".") ? `### ${num} ${title}` : `## ${num}. ${title}`;
});
const parents = [...new Set(heads.filter((h) => h.startsWith("### ")).map((h) => h.slice(4).split(".")[0]))];
const p03 = [];
for (const h of heads) {
  if (h.startsWith("### ")) { const n = h.slice(4).split(".")[0]; if (parents.includes(n) && !p03.some((x) => x.startsWith(`## ${n}. `))) p03.push(`## ${n}. Parent`); }
  p03.push(h);
}
writeFileSync(path.join(sp, "plan/03-claude-run-playtests.md"), "# fixture\n\n" + p03.join("\n\n") + "\n");
const reg = snap("register-m0m1-pc.md").split("\n").filter((l) => l.startsWith("- WP-")).map((l) => {
  const [id, title, runs] = l.slice(2).split(" | ");
  const ms = /^WP-0(4\d|5\d|6\d)$/.test(id) ? "M1" : "M0";
  return `| ${id} | ${title} | ${ms} | S | none | ${runs} |  |`;
});
writeFileSync(path.join(sp, "plan/MASTER-PLAN.md"), "# fixture\n\n### 3.1 Register (fixture)\n\n| ID | Title | Milestone | Size | Depends | Runs | Owner |\n|---|---|---|---|---|---|---|\n" + reg.join("\n") + "\n\n### 3.2 Next\n");
console.log("fixtures written");
