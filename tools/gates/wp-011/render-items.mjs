#!/usr/bin/env node
// WP-011: the two device items of the test plugin SkTr_Proto_WP011.esm as records-as-code specs. Both are copies of
// vanilla items (records generator kinds Weapon and Ingestible, copyFrom), so their vanilla bases are picked on bor
// from the read-only Mutagen lookup (`SkTrRecords vanilla`, leaf-wp-011.2 A2), never from memory.
// Two steps, both deterministic and windowless:
//   pick   --vanilla <vanilla.json> [--out <picks.json>] [--check]
//          picks one weapon and one aid item by the rules below; prints PICKS OK weapon=<EditorID> aid=<EditorID>.
//          A slot with no candidate fails (E_PICK). --check: the picks file on disk is exactly that pick (the
//          lookup's hash included): PICKS CURRENT.
//   render [--picks <picks.json>] [--template <items-template.json>] [--out <spec.json>] [--check]
//          fills the template's @weapon / @aid slots and writes tests/gates/WP-011/bor/proto/records/proto011-items.json.
//          --check compares with the file on disk: ITEMS RENDER CURRENT.
//   --must-flag (with pick): a lookup with no candidate must be refused (positive control): PICK CONTROL FLAGGED.
// Pick rules (Starfield.esm records only; scripted records are never picked: their scripts are dropped in the copy,
// so a vanilla item that needs its script would be a broken copy):
//   weapon  WEAP, unscripted, EditorID exactly one of WEAPON_PREFER (in order); else the shortest EditorID holding
//           "Cutter"; else the shortest EditorID matching WEAPON_FALLBACK; never one matching ITEM_EXCLUDE
//   aid     ALCH, unscripted, EditorID exactly one of AID_PREFER; else the shortest EditorID holding "MedPack";
//           else the shortest matching AID_FALLBACK; never one matching ITEM_EXCLUDE
// Ties break by EditorID. The name of the pick is recorded when the lookup could read the strings.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const DEF_TEMPLATE = path.join(HERE, "items-template.json");
const DEF_PICKS = path.join(REPO, "tests", "gates", "WP-011", "evidence", "picks.json");
const DEF_OUT = path.join(REPO, "tests", "gates", "WP-011", "bor", "proto", "records", "proto011-items.json");

export const WEAPON_PREFER = ["Cutter", "Cutter_Mining", "WEAP_Cutter"];
export const AID_PREFER = ["MedPack", "Medpack", "Aid_MedPack"];
export const WEAPON_FALLBACK = /(Pistol|Eon|Rattler|Cutter)/i;
export const AID_FALLBACK = /^(Food_|Drink_|Aid_)/i;
export const ITEM_EXCLUDE = /(Test|Debug|Dummy|Unused|Template|DELETED|NPC|Creature|Robot|Turret|Ship|Unique|Legendary|Quest|_MQ|_SQ|_LC|_UC|_FC|_RI|_CF|Grenade|Mine|Throw)/i;

function args() {
  const a = process.argv.slice(2);
  const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 && i + 1 < a.length ? a[i + 1] : d; };
  return { cmd: a[0], has: (k) => a.includes(k), opt };
}

const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const shortest = (xs) => xs.slice().sort((a, b) => a.editorId.length - b.editorId.length || (a.editorId < b.editorId ? -1 : a.editorId > b.editorId ? 1 : 0))[0];

export function pickOne(list, prefer, word, fallback) {
  const ok = (list || []).filter((r) => r && typeof r.editorId === "string" && /^[0-9A-F]{6}:Starfield\.esm$/i.test(r.formKey || "")
    && r.scripted !== true && !ITEM_EXCLUDE.test(r.editorId));
  for (const p of prefer) {
    const hit = ok.find((r) => r.editorId === p);
    if (hit) return { ...hit, rule: `prefer ${p}` };
  }
  const w = ok.filter((r) => r.editorId.toLowerCase().includes(word.toLowerCase()));
  if (w.length) return { ...shortest(w), rule: `holds ${word}` };
  const f = ok.filter((r) => fallback.test(r.editorId));
  if (f.length) return { ...shortest(f), rule: `fallback ${fallback.source}` };
  return null;
}

export function pick(vanillaText) {
  const v = JSON.parse(vanillaText);
  if (v.format !== "sktr-wp011-vanilla/1") throw new Error(`E_PICK: not a WP-011 vanilla lookup (format ${v.format})`);
  const weapon = pickOne(v.weapons, WEAPON_PREFER, "Cutter", WEAPON_FALLBACK);
  const aid = pickOne(v.ingestibles, AID_PREFER, "MedPack", AID_FALLBACK);
  const missing = [!weapon && "weapon", !aid && "aid"].filter(Boolean);
  if (missing.length) throw new Error(`E_PICK: no candidate for ${missing.join(", ")} (weapons=${(v.weapons || []).length} ingestibles=${(v.ingestibles || []).length})`);
  const slot = (r) => ({ formKey: r.formKey.toUpperCase().replace(/STARFIELD\.ESM$/, "Starfield.esm"), editorId: r.editorId, name: r.name ?? null, rule: r.rule });
  return { format: "sktr-wp011-picks/1", note: "Made by tools/gates/wp-011/render-items.mjs pick from the read-only vanilla lookup; do not edit by hand.",
    vanillaSha256: sha(Buffer.from(vanillaText.replace(/\r\n/g, "\n"), "utf8")), weapon: slot(weapon), aid: slot(aid) };
}

export function render(templateText, picksText) {
  const t = JSON.parse(templateText);
  const p = JSON.parse(picksText);
  if (p.format !== "sktr-wp011-picks/1") throw new Error(`E_RENDER: not a WP-011 picks file (format ${p.format})`);
  const slots = { "@weapon": p.weapon && p.weapon.formKey, "@aid": p.aid && p.aid.formKey };
  const records = t.records.map((r) => {
    const out = { ...r };
    if (typeof out.copyFrom === "string" && out.copyFrom.startsWith("@")) {
      const v = slots[out.copyFrom];
      if (!v) throw new Error(`E_RENDER: slot ${out.copyFrom} has no pick`);
      const src = out.copyFrom === "@weapon" ? p.weapon : p.aid;
      out.notes = `${out.notes} Copy of ${src.editorId} (${src.rule}).`;
      out.copyFrom = v;
    }
    return out;
  });
  const spec = { notes: `${t.notes} Rendered from picks ${sha(Buffer.from(picksText.replace(/\r\n/g, "\n"), "utf8")).slice(0, 16)}.`, records };
  return JSON.stringify(spec, null, 1) + "\n";
}

function main() {
  const { cmd, has, opt } = args();
  try {
    if (cmd === "pick") {
      const vanilla = opt("--vanilla");
      if (!vanilla) throw new Error("usage: pick --vanilla <vanilla.json> [--out picks.json] [--check] [--must-flag]");
      const text = fs.readFileSync(vanilla, "utf8");
      if (has("--must-flag")) {
        try { pick(text); } catch (e) {
          if (String(e.message).startsWith("E_PICK")) { console.log(`PICK CONTROL FLAGGED ${e.message}`); return 0; }
          throw e;
        }
        console.error("FAIL control: a lookup with no candidate was picked from");
        return 1;
      }
      const picks = pick(text);
      const out = opt("--out", DEF_PICKS);
      const body = JSON.stringify(picks, null, 1) + "\n";
      if (has("--check")) {
        const disk = fs.existsSync(out) ? fs.readFileSync(out, "utf8").replace(/\r\n/g, "\n") : "";
        if (disk !== body) { console.error(`FAIL ${path.relative(REPO, out)} is not the pick of ${vanilla}`); return 1; }
        console.log(`PICKS CURRENT weapon=${picks.weapon.editorId} aid=${picks.aid.editorId}`);
        return 0;
      }
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, body);
      console.log(`PICKS OK weapon=${picks.weapon.editorId} (${picks.weapon.formKey}, ${picks.weapon.rule}) aid=${picks.aid.editorId} (${picks.aid.formKey}, ${picks.aid.rule})`);
      return 0;
    }
    if (cmd === "render") {
      const tpl = fs.readFileSync(opt("--template", DEF_TEMPLATE), "utf8");
      const picks = fs.readFileSync(opt("--picks", DEF_PICKS), "utf8");
      const out = opt("--out", DEF_OUT);
      const body = render(tpl, picks);
      if (has("--check")) {
        const disk = fs.existsSync(out) ? fs.readFileSync(out, "utf8").replace(/\r\n/g, "\n") : "";
        if (disk !== body) { console.error(`FAIL ${path.relative(REPO, out)} is not the render of the picks`); return 1; }
        console.log("ITEMS RENDER CURRENT");
        return 0;
      }
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, body);
      console.log(`RENDER OK ${path.relative(REPO, out).split(path.sep).join("/")}`);
      return 0;
    }
    console.error("usage: render-items.mjs pick|render ...");
    return 2;
  } catch (e) {
    console.error(`FAIL ${e.message}`);
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
