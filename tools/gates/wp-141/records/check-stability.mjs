#!/usr/bin/env node
// G5: FormIDs are stable. Two runs give byte-identical plans; adding a record keeps every earlier FormID;
// a removed record's FormID is retired and never reused; --frozen refuses a lock change.
// usage: node check-stability.mjs --specs tools/records/examples
import fs from "node:fs";
import path from "node:path";
import { args, cli, readJson, repoPath, reporter, tmp } from "./lib.mjs";

const { opt } = args();
const specs = repoPath(opt("--specs", "tools/records/examples"));
const r = reporter("RECORDS FORMIDS STABLE");
const d = tmp();
const lock = path.join(d, "formids.lock.json");
const run = (s, out, ...extra) => cli("plan", "--specs", s, "--lock", lock, "--out", path.join(d, out), ...extra);
const ids = (p) => Object.fromEntries(readJson(path.join(d, p)).records.map((x) => [x.editorId, x.formId]));

let res = run(specs, "a.json");
if (res.code !== 0) r.flag("E_PLAN", res.out);
res = run(specs, "b.json", "--frozen");
if (res.code !== 0) r.flag("E_PLAN", res.out);
if (!r.errors.length && !fs.readFileSync(path.join(d, "a.json")).equals(fs.readFileSync(path.join(d, "b.json"))))
  r.flag("E_NOT_DETERMINISTIC", "two plan runs differ");

// copy the specs and add a record at the front of the first file
const s2 = path.join(d, "specs2");
fs.cpSync(specs, s2, { recursive: true });
fs.writeFileSync(path.join(s2, "000-added.json"), JSON.stringify({ records: [{ kind: "Keyword", editorId: "SkTr_Stability_Added" }] }));
res = run(s2, "frozen-fail.json", "--frozen");
if (res.code !== 1 || !res.out.includes("E_LOCK_CHANGED")) r.flag("E_FROZEN", `--frozen with a new record: exit ${res.code} ${res.out.trim()}`);
res = run(s2, "c.json");
if (res.code !== 0) r.flag("E_PLAN", res.out);
if (!r.errors.length) {
  const a = ids("a.json"), c = ids("c.json");
  for (const [e, f] of Object.entries(a)) if (c[e] !== f) r.flag("E_ID_MOVED", `${e}: ${f} -> ${c[e]}`);
  const maxA = Math.max(...Object.values(a).map((x) => parseInt(x, 16)));
  if (parseInt(c.SkTr_Stability_Added, 16) !== maxA + 1) r.flag("E_ID_ORDER", `added record got ${c.SkTr_Stability_Added}, want next free after ${maxA.toString(16)}`);
  // remove the added record and add another: the retired ID must not be reused
  fs.rmSync(path.join(s2, "000-added.json"));
  fs.writeFileSync(path.join(s2, "001-other.json"), JSON.stringify({ records: [{ kind: "Keyword", editorId: "SkTr_Stability_Other" }] }));
  res = run(s2, "e.json");
  if (res.code !== 0) r.flag("E_PLAN", res.out);
  else {
    const e = ids("e.json");
    if (e.SkTr_Stability_Other === c.SkTr_Stability_Added) r.flag("E_ID_REUSED", `retired ${c.SkTr_Stability_Added} reused`);
    if (!readJson(lock).retired.SkTr_Stability_Added) r.flag("E_NOT_RETIRED", "removed EditorID not in lock.retired");
    for (const [k, f] of Object.entries(a)) if (e[k] !== f) r.flag("E_ID_MOVED", `${k}: ${f} -> ${e[k]}`);
  }
}
r.finish();
