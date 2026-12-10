// leaf-wp-005.1: the records plan of WP-005, read through the generator's own planner (tools/records/sktr_records.py
// plan), so the gates judge exactly what the C# writer will write (records as code, MASTER-PLAN section 2.2, PE-8).
// Node 16+, Windows and Linux; Python through lib.mjs py() (the repo venv on bor, never a bare python3 there).
import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { py, tmpDir, rmTree, REPO_ROOT, fromRoot, readText, walk, isPsc, scriptName, properties, SRC_SKTR } from "./lib.mjs";

export const SPEC_DIR = "plugin/records";
export const LOCK = "plugin/records/formids.lock.json";
export const CONFIG = "tools/records/records.config.json";

// Plan a spec folder. lock: a lock file path (planned --frozen: the committed lock must already hold every EditorID),
// or null for a fixture (a temp lock, IDs assigned fresh). Returns {plan, lock, out}; throws with the planner's lines.
export function makePlan({ specs = SPEC_DIR, lock = LOCK } = {}) {
  const d = tmpDir("sktr-wp005-plan-");
  try {
    const out = path.join(d, "plan.json");
    const lockPath = lock ? path.resolve(REPO_ROOT, lock) : path.join(d, "lock.json");
    const args = [fromRoot("tools", "records", "sktr_records.py"), "plan", "--specs", path.resolve(REPO_ROOT, specs), "--lock", lockPath, "--out", out];
    if (lock) args.push("--frozen", "--no-lock-write");
    const r = py(args);
    if (r.code !== 0) throw new Error("planner failed:\n" + r.all.trim());
    const plan = JSON.parse(readFileSync(out, "utf8"));
    const lockJson = existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, "utf8")) : null;
    return { plan, lock: lockJson, out: r.out.trim() };
  } finally {
    rmTree(d);
  }
}

export const byEdid = (plan) => Object.fromEntries(plan.records.map((r) => [r.editorId, r]));

// "000800:SkipTracer.esp" -> the EditorID of that record in the plan (own records only), else null.
export function refEdid(plan, ref) {
  if (typeof ref !== "string") return null;
  const m = ref.match(/^([0-9A-F]{6}):(.+)$/i);
  if (!m || m[2] !== plan.plugin) return null;
  const r = plan.records.find((x) => x.formId.toUpperCase() === m[1].toUpperCase());
  return r ? r.editorId : null;
}

// The eleven quests and the init order of MASTER-PLAN section 2.10, read from the committed snapshot.
export function plan210(file = "tests/gates/WP-005/plan-2.10-snapshot.md") {
  const snap = readText(fromRoot(file));
  const table = [...snap.matchAll(/^\|\s*`(SkTr_[A-Za-z]+)`\s*\|/gm)].map((m) => m[1]);
  const om = snap.match(/Init\(\)`? in this order:\s*([A-Za-z, ]+?),\s*retrying/);
  const order = om ? om[1].split(",").map((s) => "SkTr_" + s.trim()) : [];
  return { table, order, all: ["SkTr_Core", ...order] };
}

// {lower-case ScriptName: {name, file, ext, props, mandatoryNames}} for the scripts under scripts/Source/SkTr.
export function scriptTable(root = SRC_SKTR) {
  const map = {};
  for (const file of walk(root, isPsc)) {
    const text = readText(file);
    const sn = scriptName(text);
    if (!sn) continue;
    map[sn.name.toLowerCase()] = { name: sn.name, file, ext: sn.ext, props: properties(text), text };
  }
  return map;
}

// The properties the CK (and the generator's VMAD) can fill on a script: its own and its parents', not AutoReadOnly,
// not Hidden. Parent chain followed through our own scripts only.
export function fillable(scripts, name) {
  const out = [];
  let s = scripts[String(name).toLowerCase()];
  const seen = new Set();
  while (s && !seen.has(s.name)) {
    seen.add(s.name);
    for (const p of s.props) if (p.kind === "auto" && !p.hidden) out.push({ ...p, owner: s.name });
    s = scripts[(s.ext || "").toLowerCase()];
  }
  return out;
}

// True when script `name` is `want` or extends it (through our own scripts).
export function isA(scripts, name, want) {
  let s = scripts[String(name).toLowerCase()];
  const seen = new Set();
  while (s && !seen.has(s.name)) {
    if (s.name.toLowerCase() === want.toLowerCase()) return true;
    seen.add(s.name);
    s = scripts[(s.ext || "").toLowerCase()];
  }
  return false;
}
