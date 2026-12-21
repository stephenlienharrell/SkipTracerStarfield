#!/usr/bin/env node
// WP-019 leaf-wp-019.2 C-part (and leaf-wp-019.1 on fixtures): the gate answers, recorded in
// tests/gates/WP-019/evidence/answer.json from the evidence alone (rules in tools/gates/wp-019/lib.mjs):
//   G-18 (Yes/Partial/No) from the session log; G-30 (Yes/Partial/No) from the session log, but only when the PCM test
//   plugin's dump passes (new nodes only, no override, D26); the vanilla insertion route from the lookups report.
//   --log <file> --lookups <file> --dump <file>   inputs (defaults: the evidence files)
//   --answer <file>   the answer file (default tests/gates/WP-019/evidence/answer.json)
//   --check           do not write: the answer file must equal what the inputs give (recorded_utc aside)
// Prints ANSWER RECORDED G18=<answer> G30=<answer> route=<route>.
import fs from "node:fs";
import path from "node:path";
import { args, checkPcmPlugin, decideG18, decideG30, EV, fromRepo, parseLog, parseLookups, parsePluginDump, pcmInsertion, interdictionSat, readText } from "./lib.mjs";

const { flags } = args();
const inp = (k, d) => (flags[k] ? fromRepo(flags[k]) : path.join(EV, d));
const files = { log: inp("--log", "session/SkTr_Harness019.user.log"), lookups: inp("--lookups", "lookups.txt"), dump: inp("--dump", "pcm-dump.txt") };
const out = inp("--answer", "answer.json");
const fails = [];
const text = (k) => (fs.existsSync(files[k]) ? readText(files[k]) : (fails.push(`missing ${files[k]}`), ""));
const ev = parseLog(text("log"));
const g18 = decideG18(ev), g30 = decideG30(ev);
const pcm = checkPcmPlugin(parsePluginDump(text("dump"), "SkTr_Proto_WP019_PCM.esm"));
const look = parseLookups(text("lookups"));
if (!look.end) fails.push("the lookups report is incomplete");
if (!g18.valid) fails.push(...g18.why.map((w) => "G-18: " + w));
if (!g30.valid) fails.push(...g30.why.map((w) => "G-30: " + w));
if (pcm.fails.length) fails.push(...pcm.fails.map((w) => "G-30 plugin: " + w));
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
const ins = pcmInsertion(look);
const ans = {
  format: "sktr-wp019-answer/1",
  g18: { question: "Can our quest end the player's in-system cruise from script, like the Free Lanes interdictions, with no vanilla edit?",
    answer: g18.answer, method: g18.method, after_s: g18.after, controls_back: g18.controls, reentry: g18.reentry, arrival: g18.arrival, branch: g18.branch },
  g30: { question: "Does a PCM content node of ours (no vanilla override) place our overlay location on a planet?",
    answer: g30.answer, landings: g30.landings, overlays: g30.overlays, branch: g30.branch, plugin: pcm.facts },
  vanilla: { pcm_route: ins.route, cross: ins.cross, parent_overridden: ins.parentOverridden, no_override: ins.noOverride, interdiction_sat: interdictionSat(look) },
};
const strip = (o) => { const c = JSON.parse(JSON.stringify(o)); delete c.recorded_utc; return JSON.stringify(c); };
if (flags["--check"]) {
  if (!fs.existsSync(out)) { console.error(`FAIL missing ${out}`); process.exit(1); }
  if (strip(JSON.parse(readText(out))) !== strip(ans)) { console.error(`FAIL ${out} differs from what the evidence gives`); process.exit(1); }
} else {
  fs.writeFileSync(out, JSON.stringify({ ...ans, recorded_utc: new Date().toISOString() }, null, 1) + "\n");
}
console.log(`ANSWER RECORDED G18=${ans.g18.answer} G30=${ans.g30.answer} route=${ans.vanilla.pcm_route}`);
