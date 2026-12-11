#!/usr/bin/env node
// leaf-wp-200.1 G10: the WP-200 sample set (tests/gates/WP-200/samples/samples.json) has 20 samples, 10 clean and
// 10 planted (the WP-200 question's numbers); ids are unique; every file exists and its Scriptname matches its path;
// every planted sample has exactly one "; PLANTED: <class>" line whose class equals the manifest's; no clean sample
// and no probe has a PLANTED marker; at least one clean sample is a repo script under scripts/Source/SkTr; every
// probe has exactly one "; PROBE:" line (except support scripts). Prints SAMPLES OK clean=<n> planted=<m> probes=<k>.
import { existsSync } from "node:fs";
import { loadSamples, markerLines, fromRoot, finish } from "./lib.mjs";
import { namespaceRoot, readText } from "../../papyrus-check/lib.mjs";

const m = loadSamples();
const fails = [];
const s = m.samples || [];
const clean = s.filter((x) => x.kind === "clean"), planted = s.filter((x) => x.kind === "planted");
if (s.length !== 20) fails.push(`${s.length} samples, want 20`);
if (clean.length !== 10) fails.push(`${clean.length} clean samples, want 10`);
if (planted.length !== 10) fails.push(`${planted.length} planted samples, want 10`);
if (s.some((x) => !["clean", "planted"].includes(x.kind))) fails.push("a sample has a kind other than clean or planted");
const ids = [...s, ...(m.probes || [])].map((x) => x.id);
if (new Set(ids).size !== ids.length) fails.push("duplicate ids");
const files = [...s, ...(m.probes || [])].map((x) => x.file.toLowerCase());
if (new Set(files).size !== files.length) fails.push("a file is listed twice");
for (const x of [...s, ...(m.probes || [])]) {
  const f = fromRoot(x.file);
  if (!existsSync(f)) { fails.push(`${x.id}: missing ${x.file}`); continue; }
  const ns = namespaceRoot(f, readText(f));
  if (ns.error) fails.push(`${x.id}: ${ns.error}`);
  const p = markerLines(f, "PLANTED"), q = markerLines(f, "PROBE");
  if (x.kind === "planted") {
    if (p.length !== 1) fails.push(`${x.id}: ${p.length} PLANTED markers, want 1`);
    else if (p[0].text !== x.class) fails.push(`${x.id}: marker class '${p[0].text}' != manifest '${x.class}'`);
  } else if (p.length) fails.push(`${x.id}: unexpected PLANTED marker`);
  if (x.question && !/^support script/.test(x.question) && q.length !== 1) fails.push(`${x.id}: ${q.length} PROBE markers, want 1`);
}
if (!clean.some((x) => x.file.startsWith("scripts/Source/SkTr/"))) fails.push("no clean sample is a repo script");
finish(fails, `SAMPLES OK clean=${clean.length} planted=${planted.length} probes=${(m.probes || []).length}`);
