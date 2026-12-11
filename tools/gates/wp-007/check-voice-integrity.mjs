#!/usr/bin/env node
// leaf-wp-007.1:G23 (VO-26). tools/build/voice-integrity.mjs on fixtures built in a temp folder from
// docs/dialogue-index.csv itself: an export holding every WHOLE and PLAYER row's INFO with one response (the row's
// text with other punctuation and case, so normText is exercised) and a WEM File number, and a voice listing made by
// tools/build/ba2-list.mjs from a synthetic BA2 that holds each row's voice file for each voice type. The good set
// passes with the row count measured from the CSV; the controls (one INFO missing, one with two responses, one text
// changed, one voice file gone, a baseline hash that differs) are each flagged for their own row and reason.
// Prints VOICE INTEGRITY CHECK OK rows=<n> infos=<n>.
import path from "node:path";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { finish, tmpDir, rmTree, fromRoot } from "./lib.mjs";
import { vo26Rows, parseCsv } from "../../build/dialogue-rows.mjs";
import { ba2Bytes } from "../../build/ba2.mjs";
import { readText } from "./lib.mjs";

const failures = [];
const csvRows = parseCsv(readText(fromRoot("docs/dialogue-index.csv")));
const want = csvRows.filter((r) => r.tag === "WHOLE" || r.tag === "PLAYER").length;
const rows = vo26Rows(fromRoot("docs/dialogue-index.csv"));
if (rows.length !== want || !want) failures.push(`row reader gives ${rows.length} rows, the CSV has ${want} WHOLE+PLAYER rows`);
const keyOf = (k) => (k.file === "Starfield.esm" ? "S" : "M") + k.match;
const infos = new Map();
for (const r of rows) if (!infos.has(r.key.id)) infos.set(r.key.id, r);
const ids = [...infos.keys()];
const wemOf = (id) => (0x00100000 + ids.indexOf(id)).toString(16).toUpperCase().padStart(8, "0");

function exportText({ drop = null, twoResp = null, changeText = null } = {}) {
  const out = ["SKTR_INFOEXPORT v1 wanted=" + ids.length];
  for (const id of ids) {
    if (id === drop) continue;
    const r = infos.get(id);
    out.push(`@@INFO KEY=${keyOf(r.key)} FILE=${r.key.file} FID=${id} EDID=Fixture${id}`);
    const text = id === changeText ? "Something else entirely." : r.text.toUpperCase().replace(/[.,!?]/g, " ;");
    out.push(`Responses\\Response\\NAM1 - Response Text = ${text}`);
    out.push(`Responses\\Response\\TRDA - Response Data\\WEM File = ${wemOf(id)}`);
    if (id === twoResp) {
      out.push(`Responses\\Response[0001]\\NAM1 - Response Text = ${text}`);
      out.push(`Responses\\Response[0001]\\TRDA - Response Data\\WEM File = ${wemOf(id)}`);
    }
  }
  out.push("SKTR_INFOEXPORT_END found=" + (ids.length - (drop ? 1 : 0)));
  return out.join("\r\n") + "\r\n";
}

const T = tmpDir();
const vi = (exp, list, extra = []) => spawnSync(process.execPath, [fromRoot("tools/build/voice-integrity.mjs"), "--export", exp, "--voices", list, ...extra], { encoding: "utf8" });
try {
  const names = new Set();
  for (const r of rows) for (const vt of r.voiceTypes) names.add(`Sound\\Voice\\${r.key.file}\\${vt}\\${wemOf(r.key.id).toLowerCase()}.wem`);
  const allNames = [...names, "Sound\\Voice\\Starfield.esm\\npcfx\\00000001.wem"];
  const gone = [...names][7];
  const ba2 = path.join(T, "Fixture - Voices01.ba2"), ba2b = path.join(T, "Fixture - Voices02.ba2");
  writeFileSync(ba2, ba2Bytes("GNRL", allNames));
  writeFileSync(ba2b, ba2Bytes("GNRL", allNames.filter((n) => n !== gone)));
  const list = path.join(T, "voices.txt"), listGone = path.join(T, "voices-gone.txt");
  for (const [src, out] of [[ba2, list], [ba2b, listGone]]) {
    const r = spawnSync(process.execPath, [fromRoot("tools/build/ba2-list.mjs"), src, "--out", out, "--prefix", "sound/voice/"], { encoding: "utf8" });
    if (r.status !== 0 || !/BA2 LIST OK archives=1/.test(r.stdout)) failures.push("ba2-list: " + r.stdout + r.stderr);
  }
  const good = path.join(T, "good.txt");
  writeFileSync(good, exportText());
  const base = path.join(T, "baseline.json");
  const used = path.join(T, "used.txt");
  let r = vi(good, list, ["--write-baseline", base, "--write-used", used]);
  const usedLines = readText(used).split(/\r?\n/).filter(Boolean);
  if (usedLines.length !== names.size) failures.push(`--write-used kept ${usedLines.length} lines, want ${names.size}`);
  const r2 = vi(good, used);
  if (r2.status !== 0) failures.push("the used listing alone does not pass: " + r2.stdout.slice(0, 300));
  const m = /VOICE INTEGRITY OK rows=(\d+) infos=(\d+) voicefiles=(\d+)/.exec(r.stdout);
  if (r.status !== 0 || !m || Number(m[1]) !== want || Number(m[2]) !== ids.length) failures.push("good fixture: exit " + r.status + " " + r.stdout.slice(-400) + r.stderr);
  else console.log("good: " + m[0]);
  const pick = (i) => ids[i];
  const firstRow = (id) => rows.find((x) => x.key.id === id).line_key;
  const cases = [
    ["INFO missing", exportText({ drop: pick(3) }), list, [], pick(3), /INFO missing/],
    ["two responses", exportText({ twoResp: pick(5) }), list, [], pick(5), /2 responses, want exactly 1/],
    ["text changed", exportText({ changeText: pick(9) }), list, [], pick(9), /text changed/],
    ["voice file gone", exportText(), listGone, [], null, /voice file missing: sound\/voice\//],
    ["baseline hash differs", exportText({ changeText: pick(11) }), list, ["--baseline", base], pick(11), /text hash differs from the baseline/],
  ];
  for (const [name, text, l, extra, id, re] of cases) {
    const f = path.join(T, "case.txt");
    writeFileSync(f, text);
    r = vi(f, l, extra);
    const hit = r.stdout.split(/\r?\n/).find((x) => re.test(x) && (!id || x.includes(" " + firstRow(id) + " ")));
    if (r.status !== 1 || !hit) failures.push(`${name}: not flagged (exit ${r.status}) ${r.stdout.slice(0, 300)}`);
    else console.log(`flagged (${name}): ${hit.slice(0, 160)}`);
  }
} finally {
  rmTree(T);
}
finish(failures, `VOICE INTEGRITY CHECK OK rows=${want} infos=${ids.length}`);
