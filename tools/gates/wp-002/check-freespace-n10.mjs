// WP-002 clause (added 2026-12-09, D220): "about 250 GB free on E: is confirmed by the measurement (N10)".
// The amount is parsed from the §1.2 N10 row in tests/gates/WP-002/approvals-snapshot.md ("About N GB free"),
// read as decimal GB (10^9 bytes, as Windows Explorer's "GB" is not); "about" allows 5 % below it.
//   node tools/gates/wp-002/check-freespace-n10.mjs [--evidence DIR] [--must-flag CODE]     prints N10 FREE SPACE CONFIRMED
import { approvalRow, run } from "./lib.mjs";

run("N10 FREE SPACE CONFIRMED", ({ ev, flag }) => {
  const m = /About (\d+) GB free/i.exec(approvalRow("N10"));
  if (!m) throw new Error("approvals-snapshot.md N10: no 'About N GB free'");
  const wantGB = Number(m[1]);
  const fs = ev.kv("freespace-before.txt");
  if (!/^\d+$/.test(fs.free_bytes ?? "")) return flag("E_FORMAT", "freespace-before.txt: free_bytes missing or not a whole number");
  const gb = Number(BigInt(fs.free_bytes) / 1000000n) / 1000;
  if (gb < wantGB * 0.95) flag("E_N10", `measured ${gb.toFixed(1)} GB free on ${fs.drive}; §1.2 N10 assumes about ${wantGB} GB`);
  else console.log(`measured ${gb.toFixed(1)} GB free on ${fs.drive} (N10: about ${wantGB} GB)`);
});
