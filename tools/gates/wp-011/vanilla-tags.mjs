#!/usr/bin/env node
// WP-011 (RT-29 "tag syntax read from vanilla TMLM"): reduce the vanilla lookup (scratch, holds game text, never
// committed) to the SHAPES of the text tags vanilla terminal menus use, with counts, and say which shapes our test
// menus use. Only shapes are written (alias and form names become X, numbers N, values *), so no game text is kept.
// usage: node vanilla-tags.mjs --vanilla <vanilla.json> --spec <proto011.yaml> --out <vanilla-tags.json>
//          [--meta <vanilla.json.meta>]   (the lookup's sha256 must equal the meta's, LF-normalized)
// prints VANILLA TAGS OK templateMenus=<n> taggedMenus=<n> shapes=<n> oursSeen=<n>/<n>
// exits 1 (E_NO_TEMPLATES) when vanilla has no template menu, so the run sheet stops and asks. --must-flag
// (positive control): prints TAGS CONTROL FLAGGED E_NO_TEMPLATES only for such a lookup.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const a = process.argv.slice(2);
const opt = (k) => { const i = a.indexOf(k); return i >= 0 && i + 1 < a.length ? a[i + 1] : undefined; };
const vfile = opt("--vanilla"), spec = opt("--spec"), out = opt("--out"), meta = opt("--meta");
if (!vfile || !spec || !out) { console.error("usage: vanilla-tags.mjs --vanilla <json> --spec <yaml> --out <json> [--meta <meta>]"); process.exit(2); }
const raw = fs.readFileSync(vfile, "utf8");
const sha = crypto.createHash("sha256").update(raw.replace(/\r\n/g, "\n")).digest("hex");
if (meta) {
  const m = JSON.parse(fs.readFileSync(meta, "utf8"));
  if (m.sha256 !== sha) { console.error(`E_META: ${vfile} sha256 ${sha} is not the meta's ${m.sha256}`); process.exit(1); }
}
const v = JSON.parse(raw);
if (v.format !== "sktr-wp011-vanilla/1") { console.error("E_FORMAT: not a WP-011 vanilla lookup"); process.exit(1); }
const KEEP = new Set(["Token", "Global", "Alias", "Name", "Value", "BaseName", "ShortName", "DisplayName"]);
const TAG = /<[^<>\r\n]{1,80}>/g;
export function shape(tag) {
  const inner = tag.slice(1, -1).trim();
  const [key, ...val] = inner.split("=");
  const segs = key.split(".").map((s) => (/^\d+$/.test(s) ? "N" : KEEP.has(s) ? s : "X"));
  return `<${segs.join(".")}${val.length ? "=*" : ""}>`;
}
const shapes = new Map();
const bump = (tag, where) => {
  const s = shape(tag);
  const e = shapes.get(s) || { shape: s, count: 0, templateBody: 0, plainBody: 0, templateItem: 0, plainItem: 0 };
  e.count++; e[where]++; shapes.set(s, e);
};
for (const m of v.menus || []) {
  for (const b of m.bodyTexts || []) for (const t of (b.text || "").match(TAG) || []) bump(t, b.template ? "templateBody" : "plainBody");
  for (const it of m.items || []) {
    const tpl = (it.flags || []).includes("TemplateItem");
    for (const t of [...((it.text || "").match(TAG) || []), ...((it.displayText || "").match(TAG) || [])]) bump(t, tpl ? "templateItem" : "plainItem");
  }
}
const ours = [...new Set((fs.readFileSync(spec, "utf8").match(TAG) || []).map(shape))].sort();
const list = [...shapes.values()].sort((x, y) => y.count - x.count || x.shape.localeCompare(y.shape));
const seen = ours.filter((s) => shapes.has(s));
const result = { format: "sktr-wp011-vanilla-tags/1", vanillaSha256: sha, counts: v.counts,
  shapes: list, ours: ours.map((s) => ({ shape: s, inVanilla: shapes.has(s), count: shapes.get(s)?.count || 0 })) };
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
const c = v.counts || {};
if (a.includes("--must-flag")) {
  if (!(c.templateMenus > 0)) { console.log("TAGS CONTROL FLAGGED E_NO_TEMPLATES"); process.exit(0); }
  console.error("FAIL control: a lookup with template menus"); process.exit(1);
}
if (!(c.templateMenus > 0)) { console.error(`E_NO_TEMPLATES: the lookup found no terminal menu with template items or texts (counts ${JSON.stringify(c)})`); process.exit(1); }
console.log(`VANILLA TAGS OK templateMenus=${c.templateMenus} taggedMenus=${c.taggedMenus} shapes=${list.length} oursSeen=${seen.length}/${ours.length}`);
