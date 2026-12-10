#!/usr/bin/env node
// Writes the WP-205 positive-control fixtures under tests/gates/WP-205/fixtures/.
// Each one must be flagged by its checker; the ledger runs them with --must-flag.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = process.argv[2] || "tests/gates/WP-205/fixtures";
const w = (f, s) => { const p = path.join(root, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const j = (o) => JSON.stringify(o, null, 2) + "\n";

// 1. FAILED probe without a fallback
w("bad-no-fallback/P7/result.json", j({ probe: "P7", result: "FAILED", commands: ["WwiseConsole.exe --help"], evidence: ["help.txt"], fallback: "", notes: "control" }));
w("bad-no-fallback/P7/help.txt", "usage text\n");
// 2. PROVEN game loop whose log has no PASS line
w("bad-claim/P2/result.json", j({ probe: "P2", result: "PROVEN", commands: ["ModOrganizer.exe -p SkTr-dev run -e \"Starfield (dev)\""], evidence: ["SkTr_Probe.log", "exit.txt"], notes: "control" }));
w("bad-claim/P2/SkTr_Probe.log", "SKTR|PROBE|START\n");
w("bad-claim/P2/exit.txt", "EXIT_REASON=SELF\n");
// 3. PROVEN capture that is all black (exercises the PNG decoder)
const png = (wd, ht, rgb) => {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(wd, 0); ih.writeUInt32BE(ht, 4); ih[8] = 8; ih[9] = 2;
  const raw = Buffer.alloc((wd * 3 + 1) * ht);
  for (let y = 0; y < ht; y++) for (let x = 0; x < wd; x++) rgb.copy(raw, y * (wd * 3 + 1) + 1 + x * 3);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
};
w("bad-black-png/P3/result.json", j({ probe: "P3", result: "PROVEN", commands: ["capture.ps1"], evidence: ["black.png"], notes: "control" }));
w("bad-black-png/P3/black.png", png(64, 48, Buffer.from([0, 0, 0])));
// control for the control: a lit PNG must pass (proves the decoder sees light)
w("good-lit-png/P3/result.json", j({ probe: "P3", result: "PROVEN", commands: ["capture.ps1"], evidence: ["lit.png"], notes: "control" }));
w("good-lit-png/P3/lit.png", png(64, 48, Buffer.from([200, 120, 40])));
// 4. PROVEN round trip with a diff
w("bad-yaml-diff/P5/result.json", j({ probe: "P5", result: "PROVEN", commands: ["spriggit serialize"], evidence: ["yaml-a", "yaml-b", "mutagen.txt"], notes: "control" }));
w("bad-yaml-diff/P5/yaml-a/RecordData.yaml", "Author: a\n");
w("bad-yaml-diff/P5/yaml-b/RecordData.yaml", "Author: b\n");
w("bad-yaml-diff/P5/mutagen.txt", "MUTAGEN_READBACK_OK\n");
// 5. launch whose ContentCatalog changed and whose overwrite is not empty
const h1 = "a".repeat(64), h2 = "b".repeat(64);
w("bad-restore/launches.json", j([{ id: "L1", before: "b.txt", after: "a.txt", overwrite_after: "ow.txt" }]));
w("bad-restore/b.txt", `${h1}  C:/x/ContentCatalog.txt\n`);
w("bad-restore/a.txt", `${h2}  C:/x/ContentCatalog.txt\n`);
w("bad-restore/ow.txt", "SKSE/stray.log\n");
// 6. results table with a FAILED row and no fallback
w("bad-table/evidence/P1/result.json", j({ probe: "P1", result: "FAILED", commands: ["x"], evidence: ["x"], fallback: "", notes: "" }));
w("bad-table/results.md", "| P1 | Session | FAILED | x | evidence/P1/x | - | |\n");
// 7. research copy with an untagged row
w("bad-research/doc.md", "| CK-02 | Non-dialogue records | Mutagen | READ | No |\n## 4. Checks\n1. Session check\n## 5. x\n");
// 8. transcript with one computer-use call (format of a Claude Code .jsonl line)
w("bad-cu/session.jsonl", [
  { type: "user", message: { role: "user", content: "branch wp-205-text-only" } },
  { type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t1", name: "PowerShell", input: {} }] } },
  { type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t2", name: "mcp__computer-use__screenshot", input: {} }] } },
].map((o) => JSON.stringify(o)).join("\n") + "\n");
// 9. lessons file with no probe-cited lessons
w("bad-lessons/lessons.md", "# Lessons\n\n- things went fine\n");
console.log("FIXTURES WRITTEN");
