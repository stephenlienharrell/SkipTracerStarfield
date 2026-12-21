#!/usr/bin/env node
// WP-012 leaf-wp-012.2: the WP's answers from the session evidence and the operator's eyes.json, written to
// tests/gates/WP-012/evidence/answer.json (no --check) or compared with it (--check). Per question:
//   G-11 persistence  Yes: hunter A keeps AV (plain and copied), keyword, suit, slates after save/quit/load (read back)
//                     and the operator saw the suit, the copied appearance and the scar after the load; Partial: the
//                     read-backs hold but something seen does not; No: a read-back is lost. Fallback (a question for
//                     Stephen, not decided here): alternate pre-built actors per stage.
//   G-06 names        Yes/Partial/No over HUD (token and plain), scanner, dialogue, terminal. Fallback: fixed names.
//   G-27 text         Yes/Partial/No over notice (alias + number), slate (alias, token number), terminal token,
//                     subtitle. Fallback: pre-authored text variants.
//   alias fill, kill counter, holding cell, arrays and Reset(): the measured facts (check-session.mjs gates).
//   [--sessions DIR] [--eyes FILE] [--answer FILE] [--fixture good|partial] [--check]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as L from "./session-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const fx = opt("--fixture");
const sessDir = path.resolve(REPO, fx ? "tests/gates/WP-012/fixtures/sessions" : opt("--sessions", "tests/gates/WP-012/evidence/sessions"));
const eyesFile = path.resolve(REPO, fx ? `tests/gates/WP-012/fixtures/eyes-${fx}.json` : opt("--eyes", "tests/gates/WP-012/evidence/eyes.json"));
const ansFile = path.resolve(REPO, opt("--answer", fx ? `tests/gates/WP-012/fixtures/answer-${fx}.json` : "tests/gates/WP-012/evidence/answer.json"));
const die = (m) => { console.error("FAIL " + m); process.exit(1); };

const S = L.loadSessions(sessDir);
const runF = L.SESSIONS.flatMap((s) => L.judgeRun(S, s));
if (runF.length) die("sessions incomplete: " + runF.join("; "));
if (!fs.existsSync(eyesFile)) die(`no ${path.relative(REPO, eyesFile)} (wp012_runs.py eyes ... after the operator part)`);
const eyes = JSON.parse(fs.readFileSync(eyesFile, "utf8"));
const E = L.judgeEyes(eyes);
if (E.f.length) die(E.f.join("; "));
const it = E.items;
const persist = L.judgePersist(S), hold = L.judgeHold(S), kill = L.judgeKill(S), fill = L.judgeFill(S), arr = L.judgeArrays(S), reset = L.judgeReset(S);
const g11 = persist.f.length ? "No" : L.tri(["outfit-suit", "appearance-copied", "scar-visible"].map((k) => it[k])) === "Yes" ? "Yes" : "Partial";
const g06 = L.tri(["hud-token", "hud-plain", "scanner-token", "dialogue-token", "terminal-alias"].map((k) => it[k]));
const g27 = L.tri(["notice-alias-number", "slate-alias", "slate-token-number", "terminal-token", "subtitle-alias"].map((k) => it[k]));
const keyFill = ["sge-flags", "dead-flags", "v2-added-by-script"].map((k) => (fill.facts[k] && fill.facts[k].match ? "yes" : "no"));
const facts = {
  format: "sktr-wp012-answer/1",
  answers: {
    "G-11": g11, "G-06": g06, "G-27": g27,
    alias_fill: fill.f.length ? "No" : L.tri(keyFill),
    kill_counter: kill.f.length ? "No" : "Yes",
    holding_cell_keeps: hold.f.length ? "No" : "Yes",
    struct_array: arr.facts.struct_rows === 40 && !arr.f.length ? "Yes" : "No",
  },
  branches: {
    "G-11": g11 === "Yes" ? "runtime changes on parked hunters are kept" : "QUESTION for Stephen: fallback alternate pre-built actors per stage (see what failed)",
    "G-06": g06 === "Yes" ? "SetOverrideName with alias tokens" : "QUESTION for Stephen: fallback fixed names where the token failed",
    "G-27": g27 === "Yes" ? "alias tokens and numbers in text" : "QUESTION for Stephen: fallback pre-authored text variants where the token failed",
    holding_cell: hold.f.length ? "QUESTION: re-run with the holding cell flagged no-reset (the generator does not write that flag yet)" : "the holding cell keeps changed and dead hunters",
  },
  facts: {
    eyes_by: eyes.by, eyes: it, arrays: arr.facts, fill: fill.facts, kill: kill.facts, hold: hold.facts, reset: reset.facts,
    findings: { persist: persist.f, hold: hold.f, kill: kill.f, fill: fill.f, arrays: arr.f, reset: reset.f },
  },
};
const text = JSON.stringify(facts, null, 1) + "\n";
if (argv.includes("--check")) {
  if (!fs.existsSync(ansFile) || fs.readFileSync(ansFile, "utf8").replace(/\r\n/g, "\n") !== text) die("answer file is missing or differs from the evidence");
} else fs.writeFileSync(ansFile, text);
const a = facts.answers;
console.log(`ANSWER RECORDED G-11=${a["G-11"]} G-06=${a["G-06"]} G-27=${a["G-27"]} fill=${a.alias_fill} kill=${a.kill_counter} hold=${a.holding_cell_keeps} struct=${a.struct_array} cap=${arr.facts.cap}`);
