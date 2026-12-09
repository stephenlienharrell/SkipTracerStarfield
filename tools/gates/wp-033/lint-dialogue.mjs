#!/usr/bin/env node
// leaf-wp-033.1 patent and canon lints (D139, D24, D61, D138, D135; F-78 b), over every line of story/dialogue/
// (voiced rows, player choices, prop texts, broker.md) and the minor hunters' picked lines; the Marrick rule also
// reads the texts he writes in story/content/ (his last-message slate and tip-off cards, closing-beats.md; his
// personal logs, dossiers.md). Read only.
//
//   --rule names     D139: no hunter's line names another hunter. A hunter's line is a voiced line of that hunter
//                    or a prop text in that hunter's part of a file. Names: the ten named hunters' name tokens
//                    (tools/dialogue/lib/model.mjs NAMED_HUNTERS) and each minor's first name, surname and codename
//                    (story/content/minor-hunters.md), matched as whole words, case-sensitive. Reviewed false
//                    positives (an ordinary word that equals a codename) are listed with a reason in
//                    tools/gates/wp-033/d139-allow.json and printed.
//   --rule marrick   D139, D138: no line of Marrick's refers to the Hollow Wake contract, its targets or its
//                    outcome (contract, bounty, board, warrant, target, Trackers, Alliance, my crew/men/people,
//                    revenge, payback, avenge, killed).
//   --rule broker    D135: no line uses a gendered pronoun for the Broker (a sentence that names the Broker, or the
//                    sentence after it, holds he/him/his/she/her...), and no Broker text states a gender of its
//                    own (I'm a man, sir, madam...). Other characters' text about other people is not affected.
//
//   --story <dir>    lint another story tree (a fixture); --allow-missing lets a fixture leave files out.
//   --no-allow       ignore the reviewed allow lists (d139-allow.json, d135-allow.json); the controls use it.
//   --must-flag k1,k2 [--must-pass k3]   positive control: print CONTROL FLAGGED <RULE> only if every k is flagged.
import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { finish, run, argValue, resolveDirs, mustFlagList, mustPassList, controlResult, fromRoot, readText } from "./lib.mjs";
import { parseDialogue, parseMinors, parseBroker } from "../../dialogue/lib/story.mjs";
import { NAMED_HUNTERS, VOICED_KINDS } from "../../dialogue/lib/model.mjs";

const HUNTER_FILES = new Set(["patience-varrick.md", "tally-brask.md", "plumb-and-mags.md", "marrick.md", "merriday.md", "boss-hunters.md"]);

// Owner of a row: the hunter whose line it is, or null when it is not a hunter's line.
function hunterOwner(r) {
  if (r.minor) return "MIN:" + r.minor.name;
  if (r.file === "broker.md") return /^Brask/.test(r.speaker) ? "Brask" : null;
  if (r.file.startsWith("content:")) return r.owner;
  if (!HUNTER_FILES.has(r.file)) return null;
  if (VOICED_KINDS.has(r.kind)) return Object.prototype.hasOwnProperty.call(NAMED_HUNTERS, r.speaker) ? r.speaker : null;
  if (r.kind === "TEXT") {
    const m = /^TEXT_([A-Za-z]+)_/.exec(r.key);
    return m && Object.prototype.hasOwnProperty.call(NAMED_HUNTERS, m[1]) ? m[1] : null;
  }
  return null; // player choices are the player's words
}

// Marrick's own texts in story/content/ (not in the index; linted by the marrick and names rules).
export function marrickContent(contentDir, allowMissing) {
  const out = [];
  const take = (file, startRe, pick) => {
    const abs = path.join(contentDir, file);
    if (!existsSync(abs)) {
      if (allowMissing) return;
      throw new Error("missing " + abs);
    }
    const lines = readFileSync(abs, "utf8").split(/\r?\n/);
    let inside = false;
    let n = 0;
    lines.forEach((l, i) => {
      if (/^#{2,3} /.test(l)) inside = startRe.test(l);
      if (!inside) return;
      for (const text of pick(l)) {
        n++;
        out.push({ file: "content:" + file, ln: i + 1, key: "CONTENT_Marrick_" + file.replace(/\.md$/, "").replace(/\W/g, "") + "_" + n, kind: "TEXT", speaker: "Marrick", owner: "Marrick", text });
      }
    });
  };
  // closing-beats.md: the last-message slate (blockquote) and the tip-off card drafts (backticks on the Card text line)
  take("closing-beats.md", /^### Joss Marrick/, (l) => {
    if (/^\s*>\s*/.test(l)) return [l.replace(/^\s*>\s*/, "").replace(/^\*|\*$/g, "")];
    if (/\*\*Card text/.test(l)) return [...l.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    return [];
  });
  // dossiers.md: his personal logs (his books, after a buy-off, his ship)
  take("dossiers.md", /^### Joss Marrick/, (l) => (/^- \*\(/.test(l) ? [...l.matchAll(/`([^`]+)`/g)].map((m) => m[1]) : []));
  return out;
}

const MARRICK_CONTRACT = /\b(contracts?|bount(y|ies)|board|warrants?|targets?|Trackers?|Alliance|revenge|payback|avenge[ds]?|killed|my (crews?|men|people|boys|brothers|sisters))\b/i;
const PRONOUN = /\b(he|him|his|himself|she|her|hers|herself)\b/i;
const BROKER_WORD = /\bbroker\b/i;
const SELF_GENDER = [
  /\b(I'm|I am|I was|as an?|myself,? an?)\s+(?:\w+\s+){0,2}?(man|woman|gentleman|lady|guy|gal|girl|boy|mother|father|husband|wife|son|daughter|brother|sister)\b/i,
  /\b(Mr|Mrs|Ms|Miss|Sir|Madam|Ma'am|Mister|Lady|Lord)\b\.?/,
];

function sentences(text) {
  return String(text)
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// Reviewed false positives: [{key, token, reason}]. An entry whose hit no longer exists is an error.
function loadAllow(name) {
  const file = fromRoot("tools", "gates", "wp-033", name);
  if (!existsSync(file)) return [];
  const list = JSON.parse(readText(file));
  for (const a of list) if (!a.key || !a.token || !a.reason) throw new Error(name + " entry needs key, token and reason: " + JSON.stringify(a));
  return list;
}

function staleAllow(allow, hits, name, flagged) {
  for (const a of allow) if (!hits.some((h) => h.startsWith(a.key + " '" + a.token + "'"))) flagged.push({ key: a.key, why: name + " entry for '" + a.token + "' matches nothing (remove it)" });
}

// --no-allow: ignore the allow lists (the controls run this way, so an allow entry cannot hide a planted fault)
function allowFor(argv, name) {
  return argv.includes("--no-allow") ? [] : loadAllow(name);
}

run(async () => {
  const argv = process.argv.slice(2);
  const name = argValue(argv, "--rule", "");
  const dirs = resolveDirs(argv);
  const allowMissing = argv.includes("--allow-missing");
  const dlg = parseDialogue(dirs.dialogue, { allowMissing });
  const minors = parseMinors(dirs.content, { allowMissing });
  const broker = parseBroker(dirs.dialogue, { allowMissing });
  const content = marrickContent(dirs.content, allowMissing);
  const rows = [...dlg.rows, ...minors.rows, ...broker, ...content];
  const flagged = [];
  const notes = [];

  if (name === "names") {
    // name token -> hunter
    const tokens = new Map();
    for (const [who, list] of Object.entries(NAMED_HUNTERS)) for (const t of list) tokens.set(t, who);
    for (const h of minors.hunters) {
      for (const t of h.name.split(/\s+/)) tokens.set(t, "MIN:" + h.name);
      if (h.codename) tokens.set(h.codename, "MIN:" + h.name);
    }
    const esc = [...tokens.keys()].sort((a, b) => b.length - a.length).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const re = new RegExp("(?<![A-Za-z'])(" + esc.join("|") + ")(?![A-Za-z])", "g");
    const allow = allowFor(argv, "d139-allow.json");
    let checked = 0;
    const allowedHits = [];
    for (const r of rows) {
      const owner = hunterOwner(r);
      if (!owner) continue;
      checked++;
      for (const m of String(r.text).matchAll(re)) {
        const who = tokens.get(m[1]);
        if (who === owner) continue;
        const a = allow.find((x) => x.key === r.key && x.token === m[1]);
        if (a) {
          allowedHits.push(r.key + " '" + m[1] + "' (" + a.reason + ")");
          continue;
        }
        flagged.push({ key: r.key, why: owner + "'s line names " + who + " ('" + m[1] + "'): \"" + r.text + "\"" });
      }
    }
    // a stale allow entry (the hit no longer exists) is an error, so the list cannot grow quietly
    staleAllow(allow, allowedHits, "d139-allow.json", flagged);
    notes.push("hunter lines checked: " + checked + "; name tokens: " + tokens.size + "; reviewed allow-list hits: " + allowedHits.length);
    for (const h of allowedHits) notes.push("  allowed: " + h);
  } else if (name === "marrick") {
    let checked = 0;
    for (const r of rows) {
      const isMarrick = (r.file === "marrick.md" && (r.speaker === "Marrick" || /^TEXT_Marrick_/.test(r.key))) || r.owner === "Marrick";
      if (!isMarrick) continue;
      checked++;
      const m = MARRICK_CONTRACT.exec(r.text);
      if (m) flagged.push({ key: r.key, why: "Marrick's line uses '" + m[1] + "' (Hollow Wake contract, D138, D139): \"" + r.text + "\"" });
    }
    if (!checked) flagged.push({ key: "(none)", why: "no Marrick line found to lint" });
    notes.push("Marrick lines checked: " + checked + " (incl. " + content.length + " texts from story/content/)");
  } else if (name === "broker") {
    let checked = 0;
    const allow = allowFor(argv, "d135-allow.json");
    const allowedHits = [];
    for (const r of rows) {
      checked++;
      const ss = sentences(r.text);
      ss.forEach((s, i) => {
        if (!BROKER_WORD.test(s)) return;
        for (const m of s.matchAll(new RegExp(PRONOUN.source, "gi"))) {
          const a = allow.find((x) => x.key === r.key && x.token === m[1]);
          if (a) {
            allowedHits.push(r.key + " '" + m[1] + "' (" + a.reason + ")");
            continue;
          }
          flagged.push({ key: r.key, why: "a gendered pronoun ('" + m[1] + "') in a sentence that names the Broker: \"" + s + "\"" });
        }
        const next = ss[i + 1];
        if (next && /^\W*(he|him|his|she|her)\b/i.test(next)) flagged.push({ key: r.key, why: "the sentence after one that names the Broker opens with a gendered pronoun: \"" + next + "\"" });
      });
      if (r.speaker === "Broker") for (const re of SELF_GENDER) {
        const m = re.exec(r.text);
        if (m) flagged.push({ key: r.key, why: "the Broker's own text states or implies a gender ('" + m[0] + "')" });
      }
    }
    staleAllow(allow, allowedHits, "d135-allow.json", flagged);
    notes.push("lines checked: " + checked + " (Broker texts: " + rows.filter((r) => r.speaker === "Broker").length + "); reviewed allow-list hits: " + allowedHits.length);
    for (const h of [...new Set(allowedHits)]) notes.push("  allowed: " + h);
  } else throw new Error("--rule must be names, marrick or broker");

  const mustFlag = mustFlagList(argv);
  if (mustFlag) {
    for (const f of flagged) console.log("flagged " + f.key + ": " + f.why);
    finish(controlResult(flagged.map((f) => f.key), mustFlag, mustPassList(argv)), "CONTROL FLAGGED " + name.toUpperCase(), notes);
    return;
  }
  finish(flagged.map((f) => f.key + ": " + f.why), { names: "D139 NAMES CLEAN", marrick: "D139 MARRICK CLEAN", broker: "D135 BROKER CLEAN" }[name], notes);
});
