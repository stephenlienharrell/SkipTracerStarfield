#!/usr/bin/env node
// G3/G3c: the plan has every brief record kind, and the C# writer, the C# dumper and the README handle each.
// usage: node check-coverage.mjs (--specs tools/records/examples | --plan plan.json) --root tools/records [--must-flag CODE]
import fs from "node:fs";
import path from "node:path";
import { args, cli, readJson, readText, repoPath, reporter, tmp } from "./lib.mjs";

const { opt } = args();
const root = repoPath(opt("--root", "tools/records"));
const r = reporter("RECORDS COVERAGE OK");
const KINDS = ["Quest", "QuestReferenceAlias", "QuestLocationAlias", "Global", "Message", "Keyword", "Faction", "Npc",
  "Terminal", "TerminalMenu", "DialogTopic", "DialogResponses"];

let plan = null;
if (opt("--plan")) plan = readJson(repoPath(opt("--plan")));
else {
  const d = tmp();
  const out = path.join(d, "plan.json");
  const res = cli("plan", "--specs", repoPath(opt("--specs", "tools/records/examples")), "--lock", path.join(d, "lock.json"), "--out", out);
  if (res.code !== 0) r.flag("E_PLAN", res.out.trim());
  else plan = readJson(out);
}
if (plan) {
  const seen = new Set(plan.records.map((x) => x.kind));
  for (const q of plan.records.filter((x) => x.kind === "Quest"))
    for (const a of q.aliases || []) seen.add(a.type === "location" ? "QuestLocationAlias" : "QuestReferenceAlias");
  for (const k of KINDS) if (!seen.has(k)) r.flag("E_KIND_MISSING", `no ${k} record in the plan`);
}
const writer = readText(path.join(root, "SkTrRecords", "RecordWriter.cs"));
const dumper = readText(path.join(root, "SkTrRecords", "RecordDumper.cs"));
const readme = fs.existsSync(path.join(root, "README.md")) ? readText(path.join(root, "README.md")) : "";
const writes = { QuestReferenceAlias: "new QuestReferenceAlias", QuestLocationAlias: "new QuestLocationAlias",
  DialogTopic: "new DialogTopic(", DialogResponses: "new DialogResponses(" };
const dumps = { QuestReferenceAlias: "IQuestReferenceAliasGetter", QuestLocationAlias: "IQuestLocationAliasGetter" };
for (const k of KINDS) {
  const w = writes[k] || `case "${k}"`;
  if (!writer.includes(w)) r.flag("E_WRITER_KIND", `RecordWriter.cs has no "${w}"`);
  const d = dumps[k] || `Head("${k}"`;
  if (!dumper.includes(d)) r.flag("E_DUMPER_KIND", `RecordDumper.cs has no "${d}"`);
  if (!readme.includes(`\`${k}\``)) r.flag("E_README_KIND", `README.md does not name \`${k}\``);
}
r.finish();
