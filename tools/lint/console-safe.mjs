#!/usr/bin/env node
// console-safe.mjs: the console-safety lint of MASTER-PLAN s.2.5 step 4b (D85, D88, D205) plus the static Papyrus
// rules of s.2.4 and s.2.6 (WP-007 draft, leaf-prep-b1-tooling). Node 16+, no dependencies, Windows and Linux.
//
//   node tools/lint/console-safe.mjs --scripts scripts/Source [--package <dir>] [--stage <dir>] [--json]
//
// --scripts <dir>  every .psc under it (SkTr/ and Fragments/; P-03: never only SkTr/). Rules (ids):
//   debug-notification   Debug.Notification(...)             player text goes through Message forms (D88)
//   debug-messagebox     Debug.MessageBox(...)                same
//   import-debug         Import Debug (would allow bare Notification/MessageBox)
//   debug-other          any Debug.<fn>( other than Trace (s.2.6)
//   log-string           text built with + for SkTr:Log or Debug.Trace outside an If on the log-level check (P-01)
//   fragment-logic       a fragment (scripts/Source/Fragments/** or Scriptname Fragments:*) holds logic: If, While,
//                        Return, an assignment, a variable, an Event, or a function not named Fragment_*
//   fragment-calls       a fragment function does not hold exactly one call into a non-fragment script
//                        (CK autocast lines "X __temp = self as X" / "Y kmyQuest = __temp as Y" are allowed)
//   guard-latent         inside LockGuard ... EndLockGuard: a latent or acting call (Wait, MoveTo, Enable, Disable,
//                        Start, Stop, Show, SetStage, PlaceAtMe, ...) (s.2.4 rule a; P-17)
//   guard-call           inside a guard: a call on another object or into another SkTr script (rule a, c: copy
//                        out, unlock, then act); array methods on the script's own arrays and Math.* are allowed
//   guard-order          nested guards out of the order Ledger, Memory, Roster, Director, or a nested guard whose
//                        name holds none of the four (rule b: use one "LockGuard a, b" statement instead)
//   guard-menu           LockGuard (not TryLockGuard) in a function a menu calls: named Menu*/OnMenu*, marked
//                        "; @menu", or calling .Show( (rule d)
//   ref-array            a script-level Actor/ObjectReference/SpaceshipReference array (variable or property)
//                        outside an alias script (RT-34)
//   ref-struct-member    a struct member of one of those types outside an alias script (RT-34)
//   encounter-ref        a script-level ref variable or property in an encounter script (RT-34)
//   setlinkedref-promote SetLinkedRef without the promote argument given as false (RT-34) [Unverified, bor: the
//                        third parameter is abPromoteParentRefr]
//   sfse-call            SFSE (or F4SE) named anywhere in code
//   native-decl          a Native function or script in our sources (needs a DLL)
// --pack <packaging/archive2-manifest.json>  with --package: take the plugins, their masters and the archive types
//   from the committed Archive2 manifest (a BlueprintShips companion is listed there, RT-23) instead of the defaults.
// --package <dir>  the folder that is zipped: plugins listed in the rules with exactly their masters, archives
//   named "<plugin> - <suffix>.ba2" of the right BA2 type, no loose content except readme/changelog, nothing
//   banned anywhere (DLL, ASI, EXE, INI, SFSE files), and inside every archive: no entry starting with Data\, no
//   banned file type (.wav, .animset, .log, PNG and other non-DDS images, ...), textures only in the Textures
//   archive, every .wem in the voice folder with its .ffxanim [Unverified, bor: the lip file sits beside the .wem].
//   Ids: pkg-plugin, pkg-masters, pkg-master-allowed, pkg-archive-name, pkg-archive-type, pkg-banned, pkg-loose,
//   ba2-data-prefix, ba2-filetype, ba2-layout, voice-closure, pkg-unreadable.
//   pkg-master-allowed (RT-23, M24-26): every master in the per-file lists is a base master of the rules
//   (baseMasters: Starfield.esm, SFBGS003.esm) or a plugin of the package listed before it (a BlueprintShips
//   companion takes SkipTracer.esm); never a vanilla BlueprintShips-* plugin.
// --stage <dir>    the loose staging folders before Archive2 packs them: banned types (as inside an archive)
//   and every .dds block-compressed (dds-not-bc), entries starting with Data (ba2-data-prefix).
// Prints "LINT OK scripts=<n> package=<n>" or one "RULE <id> <file>:<line> <message>" line per finding and
// "LINT FAILED findings=<n>" (exit 1). --json prints the findings as JSON instead.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { readPlugin } from "../build/esm.mjs";
import { readBa2 } from "../build/ba2.mjs";
import { ddsInfo } from "../build/dds.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const RULES = JSON.parse(readFileSync(path.join(HERE, "console-safe-rules.json"), "utf8"));

// ------------------------------------------------------------------ Papyrus text handling
// Remove comments (; line, ;/ block /;, { doc }), blank string contents (kept as "" with the same length so
// columns stay), join "\" line continuations. Returns [{ line, text, raw }] of non-empty logical lines.
export function papyrusLines(source) {
  const src = source.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  let out = "", i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === ";" && src[i + 1] === "/") { const j = src.indexOf("/;", i + 2); const seg = j < 0 ? src.slice(i) : src.slice(i, j + 2); out += seg.replace(/[^\n]/g, " "); i += seg.length; continue; }
    if (c === ";") { const j = src.indexOf("\n", i); const seg = j < 0 ? src.slice(i) : src.slice(i, j); out += " ".repeat(seg.length); i += seg.length; continue; }
    if (c === "{") { const j = src.indexOf("}", i); const seg = j < 0 ? src.slice(i) : src.slice(i, j + 1); out += seg.replace(/[^\n]/g, " "); i += seg.length; continue; }
    if (c === '"') {
      let j = i + 1;
      while (j < src.length && src[j] !== '"' && src[j] !== "\n") j += src[j] === "\\" ? 2 : 1;
      out += '"' + "s".repeat(Math.max(0, j - i - 1)) + '"';
      i = j + 1; continue;
    }
    out += c; i++;
  }
  const raw = src.split("\n");
  const lines = out.split("\n");
  const res = [];
  for (let n = 0; n < lines.length; n++) {
    let text = lines[n].trim();
    const start = n;
    while (text.endsWith("\\") && n + 1 < lines.length) { n++; text = text.slice(0, -1).trimEnd() + " " + lines[n].trim(); }
    if (text) res.push({ line: start + 1, text, raw: raw.slice(start, n + 1).join("\n"), prevRaw: start > 0 ? raw[start - 1] : "" });
  }
  return res;
}

// Arguments of the call whose "(" is at index open; split at top-level commas.
export function callArgs(text, open) {
  let depth = 0, cur = "", args = [];
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === "(" || c === "[") { depth++; if (depth === 1 && c === "(") continue; }
    if (c === ")" || c === "]") { depth--; if (depth === 0 && c === ")") { args.push(cur.trim()); return args.filter((a, k) => a || k < args.length - 1); } }
    if (c === "," && depth === 1) { args.push(cur.trim()); cur = ""; continue; }
    cur += c;
  }
  return null;
}

function topLevelAssign(text) {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === "=" && depth === 0 && text[i + 1] !== "=" && !"=!<>".includes(text[i - 1])) return true;
  }
  return false;
}

const KW = new Set(["if", "elseif", "while", "return", "new", "as", "is", "not", "parent", "self", "none", "true", "false", "length"]);

// Calls in a statement: [{ name, receiver|null, open }]
function calls(text) {
  const out = [];
  for (const m of text.matchAll(/([\w:]+|\)|\])?\s*(\.)?\s*\b([A-Za-z_]\w*)\s*\(/g)) {
    const name = m[3];
    if (KW.has(name.toLowerCase())) continue;
    const open = m.index + m[0].length - 1;
    out.push({ name, receiver: m[2] ? (m[1] || "") : null, open });
  }
  return out;
}

const lower = (s) => s.toLowerCase();

export function lintScript(file, source, rootDir) {
  const R = RULES;
  const findings = [];
  const relPath = path.relative(rootDir, file).split(path.sep).join("/");
  const add = (rule, line, msg) => findings.push({ rule, file: relPath, line, msg });
  const lines = papyrusLines(source);
  const header = lines.find((l) => /^scriptname\s/i.test(l.text));
  const scriptName = header ? header.text.split(/\s+/)[1] : path.basename(file, ".psc");
  const extendsName = header && /\bextends\s+([\w:]+)/i.test(header.text) ? /\bextends\s+([\w:]+)/i.exec(header.text)[1] : "";
  const isAlias = R.aliasBaseTypes.some((t) => lower(t) === lower(extendsName)) || new RegExp(R.aliasScriptNamePattern).test(scriptName);
  const isFragment = /^fragments\//i.test(relPath) || /^fragments:/i.test(scriptName);
  const isEncounter = new RegExp(R.encounterScriptPattern, "i").test(scriptName) || ("/" + relPath).toLowerCase().includes(R.encounterPathPattern.toLowerCase());
  const isLogScript = lower(scriptName) === lower(R.logScriptName);
  const refTypes = new Set(R.refTypes.map(lower));
  const latent = new Set(R.latentInGuard.map(lower));
  const arrayMethods = new Set(R.arrayMethods.map(lower));
  const pure = new Set(R.pureReceivers.map(lower));
  const logCall = new RegExp(R.logCallPattern, "i");
  const logGuard = new RegExp(R.logGuardPattern, "i");
  const rank = (g) => { const i = R.lockOrder.findIndex((o) => lower(g).includes(lower(o))); return i < 0 ? 0 : i + 1; };
  if (header && /\bnative\b/i.test(header.text)) add("native-decl", header.line, "script declared Native");
  const importsDebug = lines.some((l) => /^import\s+debug\b/i.test(l.text));
  // array variables declared anywhere (script or function level), for the guard rule
  const arrays = new Set();
  for (const l of lines) { const m = /^[\w:]+\[\]\s+(?:property\s+)?(\w+)/i.exec(l.text); if (m) arrays.add(lower(m[1])); }

  const stack = []; // { kind, name?, menu?, names?, try?, cond? }
  const inKind = (k) => stack.some((s) => s.kind === k);
  const fn = () => [...stack].reverse().find((s) => s.kind === "function" || s.kind === "event");
  const guards = () => stack.filter((s) => s.kind === "guard");
  let fragmentFn = null;

  for (const l of lines) {
    const t = l.text, tl = lower(t);
    const first = tl.split(/[\s(]/)[0];
    // ---- token rules on every line
    if (new RegExp(R.sfsePattern, "i").test(t)) add("sfse-call", l.line, "SFSE/F4SE named: " + l.raw.trim());
    for (const m of t.matchAll(/(?<![\w:])Debug\s*\.\s*(\w+)\s*\(/gi)) {
      const f = lower(m[1]);
      if (f === "notification") add("debug-notification", l.line, "Debug.Notification: player text must use a Message form");
      else if (f === "messagebox") add("debug-messagebox", l.line, "Debug.MessageBox: player text must use a Message form");
      else if (f !== "trace") add("debug-other", l.line, "Debug." + m[1] + ": only Debug.Trace is allowed (s.2.6)");
    }
    if (/^import\s+debug\b/i.test(t)) add("import-debug", l.line, "Import Debug");
    if (importsDebug) for (const c of calls(t)) if (c.receiver === null && /^(notification|messagebox)$/i.test(c.name)) add(lower(c.name) === "notification" ? "debug-notification" : "debug-messagebox", l.line, "bare " + c.name + " through Import Debug");
    for (const c of calls(t)) {
      if (lower(c.name) !== "setlinkedref") continue;
      const args = callArgs(t, c.open) || [];
      const named = args.some((a) => /^abPromoteParentRefr\s*=\s*false$/i.test(a));
      const third = args.length >= 3 && /^false$/i.test(args[2]) && !args[2].includes("=");
      if (!named && !third) add("setlinkedref-promote", l.line, "SetLinkedRef without promote false: " + l.raw.trim());
    }
    // ---- structure
    const fm = /^(?:([\w:]+(?:\[\])?)\s+)?(function|event)\s+([\w:.]+)\s*\(/i.exec(t);
    if (fm) {
      const isNative = /\)\s*(?:\w+\s+)*native\b/i.test(t);
      if (isNative) { add("native-decl", l.line, "Native " + fm[2] + " " + fm[3]); continue; }
      const marked = /@menu\b/i.test(l.raw) || /@menu\b/i.test(l.prevRaw);
      const frame = { kind: lower(fm[2]), name: fm[3], menu: marked || new RegExp(R.menuFunctionPattern, "i").test(fm[3]), startLine: l.line, guardLines: [], shows: false, stmts: [] };
      stack.push(frame);
      if (isFragment) {
        if (frame.kind === "event") add("fragment-logic", l.line, "an Event in a fragment script");
        else if (!/^fragment_/i.test(fm[3])) add("fragment-logic", l.line, "function " + fm[3] + " in a fragment script (only Fragment_* functions)");
        fragmentFn = frame;
      }
      continue;
    }
    if (/^end(function|event)\b/i.test(t)) {
      const f = stack.pop();
      if (f && (f.kind === "function" || f.kind === "event")) {
        if ((f.menu || f.shows) && f.guardLines.length) for (const gl of f.guardLines) add("guard-menu", gl, "LockGuard in " + f.name + ", which a menu calls (" + (f.menu ? "name or @menu" : "calls .Show(") + "): use TryLockGuard (rule d)");
        if (isFragment && f === fragmentFn && /^fragment_/i.test(f.name)) {
          const body = f.stmts.filter((s) => !/^[\w:]+\s+(__temp|kmyQuest|akSpeaker|kmyRef)\s*=\s*\w+\s+as\s+[\w:]+$/i.test(s.text));
          if (body.length !== 1) add("fragment-calls", f.startLine, "fragment " + f.name + " holds " + body.length + " statements, want exactly one call");
          else {
            const s = body[0].text;
            const cs = calls(s);
            const outer = cs.length ? cs[cs.length - 1] : null;
            if (!cs.length || !s.endsWith(")")) add("fragment-calls", body[0].line, "fragment " + f.name + " statement is not a call: " + s);
            else if (outer.receiver === null || /^(self|parent)$/i.test(outer.receiver)) add("fragment-calls", body[0].line, "fragment " + f.name + " calls its own script (" + outer.name + "): call into a non-fragment script");
          }
          fragmentFn = null;
        }
      }
      continue;
    }
    if (/^(lockguard|trylockguard)\s+/i.test(t)) {
      const isTry = /^trylockguard/i.test(t);
      const names = t.replace(/^\w+\s+/, "").split(",").map((s) => s.trim()).filter(Boolean);
      const outer = guards().flatMap((g) => g.names);
      if (outer.length) {
        const outerMax = Math.max(...outer.map(rank));
        const innerRanks = names.map(rank);
        if (innerRanks.includes(0) || outer.map(rank).includes(0)) add("guard-order", l.line, "nested guard " + names.join(",") + " inside " + outer.join(",") + ": a nested guard must be one of " + R.lockOrder.join(", ") + " (or use one LockGuard a, b statement)");
        else if (Math.min(...innerRanks) <= outerMax) add("guard-order", l.line, "guard " + names.join(",") + " taken inside " + outer.join(",") + ": order is " + R.lockOrder.join(", "));
      }
      const f = fn();
      if (f && !isTry) f.guardLines.push(l.line);
      if (f) f.stmts.push({ line: l.line, text: t });
      stack.push({ kind: "guard", names, try: isTry });
      continue;
    }
    if (/^end(try)?lockguard\b/i.test(t)) { if (stack.length && stack[stack.length - 1].kind === "guard") stack.pop(); continue; }
    if (isFragment && fragmentFn && fn() === fragmentFn && /^(if|while)\b/i.test(t)) add("fragment-logic", l.line, "logic in fragment " + fragmentFn.name + ": " + l.raw.trim());
    if (/^if\b/i.test(t)) { stack.push({ kind: "if", cond: t }); const f = fn(); if (f) f.stmts.push({ line: l.line, text: t }); continue; }
    if (/^endif\b/i.test(t)) { if (stack.length && stack[stack.length - 1].kind === "if") stack.pop(); continue; }
    if (/^while\b/i.test(t)) { stack.push({ kind: "while", cond: t }); const f = fn(); if (f) f.stmts.push({ line: l.line, text: t }); continue; }
    if (/^endwhile\b/i.test(t)) { if (stack.length && stack[stack.length - 1].kind === "while") stack.pop(); continue; }
    if (/^(else|elseif)\b/i.test(t)) { const top = stack[stack.length - 1]; if (top && top.kind === "if") top.cond = t; continue; }
    if (/^(auto\s+)?state\s+/i.test(t)) { stack.push({ kind: "state" }); continue; }
    if (/^endstate\b/i.test(t)) { if (stack.length && stack[stack.length - 1].kind === "state") stack.pop(); continue; }
    if (/^struct\s+/i.test(t)) { stack.push({ kind: "struct" }); continue; }
    if (/^endstruct\b/i.test(t)) { if (stack.length && stack[stack.length - 1].kind === "struct") stack.pop(); continue; }
    if (/^group\s+/i.test(t)) { stack.push({ kind: "group" }); continue; }
    if (/^endgroup\b/i.test(t)) { if (stack.length && stack[stack.length - 1].kind === "group") stack.pop(); continue; }
    if (/^endproperty\b/i.test(t)) { if (stack.length && stack[stack.length - 1].kind === "property") stack.pop(); continue; }
    if (/^(scriptname|import|customevent)\b/i.test(t)) continue;

    const f = fn();
    // ---- declarations outside functions
    if (!f) {
      const dm = /^([\w:]+)(\[\])?\s+(property\s+)?(\w+)/i.exec(t);
      if (dm && !KW.has(lower(dm[1])) && first !== "guard") {
        const isProp = !!dm[3];
        const full = isProp && !/\b(auto|autoreadonly|const)\b/i.test(t.slice(dm[0].length));
        if (full) stack.push({ kind: "property" });
        if (refTypes.has(lower(dm[1])) && !isAlias) {
          if (inKind("struct")) add("ref-struct-member", l.line, "struct member of type " + dm[1] + " outside an alias script (RT-34)");
          else if (dm[2]) add("ref-array", l.line, "script-level " + dm[1] + "[] " + dm[4] + " outside an alias script (RT-34)");
          else if (isEncounter) add("encounter-ref", l.line, "script-level " + dm[1] + " " + dm[4] + " in an encounter script (RT-34)");
        }
      }
      continue;
    }
    // ---- statements inside a function
    f.stmts.push({ line: l.line, text: t });
    const cs = calls(t);
    if (cs.some((c) => lower(c.name) === "show" && c.receiver !== null)) f.shows = true;
    if (isFragment && f === fragmentFn && /^(return|while|if)\b/i.test(t)) add("fragment-logic", l.line, "logic in fragment " + f.name + ": " + l.raw.trim());
    if (isFragment && f === fragmentFn && topLevelAssign(t) && !/^[\w:]+\s+(__temp|kmyQuest|akSpeaker|kmyRef)\s*=\s*\w+\s+as\s+[\w:]+$/i.test(t)) add("fragment-logic", l.line, "assignment in fragment " + f.name + ": " + l.raw.trim());
    if (guards().length) {
      for (const c of cs) {
        const n = lower(c.name);
        if (latent.has(n)) { add("guard-latent", l.line, c.name + "( inside a guard (s.2.4 rule a; P-17)"); continue; }
        if (c.receiver === null) continue;
        const rcv = lower(c.receiver);
        if (rcv === "self" || pure.has(rcv)) continue;
        if (arrayMethods.has(n) && arrays.has(rcv)) continue;
        add("guard-call", l.line, (c.receiver || "(expression)") + "." + c.name + "( inside a guard: copy out, unlock, then act (rules a, c)");
      }
      if (/\bSkTr:/i.test(t) && !cs.some((c) => c.receiver && /sktr:/i.test(c.receiver))) add("guard-call", l.line, "SkTr script referenced inside a guard (rule a)");
    }
    if (!isLogScript) for (const c of cs) {
      const full = (c.receiver ? c.receiver + "." : "") + c.name;
      if (!logCall.test(full)) continue;
      const args = (callArgs(t, c.open) || []).join(",");
      if (/"[^"]*"\s*\+|\+\s*"/.test(args) || (/\+/.test(args) && /"/.test(args))) {
        const guarded = stack.some((s) => (s.kind === "if" || s.kind === "while") && logGuard.test(s.cond));
        if (!guarded) add("log-string", l.line, "log text built with + outside the log-level check (P-01): " + l.raw.trim());
      }
    }
  }
  return findings;
}

function walk(dir, ext) {
  const out = [];
  const rec = (d) => { for (const n of readdirSync(d).sort()) { const p = path.join(d, n); if (statSync(p).isDirectory()) rec(p); else if (!ext || n.toLowerCase().endsWith(ext)) out.push(p); } };
  rec(dir);
  return out;
}

export function lintScripts(dir) {
  const files = walk(dir, ".psc");
  return { files: files.length, findings: files.flatMap((f) => lintScript(f, readFileSync(f, "utf8"), dir)) };
}

// ------------------------------------------------------------------ package and staging
function archiveEntryFindings(rel, name, add) {
  const P = RULES.package;
  const e = name.replace(/\\/g, "/").toLowerCase();
  if (/^\/?data\//.test(e)) add("ba2-data-prefix", rel, "entry starts with Data\\: " + name);
  for (const re of P.bannedInArchive) if (new RegExp(re, "i").test(e)) add("ba2-filetype", rel, "banned file type: " + name);
}

// pack: packaging/archive2-manifest.json (the plugins with their masters and the archives with their BA2 types);
// without it the defaults of console-safe-rules.json apply.
export function packageRules(pack) {
  if (!pack) return RULES.package;
  const types = Object.fromEntries(Object.entries(pack.archives || {}).map(([n, a]) => [n, a.type]));
  const { Main, ...optional } = types;
  return { ...RULES.package, plugins: pack.plugins, archiveSuffixes: { Main }, optionalArchiveSuffixes: optional };
}

export function lintPackage(dir, pack) {
  const P = packageRules(pack);
  const findings = [];
  const add = (rule, file, msg) => findings.push({ rule, file, line: 0, msg });
  const files = walk(dir).map((p) => path.relative(dir, p).split(path.sep).join("/"));
  const plugins = Object.keys(P.plugins);
  plugins.forEach((name, i) => {
    for (const m of P.plugins[name]) {
      const own = plugins.slice(0, i).some((q) => q.toLowerCase() === m.toLowerCase());
      const base = (P.baseMasters || []).some((q) => q.toLowerCase() === m.toLowerCase());
      if (/^BlueprintShips-/i.test(m) || !(own || base))
        add("pkg-master-allowed", name, "master " + m + " is not allowed (only " + (P.baseMasters || []).join(", ") + " or a plugin of the package listed earlier)");
    }
  });
  const stems = new Map(plugins.map((p) => [p.replace(/\.es[mpl]$/i, "").toLowerCase(), p]));
  const voice = [], lips = new Set();
  for (const rel of files) {
    const low = rel.toLowerCase();
    let banned = false;
    for (const re of P.bannedAnywhere) if (new RegExp(re, "i").test(low)) { add("pkg-banned", rel, "banned in the package (DLL, ASI, EXE, INI, SFSE, ESP/ESL)"); banned = true; break; }
    if (banned) continue;
    if (rel.includes("/")) { add("pkg-loose", rel, "loose file in the package: everything but plugins and readme goes into a BA2"); continue; }
    if (/\.esm$/i.test(rel)) {
      const want = Object.entries(P.plugins).find(([n]) => n.toLowerCase() === low);
      if (!want) { add("pkg-plugin", rel, "plugin not in the rules (" + plugins.join(", ") + ")"); continue; }
      try {
        const p = readPlugin(path.join(dir, rel));
        if (p.masters.join(",") !== want[1].join(",")) add("pkg-masters", rel, "masters " + p.masters.join(",") + ", want exactly " + want[1].join(","));
      } catch (e) { add("pkg-unreadable", rel, e.message); }
      continue;
    }
    if (/\.ba2$/i.test(rel)) {
      const m = /^(.+) - ([^/]+)\.ba2$/i.exec(rel);
      const plugin = m ? stems.get(m[1].toLowerCase()) : null;
      const suffixes = { ...P.archiveSuffixes, ...P.optionalArchiveSuffixes };
      const sfx = m ? Object.keys(suffixes).find((s) => s.toLowerCase() === m[2].toLowerCase()) : null;
      if (!m || !plugin || !sfx || m[1] !== plugin.replace(/\.es[mpl]$/i, "")) { add("pkg-archive-name", rel, "archive name must be '<plugin> - <" + Object.keys(suffixes).join("|") + ">.ba2' with the plugin name exactly as frozen (WP-039)"); continue; }
      let a;
      try { a = readBa2(path.join(dir, rel)); } catch (e) { add("pkg-unreadable", rel, e.message); continue; }
      if (a.type !== suffixes[sfx]) add("pkg-archive-type", rel, "archive type " + a.type + ", want " + suffixes[sfx]);
      for (const n of a.names) {
        archiveEntryFindings(rel, n, add);
        const e = n.replace(/\\/g, "/").toLowerCase();
        if (a.type === "GNRL" && e.endsWith(".dds")) add("ba2-layout", rel, "texture in a general archive (textures go in the Textures archive): " + n);
        if (a.type === "DX10" && !e.endsWith(".dds")) add("ba2-layout", rel, "non-DDS entry in the textures archive: " + n);
        if (new RegExp(P.voiceFolderPattern, "i").test(e) && e.endsWith(".wem")) voice.push({ rel, n, stem: e.slice(0, -4) });
        if (e.endsWith(P.lipExtension)) lips.add(e.slice(0, -P.lipExtension.length));
      }
      continue;
    }
    if (!P.allowedRootFiles.some((re) => new RegExp(re, "i").test(rel))) add("pkg-loose", rel, "file not allowed at the package root");
  }
  for (const v of voice) if (!lips.has(v.stem)) add("voice-closure", v.rel, "voice file without " + P.lipExtension + ": " + v.n);
  for (const p of plugins) if (!files.some((f) => f.toLowerCase() === p.toLowerCase())) add("pkg-plugin", p, "plugin missing from the package");
  for (const [sfx] of Object.entries(P.archiveSuffixes)) {
    const name = plugins[0].replace(/\.es[mpl]$/i, "") + " - " + sfx + ".ba2";
    if (!files.includes(name)) add("pkg-archive-name", name, "required archive missing");
  }
  return { files: files.length, findings };
}

export function lintStage(dir) {
  const findings = [];
  const add = (rule, file, msg) => findings.push({ rule, file, line: 0, msg });
  const files = walk(dir).map((p) => path.relative(dir, p).split(path.sep).join("/"));
  for (const rel of files) {
    const parts = rel.split("/");
    const inner = parts.slice(1).join("/"); // stage/<archive folder>/<path as packed>
    archiveEntryFindings(rel, inner || rel, add);
    for (const re of RULES.package.bannedAnywhere) if (new RegExp(re, "i").test(rel.toLowerCase())) { add("pkg-banned", rel, "banned file type in the staging folder"); break; }
    if (/\.dds$/i.test(rel)) {
      const info = ddsInfo(path.join(dir, ...parts));
      if (!info.dds || !info.bc) add("dds-not-bc", rel, "texture is not block-compressed DDS (" + info.format + ")");
    }
  }
  return { files: files.length, findings };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  const val = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const scripts = val("--scripts"), pkg = val("--package"), stage = val("--stage"), packFile = val("--pack");
  const pack = packFile ? JSON.parse(readFileSync(packFile, "utf8")) : null;
  if (!scripts && !pkg && !stage) { console.error("usage: console-safe.mjs --scripts <dir> [--package <dir> [--pack <archive2-manifest.json>]] [--stage <dir>] [--json]"); process.exit(2); }
  const all = [];
  const counts = {};
  for (const [k, dir, fnc] of [["scripts", scripts, lintScripts], ["package", pkg, lintPackage], ["stage", stage, lintStage]]) {
    if (!dir) continue;
    if (!existsSync(dir) || !statSync(dir).isDirectory()) { console.error("not a folder: " + dir); process.exit(2); }
    const r = fnc === lintPackage ? fnc(dir, pack) : fnc(dir);
    counts[k] = r.files;
    all.push(...r.findings);
  }
  if (argv.includes("--json")) {
    console.log(JSON.stringify({ counts, findings: all }, null, 1));
    process.exit(all.length ? 1 : 0);
  }
  for (const f of all) console.log("RULE " + f.rule + " " + f.file + ":" + f.line + " " + f.msg);
  if (all.length) { console.log("LINT FAILED findings=" + all.length); process.exit(1); }
  console.log("LINT OK " + Object.entries(counts).map(([k, v]) => k + "=" + v).join(" "));
}
