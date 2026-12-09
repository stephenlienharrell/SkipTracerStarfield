// WP-002 clause: "SF1Edit runs read-only".
// Evidence: sf1edit-run.md (KV: command_line, recorded_utc), sf1edit-session.log (SF1Edit's own log of that run),
// overwrite-after-sf1edit.txt (listing of MO2\overwrite right after the run). Read-only means: the run loaded the
// dev copy's Data (never the Wabbajack instance), finished loading, saved nothing (no "Saving" line in the log)
// and left MO2\overwrite with no file. A fixture whose overwrite listing holds a file must be flagged (control).
//   node tools/gates/wp-002/check-sf1edit-readonly.mjs [--evidence DIR] [--must-flag CODE]     prints SF1EDIT READ-ONLY OK
import path from "node:path";
import { mo2Dir, need, run, stockGame, winKey, winNorm } from "./lib.mjs";

run("SF1EDIT READ-ONLY OK", ({ ev, flag }) => {
  const kv = ev.kv("sf1edit-run.md");
  if (!need(kv, ["recorded_utc", "command_line", "plugins_loaded"], "sf1edit-run.md", flag)) return;
  const cl = kv.command_line;
  const d = (/-D:"([^"]+)"/i.exec(cl) ?? /-D:(\S+)/i.exec(cl))?.[1];
  if (!d || winKey(d) !== winKey(path.win32.join(stockGame(), "Data"))) flag("E_DATA", `command_line -D: is "${d ?? "missing"}", not the dev copy's Data folder`);
  if (/wabbajack/i.test(cl)) flag("E_WABBAJACK", "command_line names the Wabbajack instance");
  const exe = /^"?([^"]+?\.exe)"?/i.exec(cl.trim())?.[1];
  if (!exe || !/\\SF1Edit64\.exe$/i.test(winNorm(exe))) flag("E_EXE", `command_line does not start with an SF1Edit64.exe path`);
  const log = ev.text("sf1edit-session.log");
  if (!/Background Loader: finished/i.test(log)) flag("E_LOAD", "sf1edit-session.log has no \"Background Loader: finished\" line (the load did not complete)");
  for (const p of kv.plugins_loaded.split(/\s*[,;]\s*/).filter(Boolean)) if (!log.toLowerCase().includes(p.toLowerCase())) flag("E_LOAD", `sf1edit-session.log never names ${p}`);
  const saves = log.split("\n").filter((l) => /\bSav(e|ing|ed)\b.*\.(esm|esp|esl)\b/i.test(l));
  if (saves.length) flag("E_SAVED", `sf1edit-session.log shows a save: "${saves[0].trim().slice(0, 100)}"`);
  const ow = ev.listing("overwrite-after-sf1edit.txt");
  if (winKey(ow.root) !== winKey(path.win32.join(mo2Dir(), "overwrite"))) flag("E_LISTING", `overwrite-after-sf1edit.txt lists ${ow.root}, not MO2\\overwrite`);
  const files = [...ow.entries.values()].filter((e) => e.type === "F");
  if (files.length) flag("E_OVERWRITE", `MO2\\overwrite is not empty after the SF1Edit run: ${files.slice(0, 5).map((e) => e.path).join(", ")}`);
});
