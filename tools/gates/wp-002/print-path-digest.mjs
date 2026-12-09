// Collector (run on bor in the recorded shell): prints the SHA-256 of this process's PATH, the value the
// "PATH digest" row of docs/parts/WP-002/toolchain.md records and check-toolchain-part.mjs --current-path compares.
//   node tools/gates/wp-002/print-path-digest.mjs
import { createHash } from "node:crypto";

const p = process.env.PATH ?? process.env.Path ?? "";
console.log(createHash("sha256").update(p, "utf8").digest("hex"));
