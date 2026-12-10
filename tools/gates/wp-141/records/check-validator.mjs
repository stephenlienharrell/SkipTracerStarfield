#!/usr/bin/env node
// G4: every bad spec fixture is rejected with its expected code; one more bad case (the banned word) is
// assembled at run time so the word is never committed; the good specs plan cleanly.
// usage: node check-validator.mjs --fixtures tests/gates/WP-141/records/fixtures/specs --good tools/records/examples
import fs from "node:fs";
import path from "node:path";
import { args, cli, readText, repoPath, reporter, tmp } from "./lib.mjs";

const { opt } = args();
const fx = repoPath(opt("--fixtures", "tests/gates/WP-141/records/fixtures/specs"));
const good = repoPath(opt("--good", "tools/records/examples"));
const r = reporter("RECORDS VALIDATOR OK");
const plan = (specs) => { const d = tmp(); return cli("plan", "--specs", specs, "--lock", path.join(d, "l.json"), "--out", path.join(d, "p.json")); };

const cases = fs.readdirSync(fx, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
const banned = tmp();
fs.writeFileSync(path.join(banned, "spec.json"), JSON.stringify({ records: [{ kind: "Message", editorId: "SkTr_Fx_Word", text: `The ${"Ne" + "mesis"} system` }] }));
const all = cases.map((c) => [c, path.join(fx, c), readText(path.join(fx, c, "expect.txt")).trim()]).concat([["banned-word (run time)", banned, "E_BANNED_WORD"]]);
const required = ["E_PREFIX", "E_BANNED_WORD", "E_DUPLICATE", "E_UNRESOLVED", "E_OVERRIDE", "E_MASTER_NOT_ALLOWED", "E_PLACED_REF", "E_ENUM", "E_UNKNOWN_FIELD"];
for (const code of required) if (!all.some(([, , e]) => e === code)) r.flag("E_FIXTURE_MISSING", `no bad-spec fixture expects ${code}`);
for (const [name, dir, want] of all) {
  const res = plan(dir);
  const codes = new Set(res.out.split(/\r?\n/).map((l) => l.split(":")[0]).filter((c) => /^E_[A-Z_]+$/.test(c)));
  if (res.code !== 1) r.flag("E_NOT_REJECTED", `${name}: planner exit ${res.code} (want 1)\n${res.out.trim()}`);
  else if (!codes.has(want)) r.flag("E_WRONG_CODE", `${name}: want ${want}, got ${[...codes].join(",")}`);
}
const ok = plan(good);
if (ok.code !== 0 || !ok.out.includes("PLAN OK")) r.flag("E_GOOD_REJECTED", ok.out.trim());
if (!r.errors.length) console.log(`rejected=${all.length} good=ok`);
r.finish();
