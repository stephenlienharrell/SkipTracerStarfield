// Renders the SKTR| machine lines exactly as SkTr:Log builds them (scripts/Source/SkTr/Log.psc), and the dump keys the
// drafts write (every GetStateLines), so gates can feed them to tools/pc/sktr_log.py. Shared by leaf-prep-b1.1 G6, G7,
// G8, G12 and the draft PC check fixtures.
import path from "node:path";
import { readText, blocks, paramList, splitTop, callArgs, walk, isPsc, scriptName, fromRoot, SRC_SKTR } from "../wp-005/lib.mjs";

const LOG_PSC = path.join(SRC_SKTR, "Log.psc");

// {FunctionName: {params: [names], traces: [expr]}} for each Log function that writes an SKTR| line.
export function sktrWriters() {
  const out = {};
  for (const b of blocks(readText(LOG_PSC))) {
    const traces = [];
    for (const l of b.body) {
      const i = l.code.search(/\bDebug\.Trace\s*\(/);
      if (i < 0) continue;
      const open = l.code.indexOf("(", i);
      const { args } = callArgs(l.code, open);
      const expr = splitTop(args, ",")[0].trim();
      if (/"SKTR\|/i.test(expr)) traces.push(expr);
    }
    if (traces.length) out[b.name] = { params: paramList(b.params).map((p) => p.name), traces };
  }
  return out;
}

function unquote(lit) { return lit.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\"); }

// Evaluates a Papyrus "+" chain of string literals and parameter names with the given values.
export function evalExpr(expr, values) {
  return splitTop(expr, "+").map((part) => {
    const p = part.trim();
    if (/^"/.test(p)) return unquote(p);
    if (!(p in values)) throw new Error(`no sample value for ${p} in ${expr}`);
    return String(values[p]);
  }).join("");
}

// Renders function `name` with positional sample args; `branch` picks one of several Debug.Trace calls.
export function render(name, args, branch = null) {
  const w = sktrWriters()[name];
  if (!w) throw new Error("SkTr:Log has no SKTR writer " + name);
  const values = Object.fromEntries(w.params.map((p, i) => [p, args[i]]));
  const pick = branch === null ? (w.traces.length === 1 ? 0 : (values.asDetail === "" ? 0 : 1)) : branch;
  return evalExpr(w.traces[pick], values);
}

// Every "key=value" entry the drafts' GetStateLines() write: [{script, key, sample}] in file order.
export function dumpKeys() {
  const out = [];
  for (const file of walk(SRC_SKTR, isPsc)) {
    const text = readText(file);
    const sn = scriptName(text);
    for (const b of blocks(text)) {
      if (b.name !== "GetStateLines") continue;
      for (const l of b.body) {
        const m = l.code.match(/lines\[\d+\]\s*=\s*"([^"=]+)=([^"]*)"(.*)$/);
        if (m) out.push({ script: sn ? sn.name : file, key: m[1], sample: m[2] !== "" ? m[2] : "0", built: m[3].trim() !== "" });
      }
    }
  }
  return out;
}

// Unique keys (first sample wins).
export function uniqueKeys() {
  const seen = new Map();
  for (const k of dumpKeys()) if (!seen.has(k.key)) seen.set(k.key, k);
  return [...seen.values()];
}

// The lines of one complete dump.
export function dumpLines(id, keys, override = {}) {
  const lines = [render("StateBegin", [id])];
  for (const k of keys) lines.push(render("StateLine", [`${k.key}=${k.key in override ? override[k.key] : k.sample}`]));
  lines.push(render("StateEnd", [id, keys.length]));
  return lines;
}

// SKTR| templates from the snapshots: [{kind, template, regex, prefix}]
export function templates() {
  const files = [fromRoot("tests", "gates", "WP-006", "plan03-8.1-snapshot.md"), fromRoot("tests", "gates", "WP-006", "sktr-extra-templates.md")];
  const out = [], seen = new Set();
  for (const f of files) for (const m of readText(f).matchAll(/`(SKTR\|[^`]*)`/g)) {
    const t = m[1];
    if (seen.has(t)) continue;
    seen.add(t);
    const kind = t.split("|")[1];
    const re = t.split(/(<[^>]+>|key=value)/).map((part) => {
      if (part === "key=value") return "[^|=]+=.*";
      if (/^<[^>]+>$/.test(part)) return "[^| ]+";
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("");
    out.push({ kind, template: t, regex: new RegExp("^" + re + "$"), prefix: new RegExp("^" + re + "(\\|.*)?$") });
  }
  return out;
}
