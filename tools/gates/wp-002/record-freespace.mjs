// Collector (run on bor by the PC session; read-only): records the free space of a drive in the KV format
// tests/gates/WP-002/EVIDENCE-SPEC.md gives for freespace-before.txt. Needs Node 18.15+ (fs.statfsSync).
//   node tools/gates/wp-002/record-freespace.mjs --drive E: --out <file>
import { mkdirSync, statfsSync, writeFileSync } from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const drive = argv[argv.indexOf("--drive") + 1];
const out = argv[argv.indexOf("--out") + 1];
if (argv.indexOf("--drive") < 0 || argv.indexOf("--out") < 0 || !drive || !out) {
  console.error("usage: record-freespace.mjs --drive E: --out <file>");
  process.exit(2);
}
const root = /^[A-Za-z]:?$/.test(drive) ? drive[0].toUpperCase() + ":\\" : drive;
const s = statfsSync(root);
const free = BigInt(s.bavail) * BigInt(s.bsize);
const total = BigInt(s.blocks) * BigInt(s.bsize);
const text = [
  `recorded_utc: ${new Date().toISOString()}`,
  `drive: ${root.replace(/\\$/, "")}`,
  `free_bytes: ${free}`,
  `total_bytes: ${total}`,
  "method: node fs.statfsSync (tools/gates/wp-002/record-freespace.mjs)",
].join("\n") + "\n";
mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
writeFileSync(out, text, "utf8");
console.log(`FREE ${free} bytes on ${root}`);
