#!/usr/bin/env node
// WP-023 G-26a test-set composition (MASTER-PLAN WP-023 acceptance, P-46/VO-08), read from testset/cutspec.json and
// the dialogue rows snapshot (testset/sources/dialogue-rows.csv). Windows and Linux, no network, no project-files mount.
//   [--cutspec <file>]  check another cut spec (default tests/gates/WP-023/testset/cutspec.json)
//   [--control]         positive controls: each of a list of broken copies (made in memory) must be flagged with its code
// Prints TESTSET COMPOSITION OK items=<n> lines=<n> (or TESTSET CONTROL FLAGGED n=<k>).
import path from "node:path";
import { CUTSPEC, SOURCES_DIR, readJson, readText, csvObjects, parseArgs, finish, FILTER_OF } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--cutspec"]);
const rows = csvObjects(readText(path.join(SOURCES_DIR, "dialogue-rows.csv"))).rows;
const rowOf = {};
for (const r of rows) rowOf[r.line_key] = (rowOf[r.line_key] || "") + "\n" + r.text;

export function check(spec) {
  const out = []; // [code, message]
  const L = spec.lines || [];
  const items = new Set(L.map((l) => l.item));
  const cat = (c) => L.filter((l) => l.category === c);
  const add = (code, msg) => out.push([code, msg]);
  // about 16 items
  if (items.size < 15 || items.size > 17) add("E_ITEMS", `${items.size} test items, want about 16 (15-17)`);
  // in person 3-cut x4, 2-cut x2, 1-cut x1, unfiltered
  const want = { IP3: [4, 3], IP2: [2, 2], C1: [1, 1] };
  for (const [c, [n, cuts]] of Object.entries(want)) {
    const xs = cat(c);
    if (xs.length !== n) add("E_COUNT_" + c, `${xs.length} ${c} lines, want ${n}`);
    for (const l of xs) {
      if (l.staging !== "in-person" || l.filter) add("E_COUNT_" + c, `${l.line_key} is ${l.staging}/${l.filter}, want in-person unfiltered`);
      if (l.cuts !== cuts || l.fragments.length !== cuts) add("E_COUNT_" + c, `${l.line_key} has ${l.cuts} cuts / ${l.fragments.length} fragments, want ${cuts}`);
    }
  }
  const ip3 = cat("IP3");
  if (!ip3.some((l) => /one take only/i.test(rowOf[l.line_key] || ""))) add("E_ONETAKE", "no IP3 line whose build-sheet row says 'one take only'");
  if (!ip3.some((l) => l.fragments.some((f) => f.check === "LISTEN"))) add("E_LISTEN", "no IP3 line with a LISTEN cut (cut list check column)");
  // comms: 2 lines, one 4+-cut
  const comms = L.filter((l) => ["COMMS", "COMMS4"].includes(l.category));
  if (comms.length !== 2 || comms.some((l) => l.staging !== "comms")) add("E_COMMS", `${comms.length} comms lines (want 2, staging comms)`);
  if (!comms.some((l) => l.cuts >= 4 && l.fragments.length >= 4)) add("E_COMMS4", "no comms line with 4 or more cuts");
  if (cat("PA").length !== 1 || cat("PA").some((l) => l.staging !== "PA")) add("E_PA", "want exactly 1 PA line");
  if (cat("HELMET").length !== 1 || cat("HELMET").some((l) => l.staging !== "helmet")) add("E_HELMET", "want exactly 1 sealed-helmet line");
  // the two TRIM rows the acceptance names
  const a16 = L.find((l) => l.line_key === "AgentNo1_a16");
  if (!a16 || a16.kind !== "TRIM" || a16.route !== "trim" || a16.fragments.length !== 1 || a16.fragments[0].info !== "FD000E0A" ||
      a16.fragments[0].response !== 2 || a16.fragments[0].end_s == null || !(a16.fragments[0].words || []).length)
    add("E_TRIM_A16", "Agent No. 1 a16 must be a sentence TRIM of FD000E0A response 2 with word timing");
  const d10 = L.find((l) => l.line_key === "Delgado_d10");
  if (!d10 || d10.kind !== "TRIM" || d10.route !== "whole-response" || d10.fragments.length !== 1 || d10.fragments[0].info !== "0024EB0F" ||
      d10.fragments[0].response !== 2 || d10.fragments[0].responses_in_info !== 2)
    add("E_TRIM_D10", "Delgado d10 must be the whole response 2 of the two-response INFO 0024EB0F");
  if (cat("TRIM").length !== 2) add("E_TRIM_D10", `${cat("TRIM").length} TRIM lines, want the 2 named rows`);
  // WHOLE by reference: single-response INFO
  const whole = cat("WHOLE");
  if (whole.length !== 1 || whole[0].route !== "reference" || whole[0].fragments.length !== 1 || whole[0].fragments[0].responses_in_info !== 1)
    add("E_WHOLE", "want exactly 1 WHOLE line by reference from a single-response INFO");
  // player line, both body types
  const pl = cat("PLAYER");
  const bodies = new Set(pl.flatMap((l) => l.fragments.map((f) => f.voice_type)));
  if (pl.length !== 1 || !bodies.has("playervoicefemale01") || !bodies.has("playervoicemale01") || new Set(pl[0]?.fragments.map((f) => f.info)).size !== 1)
    add("E_PLAYER", "want 1 player line with the same INFO for playervoicefemale01 and playervoicemale01");
  // smallest voice
  if (!L.some((l) => l.voice_type === "eclipticfemale01")) add("E_ECLIPTIC", "no line from eclipticfemale01");
  // Inevitable's Burned message: i1-i3, comms
  const inev = L.filter((l) => l.category === "INEVITABLE");
  const keys = inev.map((l) => l.line_key).sort().join(",");
  if (keys !== "Inevitable_i1,Inevitable_i2,Inevitable_i3" || inev.some((l) => l.voice_type !== "sfbgs003_npcfinevitable"))
    add("E_INEVITABLE", `Inevitable's Burned message must be i1-i3 in sfbgs003_npcfinevitable (got ${keys || "none"})`);
  // filters follow the staging; the in-person cut limit
  for (const l of L) {
    if ((FILTER_OF[l.staging] ?? null) !== (l.filter ?? null)) add("E_FILTER", `${l.line_key}: staging ${l.staging} needs filter ${FILTER_OF[l.staging]}, has ${l.filter}`);
    if (l.staging === "in-person" && l.cuts > 3) add("E_IP_CUTS", `${l.line_key}: ${l.cuts} cuts in person (limit 3)`);
    if (l.route === "splice" && l.fragments.length !== l.cuts) add("E_FRAGS", `${l.line_key}: ${l.fragments.length} fragments for ${l.cuts} cuts`);
  }
  return out;
}

const CONTROLS = [
  ["E_TRIM_A16", (s) => { s.lines = s.lines.filter((l) => l.line_key !== "AgentNo1_a16"); }],
  ["E_TRIM_D10", (s) => { s.lines.find((l) => l.line_key === "Delgado_d10").fragments[0].response = 1; }],
  ["E_ECLIPTIC", (s) => { for (const l of s.lines) if (l.voice_type === "eclipticfemale01") l.voice_type = "genericfemale10"; }],
  ["E_INEVITABLE", (s) => { s.lines = s.lines.filter((l) => l.line_key !== "Inevitable_i3"); }],
  ["E_PLAYER", (s) => { const p = s.lines.find((l) => l.kind === "PLAYER"); p.fragments = p.fragments.filter((f) => f.voice_type !== "playervoicefemale01"); }],
  ["E_WHOLE", (s) => { s.lines.find((l) => l.category === "WHOLE").fragments[0].responses_in_info = 2; }],
  ["E_COMMS4", (s) => { for (const l of s.lines) if (l.category === "COMMS4") { l.cuts = 3; l.fragments = l.fragments.slice(0, 3); } }],
  ["E_COUNT_IP3", (s) => { s.lines = s.lines.filter((l) => l.line_key !== "Pell_p3"); }],
  ["E_LISTEN", (s) => { for (const l of s.lines) if (l.category === "IP3") for (const f of l.fragments) f.check = "OK"; }],
  ["E_ONETAKE", (s) => { for (const l of s.lines) if (l.line_key === "Mags_a1") l.line_key = "Mags_aX"; }],
  ["E_FILTER", (s) => { s.lines.find((l) => l.staging === "PA").filter = null; }],
  ["E_IP_CUTS", (s) => { const l = s.lines.find((x) => x.line_key === "Mags_a1"); l.cuts = 4; l.fragments.push({ ...l.fragments[0] }); }],
];

const base = readJson(flags["--cutspec"] ? path.resolve(flags["--cutspec"]) : CUTSPEC);
if (flags["--control"]) {
  const fails = [], notes = [];
  for (const [code, mutate] of CONTROLS) {
    const s = JSON.parse(JSON.stringify(base));
    mutate(s);
    const got = check(s);
    if (got.some(([c]) => c === code)) notes.push(`flagged ${code}: ${got.find(([c]) => c === code)[1]}`);
    else fails.push(`control ${code} not flagged (got ${JSON.stringify(got.map(([c]) => c))})`);
  }
  finish(fails, `TESTSET CONTROL FLAGGED n=${CONTROLS.length - fails.length}`, notes);
} else {
  const got = check(base);
  const items = new Set(base.lines.map((l) => l.item)).size;
  const per = {};
  for (const l of base.lines) per[l.category] = (per[l.category] || 0) + 1;
  finish(got.map(([c, m]) => `${c} ${m}`), `TESTSET COMPOSITION OK items=${items} lines=${base.lines.length}`,
    ["per category: " + Object.entries(per).map(([k, v]) => `${k}=${v}`).join(" ")]);
}
