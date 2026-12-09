// WP-002 clause: "whether the Remote Control session survives a 2-hour idle is recorded (§1.2 O11)".
// Evidence: rc-idle.md (KV: idle_start_utc, idle_end_utc, result survived|expired, how_observed). The idle length
// is computed from the two times and must reach the hours the WP-002 acceptance names (wp-002-block.md snapshot, "N-hour idle"); a recorded
// "expired" is a valid record (the clause asks for the result, not for survival).
//   node tools/gates/wp-002/check-rc-idle.mjs [--evidence DIR] [--must-flag CODE]     prints RC IDLE RECORDED
import { approvalRow, need, parseIso, run, snapshotText } from "./lib.mjs";

run("RC IDLE RECORDED", ({ ev, flag }) => {
  // The length comes from the WP-002 acceptance text ("survives a N-hour idle"); §1.2 O11 names the test only.
  approvalRow("O11");
  const m = /survives a (\d+)-hour idle/.exec(snapshotText("wp-002-block.md"));
  if (!m) throw new Error("wp-002-block.md: no 'survives a N-hour idle'");
  const hours = Number(m[1]);
  const kv = ev.kv("rc-idle.md");
  if (!need(kv, ["idle_start_utc", "idle_end_utc", "result", "how_observed"], "rc-idle.md", flag)) return;
  const a = parseIso(kv.idle_start_utc), b = parseIso(kv.idle_end_utc);
  if (Number.isNaN(a) || Number.isNaN(b)) return flag("E_TIME", "rc-idle.md: idle times are not ISO 8601 UTC");
  const min = (b - a) / 60000;
  if (min < hours * 60) flag("E_TOO_SHORT", `the idle lasted ${min.toFixed(0)} minutes, less than ${hours} hours`);
  if (!/^(survived|expired)$/i.test(kv.result)) flag("E_RESULT", `result "${kv.result}" is not survived or expired`);
});
