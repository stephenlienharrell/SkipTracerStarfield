#!/usr/bin/env node
// leaf-fid.1: the generator's build ships the Mutagen-re-encoded .esm, never a flag-only convert of a file with
// records. Reads tools/records/sktr_records.py and recordslib/esp.py:
//  - cmd_build runs, in this order: write (.esp) -> dump (.esp) -> verify -> esm (C# re-encode + check_reencode) ->
//    dump (.esm) -> verify (the .esm read back equals the plan) -> header; it no longer calls cmd_convert;
//  - cmd_esm calls the C# "esm" command and then esp.check_reencode, and fails on E_REENCODE;
//  - esp.convert refuses a work file with records (E_CONVERT_RECORDS) before it writes anything;
//  - the Spriggit step compares FormIDs by (owner, object ID) with the config's medium masters.
// Positive controls: a build that converts with cmd_convert, a build without the .esm dump, an esm step without the
// check, and a convert without the refusal are each flagged. Prints PIPELINE FID OK.
import { readText, fromRoot, finish } from "../wp-007/lib.mjs";

const cli = readText(fromRoot("tools/records/sktr_records.py"));
const espPy = readText(fromRoot("tools/records/recordslib/esp.py"));
const spr = readText(fromRoot("tools/records/recordslib/spriggit.py"));

function body(text, def) {
  const i = text.indexOf(def);
  if (i < 0) return "";
  const rest = text.slice(i + def.length);
  const m = /\n(?=\S)/.exec(rest);
  return m ? rest.slice(0, m.index) : rest;
}

function problems(c, e, s) {
  const out = [];
  const b = body(c, "def cmd_build(");
  const steps = [...b.matchAll(/\b(cmd_write|cmd_dump|cmd_verify|cmd_esm|cmd_convert|cmd_header)\(/g)].map((m) => m[1]);
  const want = ["cmd_write", "cmd_dump", "cmd_verify", "cmd_esm", "cmd_dump", "cmd_verify", "cmd_header"];
  if (steps.join(",") !== want.join(",")) out.push("cmd_build steps " + steps.join(",") + ", want " + want.join(","));
  if (!/plugin=str\(esm_path\), out=str\(out \/ "dump-esm\.json"\)/.test(b)) out.push("cmd_build: the second dump does not read the .esm");
  const em = body(c, "def cmd_esm(");
  if (!/run_cs\(cfg, \["esm", "--plan"/.test(em)) out.push("cmd_esm: no C# esm call");
  if (!/esp\.check_reencode\(src\.read_bytes\(\), dst\.read_bytes\(\), medium_masters\(cfg\)\)/.test(em)) out.push("cmd_esm: no check_reencode after the C# step");
  if (!/except esp\.HeaderError as e:\s*\n\s*fail\(/.test(em)) out.push("cmd_esm: a check failure does not fail the command");
  const cv = body(e, "def convert(");
  const iRef = cv.indexOf("E_CONVERT_RECORDS"), iWrite = cv.indexOf("dst.write_bytes");
  if (iRef < 0 || iWrite < 0 || iRef > iWrite) out.push("esp.convert: no E_CONVERT_RECORDS refusal before the write");
  if (!/same_records\(plugin\.read_bytes\(\), rt\.read_bytes\(\), medium_masters\)/.test(s)) out.push("spriggit.run: the compare does not use the medium masters");
  if (!/esp\.canonical\(f, enc\)/.test(s)) out.push("spriggit: FormIDs not compared as (owner, object ID)");
  return out;
}

const failures = problems(cli, espPy, spr);
const controls = [
  ["flag-only convert in build", [cli.replace(/    cmd_esm\(argparse\.Namespace\(plan=str\(out \/ "plan\.json"\), input=str\(esp_path\), out=str\(esm_path\), data=a\.data\), cfg\)\n/, '    cmd_convert(argparse.Namespace(input=str(esp_path), out=str(esm_path)), cfg)\n'), espPy, spr], "cmd_build steps"],
  ["no .esm dump", [cli.replace(/    cmd_dump\(argparse\.Namespace\(plugin=str\(esm_path\)[^\n]*\n/, ""), espPy, spr], "cmd_build steps"],
  ["esm without the check", [cli.replace("rep = esp.check_reencode(src.read_bytes(), dst.read_bytes(), medium_masters(cfg))", "rep = {}"), espPy, spr], "no check_reencode"],
  ["convert without the refusal", [cli, espPy.replace('"E_CONVERT_RECORDS"', '"E_OTHER"'), spr], "E_CONVERT_RECORDS"],
];
for (const [label, args, needle] of controls) {
  const got = problems(...args);
  if (!got.some((p) => p.includes(needle))) failures.push(`control "${label}" not flagged (${JSON.stringify(got)})`);
  else console.log("control flagged: " + label);
}
finish(failures, "PIPELINE FID OK");
