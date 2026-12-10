#!/usr/bin/env node
// G9: every unsupported feature (tools/records/schema/unsupported.json) is named in the README with its route,
// and its probe spec is rejected by the planner with E_UNSUPPORTED.
// usage: node check-unsupported.mjs --root tools/records
import fs from "node:fs";
import path from "node:path";
import { args, cli, readJson, readText, repoPath, reporter, tmp } from "./lib.mjs";

const { opt } = args();
const root = repoPath(opt("--root", "tools/records"));
const r = reporter("RECORDS UNSUPPORTED DOCUMENTED");
const items = readJson(path.join(root, "schema", "unsupported.json")).items;
const readme = readText(path.join(root, "README.md"));
for (const need of ["scenes", "dialog-branches", "info-fragments", "navmesh", "facegen", "lip-files", "packages"])
  if (!items.some((i) => i.id === need)) r.flag("E_LIST", `unsupported.json lacks ${need}`);
for (const it of items) {
  const row = readme.split(/\r?\n/).find((l) => l.includes(`\`${it.id}\``));
  if (!row) r.flag("E_UNDOCUMENTED", `README.md has no row for \`${it.id}\``);
  else if (!/\|[^|]*\|[^|]*\S[^|]*\|\s*$/.test(row.trim()) && !row.includes(it.route.split(";")[0].slice(0, 20)))
    r.flag("E_UNDOCUMENTED", `README.md row for ${it.id} has no route`);
  const d = tmp();
  fs.writeFileSync(path.join(d, "probe.json"), JSON.stringify({ records: it.probe }));
  const res = cli("plan", "--specs", d, "--lock", path.join(d, "l.lock.json"), "--out", path.join(d, "p.json"));
  if (res.code !== 1 || !/^E_UNSUPPORTED:/m.test(res.out)) r.flag("E_NOT_REJECTED", `${it.id}: exit ${res.code} ${res.out.trim()}`);
}
if (!r.errors.length) console.log(`items=${items.length}`);
r.finish();
