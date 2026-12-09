#!/usr/bin/env node
// leaf-wp-036.1: checks of docs/rewards.md (the rewards build spec) against the project's decided sources.
// Every expected value is read at run time from story/decisions.md, story/rewards/, story/content/,
// story/narrative/, research/vanilla-voices/ (project files) and docs/roster.md, docs/tuning.md (repo).
// No expected name or number is held in this script.
//
//   node tools/gates/wp-036/check-rewards.mjs --rule <rule> [--doc <fixture>] [--must-flag k1,k2] [--project <dir>]
//
// Rules (one gate each in the ledger):
//   dids-a      every decision row D178-D199 and D201-D204 (D200 excluded: WP-138) is cited in the sheet
//   dids-b      every decision row D206-D209 is cited in the sheet
//   cites       every D-ID the sheet cites exists in decisions.md and is Decided (or the sheet says superseded)
//   names       uniques, other named rewards and Commendations match item-names-v1.md exactly (D191, with
//               Camulus Fire Control); every non-awaiting reward name comes verbatim from a decided source
//   clash       the D222 names stand in their rows; no reward name equals a quest or ending title or another
//               reward name; the Elusive cosmetic and Eleos note options are 2-3 each and clash-free (D196, N25);
//               the Elusive, Eleos and rank-4 rows carry Stephen's D234 pick, one of the drafted options
//   lint        player-facing name and text cells name no other hunter and no other NPC's fate (D24, D139)
//   selfonly    every crew perk, rank-4 option and perk changes only the player, ship or pay (D190, D24)
//   globals     every number in a value cell is the default of a global named on its row (F-87)
//   pay         pay rows equal the spec's §2 table times D183's uplift at L10, L30, L60; finale flat (D183)
//   costs       every cost row equals its docs/tuning.md row (premium, fee, ransom, buy-off ...)
//   codenames   Brask's codenames: one fixed list, the dossier's count, none a roster, callsign or reward name
//   recruit     recruit list = the 4 tier bosses + 2 rivals (D192); no minor has a unique or legendary roll (D193)
//   ranks       ranks 1-3 by contracts, rank 4 only at your own finale, cap 3 for a later side, rank 3 for a
//               betrayer after probation (D197)
//   venator     Venator uses your own band 4 (D194) and caps the payoff at once per in-game day (D198)
//   escape      one pick per escape with the D204 fallbacks
//   deaththreat a Death Threat on a minor pays double purse plus "Wow" pay and no item (D206)
//   roomloss    no outpost: the crate waits in our own storage cell until the outpost Ledger Wall is built (D207)
//   band4       the band-4 Commendation is the D222 name and is awarded only from your own price (D208)
//   rank4room   the side's room is an ending reward for every ending incl. betrayers; rank 4 = title + one
//               small perk with 2-3 options (D209)
//   bands       band after each ending equals D187
//   outputs     every output the WP names is present and complete
//   records     the record count adds up and matches the tables
//   awaiting    every awaiting cell points to an item of §17, every §17 item has a suggestion and reason, and
//               no cell still awaits an item whose Decided cell cites a Decided row (D234)
import path from "node:path";
import {
  run, argValue, projectDir, readText, docPath, norm, decide, markedTables, table, tableAfter,
  loadDecisions, decisionText, loadRoster, loadTuning, rosterNames, valueNumbers, globalsIn, wordsToNumber, isAwaiting,
} from "./lib.mjs";

const argv = process.argv.slice(2);
const RULE = argValue(argv, "--rule", "");
const PROJECT = projectDir(argv);
const DOC = docPath(argv);
const P = (...p) => path.join(PROJECT, ...p);

const TOKENS = {
  "dids-a": ["DIDS D178-D204 CITED", "CONTROL FLAGGED DIDS"],
  "dids-b": ["DIDS D206-D209 CITED", "CONTROL FLAGGED DIDS"],
  cites: ["CITATIONS DECIDED AND PRESENT", "CONTROL FLAGGED CITATIONS"],
  names: ["NAMES MATCH ITEM NAMES", "CONTROL FLAGGED NAMES"],
  clash: ["NO NAME CLASH", "CONTROL FLAGGED CLASH"],
  lint: ["NO CROSS-HUNTER TEXT", "CONTROL FLAGGED LINT"],
  selfonly: ["PERKS SELF-ONLY", "CONTROL FLAGGED SELFONLY"],
  globals: ["EVERY NUMBER IS A GLOBAL", "CONTROL FLAGGED GLOBALS"],
  pay: ["PAY MATCHES SPEC PLUS UPLIFT", "CONTROL FLAGGED PAY"],
  costs: ["COSTS MATCH TUNING", "CONTROL FLAGGED COSTS"],
  codenames: ["CODENAMES FIXED AND CLEAR", "CONTROL FLAGGED CODENAMES"],
  recruit: ["RECRUIT AND DROPS OK", "CONTROL FLAGGED RECRUIT"],
  ranks: ["RANK TABLE OK", "CONTROL FLAGGED RANKS"],
  venator: ["VENATOR ROW OK", "CONTROL FLAGGED VENATOR"],
  escape: ["ESCAPE TABLE OK", "CONTROL FLAGGED ESCAPE"],
  deaththreat: ["DEATH THREAT MINOR OK", "CONTROL FLAGGED DEATHTHREAT"],
  roomloss: ["ROOM LOSS ROW OK", "CONTROL FLAGGED ROOMLOSS"],
  band4: ["BAND-4 COMMENDATION OK", "CONTROL FLAGGED BAND4"],
  rank4room: ["RANK 4 AND ROOM OK", "CONTROL FLAGGED RANK4ROOM"],
  bands: ["ENDING BANDS MATCH D187", "CONTROL FLAGGED BANDS"],
  outputs: ["OUTPUTS PRESENT", "CONTROL FLAGGED OUTPUTS"],
  records: ["RECORD COUNT ADDS UP", "CONTROL FLAGGED RECORDS"],
  awaiting: ["AWAITING ITEMS LISTED", "CONTROL FLAGGED AWAITING"],
};

const failures = [];
const fail = (key, msg) => failures.push({ key, msg });

function rowId(r) {
  return r[Object.keys(r)[0]];
}

// ---------------------------------------------------------------- sources
function itemNames() {
  const text = readText(P("story", "rewards", "item-names-v1.md"));
  const uniq = tableAfter(text, /^## The 18 signature uniques/).rows.map((r) => ({
    hunter: r["Hunter"],
    weapon: (r[Object.keys(r)[1]].match(/\*\*([^*]+)\*\*/) || [])[1],
    set: (r[Object.keys(r)[2]].match(/\*\*([^*]+)\*\*/) || [])[1],
  }));
  const other = tableAfter(text, /^## Other named rewards/).rows.map((r) => ({
    reward: r["Reward"],
    names: [...String(r["Name (draft)"] || r[Object.keys(r)[1]]).matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]),
  }));
  const comm = [...text.split(/^## Commendations/m)[1].matchAll(/^- \*\*([^*]+)\*\*/gm)].map((m) => m[1]);
  return { text, uniq, other, comm };
}

function questTitles() {
  const text = readText(P("story", "narrative", "v1-narrative.md"));
  const titles = new Set();
  for (const m of text.matchAll(/^### Quest \d: ([^\n(]+)/gm)) titles.add(m[1].trim());
  const ends = tableAfter(text, /^## 10\. Endings map/).rows;
  for (const r of ends) {
    const m = String(r["Ending"]).match(/\*\*([^*]+)\*\*/);
    if (m) titles.add(m[1].replace(/\s*\(.*\)\s*$/, "").trim());
  }
  for (const m of text.matchAll(/^- \*\*[^*]+: "([^"]+)\."\*\*/gm)) titles.add(m[1]); // probation jobs
  return titles;
}

// ---------------------------------------------------------------- rules
const docText = readText(DOC);
const T = markedTables(docText);
const decisions = loadDecisions(PROJECT);

function citedDids() {
  return new Set([...docText.matchAll(/\bD(\d{2,3})\b/g)].map((m) => "D" + m[1]));
}

function ruleDids(from, to, skip) {
  const cited = citedDids();
  for (let n = from; n <= to; n++) {
    const id = "D" + n;
    if (skip.includes(id)) continue;
    if (!decisions.has(id)) fail("dids:" + id, "row not in decisions.md");
    if (!cited.has(id)) fail("dids:" + id, "not cited by any line of the sheet");
  }
}

function ruleCites() {
  for (const id of citedDids()) {
    const d = decisions.get(id);
    if (!d) {
      fail("cite:" + id, "not in decisions.md");
      continue;
    }
    if (!/^Decided/.test(d.status)) {
      const lines = docText.split("\n").filter((l) => new RegExp("\\b" + id + "\\b").test(l));
      if (!lines.every((l) => /superseded/i.test(l))) fail("cite:" + id, "status is '" + d.status + "' but a line cites it without saying superseded");
    }
  }
}

function namedRows() {
  return table(T, "named").rows;
}

function ruleNames() {
  const src = itemNames();
  const uniques = table(T, "uniques").rows;
  const roster = loadRoster();
  // 1. the 18 uniques: same weapon and set names, on the same hunter
  if (src.uniq.length !== 9) fail("names:source", "item-names-v1.md lists " + src.uniq.length + " hunters, expected its 9 rows to parse");
  for (const u of src.uniq) {
    const r = roster.find((x) => {
      const sur = String(x.Name).replace(/\([^)]*\)/g, "").trim().split(/\s+/).pop();
      return sur && new RegExp("\\b" + sur + "\\b").test(u.hunter);
    });
    if (!r) {
      fail("names:hunter:" + u.hunter, "no roster row matches this item-names hunter");
      continue;
    }
    const mine = uniques.filter((x) => x.Owner === r.Slot);
    const w = mine.find((x) => x.Piece === "weapon");
    const s = mine.find((x) => x.Piece === "set");
    if (!w || w.Name !== u.weapon) fail("names:" + (u.weapon || "?"), r.Slot + " weapon is '" + (w && w.Name) + "', item-names-v1.md says '" + u.weapon + "'");
    if (!s || s.Name !== u.set) fail("names:" + (u.set || "?"), r.Slot + " set is '" + (s && s.Name) + "', item-names-v1.md says '" + u.set + "'");
  }
  if (uniques.length !== src.uniq.length * 2) fail("names:count", "the sheet has " + uniques.length + " unique rows, item-names-v1.md " + src.uniq.length * 2);
  // 2. other named rewards: every bold name of item-names' second table is a Name in our named table
  const mineNames = new Set(namedRows().map((r) => r.Name));
  const d191 = decisionText(decisions, "D191");
  const camulus = (d191.match(/renamed \*\*([^*]+)\*\*/) || [])[1];
  for (const o of src.other) {
    for (const n of o.names) {
      // "Slipped the Cuffs: Holdout / ..." keeps only the perk name in our Name cell
      if (!mineNames.has(n)) fail("names:" + n, "item-names-v1.md name (" + o.reward + ") is missing or spelled differently in the named table");
    }
  }
  if (!camulus || !mineNames.has(camulus)) fail("names:camulus", "D191's module name '" + camulus + "' not in the named table");
  // 3. Commendations
  const comm = table(T, "commendations").rows.map((r) => r.Name);
  for (const c of src.comm) if (!comm.includes(c)) fail("names:" + c, "Commendation from item-names-v1.md missing or misspelled");
  for (const c of comm) if (!src.comm.includes(c)) fail("names:" + c, "Commendation not in item-names-v1.md");
  // 4. nothing invented: every non-awaiting Name comes verbatim from item-names, decisions D222/D225/D234 or spec §8
  const spec = readText(P("story", "rewards", "rewards-design-v1.md"));
  const spec8 = spec.split(/^## 8\. /m)[1].split(/^## 9\. /m)[0];
  const pool = src.text + "\n" + decisionText(decisions, "D222") + "\n" + decisionText(decisions, "D225") + "\n" + decisionText(decisions, "D234") + "\n" + spec8;
  for (const r of namedRows()) {
    if (isAwaiting(r.Name)) continue;
    if (!pool.includes(r.Name)) fail("names:" + r.Name, "name not found in item-names-v1.md, D222, D225, D234 or spec §8: invented?");
  }
}

function d222() {
  const t = decisionText(decisions, "D222");
  const get = (re, what) => {
    const m = t.match(re);
    if (!m) throw new Error("D222 does not give the " + what);
    return m[1];
  };
  return {
    venator: get(/Venator perk: \*\*([^*]+)\*\*/, "Venator perk"),
    harrow: get(/Harrow's crew perk: \*\*([^*]+)\*\*/, "Harrow crew perk"),
    band4: get(/Band-4 Commendation[^:]*: \*\*([^*]+)\*\*/, "band-4 Commendation"),
    arc: get(/Finish-your-arc Commendation: \*\*([^*]+)\*\*/, "finish-your-arc Commendation"),
  };
}

// Stephen's picks among the drafted options (D234, "rewards picks are good"), read from the row.
function d234() {
  const d = decisions.get("D234");
  if (!d) throw new Error("decision row missing: D234");
  if (!/^Decided/.test(d.status)) throw new Error("D234 is '" + d.status + "', not Decided");
  const get = (re, what) => {
    const m = d.text.match(re);
    if (!m) throw new Error("D234 does not give the " + what);
    return m[1];
  };
  return {
    elusive: get(/Elusive cosmetic \*([^*]+)\*/, "Elusive cosmetic"),
    eleos: get(/Eleos note \*([^*]+)\*/, "Eleos note"),
    rank4: get(/rank-4 perk \*([^*]+)\*/, "rank-4 perk"),
  };
}

function rewardNameSet() {
  // reward names: items, perks, places, Commendations, the 18 uniques and the drafted options. Ship names and
  // rank titles are not in it: D191 approves the weapon names shared with their own ships, and D180 the ranks.
  // "group" ties a drafted option to the named row it was drafted for (N-27, N-28 from the For cell; the
  // rank-4 options to the named rank-4 row), so the picked option may share its name with that row only.
  const names = [];
  const named = namedRows();
  const rank4Row = named.find((r) => /rank 4 perk/i.test(r.Kind));
  for (const r of named) if (!isAwaiting(r.Name)) names.push({ name: r.Name, where: "named " + r.ID, group: r.ID, named: true });
  for (const r of table(T, "uniques").rows) names.push({ name: r.Name, where: "uniques " + r.ID });
  for (const r of table(T, "commendations").rows) names.push({ name: r.Name, where: "commendations " + r.ID });
  for (const r of table(T, "name-options").rows) names.push({ name: r["Suggested name"], where: "name-options " + r.ID, group: (String(r.For).match(/\b(N-\d+)\b/) || [])[1] });
  for (const r of table(T, "rank4-options").rows) names.push({ name: r["Suggested name"], where: "rank4-options " + r.Option, group: rank4Row && rank4Row.ID });
  return names;
}

function ruleClash() {
  const want = d222();
  const named = namedRows();
  const ven = named.find((r) => /Venator perk/i.test(r.Kind));
  if (!ven || ven.Name !== want.venator) fail("clash:venator", "Venator perk is '" + (ven && ven.Name) + "', D222 says '" + want.venator + "'");
  const v3 = table(T, "venator").rows.find((r) => /perk/i.test(r.Part));
  if (!v3 || !v3.Rule.includes(want.venator)) fail("clash:venator", "the Venator table's perk row does not name '" + want.venator + "'");
  const harrowRec = table(T, "recruit").rows.find((r) => /Harrow/.test(r.Name));
  if (!harrowRec || harrowRec["Crew perk"] !== want.harrow) fail("clash:harrow", "Harrow's crew perk is '" + (harrowRec && harrowRec["Crew perk"]) + "', D222 says '" + want.harrow + "'");
  const comm = table(T, "commendations").rows;
  const b4 = comm.find((r) => /band 4/i.test(r["Awarded when"]));
  if (!b4 || b4.Name !== want.band4) fail("clash:band4", "band-4 Commendation is '" + (b4 && b4.Name) + "', D222 says '" + want.band4 + "'");
  const arc = comm.find((r) => /finish your arc/i.test(r["Awarded when"]));
  if (!arc || arc.Name !== want.arc) fail("clash:arc", "finish-your-arc Commendation is '" + (arc && arc.Name) + "', D222 says '" + want.arc + "'");
  // no reward name equals a quest or ending title (D196 keeps those titles for the quests and endings)
  const titles = new Set([...questTitles()].map(norm));
  const d196 = decisionText(decisions, "D196");
  for (const m of d196.matchAll(/\*([^*]+)\*/g)) titles.add(norm(m[1]));
  const names = rewardNameSet();
  for (const n of names) if (titles.has(norm(n.name))) fail("clash:title:" + n.name, n.where + " reuses a quest or ending title");
  // no two rewards share a name; the one exception is a named row and the option picked for it (same group)
  const seen = new Map();
  for (const n of names) {
    const k = norm(n.name);
    const prior = seen.get(k) || [];
    for (const p of prior) {
      const picked = p.group && p.group === n.group && p.named !== n.named;
      if (!picked) fail("clash:dup:" + n.name, n.where + " and " + p.where + " share a name");
    }
    seen.set(k, prior.concat([n]));
  }
  // the Elusive cosmetic and the Eleos note: 2-3 options each, clash-free (covered above); the named row
  // carries Stephen's pick as D234 records it, and that pick is one of the drafted options (D178, N25)
  const pick = d234();
  const opts = table(T, "name-options").rows;
  for (const [what, re] of [["elusive", /Elusive/i], ["eleos", /Eleos/i]]) {
    const mine = opts.filter((r) => re.test(r.For));
    if (mine.length < 2 || mine.length > 3) fail("clash:options:" + what, mine.length + " options; D178/N25 asks 2-3 for Stephen to pick");
    if (!mine.some((r) => r["Suggested name"] === pick[what])) fail("clash:pick:" + what, "D234's pick '" + pick[what] + "' is not one of the drafted options");
    const row = named.find((r) => re.test(r.Kind));
    if (!row || row.Name !== pick[what]) fail("clash:pick:" + what, "the named row is '" + (row && row.Name) + "', D234 records Stephen's pick '" + pick[what] + "'");
  }
  // the rank-4 perk: D234's pick is a drafted option, and the named row and the perk row carry it (D209)
  const r4opts = table(T, "rank4-options").rows;
  if (!r4opts.some((r) => r["Suggested name"] === pick.rank4)) fail("clash:pick:rank4", "D234's pick '" + pick.rank4 + "' is not one of the rank-4 options");
  const r4named = named.find((r) => /rank 4 perk/i.test(r.Kind));
  if (!r4named || r4named.Name !== pick.rank4) fail("clash:pick:rank4", "the named rank-4 row is '" + (r4named && r4named.Name) + "', D234 records '" + pick.rank4 + "'");
  const r4perk = table(T, "perks").rows.find((r) => /rank 4 perk/i.test(r.Effect));
  if (!r4perk || r4perk.Name !== pick.rank4) fail("clash:pick:rank4", "the rank-4 perk row is '" + (r4perk && r4perk.Name) + "', D234 records '" + pick.rank4 + "'");
}

// Columns whose text a player reads (names, card text, award lines) per table.
const LINT_COLUMNS = {
  named: ["Name", "Kind"],
  uniques: ["Name", "Base (plan; verify G-50)", "Effects (plan)"],
  recruit: ["Crew perk", "Effect"],
  perks: ["Name", "Effect"],
  commendations: ["Name", "Awarded when"],
  "name-options": ["Suggested name", "What it is"],
  "rank4-options": ["Suggested name", "Effect"],
  venator: ["Rule"],
  codenames: ["Codename"],
};
const OWNER_COLUMN = { named: "Owner", uniques: "Owner", recruit: "Slot" };
// Phrases that tie a reward to what happened to someone else (D24, D139).
const FATE = /\b(avenge\w*|revenge|vengeance|in memory|in honou?r of|successor|replac\w*|took (?:his|her|their) place|in place of|because \w+ (?:died|fell|was killed)|after \w+ (?:died|fell))\b/i;

function ruleLint() {
  const roster = loadRoster();
  const people = roster.map((r) => ({ slot: r.Slot, names: rosterNames(r) }));
  for (const [tname, cols] of Object.entries(LINT_COLUMNS)) {
    const t = table(T, tname);
    for (const r of t.rows) {
      const owner = OWNER_COLUMN[tname] ? r[OWNER_COLUMN[tname]] : null;
      for (const c of cols) {
        const cell = r[c];
        if (cell === undefined) throw new Error("table " + tname + " has no column " + c);
        for (const p of people) {
          if (p.slot === owner) continue;
          for (const n of p.names) {
            if (new RegExp("\\b" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(cell)) {
              fail("lint:" + tname + ":" + rowId(r), "'" + c + "' names " + n + " (" + p.slot + "), not this row's own hunter");
            }
          }
        }
        if (FATE.test(cell)) fail("lint:fate:" + tname + ":" + rowId(r), "'" + c + "' ties the reward to someone else's fate: " + cell.match(FATE)[0]);
      }
    }
  }
}

function ruleSelfOnly() {
  const allowed = new Set(["player", "player's ship", "player's pay"]);
  for (const tname of ["recruit", "rank4-options", "perks"]) {
    for (const r of table(T, tname).rows) {
      const c = String(r.Changes).trim();
      if (!allowed.has(c)) fail("selfonly:" + tname + ":" + rowId(r), "Changes is '" + c + "'; D190 allows only the player, the player's ship or the player's pay");
    }
  }
}

const VALUE_COLUMNS = {
  pay: ["L10", "L30", "L60"],
  "pay-mods": ["Value"],
  recruit: ["Value"],
  venator: ["Value"],
  ranks: ["Contracts", "Value"],
  "rank4-options": ["Value"],
  perks: ["Value"],
  escape: ["Value"],
  contacts: ["Value"],
  challenges: ["Value"],
  endings: ["Finale pay", "Ending coin", "Band after"],
  story: ["Value"],
  costs: ["Value"],
};

function globalsTable() {
  const g = new Map();
  for (const r of table(T, "globals").rows) {
    if (g.has(r.Global)) fail("globals:dup:" + r.Global, "global listed twice");
    g.set(r.Global, r);
  }
  return g;
}

function ruleGlobals() {
  const g = globalsTable();
  const used = new Set();
  for (const [tname, cols] of Object.entries(VALUE_COLUMNS)) {
    for (const r of table(T, tname).rows) {
      const gl = globalsIn(r.Globals || "");
      gl.forEach((x) => used.add(x));
      for (const x of gl) if (!g.has(x)) fail("globals:missing:" + x, tname + " " + rowId(r) + " names a global the globals table lacks");
      const defaults = gl.map((x) => g.get(x)).filter(Boolean).map((x) => Number(String(x.Default).replace(/,/g, "")));
      for (const c of cols) {
        const cell = r[c];
        if (cell === undefined) throw new Error("table " + tname + " has no column " + c);
        const nums = valueNumbers(cell);
        if (!nums.length) continue;
        if (!gl.length) {
          fail("globals:" + tname + ":" + rowId(r), "'" + c + "' holds " + nums.join(", ") + " but the row names no global");
          continue;
        }
        for (const n of nums) {
          if (!defaults.includes(n)) fail("globals:" + tname + ":" + rowId(r), "'" + c + "' holds " + n + ", which is the default of none of " + gl.join(", "));
        }
      }
    }
  }
  for (const [name, r] of g) {
    if (!/^SkTr_G_[A-Za-z0-9_]+$/.test(name)) fail("globals:name:" + name, "not a SkTr_G_ global name (docs/naming.md)");
    const d = String(r.Default);
    if (!isAwaiting(d) && Number.isNaN(Number(d.replace(/,/g, "")))) fail("globals:default:" + name, "default '" + d + "' is neither a number nor awaiting value (D217)");
    if (!used.has(name)) fail("globals:unused:" + name, "no row of a value table names this global");
  }
}

function specPay() {
  const spec = readText(P("story", "rewards", "rewards-design-v1.md"));
  const rows = tableAfter(spec, /^## 2\. Credits/).rows;
  const out = new Map();
  for (const r of rows) {
    const what = norm(r["What"]);
    const pays = String(r[Object.keys(r)[1]]);
    const parts = pays.split("/").map((p) => [...p.matchAll(/\d[\d,]*/g)].map((m) => Number(m[0].replace(/,/g, ""))));
    out.set(what, parts);
  }
  return out;
}

function ruleRange(cell) {
  const nums = valueNumbers(cell);
  return nums;
}

function rulePay() {
  const d183 = decisionText(decisions, "D183");
  const up = Number((d183.match(/about \+(\d+)%/) || [])[1]);
  const finale = Number(((d183.match(/flat \*\*([\d,]+)\*\*/) || [])[1] || "").replace(/,/g, ""));
  if (!up || !finale) throw new Error("D183 does not give the uplift and the finale");
  const g = globalsTable();
  const upG = g.get("SkTr_G_Pay_UpliftPct");
  if (!upG || Number(upG.Default) !== up) fail("pay:uplift", "SkTr_G_Pay_UpliftPct is not D183's " + up);
  const spec = specPay();
  const mult = (n) => Math.round((n * (100 + up)) / 100);
  for (const r of table(T, "pay").rows) {
    const key = norm(r["Spec row"]);
    const src = spec.get(key);
    const lv = ["L10", "L30", "L60"].map((c) => ruleRange(r[c]));
    if (/finale/i.test(r.Source)) {
      for (const v of lv) if (v.length !== 1 || v[0] !== finale) fail("pay:" + r.ID, "the finale is flat " + finale + " (D183), the row says " + JSON.stringify(lv));
      continue;
    }
    if (!src || src.length !== 3) {
      fail("pay:" + r.ID, "spec row '" + r["Spec row"] + "' not found in the spec's §2 table");
      continue;
    }
    for (let i = 0; i < 3; i++) {
      const want = /wow/i.test(r.Source) ? [mult(src[i][src[i].length - 1])] : src[i].map(mult);
      const got = lv[i];
      if (JSON.stringify(want) !== JSON.stringify(got)) fail("pay:" + r.ID, ["L10", "L30", "L60"][i] + " is " + JSON.stringify(got) + ", spec x" + (100 + up) / 100 + " gives " + JSON.stringify(want));
      // the row's globals hold exactly those numbers
      const gl = globalsIn(r.Globals).filter((x) => x.includes("_" + ["L10", "L30", "L60"][i]));
      const defs = gl.map((x) => Number((g.get(x) || {}).Default)).sort((a, b) => a - b);
      if (JSON.stringify(defs) !== JSON.stringify([...want].sort((a, b) => a - b))) fail("pay:" + r.ID, ["L10", "L30", "L60"][i] + " globals hold " + JSON.stringify(defs) + ", want " + JSON.stringify(want));
    }
  }
  const ids = table(T, "pay").rows.map((r) => r.Source);
  for (const need of [/small mission/i, /story quest/i, /minor/i, /boss/i, /wow/i, /finale/i]) if (!ids.some((s) => need.test(s))) fail("pay:missing", "no pay row for " + need);
}

function ruleCosts() {
  const tuning = loadTuning();
  // every ID-keyed row of every tuning table (costs CO-xx, timers TM-xx ...)
  const co = new Map();
  for (const t of tuning.values()) for (const r of t.rows) if (r.ID) co.set(r.ID, r);
  const set = (a) => JSON.stringify([...new Set(a)].sort((x, y) => x - y));
  for (const r of table(T, "costs").rows) {
    const t = co.get(r["Tuning row"]);
    if (!t) {
      fail("costs:" + r.ID, "tuning row " + r["Tuning row"] + " not in docs/tuning.md");
      continue;
    }
    const mine = valueNumbers(r.Value);
    if (!mine.length) continue; // a pure reference to another row
    const theirs = valueNumbers(t.Value);
    if (set(mine) !== set(theirs)) fail("costs:" + r.ID, "numbers " + set(mine) + " differ from tuning " + t.ID + " " + set(theirs));
  }
  for (const need of ["CO-01", "CO-04", "CO-11", "CO-12"]) {
    if (!table(T, "costs").rows.some((r) => r["Tuning row"] === need)) fail("costs:missing:" + need, "no cost row for tuning " + need + " (buy-off, premium, go to ground, ransom)");
  }
  // Dead Letter's own costs (story S-19) equal its decided draft, misc-gaps.md G-2
  const g2 = readText(P("story", "content", "misc-gaps.md")).split(/^## G-2 /m)[1].split(/^## /m)[0];
  const dl = table(T, "story").rows.find((r) => /Dead Letter/.test(r.Source));
  if (!dl) fail("costs:deadletter", "no story row for Dead Letter");
  else {
    const g2nums = new Set(valueNumbers(g2.split("**Total cost:**")[0]));
    for (const n of valueNumbers(dl.Value)) if (!g2nums.has(n)) fail("costs:deadletter", n + " is not a cost in misc-gaps.md G-2");
  }
  // the Venator payoff in pay-mods equals tuning CO-03, its cap tuning TM-17
  const pm = table(T, "pay-mods").rows.find((r) => /Venator/.test(r.Modifier));
  if (!pm || set(valueNumbers(pm.Value)) !== set(valueNumbers(co.get("CO-03").Value).filter((n) => n !== 1))) fail("costs:venator", "Venator payoff differs from tuning CO-03");
}

function ruleCodenames() {
  const rows = table(T, "codenames").rows;
  const list = rows.map((r) => r.Codename);
  const dossiers = readText(P("story", "content", "dossiers.md"));
  const m = dossiers.match(/([a-z]+(?:-[a-z]+)?) at last count/i);
  const want = m ? wordsToNumber(m[1]) : NaN;
  if (!want || list.length !== want) fail("codenames:count", "the list has " + list.length + " names; Brask's dossier says " + (m ? m[1] : "?"));
  const seen = new Set();
  for (const c of list) {
    if (seen.has(norm(c))) fail("codenames:dup:" + c, "listed twice");
    seen.add(norm(c));
  }
  if (!/fixed backstory names/i.test(docText) || !/never changed by play/i.test(docText)) fail("codenames:fixed", "the sheet must say the list is fixed backstory names, never changed by play (D196)");
  // forbidden: roster names, codenames, surnames; the 10 vanilla callsigns; vanilla named Trackers; reward names
  const forbid = new Map();
  for (const r of loadRoster()) for (const n of rosterNames(r)) forbid.set(norm(n), "roster " + r.Slot);
  const csv = readText(P("research", "vanilla-voices", "transcripts", "dlc_hunter_lines.csv"));
  for (const x of csv.matchAll(/known among Trackers as ([A-Za-z][A-Za-z' -]*?)\./g)) forbid.set(norm(x[1]), "vanilla Starjacker callsign");
  for (const x of csv.matchAll(/^sfbgs003_npc[mfx]([a-z0-9]+),/gm)) forbid.set(norm(x[1]), "vanilla named Tracker");
  for (const n of rewardNameSet()) forbid.set(norm(n.name), "reward name (" + n.where + ")");
  for (const c of list) {
    const k = norm(c);
    const k2 = k.replace(/[^a-z0-9]/g, "");
    for (const [f, why] of forbid) {
      if (f === k || f.replace(/[^a-z0-9]/g, "") === k2) fail("codenames:clash:" + c, "equals a " + why + " name");
    }
  }
}

function ruleRecruit() {
  const roster = loadRoster();
  const want = roster.filter((r) => r.Kind === "tier boss" || r.Kind === "rival").map((r) => r.Slot).sort();
  const flagged = roster.filter((r) => /^yes/.test(String(r.flags["Recruitable (D192)"] || ""))).map((r) => r.Slot).sort();
  const got = table(T, "recruit").rows.map((r) => r.Slot).sort();
  if (JSON.stringify(got) !== JSON.stringify(want)) fail("recruit:list", "recruit list " + JSON.stringify(got) + " is not the 4 tier bosses and 2 rivals " + JSON.stringify(want));
  if (JSON.stringify(got) !== JSON.stringify(flagged)) fail("recruit:roster", "recruit list differs from the roster's Recruitable column " + JSON.stringify(flagged));
  if (want.length !== 6) fail("recruit:roster", "the roster has " + want.length + " tier bosses and rivals, D192 names 6");
  // drop table: every roster hunter once; minors: no unique, no legendary roll, never converted
  const drops = new Map(table(T, "drops").rows.map((r) => [r.Slot, r]));
  const uniqOwners = new Set(table(T, "uniques").rows.map((r) => r.Owner));
  for (const r of roster.filter((x) => x.Kind !== "leader (not a hunter)")) {
    const d = drops.get(r.Slot);
    if (!d) {
      fail("drops:" + r.Slot, "named hunter missing from the drop table");
      continue;
    }
    if (r.Kind === "minor") {
      if (!/^none \(D193\)$/.test(d["Signature weapon"]) || !/^none \(D193\)$/.test(d["Signature set"])) fail("drops:" + r.Slot, "a minor has signature gear in the drop table (D193)");
      if (!/^never/.test(d["Legendary roll"])) fail("drops:" + r.Slot, "a minor's legendary roll must be never (D193)");
      if (!/^never/.test(d.Converted)) fail("drops:" + r.Slot, "a minor is never recruitable (D192)");
      if (uniqOwners.has(r.Slot)) fail("drops:" + r.Slot, "a minor owns a unique (D193)");
    } else if (!/^(crew|never)/.test(d.Converted)) fail("drops:" + r.Slot, "Converted cell must say crew or never");
    const conv = /^crew/.test(d.Converted);
    if (conv !== want.includes(r.Slot)) fail("drops:" + r.Slot, "Converted cell disagrees with the recruit list");
    if (!/^none/.test(d["Legendary roll"]) && r.Kind !== "minor") fail("drops:" + r.Slot, "named hunters never drop random legendaries (D178)");
  }
  for (const s of drops.keys()) if (!roster.some((r) => r.Slot === s)) fail("drops:" + s, "slot not in docs/roster.md");
}

function ruleRanks() {
  const ranks = table(T, "ranks").rows;
  const byRank = new Map(ranks.map((r) => [r.Rank, r]));
  for (const n of ["1", "2", "3"]) {
    const r = byRank.get(n);
    if (!r) fail("ranks:" + n, "rank " + n + " row missing");
  }
  for (const n of ["2", "3"]) {
    const r = byRank.get(n);
    if (r && !/board contracts/i.test(r["How you get it"])) fail("ranks:" + n, "rank " + n + " must rise with board contracts (D197)");
    if (r && !/Rank\dContracts/.test(r.Globals)) fail("ranks:" + n, "rank " + n + " contract count must be a global");
  }
  const r4 = byRank.get("4");
  if (!r4 || !/only/i.test(r4["How you get it"]) || !/own side's finale/i.test(r4["How you get it"])) fail("ranks:4", "rank 4 must come only from your own side's finale (D197)");
  if (r4 && /contract/i.test(r4.Contracts.replace(/none/i, "")) ) fail("ranks:4", "rank 4 must not come from contracts");
  const rules = table(T, "rank-rules").rows;
  const has = (re, d) => rules.some((r) => re.test(r.Rule) && r.Decisions.includes(d));
  if (!has(/^Ranks 1-3 come from board contracts/i, "D197")) fail("ranks:rule1", "rule: ranks 1-3 from board contracts (D197)");
  if (!has(/^Rank 4 only at your own side's finale/i, "D197")) fail("ranks:rule4", "rule: rank 4 only at your own side's finale (D197)");
  if (!has(/joined later.*tops out at rank 3/i, "D197")) fail("ranks:later", "rule: a side joined later tops out at rank 3 (D197)");
  if (!has(/betrayer gets rank 3 after the probation/i, "D197")) fail("ranks:betrayer", "rule: a betrayer gets rank 3 after probation (D197)");
  // endings: own finale gives 4, betrayals give 3
  const D180 = decisionText(decisions, "D180");
  for (const e of table(T, "endings").rows) {
    if (/^X/.test(e.Ending)) continue;
    const want = /^(T5|F4)$/.test(e.Ending) ? "3" : "4";
    if (!e.Rank.startsWith(want)) fail("ranks:ending:" + e.Ending, "rank is '" + e.Rank + "', want " + want + " (D197)");
    if (want === "3" && !/probation/i.test(e.Rank)) fail("ranks:ending:" + e.Ending, "a betrayer's rank 3 comes after the probation job (D197)");
    const title = (e.Rank.match(/\(([^)]+)\)/) || [])[1];
    if (title && !D180.includes(title)) fail("ranks:title:" + e.Ending, "rank title '" + title + "' is not one of D180's");
  }
  for (const r of ranks) for (const t of [r.Trackers, r.Fleet]) if (!D180.includes(t)) fail("ranks:title:" + r.Rank, "rank title '" + t + "' is not one of D180's");
}

function ruleVenator() {
  const v = table(T, "venator").rows;
  const trig = v.find((r) => /trigger/i.test(r.Part));
  if (!trig || !/your own price/i.test(trig.Rule) || !/band 4/i.test(trig.Rule) || !/floor/i.test(trig.Rule) || !/never counts/i.test(trig.Rule) || !trig.Decisions.includes("D194")) fail("venator:trigger", "the trigger must be your own price at band 4, never the story floor (D194)");
  const pay = v.find((r) => /payoff/i.test(r.Part));
  if (!pay || !/at most once per in-game day/i.test(pay.Rule) || !pay.Decisions.includes("D198")) fail("venator:cap", "the payoff must be capped at once per in-game day (D198)");
  if (pay && !/strike the director sends anyway/i.test(pay.Rule)) fail("venator:cap", "payoffs only from strikes the director sends anyway (D198)");
  if (pay) {
    const tm = table(loadTuning(), "timers").rows.find((r) => r.ID === "TM-17");
    if (!tm || !/at most once per in-game day/i.test(tm.Value)) fail("venator:tuning", "docs/tuning.md TM-17 does not hold the cap");
    if (!/at most 1 per in-game day/.test(pay.Value)) fail("venator:cap", "the Value cell must give at most 1 per in-game day");
  }
  const g = globalsTable().get("SkTr_G_Venator_PayoffsPerDay");
  if (!g || Number(g.Default) !== 1) fail("venator:cap", "SkTr_G_Venator_PayoffsPerDay must default to 1");
}

function ruleEscape() {
  const e = table(T, "escape").rows;
  const opts = e.filter((r) => !/fallback/i.test(r.Option));
  if (opts.length !== 4) fail("escape:count", e.length + " rows; D185 gives four options");
  if (!/take \*\*one\*\* of the four options \(D204\)/.test(docText)) fail("escape:one", "the sheet must say you take one of the four (D204), not two");
  const contact = e.find((r) => /contact/i.test(r.Option));
  if (!contact || !/each once/i.test(contact.Option) || !/all three contacts taken/i.test(contact["Used up when"])) fail("escape:contact", "each contact once; used up when all three are taken (D204)");
  const perk = e.find((r) => /Slipped the Cuffs/.test(r.Option));
  if (!perk || !/rank 3/i.test(perk["Used up when"])) fail("escape:perk", "the perk is used up at rank 3 (D204)");
  const ship = e.find((r) => /ship/i.test(r.Option));
  if (!ship || !/fleet is full/i.test(ship["Used up when"])) fail("escape:ship", "the ship is not offered with a full fleet (D204)");
  const books = e.find((r) => /books/i.test(r.Option));
  if (!books || !/^never/i.test(books["Used up when"])) fail("escape:books", "books stay available every escape (D204)");
  const fb = e.find((r) => /fallback/i.test(r.Option));
  if (!fb || !/captor's purse/i.test(fb["What you get"]) || !fb.Decisions.includes("D204")) fail("escape:fallback", "with nothing left, credits from the captor's purse (D204)");
  for (const r of opts) if (!r.Decisions.includes("D204")) fail("escape:" + r.ID, "option row must cite D204");
}

function ruleDeathThreat() {
  const ch = table(T, "challenges").rows;
  const minor = ch.find((r) => /Death Threat/.test(r.Contract) && /minor/i.test(r.Target));
  if (!minor) return fail("deaththreat:minor", "no Death Threat row for a minor hunter");
  if (!/double the purse/i.test(minor.Pays) || !/"Wow" pay/.test(minor.Pays)) fail("deaththreat:minor", "pays must be double the purse plus the \"Wow\" pay (D206)");
  if (!/^no item/i.test(minor.Item)) fail("deaththreat:minor", "a Death Threat on a minor gives no item (D206)");
  if (!minor.Decisions.includes("D206")) fail("deaththreat:minor", "row must cite D206");
  const boss = ch.find((r) => /Death Threat/.test(r.Contract) && /boss/i.test(r.Target));
  if (!boss || !/top-stage set/i.test(boss.Item)) fail("deaththreat:boss", "boss or story hunter: the top-stage set (spec §11)");
}

function ruleRoomLoss() {
  const rm = table(T, "rooms").rows;
  const r = rm.find((x) => /no outpost/i.test(x["Place or item"]));
  if (!r) return fail("roomloss:row", "no row for a lost room with no outpost");
  if (!/waits in our own storage cell/i.test(r["What it is"])) fail("roomloss:storage", "the crate must wait in our own storage cell (D207)");
  if (!/first build the outpost Ledger Wall/i.test(r["What it is"]) && !/first built/i.test(r.Unlock)) fail("roomloss:when", "the crate appears when the outpost Ledger Wall is first built (D207)");
  if (!r.Decisions.includes("D207")) fail("roomloss:cite", "row must cite D207");
  const withOutpost = rm.find((x) => /with an outpost/i.test(x["Place or item"]));
  if (!withOutpost || !/unlocks at once/i.test(withOutpost["What it is"]) || !withOutpost.Decisions.includes("D199")) fail("roomloss:outpost", "with an outpost the wall unlocks at once (D199)");
}

function ruleBand4() {
  const want = d222();
  const r = table(T, "commendations").rows.find((x) => x.Name === want.band4);
  if (!r) return fail("band4:name", "no Commendation named '" + want.band4 + "' (D222)");
  if (!/only/i.test(r["Awarded when"]) || !/your own price reaches band 4/i.test(r["Awarded when"])) fail("band4:award", "awarded only when your own price reaches band 4 (D208)");
  if (!/story's finale floor never counts/i.test(r["Awarded when"])) fail("band4:floor", "the story floor must never count (D208, D194)");
  if (!r.Decisions.includes("D208")) fail("band4:cite", "row must cite D208");
}

function ruleRank4Room() {
  const ends = table(T, "endings").rows;
  const want = ["T1", "T2", "T3", "T4", "S1", "S2", "S3", "F1", "F2", "F3", "T5", "F4"];
  const rooms = table(T, "named").rows.filter((r) => /side room/i.test(r.Kind)).map((r) => r.Name);
  for (const id of want) {
    const e = ends.find((r) => r.Ending === id);
    if (!e) {
      fail("rank4room:" + id, "ending missing from the endings table");
      continue;
    }
    if (!rooms.some((n) => e.Room.startsWith(n))) fail("rank4room:" + id, "room is '" + e.Room + "'; every ending, betrayers included, gets the side's room (D209)");
  }
  for (const id of ["X1", "X2"]) {
    const e = ends.find((r) => r.Ending === id);
    if (!e || !/^none/.test(e.Room)) fail("rank4room:" + id, "X1 and X2 get no bundle (D203)");
  }
  const r4 = table(T, "ranks").rows.find((r) => r.Rank === "4");
  if (!r4 || !/title plus one small perk/i.test(r4.Service)) fail("rank4room:service", "rank 4 gives a title plus one small perk (D209)");
  if (r4 && /(room|office|berth)/i.test(r4.Service)) fail("rank4room:service", "the room is not a rank-4 service (D209)");
  const n = table(T, "rank4-options").rows.length;
  if (n < 2 || n > 3) fail("rank4room:options", n + " rank-4 perk options; D209 asks 2-3 for Stephen");
  const rr = table(T, "rank-rules").rows.find((r) => /room is an ending reward/i.test(r.Rule));
  if (!rr || !rr.Decisions.includes("D209")) fail("rank4room:rule", "rule row: the room is an ending reward, not a rank-4 service (D209)");
}

function ruleBands() {
  const t = decisionText(decisions, "D187");
  const m = t.match(/Band after: Tracker kill (\d), deal (\d), mercy (\d), arrest (\d); Fleet kill (\d), deal (\d), records kept (\d); betrayals \(T5, F4\) (\d), then (\d)/);
  if (!m) throw new Error("D187 band-after sentence not found");
  const want = { T1: m[1], T2: m[2], T3: m[3], T4: m[4], S1: m[1], S2: m[3], S3: m[4], F1: m[5], F2: m[6], F3: m[7], T5: m[8] + "/" + m[9], F4: m[8] + "/" + m[9] };
  for (const e of table(T, "endings").rows) {
    if (!(e.Ending in want)) continue;
    const nums = valueNumbers(e["Band after"]).join("/");
    if (nums !== want[e.Ending]) fail("bands:" + e.Ending, "band after is " + nums + ", D187 says " + want[e.Ending]);
  }
  if (!/higher of the ending band and the band from your vanilla bounty/i.test(docText)) fail("bands:vanilla", "the sheet must apply D220's higher-band rule");
}

function ruleOutputs() {
  const need = ["pay", "pay-mods", "drops", "uniques", "named", "recruit", "venator", "ranks", "rank-rules", "rank4-options", "perks", "escape", "contacts", "challenges", "commendations", "endings", "rooms", "name-options", "codenames", "story", "costs", "globals", "awaiting", "answers", "records"];
  for (const n of need) {
    const t = T.get(n);
    if (!t || !t.rows.length) fail("outputs:" + n, "table missing or empty");
  }
  if (failures.length) return;
  for (const r of table(T, "pay").rows) for (const c of ["L10", "L30", "L60"]) if (!String(r[c]).trim()) fail("outputs:pay:" + r.ID, c + " empty");
  for (const r of table(T, "uniques").rows) {
    for (const c of ["Owner", "Piece", "Name", "Base (plan; verify G-50)", "Effects (plan)", "Stages (dossiers.md self-upgrade track)", "Tier method"]) if (!String(r[c] || "").trim()) fail("outputs:uniques:" + r.ID, c + " empty");
  }
  for (const r of table(T, "ranks").rows) if (!String(r.Contracts).trim()) fail("outputs:ranks:" + r.Rank, "contracts per rank empty");
  const ans = new Set(table(T, "answers").rows.map((r) => r.Decision));
  for (let n = 192; n <= 209; n++) {
    if (n === 200 || n === 205) continue;
    if (!ans.has("D" + n)) fail("outputs:answers:D" + n, "answer row missing");
  }
  const story = table(T, "story").rows.map((r) => r.Source).join(" ");
  for (const s of ["Sworn", "Buy-In", "Board contracts", "Eleos", "Big Score", "Counting Room", "Kidnap", "Open Season"]) if (!story.includes(s)) fail("outputs:story:" + s, "story reward row missing");
  const recs = table(T, "records").rows;
  if (!recs.some((r) => r["Record type"] === "Total")) fail("outputs:records", "record count has no total");
}

function ruleRecords() {
  const recs = table(T, "records").rows;
  const total = recs.find((r) => r["Record type"] === "Total");
  const body = recs.filter((r) => r !== total);
  for (const col of ["Preferred", "Fallback"]) {
    const sum = body.reduce((a, r) => a + Number(r[col]), 0);
    if (!total || Number(total[col]) !== sum) fail("records:total:" + col, "rows add up to " + sum + ", total says " + (total && total[col]));
  }
  const find = (re) => body.find((r) => re.test(r.What));
  const u = table(T, "uniques").rows;
  const weapons = u.filter((r) => r.Piece === "weapon").length;
  const pieces = u.filter((r) => r.Piece === "set").reduce((a, r) => a + (String(r["Stages (dossiers.md self-upgrade track)"]).match(/stage \d/g) || []).length, 0);
  const w = find(/signature weapons/);
  if (!w || Number(w.Preferred) !== weapons || Number(w.Fallback) !== weapons * 4) fail("records:weapons", "WEAP row must be " + weapons + " / " + weapons * 4);
  const a = find(/signature set pieces/);
  if (!a || Number(a.Preferred) !== pieces || Number(a.Fallback) !== pieces * 4) fail("records:pieces", "set pieces row must be " + pieces + " / " + pieces * 4);
  const gl = find(/globals/);
  const ng = table(T, "globals").rows.length;
  if (!gl || Number(gl.Preferred) !== ng) fail("records:globals", "GLOB row must equal the " + ng + " globals listed");
  const pk = find(/Venator perk/);
  const np = table(T, "perks").rows.length + table(T, "recruit").rows.length;
  if (!pk || Number(pk.Preferred) !== np) fail("records:perks", "PERK row must equal perks (" + table(T, "perks").rows.length + ") + crew perks (" + table(T, "recruit").rows.length + ")");
  const cm = find(/Commendation lines/);
  if (!cm || Number(cm.Preferred) !== table(T, "commendations").rows.length) fail("records:commendations", "MESG row must equal the Commendations");
  if (weapons !== 9 || u.filter((r) => r.Piece === "set").length !== 9) fail("records:uniques", "D181: 18 uniques = 9 weapons + 9 sets");
}

function ruleAwaiting() {
  const aw = table(T, "awaiting").rows;
  const ids = new Set(aw.map((r) => r.ID));
  for (const r of aw) {
    if (!String(r.Suggestion).trim() || !String(r.Reason).trim()) fail("awaiting:" + r.ID, "item needs a suggestion and a reason");
  }
  const where = aw.map((r) => r.Where).join(" || ");
  for (const [name, t] of T) {
    if (name === "awaiting" || name === "globals") continue;
    for (const r of t.rows) {
      const id = rowId(r);
      for (const [c, v] of Object.entries(r)) {
        if (!isAwaiting(v)) continue;
        const ref = [...String(v).matchAll(/\b([AVQ]-\d{2})\b/g)].map((m) => m[1]);
        const ok = ref.some((x) => ids.has(x)) || new RegExp("\\b" + String(id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(where);
        if (!ok) fail("awaiting:" + name + ":" + id, "'" + c + "' awaits Stephen but no §17 item lists it");
      }
    }
  }
  // an item §17 records as decided (its Decided cell cites a Decided row) is awaited by no cell any more
  for (const r of aw) {
    const cites = [...String(r.Decided || "").matchAll(/\bD(\d{2,3})\b/g)].map((m) => "D" + m[1]);
    const decided = cites.some((d) => decisions.has(d) && /^Decided/.test(decisions.get(d).status));
    if (!decided) continue;
    for (const [name, t] of T) {
      if (name === "awaiting") continue;
      for (const row of t.rows) {
        for (const v of Object.values(row)) {
          if (isAwaiting(v) && new RegExp("\\b" + r.ID + "\\b").test(v)) fail("awaiting:stale:" + r.ID, name + " " + rowId(row) + " still awaits " + r.ID + ", which §17 records as decided (" + cites.join(", ") + ")");
        }
      }
    }
  }
  // a global whose default awaits a value is named by a row that awaits that value
  const valueRows = [];
  for (const [name, t] of T) if (name !== "globals" && name !== "awaiting") for (const r of t.rows) if (Object.values(r).some(isAwaiting)) valueRows.push(r);
  for (const g of table(T, "globals").rows) {
    if (!isAwaiting(g.Default)) continue;
    if (!valueRows.some((r) => globalsIn(r.Globals || "").includes(g.Global))) fail("awaiting:global:" + g.Global, "global awaits a value but no awaiting row names it");
  }
}

const RULES = {
  "dids-a": () => ruleDids(178, 204, ["D200"]),
  "dids-b": () => ruleDids(206, 209, []),
  cites: ruleCites,
  names: ruleNames,
  clash: ruleClash,
  lint: ruleLint,
  selfonly: ruleSelfOnly,
  globals: ruleGlobals,
  pay: rulePay,
  costs: ruleCosts,
  codenames: ruleCodenames,
  recruit: ruleRecruit,
  ranks: ruleRanks,
  venator: ruleVenator,
  escape: ruleEscape,
  deaththreat: ruleDeathThreat,
  roomloss: ruleRoomLoss,
  band4: ruleBand4,
  rank4room: ruleRank4Room,
  bands: ruleBands,
  outputs: ruleOutputs,
  records: ruleRecords,
  awaiting: ruleAwaiting,
};

run(async () => {
  if (!RULES[RULE]) throw new Error("unknown --rule " + RULE + "; one of " + Object.keys(RULES).join(", "));
  RULES[RULE]();
  const [token, control] = TOKENS[RULE];
  decide(argv, failures, token, control);
});
