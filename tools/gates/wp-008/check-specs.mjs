// WP-008 cloud gate: the records specs that wp008.mjs make-spec writes agree with the harness scripts and with the
// committed FormID locks, so the plugin bor builds is the one the scripts expect.
//   node tools/gates/wp-008/check-specs.mjs [--lookups FILE] [--psc-dir DIR] [--must-flag CODE]
// Checks:
//   1. make-spec on the fixture lookups (tests/gates/WP-008/fixtures/lookup-report.txt through lookup-pick) works.
//   2. tools/records/sktr_records.py plan --frozen passes on both specs against the committed locks
//      tests/gates/WP-008/bor/records/{main,selector}/formids.lock.json (FormIDs never move between builds).
//   3. ECHO_IDS (lib08.mjs) equals the lock, and every Glob(0x...) literal in SkTrProto/Echo.psc is one of them.
//   4. Every script property in the spec is declared in that script's .psc, and every non-AutoReadOnly property
//      without a default in the .psc is filled by the spec (no property is left None in the game).
//   5. Every "object" property names an EditorID of the same spec or a Starfield.esm FormID (XXXXXX:Starfield.esm).
// Python: SKTR_PYTHON, else the repo venv on Windows, else python3.
// Prints SPECS AGREE <n> records <m> properties
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { ECHO_IDS, FIXTURES, GATE_DIR, REPO_ROOT, readText, repoPath, run } from "./lib08.mjs";
import { mainSpec, parseLookupReport, pickLookups, SELECTOR_SPEC } from "../../../tests/gates/WP-008/bor/wp008.mjs";

function python() {
  if (process.env.SKTR_PYTHON) return process.env.SKTR_PYTHON;
  const venv = path.join(REPO_ROOT, ".venv", "Scripts", "python.exe");
  if (process.platform === "win32" && existsSync(venv)) return venv;
  return process.platform === "win32" ? "python" : "python3";
}

// Property declarations of a .psc: name -> { type, hasDefault, readOnly }
export function pscProperties(text) {
  const out = {};
  for (const l of text.split("\n")) {
    const m = /^\s*(\w+)\s+Property\s+(\w+)\s*(=\s*[^;]+?)?\s+(Auto(?:ReadOnly)?)\b/i.exec(l);
    if (m) out[m[2]] = { type: m[1], hasDefault: !!m[3], readOnly: /AutoReadOnly/i.test(m[4]) };
  }
  return out;
}

run("SPECS AGREE", ({ opt, flag }) => {
  const pscDir = repoPath(opt["psc-dir"] || path.join(GATE_DIR, "bor", "papyrus"));
  const lk = opt.lookups ? JSON.parse(readText(repoPath(opt.lookups))) : pickLookups(parseLookupReport(readText(path.join(FIXTURES, "lookup-report.txt"))));
  const spec = mainSpec(lk);
  const tmp = mkdtempSync(path.join(os.tmpdir(), "wp008-specs-"));
  try {
    // 2. frozen plans
    const locks = {};
    for (const [name, s] of [["main", spec], ["selector", SELECTOR_SPEC]]) {
      const dir = path.join(tmp, name);
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(s, null, 1));
      const lock = path.join(GATE_DIR, "bor", "records", name, "formids.lock.json");
      if (!existsSync(lock)) { flag("E_NO_LOCK", `${path.relative(REPO_ROOT, lock)} is missing`); continue; }
      const r = spawnSync(python(), [path.join(REPO_ROOT, "tools", "records", "sktr_records.py"), "plan", "--specs", dir, "--lock", lock, "--out", path.join(tmp, `${name}-plan.json`), "--frozen", "--no-lock-write"], { encoding: "utf8", cwd: REPO_ROOT });
      if (r.status !== 0 || !/PLAN OK/.test(r.stdout)) flag("E_PLAN", `${name}: ${(r.stdout + r.stderr).trim().split("\n").slice(-3).join(" ")}`);
      locks[name] = JSON.parse(readFileSync(lock, "utf8")).ids;
    }
    // 3. Echo's FormIDs
    const echo = readText(path.join(pscDir, "SkTrProto", "Echo.psc"));
    for (const [edid, id] of Object.entries(ECHO_IDS)) {
      const l = locks.main && locks.main[edid];
      if (!l || parseInt(l.formId, 16) !== id) flag("E_ECHO_ID", `${edid}: lib08 0x${id.toString(16)}, lock ${l ? l.formId : "none"}`);
    }
    const want = new Set(Object.values(ECHO_IDS));
    const lits = [...echo.matchAll(/Glob\(\s*0x([0-9A-Fa-f]+)\s*\)/g)].map((m) => parseInt(m[1], 16));
    if (!lits.length) flag("E_ECHO_ID", "Echo.psc has no Glob(0x...) call");
    for (const v of lits) if (!want.has(v)) flag("E_ECHO_ID", `Echo.psc reads 0x${v.toString(16)}, which ECHO_IDS does not list`);
    // 4./5. properties
    const edids = new Set(spec.records.map((r) => r.editorId));
    let n = 0;
    for (const rec of spec.records) {
      for (const sc of rec.scripts || []) {
        const file = path.join(pscDir, ...sc.name.split(":")) + ".psc";
        if (!existsSync(file)) { flag("E_NO_SCRIPT", `${rec.editorId}: ${sc.name} has no source ${path.relative(REPO_ROOT, file)}`); continue; }
        const decl = pscProperties(readText(file));
        const given = new Set();
        for (const p of sc.properties) {
          n++;
          given.add(p.name);
          if (!decl[p.name]) flag("E_PROPERTY", `${sc.name}: the spec sets ${p.name}, which the script does not declare`);
          if (p.type === "object" && !(edids.has(p.value) || /^[0-9A-F]{6}:Starfield\.esm$/i.test(p.value || ""))) flag("E_OBJECT", `${sc.name}.${p.name}: ${p.value} is neither a spec EditorID nor XXXXXX:Starfield.esm`);
        }
        for (const [name, d] of Object.entries(decl)) if (!d.readOnly && !d.hasDefault && !given.has(name)) flag("E_UNFILLED", `${sc.name}: ${name} has no default and the spec does not fill it`);
      }
    }
    return `${spec.records.length + SELECTOR_SPEC.records.length} records ${n} properties`;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
