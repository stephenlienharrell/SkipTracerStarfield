// WP-002 clause (final audit N15): "the night-run settings of §1.2 N15 are recorded as set".
// N15: sleep and screen lock off, Windows Update paused, crash dumps on for Starfield.exe and CreationKit.exe, and a
// default audio output that stays on. Evidence (raw command output, any encoding PowerShell writes):
//   powercfg-sleep.txt   powercfg /q SCHEME_CURRENT SUB_SLEEP STANDBYIDLE   (AC index must be 0 = never)
//   localdumps-reg.txt   reg query "HKLM\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps" /s
//   wu-pause.txt         reg query HKLM\SOFTWARE\Microsoft\WindowsUpdate\UX\Settings /v PauseUpdatesExpiryTime
// and night-settings.md (KV: recorded_utc, screen_lock, screen_lock_basis, audio_output, audio_basis).
// The exe names for the crash dumps are parsed from the §1.2 N15 row.
//   node tools/gates/wp-002/check-night-settings.mjs [--evidence DIR] [--must-flag CODE]   prints NIGHT SETTINGS SET
import { approvalRow, need, parseIso, run } from "./lib.mjs";

run("NIGHT SETTINGS SET", ({ ev, flag }) => {
  const row = approvalRow("N15");
  const exes = [...row.matchAll(/`(\w+\.exe)`/g)].map((m) => m[1]);
  if (exes.length < 2) throw new Error("approvals-snapshot.md N15: crash-dump exe names not found");
  const kv = ev.kv("night-settings.md");
  if (!need(kv, ["recorded_utc", "screen_lock", "screen_lock_basis", "audio_output", "audio_basis"], "night-settings.md", flag)) return;
  const pc = ev.text("powercfg-sleep.txt");
  const ac = /Current AC Power Setting Index:\s*0x([0-9a-f]+)/i.exec(pc);
  if (!/STANDBYIDLE|29f6c1db-86da-48c5-9fdb-f2b67b1f44da/i.test(pc)) flag("E_SLEEP", "powercfg-sleep.txt is not the STANDBYIDLE (sleep after) setting");
  if (!ac) flag("E_SLEEP", "powercfg-sleep.txt has no AC power setting index");
  else if (parseInt(ac[1], 16) !== 0) flag("E_SLEEP", `sleep after is ${parseInt(ac[1], 16)} s on AC, not never (0)`);
  if (!/^(off|disabled|never)$/i.test(kv.screen_lock)) flag("E_LOCK", `screen_lock is "${kv.screen_lock}", not off`);
  const reg = ev.text("localdumps-reg.txt");
  for (const exe of exes) {
    const sec = new RegExp(`\\\\LocalDumps\\\\${exe.replace(".", "\\.")}\\s*\\n((?:[ \\t]+\\S.*\\n?)*)`, "i").exec(reg);
    if (!sec) { flag("E_DUMPS", `no LocalDumps key for ${exe}`); continue; }
    if (!/DumpType\s+REG_DWORD\s+0x[12]\b/i.test(sec[1])) flag("E_DUMPS", `LocalDumps\\${exe} has no DumpType 1 or 2`);
    if (!/DumpFolder\s+REG_(EXPAND_)?SZ\s+\S/i.test(sec[1])) flag("E_DUMPS", `LocalDumps\\${exe} has no DumpFolder`);
  }
  const wu = /PauseUpdatesExpiryTime\s+REG_SZ\s+(\S+)/i.exec(ev.text("wu-pause.txt"));
  const t = parseIso(kv.recorded_utc);
  if (!wu) flag("E_WU", "wu-pause.txt has no PauseUpdatesExpiryTime");
  else if (!(parseIso(wu[1]) > t)) flag("E_WU", `Windows Update pause ends ${wu[1]}, not after the record (${kv.recorded_utc})`);
  if (!kv.audio_output || /^(none|-)$/i.test(kv.audio_output)) flag("E_AUDIO", "audio_output: the default output device is not recorded");
});
