// WP-002 clause (plan/03 group): "no SFSE file (`sfse_loader.exe`, `Data\SFSE\`, ASI or DLL plugins) in any dev
// profile or its mods (runnable on the same listing, with a positive control that flags a fixture holding
// `sfse_loader.exe`)". Absence check; controls: fixtures/bad-sfse-loader, bad-sfse-dll-in-mod.
// Evidence: dev-listing.txt, steam-root-listing.txt (top level of the Steam Starfield install, the baseline for
// the dev copy's root), ckpe.md (files: the CKPE files placed in the dev copy's root, the one written exception),
// dev-config/ModOrganizer.ini (no executable may run sfse_loader.exe).
// Flags: sfse_loader.exe anywhere under the dev folder; an SFSE folder in a mod or in Stock Game\Data; any .asi;
// any .dll in a mod or in Stock Game\Data; any .dll in the dev copy's root that the Steam install's root lacks and
// that is not a recorded CKPE file.
//   node tools/gates/wp-002/check-no-sfse.mjs [--evidence DIR] [--must-flag CODE]     prints NO SFSE IN DEV
import path from "node:path";
import { mo2Executables, parseIni, qsValue, run } from "./lib.mjs";

run("NO SFSE IN DEV", ({ ev, flag }) => {
  const dev = ev.listing("dev-listing.txt");
  if (dev.rows < 50) flag("E_LISTING", `dev-listing.txt has only ${dev.rows} rows; too small to show an absence`);
  const steamRoot = ev.listing("steam-root-listing.txt");
  const steamDlls = new Set([...steamRoot.entries.values()].filter((e) => e.type === "F" && !e.path.includes("\\")).map((e) => e.path.toLowerCase()));
  if (!steamDlls.has("starfield.exe")) flag("E_LISTING", "steam-root-listing.txt does not list Starfield.exe; it is not the Steam install's root");
  const ckpeFiles = new Set((ev.kv("ckpe.md").files ?? "").split(/\s*[,;]\s*/).filter(Boolean).map((f) => f.toLowerCase()));
  for (const e of dev.entries.values()) {
    const p = e.path.toLowerCase();
    const segs = p.split("\\");
    const base = segs[segs.length - 1];
    const inMod = p.startsWith("mo2\\mods\\");
    const inData = p.startsWith("stock game\\data\\");
    const inGameRoot = segs.length === 2 && segs[0] === "stock game";
    if (base === "sfse_loader.exe") flag("E_SFSE_LOADER", `${e.path}`);
    if ((inMod || inData) && segs.includes("sfse")) flag("E_SFSE_FOLDER", `${e.path}`);
    if (e.type === "F" && base.endsWith(".asi")) flag("E_ASI", `${e.path}`);
    if (e.type === "F" && base.endsWith(".dll") && (inMod || inData)) flag("E_DLL_PLUGIN", `${e.path}`);
    if (e.type === "F" && base.endsWith(".dll") && inGameRoot && !steamDlls.has(base) && !ckpeFiles.has(base)) flag("E_DLL_ROOT", `${e.path} is not in the Steam install's root and not a recorded CKPE file`);
  }
  for (const x of mo2Executables(parseIni(ev.text("dev-config/ModOrganizer.ini")))) {
    if (/sfse/i.test(path.win32.basename(qsValue(x.binary)))) flag("E_SFSE_LOADER", `MO2 executable "${qsValue(x.title)}" runs ${qsValue(x.binary)}`);
  }
});
