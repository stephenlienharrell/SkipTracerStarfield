// common.mjs: small helpers shared by the tools/build Node steps (WP-007 draft, leaf-prep-b1-tooling).
import path from "node:path";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, openSync, readSync, closeSync } from "node:fs";

export function sha256File(file) {
  const h = createHash("sha256");
  const fd = openSync(file, "r");
  try {
    const buf = Buffer.alloc(1 << 20);
    let n;
    while ((n = readSync(fd, buf, 0, buf.length, null)) > 0) h.update(buf.subarray(0, n));
  } finally {
    closeSync(fd);
  }
  return h.digest("hex");
}

// Every file under dir, relative with forward slashes, sorted by code unit.
export function listTree(dir) {
  const out = [];
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = path.join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(path.relative(dir, p).split(path.sep).join("/"));
    }
  };
  walk(dir);
  return out.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

// "<sha256>  <relative path>" lines (sha256sum format); "#" starts a comment; CRLF or LF.
export function readManifest(file) {
  const map = new Map();
  const text = readFileSync(file, "utf8").replace(/^﻿/, "");
  text.split(/\r?\n/).forEach((line, i) => {
    const t = line.trim();
    if (!t || t.startsWith("#")) return;
    const m = /^([0-9a-fA-F]{64}) [ *]?(.+)$/.exec(t);
    if (!m) throw new Error(file + ":" + (i + 1) + ": not '<sha256>  <path>': " + JSON.stringify(t));
    const rel = m[2].replace(/\\/g, "/");
    if (rel.startsWith("/") || /^[A-Za-z]:/.test(rel) || rel.split("/").includes("..")) throw new Error(file + ":" + (i + 1) + ": path must be relative: " + rel);
    if (map.has(rel.toLowerCase())) throw new Error(file + ":" + (i + 1) + ": duplicate " + rel);
    map.set(rel.toLowerCase(), { rel, sha: m[1].toLowerCase() });
  });
  return map;
}

export function argMap(argv, valueFlags) {
  const pos = [], flags = {}, multi = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (valueFlags.includes(a)) { const v = argv[++i]; flags[a] = v; (multi[a] = multi[a] || []).push(v); }
    else if (a.startsWith("--")) flags[a] = true;
    else pos.push(a);
  }
  return { pos, flags, multi };
}
