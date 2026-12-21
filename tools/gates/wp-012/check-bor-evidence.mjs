#!/usr/bin/env node
// WP-012 leaf-wp-012.2: the bor evidence files written by tests/gates/WP-012/bor/wp012_runs.py.
//   --picks    evidence/lookup012.txt (SF1Edit, read-only) has its END line and lists the head part named in
//              tests/gates/WP-012/bor/headpart012.json (Starfield has no scar HDPT) as an HDPT with that EditorID, a PNAM
//              type and a model (a visible part); evidence/picks.json names that part and confirms 178CA4 (CSTY),
//              000039 (GLOB) and 1CCFB0 (BOOK)
//   --build    evidence/build.json: all five variants exit 0 with five different hashes; BUILD OK five times in build.txt
//   --compile  evidence/compile.json: exit 0, no -release, a .pex hash
//   --deploy   evidence/deploy.json: the deployed .pex equals the compiled one
//   --runs     evidence/runs.json: sessions <list> (default apply,reload,aged,aliasv2) exit 0, DONE_SELF, each with the
//              plugin variant build.json recorded; --runs-of eyes for the operator session
//   [--dir tests/gates/WP-012/evidence] [--must-flag: positive control, a finding is required]
// Prints <PART> EVIDENCE OK.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const EV = path.resolve(REPO, opt("--dir", "tests/gates/WP-012/evidence"));
const fails = [];
const j = (f) => { try { return JSON.parse(fs.readFileSync(path.join(EV, f), "utf8")); } catch (e) { fails.push(`${f}: ${e.code === "ENOENT" ? "missing" : e.message}`); return {}; } };
const txt = (f) => (fs.existsSync(path.join(EV, f)) ? fs.readFileSync(path.join(EV, f), "utf8") : (fails.push(`${f}: missing`), ""));
const H = /^[0-9a-f]{64}$/;
let part = "";
if (argv.includes("--picks")) {
  part = "PICKS";
  const lk = txt("lookup012.txt");
  if (!/LOOKUP012 END hdpt=\d+ book=\d+ csty=\d+ glob=\d+/.test(lk)) fails.push("lookup012.txt has no END line");
  const p = j("picks.json");
  const cfg = JSON.parse(fs.readFileSync(path.join(REPO, "tests/gates/WP-012/bor/headpart012.json"), "utf8"));
  const want = cfg[cfg.use] || {};
  const rec = lk.split(/\r?\n/).map((l) => l.split("|")).find((r) => r[0] === "REC" && r[1] === "hdpt" && (r[2] || "").toUpperCase() === want.form_id);
  if (!rec || (rec[3] || "").toLowerCase() !== (want.editor_id || "").toLowerCase()) fails.push(`lookup012.txt: no HDPT ${want.form_id} ${want.editor_id}`);
  else if (!(rec[4] || "").trim() || !(rec[6] || "").trim()) fails.push(`lookup012.txt: HDPT ${want.form_id} has no PNAM type or no model`);
  if (p.headpart_hdpt !== `${want.form_id}:Starfield.esm`) fails.push(`picks.json: headpart_hdpt ${p.headpart_hdpt} is not ${want.form_id}:Starfield.esm`);
  if ((p.headpart_editor_id || "").toLowerCase() !== (want.editor_id || "").toLowerCase() || !p.headpart_type || !p.headpart_model) fails.push("picks.json: head part EditorID, type or model missing");
  for (const k of ["csty_178CA4", "glob_000039", "book_1CCFB0"]) if (!((p.confirmed || {})[k])) fails.push(`picks.json: ${k} not confirmed`);
  if ((p.confirmed || {}).glob_000039 && p.confirmed.glob_000039 !== "GameDaysPassed") fails.push("000039 is not GameDaysPassed");
} else if (argv.includes("--build")) {
  part = "BUILD";
  const b = j("build.json");
  const v = b.variants || {};
  const ids = ["apply", "reload", "aged", "aliasv2", "eyes"];
  for (const id of ids) if (!v[id] || v[id].exit !== 0 || !H.test(v[id].sha256 || "")) fails.push(`build.json: variant ${id} not built`);
  if (new Set(ids.map((id) => (v[id] || {}).sha256)).size !== ids.length) fails.push("build.json: variant hashes are not all different");
  if ((txt("build.txt").match(/BUILD OK/g) || []).length < ids.length) fails.push("build.txt: fewer than five BUILD OK");
} else if (argv.includes("--compile")) {
  part = "COMPILE";
  const c = j("compile.json");
  if (c.exit !== 0 || c.release_flag !== false || !H.test(c.pex || "")) fails.push("compile.json: not a clean debug compile");
  if (/-release|-final/i.test(txt("compile.txt").split(/\r?\n/)[0])) fails.push("compile.txt: -release or -final used");
} else if (argv.includes("--deploy")) {
  part = "DEPLOY";
  const c = j("compile.json"), d = j("deploy.json");
  if ((d.files || {})["Scripts/SkTr_Harness012.pex"] !== c.pex) fails.push("deploy.json: the deployed .pex differs from the compiled one");
} else if (argv.includes("--runs")) {
  part = "RUNS";
  const r = j("runs.json").sessions || {}, b = (j("build.json").variants) || {};
  for (const id of opt("--runs-of", "apply,reload,aged,aliasv2").split(",")) {
    const s = r[id];
    if (!s) { fails.push(`runs.json: ${id} not run`); continue; }
    if (s.exit !== 0 || s.outcome !== "DONE_SELF") fails.push(`runs.json: ${id} exit=${s.exit} outcome=${s.outcome}`);
    if (!b[id] || s.variant_sha256 !== b[id].sha256) fails.push(`runs.json: ${id} ran a plugin other than its recorded variant`);
  }
} else { console.error("usage: check-bor-evidence.mjs --picks|--build|--compile|--deploy|--runs [--runs-of ids]"); process.exit(2); }
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: nothing flagged"); process.exit(1); }
  console.log(`${part} CONTROL FLAGGED ${fails[0]}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`${part} EVIDENCE OK`);
