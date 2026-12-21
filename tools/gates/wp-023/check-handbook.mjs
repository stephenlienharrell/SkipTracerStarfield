#!/usr/bin/env node
// WP-023 leaf-wp-023.1 (cloud only: the project-files mount): the shared handbook general/bethesda-modding-handbook.md
// holds a "### Lessons from WP-023 prep" section before "## Update log", each of its bullets with an evidence level
// (PROVEN, READ, REPORTED or INFERRED, or a "pattern" marked so), and one Update-log line for WP-023 prep; the section
// names no user folder, no repo path of this project and not the banned word (general lessons only).
//   [--section "<title>" --log "<log name>"]  another WP-023 section (leaf-wp-023.4: "Lessons from WP-023 delivery
//                matching" and "WP-023 delivery matching"); default the prep section of leaf-wp-023.1
//   [--control]  the same checks on copies broken in memory must flag each; prints HANDBOOK CONTROL FLAGGED n=<k>
// Prints HANDBOOK WP-023 SECTION OK bullets=<n>.
import path from "node:path";
import { PROJECT, readText, parseArgs, finish } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--section", "--log"]);
const SEC = "### " + (flags["--section"] || "Lessons from WP-023 prep");
const LOG = flags["--log"] || "WP-023 prep";
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LOG_RE = new RegExp(`^- 2026-12-\\d\\d: ${esc(LOG)} \\(`, "m");
const WORD = ["sis", "eme", "N"].join("").split("").reverse().join("").toLowerCase();
const text = readText(path.join(PROJECT, "general", "bethesda-modding-handbook.md"));
export function check(t) {
  const P = [];
  const i = t.indexOf(SEC), u = t.indexOf("## Update log");
  if (i < 0) return [["E_SECTION", `no '${SEC}' section`]];
  if (u < 0 || i > u) P.push(["E_SECTION", "the section is not before '## Update log'"]);
  const sec = t.slice(i, t.indexOf("\n### ", i + 5) > 0 && t.indexOf("\n### ", i + 5) < u ? t.indexOf("\n### ", i + 5) : u);
  const bullets = sec.split("\n").filter((l) => l.startsWith("- "));
  if (bullets.length < 3) P.push(["E_SECTION", `${bullets.length} bullets`]);
  for (const b of bullets) if (!/(PROVEN|READ|REPORTED|INFERRED)/.test(b)) P.push(["E_LEVEL", `no evidence level: ${b.slice(0, 60)}`]);
  if (/[A-Za-z]:\\Users\\|E:\\SkipTracerDev|E:\\SFVoiceWork|tests\/gates\/WP-|SkTr_/.test(sec) || sec.toLowerCase().includes(WORD)) P.push(["E_PRIVATE", "the section names a user folder, a project path or the banned word"]);
  if (!LOG_RE.test(t.slice(u))) P.push(["E_LOG", `no Update-log line for ${LOG}`]);
  P.bullets = bullets.length;
  return P;
}
if (flags["--control"]) {
  const muts = [
    ["E_SECTION", (t) => t.replace(SEC, "### Lessons from WP-0X")],
    ["E_LEVEL", (t) => t.replace(new RegExp(`(${esc(SEC)}[^\\n]*\\n)`), "$1- an unlevelled claim with no tag\n")],
    ["E_PRIVATE", (t) => t.replace(new RegExp(`(${esc(SEC)}[^\\n]*\\n)`), "$1- READ: see E:\\SkipTracerDev\\repo\n")],
    ["E_LOG", (t) => t.replace(new RegExp(`^- 2026-12-\\d\\d: ${esc(LOG)} \\(.*$`, "m"), "")],
  ];
  const fails = [], notes = [];
  for (const [code, m] of muts) { const hit = check(m(text)).find(([c]) => c === code); if (hit) notes.push("flagged: " + hit.join(" ")); else fails.push(`control ${code} not flagged`); }
  finish(fails, `HANDBOOK CONTROL FLAGGED n=${muts.length - fails.length}`, notes);
} else { const P = check(text); finish(P.map((p) => p.join(" ")), `HANDBOOK ${flags["--section"] ? "WP-023 DELIVERY" : "WP-023"} SECTION OK bullets=${P.bullets}`); }
