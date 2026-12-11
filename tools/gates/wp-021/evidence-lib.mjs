// Readers for the WP-021 bor evidence (tests/gates/WP-021/evidence/ as wp021_runs.py writes it) and the tables of
// docs/parts/WP-021/gate-results.md that are measured from it. Used by check-sessions, check-stability and
// check-results. Every number here is measured from the evidence files, never copied from a brief.
import path from "node:path";
import { existsSync } from "node:fs";
import { readText, readJson, SESSIONS } from "./lib.mjs";

const STAMP_RE = /^\[(\d{1,2}):(\d{2}):(\d{2})\]\s?(.*)$/;

// [hh:mm:ss] text lines -> [{s, text}] with s in seconds, rolling over midnight.
export function stamped(text) {
  const out = [];
  let last = null, add = 0;
  for (const raw of (text || "").split(/\r?\n/)) {
    const m = STAMP_RE.exec(raw);
    if (!m) { if (raw.trim()) out.push({ s: last, text: raw }); continue; }
    let s = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + add;
    if (last !== null && s < last - 43200) { add += 86400; s += 86400; }
    last = s;
    out.push({ s, text: m[4] });
  }
  return out;
}

// The value of key=... in a detail string; values may hold spaces (cell=[Cell <X (000125B6)>]) up to the next key=.
export function kv(detail, key) {
  const m = new RegExp("(?:^|\\s)" + key + "=(.*?)(?=\\s[\\w-]+=|$)", "i").exec(detail || "");
  return m ? m[1].trim() : null;
}

export function parseUserLog(text) {
  const r = { start: null, checks: [], recs: [], hbs: [], hold: null, done: null, notes: [] };
  for (const { s, text: t } of stamped(text)) {
    let m;
    if ((m = /SKTR\|H021\|START\b(.*)$/i.exec(t))) {
      r.start = { s, session: kv(m[1], "session"), mode: kv(m[1], "mode"), when: kv(m[1], "when"), made_by: kv(m[1], "made_by") };
    } else if ((m = /SKTR\|H021\|REC\|([\w-]+)\|(.*)$/i.exec(t))) {
      r.recs.push({ s, what: m[1].toLowerCase(), detail: m[2] });
    } else if ((m = /SKTR\|H021\|hb\|(.*)$/i.exec(t))) {
      r.hbs.push({ s, n: Number(kv(m[1], "n")), t: Number(kv(m[1], "t")), gap: Number(kv(m[1], "gap")) });
    } else if ((m = /SKTR\|H021\|hold\|BEGIN\b(.*)$/i.exec(t))) {
      r.hold = { s, seconds: Number(kv(m[1], "seconds")), every: Number(kv(m[1], "every")) };
    } else if ((m = /SKTR\|DONE\|H021\|(.*)$/i.exec(t))) {
      r.done = { s, mode: kv(m[1], "mode"), pass: Number(kv(m[1], "pass")), fail: Number(kv(m[1], "fail")) };
    } else if ((m = /SKTR\|H021\|NOTE\b(.*)$/i.exec(t))) {
      r.notes.push({ s, text: m[1].trim() });
    } else if ((m = /SKTR\|H021\|([\w-]+)\|(PASS|FAIL)\b\s?(.*)$/i.exec(t))) {
      r.checks.push({ s, item: m[1].toLowerCase(), ok: m[2].toUpperCase() === "PASS", detail: m[3] });
    }
  }
  return r;
}

export function checkOk(log, item) {
  const c = log.checks.filter((x) => x.item === item);
  return c.length > 0 && c.every((x) => x.ok);
}

export function exitKv(text) {
  const o = {};
  for (const line of (text || "").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0) o[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  return o;
}

export function outcomeOf(exitReason, done) {
  if (exitReason === "GAME_NEVER_STARTED") return "NEVER_STARTED";
  if (exitReason === "SELF") return done ? "DONE_SELF" : "CRASH";
  if (exitReason === "KILLED_AFTER_DONE") return "KILLED_AFTER_DONE";
  if (exitReason === "KILLED_AT_TIMEOUT") return done ? "KILLED_AFTER_DONE" : "HANG_KILLED";
  return "UNKNOWN";
}

function maybe(file) { return existsSync(file) ? readText(file) : null; }

// Everything one session left. null when runs.json has no entry for it.
export function loadSession(evidence, sid) {
  const runsFile = path.join(evidence, "runs.json");
  const runs = existsSync(runsFile) ? readJson(runsFile) : { sessions: {} };
  const rec = (runs.sessions || {})[sid];
  if (!rec) return null;
  const dir = path.join(evidence, "sessions", sid);
  const userText = maybe(path.join(dir, "SkTr_Harness021.user.log")) || "";
  const log = parseUserLog(userText);
  const exit = exitKv(maybe(path.join(dir, "exit.txt")) || "");
  const papyrus = maybe(path.join(dir, "papyrus.log"));
  const watchText = maybe(path.join(dir, "watch.json"));
  const shots = (maybe(path.join(dir, "shots.txt")) || "").split(/\r?\n/).filter((l) => l.trim() && l.trim() !== "none");
  const overwrite = (maybe(path.join(dir, "overwrite-after.txt")) || "").trim();
  return {
    sid, dir, rec, log, exit, papyrus, shots, overwrite,
    watch: watchText ? JSON.parse(watchText) : null,
    outcome: outcomeOf(exit.EXIT_REASON || "MISSING", !!log.done),
  };
}

// ---------------------------------------------------------------- the Papyrus log

export const PAPYRUS_CATS = [
  ["missing_type", /Unable to get type\s+"?([^\s"]+)"?\s+referenced by the save game|Could not find type\s+"?([^\s"]+)"?\s+in the type table|Cannot open store for class\s+"?([^",\s]+)"?/i],
  ["bind_fail", /unable to bind script|failed to bind|cannot bind/i],
  ["stack_differs", /differs from the in-game resource files/i],
  ["link_fail", /unable to link/i],
];

function severity(t) {
  const m = /^(error|warning)\s*:/i.exec(t);
  return m ? m[1].toLowerCase() : null;
}

// A line the harness or the stand-in wrote itself (never counted as an engine message).
function ours(t) { return /^SkTr_Harness021\s|^SKTR\|/i.test(t); }

export function normalise(t) {
  return t.replace(/\(?[0-9A-Fa-f]{8}\)?/g, "X").replace(/\d+(\.\d+)?/g, "N").replace(/\s+/g, " ").trim().toLowerCase();
}

export function classifyPapyrus(text) {
  const r = { lines: 0, errors: 0, warnings: 0, missing: new Set(), sktrMissing: new Set(), bind_fail: 0, stack_differs: 0,
    link_fail: 0, sktrLines: 0, messages: [] };
  for (const { text: t } of stamped(text || "")) {
    if (!t || !t.trim()) continue;
    r.lines++;
    if (ours(t)) continue;
    const sev = severity(t);
    if (!sev) continue;
    if (sev === "error") r.errors++; else r.warnings++;
    r.messages.push(normalise(t));
    if (/sktr|skiptracer/i.test(t)) r.sktrLines++;
    for (const [cat, re] of PAPYRUS_CATS) {
      const m = re.exec(t);
      if (!m) continue;
      if (cat === "missing_type") {
        const name = (m[1] || m[2] || m[3] || "").trim();
        r.missing.add(name.toLowerCase());
        if (/^sktr/i.test(name)) r.sktrMissing.add(name.toLowerCase());
      } else r[cat]++;
    }
  }
  return r;
}

// ---------------------------------------------------------------- measured tables of gate-results.md

const yn = (b) => (b ? "yes" : "no");
const num = (x) => (x === null || x === undefined || Number.isNaN(x) ? "-" : String(Math.round(x * 10) / 10));

export function stability(s) {
  const L = s.log;
  const every = L.hold ? L.hold.every : null;
  const hold = L.hold ? L.hold.seconds : null;
  const last = L.hbs.length ? L.hbs[L.hbs.length - 1] : null;
  const first = L.hbs.length ? L.hbs[0] : null;
  const span = last ? last.t : 0;
  const wall = last && L.hold && last.s !== null && L.hold.s !== null ? last.s - L.hold.s : 0;
  const maxGap = L.hbs.reduce((a, h) => Math.max(a, h.gap || 0), 0);
  const watchGap = s.watch && s.watch.live ? s.watch.max_gap_wall_s : null;
  const hang = !!(s.watch && s.watch.hang);
  const stable = !!(L.hold && last && span >= hold && wall >= hold - 2 * every && maxGap <= 3 * every
    && (watchGap === null || watchGap <= 3 * every + 10) && !hang && s.outcome === "DONE_SELF" && checkOk(L, "hold-complete"));
  return { every, hold, beats: L.hbs.length, span, wall, maxGap, watchGap, hang, stable, first };
}

export function tableSessions(evidence) {
  return SESSIONS.map((sid) => {
    const s = loadSession(evidence, sid);
    if (!s) return [sid, "not run", "-", "-", "-", "-", "-"];
    if (s.rec.skipped) return [sid, s.rec.mode, yn(s.rec.removed), "SKIPPED", "-", "-", "-"];
    const pass = s.log.checks.filter((c) => c.ok).length, fail = s.log.checks.filter((c) => !c.ok).length;
    return [sid, s.rec.mode, yn(s.rec.removed), s.outcome, `${pass}/${fail}`, s.rec.save_stem || "-",
      s.watch && s.watch.start_seen_s !== null && s.watch.start_seen_s !== undefined ? num(s.watch.start_seen_s) : "-"];
  });
}

export const PAPYRUS_SESSIONS = ["keep-a", "removed-a", "reload-a", "removed-b", "reload-b"];

export function tablePapyrus(evidence) {
  const control = loadSession(evidence, "keep-a");
  const base = new Set(control && control.papyrus ? classifyPapyrus(control.papyrus).messages : []);
  return PAPYRUS_SESSIONS.map((sid) => {
    const s = loadSession(evidence, sid);
    if (!s || !s.papyrus) return [sid, "not run", "-", "-", "-", "-", "-", "-", "-", "-"];
    const c = classifyPapyrus(s.papyrus);
    const fresh = sid === "keep-a" ? "control" : String(new Set(c.messages.filter((m) => !base.has(m))).size);
    return [sid, String(c.lines), String(c.errors), String(c.warnings), String(c.missing.size),
      [...c.sktrMissing].sort().join(", ") || "none", String(c.bind_fail), String(c.stack_differs), String(c.link_fail), fresh];
  });
}

export const STABILITY_SESSIONS = ["keep-a", "removed-a", "reload-a", "removed-b", "reload-b"];

export function tableStability(evidence) {
  return STABILITY_SESSIONS.map((sid) => {
    const s = loadSession(evidence, sid);
    if (!s || s.rec.skipped) return [sid, s ? "SKIPPED" : "not run", "-", "-", "-", "-", "-", "-"];
    const st = stability(s);
    return [sid, num(st.hold), String(st.beats), num(st.span), num(st.wall), num(st.maxGap), s.outcome, yn(st.stable)];
  });
}

export function tableActors(evidence) {
  const rows = [];
  for (const sid of SESSIONS) {
    const s = loadSession(evidence, sid);
    if (!s) continue;
    for (const r of s.log.recs.filter((x) => x.what === "actor")) {
      const d = r.detail;
      rows.push([sid, kv(d, "tag") || "-", kv(d, "role") || "-", kv(d, "exists") === null ? (kv(d, "known") === "0" ? "unknown" : "-") : (kv(d, "exists") === "1" ? "yes" : "no"),
        (kv(d, "deleted") || "-").toLowerCase(), (kv(d, "disabled") || "-").toLowerCase(), (kv(d, "loaded3d") || "-").toLowerCase(),
        kv(d, "base") || "-"]);
    }
  }
  return rows.length ? rows : [["not run", "-", "-", "-", "-", "-", "-", "-"]];
}

export function tableCleanup(evidence) {
  const s = loadSession(evidence, "make-b");
  if (!s || !s.papyrus) return [["not run", "-", "-"]];
  const rows = [];
  for (const { text: t } of stamped(s.papyrus)) {
    const m = /^SKTR\|P021\|(sd-[\w-]+|stood-down)\|(PASS|FAIL)\b\s?(.*)$/i.exec(t || "");
    if (m) rows.push(["stand-in " + m[1].toLowerCase(), m[2].toUpperCase(), m[3].trim() || "-"]);
  }
  for (const c of s.log.checks.filter((x) => x.item.startsWith("cleanup-"))) rows.push(["harness " + c.item, c.ok ? "PASS" : "FAIL", c.detail.trim() || "-"]);
  return rows.length ? rows : [["no cleanup line", "-", "-"]];
}

export const MESSAGE_SESSIONS = ["keep-a", "removed-a", "reload-a", "removed-b", "reload-b"];

// Load message: the captures are counted here; the message column is written by the person who looked (manual).
export function tableMessageCaptures(evidence) {
  return MESSAGE_SESSIONS.map((sid) => {
    const s = loadSession(evidence, sid);
    return [sid, s ? String(s.shots.length) : "not run"];
  });
}

export const TABLES = {
  "Sessions": tableSessions,
  "Papyrus log after removal": tablePapyrus,
  "Stability": tableStability,
  "Spawned actors": tableActors,
  "Cleanup routine (make-b)": tableCleanup,
};

// G-15 answer rule (MASTER-PLAN section 1.1: a gate-check WP records Yes, No or Partial with evidence and the chosen
// branch). Yes: both removals stable and both reloads clean. No: the removal after the cleanup routine is not stable.
// Partial: anything between (for example, stable only after the cleanup routine).
export function ruleAnswer(evidence) {
  const st = (sid) => { const s = loadSession(evidence, sid); return s && !s.rec.skipped ? stability(s).stable : false; };
  const clean = (sid) => { const s = loadSession(evidence, sid); return !!s && !s.rec.skipped && s.outcome === "DONE_SELF" && s.log.checks.every((c) => c.ok); };
  const a = st("removed-a") && clean("reload-a"), b = st("removed-b") && clean("reload-b");
  if (a && b) return "Yes";
  if (!st("removed-b")) return "No";
  return "Partial";
}
