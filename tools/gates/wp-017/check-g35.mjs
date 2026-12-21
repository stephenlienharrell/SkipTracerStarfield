#!/usr/bin/env node
// WP-017 G-35 (leaf-wp-017.1 G1/G1c, leaf-wp-017.2 B1): the summary of the poster and board scripts,
// docs/parts/WP-017/g35-poster-scripts.md, is held to the vanilla sources it quotes.
//   (default)  sources = the pinned public mirror in the papyrus-check cache (tools/papyrus-check/.cache/vanilla,
//              node tools/papyrus-check/setup.mjs fetches it): every file of the hash table hashes (LF) as the table
//              says; every "- READ <file>: "<text>"" excerpt line (\" unescaped) is one line of that file once both
//              are trimmed; every section Q1-Q7 has an "Answer:" and at least one READ excerpt or a RECORDS tag; the
//              Q7 RECORDS claim is recomputed from the committed export fixture (last child of MissionBranch_TA is
//              FD000058, of MissionBranch among Starfield.esm + SFBGS003.esm 001941F8).
//              -> "G35 SUMMARY OK files=<n> excerpts=<n> sections=7 lastchild=FD000058,001941F8"
//   --doc <file>      another summary (the control fixture)
//   --sources <dirs>  ;-separated folders to find the files in (bor: the CK's extracted sources from
//                     build.config.json vanillaSourceDirs); a file is looked up by its table path, then by name.
//   --hash-only       only the hash table (bor B1: the installed game's sources are the ones the summary read).
//   --must-flag       control: exit 0 with "G35 CONTROL FLAGGED <n>" only when the doc fails.
//   --controls        positive controls on temp copies of the real summary, one edit each: an invented excerpt
//                     line, a hash digit changed, an Answer line removed, Q7 naming another last child; each must
//                     fail with its own message and the unedited copy must pass.
//                     -> "G35 CONTROLS excerpt=flagged hash=flagged answer=flagged lastchild=flagged clean=pass"
import path from "node:path";
import { existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { readText, fromRoot, opt, has, finish, lf, sha256Lf, walkFiles, loadJson, tmpDir, rmTree, G35_DOC, CHILDREN } from "./lib.mjs";

if (has("--controls")) {
  const real = lf(readText(fromRoot(...G35_DOC.split("/"))));
  const muts = [
    ["excerpt", (t) => t.replace(/^(- READ MissionParentScript\.psc: ")([^"]+)"/m, '$1$2 ; invented"'), /excerpt not a line/],
    ["hash", (t) => t.replace(/(\| `MissionQuestScript\.psc` \| `)([0-9a-f])/, (m, a, c) => a + (c === "0" ? "1" : "0")), /sha256 .* differs/],
    ["answer", (t) => t.replace(/^(## Q3 [^\n]*\n\n)Answer/m, "$1Reply"), /Q3 has no "Answer"/],
    ["lastchild", (t) => t.replace("(001941F8)", "(0019B985)"), /does not name the recomputed/],
    ["clean", (t) => t, null],
  ];
  const d = tmpDir("sktr-wp017-g35-");
  const out = [];
  const fails = [];
  try {
    for (const [id, edit, want] of muts) {
      const t = edit(real);
      if (want && t === real) { fails.push(`${id}: the edit did not apply`); continue; }
      const file = `${d}/${id}.md`;
      writeFileSync(file, t);
      const r = spawnSync(process.execPath, [process.argv[1], "--doc", file], { encoding: "utf8" });
      if (want) {
        const ok = r.status !== 0 && want.test(r.stderr);
        out.push(`${id}=${ok ? "flagged" : "missed"}`);
        if (!ok) fails.push(`${id}: not flagged as expected: ${(r.stdout + r.stderr).trim().slice(0, 200)}`);
      } else {
        out.push(`clean=${r.status === 0 ? "pass" : "flagged"}`);
        if (r.status !== 0) fails.push("the unedited copy fails: " + r.stderr.trim().slice(0, 200));
      }
    }
  } finally { rmTree(d); }
  finish(fails, "G35 CONTROLS " + out.join(" "));
  process.exit();
}

const docFile = path.resolve(opt("--doc", fromRoot(...G35_DOC.split("/"))));
const doc = lf(readText(docFile));
const roots = (opt("--sources") || fromRoot("tools", "papyrus-check", ".cache", "vanilla", "Scripts", "Source")).split(";").filter(Boolean);
const f = [];

let all = null;
function find(rel) {
  for (const r of roots) { const p = path.join(r, ...rel.split("/")); if (existsSync(p)) return p; }
  all = all || roots.flatMap((r) => walkFiles(r));
  const base = path.basename(rel).toLowerCase();
  const hits = all.filter((p) => path.basename(p).toLowerCase() === base);
  return hits.length === 1 ? hits[0] : null;
}

const table = [...doc.matchAll(/^\| `([^`]+\.psc)` \| `([0-9a-f]{64})` \|$/gm)].map((m) => ({ file: m[1], sha: m[2] }));
if (table.length < 5) f.push(`hash table has ${table.length} rows, want >= 5`);
const texts = {};
for (const t of table) {
  const p = find(t.file);
  if (!p) { f.push(`${t.file}: not found under ${roots.length} source folder(s)`); continue; }
  const h = sha256Lf(p);
  if (h !== t.sha) f.push(`${t.file}: sha256 ${h.slice(0, 12)}... differs from the table ${t.sha.slice(0, 12)}...`);
  texts[t.file] = lf(readText(p)).split("\n").map((l) => l.trim());
}

let excerpts = 0;
let lastchild = "-";
if (!has("--hash-only")) {
  for (const m of doc.matchAll(/^- READ (\S+): "(.*)"$/gm)) {
    excerpts++;
    const file = m[1].replace(/:$/, "");
    const text = m[2].replace(/\\"/g, '"').trim();
    if (!texts[file]) { f.push(`excerpt names ${file}, which is not in the hash table`); continue; }
    if (!texts[file].includes(text)) f.push(`excerpt not a line of ${file}: ${text.slice(0, 70)}`);
  }
  if (excerpts < 15) f.push(`${excerpts} READ excerpts, want >= 15`);
  const secs = doc.split(/^## /m).slice(1).filter((s) => /^Q\d/.test(s));
  for (let i = 1; i <= 7; i++) {
    const s = secs.find((x) => x.startsWith(`Q${i} `));
    if (!s) { f.push(`section Q${i} missing`); continue; }
    if (!/^Answer[ ,:]/m.test(s)) f.push(`Q${i} has no "Answer" line`);
    if (!/^- READ /m.test(s) && !/RECORDS/.test(s)) f.push(`Q${i} has no READ excerpt and no RECORDS evidence`);
  }
  // Q7: recompute the last children from the export fixture.
  const fx = loadJson(CHILDREN);
  const last = (b, masters) => {
    const kids = fx.branches[b].children.filter((k) => masters.some((m) => m.toLowerCase() === String(k.master).toLowerCase()));
    const named = new Set(kids.map((k) => k.previous));
    const ends = kids.filter((k) => !named.has(k.formId));
    return ends.length === 1 ? ends[0].formId : `ambiguous(${ends.map((k) => k.formId).join(",")})`;
  };
  const m2 = ["Starfield.esm", "SFBGS003.esm"];
  const ta = last("MissionBranch_TA", m2);
  const mb = last("MissionBranch", m2);
  lastchild = `${ta},${mb}`;
  const q7 = secs.find((x) => x.startsWith("Q7 ")) || "";
  if (!q7.includes(`(${ta})`) || !q7.includes(`(${mb})`)) f.push(`Q7 does not name the recomputed last children ${ta} and ${mb}`);
}

const token = has("--hash-only")
  ? `G35 SOURCES MATCH files=${table.length}`
  : `G35 SUMMARY OK files=${table.length} excerpts=${excerpts} sections=7 lastchild=${lastchild}`;
if (has("--must-flag")) finish(f.length ? [] : ["control: the doc passes"], `G35 CONTROL FLAGGED ${f.length}`);
else finish(f, token);
