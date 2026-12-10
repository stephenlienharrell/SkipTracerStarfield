#!/usr/bin/env node
// leaf-wp-004.1 (WP-004 acceptance, final audit P-07): the F-blocks of plan/01-technical-features.md, kept in the repo
// as a snapshot so the round-trip record list (record-list.mjs) can be generated and re-checked on any machine.
// The snapshot is the text from the first "### F-01 " heading up to (not including) "## Feature ID index", with the
// project's banned word (AGENTS.md, D131) replaced by "[banned word]" (built at run time, so this file never holds it).
//   --write <snapshot.md> [--plan <plan/01 path>]   extract, redact and write the snapshot
//   --check <snapshot.md> [--plan <plan/01 path>]   the snapshot equals a fresh extract of the live file
//                                                   (cloud only: the live plan is on the project mount)
//   --write-block <wp004.md> [--master <MASTER-PLAN path>]   the WP-004 block of MASTER-PLAN (from its bold title to
//   --check-block <wp004.md> [--master <MASTER-PLAN path>]   the next WP's), redacted the same way; the record list
//                                                             also reads it, for types the block names (H2 list)
// Prints FBLOCK SNAPSHOT WRITTEN blocks=<n> or FBLOCK SNAPSHOT CURRENT blocks=<n> (WP-004 BLOCK ... for the block).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs, finish, fromRoot } from "./lib.mjs";

export const BANNED = new RegExp("ne" + "mesis", "gi");
export const DEFAULT_PLAN = "/mnt/project-files/plan/01-technical-features.md";

export function extract(text) {
  const lines = text.replace(/^﻿/, "").replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((l) => l.startsWith("### F-01 "));
  const end = lines.findIndex((l, i) => i > start && l.startsWith("## Feature ID index"));
  if (start < 0 || end < 0) throw new Error("plan/01 has no '### F-01 ' heading or no '## Feature ID index' heading");
  return lines.slice(start, end).join("\n").replace(BANNED, "[banned word]").replace(/\n*$/, "\n");
}

export const DEFAULT_MASTER = "/mnt/project-files/plan/MASTER-PLAN.md";

export function extractBlock(text) {
  const lines = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((l) => l.startsWith("**WP-004 Create the plugin**"));
  const end = lines.findIndex((l, i) => i > start && /^\*\*WP-\d+ /.test(l));
  if (start < 0 || end < 0) throw new Error("MASTER-PLAN has no '**WP-004 Create the plugin**' block followed by another WP");
  return lines.slice(start, end).join("\n").replace(BANNED, "[banned word]").replace(/\n*$/, "\n");
}

export function blocks(snapshotText) {
  // [{id: "F-01", title, text}] in file order
  const out = [];
  let cur = null;
  for (const line of snapshotText.split("\n")) {
    const m = /^### (F-\d+) (.*)$/.exec(line);
    if (m) { cur = { id: m[1], title: m[2].trim(), text: "" }; out.push(cur); continue; }
    if (/^## /.test(line)) { cur = null; continue; }
    if (cur) cur.text += line + "\n";
  }
  return out;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const { flags } = parseArgs(process.argv.slice(2), ["--write", "--check", "--plan", "--write-block", "--check-block", "--master"]);
  const planPath = flags["--plan"] || DEFAULT_PLAN;
  const masterPath = flags["--master"] || DEFAULT_MASTER;
  const fails = [];
  if (flags["--write-block"] || flags["--check-block"]) {
    if (!existsSync(masterPath)) {
      fails.push(`E_NO_PLAN: ${masterPath} not found (the live plan is on the project mount; this check runs in the cloud)`);
      finish(fails, "");
    } else {
      const fresh = extractBlock(readFileSync(masterPath, "utf8"));
      const n = fresh.split("\n").length - 1;
      if (flags["--write-block"]) {
        writeFileSync(fromRoot(flags["--write-block"]), fresh, "utf8");
        finish(fails, `WP-004 BLOCK SNAPSHOT WRITTEN lines=${n}`);
      } else {
        const p = fromRoot(flags["--check-block"]);
        const snap = existsSync(p) ? readFileSync(p, "utf8").replace(/\r\n/g, "\n") : null;
        if (snap === null) fails.push(`E_NO_SNAPSHOT: ${flags["--check-block"]}`);
        else if (snap !== fresh) fails.push("E_STALE_SNAPSHOT: the WP-004 block changed: rerun --write-block, regenerate the record list, re-read the ledger");
        finish(fails, `WP-004 BLOCK SNAPSHOT CURRENT lines=${n}`);
      }
    }
  } else if (!existsSync(planPath)) {
    fails.push(`E_NO_PLAN: ${planPath} not found (the live plan is on the project mount; this check runs in the cloud)`);
    finish(fails, "");
  } else {
    const fresh = extract(readFileSync(planPath, "utf8"));
    const n = blocks(fresh).length;
    if (flags["--write"]) {
      writeFileSync(fromRoot(flags["--write"]), fresh, "utf8");
      finish(fails, `FBLOCK SNAPSHOT WRITTEN blocks=${n}`);
    } else if (flags["--check"]) {
      const p = fromRoot(flags["--check"]);
      const snap = existsSync(p) ? readFileSync(p, "utf8").replace(/\r\n/g, "\n") : null;
      if (snap === null) fails.push(`E_NO_SNAPSHOT: ${flags["--check"]}`);
      else if (snap !== fresh) {
        const a = snap.split("\n"), b = fresh.split("\n");
        const i = a.findIndex((l, k) => l !== b[k]);
        fails.push(`E_STALE_SNAPSHOT: first difference at snapshot line ${i + 1}: rerun --write and regenerate the record list`);
      }
      if (new RegExp(BANNED.source, "i").test(snap || "")) fails.push("E_BANNED_WORD: the snapshot holds the banned word");
      finish(fails, `FBLOCK SNAPSHOT CURRENT blocks=${n}`);
    } else {
      console.error("usage: fblocks.mjs --write <snapshot.md> | --check <snapshot.md> [--plan <plan/01>]");
      process.exitCode = 2;
    }
  }
}
