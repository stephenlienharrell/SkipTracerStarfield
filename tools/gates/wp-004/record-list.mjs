#!/usr/bin/env node
// leaf-wp-004.1 (WP-004 acceptance, pre-build review H2 and final audit P-07, RT-29, M24-34): the round-trip record
// list for the throwaway plugin SkTr_Proto_WP004, generated from the F-blocks of plan/01 (snapshot written by
// fblocks.mjs), never typed by hand.
//
// Every record type below has search terms. A type is on the list when at least one F-block mentions it; the list
// names those F-blocks, whether the records generator (tools/records) writes the type and with which spec kind, or,
// when it does not, the route from tools/records/schema/unsupported.json or "no generator kind". TMLM is marked as
// the known SF1Edit 4.1.5s gap (MASTER-PLAN section 2.11: TMLM parse errors; reviewed from a CK export or the
// generator's own readback). A custom hab row is conditional on WP-089 (M24-34).
//
// A type the WP-004 block names (its H2 list, snapshot tests/gates/WP-004/snapshots/wp-004-block.md) but no F-block
// mentions is listed too, marked fBlockGap (a plan finding, not a silent addition).
//   --write <list.json> [--snapshot <md>] [--block <md>]   regenerate the list from the snapshots
//   --check <list.json> [--snapshot <md>] [--block <md>] [--proto-config <json>] [--must-flag CODE]
//       the given list equals a fresh generation (E_STALE_LIST); every type the WP-004 block names is on it with at
//       least one F-block (E_REQUIRED_MISSING); TMLM carries the SF1Edit gap (E_TMLM_GAP); the custom hab row is
//       there and conditional (E_HAB); every gap has a route (E_GAP_NO_ROUTE); the proto plugin's plan (built by
//       tools/records/sktr_records.py from tests/gates/WP-004/proto) holds at least one record of every kind the
//       list marks "generator" (E_PROTO_MISSING) and no kind the list does not name (E_PROTO_UNLISTED).
//   Prints RECORD LIST WRITTEN types=<n> or RECORD LIST OK types=<n> generator=<n> gaps=<n>.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, fromRoot, tmpDir, rmTree, REPO_ROOT, python } from "./lib.mjs";
import { blocks } from "./fblocks.mjs";

const DEFAULT_SNAPSHOT = "tests/gates/WP-004/snapshots/plan01-fblocks.md";
const DEFAULT_BLOCK = "tests/gates/WP-004/snapshots/wp-004-block.md";
const DEFAULT_PROTO = "tests/gates/WP-004/proto/records.config.json";
const UNSUPPORTED = "tools/records/schema/unsupported.json";

// Words that make "package" mean a release, work or voice package rather than an AI package.
const NOT_AI_PACKAGE = /\b(?:nexus|release|the|a|an|voice|record|verify|build|m[0-4]|its|each|every|this|that|work|gate-check|story|layer|tagged|whole)\s+packages?\b|\bpackages?\s+(?:lint|layout|folder|manifest|zip|adds|that|is|owns)\b/gi;

// type: signature or feature id; gen: tools/records spec kinds that write it; gap: unsupported.json id (route) or text.
export const TYPES = [
  { type: "QUST", name: "quest (stages, VMAD, aliases)", terms: [/\bquests?\b/i, /\bQUST\b/], gen: ["Quest"] },
  { type: "SCEN", name: "scene", terms: [/\bscenes?\b/i, /\bSCEN\b/], gap: "scenes" },
  { type: "DIAL", name: "dialogue topic", terms: [/\bdialogue\b/i, /\btopics?\b/i, /\bDIAL\b/], gen: ["DialogTopic"] },
  { type: "INFO", name: "dialogue response (INFO)", terms: [/\bINFOs?\b/, /\bvoiced lines?\b/i], gen: ["DialogResponses"] },
  { type: "DLBR", name: "dialogue branch", terms: [/\bbranch(?:es)?\b/i, /\bDLBR\b/, /\bplayer topics?\b/i], gap: "dialog-branches" },
  { type: "TERM", name: "terminal", terms: [/\bterminals?\b/i, /\bTERM\b/], gen: ["Terminal"] },
  { type: "TMLM", name: "terminal menu", terms: [/\bterminals?\b/i, /\bTMLM\b/], gen: ["TerminalMenu"], sf1editGap: "SF1Edit 4.1.5s cannot parse TMLM (MASTER-PLAN section 2.11, final audit RT-29): the round trip compares TMLM through the generator's Mutagen readback and the Spriggit YAML, and SF1Edit dumps mark it BODY = <skipped>" },
  { type: "MESG", name: "message", terms: [/\bmessages?\b/i, /\bMESG\b/], gen: ["Message"] },
  { type: "GLOB", name: "global", terms: [/\bglobals?\b/i, /\bGLOB\b/, /\bSkTr_G_/], gen: ["Global"] },
  { type: "KYWD", name: "keyword", terms: [/\bkeywords?\b/i, /\bKYWD\b/], gen: ["Keyword"] },
  { type: "FACT", name: "faction", terms: [/\bfactions?\b/i, /\bFACT\b/], gen: ["Faction"] },
  { type: "NPC_", name: "NPC (templated)", terms: [/\bNPCs?\b/, /\bNPC_\b/, /\bactors?\b/i], gen: ["Npc"] },
  { type: "FACEGEN", name: "NPC with FaceGen (face morphs, head parts, baked FaceGen)", terms: [/FaceGen/i], gap: "facegen" },
  { type: "SPEL", name: "spell or ability", terms: [/\bspells?\b/i, /\babilit(?:y|ies)\b/i, /\bSPEL\b/], gap: "no generator kind" },
  { type: "MGEF", name: "magic effect", terms: [/\bmagic effects?\b/i, /\bMGEF\b/], gap: "no generator kind" },
  { type: "PERK", name: "perk", terms: [/\bperks?\b/i, /\bPERK\b/], gap: "no generator kind" },
  { type: "AVIF", name: "actor value", terms: [/\bactor values?\b/i, /\bAVIF\b/, /\bSkTr_AV_/], gap: "no generator kind" },
  { type: "PACK", name: "AI package", terms: [/\bPACK\b/, "ai-package"], gap: "packages" },
  { type: "SMQN", name: "Story Manager quest node", terms: [/\bStory Manager\b/i, /\bSMQN\b/], gap: "story-manager" },
  { type: "SMBN", name: "Story Manager branch node", terms: [/\bStory Manager\b/i, /\bSMBN\b/], gap: "story-manager" },
  { type: "SMEN", name: "Story Manager event node", terms: [/\bStory Manager\b/i, /\bSMEN\b/], gap: "story-manager" },
  { type: "LVLN", name: "leveled NPC list", terms: [/\bleveled (?:NPC|actor)s?\b/i, /\bLVLN\b/], gap: "leveled-npcs" },
  { type: "LVLI", name: "leveled item list", terms: [/\bleveled (?:item|loot)s?\b/i, /\bloot lists?\b/i, /\bLVLI\b/], gap: "no generator kind" },
  { type: "BOOK", name: "book, slate or note", terms: [/\bbooks?\b/i, /\bslates?\b/i, /\bdossiers?\b/i, /\bBOOK\b/], gap: "no generator kind" },
  { type: "ARMO", name: "armour and apparel", terms: [/\barmou?rs?\b/i, /\bapparel\b/i, /\bhelmets?\b/i, /\bspacesuits?\b/i, /\bARMO\b/], gap: "no generator kind" },
  { type: "OTFT", name: "outfit", terms: [/\boutfits?\b/i, /\bOTFT\b/], gap: "no generator kind" },
  { type: "WEAP", name: "weapon", terms: [/\bweapons?\b/i, /\bWEAP\b/], gap: "no generator kind" },
  { type: "OMOD", name: "object modification", terms: [/\bOMODs?\b/, /\b(?:weapon|armou?r|ship) mods?\b/i, /\bmodifications?\b/i], gap: "no generator kind" },
  { type: "COBJ", name: "constructible object (recipe)", terms: [/\bCOBJ\b/, /\brecipes?\b/i, /\bcraft(?:ing|ed|able)?\b/i, /\bconstructible\b/i], gap: "no generator kind" },
  { type: "MISC", name: "misc item", terms: [/\bMISC\b/, /\bmisc items?\b/i], gap: "no generator kind" },
  { type: "ALCH", name: "aid item (consumable)", terms: [/\bALCH\b/, /\bconsumables?\b/i, /\baid items?\b/i], gap: "no generator kind" },
  { type: "CONT", name: "container", terms: [/\bCONT\b/, /\bcontainers?\b/i, /\bchests?\b/i], gap: "no generator kind" },
  { type: "ACTI", name: "activator", terms: [/\bactivators?\b/i, /\bACTI\b/], gap: "no generator kind" },
  { type: "FLST", name: "form list", terms: [/\bform ?lists?\b/i, /\bFLST\b/], gap: "no generator kind" },
  { type: "VTYP", name: "voice type", terms: [/\bvoice types?\b/i, /\bVTYP\b/], gap: "no generator kind" },
  { type: "LCTN", name: "location", terms: [/\blocations?\b/i, /\bLCTN\b/], gap: "no generator kind" },
  { type: "CELL", name: "cell (interior)", terms: [/\bcells?\b/i, /\binteriors?\b/i, /\bCELL\b/], gap: "E_PLACED_REF: cells and placed references are rejected by the generator (D26); a CK step" },
  { type: "NAVM", name: "navmesh", terms: [/\bnavmesh/i, /\bNAVM\b/], gap: "navmesh" },
  { type: "REFR", name: "placed reference (objects, markers)", terms: [/\bplaced (?:refs?|references?|objects?|markers?)\b/i, /\bREFR\b/, /\bmarkers?\b/i], gap: "E_PLACED_REF: cells and placed references are rejected by the generator (D26); a CK step" },
  { type: "ACHR", name: "placed actor (named hunters in the holding cell)", terms: [/\bCK-placed\b/i, /\bplaced actors?\b/i, /\bACHR\b/], gap: "E_PLACED_REF: cells and placed references are rejected by the generator (D26); a CK step" },
  { type: "GBFM", name: "ship (generic base form)", terms: [/\bGBFM\b/, /\bships?\b/i], gap: "no generator kind (ship records are outside the generator, tools/records/README.md)" },
  { type: "PKIN", name: "pack-in", terms: [/\bPKIN\b/, /\bpack-?ins?\b/i], gap: "no generator kind" },
  { type: "BLUEPRINTSHIPS", name: "BlueprintShips companion plugin record (ship design)", terms: [/BlueprintShips/], gap: "no generator kind; WP-015 decides whether a companion plugin is needed at all (MASTER-PLAN section 2.3)" },
  { type: "HAB", name: "custom hab module (only if WP-089 uses one)", terms: [/\bcustom hab\b/i, /\bhab modules?\b/i], conditional: "WP-089: added to the proto list only if docs/parts/WP-089/ship-interiors.md picks a custom hab for a boardable story ship (final audit M24-34)", gap: "no generator kind" },
];

// The WP-004 block names these (H2 list and the P-07 additions); each must be found in the F-blocks.
export const REQUIRED = ["QUST", "SCEN", "DIAL", "INFO", "TERM", "TMLM", "MESG", "GLOB", "SPEL", "PERK", "NPC_", "FACEGEN",
  "OMOD", "GBFM", "PKIN", "CELL", "NAVM", "COBJ", "BLUEPRINTSHIPS", "SMQN", "SMBN", "SMEN", "PACK", "BOOK", "ARMO", "WEAP",
  "FACT", "KYWD", "AVIF", "REFR", "HAB"];

function aiPackage(text) {
  const stripped = text.replace(NOT_AI_PACKAGE, " ");
  return /\bpackages?\b/i.test(stripped);
}

function matches(term, text) {
  return term === "ai-package" ? aiPackage(text) : term.test(text);
}

export function generate(snapshotText, blockText) {
  const unsupported = JSON.parse(readFileSync(fromRoot(UNSUPPORTED), "utf8")).items;
  const routes = Object.fromEntries(unsupported.map((u) => [u.id, u.route]));
  const fb = blocks(snapshotText);
  const types = [];
  for (const t of TYPES) {
    const found = fb.filter((b) => t.terms.some((term) => matches(term, b.title + "\n" + b.text))).map((b) => b.id);
    const inBlock = t.terms.some((term) => matches(term, blockText));
    if (!found.length && !inBlock) continue;
    const row = { type: t.type, name: t.name, fBlocks: found, wp004Block: inBlock, required: REQUIRED.includes(t.type) };
    if (!found.length) row.fBlockGap = "named by the WP-004 block only; no F-block of plan/01 mentions it (docs/parts/WP-004/plan-edits.md)";
    if (t.gen) { row.status = "generator"; row.kinds = t.gen; }
    else {
      row.status = t.conditional ? "conditional" : "gap";
      row.route = routes[t.gap] ? `${t.gap}: ${routes[t.gap]}` : t.gap;
    }
    if (t.conditional) row.condition = t.conditional;
    if (t.sf1editGap) row.sf1editGap = t.sf1editGap;
    types.push(row);
  }
  return {
    format: "sktr-wp004-record-list/1",
    note: "Generated by tools/gates/wp-004/record-list.mjs from the plan/01 F-block snapshot; do not edit by hand.",
    snapshot: DEFAULT_SNAPSHOT,
    snapshotSha256: createHash("sha256").update(snapshotText).digest("hex"),
    block: DEFAULT_BLOCK,
    blockSha256: createHash("sha256").update(blockText).digest("hex"),
    types,
  };
}

export const text = (list) => JSON.stringify(list, null, 1) + "\n";

function protoKinds(configPath) {
  const d = tmpDir("sktr-wp004-proto-");
  try {
    const py = python();
    const out = path.join(d, "plan.json");
    const r = spawnSync(py[0], [...py.slice(1), path.join(REPO_ROOT, "tools", "records", "sktr_records.py"), "--config", fromRoot(configPath),
      "plan", "--frozen", "--no-lock-write", "--out", out], { cwd: REPO_ROOT, encoding: "utf8" });
    if (r.status !== 0) return { error: ((r.stdout || "") + (r.stderr || "") || String(r.error)).trim() };
    const plan = JSON.parse(readFileSync(out, "utf8"));
    const kinds = {};
    for (const rec of plan.records) kinds[rec.kind] = (kinds[rec.kind] || 0) + 1;
    return { kinds, masters: plan.masters };
  } finally { rmTree(d); }
}

export function check(list, fresh, proto) {
  const errs = [];
  if (text(list) !== text(fresh)) errs.push("E_STALE_LIST: the list differs from a fresh generation (rerun --write)");
  const by = Object.fromEntries((list.types || []).map((t) => [t.type, t]));
  for (const r of REQUIRED) {
    if (!by[r] || !((by[r].fBlocks || []).length || by[r].wp004Block)) errs.push(`E_REQUIRED_MISSING: ${r} is not on the list with an F-block or the WP-004 block as its source`);
    else if (!(by[r].fBlocks || []).length && !by[r].fBlockGap) errs.push(`E_REQUIRED_MISSING: ${r} has no F-block and no fBlockGap note`);
  }
  if (!by.TMLM || !by.TMLM.sf1editGap) errs.push("E_TMLM_GAP: TMLM is not marked as the SF1Edit gap");
  if (!by.HAB || by.HAB.status !== "conditional" || !by.HAB.condition) errs.push("E_HAB: the custom hab row is missing or not conditional on WP-089");
  for (const t of list.types || []) {
    if (t.status !== "generator" && !String(t.route || "").trim()) errs.push(`E_GAP_NO_ROUTE: ${t.type}`);
  }
  if (proto.error) errs.push(`E_PROTO_PLAN: ${proto.error.split("\n")[0]}`);
  else {
    const listed = new Set((list.types || []).flatMap((t) => t.kinds || []));
    for (const t of list.types || []) {
      if (t.status !== "generator") continue;
      for (const k of t.kinds) if (!proto.kinds[k]) errs.push(`E_PROTO_MISSING: ${t.type} (${k}) has no record in the proto plugin`);
    }
    for (const k of Object.keys(proto.kinds)) if (!listed.has(k)) errs.push(`E_PROTO_UNLISTED: proto kind ${k} is not on the list`);
    if ((proto.masters || []).join(",") !== "Starfield.esm,SFBGS003.esm") errs.push(`E_PROTO_MASTERS: proto masters ${(proto.masters || []).join(",")}`);
  }
  return errs;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const { flags } = parseArgs(process.argv.slice(2), ["--write", "--check", "--snapshot", "--block", "--proto-config", "--must-flag"]);
  const snap = readFileSync(fromRoot(flags["--snapshot"] || DEFAULT_SNAPSHOT), "utf8").replace(/\r\n/g, "\n");
  const block = readFileSync(fromRoot(flags["--block"] || DEFAULT_BLOCK), "utf8").replace(/\r\n/g, "\n");
  const fresh = generate(snap, block);
  if (flags["--write"]) {
    writeFileSync(fromRoot(flags["--write"]), text(fresh), "utf8");
    console.log(`RECORD LIST WRITTEN types=${fresh.types.length}`);
  } else if (flags["--check"]) {
    const list = JSON.parse(readFileSync(fromRoot(flags["--check"]), "utf8"));
    const errs = check(list, fresh, protoKinds(flags["--proto-config"] || DEFAULT_PROTO));
    const must = flags["--must-flag"];
    if (must) {
      if (errs.some((e) => e.startsWith(must + ":"))) { console.log(`CONTROL FLAGGED ${must}`); }
      else { console.log(`control did not raise ${must}; findings: ${errs.join(" | ") || "none"}`); process.exitCode = 1; }
    } else if (errs.length) { for (const e of errs) console.log(e); process.exitCode = 1; }
    else {
      const g = list.types.filter((t) => t.status === "generator").length;
      console.log(`RECORD LIST OK types=${list.types.length} generator=${g} gaps=${list.types.length - g}`);
    }
  } else {
    console.error("usage: record-list.mjs --write <list.json> | --check <list.json> [--snapshot <md>] [--proto-config <json>] [--must-flag CODE]");
    process.exitCode = 2;
  }
}
