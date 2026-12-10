// leaf-wp-141.1:G4 and G15. The map is checked against three snapshots in tests/gates/WP-141/snapshots/; this
// script shows they still equal what they were cut from on the project mount:
//   00-gui-step-inventory.md  byte copy (LF-normalised) of research/tooling/parts/00-gui-step-inventory.md
//   plan03-sections.md        plan03Sections() of plan/03-claude-run-playtests.md (lib.mjs rule)
//   register-m0m1-pc.md       registerPcRows() of plan/MASTER-PLAN.md §3.1 (lib.mjs rule)
//   node tools/gates/wp-141/check-snapshots.mjs --project-root /mnt/project-files [--write] [--must-flag E_STALE]
// --write regenerates the snapshots from the sources (used once by the builder; the gate never passes --write).
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, SNAP_DIR, readText, renderPlan03, renderRegister, run } from "./lib.mjs";

run("SNAPSHOTS MATCH SOURCES", ({ args, flag }) => {
  const root = args["project-root"] ? path.resolve(REPO_ROOT, args["project-root"]) : null;
  if (!root) return flag("E_USAGE", "--project-root <dir> is required");
  const src = {
    inv: path.join(root, "research", "tooling", "parts", "00-gui-step-inventory.md"),
    p03: path.join(root, "plan", "03-claude-run-playtests.md"),
    mp: path.join(root, "plan", "MASTER-PLAN.md"),
  };
  const want = {};
  if (existsSync(src.inv)) want["00-gui-step-inventory.md"] = readText(src.inv); else flag("E_STALE", `source missing: ${src.inv}`);
  if (existsSync(src.p03)) want["plan03-sections.md"] = renderPlan03(readText(src.p03)); else flag("E_STALE", `source missing: ${src.p03}`);
  if (existsSync(src.mp)) want["register-m0m1-pc.md"] = renderRegister(readText(src.mp)); else flag("E_STALE", `source missing: ${src.mp}`);
  for (const [name, text] of Object.entries(want)) {
    const snap = path.join(SNAP_DIR, name);
    if (args.flags.has("write")) { writeFileSync(snap, text); console.log(`wrote ${name}`); continue; }
    if (!existsSync(snap)) { flag("E_STALE", `snapshot missing: ${name}`); continue; }
    const have = readText(snap);
    if (have !== text) {
      const a = have.split("\n"), b = text.split("\n");
      const i = a.findIndex((l, k) => l !== b[k]);
      flag("E_STALE", `${name} differs from its source at line ${i + 1}: snapshot "${(a[i] ?? "").slice(0, 70)}" vs source "${(b[i] ?? "").slice(0, 70)}"`);
    } else console.log(`${name}: equal to source (${text.split("\n").length} lines)`);
  }
});
