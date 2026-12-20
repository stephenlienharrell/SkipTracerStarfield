// WP-044 gate helpers (leaf-wp-044.1, leaf-wp-044.2). Node 16+, no dependencies, Windows and Linux (no shell pipes).
// The records plan is read through the generator's own planner (tools/records/sktr_records.py plan), so the gates
// judge exactly what the C# writer writes (records as code, MASTER-PLAN section 2.2, as tools/gates/wp-005/plan-lib.mjs).
import path from "node:path";
import { existsSync, readFileSync, readdirSync, copyFileSync, writeFileSync, mkdirSync } from "node:fs";
import { py, tmpDir, rmTree, REPO_ROOT, fromRoot, readText, properties, papyrusLines } from "../wp-005/lib.mjs";

export { py, tmpDir, rmTree, REPO_ROOT, fromRoot, readText, properties, papyrusLines };

export const SPEC_DIR = "plugin/records";
export const LOCK = "plugin/records/formids.lock.json";
export const GRUNT_SPEC = "plugin/records/wp044-grunts.yaml";
export const SLOT_PSC = "scripts/Source/SkTr/Encounters/GruntSlots.psc";
export const HARNESS_DIR = "tests/gates/WP-044/bor/harness";

// Plan a spec folder. lock: a lock path planned --frozen (the committed lock must hold every EditorID), or null for a
// fixture folder (a temp lock that starts as a copy of `seedLock`, so the committed IDs stay and new ones are added).
export function makePlan({ specs = SPEC_DIR, lock = LOCK, seedLock = null } = {}) {
  const d = tmpDir("sktr-wp044-plan-");
  try {
    const out = path.join(d, "plan.json");
    let lockPath = lock ? path.resolve(REPO_ROOT, lock) : path.join(d, "lock.json");
    if (!lock && seedLock) copyFileSync(path.resolve(REPO_ROOT, seedLock), lockPath);
    const args = [fromRoot("tools", "records", "sktr_records.py"), "plan", "--specs", path.resolve(REPO_ROOT, specs), "--lock", lockPath, "--out", out];
    if (lock) args.push("--frozen", "--no-lock-write");
    const r = py(args);
    if (r.code !== 0) return { error: "planner failed: " + r.all.trim().split(/\r?\n/).slice(-6).join(" | ") };
    return { plan: JSON.parse(readFileSync(out, "utf8")), out: r.out.trim() };
  } finally {
    rmTree(d);
  }
}

// Copy the committed spec folder into a temp folder and apply one text edit to one file: the fixtures of the
// positive controls are the real specs with one committed mutation each (tests/gates/WP-044/fixtures/*.json), so a
// control can never drift from the spec it guards.
export function mutatedSpecs(mutation) {
  const d = tmpDir("sktr-wp044-mut-");
  const src = path.resolve(REPO_ROOT, SPEC_DIR);
  mkdirSync(path.join(d, "records"), { recursive: true });
  const edits = mutation.edits || (mutation.find !== undefined ? [{ file: mutation.file, find: mutation.find, replace: mutation.replace }] : []);
  const texts = {};
  // Every spec file the planner reads: YAML and JSON (WP-006's wp006-cells.json), never the lock (*.lock.json).
  for (const n of readdirSync(src)) if (/\.(ya?ml|json)$/i.test(n) && !/\.lock\.json$/i.test(n)) texts[n] = readText(path.join(src, n)).replace(/\r\n/g, "\n");
  for (const e of edits) {
    const n = e.file || path.basename(GRUNT_SPEC);
    if (!(n in texts) || !texts[n].includes(e.find)) { rmTree(d); throw new Error(`fixture ${mutation.id}: text not found in ${n}: ${e.find}`); }
    texts[n] = texts[n].replace(e.find, e.replace);
  }
  for (const [n, t] of Object.entries(texts)) writeFileSync(path.join(d, "records", n), t, "utf8");
  return { dir: d, specs: path.join(d, "records") };
}

// The slot script with one committed edit (a fixture of the script/record property comparison).
// A copy of the real specs and lock for a cloud build (WP-006 integration): every spec file as committed, except
// that the copyFrom field of Terminal records is dropped, because copying a vanilla terminal needs game data
// (E_NO_DATA) and the cloud has none. No other record changes and no FormID changes (the frozen lock is copied
// as is). Returns { dir, config, dropped } (dropped: the EditorIDs whose copyFrom was removed).
export function cloudBuildSpecs() {
  const d = tmpDir("sktr-wp044-cloud-");
  const src = path.resolve(REPO_ROOT, SPEC_DIR);
  const recs = path.join(d, "records");
  mkdirSync(recs, { recursive: true });
  const dropped = [];
  const strip = (o) => {
    if (Array.isArray(o)) { o.forEach(strip); return; }
    if (!o || typeof o !== "object") return;
    if (o.kind === "Terminal" && "copyFrom" in o) { dropped.push(o.editorId); delete o.copyFrom; }
    Object.values(o).forEach(strip);
  };
  for (const n of readdirSync(src)) {
    if (/\.ya?ml$/i.test(n) || /\.lock\.json$/i.test(n)) writeFileSync(path.join(recs, n), readText(path.join(src, n)), "utf8");
    else if (/\.json$/i.test(n)) {
      const j = JSON.parse(readText(path.join(src, n)));
      strip(j);
      writeFileSync(path.join(recs, n), JSON.stringify(j, null, 1) + "\n", "utf8");
    }
  }
  if (/copyFrom:/.test(readdirSync(recs).filter((n) => /\.ya?ml$/i.test(n)).map((n) => readText(path.join(recs, n))).join("\n").replace(/#.*$/gm, ""))) {
    rmTree(d);
    throw new Error("a YAML spec sets copyFrom; cloudBuildSpecs strips it only from JSON specs");
  }
  const cfg = JSON.parse(readText(fromRoot("tools", "records", "records.config.json")));
  cfg.specDir = recs;
  cfg.lockFile = path.join(recs, path.basename(LOCK));
  cfg.outDir = path.join(d, "out");
  const config = path.join(d, "records.config.json");
  writeFileSync(config, JSON.stringify(cfg, null, 1) + "\n", "utf8");
  return { dir: d, config, dropped };
}

export function editedText(text, edit, id) {
  if (!edit) return text;
  if (!text.includes(edit.find)) throw new Error(`fixture ${id}: text not found in the script: ${edit.find}`);
  return text.replace(edit.find, edit.replace);
}

export const byEdid = (plan) => Object.fromEntries(plan.records.map((r) => [r.editorId, r]));

// "000B02:SkipTracer.esp" -> the EditorID of that own record in the plan, else null (a vanilla FormKey).
export function ownEdid(plan, ref) {
  if (typeof ref !== "string") return null;
  const m = ref.match(/^([0-9A-F]{6}):(.+)$/i);
  if (!m || m[2] !== plan.plugin) return null;
  const r = plan.records.find((x) => x.formId.toUpperCase() === m[1].toUpperCase());
  return r ? r.editorId : null;
}

export function loadJson(rel) { return JSON.parse(readText(path.resolve(REPO_ROOT, rel))); }
export function exists(rel) { return existsSync(path.resolve(REPO_ROOT, rel)); }

export function argv() { return process.argv.slice(2); }
export function opt(k, d) { const a = argv(); const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }
export function has(k) { return argv().includes(k); }

export function finish(fails, token) {
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exitCode = 1; return false; }
  console.log(token);
  return true;
}
