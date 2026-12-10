#!/usr/bin/env node
// WP-205: no computer-use tool call was made in this WP's session(s).
// Reads Claude Code session transcripts (.jsonl) and counts tool_use blocks whose
// name contains "computer-use" or "computer_" (remote-devices form). A transcript
// counts only if it mentions the WP branch name, so the wrong file can't pass.
// usage: node check-no-cu.mjs --transcript <a.jsonl> [--transcript <b.jsonl>] [--must-flag E_CU_CALL]
import fs from "node:fs";

const args = process.argv.slice(2);
const files = args.flatMap((a, i) => (a === "--transcript" ? [args[i + 1]] : []));
const mi = args.indexOf("--must-flag"); const mustFlag = mi >= 0 ? args[mi + 1] : undefined;
const errors = []; const flag = (c, m) => errors.push(`${c}: ${m}`);
let toolUses = 0, cu = 0;
if (files.length === 0) flag("E_NO_TRANSCRIPT", "no --transcript given");
for (const f of files) {
  let txt = "";
  try { txt = fs.readFileSync(f, "utf8"); } catch (e) { flag("E_NO_TRANSCRIPT", `${f}: ${e.message}`); continue; }
  if (!txt.includes("wp-205-text-only")) flag("E_WRONG_TRANSCRIPT", `${f} never mentions wp-205-text-only`);
  for (const line of txt.split(/\r?\n/)) {
    if (!line.trim()) continue;
    let o; try { o = JSON.parse(line); } catch { continue; }
    const content = o?.message?.content;
    if (o?.type !== "assistant" || !Array.isArray(content)) continue;
    for (const b of content) {
      if (b?.type !== "tool_use") continue;
      toolUses++;
      if (/computer-use|mcp__remote-devices__computer_/.test(String(b.name))) { cu++; flag("E_CU_CALL", `${b.name}`); }
    }
  }
}
if (toolUses === 0 && files.length) flag("E_NO_TOOL_USES", "transcripts hold no tool_use at all (wrong format?)");
if (mustFlag) {
  if (errors.some((e) => e.startsWith(mustFlag + ":"))) { console.log(`CONTROL FLAGGED ${mustFlag}`); process.exit(0); }
  console.log(`control NOT flagged ${mustFlag}; errors: ${errors.join(" | ") || "none"}`); process.exit(1);
}
if (errors.length) { errors.slice(0, 20).forEach((e) => console.log(e)); process.exit(1); }
console.log(`NO COMPUTER USE IN WP (${toolUses} tool calls read)`);
