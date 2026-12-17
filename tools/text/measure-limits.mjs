#!/usr/bin/env node
// Measure the longest vanilla text per record field from the xEdit dumps in the project files
// (research/xedit-lookups/raw/*.txt.gz), so the WP-079 text limits rest on measured data, not guesses.
//
//   node tools/text/measure-limits.mjs [--project <dir>] [--json]
//
// The dumps print a record as "==== SIG EditorID [FormID] ..." followed by "  FIELD - Label = value"; a line break
// inside a value is printed as " / ". Lengths are counted with each " / " turned back into one newline character.
// Node 18+, standard library only.
import { readFileSync, existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";

export const DUMPS = ["dumps.txt.gz", "sfta_quests.txt.gz", "pass2_dumps.txt.gz"];

// SIG -> field label prefixes that carry player-facing text.
export const FIELDS = {
  QUST: { FULL: "FULL - Name", NNAM: "NNAM - Display Text", CNAM: "CNAM - Log Entry" },
  MESG: { FULL: "FULL - Name", DESC: "DESC - Description", ITXT: "ITXT - " },
  BOOK: { FULL: "FULL - Name", DESC: "DESC - Book Text" },
  TMLM: { FULL: "FULL - Name", ITXT: "ITXT - Text", UNAM: "UNAM - Display Text", BTXT: "BTXT - Text" },
  PERK: { FULL: "FULL - Name", DESC: "DESC - Description" },
  MISC: { FULL: "FULL - Name" },
};

export function measure(project) {
  const dir = path.join(project, "research", "xedit-lookups", "raw");
  const out = {};
  const seen = new Set();
  for (const f of DUMPS) {
    const file = path.join(dir, f);
    if (!existsSync(file)) throw new Error("missing dump " + file);
    const lines = gunzipSync(readFileSync(file)).toString("utf8").split(/\r?\n/);
    let sig = "";
    let rec = "";
    for (const l of lines) {
      const h = /^==== (\S+) .*\[([0-9A-F]{8})\]/.exec(l);
      if (h) {
        sig = h[1];
        rec = h[2];
        continue;
      }
      const spec = FIELDS[sig];
      if (!spec) continue;
      // Fields at any depth (quest objectives and log entries sit under their stage or objective).
      const m = /^ +([A-Z]{4}) - ([^=]*?) = (.*)$/.exec(l);
      if (!m) continue;
      const label = m[1] + " - " + m[2];
      const field = Object.keys(spec).find((k) => k === m[1] && label.startsWith(spec[k]));
      if (!field) continue;
      const key = sig + "." + field;
      const value = m[3].replace(/ \/ ?/g, "\n").replace(/\s+$/, "");
      if (!value) continue;
      const id = key + "@" + rec + "@" + value.length;
      if (seen.has(id)) continue;
      seen.add(id);
      const o = (out[key] ||= { n: 0, max: 0, example: "" });
      o.n++;
      if (value.length > o.max) {
        o.max = value.length;
        o.example = rec;
      }
    }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const argv = process.argv.slice(2);
  const i = argv.indexOf("--project");
  const project = path.resolve(i >= 0 ? argv[i + 1] : process.env.SKTR_PROJECT_FILES || "/mnt/project-files");
  const res = measure(project);
  if (argv.includes("--json")) console.log(JSON.stringify(res, null, 1));
  else for (const [k, v] of Object.entries(res).sort()) console.log(k.padEnd(10) + " n=" + String(v.n).padEnd(5) + " max=" + v.max + " (" + v.example + ")");
}
