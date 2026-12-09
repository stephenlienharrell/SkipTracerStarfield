// WP-002 clause: "the CK launches from the dev copy through MO2 and loads Starfield.esm + SFBGS003.esm".
// Evidence: ck-launch.md (KV), ck-process.txt (Get-CimInstance Win32_Process | Format-List for CreationKit.exe and
// its parent), ck-load.log (text the CK or CKPE wrote while loading: CKPE log file, or the CK log window copied out).
//   node tools/gates/wp-002/check-ck-launch.mjs [--evidence DIR] [--must-flag CODE]     prints CK LAUNCH OK
import path from "node:path";
import { formatList, need, run, stockGame, winKey } from "./lib.mjs";

const MO2_PARENTS = /^(modorganizer\.exe|usvfs_proxy_x64\.exe|usvfs_proxy_x86\.exe)$/i;

run("CK LAUNCH OK", ({ ev, flag }) => {
  const kv = ev.kv("ck-launch.md");
  if (!need(kv, ["recorded_utc", "launched_via", "mo2_executable", "profile", "result", "masters_loaded"], "ck-launch.md", flag)) return;
  if (kv.launched_via.toLowerCase() !== "mo2") flag("E_NOT_MO2", `launched_via is "${kv.launched_via}", the clause needs the CK started through MO2`);
  if (kv.profile !== "SkTr-ck") flag("E_PROFILE", `profile "${kv.profile}" is not SkTr-ck`);
  if (kv.result.toLowerCase() !== "loaded") flag("E_RESULT", `result is "${kv.result}", not loaded`);
  const blocks = formatList(ev.text("ck-process.txt"));
  const ck = blocks.find((b) => /^creationkit\.exe$/i.test(b.name ?? ""));
  if (!ck) return flag("E_PROCESS", "ck-process.txt has no CreationKit.exe process block");
  if (winKey(ck.executablepath) !== winKey(path.win32.join(stockGame(), "CreationKit.exe"))) flag("E_DEV_COPY", `the running CK is ${ck.executablepath}, not the dev copy's CreationKit.exe`);
  const parent = blocks.find((b) => b.processid && b.processid === ck.parentprocessid);
  if (!parent) flag("E_PROCESS", "ck-process.txt has no block for the CK's parent process");
  else if (!MO2_PARENTS.test(parent.name ?? "")) flag("E_NOT_MO2", `the CK's parent process is ${parent.name}, not MO2 (ModOrganizer.exe or its usvfs proxy)`);
  const log = ev.text("ck-load.log");
  const wanted = kv.masters_loaded.split(/\s*[,;]\s*/).filter(Boolean);
  for (const m of ["Starfield.esm", "SFBGS003.esm"]) {
    if (!wanted.some((w) => w.toLowerCase() === m.toLowerCase())) flag("E_MASTERS", `ck-launch.md masters_loaded does not list ${m}`);
    if (!log.toLowerCase().includes(m.toLowerCase())) flag("E_MASTERS", `ck-load.log never names ${m}`);
  }
});
