#!/usr/bin/env node
// WP-017 leaf-wp-017.1: the bor run sheet docs/parts/WP-017/bor-run.md is complete and runnable on bor (cmd.exe):
//   E_GATES    every gate of tests/gates/WP-017/leaf-wp-017.2.md is named on a "Gates:" line, and no line names
//              a gate the ledger does not have;
//   E_EXPECT   every EXPECT of that ledger appears in the sheet word for word (the sheet states the expected numbers);
//   E_SCRIPT   every repo script a command names (node tools\..., tests\...\*.py) exists, and every wp017_runs.py
//              subcommand used is one the runner has;
//   E_SHELL    no command uses grep, tail, findstr or a bare python (only .venv\Scripts\python.exe);
//   E_GATECHECK gate-check output goes only through tools\gates\wp-200\redact-gate-check.mjs (no direct gate-check.mjs)
//              and the redacted run of leaf-wp-017.2 is there;
//   E_PARTS    the SF1Edit run and the game sessions (wp017_runs.py xedit / run) are only in a Part B that says
//              "PC free"; Parts A and C say windowless; no step asks for the Creation Kit or computer use.
// (default) -> "RUNSHEET OK gates=<n> commands=<n> expects=<n>"
// --sheet <file>  check another sheet. --controls: one edit each on temp copies of the real sheet must be flagged with
//                 its code and the unedited copy must pass -> "RUNSHEET CONTROLS <id>=<code> ... clean=pass"
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const SHEET = path.join(REPO, "docs", "parts", "WP-017", "bor-run.md");
const LEDGER = path.join(REPO, "tests", "gates", "WP-017", "leaf-wp-017.2.md");
const RUNNER = path.join(REPO, "tests", "gates", "WP-017", "bor", "wp017_runs.py");

export function judge(sheet, ledger, runner) {
  const f = [];
  const sh = sheet.replace(/\r\n/g, "\n");
  const gates = [...ledger.matchAll(/^- \[[ x]\] (B\w+):/gm)].map((m) => m[1]);
  const named = new Set([...sh.matchAll(/Gates: (B\w+(?:,\s*B\w+)*)/g)].flatMap((m) => m[1].split(/,\s*/).map((s) => s.trim())));
  for (const g of gates) if (!named.has(g)) f.push(["E_GATES", `gate ${g} is not on a Gates: line`]);
  for (const g of named) if (!gates.includes(g)) f.push(["E_GATES", `a Gates: line names ${g}, which the ledger does not have`]);
  const flat = sh.replace(/\s+/g, " ");
  const expects = [...ledger.matchAll(/^\s+EXPECT: (.+)$/gm)].map((m) => m[1].trim());
  for (const e of expects) if (!flat.includes(e)) f.push(["E_EXPECT", `the sheet does not state the expected output "${e}"`]);
  const blocks = [...sh.matchAll(/```\n([\s\S]*?)```/g)].map((m) => m[1]);
  const cmds = blocks.flatMap((b) => b.split("\n").map((l) => l.trim()).filter(Boolean));
  for (const c of cmds) {
    for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py))/g))
      if (!fs.existsSync(path.join(REPO, ...m[1].split("\\")))) f.push(["E_SCRIPT", `missing script ${m[1]}`]);
    const sub = /wp017_runs\.py (\w+)/.exec(c);
    if (sub && !new RegExp(`"${sub[1]}": cmd_${sub[1]}`).test(runner)) f.push(["E_SCRIPT", `wp017_runs.py has no command ${sub[1]}`]);
    if (/(^|\s|\|)(grep|tail|findstr|python3?)(\s|$)/.test(c)) f.push(["E_SHELL", `shell tool or bare python: ${c}`]);
    if (/(^|[\\/\s])gate-check\.mjs/.test(c)) f.push(["E_GATECHECK", `calls gate-check directly: ${c}`]);
  }
  if (!cmds.some((c) => /tools\\gates\\wp-200\\redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-017\\leaf-wp-017\.2\.md --out /.test(c)))
    f.push(["E_GATECHECK", "no redacted gate-check of leaf-wp-017.2"]);
  const parts = {};
  for (const m of sh.matchAll(/^## (Part [A-Z])([^\n]*)\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)) parts[m[1]] = { head: m[2], body: m[3] };
  const pcFree = /(^|[^-\w])(xedit|run)( |$)/;
  for (const [name, p] of Object.entries(parts)) {
    const pc = [...p.body.matchAll(/wp017_runs\.py (\w+)/g)].map((m) => m[1]).filter((s) => pcFree.test(s));
    if (name !== "Part B" && pc.length) f.push(["E_PARTS", `${name} runs ${pc.join(", ")} (only Part B, PC free)`]);
  }
  if (!parts["Part B"] || !/PC free/.test(parts["Part B"].head)) f.push(["E_PARTS", "no Part B headed PC free"]);
  else for (const s of ["xedit", "run"]) if (!new RegExp(`wp017_runs\\.py ${s}( |$)`, "m").test(parts["Part B"].body)) f.push(["E_PARTS", `Part B does not run ${s}`]);
  for (const n of ["Part A", "Part C"]) if (!parts[n] || !/windowless/.test(parts[n].head)) f.push(["E_PARTS", `${n} is missing or not headed windowless`]);
  for (const c of cmds) if (/CreationKit|\bck\.exe/i.test(c)) f.push(["E_PARTS", `a command starts the Creation Kit: ${c}`]);
  if (/computer use/.test(sh) && !/no step needs the screen or computer use/.test(sh.replace(/\s+/g, " "))) f.push(["E_PARTS", "the sheet asks for computer use"]);
  return { findings: f, gates: gates.length, cmds: cmds.length, expects: expects.length };
}

const CONTROLS = [
  ["findstr", "E_SHELL", (s) => s.replace("node tools\\gates\\wp-017\\check-bor-evidence.mjs --sources", "node tools\\gates\\wp-017\\check-bor-evidence.mjs --sources | findstr OK")],
  ["direct-gatecheck", "E_GATECHECK", (s) => s.replace("tools\\gates\\wp-200\\redact-gate-check.mjs", "tools\\unlazy\\scripts\\gate-check.mjs")],
  ["gate-dropped", "E_GATES", (s) => s.replace("Gates: B5.", "Gates: none.")],
  ["expect-changed", "E_EXPECT", (s) => s.split("SESSION EVIDENCE OK s1 exit=SELF restore=yes shots=4 save=yes").join("SESSION EVIDENCE OK s1")],
  ["run-in-part-a", "E_PARTS", (s) => s.replace("## Part A: windowless, about 10 min\n", "## Part A: windowless, about 10 min\n\n```\n.venv\\Scripts\\python.exe tests\\gates\\WP-017\\bor\\wp017_runs.py run --session s1\n```\n")],
  ["bare-python", "E_SHELL", (s) => s.replace(".venv\\Scripts\\python.exe tests\\gates\\WP-017\\bor\\wp017_runs.py sources", "python tests\\gates\\WP-017\\bor\\wp017_runs.py sources")],
  ["unknown-subcommand", "E_SCRIPT", (s) => s.replace("wp017_runs.py compile\n", "wp017_runs.py compyle\n")],
];

const argv = process.argv.slice(2);
const ledger = fs.readFileSync(LEDGER, "utf8").replace(/\r\n/g, "\n");
const runner = fs.readFileSync(RUNNER, "utf8");
if (argv.includes("--controls")) {
  const real = fs.readFileSync(SHEET, "utf8").replace(/\r\n/g, "\n");
  const out = [];
  let bad = 0;
  const clean = judge(real, ledger, runner).findings;
  if (clean.length) { bad++; for (const [c, t] of clean) console.error(`FAIL: clean sheet ${c} ${t}`); }
  for (const [id, code, edit] of CONTROLS) {
    const s = edit(real);
    if (s === real) { bad++; console.error(`FAIL: control ${id} did not change the sheet`); continue; }
    const codes = judge(s, ledger, runner).findings.map((x) => x[0]);
    if (!codes.includes(code)) { bad++; console.error(`FAIL: control ${id} not flagged with ${code} (got ${codes.join(",") || "nothing"})`); continue; }
    out.push(`${id}=${code}`);
  }
  if (bad) process.exit(1);
  console.log(`RUNSHEET CONTROLS ${out.join(" ")} clean=pass`);
} else {
  const si = argv.indexOf("--sheet");
  const r = judge(fs.readFileSync(si >= 0 ? path.resolve(argv[si + 1]) : SHEET, "utf8"), ledger, runner);
  for (const [c, t] of r.findings) console.error(`FAIL: ${c} ${t}`);
  if (r.findings.length) process.exit(1);
  console.log(`RUNSHEET OK gates=${r.gates} commands=${r.cmds} expects=${r.expects}`);
}
