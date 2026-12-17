#!/usr/bin/env node
// WP-206 leaf-wp-206.2: decides the in-game alias test from the harness user log (SkTr_Proto206_Harness.psc lines)
// and the test plugin's spec (which alias each quest holds, which layout). Nothing about the expected result is in this
// script: alias IDs, names, types and layouts come from the spec.
//   --log <SkTr_Harness206.user.log> [--spec tests/gates/WP-206/bor/proto/records/proto206.yaml] [--out <file>]
//   (default)          every quest whose aliases all have the vanilla layout: GetAlias(i) returns the alias with ID i
//                      (its own name, on its own quest, castable to its type) for every i in the spec, GetAlias(N) with
//                      N one past the last ID returns None, every reference alias reads back the marker forced into it
//                      (and every location alias its location, when one was forced); the quest started.
//                      -> "ALIASES RESOLVE OK quests=<q> aliases=<a> refs_forced=<r>"
//   --controls         the layout probes: prints PROBE <tag> layout=<l> result=<resolves|broken> resolved=<k>/<n>;
//                      exit 0 + "B12 CONTROL REPRODUCED resolved=<k>/<n>" only when the b12-layout quest is broken
//                      (the in-game positive control: the harness sees the WP-021 failure when it is there)
//   --controls --must-flag  positive control of --controls: exit 0 + "CONTROLS CHECK FLAGGED" only on a log where the
//                      b12-layout quest resolves (or the log is incomplete)
//   --must-flag        positive control for the default mode: exit 0 + "SESSION CONTROL FLAGGED quests=<k>" only when
//                      at least one vanilla-layout quest does not resolve (use on a fixture log that must fail)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseSpec, parseLog, judge } from "./session-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const out = [];
const say = (l) => { out.push(l); console.log(l); };
const write = () => { const o = opt("--out"); if (o) fs.writeFileSync(path.resolve(o), out.join("\n") + "\n"); };

function main() {
  const logFile = opt("--log");
  if (!logFile) { console.error("FAIL: --log <user log>"); process.exitCode = 2; return; }
  const spec = parseSpec(fs.readFileSync(path.resolve(REPO, opt("--spec", "tests/gates/WP-206/bor/proto/records/proto206.yaml")), "utf8"));
  const ev = parseLog(fs.readFileSync(path.resolve(logFile), "utf8"));
  const fails = [];
  if (!ev.start) fails.push("no START line");
  if (!ev.done) fails.push("no DONE line");
  const aliasCount = ev.done ? Number(ev.done.aliascount) : NaN;
  const vanillaQ = spec.filter((q) => q.aliases.every((a) => a.layout === "vanilla"));
  const probeQ = spec.filter((q) => !vanillaQ.includes(q));
  if (vanillaQ.length < 1 || !vanillaQ.some((q) => q.aliases.filter((a) => a.type === "reference").length >= 4)) fails.push("the spec has no vanilla-layout quest with 4 reference aliases");
  if (ev.done && Number(ev.done.quests) !== spec.length) fails.push(`DONE says quests=${ev.done.quests}, the spec has ${spec.length}`);
  const results = {};
  for (const q of spec) {
    const j = judge(q, ev, aliasCount);
    results[q.tag] = j;
    const layout = [...new Set(q.aliases.map((a) => a.layout))].join("+");
    say(`QUEST ${q.tag} layout=${layout} aliases=${j.n} resolved=${j.resolved}/${j.n} ${j.ok ? "resolves" : "broken"}${j.notes.length ? " | " + j.notes.join("; ") : ""}`);
  }
  if (has("--controls")) {
    for (const q of probeQ) say(`PROBE ${q.tag} layout=${q.aliases[0].layout} result=${results[q.tag].ok ? "resolves" : "broken"} resolved=${results[q.tag].resolved}/${results[q.tag].n}`);
    const b12 = probeQ.find((q) => q.aliases.every((a) => a.layout === "b12"));
    if (!b12) fails.push("the spec has no b12-layout quest");
    else if (results[b12.tag].ok) fails.push(`the b12-layout quest ${b12.tag} resolves in game: the b12 failure did not reproduce`);
    if (has("--must-flag")) {
      // positive control of the controls check: on a log where the b12 quest resolves, the check must refuse
      if (!fails.length) { say("FAIL control: the b12 quest is broken in this log"); write(); process.exitCode = 1; return; }
      say(`CONTROLS CHECK FLAGGED findings=${fails.length}`);
      return write();
    }
    if (fails.length) { for (const f of fails) say("FAIL " + f); write(); process.exitCode = 1; return; }
    say(`B12 CONTROL REPRODUCED resolved=${results[b12.tag].resolved}/${results[b12.tag].n}`);
    return write();
  }
  const bad = vanillaQ.filter((q) => !results[q.tag].ok);
  if (has("--must-flag")) {
    if (!bad.length) { say("FAIL control: every vanilla-layout quest resolves in this log"); write(); process.exitCode = 1; return; }
    say(`SESSION CONTROL FLAGGED quests=${bad.length}`);
    return write();
  }
  for (const q of bad) fails.push(`${q.tag} does not resolve`);
  if (fails.length) { for (const f of fails) say("FAIL " + f); write(); process.exitCode = 1; return; }
  const aliases = vanillaQ.reduce((n, q) => n + q.aliases.length, 0);
  const refs = vanillaQ.reduce((n, q) => n + q.aliases.filter((a) => a.type === "reference").length, 0);
  say(`ALIASES RESOLVE OK quests=${vanillaQ.length} aliases=${aliases} refs_forced=${refs}`);
  write();
}
main();
