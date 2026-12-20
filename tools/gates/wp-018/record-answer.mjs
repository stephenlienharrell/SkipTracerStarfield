#!/usr/bin/env node
// WP-018: records the answers of gates G-07, G-24 and G-25 (Yes, Partial or No, with evidence and the proposed
// branch) from the harness logs into tests/gates/WP-018/evidence/answers.json, and (--doc) into the answer block of
// docs/parts/WP-018/gate-results.md. WP-038 reviews the answers and confirms the branch (MASTER-PLAN gate table).
//   --sec <log>    default tests/gates/WP-018/evidence/session-sec/SkTr_Harness018.user.log   (G-07, G-25)
//   --scan <log>   default tests/gates/WP-018/evidence/session-scan/SkTr_Harness018.user.log  (G-24)
//   --answers <f>  default tests/gates/WP-018/evidence/answers.json
//   --require <G-07,G-24,G-25>  gates that must be decided (a missing or incomplete log fails them); default all
//   --check        do not write: the decisions must equal the --answers file (fixtures in the cloud, re-verify on bor)
//   --doc          also write the answer block of docs/parts/WP-018/gate-results.md (and with --check, compare it)
//   --doc-file <f> another document with the answer block (the cloud fixture tests/gates/WP-018/fixtures/gate-results-*.md)
// Prints ANSWERS RECORDED G-07=<a> G-24=<a> G-25=<a> (pending for a gate whose log is absent and not required).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { REPO, args, decideBounty, decideScan, decideSecurity, parseLog, repo } from "./lib.mjs";

const { opt, has } = args();
const EV = "tests/gates/WP-018/evidence";
const secLog = opt("--sec", `${EV}/session-sec/SkTr_Harness018.user.log`);
const scanLog = opt("--scan", `${EV}/session-scan/SkTr_Harness018.user.log`);
const answersPath = opt("--answers", `${EV}/answers.json`);
const require = (opt("--require", "G-07,G-24,G-25")).split(",").map((s) => s.trim()).filter(Boolean);
const DOC = opt("--doc-file", "docs/parts/WP-018/gate-results.md");
const fails = [];

const QUESTIONS = {
  "G-07": "Do runtime faction alliances make city security (New Atlantis UC security, Akila City security) fight beside a test hunter faction, and stop after the relation is restored?",
  "G-24": "Does the vanilla bounty-scanner tag (the hand scanner's red silhouette) show on our own actors, and does our script see the scan?",
  "G-25": "Is SFBGS003_SQ_Bounty_QuestScript reusable for our contracts (wanted dead/alive, surrender, reward)?",
};
const BRANCHES = {
  "G-07": { Yes: "Plan if yes: security takes sides (F-37): at the DR-2 player-state conditions our hunter faction is set ally of (Trackers hunting the player) or enemy of (Fleet hunting a Tracker player) the city's security faction, and restored to neutral by SetEnemy(security, True, True); one docs/runtime-changes.md row per pair.",
    Partial: "Only the side that worked is built (ally or enemy, per the findings); the other side takes the fallback. WP-038 confirms; a player-facing change goes to Stephen.",
    No: "Fallback if no: security stays out of hunts (F-37 dropped to no relation writes; WP-048 tier 2 strikes stay in unguarded places, RT-22)." },
  "G-24": { Yes: "Plan if yes: scanner spotting for city shadows (F-36): the shadow carries the setup that showed red; the scan event gives the player the first move.",
    Partial: "Use what worked: if the scan event reaches our script but no red silhouette showed, spotting works by scanning (no red cue); if red showed but the event did not arrive, the cue works and the first move comes from proximity. WP-038 confirms the mix.",
    No: "Fallback if no: a proximity \"you feel watched\" Message and a tell item the shadow wears (gate table)." },
  "G-25": { Yes: "Plan if yes: vanilla dead/alive handling: our Tracker contracts attach SFBGS003_SQ_Bounty_QuestScript (records generator vanillaScripts + alias properties), its global properties pointed at our own globals, our own surrender scene and package (the kneel package and dialogue are vanilla quest data, not the script's).",
    Partial: "Reuse the parts that worked (per the findings) and write our own script for the rest; WP-077 builds it.",
    No: "Fallback if no: our own surrender script (gate table)." },
};

// hashed with CRLF read as LF: a .log is text=auto in .gitattributes, so a Windows checkout may hold CRLF
function sha(p) { return crypto.createHash("sha256").update(fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n")).digest("hex"); }
function load(p) { const f = repo(p); return fs.existsSync(f) ? { ev: parseLog(fs.readFileSync(f, "utf8")), file: p.replace(/\\/g, "/"), sha256: sha(f) } : null; }

const sec = load(secLog), scan = load(scanLog);
const out = { format: "sktr-wp018-answers/1", reviewer: "WP-038 confirms the branch (MASTER-PLAN gate table)", gates: {} };
function put(g, src, d, extra) {
  if (!src) {
    out.gates[g] = { question: QUESTIONS[g], answer: "pending", reason: "no session log yet" };
    if (require.includes(g)) fails.push(`${g}: no log`);
    return;
  }
  if (d.incomplete.length) {
    out.gates[g] = { question: QUESTIONS[g], answer: "pending", reason: "incomplete log", incomplete: d.incomplete, evidence: { file: src.file, sha256: src.sha256 } };
    if (require.includes(g)) fails.push(`${g}: incomplete log: ${d.incomplete.join("; ")}`);
    return;
  }
  out.gates[g] = { question: QUESTIONS[g], answer: d.answer, branch: BRANCHES[g][d.answer], findings: d.findings, ...extra, evidence: { file: src.file, sha256: src.sha256 } };
}
if (sec) {
  const s = decideSecurity(sec.ev);
  put("G-07", sec, s, { cities: { na: { answer: s.na.answer, ...s.na.sides }, akila: { answer: s.akila.answer, ...s.akila.sides } } });
  const b = decideBounty(sec.ev);
  put("G-25", sec, b, { facts: b.facts });
} else { put("G-07", null); put("G-25", null); }
if (scan) { const c = decideScan(scan.ev); put("G-24", scan, c, { facts: c.facts }); } else put("G-24", null);
out.gates = Object.fromEntries(Object.entries(out.gates).sort(([a], [b]) => a.localeCompare(b)));
const json = JSON.stringify(out, null, 1) + "\n";

function docBlock() {
  const rows = Object.entries(out.gates).map(([g, x]) => `| ${g} | ${x.answer} | ${x.answer === "pending" ? x.reason : (x.findings || []).length ? x.findings.join("; ") : "none"} | ${x.branch || "-"} |`);
  return ["<!-- answers:start (written by tools/gates/wp-018/record-answer.mjs --doc; do not edit by hand) -->",
    "| Gate | Answer | Findings (why not Yes) | Proposed branch (WP-038 confirms) |", "|---|---|---|---|", ...rows,
    "<!-- answers:end -->"].join("\n");
}
const ap = repo(answersPath);
if (has("--check")) {
  if (!fs.existsSync(ap)) fails.push(`${answersPath} does not exist`);
  else {
    const want = JSON.parse(fs.readFileSync(ap, "utf8"));
    const strip = (o) => JSON.stringify(Object.fromEntries(Object.entries(o.gates).map(([g, x]) => [g, { answer: x.answer, findings: x.findings || [], branch: x.branch || null, sha256: (x.evidence || {}).sha256 || null }])));
    if (strip(want) !== strip(out)) fails.push(`${answersPath} differs from the logs' decisions`);
  }
  if (has("--doc")) {
    const doc = fs.readFileSync(repo(DOC), "utf8");
    if (!doc.includes(docBlock())) fails.push(`${DOC}: the answer block differs from the decisions (run record-answer.mjs --doc)`);
  }
} else if (!fails.length) {
  fs.mkdirSync(path.dirname(ap), { recursive: true });
  fs.writeFileSync(ap, json);
  if (has("--doc")) {
    const dp = repo(DOC);
    const doc = fs.readFileSync(dp, "utf8");
    const re = /<!-- answers:start[\s\S]*?<!-- answers:end -->/;
    if (!re.test(doc)) fails.push(`${DOC} has no answer block`);
    else fs.writeFileSync(dp, doc.replace(re, docBlock()));
  }
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`ANSWERS RECORDED ${Object.entries(out.gates).map(([g, x]) => `${g}=${x.answer}`).join(" ")}`);
void REPO;
