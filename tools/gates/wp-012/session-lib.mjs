// WP-012: read the harness logs of the bor sessions (tests/gates/WP-012/bor/proto/SkTr_Harness012.psc) and judge
// each question. Used by check-session.mjs (one gate each) and record-answer.mjs (the Yes/No/Partial answers).
// Log lines: SKTR|H012|REC|<what>|k=v k=v ...; SKTR|H012|<item>|PASS|FAIL ...; SKTR|H012|shot|name=<n>;
// SKTR|DONE|H012|session=<id> mode=<MODE> pass=<n> fail=<n>. Papyrus prints floats as 7.000000 and bools as True.
import fs from "node:fs";
import path from "node:path";

export const SESSIONS = ["apply", "reload", "aged", "aliasv2", "eyes"];
export const USER_LOG = "SkTr_Harness012.user.log";
export const STACK_RE = /suspended stack count is over|dumping stacks|stack too deep/i;
export const EYES_ITEMS = ["hud-token", "hud-plain", "scanner-token", "dialogue-token", "terminal-alias", "terminal-token",
  "slate-alias", "slate-token-number", "notice-alias-number", "subtitle-alias", "outfit-suit", "appearance-copied", "scar-visible"];
export const EYES_SHOTS = ["hud-A-token", "hud-P-plain", "hud-C-control", "hud-Moniker-source", "notice", "say-subtitle"];

export function kv(s) {
  const o = {};
  for (const m of String(s).matchAll(/(\w+)=(\S*)/g)) o[m[1]] = m[2];
  return o;
}

export function parseLog(text) {
  const recs = [], checks = [], shots = [];
  let done = null, start = null, operator = false;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.slice(raw.indexOf("SKTR|") >= 0 ? raw.indexOf("SKTR|") : 0);
    let m;
    if ((m = line.match(/^SKTR\|H012\|REC\|([\w-]+)\|(.*)$/))) recs.push({ what: m[1], ...kv(m[2]) });
    else if ((m = line.match(/^SKTR\|H012\|shot\|name=([\w.-]+)/))) shots.push(m[1]);
    else if ((m = line.match(/^SKTR\|DONE\|H012\|(.*)$/))) done = kv(m[1]);
    else if ((m = line.match(/^SKTR\|H012\|START (.*)$/))) start = start || kv(m[1]);
    else if (/^SKTR\|H012\|operator\|ready/.test(line)) operator = true;
    else if ((m = line.match(/^SKTR\|H012\|([\w-]+)\|(PASS|FAIL)\b/))) checks.push({ item: m[1], ok: m[2] === "PASS" });
  }
  return { recs, checks, shots, done, start, operator };
}

export function loadSessions(dir) {
  const out = {};
  for (const sid of SESSIONS) {
    const d = path.join(dir, sid);
    const read = (f) => (fs.existsSync(path.join(d, f)) ? fs.readFileSync(path.join(d, f), "utf8") : null);
    const log = read(USER_LOG);
    out[sid] = { present: log !== null, raw: log || "", log: parseLog(log || ""), papyrus: read("papyrus.log") || "", exit: kv((read("exit.txt") || "").replace(/\r?\n/g, " ")), shotsTxt: read("shots.txt") || "" };
  }
  return out;
}

const num = (v) => (v === undefined ? NaN : Number.parseFloat(v));
const yes = (v) => String(v).toLowerCase() === "true";
export const reads = (s, tag, who) => s.log.recs.filter((r) => r.what === "read" && r.tag === tag && r.who === who);
const one = (s, tag, who) => reads(s, tag, who)[0];

// hunter A carries every change that can be read back
export function intactA(r) {
  return !!r && num(r.av_plain) === 7 && num(r.av_copy) === 11 && yes(r.kw) && yes(r.suit) && num(r.slates) === 3;
}

// bor b23 (PROVEN): GetValue on a parked, unloaded actor returns 0 for every AV, even before the first save;
// the same actor brought in front of the player reads 7 and 11. So AVs are judged on the -front records only;
// parked/in-hold records must still keep the keyword, suit and slates.
export function intactParked(r) {
  return !!r && yes(r.kw) && yes(r.suit) && num(r.slates) === 3;
}

export function judgeRun(S, sid) {
  const s = S[sid];
  const f = [];
  if (!s.present) return [`${sid}: no user log`];
  if (!s.log.done) f.push(`${sid}: no DONE line`);
  else if (s.log.done.session !== sid) f.push(`${sid}: DONE names session ${s.log.done.session}`);
  if (s.exit.EXIT_REASON && s.exit.EXIT_REASON !== "SELF") f.push(`${sid}: EXIT_REASON=${s.exit.EXIT_REASON}`);
  if (!s.exit.EXIT_REASON) f.push(`${sid}: no exit.txt EXIT_REASON`);
  return f;
}

export function judgeArrays(S) {
  const s = S.apply, f = [];
  const rows = s.log.recs.find((r) => r.what === "struct-array");
  const first = s.log.recs.find((r) => r.what === "struct-row" && r.at === "first");
  const last = s.log.recs.find((r) => r.what === "struct-row" && r.at === "last");
  if (!rows || Number(rows.rows) !== 40) f.push(`struct array rows=${rows ? rows.rows : "missing"} (want 40)`);
  if (!first || first.index !== "0" || first.label !== "row0" || !yes(first.flag) || num(first.weight) !== 0 || !yes(first.who_set)) f.push("first struct row differs from the spec");
  if (!last || last.index !== "39" || last.label !== "row39" || yes(last.flag) || num(last.weight) !== 19.5 || !yes(last.who_set)) f.push("last struct row differs from the spec");
  const news = Object.fromEntries(s.log.recs.filter((r) => r.what === "array-new").map((r) => [r.n, r]));
  for (const n of ["64", "128", "129", "256", "1000", "0"]) if (!news[n]) f.push(`no array-new line for n=${n}`);
  const add = s.log.recs.find((r) => r.what === "array-add");
  if (!add) f.push("no array-add line");
  const spell = s.log.recs.find((r) => r.what === "addspell");
  if (!spell || !yes(spell.called)) f.push("no addspell line");
  const works = (n) => news[n] && !yes(news[n].none) && Number(news[n].len) === Number(n);
  const facts = { struct_rows: rows ? Number(rows.rows) : 0, new64: !!works("64"), new128: !!works("128"), new129: !!works("129"),
    new256: !!works("256"), new1000: !!works("1000"), add300_len: add ? Number(add.len) : 0 };
  facts.cap = facts.new1000 ? ">=1000" : facts.new256 ? "256..999" : facts.new129 ? "129..255" : facts.new128 ? "128" : facts.new64 ? "64..127" : "<64";
  return { f, facts };
}

export function judgeFill(S) {
  const f = [];
  const fill = (sid, tag) => S[sid].log.recs.find((r) => r.what === "fill" && r.tag === tag);
  const want = [["apply", "sge-flags"], ["apply", "sge-noflags"], ["apply", "dead-flags"], ["apply", "dead-noflags"],
    ["aliasv2", "v2-old-alias"], ["aliasv2", "v2-added-on-load"], ["aliasv2", "v2-added-by-script"]];
  const facts = {};
  for (const [sid, tag] of want) {
    const r = fill(sid, tag);
    if (!r) { f.push(`no fill line ${tag} in ${sid}`); continue; }
    facts[tag] = { running: yes(r.running), filled: yes(r.filled), match: yes(r.match), dead: yes(r.dead) };
  }
  return { f, facts };
}

export function judgeKill(S) {
  const s = S.apply, f = [];
  const rounds = s.log.recs.filter((r) => r.what === "kill");
  if (rounds.length !== 5) f.push(`kill rounds=${rounds.length} (want 5)`);
  for (const r of rounds) {
    if (Number(r.spawned) !== 20 || Number(r.dead) !== 20) f.push(`round ${r.round}: spawned=${r.spawned} dead=${r.dead} (want 20 and 20)`);
    if (Number(r.guarded) !== 20) f.push(`round ${r.round}: guarded=${r.guarded} (want 20)`);
  }
  if (!s.papyrus) f.push("no papyrus.log for the apply session");
  else if (STACK_RE.test(s.papyrus)) f.push("papyrus.log reports a stack dump");
  const rawLost = rounds.reduce((a, r) => a + (20 - Number(r.raw)), 0);
  return { f, facts: { rounds: rounds.length, guarded: rounds.map((r) => Number(r.guarded)), raw: rounds.map((r) => Number(r.raw)), raw_lost: rawLost } };
}

export function judgePersist(S) {
  const f = [];
  if (!intactParked(one(S.apply, "apply-after", "A"))) f.push("apply-after: hunter A does not carry the changes (the apply step failed)");
  if (!intactParked(one(S.reload, "reload-parked", "A"))) f.push("reload-parked: hunter A lost a change after save, quit and load");
  for (const tag of ["reload-front"]) if (!intactA(one(S.reload, tag, "A"))) f.push(`${tag}: hunter A lost a change after save, quit and load`);
  const b = one(S.reload, "reload-parked", "B");
  if (!b || !yes(b.dead)) f.push("reload-parked: hunter B is not dead");
  return { f, facts: { reload_front_A: intactA(one(S.reload, "reload-front", "A")) ? "intact" : "changed" } };
}

export function judgeHold(S) {
  const f = [];
  const days = S.reload.log.recs.find((r) => r.what === "days" && r.tag === "reload");
  if (!days || !(num(days.passed) >= 30)) f.push(`game days passed=${days ? days.passed : "missing"} (want >= 30)`);
  const visit = S.aged.log.recs.find((r) => r.what === "visit" && r.tag === "aged");
  if (!visit || !yes(visit.in_hold)) f.push("aged: the player did not reach the holding cell");
  const applyVisit = S.apply.log.recs.find((r) => r.what === "visit" && r.tag === "apply");
  if (!applyVisit || !yes(applyVisit.in_hold)) f.push("apply: the player did not visit the holding cell (its detach time never started)");
  if (!intactParked(one(S.aged, "aged-in-hold", "A"))) f.push("aged-in-hold: hunter A reverted");
  for (const tag of ["aged-front"]) if (!intactA(one(S.aged, tag, "A"))) f.push(`${tag}: hunter A reverted`);
  for (const tag of ["aged-in-hold", "aged-front"]) { const b = one(S.aged, tag, "B"); if (!b || !yes(b.dead)) f.push(`${tag}: hunter B is not dead`); }
  return { f, facts: { days_passed: days ? num(days.passed) : null } };
}

export function judgeReset(S) {
  const f = [];
  const g = (tag, who) => one(S.apply, tag, who);
  const b = g("reset-before", "R"), a = g("reset-after", "R"), db = g("reset-dead-before", "RD"), da = g("reset-dead-after", "RD");
  const pos = S.apply.log.recs.find((r) => r.what === "reset-pos");
  if (!b || !a || !db || !da || !pos) f.push("Reset() lines missing");
  if (b && !(num(b.av_plain) === 5 && yes(b.kw) && num(b.slates) === 2)) f.push("reset-before: the changes were not applied");
  if (db && !yes(db.dead)) f.push("reset-dead-before: the actor is not dead");
  const eff = (k, keep) => (a ? (keep(a) ? "kept" : "reverted") : "unknown");
  const facts = a && da && pos ? {
    av: eff("av", (x) => num(x.av_plain) === 5), keyword: eff("kw", (x) => yes(x.kw)), outfit: eff("suit", (x) => yes(x.suit)),
    inventory: eff("slates", (x) => num(x.slates) === 2), position: yes(pos.back_home) ? "reverted" : "kept",
    dead: yes(da.dead) ? "kept" : "revived",
  } : {};
  return { f, facts };
}

export function judgeEyesRun(S) {
  const s = S.eyes, f = [];
  for (const n of EYES_SHOTS) {
    if (!s.log.shots.includes(n)) f.push(`no shot line ${n}`);
    if (!new RegExp(`^eyes-${n} exit=0 SHOT .*sha256=[0-9a-f]{64}`, "m").test(s.shotsTxt)) f.push(`no saved capture eyes-${n} in shots.txt`);
  }
  if (!s.log.operator) f.push("the operator part never started");
  return { f, facts: { shots: s.log.shots.length } };
}

export function judgeEyes(eyes) {
  const f = [];
  const items = (eyes && eyes.items) || {};
  for (const i of EYES_ITEMS) if (!["yes", "no", "unclear"].includes(items[i])) f.push(`eyes item ${i} not recorded`);
  if (!eyes || !["stephen", "computer-use"].includes(eyes.by)) f.push("eyes.json does not say who looked (by: stephen or computer-use)");
  return { f, items };
}

// Yes / Partial / No from a list of yes|no|unclear items
export function tri(vals) {
  if (vals.length && vals.every((v) => v === "yes")) return "Yes";
  if (vals.some((v) => v === "yes")) return "Partial";
  return "No";
}
