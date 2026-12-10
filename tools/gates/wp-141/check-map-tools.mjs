// leaf-wp-141.2:G17. Integration with leaf 141.1: every repo file the GUI-step map names (in any table cell of
// parts A-D) exists where the repo keeps it, and every new user-facing tool of leaf 141.2 is named by at least one
// row whose Route cell is not "screen". Resolution: sktr_*.py/.ps1 and text_lint.py -> tools/pc/; SkTr_*.psc ->
// tools/pc/harness/; SkTr_*.pas -> tools/pc/xedit/; build.ps1 -> tools/; *.mjs -> anywhere under tools/gates/.
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, readText, run, splitRow } from "./lib.mjs";

// The user-facing tools; SkTr_HarnessCase.psc is the base every case extends and sktr_capture_window.ps1 is the
// helper sktr_shot.py --window calls, so they need no row of their own (they still must exist when named).
const NEW_TOOLS = ["sktr_game", "sktr_mo2", "sktr_wwise", "sktr_shot", "sktr_uia", "SkTr_HarnessSmoke"];
const REF = /\b(sktr_[a-z0-9_]+\.(?:py|ps1)|text_lint\.py|SkTr_\w+\.(?:psc|pas)|build\.ps1|[a-z0-9-]+\.mjs)\b/g;

function gateScripts() {
  const out = new Set();
  const walk = (d) => { for (const n of readdirSync(d)) { const p = path.join(d, n); if (statSync(p).isDirectory()) walk(p); else out.add(n); } };
  walk(path.join(REPO_ROOT, "tools", "gates"));
  return out;
}

function where(ref, mjs) {
  if (ref.endsWith(".mjs")) return mjs.has(ref) ? "tools/gates/**/" + ref : null;
  const p = /^sktr_|^text_lint/.test(ref) ? ["tools", "pc", ref] : ref.endsWith(".psc") ? ["tools", "pc", "harness", ref]
    : ref.endsWith(".pas") ? ["tools", "pc", "xedit", ref] : ["tools", ref];
  return existsSync(path.join(REPO_ROOT, ...p)) ? p.join("/") : null;
}

run("MAP TOOLS EXIST", ({ args, flag: raise }) => {
  let bad = 0;
  const flag = (c, m) => { bad++; raise(c, m); };
  const map = path.resolve(REPO_ROOT, args.map || "docs/parts/WP-141/gui-step-map.md");
  const text = readText(map);
  const mjs = gateScripts();
  const named = new Map();
  let header = null, rows = 0;
  for (const line of text.split("\n")) {
    if (!line.startsWith("|")) { header = null; continue; }
    const cells = splitRow(line);
    if (!header) { header = cells.map((c) => c.toLowerCase()); continue; }
    if (/^-+$/.test(cells[0].replace(/[:\s]/g, ""))) continue;
    rows++;
    const ri = header.indexOf("route");
    const route = ri >= 0 ? (cells[ri] || "").toLowerCase() : "";
    for (const m of line.matchAll(REF)) {
      const ref = m[1];
      if (!where(ref, mjs)) flag("E_NO_TOOL", `${cells[0]}: names ${ref}, which is not in the repo`);
      if (route && route !== "screen") named.set(ref.replace(/\.\w+$/, ""), (named.get(ref.replace(/\.\w+$/, "")) || 0) + 1);
    }
  }
  if (rows < 100) flag("E_MAP", `only ${rows} table rows read from ${path.basename(map)}`);
  for (const t of NEW_TOOLS) {
    if (!named.get(t)) flag("E_UNUSED_TOOL", `${t} is named by no text/UIA/mixed row of the map`);
  }
  if (!bad) console.error(`${rows} rows; new tools named: ${NEW_TOOLS.map((t) => `${t} x${named.get(t) || 0}`).join(", ")}`);
});
