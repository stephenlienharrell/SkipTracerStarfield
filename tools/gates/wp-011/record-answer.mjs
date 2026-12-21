#!/usr/bin/env node
// WP-011: answer gate G-10's question from the session logs and the screenshot review, and say what is open.
//
// Question (MASTER-PLAN WP-011 acceptance, with RT-29): does an item the player carries open a hidden terminal
//   (its ref in another, unloaded interior cell) on foot in a city, in combat, in the pilot seat, in zero-g, while
//   captured and aboard another ship; do 25 dynamic entries with text replacement render (RT-29: 40, with paging);
//   and does it open and close 50 times without errors?   Yes / Partial / No.
//   Yes      every fact below is met.
//   Partial  the item opened the terminal at least once, but some fact is not met or not yet tested.
//   No       the item never opened the terminal (S1 ran, no item open in any scenario).
// When the answer is not Yes the fallback is a question for Stephen (the plan's fallback: chained Message-form
// menus); this tool never decides it.
//
// usage: node record-answer.mjs --s1 <user log> --s1-papyrus <file> [--d <user log> --d-papyrus <file>]
//          --render <render-review.json> --out <answer.json> [--check]
//   --check: the --out file exists and equals what these inputs give -> ANSWER CURRENT
//   prints ANSWER RECORDED answer=<Yes|Partial|No> met=<n>/<n> notMet=<ids> notTested=<ids>
// render-review.json: the screenshot review (format in check-render-review.mjs), filled in by the person (or the
//   Claude session) that looked at the S1 screenshots on bor. A missing file or verdict "pending" counts as not
//   tested; "yes" counts only when every reviewed shot shows names and values.
import fs from "node:fs";
import path from "node:path";
import { SCRIPTED, cycleVerdict, dFacts, entriesVerdict, papyrusErrors, parse, s1Facts, scenarioVerdict, unloadedVerdict } from "./session-lib.mjs";

const a = process.argv.slice(2);
const opt = (k) => { const i = a.indexOf(k); return i >= 0 && i + 1 < a.length ? a[i + 1] : undefined; };
const read = (p) => (p && fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null);
const s1Text = read(opt("--s1"));
const dText = read(opt("--d"));
const s1Pap = read(opt("--s1-papyrus"));
const dPap = read(opt("--d-papyrus"));
const out = opt("--out");
if (!out || !opt("--s1")) { console.error("usage: record-answer.mjs --s1 <log> --s1-papyrus <file> [--d <log> --d-papyrus <file>] --render <json> --out <json> [--check]"); process.exit(2); }
let render = null;
try { render = read(opt("--render")) ? JSON.parse(read(opt("--render"))) : null; } catch { console.error("E_RENDER: render review is not JSON"); process.exit(1); }

const facts = [];
const add = (id, what, state, evidence) => facts.push({ id, what, state, evidence });
const s1 = s1Text ? parse(s1Text) : null;
const f = s1 ? s1Facts(s1) : null;
const LABEL = { city: "on foot in a city (New Atlantis)", combat: "in combat", zerog: "in zero-g", captured: "while captured (controls off, gear stored)" };
for (const s of SCRIPTED) {
  if (!f || !f.done) { add(s, LABEL[s], "notTested", "no finished S1 session"); continue; }
  const v = scenarioVerdict(f, s);
  add(s, LABEL[s], v.ok ? "met" : "notMet", `tried=${v.tried} opened=${v.opened} closed=${v.closed} inContext=${v.inContext} routes=${v.routes.join(",") || "-"}`);
}
const d = dText ? dFacts(parse(dText)) : null;
const dDone = d && d.done;
const dFact = (id, what, n) => add(id, what, !dDone ? "notTested" : n > 0 ? "met" : "notMet", dDone ? `opens=${n}` : "no finished session D");
dFact("pilotGround", "in the pilot seat, landed", d ? d.pilotGround : 0);
dFact("pilotSpace", "in the pilot seat, in space", d ? d.pilotSpace : 0);
dFact("otherShip", "aboard a ship that is not the player's (a hunter ship)", d ? d.otherShip : 0);
if (f && f.done) {
  const u = unloadedVerdict(f);
  add("unloaded", "every open started with the terminal in another, unloaded interior cell", u.ok && (!d || d.unloaded.bad === 0) ? "met" : "notMet", `opens=${u.opens} bad=${u.bad}${d ? ` personBad=${d.unloaded.bad}` : ""}`);
  const e = entriesVerdict(f);
  add("entries", "40 dynamic entries (pages of 20) and 4 dynamic body texts built before every open", e.ok ? "met" : "notMet", `built=${e.built} short=${e.bad}`);
} else {
  add("unloaded", "every open started with the terminal in another, unloaded interior cell", "notTested", "no finished S1 session");
  add("entries", "40 dynamic entries (pages of 20) and 4 dynamic body texts built before every open", "notTested", "no finished S1 session");
}
add("paging", "a person entered both pages of the list and the dossier", !dDone ? "notTested" : d.page1 && d.page2 && d.dossier ? "met" : "notMet", dDone ? `page1=${d.page1} page2=${d.page2} dossier=${d.dossier}` : "no finished session D");
let rv = render && typeof render.verdict === "string" ? render.verdict.toLowerCase() : "pending";
// a "yes" counts only when every reviewed shot shows names and values (check-render-review.mjs checks the rest)
if (rv === "yes" && !((render.shots || []).length && render.shots.every((x) => x.listRows === "names" && x.bodyTags === "values"))) rv = "partial";
add("render", "the entries and text tags render with names and numbers on screen (screenshot review)",
  rv === "yes" ? "met" : rv === "no" || rv === "partial" ? "notMet" : "notTested", render ? `reviewer=${render.reviewer || "-"} verdict=${rv} shots=${(render.shots || []).length}` : "no review");
const cyc = [s1 ? cycleVerdict(s1) : null, dText ? cycleVerdict(parse(dText)) : null].filter(Boolean);
const best = cyc.find((c) => c.ok);
const errs = papyrusErrors(s1Pap).length + papyrusErrors(dPap).length;
if (!s1Pap && !dPap) add("cycles", "50 open/close cycles with no Papyrus error about the test scripts", "notTested", "no Papyrus lines given");
else add("cycles", "50 open/close cycles with no Papyrus error about the test scripts", best && errs === 0 ? "met" : "notMet",
  cyc.map((c) => `scripted=${c.scripted} person=${c.person}`).join(" ; ") + ` papyrusErrors=${errs}`);

const anyOpen = (f && f.opens.some((o) => o.kv.menu && o.kv.menu.toLowerCase() === "true" && /^item_/.test(o.kv.route || ""))) || (d && d.opens > 0);
const met = facts.filter((x) => x.state === "met");
const notMet = facts.filter((x) => x.state === "notMet").map((x) => x.id);
const notTested = facts.filter((x) => x.state === "notTested").map((x) => x.id);
let answer = met.length === facts.length ? "Yes" : anyOpen ? "Partial" : f && f.done ? "No" : "Partial";
if (!anyOpen && !(f && f.done)) answer = "Not answered";
const result = {
  format: "sktr-wp011-answer/1",
  gate: "G-10",
  question: "Does a carried item open a hidden terminal (its ref in another, unloaded interior cell) on foot in a city, in combat, in the pilot seat, in zero-g, while captured and aboard another ship; do 40 dynamic entries with text replacement render, with paging; and does it open and close 50 times without errors?",
  answer, met: met.length, of: facts.length, notMet, notTested, facts,
  forStephen: answer === "Yes" ? [] : [
    `G-10 answered ${answer}. Not met: ${notMet.join(", ") || "none"}. Not yet tested: ${notTested.join(", ") || "none"}.`,
    "Question: keep the terminal device and live without the unmet states (for example the device says it cannot be used there), switch the tracker device to the fallback, chained Message-form menus (fixed text, no 40-entry list, numbers only through message text replacement), or something else?",
  ],
};
const body = JSON.stringify(result, null, 1) + "\n";
if (a.includes("--check")) {
  const cur = read(out);
  if (cur !== body) { console.error(`E_STALE: ${out} does not equal the answer these inputs give`); process.exit(1); }
  console.log(`ANSWER CURRENT answer=${answer}`);
  process.exit(0);
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, body);
console.log(`ANSWER RECORDED answer=${answer} met=${met.length}/${facts.length} notMet=${notMet.join(",") || "-"} notTested=${notTested.join(",") || "-"}`);
