#!/usr/bin/env node
// WP-023: the SF1Edit script of the G-26b read (tests/gates/WP-023/bor/xedit/*.pas) passes every check of
// tools/gates/wp-004/check-pas.mjs (read-only rules twice, ASCII + CRLF, structure, report name, documented API only).
// That checker also insists on the three tools/xedit drafts by name; in a folder that is not tools/xedit those three
// "missing" lines are the only failures allowed here, and every other line it prints fails this gate.
//   [--dir <folder>]  (default tests/gates/WP-023/bor/xedit)
// Prints WP023 PAS OK scripts=<n>.
import { spawnSync } from "node:child_process";
import { fromRoot, rel, parseArgs, finish, REPO_ROOT } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--dir"]);
const dir = fromRoot(flags["--dir"] || "tests/gates/WP-023/bor/xedit");
const r = spawnSync(process.execPath, [fromRoot("tools/gates/wp-004/check-pas.mjs"), rel(dir)], { encoding: "utf8", cwd: REPO_ROOT });
const lines = (r.stdout + r.stderr).split(/\r?\n/).filter(Boolean);
const IGNORED = new Set(["FAIL: missing SkTr_DumpRecords.pas", "FAIL: missing SkTr_DumpPlugin.pas", "FAIL: missing SkTr_HeaderGate.pas"]);
const fails = lines.filter((l) => /^(FAIL|ERROR)/.test(l) && !IGNORED.has(l));
const checked = (lines.find((l) => l.startsWith("scripts checked: ")) || "").slice(17).split(", ").filter(Boolean);
if (!checked.length) fails.push("check-pas.mjs checked no script (" + lines.join(" | ") + ")");
if (r.error) fails.push("cannot run node: " + r.error.message);
finish(fails, `WP023 PAS OK scripts=${checked.length}`, ["checked: " + checked.join(", ")]);
