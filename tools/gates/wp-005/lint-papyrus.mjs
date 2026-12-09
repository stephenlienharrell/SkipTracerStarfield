// leaf-prep-b1.1 G1/G2: static lint of the Papyrus drafts (WP-005, WP-006). Rules (ids in brackets):
//  [PAP-DEBUG]    no Debug call other than Debug.Trace, and Debug.Trace only inside SkTr:Log (console-safe UI, P-01)
//  [PAP-NAME]     ScriptName equals the path: SkTr/<Name>.psc is SkTr:<Name>, SkTr/<System>/<Name>.psc is
//                 SkTr:<System>:<Name> with <System> a MASTER-PLAN §2.1 folder, nothing deeper; Fragments/<Kind>/<Name>.psc
//                 is Fragments:<Kind>:<Name> (§2.4 path rule, contract rev 2)
//  [PAP-COLLIDE]  no top-level SkTr:<X> while SkTr/<X>/ holds helpers (a script and a namespace of one name: unproven
//                 with the pinned compiler, so avoided until the bor compile shows it works)
//  [PAP-FRAG]     each fragment's code holds exactly one call and nothing else (§2.4, P-18)
//  [PAP-GUARD]    between LockGuard/TryLockGuard and its end: no MoveTo, Enable, Disable, Wait, Start(, Stop(, Show(,
//                 no call into another object or script (rule a), and guards named after Ledger, Memory, Roster, Director
//                 taken in that order (rule b) (§2.4, E-02, P-17)
//  [PAP-ARRAY]    every "new T[n]" has a literal or AutoReadOnly size of at most 100 (cap 128, E-07)
//  [PAP-ONINIT]   no Event OnInit in our scripts: one-time setup goes in OnQuestInit (E-01, P-12)
//  [PAP-LOGSTR]   a SkTr:Log call whose arguments build a string (+) sits inside "If Log.<Level>On()" (P-01)
//  [PAP-SKTR]     "SKTR|" text appears only in SkTr:Log, so every machine-line format lives in one place
//  [PAP-TAG]      every human log tag is one tools/pc/sktr_log.py recognises (its OUR_TAGS_RE)
//  [PAP-BLOCK]    If/While/Function/Event/State/LockGuard/TryLockGuard blocks are balanced
//  [PAP-DEBUGREF] only SkTr:Debug, SkTr:Test:*, SkTr:CoreQuest and the two debug fragment sets refer to SkTr:Debug,
//                 SkTr_DebugCmd or SkTr_Test_* (WP-006, TP-35)
//  [PAP-WAIT]     no Utility.Wait outside SkTr/Test (events and timers only, §2.4)
//  [PAP-GFF]      no GetFormFromFile on SkipTracer.esm outside SkTr:Debug (F-01 rule; the one debug exception)
//
// Usage: node lint-papyrus.mjs <dir|file>... [--must-flag-all]
//   --must-flag-all  positive control: pass (CONTROL FLAGGED ALL RULES) only if every rule id above is reported.
import path from "node:path";
import { walk, isPsc, readText, papyrusLines, scriptName, properties, blocks, callArgs, splitTop, sktrLogTags,
  SYSTEM_FOLDERS, positional, flag, finish, rel, REPO_ROOT } from "./lib.mjs";

const RULES = ["PAP-DEBUG", "PAP-NAME", "PAP-COLLIDE", "PAP-FRAG", "PAP-GUARD", "PAP-ARRAY", "PAP-ONINIT", "PAP-LOGSTR",
  "PAP-SKTR", "PAP-TAG", "PAP-BLOCK", "PAP-DEBUGREF", "PAP-WAIT", "PAP-GFF"];
const LOG_WRITERS = /\bLog\.(Error|Warn|Info|TraceLine|Mark|StateBegin|StateLine|StateEnd|Audit|SeqStep|SeqEnd|SeqFail|Say|Scene|Probe|Heartbeat|DbgRefused|DbgResult|CmdReady|CmdRun|RefsBegin|RefsLine|RefsEnd)\s*\(/g;
const LOCK_ORDER = ["Ledger", "Memory", "Roster", "Director"];

const targets = positional();
if (!targets.length) { console.error("usage: lint-papyrus.mjs <dir|file>... [--must-flag-all]"); process.exit(2); }
const mustFlagAll = flag("--must-flag-all");
const files = [];
for (const t of targets) walk(path.resolve(REPO_ROOT, t), isPsc, files);
if (!files.length) { console.error("no .psc files under " + targets.join(", ")); process.exit(2); }

const hits = [];
const hit = (rule, file, line, msg) => hits.push({ rule, where: rel(file) + ":" + line, msg });
const tags = sktrLogTags();

// Path segments from the "SkTr" or "Fragments" folder down; null when the file is under neither.
function nameSegments(file) {
  const segs = path.resolve(file).split(path.sep);
  let k = -1;
  for (let i = segs.length - 2; i >= 0; i--) if (segs[i] === "SkTr" || segs[i] === "Fragments") { k = i; break; }
  if (k < 0) return null;
  return segs.slice(k).map((s, i, a) => (i === a.length - 1 ? s.replace(/\.psc$/i, "") : s));
}

const info = files.map((file) => {
  const text = readText(file);
  const sn = scriptName(text);
  return { file, text, sn, segs: nameSegments(file), lines: papyrusLines(text) };
});

// ---- PAP-NAME and PAP-COLLIDE
const topLevel = new Set(), helperFolders = new Set();
for (const f of info) {
  if (!f.sn) { hit("PAP-NAME", f.file, 1, "no ScriptName line"); continue; }
  if (!f.segs) { hit("PAP-NAME", f.file, f.sn.line, "file is under neither a SkTr nor a Fragments folder"); continue; }
  const expected = f.segs.join(":");
  if (f.sn.name.toLowerCase() !== expected.toLowerCase()) hit("PAP-NAME", f.file, f.sn.line, `ScriptName ${f.sn.name} but the path says ${expected}`);
  else if (f.sn.name !== expected) hit("PAP-NAME", f.file, f.sn.line, `ScriptName ${f.sn.name} differs from the path ${expected} only by case`);
  if (f.segs[0] === "SkTr") {
    if (f.segs.length === 2) topLevel.add(f.segs[1].toLowerCase());
    else if (f.segs.length === 3) {
      if (!SYSTEM_FOLDERS.includes(f.segs[1])) hit("PAP-NAME", f.file, f.sn.line, `folder ${f.segs[1]} is not a §2.1 system folder`);
      helperFolders.add(f.segs[1].toLowerCase());
    } else hit("PAP-NAME", f.file, f.sn.line, "deeper than SkTr/<System>/<Name>.psc");
  }
}
for (const f of info) {
  if (f.segs && f.segs[0] === "SkTr" && f.segs.length === 2 && helperFolders.has(f.segs[1].toLowerCase()))
    hit("PAP-COLLIDE", f.file, 1, `SkTr:${f.segs[1]} and helpers SkTr:${f.segs[1]}:* both exist`);
}

for (const f of info) {
  const name = f.sn ? f.sn.name : "";
  const isLog = /^SkTr:Log$/i.test(name);
  const isFragment = /^Fragments:/i.test(name);
  const isDebugSet = /^SkTr:(Debug|CoreQuest)$/i.test(name) || /^SkTr:Test:/i.test(name) ||
    (isFragment && /(SkTr_TMLM_Debug|SkTr_DebugCmd)/i.test(name));
  const isTest = /^SkTr:Test:/i.test(name);
  const props = properties(f.text);
  const readOnly = new Map(props.filter((p) => p.kind === "autoreadonly").map((p) => [p.name.toLowerCase(), Number(p.value)]));

  // ---- block balance, guard bodies, log-string context
  const stack = []; // {kind, line, cond, guards}
  for (const l of f.lines) {
    const m = l.masked;
    const t = m.trim();
    if (!t) continue;
    const open = (kind, extra = {}) => stack.push({ kind, line: l.n, ...extra });
    const close = (kind) => {
      const top = stack[stack.length - 1];
      if (!top || top.kind !== kind) hit("PAP-BLOCK", f.file, l.n, `End${kind} without a matching ${kind}` + (top ? ` (open ${top.kind} from line ${top.line})` : ""));
      else stack.pop();
    };
    const head = t.match(/^(?:[A-Za-z0-9_:]+(?:\[\])?\s+)?(Function|Event)\s+[A-Za-z0-9_.:]+\s*\(.*\)(.*)$/i);
    if (head) { if (!/\bnative\b/i.test(head[2])) open("Function"); }
    else if (/^End(Function|Event)\b/i.test(t)) close("Function");
    else if (/^If\b/i.test(t)) open("If", { cond: l.code });
    else if (/^ElseIf\b/i.test(t)) { const top = stack[stack.length - 1]; if (top && top.kind === "If") top.cond = l.code; else hit("PAP-BLOCK", f.file, l.n, "ElseIf outside If"); }
    else if (/^Else\b/i.test(t)) { const top = stack[stack.length - 1]; if (top && top.kind === "If") top.cond = "else:" + top.cond; else hit("PAP-BLOCK", f.file, l.n, "Else outside If"); }
    else if (/^EndIf\b/i.test(t)) close("If");
    else if (/^While\b/i.test(t)) open("While");
    else if (/^EndWhile\b/i.test(t)) close("While");
    else if (/^(Auto\s+)?State\b/i.test(t)) open("State");
    else if (/^EndState\b/i.test(t)) close("State");
    else if (/^TryLockGuard\b/i.test(t)) open("TryLockGuard", { guards: t.replace(/^TryLockGuard\s*/i, "").replace(/[()]/g, "").split(",").map((s) => s.trim()) });
    else if (/^EndTryLockGuard\b/i.test(t)) close("TryLockGuard");
    else if (/^LockGuard\b/i.test(t)) open("LockGuard", { guards: t.replace(/^LockGuard\s*/i, "").replace(/[()]/g, "").split(",").map((s) => s.trim()) });
    else if (/^EndLockGuard\b/i.test(t)) close("LockGuard");

    // PAP-GUARD: lock order inside one statement and across nesting
    const opened = stack[stack.length - 1];
    if (opened && opened.line === l.n && /LockGuard$/.test(opened.kind)) {
      const held = stack.filter((s) => /LockGuard$/.test(s.kind)).flatMap((s) => s.guards);
      const ranks = held.map((g) => LOCK_ORDER.findIndex((w) => g.toLowerCase().includes(w.toLowerCase()))).filter((r) => r >= 0);
      for (let i = 1; i < ranks.length; i++) if (ranks[i] < ranks[i - 1]) hit("PAP-GUARD", f.file, l.n, "guards taken out of the order Ledger, Memory, Roster, Director: " + held.join(", "));
    }
    const inGuard = stack.some((s) => /LockGuard$/.test(s.kind)) && !(opened && opened.line === l.n && /LockGuard$/.test(opened.kind));
    if (inGuard) {
      if (/\b(MoveTo|Enable|Disable|Wait)\s*\(|\b(Start|Stop|Show)\s*\(/.test(m)) hit("PAP-GUARD", f.file, l.n, "latent or UI call inside a guard: " + t);
      else if (/[A-Za-z0-9_\]\)]\s*\.\s*[A-Za-z0-9_]+\s*\(/.test(m) && !/\.(Find|FindStruct|RFind|RFindStruct|Add|Remove|Insert|Clear)\s*\(/.test(m))
        hit("PAP-GUARD", f.file, l.n, "call into another object inside a guard (copy out, unlock, then act): " + t);
    }

    // PAP-LOGSTR: Log writer calls that build a string must sit under If Log.<Level>On()
    if (!isLog) {
      LOG_WRITERS.lastIndex = 0;
      let mm;
      while ((mm = LOG_WRITERS.exec(l.code))) {
        const { args } = callArgs(l.code, mm.index + mm[0].length - 1);
        const builds = splitTop(args, ",").some((a) => splitTop(a, "+").length > 1);
        if (builds) {
          const guarded = stack.some((s) => s.kind === "If" && !String(s.cond).startsWith("else:") && /\bLog\.(Error|Warn|Info|Trace|Machine)On\s*\(\s*\)/.test(s.cond));
          if (!guarded) hit("PAP-LOGSTR", f.file, l.n, "string built for Log." + mm[1] + " outside an If Log.<Level>On() check");
        }
        // PAP-TAG
        if (/^(Error|Warn|Info|TraceLine)$/.test(mm[1])) {
          const first = splitTop(args, ",")[0].trim();
          const lit = first.match(/^"([^"]*)"$/);
          if (!lit) hit("PAP-TAG", f.file, l.n, "log tag is not a string literal: " + first);
          else if (!tags.some((tg) => tg.toLowerCase() === lit[1].toLowerCase())) hit("PAP-TAG", f.file, l.n, `tag [${lit[1]}] is not one sktr_log.py recognises (${tags.join(", ")})`);
        }
      }
    }

    // PAP-DEBUG
    const dbgRe = /(?<![:A-Za-z0-9_])Debug\s*\.\s*([A-Za-z0-9_]+)/g;
    let d;
    while ((d = dbgRe.exec(m))) {
      if (d[1] !== "Trace" && d[1].toLowerCase() !== "trace") hit("PAP-DEBUG", f.file, l.n, "Debug." + d[1] + " (only Debug.Trace, only in SkTr:Log)");
      else if (!isLog) hit("PAP-DEBUG", f.file, l.n, "Debug.Trace outside SkTr:Log");
    }
    // PAP-SKTR
    if (!isLog && /"[^"]*SKTR\|/i.test(l.code)) hit("PAP-SKTR", f.file, l.n, "SKTR| text outside SkTr:Log");
    // PAP-ARRAY
    const arr = /\bnew\s+[A-Za-z0-9_:]+\s*\[\s*([^\]]*)\]/gi;
    let a;
    while ((a = arr.exec(m))) {
      const sz = a[1].trim();
      const n = /^\d+$/.test(sz) ? Number(sz) : readOnly.has(sz.toLowerCase()) ? readOnly.get(sz.toLowerCase()) : NaN;
      if (!Number.isFinite(n)) hit("PAP-ARRAY", f.file, l.n, `array size ${sz} is not a literal or AutoReadOnly constant`);
      else if (n > 100) hit("PAP-ARRAY", f.file, l.n, `array of ${n} entries (limit 100; engine cap 128)`);
    }
    // PAP-ONINIT
    if (/^Event\s+OnInit\s*\(/i.test(t)) hit("PAP-ONINIT", f.file, l.n, "Event OnInit (one-time setup goes in OnQuestInit)");
    // PAP-DEBUGREF
    if (!isDebugSet && (/\bSkTr:Debug\b(?!:)/i.test(l.code) || /SkTr_DebugCmd|SkTr_Test_/i.test(l.code)))
      hit("PAP-DEBUGREF", f.file, l.n, "refers to the debug backend outside the debug set: " + t);
    // PAP-WAIT
    if (!isTest && /\bUtility\s*\.\s*Wait\s*\(/i.test(m)) hit("PAP-WAIT", f.file, l.n, "Utility.Wait outside SkTr/Test");
    // PAP-GFF
    if (!/^SkTr:Debug$/i.test(name) && /GetFormFromFile\s*\([^)]*SkipTracer\.esm/i.test(l.code)) hit("PAP-GFF", f.file, l.n, "GetFormFromFile on our own plugin");
  }
  for (const s of stack) hit("PAP-BLOCK", f.file, s.line, `${s.kind} never closed`);

  // ---- PAP-FRAG
  if (isFragment) {
    const raw = f.text.replace(/\r\n?/g, "\n").split("\n");
    let inCode = false, stmts = [], start = 0;
    raw.forEach((line, i) => {
      if (/^;BEGIN CODE\b/.test(line.trim())) { inCode = true; stmts = []; start = i + 1; return; }
      if (/^;END CODE\b/.test(line.trim())) {
        inCode = false;
        if (stmts.length !== 1) hit("PAP-FRAG", f.file, start, `fragment holds ${stmts.length} statements (want one call)`);
        else if (!/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*\s*\(.*\)$/.test(stmts[0]) || /^(If|While|Return)\b/i.test(stmts[0]))
          hit("PAP-FRAG", f.file, start, "fragment statement is not a single call: " + stmts[0]);
        return;
      }
      if (inCode) {
        const c = papyrusLines(line)[0].code.trim();
        if (c) stmts.push(c);
      }
    });
  }
}

const seen = new Set(hits.map((h) => h.rule));
if (mustFlagAll) {
  const missing = RULES.filter((r) => !seen.has(r));
  for (const r of RULES) console.log(`${seen.has(r) ? "flagged" : "MISSED "} ${r}`);
  finish(missing.map((r) => "control not flagged by rule " + r), "CONTROL FLAGGED ALL RULES");
} else {
  for (const h of hits) console.log(`${h.rule} ${h.where} ${h.msg}`);
  console.log(`scanned ${files.length} files`);
  finish(hits.map((h) => `${h.rule} ${h.where}`), "PAPYRUS LINT OK");
}
