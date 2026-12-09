// leaf-wp-002.1: tests/gates/WP-002/EVIDENCE-SPEC.md names every evidence file the gate scripts read and every gate
// script. "Every file read" is measured by the good fixture set: each script passes on fixtures/good, so each file in
// it is one a script reads (or a sibling the spec promises); every such file must have a row in the spec's file
// table, and every spec row must exist in fixtures/good. The script list must equal tools/gates/wp-002/check-*.mjs
// (less the cloud-only ones).
//   node tools/gates/wp-002/check-spec.mjs [--spec FILE] [--must-flag CODE]     prints EVIDENCE SPEC COMPLETE
import { readdirSync } from "node:fs";
import path from "node:path";
import { Evidence, FIXTURE_DIR, GATE_DIR, parseTables, readTextFile, run } from "./lib.mjs";

const CLOUD_ONLY = new Set(["check-snapshots", "check-portable", "check-spec"]);

run("EVIDENCE SPEC COMPLETE", ({ args, flag }) => {
  const spec = readTextFile(args.spec ? path.resolve(process.cwd(), args.spec) : path.join(GATE_DIR, "EVIDENCE-SPEC.md"));
  const t = parseTables(spec).find((x) => /^file$/i.test(x.header[0]));
  if (!t) return flag("E_SPEC", "no table whose first column is File");
  const patterns = [];
  for (const r of t.rows) {
    const toks = [...r[0].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    const dir = toks[0]?.includes("/") ? toks[0].slice(0, toks[0].lastIndexOf("/") + 1) : "";
    for (const tok of toks) {
      if (tok.startsWith("docs/")) continue;
      const full = tok.includes("/") ? tok : dir + tok;
      const re = new RegExp("^" + full.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/<[^>]+>/g, "[^/]+").replace(/\/\\\.\\\.\\\.$|\/\.\.\.$/, "/.+").replace(/\.\.\.$/, ".+") + "$");
      patterns.push({ tok: full, re });
    }
  }
  const good = new Evidence(path.join(FIXTURE_DIR, "good")).names();
  for (const f of good) if (!patterns.some((p) => p.re.test(f))) flag("E_UNLISTED", `fixtures/good/${f} has no row in EVIDENCE-SPEC.md`);
  for (const p of patterns) if (!good.some((f) => p.re.test(f))) flag("E_NO_EXAMPLE", `spec row ${p.tok} has no example in fixtures/good`);
  const listed = new Set((/## Gate scripts[\s\S]*?\n\n([\s\S]*?)(?:\n\n|$)/.exec(spec)?.[1] ?? "").match(/check-[a-z0-9-]+/g) ?? []);
  const have = readdirSync(path.join(GATE_DIR, "..", "..", "..", "tools", "gates", "wp-002")).filter((f) => /^check-.*\.mjs$/.test(f)).map((f) => f.slice(0, -4)).filter((f) => !CLOUD_ONLY.has(f));
  for (const h of have) if (!listed.has(h)) flag("E_SCRIPTS", `${h} is not in the spec's Gate scripts list`);
  for (const l of listed) if (!have.includes(l)) flag("E_SCRIPTS", `the spec lists ${l}, which does not exist`);
});
