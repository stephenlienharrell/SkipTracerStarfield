#!/usr/bin/env node
// WP-205: check one probe's recorded result against its own evidence files.
// usage: node check-probe.mjs --evidence <dir> --probe P2b [--must-flag E_CODE]
// <dir>/<probe>/result.json:
//   { "probe": "P2b", "result": "PROVEN|PARTIAL|FAILED|NEEDS-EYES",
//     "commands": ["..."], "evidence": ["file relative to <dir>/<probe>"],
//     "fallback": "required unless PROVEN", "notes": "..." }
// Claims are re-derived from the evidence where the probe allows it
// (PNG pixels decoded here, YAML trees compared byte for byte, log tokens read).
// Success prints "PROBE <id> RECORDED"; with --must-flag, success is
// "CONTROL FLAGGED <code>" when the named error is raised.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const evDir = opt("--evidence");
const probe = opt("--probe");
const mustFlag = opt("--must-flag");
if (!evDir || !probe) { console.log("usage: --evidence <dir> --probe <id>"); process.exit(2); }

const errors = [];
const flag = (code, msg) => errors.push(`${code}: ${msg}`);
const RESULTS = new Set(["PROVEN", "PARTIAL", "FAILED", "NEEDS-EYES"]);
const pdir = path.join(evDir, probe);
let r = null;
try { r = JSON.parse(fs.readFileSync(path.join(pdir, "result.json"), "utf8").replace(/^﻿/, "")); }
catch (e) { flag("E_NO_RESULT", `${probe}/result.json missing or not JSON (${e.message})`); }

const readEv = (f) => { try { return fs.readFileSync(path.join(pdir, f)); } catch { return null; } };
const textOf = (f) => { const b = readEv(f); return b ? b.toString("utf8").replace(/^﻿/, "") : ""; };
const allText = () => (r?.evidence || []).map(textOf).join("\n");

function walk(d, base = d, out = []) {
  if (!fs.existsSync(d)) return out;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, base, out); else out.push(path.relative(base, p).split(path.sep).join("/"));
  }
  return out.sort();
}

// Minimal PNG decoder (8-bit, non-interlaced, colour types 2 and 6) -> fraction of non-black pixels.
function nonBlackFraction(buf) {
  if (!buf || buf.readUInt32BE(0) !== 0x89504e47) return -1;
  let off = 8, w = 0, h = 0, bd = 0, ct = 0, il = 0; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off); const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bd = data[8]; ct = data[9]; il = data[12]; }
    if (type === "IDAT") idat.push(data);
    off += 12 + len;
  }
  if (bd !== 8 || il !== 0 || (ct !== 2 && ct !== 6)) return -2;
  const bpp = ct === 6 ? 4 : 3; const stride = w * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  let prev = Buffer.alloc(stride), lit = 0;
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)]; const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? line[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      line[x] = v & 255;
    }
    for (let x = 0; x < w; x++) { const i = x * bpp; if (0.299 * line[i] + 0.587 * line[i + 1] + 0.114 * line[i + 2] > 16) lit++; }
    prev = line;
  }
  return lit / (w * h);
}

if (r) {
  if (r.probe !== probe) flag("E_PROBE_ID", `result.json probe "${r.probe}" is not ${probe}`);
  if (!RESULTS.has(r.result)) flag("E_RESULT", `result "${r.result}" is not one of ${[...RESULTS].join("/")}`);
  if (!Array.isArray(r.commands) || r.commands.length === 0 || r.commands.some((c) => typeof c !== "string" || !c.trim()))
    flag("E_NO_COMMAND", "commands[] must list the command(s) run (or the command that would be run for NEEDS-EYES)");
  if (r.result !== "PROVEN" && !(typeof r.fallback === "string" && r.fallback.trim().length >= 8))
    flag("E_NO_FALLBACK", `${r.result} needs a named fallback`);
  if (!Array.isArray(r.evidence) || r.evidence.length === 0) flag("E_NO_EVIDENCE", "evidence[] is empty");
  else for (const f of r.evidence) {
    const full = path.join(pdir, f);
    if (!fs.existsSync(full)) flag("E_EVIDENCE_MISSING", f);
    else if (fs.statSync(full).isFile() && fs.statSync(full).size === 0) flag("E_EVIDENCE_EMPTY", f);
  }
  const t = allText();
  const need = (re, code, why) => { if (!re.test(t)) flag(code, why); };
  const strong = r.result === "PROVEN";
  switch (probe) {
    case "P1": {
      const s = t.match(/SHELL_SESSION=(\d+)/), x = t.match(/EXPLORER_SESSION=(\d+)/);
      if (!s || !x) flag("E_CLAIM", "session.txt must give SHELL_SESSION= and EXPLORER_SESSION=");
      else if (strong && (s[1] !== x[1] || !/INPUT_DESKTOP=OPEN/.test(t))) flag("E_CLAIM", "PROVEN but sessions differ or input desktop not open");
      break;
    }
    case "P2": if (strong) { need(/SKTR\|PROBE\|PASS/, "E_CLAIM", "no SKTR|PROBE|PASS line in the evidence logs"); need(/EXIT_REASON=SELF/, "E_CLAIM", "game did not exit by itself"); } break;
    case "P2b": if (strong) need(/SKTR\|P2B\|PASS/, "E_CLAIM", "no SKTR|P2B|PASS"); break;
    case "P2c": if (strong) need(/SKTR\|P2C\|PASS/, "E_CLAIM", "no SKTR|P2C|PASS"); break;
    case "P2d": if (strong) need(/SKTR\|P2D\|PASS/, "E_CLAIM", "no SKTR|P2D|PASS"); break;
    case "P3": if (strong) {
      const pngs = (r.evidence || []).filter((f) => /\.png$/i.test(f));
      const fr = pngs.map((f) => nonBlackFraction(readEv(f)));
      if (!fr.some((v) => v >= 0.05)) flag("E_CLAIM", `no evidence PNG is non-black (fractions ${fr.map((v) => v.toFixed(3)).join(",") || "none"})`);
      else console.log(`P3 non-black fractions: ${fr.map((v) => v.toFixed(3)).join(",")}`);
    } break;
    case "P4": {
      // full dump is committed gzipped (17 MB as text); count its lines here
      const gz = readEv("creationkit-strings.txt.gz");
      const full = gz ? zlib.gunzipSync(gz).toString("utf8") : textOf("creationkit-strings.txt");
      const lines = full.split(/\r?\n/).length;
      if (lines < 1000) flag("E_CLAIM", `creationkit strings dump has ${lines} lines (<1000)`);
      for (const sw of ["-ExportFaceGenData", "-CompileFaceFXAnims", "-RunValidationSuite"]) if (!full.includes(sw)) flag("E_CLAIM", `strings dump lacks ${sw}`);
      for (const sw of ["ExportFaceGenData", "UpdateNavmeshGeneration", "FinalizeNavmeshes", "CompileFaceFXAnims", "RunValidationSuite"])
        if (!/EXIT=/.test(textOf(`switch-${sw}.txt`))) flag("E_CLAIM", `switch-${sw}.txt has no EXIT= line`);
      break;
    }
    case "P5": if (strong) {
      const a = walk(path.join(pdir, "yaml-a")), b = walk(path.join(pdir, "yaml-b"));
      if (a.length === 0) flag("E_CLAIM", "yaml-a is empty");
      else if (a.join("|") !== b.join("|")) flag("E_CLAIM", "yaml-a and yaml-b list different files");
      else for (const f of a) if (!fs.readFileSync(path.join(pdir, "yaml-a", f)).equals(fs.readFileSync(path.join(pdir, "yaml-b", f)))) flag("E_CLAIM", `round-trip diff in ${f}`);
      need(/MUTAGEN_READBACK_OK/, "E_CLAIM", "no MUTAGEN_READBACK_OK in the evidence");
    } break;
    case "P6": if (strong) {
      need(/1 succeeded, 0 failed|[1-9]\d* succeeded, 0 failed/, "E_CLAIM", "compile log shows no clean batch");
      if (!(r.evidence || []).some((f) => /\.pex$/i.test(f) && readEv(f)?.length > 0)) flag("E_CLAIM", "no .pex in evidence");
    } break;
    case "P7": if (strong) {
      const n1 = (textOf("out-1-listing.txt").match(/\.wem\s+\d+/gi) || []).length;
      const n250 = (textOf("out-250-listing.txt").match(/\.wem\s+\d+/gi) || []).length;
      if (n1 < 1 || n250 < 250) flag("E_CLAIM", `converted ${n1} and ${n250} .wem (need 1 and 250)`);
    } break;
    case "P8": if (strong) need(/\.ffxanim\s+[1-9]\d*/i, "E_CLAIM", "no non-empty .ffxanim listed"); break;
    case "P9": if (strong) need(/MenuItem|Button/, "E_CLAIM", "control-tree dumps show no MenuItem/Button"); break;
    case "P10": if (strong) need(/LOADORDER_EQUAL/, "E_CLAIM", "no LOADORDER_EQUAL"); break;
    case "P11": need(/EXIT=-?\d+/, "E_CLAIM", "no EXIT= code recorded"); break;
  }
}

if (mustFlag) {
  if (errors.some((e) => e.startsWith(mustFlag + ":"))) { console.log(`CONTROL FLAGGED ${mustFlag}`); process.exit(0); }
  console.log(`control NOT flagged ${mustFlag}; errors: ${errors.join(" | ") || "none"}`); process.exit(1);
}
if (errors.length) { for (const e of errors) console.log(e); process.exit(1); }
console.log(`PROBE ${probe} RECORDED (${r.result})`);
