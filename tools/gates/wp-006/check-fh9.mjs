#!/usr/bin/env node
// leaf-wp-006.1 (WP-006 FH-9 clause; plan/03 §8.1): no global function reachable from cgf calls Utility.Wait or another
// latent function. On bor, Utility.Wait inside a global called by cgf never resumed (FH-9), and Quest.Start is latent too
// (WP-008 plan edits). Static scan of the given scripts (default: scripts/Source/SkTr/Debug.psc, scripts/Source/SkTr/Debug/
// and scripts/Source/SkTr/Test/, the scripts cgf can reach):
//  - roots: every Global function (cgf calls globals only);
//  - from each root, follow every call whose name is a function defined in the scanned scripts (same script for a bare
//    call, any scanned script for obj.Name(...): conservative), never into an Event (events run on their own thread);
//  - flag any call on the way to a name in LATENT (Utility.Wait and the other latent engine calls the drafts could use);
//  - SkTr:Debug.Run must reach StartTimer (the hand-off to the timer event), so the scan cannot pass by finding no code.
// Usage: node check-fh9.mjs [<file|dir>...] [--must-flag <n>]
//   --must-flag n: positive control: prints CONTROL FLAGGED <n> only if at least n distinct roots are flagged.
import path from "node:path";
import { existsSync } from "node:fs";
import { walk, isPsc, readText, blocks, scriptName, finish, rel, REPO_ROOT } from "../wp-005/lib.mjs";

export const LATENT = ["Wait", "WaitGameTime", "WaitMenuMode", "PassTime", "Start", "Stop", "SetStage", "Reset", "MoveTo",
  "MoveToNode", "PlaceAtMe", "PlaceActorAtMe", "Activate", "Say", "Enable", "Disable", "Show", "ShowAsHelpMessage", "Kill",
  "StartCombat", "SetPosition", "SetAngle", "WaitFor3DLoad", "PlayAnimationAndWait"];
const LATENT_SET = new Set(LATENT.map((n) => n.toLowerCase()));

const argv = process.argv.slice(2);
const mi = argv.indexOf("--must-flag");
const mustFlag = mi >= 0 ? Number(argv[mi + 1]) : 0;
const targets = argv.filter((a, i) => !a.startsWith("--") && !(mi >= 0 && i === mi + 1));
const defaults = ["scripts/Source/SkTr/Debug.psc", "scripts/Source/SkTr/Debug", "scripts/Source/SkTr/Test"];
const files = [];
for (const t of targets.length ? targets : defaults) {
  const p = path.resolve(REPO_ROOT, t);
  if (existsSync(p)) walk(p, isPsc, files);
}
if (!files.length) { console.error("FAIL: no .psc files to scan"); process.exit(1); }

const scripts = [];
for (const f of files) {
  const text = readText(f);
  const sn = scriptName(text);
  scripts.push({ file: f, name: sn ? sn.name : path.basename(f, ".psc"), blocks: blocks(text) });
}
const fnByName = new Map();
for (const s of scripts) for (const b of s.blocks) if (b.kind === "function" && !b.native) {
  const k = b.name.toLowerCase();
  if (!fnByName.has(k)) fnByName.set(k, []);
  fnByName.get(k).push({ s, b });
}

const CALL = /(?:([A-Za-z0-9_:\]\)]+)\s*\.\s*)?([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
const KEYWORDS = /^(If|ElseIf|While|Return|new|as|Not|Function|Event)$/i;
function calls(b) {
  const out = [];
  for (const l of b.body) for (const m of l.masked.matchAll(CALL)) if (!KEYWORDS.test(m[2])) out.push({ obj: m[1] || "", name: m[2], line: l.n });
  return out;
}

const findings = [];
const flaggedRoots = new Set();
let handoff = false, roots = 0, reached = 0;
for (const s of scripts) for (const root of s.blocks.filter((b) => b.kind === "function" && b.global && !b.native)) {
  roots += 1;
  const seen = new Set();
  const stack = [{ s, b: root, trail: `${s.name}.${root.name}` }];
  while (stack.length) {
    const { s: cs, b, trail } = stack.pop();
    const key = `${cs.name}.${b.name}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    reached += 1;
    for (const c of calls(b)) {
      const lname = c.name.toLowerCase();
      if (lname === "starttimer" && /^SkTr:Debug\.Run$/i.test(`${s.name}.${root.name}`)) handoff = true;
      if (LATENT_SET.has(lname) && !fnByName.has(lname)) {
        findings.push(`FH9: ${rel(cs.file)}:${c.line}: ${trail} calls ${c.obj ? c.obj + "." : ""}${c.name}(), a latent call reachable from the global ${s.name}.${root.name}`);
        flaggedRoots.add(`${s.name}.${root.name}`);
        continue;
      }
      const targetsOf = fnByName.get(lname);
      if (!targetsOf) continue;
      const next = c.obj ? targetsOf : targetsOf.filter((t) => t.s === cs);
      for (const t of next) stack.push({ s: t.s, b: t.b, trail: `${trail} -> ${t.s.name}.${t.b.name}` });
    }
  }
}
const hasRun = scripts.some((s) => /^SkTr:Debug$/i.test(s.name) && s.blocks.some((b) => b.name === "Run" && b.global));
if (!mustFlag) {
  if (hasRun && !handoff) findings.push("FH9: SkTr:Debug.Run does not reach StartTimer (no hand-off to the timer event)");
  if (!hasRun && !targets.length) findings.push("FH9: no global SkTr:Debug.Run found");
}

if (mustFlag) {
  for (const f of findings) console.log(f);
  finish(flaggedRoots.size >= mustFlag ? [] : [`control: ${flaggedRoots.size} flagged roots (want ${mustFlag})`], `CONTROL FLAGGED ${mustFlag}`);
} else {
  console.log(`files=${files.length} globals=${roots} reached=${reached} handoff=${handoff ? "StartTimer" : "none"}`);
  finish(findings, "FH9 NO LATENT CALL IN CGF GLOBALS");
}
