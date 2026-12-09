#!/usr/bin/env node
// leaf-wp-031.1 tuning-sheet checks. One rule per run:
//   node tools/gates/wp-031/check-tuning.mjs --rule <rule> [--tuning docs/tuning.md] [--project /mnt/project-files]
//        [--must-flag key1,key2]
// Rules:
//   clocks    every timer row names exactly one of the three clocks (audit P-28); no timed value hides in a
//             table without a Clock column unless it points at a timer row that has one.
//   sections  the five subjects of the WP Outputs line each have a section with a table; one quiet window per band.
//   switch    the price table carries both models behind one named switch, default per mission, marked pending
//             Stephen (patent self-check §7); the self-check still recommends per mission and no decision row
//             has settled the model.
//   sources   nothing invented: every row's quote is in its cited source, every cited D-ID is Decided, every
//             number in a value cell is a number of its quote.
//   bands     the band edges equal D06's, the "leaves below" column is the edge less F-10's hysteresis, and the
//             independent player's band follows D226.
import path from "node:path";
import { run, argValue, decide, projectDir, readText, repoFile, norm, markedTables, loadDecisions, featureBlock, isAwaiting } from "./lib.mjs";

const CLOCKS = ["universal game time", "local time", "play time"];
const TOKENS = { clocks: "EVERY TIMER NAMES ITS CLOCK", sections: "TUNING SECTIONS OK", switch: "PRICE SWITCH OK", sources: "TUNING MATCHES SOURCES", bands: "BANDS MATCH D06 F-10 D226" };
const VALUE_COLS = ["Value", "Amount", "Enters at", "Quiet window"];
const TIME_UNIT = /\b(seconds?|minutes?|hours?|days?)\b|\b\d+(\.\d+)?\s?s\b/i;
const ID_REF = /\b(?:[A-Z]{2}-[A-Z0-9]+|D\d+|F-\d+|Q-[A-Z0-9]+|G-\d+|[TFS]\d)\b/g;
const fail = (out, key, msg) => out.push({ key, msg });

function numbers(s) {
  return (String(s).replace(ID_REF, " ").match(/\d[\d,]*(?:\.\d+)?/g) || []).map((n) => n.replace(/,/g, "")).filter((n) => Number(n) !== 0);
}

function sourceText(ctx, src) {
  if (/^D\d+$/.test(src)) {
    const d = ctx.decisions.get(src);
    if (!d) return { error: "no decision row " + src };
    if (!/^Decided\b/.test(d.status) || /Proposed|Open|Superseded/.test(d.status)) return { error: src + " is " + d.status + ", not Decided" };
    return { text: d.text };
  }
  if (/^F-\d+$/.test(src)) {
    const b = featureBlock(ctx.project, src);
    return b ? { text: b } : { error: "no feature block " + src };
  }
  if (/^[a-z][\w./-]*\.md$/.test(src)) {
    const base = src.startsWith("docs/") ? repoFile(src) : path.join(ctx.project, ...src.split("/"));
    try {
      return { text: readText(base) };
    } catch (e) {
      return { error: "cannot read " + src };
    }
  }
  return { error: "source must be one D-ID, one F-ID or one .md path: " + src };
}

const rules = {
  clocks(ctx, out) {
    const timerIds = new Set();
    let timers = 0;
    for (const t of ctx.tables.values()) {
      if (!t.header.includes("Clock")) continue;
      for (const r of t.rows) {
        const id = r.ID || r.Clock;
        timerIds.add(r.ID);
        timers++;
        if (!CLOCKS.includes(String(r.Clock).trim())) fail(out, "clock:" + id, "clock '" + r.Clock + "' is not one of: " + CLOCKS.join(", "));
        const v = VALUE_COLS.map((c) => r[c]).find((x) => x !== undefined);
        if (t.name !== "clocks" && (!v || !String(v).trim())) fail(out, "clock:" + id, "timer row has no value");
      }
    }
    for (const t of ctx.tables.values()) {
      if (t.header.includes("Clock")) continue;
      for (const r of t.rows) for (const c of VALUE_COLS) {
        if (r[c] === undefined || !TIME_UNIT.test(r[c])) continue;
        const refs = (String(r[c]).match(/\b(?:TM|OT|QW)-[A-Z0-9]+\b/g) || []).filter((x) => timerIds.has(x));
        if (!refs.length) fail(out, "clock:" + r.ID, "timed value '" + r[c] + "' in table " + t.name + ", which has no Clock column");
      }
    }
    for (const want of CLOCKS) if (!ctx.tables.get("clocks") || !ctx.tables.get("clocks").rows.some((r) => r.Clock === want)) fail(out, "clock:definitions", "the clocks table must define '" + want + "'");
    ctx.notes.push("timer rows with a clock: " + timers + " (incl. the 3 clock definitions)");
  },

  sections(ctx, out) {
    const lines = ctx.text.split("\n");
    const want = [
      ["prices", /^## 1\. Price per mission and per kill/],
      ["bands", /^## 2\. Bands and hysteresis/],
      ["quiet-windows", /^## 3\. Quiet windows per band/],
      ["bribe", /^## 4\. Buy-off \(bribe\) formula/],
      ["open-season", /^## 5\. Open Season/],
      ["timers", /^## 6\. Every other timer and its clock/],
    ];
    const heads = lines.map((l, i) => ({ l, i })).filter((x) => /^## /.test(x.l));
    const inSection = (re) => {
      const h = heads.find((x) => re.test(x.l));
      if (!h) return null;
      const next = heads.find((x) => x.i > h.i);
      return [...ctx.tables.values()].filter((t) => t.line > h.i && (!next || t.line < next.i + 1));
    };
    for (const [key, re] of want) {
      const ts = inSection(re);
      if (!ts) fail(out, "sections:" + key, "missing heading " + re);
      else if (!ts.some((t) => t.rows.length)) fail(out, "sections:" + key, "section has no table rows");
    }
    const prices = ctx.tables.get("prices");
    if (!prices || !prices.rows.some((r) => /kill/i.test(r.Event)) || !prices.rows.some((r) => /heist/i.test(r.Event))) fail(out, "sections:prices", "the price table needs kill rows and heist rows");
    const bands = (ctx.tables.get("bands") || { rows: [] }).rows.map((r) => Number(r.Band)).filter((b) => b > 0);
    const qw = ctx.tables.get("quiet-windows");
    for (const b of bands) if (!qw || !qw.rows.some((r) => Number(r.Band) === b)) fail(out, "sections:quiet-windows", "no quiet window for band " + b);
    const os = inSection(want[4][1]) || [];
    if (!os.some((t) => t.header.includes("Clock") && t.rows.length)) fail(out, "sections:open-season", "Open Season has no timer table");
    const costs = ctx.tables.get("costs");
    if (!costs || !costs.rows.some((r) => /bribe formula/i.test(r.Item))) fail(out, "sections:bribe", "no bribe formula row");
    ctx.notes.push("bands with a quiet window: " + bands.join(","));
  },

  switch(ctx, out) {
    const t = ctx.text;
    const sw = (t.match(/\*\*Switch:\*\* `(SkTr_G_[A-Za-z0-9_]+)`/) || [])[1];
    if (!sw) fail(out, "switch:name", "no named switch global");
    else {
      if (!new RegExp("`0` = per mission").test(t) || !new RegExp("`1` = per kill").test(t)) fail(out, "switch:values", "switch values 0 = per mission and 1 = per kill not stated");
    }
    if (!t.includes("Default: per mission (pending Stephen, patent self-check §7)")) fail(out, "switch:default", "default not marked per mission (pending Stephen, patent self-check §7)");
    const prices = ctx.tables.get("prices");
    const models = new Set((prices ? prices.rows : []).map((r) => r.Model));
    for (const m of models) if (!["per mission", "per kill", "both"].includes(m)) fail(out, "switch:model", "unknown model " + m);
    if (!models.has("per mission") || !models.has("per kill")) fail(out, "switch:model", "the price table must carry both models");
    const sc = readText(repoFile(path.join("docs", "patent-self-check.md")));
    if (!/^## 7\. Per-kill vs per-mission price/m.test(sc) || !/\*\*Recommendation: per-mission/.test(sc)) fail(out, "switch:selfcheck", "patent self-check §7 no longer recommends per-mission");
    for (const d of ctx.decisions.values()) if (/per[- ]mission|per[- ]kill/i.test(d.text)) fail(out, "switch:decided", d.id + " now rules on the price model; update the default and drop 'pending Stephen'");
    ctx.notes.push("switch " + sw + "; models in the price table: " + [...models].join(", "));
  },

  sources(ctx, out) {
    let n = 0;
    for (const t of ctx.tables.values()) {
      if (!t.header.includes("Source")) continue;
      if (!t.header.includes("Quote")) {
        fail(out, "sources:" + t.name, "table has a Source column but no Quote column");
        continue;
      }
      for (const r of t.rows) {
        n++;
        const key = "sources:" + r.ID;
        const src = sourceText(ctx, String(r.Source).trim());
        if (src.error) {
          fail(out, key, src.error);
          continue;
        }
        if (!r.Quote || !norm(src.text).includes(norm(r.Quote))) {
          fail(out, key, "quote not found in " + r.Source + ": " + r.Quote);
          continue;
        }
        if (t.name === "bands") continue; // computed column, checked by the bands rule
        const qn = new Set(numbers(r.Quote));
        for (const c of VALUE_COLS) {
          if (r[c] === undefined || isAwaiting(r[c])) continue;
          for (const x of numbers(r[c])) if (!qn.has(x)) fail(out, key, "value " + x + " in '" + r[c] + "' is not a number of its quote");
        }
      }
    }
    ctx.notes.push("sourced rows checked: " + n);
  },

  bands(ctx, out) {
    const d06 = ctx.decisions.get("D06");
    const f10 = featureBlock(ctx.project, "F-10") || "";
    const d226 = ctx.decisions.get("D226");
    const edges = new Map();
    for (const m of norm(d06.text).matchAll(/\b([0-4]) \((<)?([\d,]+)/g)) if (!m[2]) edges.set(Number(m[1]), Number(m[3].replace(/,/g, "")));
    const hys = Number((f10.match(/move down only (\d+)% below an edge/) || [])[1]);
    if (edges.size !== 4 || !hys) return fail(out, "bands:source", "could not read the edges from D06 or the hysteresis from F-10");
    const rows = (ctx.tables.get("bands") || { rows: [] }).rows;
    for (const [b, e] of edges) {
      const r = rows.find((x) => Number(x.Band) === b);
      if (!r) {
        fail(out, "bands:" + b, "no row for band " + b);
        continue;
      }
      const enter = Number((String(r["Enters at"]).match(/[\d,]+/) || ["0"])[0].replace(/,/g, ""));
      const leave = Number((String(r["Leaves below (10% under the edge)"]).match(/[\d,]+/) || ["0"])[0].replace(/,/g, ""));
      if (enter !== e) fail(out, "bands:" + b, "enters at " + enter + ", D06 gives " + e);
      if (leave !== Math.round(e * (1 - hys / 100))) fail(out, "bands:" + b, "leaves below " + leave + ", edge less " + hys + "% is " + Math.round(e * (1 - hys / 100)));
    }
    const h = rows.find((x) => x.ID === "BD-H");
    if (!h || !String(h["Leaves below (10% under the edge)"]).includes(hys + "%")) fail(out, "bands:hysteresis", "hysteresis row must give " + hys + "%");
    const ind = ((ctx.tables.get("band-inputs") || { rows: [] }).rows).find((r) => /independent/i.test(r.Rule));
    if (!d226 || d226.status !== "Decided") fail(out, "bands:independent", "D226 not Decided");
    else if (!ind || ind.Source !== "D226" || !/higher of the Fleet and Tracker prices/.test(ind.Value)) fail(out, "bands:independent", "the independent player's band must be vanilla bounty + the higher of the two prices, sourced D226");
    ctx.notes.push("D06 edges " + [...edges].map(([b, e]) => b + ":" + e).join(" ") + "; F-10 hysteresis " + hys + "%");
  },
};

run(async () => {
  const argv = process.argv.slice(2);
  const rule = argValue(argv, "--rule", "");
  if (!rules[rule]) throw new Error("--rule must be one of " + Object.keys(rules).join(", "));
  const project = projectDir(argv);
  const file = repoFile(argValue(argv, "--tuning", path.join("docs", "tuning.md")));
  const text = readText(file);
  const ctx = { project, text, tables: markedTables(text), decisions: loadDecisions(project), notes: [] };
  if (!ctx.tables.size) throw new Error("no wp031 tables in " + file);
  const out = [];
  rules[rule](ctx, out);
  decide(argv, out, TOKENS[rule], "CONTROL FLAGGED " + rule.toUpperCase(), ctx.notes);
});
