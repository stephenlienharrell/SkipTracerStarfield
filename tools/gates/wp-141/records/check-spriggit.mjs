#!/usr/bin/env node
// G8/G8c: the Spriggit step against tools/records/tests/fake_spriggit.py (the real CLI runs on bor, leaf 141.5).
// usage: node check-spriggit.mjs --mode good | --mode drift --must-flag E_ROUNDTRIP_DIFF
import fs from "node:fs";
import path from "node:path";
import { args, python, RECORDS, reporter, runPy, tmp } from "./lib.mjs";

const { opt } = args();
const mode = opt("--mode", "good");
const r = reporter("RECORDS SPRIGGIT STEP OK");
const d = tmp();
const esm = path.join(d, "SkipTracer.esm");
// a small TES4-headed file; the fake stores bytes as hex YAML like Spriggit stores records as YAML
const head = Buffer.alloc(24); head.write("TES4", 0, "latin1"); head.writeUInt32LE(0, 4); head.writeUInt32LE(0x401, 8);
// one well-formed KYWD group of two records, as tests/test_spriggit.py builds it: the 66edc63 rule parses the groups
// (bor finding F9: the old 60 filler bytes gave "bad GRUP size at 24")
const rec = (fid, body) => { const h = Buffer.alloc(24); h.write("KYWD", 0, "latin1"); h.writeUInt32LE(body.length, 4); h.writeUInt32LE(fid, 12); return Buffer.concat([h, body]); };
const recs = Buffer.concat([rec(0x01000801, Buffer.from("EDID\x04\x00Bbb\x00", "latin1")), rec(0x01000800, Buffer.from("EDID\x04\x00Aaa\x00", "latin1"))]);
const grup = Buffer.alloc(24); grup.write("GRUP", 0, "latin1"); grup.writeUInt32LE(24 + recs.length, 4); grup.write("KYWD", 8, "latin1");
fs.writeFileSync(esm, Buffer.concat([head, grup, recs]));
const fake = [...python(), path.join(RECORDS, "tests", "fake_spriggit.py")].join("|");
const committed = path.join(d, "committed");
const step = (...extra) => runPy([path.join(RECORDS, "sktr_records.py"), "spriggit", "--plugin", esm, "--work", path.join(d, "w"),
  "--cli", fake, "--data", d, ...extra], { env: { FAKE_SPRIGGIT_MODE: mode } });
const codes = (out) => out.split(/\r?\n/).map((l) => l.match(/^(E_[A-Z_]+): (.*)/)).filter(Boolean);

let res = step();
for (const [, c, m] of codes(res.out)) r.flag(c, m);
if (mode === "good") {
  if (res.code !== 0 || !res.out.includes("SPRIGGIT OK")) r.flag("E_SPRIGGIT", res.out.trim());
  const log = path.join(d, "w", "spriggit-log.txt");
  const text = fs.existsSync(log) ? fs.readFileSync(log, "utf8") : "";
  for (const want of ["=== serialize-1 EXIT=0", "=== deserialize-1 EXIT=0", "=== serialize-2 EXIT=0", "-p Spriggit.Yaml.Starfield", "-v 0.41.0", "-g Starfield"])
    if (!text.includes(want)) r.flag("E_SPRIGGIT_ARGS", `log lacks "${want}"`);
  // committed-tree diff: nothing committed -> E_EXPORT_DIFF; after --update -> clean
  res = step("--compare", committed);
  if (res.code !== 1 || !res.out.includes("E_EXPORT_DIFF")) r.flag("E_EXPORT_CHECK", `empty committed tree not reported: ${res.out.trim()}`);
  res = step("--compare", committed, "--update");
  if (res.code !== 0) r.flag("E_EXPORT_CHECK", res.out.trim());
  res = step("--compare", committed);
  if (res.code !== 0) r.flag("E_EXPORT_CHECK", `updated tree still differs: ${res.out.trim()}`);
}
r.finish();
