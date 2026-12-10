#!/usr/bin/env node
// leaf-wp-007.1:G24 (VO-26). tools/xedit/SkTr_InfoExport.pas is exactly the script tools/build/make-info-export.mjs
// generates from docs/dialogue-index.csv, it names every distinct WHOLE and PLAYER INFO once, and every script in
// tools/xedit still passes the WP-004 read-only and documented-API check (tools/gates/wp-004/check-pas.mjs).
// Positive control: a copy with one key removed is not the generated script. Prints INFO EXPORT SCRIPT OK infos=<n>.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { finish, fromRoot } from "./lib.mjs";
import { generate } from "../../build/make-info-export.mjs";
import { vo26Rows } from "../../build/dialogue-rows.mjs";

const failures = [];
const rows = vo26Rows(fromRoot("docs/dialogue-index.csv"));
const ids = new Set(rows.map((r) => r.key.id));
const { text, count } = generate(rows);
const cur = readFileSync(fromRoot("tools/xedit/SkTr_InfoExport.pas"), "utf8");
if (cur !== text) failures.push("tools/xedit/SkTr_InfoExport.pas differs from the generated script (node tools/build/make-info-export.mjs)");
const keys = [...cur.matchAll(/W := W \+ '([SM][0-9A-F]+),';/g)].map((m) => m[1]);
if (keys.length !== ids.size || new Set(keys).size !== keys.length || count !== ids.size) failures.push(`keys in the script ${keys.length} (distinct ${new Set(keys).size}), distinct INFOs ${ids.size}`);
for (const r of rows) {
  const k = (r.key.file === "Starfield.esm" ? "S" : "M") + r.key.match;
  if (!keys.includes(k)) { failures.push("row " + r.line_key + " INFO " + r.source_infos + " not in the script"); break; }
}
const bad = cur.replace(/\r\n  W := W \+ '[SM][0-9A-F]+,';/, "");
if (bad === text) failures.push("control: removing one key did not change the script");
else console.log("control flagged: a script with one key removed differs from the generated one");
const r = spawnSync(process.execPath, [fromRoot("tools/build/make-info-export.mjs"), "--check"], { encoding: "utf8" });
if (r.status !== 0) failures.push("make-info-export --check: " + r.stdout + r.stderr);
const p = spawnSync(process.execPath, [fromRoot("tools/gates/wp-004/check-pas.mjs"), "tools/xedit"], { encoding: "utf8", cwd: fromRoot(".") });
if (p.status !== 0 || !/XEDIT DRAFTS OK/.test(p.stdout) || !/SkTr_InfoExport\.pas/.test(p.stdout)) failures.push("check-pas tools/xedit: " + p.stdout + p.stderr);
else console.log(p.stdout.trim().split(/\r?\n/)[0]);
finish(failures, "INFO EXPORT SCRIPT OK infos=" + ids.size);
