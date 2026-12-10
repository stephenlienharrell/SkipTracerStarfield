#!/usr/bin/env node
// G7/G7c: the diff check between a plan and a readback dump (tools/records/sktr_records.py verify).
// usage: node check-verify.mjs --plan <plan.json> --dump <dump.json> [--must-flag CODE]
import { args, cli, repoPath, reporter } from "./lib.mjs";

const { opt } = args();
const r = reporter("RECORDS VERIFY OK");
const res = cli("verify", "--plan", repoPath(opt("--plan")), "--dump", repoPath(opt("--dump")));
for (const line of res.out.split(/\r?\n/)) {
  const m = line.match(/^(E_[A-Z_]+): (.*)$/);
  if (m) r.flag(m[1], m[2]);
}
if (res.code !== 0 && !r.errors.length) r.flag("E_VERIFY", res.out.trim());
if (res.code === 0 && !res.out.includes("VERIFY OK")) r.flag("E_VERIFY", res.out.trim());
r.finish();
