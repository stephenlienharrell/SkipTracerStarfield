#!/usr/bin/env node
// leaf-fid.2 (bor evidence; docs/parts/FID/bor-run.md). One subcommand per evidence file; n = the number of ids in
// plugin/records/formids.lock.json (measured, never typed in).
//   build <build.txt>        WRITE OK, DUMP OK, VERIFY OK, ESM OK ... ownPrefix=FD01, REENCODE OK (ownPrefix FD01xxxx,
//                            own=n, records=n), DUMP OK, VERIFY OK, HEADER OK, BUILD OK, in that order; no E_ line.
//                            Prints BUILD FID OK records=<n>.
//   esmcheck <esm-check.txt> "ESM HEADER OK records=n own=n masters=Starfield.esm,SFBGS003.esm"; no "ESM:" problem.
//                            Prints ESMCHECK FID OK records=<n>.
//   old01 <esm-check-old01.txt>  the positive control on the old plugin: n lines "HITME: full index 01", no ESM HEADER OK.
//                            Prints OLD01 FLAGGED records=<n>.
//   report <sktr-report.txt> the FILE=SkipTracer.esm line: MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 DELETED=0 HITME=0
//                            ERRORS=0 OUTOFRANGE=0 RECORDS=n MASTERS=Starfield.esm,SFBGS003.esm. Prints REPORT FID OK.
//   spriggit <spriggit.txt>  SPRIGGIT OK with "exportDiff": [] and "sameFormIdEncoding": false. Prints SPRIGGIT FID OK.
//   --controls               each subcommand on a built-in bad text must fail for its reason. Prints CONTROL FLAGGED.
import { readText, fromRoot, finish } from "../wp-007/lib.mjs";

const n = Object.keys(JSON.parse(readText(fromRoot("plugin/records/formids.lock.json"))).ids).length;

const checks = {
  build(t) {
    const out = [];
    const want = [/^WRITE OK /m, /^DUMP OK /m, /^VERIFY OK /m, /^ESM OK .* ownPrefix=FD01 /m, /^REENCODE OK /m, /^DUMP OK /m, /^VERIFY OK /m, /^HEADER OK /m, /^BUILD OK /m];
    let pos = 0;
    for (const re of want) {
      const m = new RegExp(re.source, "m").exec(t.slice(pos));
      if (!m) { out.push("missing or out of order: " + re.source); break; }
      pos += m.index + m[0].length;
    }
    const r = /^REENCODE OK (\{.*\})$/m.exec(t);
    if (r) {
      const j = JSON.parse(r[1]);
      if (j.ownPrefix !== "FD01xxxx" || j.own !== n || j.records !== n) out.push(`REENCODE: ownPrefix ${j.ownPrefix} own ${j.own} records ${j.records}, want FD01xxxx ${n} ${n}`);
    }
    if (/^E_[A-Z_]+:/m.test(t)) out.push("an E_ line: " + /^E_[A-Z_]+:.*$/m.exec(t)[0]);
    return [out, `BUILD FID OK records=${n}`];
  },
  esmcheck(t) {
    const out = [];
    if (!new RegExp(`^ESM HEADER OK records=${n} own=${n} masters=Starfield\\.esm,SFBGS003\\.esm `, "m").test(t)) out.push(`no "ESM HEADER OK records=${n} own=${n} masters=Starfield.esm,SFBGS003.esm"`);
    if (/^ESM: /m.test(t)) out.push("a problem line: " + /^ESM: .*$/m.exec(t)[0]);
    return [out, `ESMCHECK FID OK records=${n}`];
  },
  old01(t) {
    const out = [];
    const hits = (t.match(/HITME: full index 01/g) || []).length;
    if (hits !== n) out.push(`${hits} records flagged "HITME: full index 01", want ${n}`);
    if (/ESM HEADER OK/.test(t)) out.push("the old plugin passed");
    return [out, `OLD01 FLAGGED records=${n}`];
  },
  report(t) {
    const out = [];
    const line = t.split(/\r?\n/).find((l) => /^FILE=SkipTracer\.esm /.test(l));
    if (!line) return [["no FILE=SkipTracer.esm line"], ""];
    const kv = Object.fromEntries([...line.matchAll(/(\w+)=(\S*)/g)].map((m) => [m[1], m[2]]));
    const want = { MEDIUM: "1", LOCALIZED: "0", OVERRIDES: "0", ITM: "0", DELETED: "0", HITME: "0", ERRORS: "0", OUTOFRANGE: "0", RECORDS: String(n), MASTERS: "Starfield.esm,SFBGS003.esm" };
    for (const [k, v] of Object.entries(want)) if (kv[k] !== v) out.push(`${k}=${kv[k]}, want ${v}`);
    return [out, "REPORT FID OK"];
  },
  spriggit(t) {
    const out = [];
    const m = /^SPRIGGIT OK (\{.*\})$/m.exec(t);
    if (!m) return [["no SPRIGGIT OK line"], ""];
    const j = JSON.parse(m[1]);
    if (!Array.isArray(j.exportDiff) || j.exportDiff.length) out.push("exportDiff " + JSON.stringify(j.exportDiff));
    if (j.sameFormIdEncoding !== false) out.push("sameFormIdEncoding " + j.sameFormIdEncoding + " (want false: Spriggit's Mutagen writes 01xxxxxx)");
    return [out, "SPRIGGIT FID OK"];
  },
};

const [cmd, file] = process.argv.slice(2);
if (cmd === "--controls") {
  const goodBuild = ["WRITE OK x", "DUMP OK x", "VERIFY OK x", "ESM OK x records=1 own=1 ownPrefix=FD01 bytes=1", `REENCODE OK {"records": ${n}, "own": ${n}, "ownPrefix": "FD01xxxx"}`, "DUMP OK y", "VERIFY OK y", "HEADER OK {}", "BUILD OK z"].join("\n");
  const goodReport = `FILE=SkipTracer.esm MASTERS=Starfield.esm,SFBGS003.esm MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 DELETED=0 HITME=0 ERRORS=0 RECORDS=${n} OUTOFRANGE=0`;
  const cases = [
    ["build", goodBuild, null],
    ["build", goodBuild.replace("ESM OK x records=1 own=1 ownPrefix=FD01", "CONVERT OK x"), "missing or out of order"],
    ["build", goodBuild.replace('"ownPrefix": "FD01xxxx"', '"ownPrefix": "01xxxxxx"'), "REENCODE"],
    ["esmcheck", `ESM HEADER OK records=${n} own=${n} masters=Starfield.esm,SFBGS003.esm flags=0x00000401`, null],
    ["esmcheck", `ESM: invalid master index in GLOB 01000800\nrecords=${n} own=0`, "ESM HEADER OK"],
    ["old01", Array(n).fill("ESM: invalid master index in X (HITME: full index 01 with 1 full master(s))").join("\n"), null],
    ["old01", `ESM HEADER OK records=${n} own=${n}`, "flagged"],
    ["report", goodReport, null],
    ["report", goodReport.replace("ERRORS=0", `ERRORS=${n}`), "ERRORS"],
    ["report", goodReport.replace("HITME=0", `HITME=${n}`), "HITME"],
    ["spriggit", 'SPRIGGIT OK {"exportDiff": [], "sameFormIdEncoding": false}', null],
    ["spriggit", 'SPRIGGIT OK {"exportDiff": ["differs: a"], "sameFormIdEncoding": false}', "exportDiff"],
  ];
  const failures = [];
  for (const [c, text, needle] of cases) {
    const [p] = checks[c](text);
    if (needle === null ? p.length : !p.some((x) => x.includes(needle))) failures.push(`${c} control (${needle || "good"}): ${JSON.stringify(p)}`);
  }
  finish(failures, "CONTROL FLAGGED");
} else if (checks[cmd] && file) {
  const [p, token] = checks[cmd](readText(fromRoot(file)));
  finish(p, token);
} else {
  console.error("usage: check-bor-evidence.mjs build|esmcheck|old01|report|spriggit <file> | --controls");
  process.exitCode = 2;
}
