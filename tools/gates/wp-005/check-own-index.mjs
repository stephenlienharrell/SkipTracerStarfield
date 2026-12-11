// leaf-wp-005.1 (fix 2026-12-10, rule changed by the FID change, docs/parts/FID/research.md): the header checkers of
// leaf-wp-005.2 B3 (tools/build/esm-check.mjs, run directly) and B23/B24 (the same script, run by tools/build.ps1 step
// "ESM header check (Node)") agree with the own-FormID rule of tools/build/esm.mjs: a medium plugin's own records are
// FD <number of MEDIUM masters> xxxx, FD01xxxx with Starfield.esm + the medium SFBGS003.esm (the CK-native form; xEdit
// GetFileFileID). It reads the record headers the first bor build really had: the "override of SFBGS003.esm record
// <SIG> <FormID>" lines the 02 rule printed on bor (one per record of the plugin built at ccfded8, which the old
// flag-only convert wrote as 01xxxxxx; frozen copy of that evidence file in tests/gates/WP-005/fixtures/own-index/,
// because the next bor run rewrites the evidence file), checks they are exactly the plugin/records/formids.lock.json
// IDs under 01, rebuilds a header-only medium plugin with those (signature, object ID) pairs under FD01 in a temp
// folder (never committed), and runs esm-check.mjs on it in both forms (B3: --masters Starfield.esm,SFBGS003.esm;
// build.ps1: --reference <medium master>). Both must pass with own=<all>. Controls (always run), each flagged on
// every record: the same records under 01 (the old convert, SF1Edit's HITME) and 02 (the 2026-12-10 rule) "invalid
// master index", FD02 "invalid master index", 00 "override of Starfield.esm", FD00 "override of a medium master".
// Prints OWN INDEX OK records=<n> own=<n> index=FD01.
import path from "node:path";
import { writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { readText, finish, tmpDir, rmTree, fromRoot, REPO_ROOT } from "./lib.mjs";
import { pluginBytes, recordBytes, groupBytes, FLAG_ESM, FLAG_MEDIUM } from "../../build/esm.mjs";

const failures = [];
const evidence = readText(fromRoot("tests", "gates", "WP-005", "fixtures", "own-index", "esm-check-core-ccfded8.txt"));
const recs = [...evidence.matchAll(/override of SFBGS003\.esm record (\w{4}) ([0-9A-F]{8})/g)].map((m) => ({ sig: m[1], id: parseInt(m[2], 16) }));
const lock = JSON.parse(readText(fromRoot("plugin", "records", "formids.lock.json"))).ids;
// WP-006 edit (2026-12-10): only the WP-005 block (000800-0009FF) was in that build; later blocks add their own IDs.
const lockIds = Object.values(lock).map((v) => parseInt(v.formId, 16)).filter((x) => x >= 0x800 && x <= 0x9ff).sort((a, b) => a - b);
const seen = recs.map((r) => r.id & 0xffffff).sort((a, b) => a - b);
if (!recs.length) failures.push("no record lines in the frozen bor evidence esm-check-core-ccfded8.txt");
if (recs.some((r) => r.id >>> 24 !== 1)) failures.push("a record of the bor build is not under index 01");
if (seen.join(",") !== lockIds.join(",")) failures.push(`bor build IDs ${seen.map((x) => x.toString(16)).join(",")} != lock ${lockIds.map((x) => x.toString(16)).join(",")}`);

// prefix: the top 8 (full style) or 16 (FD + medium index) bits of every record's FormID.
const build = (prefix) => {
  const bySig = {};
  const mask = (prefix >>> 24) === 0xfd ? 0xffff : 0xffffff;
  for (const r of recs) (bySig[r.sig] ||= []).push(recordBytes(r.sig, (prefix | (r.id & mask)) >>> 0));
  return pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters: ["Starfield.esm", "SFBGS003.esm"], groups: Object.keys(bySig).sort().map((s) => groupBytes(s, bySig[s])) });
};
const dir = tmpDir("sktr-own-");
try {
  const f = (n, buf) => { const p = path.join(dir, n); writeFileSync(p, buf); return p; };
  const good = f("SkipTracer.esm", build(0xfd010000));
  const ref = f("SFBGS003.esm", pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters: ["Starfield.esm"] }));
  const run = (args) => spawnSync(process.execPath, [fromRoot("tools", "build", "esm-check.mjs"), ...args], { encoding: "utf8", cwd: REPO_ROOT });
  const want = new RegExp(`ESM HEADER OK records=${recs.length} own=${recs.length} masters=Starfield\\.esm,SFBGS003\\.esm`);
  for (const [label, args] of [["B3 form", [good, "--masters", "Starfield.esm,SFBGS003.esm"]], ["build.ps1 form", [good, "--reference", ref]]]) {
    const r = run(args);
    if (r.status !== 0 || !want.test(r.stdout)) failures.push(`${label}: exit ${r.status} ${(r.stdout + r.stderr).trim().split(/\r?\n/).slice(-2).join(" | ")}`);
    else console.log(`passed ${label}`);
  }
  for (const [label, prefix, needle] of [["01", 0x01000000, "invalid master index"], ["02", 0x02000000, "invalid master index"],
    ["FD02", 0xfd020000, "invalid master index"], ["00", 0x00000000, "override of Starfield.esm"], ["FD00", 0xfd000000, "override of a medium master"]]) {
    const r = run([f(`Index${label}.esm`, build(prefix)), "--masters", "Starfield.esm,SFBGS003.esm"]);
    const hits = (r.stderr.match(new RegExp(needle, "g")) || []).length;
    if (r.status !== 1 || hits !== recs.length) failures.push(`control index ${label}: exit ${r.status}, ${hits} of ${recs.length} records flagged "${needle}"`);
    else console.log(`control index ${label}: flagged ${hits} records "${needle}"`);
  }
} finally {
  rmTree(dir);
}
finish(failures, `OWN INDEX OK records=${recs.length} own=${recs.length} index=FD01`);
