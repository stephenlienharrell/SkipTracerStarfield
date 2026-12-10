#!/usr/bin/env node
// WP-005 acceptance "SkTr_Memory has no aliases (runnable: a Node scan of the record export)" (final audit P-10).
//   --plan [--specs plugin/records] [--fixture]   the generator's plan of the specs (cloud, leaf-wp-005.1)
//   --spriggit <dir>                              the Spriggit export of the built plugin (bor, leaf-wp-005.2): the one
//                                                 Quests/SkTr_Memory - <FormID>_<plugin>/RecordData.yaml must exist and
//                                                 hold no Aliases key (Mutagen's YAML names the list "Aliases")
//   --must-flag                                   positive control: prints CONTROL FLAGGED E_ALIASES only when flagged
// Prints MEMORY HAS NO ALIASES source=<plan|spriggit>.
import path from "node:path";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { finish, REPO_ROOT } from "./lib.mjs";
import { makePlan, byEdid } from "./plan-lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const findings = [];
let source;

if (argv.includes("--spriggit")) {
  source = "spriggit";
  const dir = path.resolve(REPO_ROOT, opt("--spriggit"));
  const qdir = path.join(dir, "Quests");
  const hits = existsSync(qdir) ? readdirSync(qdir).filter((n) => /^SkTr_Memory - [0-9A-F]{6}_.+\.esm$/i.test(n) && statSync(path.join(qdir, n)).isDirectory()) : [];
  if (hits.length !== 1) findings.push(`E_NO_RECORD: ${hits.length} SkTr_Memory quest folders under ${qdir}`);
  else {
    const f = path.join(qdir, hits[0], "RecordData.yaml");
    if (!existsSync(f)) findings.push(`E_NO_RECORD: ${f} missing`);
    else {
      const text = readFileSync(f, "utf8").replace(/\r\n/g, "\n");
      if (!/^EditorID: SkTr_Memory$/m.test(text)) findings.push(`E_NO_RECORD: ${f} is not SkTr_Memory`);
      const al = text.match(/^Aliases:(.*)$/m);
      if (al && al[1].trim() !== "[]") findings.push(`E_ALIASES: ${hits[0]} has an Aliases list`);
      if (existsSync(path.join(qdir, hits[0], "Aliases"))) findings.push(`E_ALIASES: ${hits[0]} has an Aliases folder`);
    }
  }
} else {
  source = "plan";
  let planned;
  try { planned = makePlan({ specs: opt("--specs", "plugin/records"), lock: argv.includes("--fixture") ? null : "plugin/records/formids.lock.json" }); }
  catch (e) { console.error("FAIL: " + e.message); process.exit(1); }
  const m = byEdid(planned.plan).SkTr_Memory;
  if (!m || m.kind !== "Quest") findings.push("E_NO_RECORD: no SkTr_Memory quest in the plan");
  else if (m.aliases.length) findings.push(`E_ALIASES: SkTr_Memory has ${m.aliases.length} aliases`);
}

if (argv.includes("--must-flag")) {
  for (const f of findings) console.log(f);
  finish(findings.some((f) => f.startsWith("E_ALIASES")) ? [] : ["control not flagged: E_ALIASES"], "CONTROL FLAGGED E_ALIASES");
} else finish(findings, `MEMORY HAS NO ALIASES source=${source}`);
