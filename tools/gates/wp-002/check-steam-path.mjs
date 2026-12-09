// WP-002 clause (added 2026-12-09, D220): "the Steam install path is recorded (O6)".
// Evidence: steam-path.txt (KV: steam_root, starfield_library, starfield_install), steam-libraryfolders.vdf (copy
// of <steam_root>\steamapps\libraryfolders.vdf), game-copy.txt. The library must be one libraryfolders.vdf lists,
// holding app 1716740 (Starfield); the install must be <library>\steamapps\common\Starfield; and the game copy's
// source must be that install (never the Wabbajack instance's Stock Game).
//   node tools/gates/wp-002/check-steam-path.mjs [--evidence DIR] [--must-flag CODE]     prints STEAM PATH RECORDED
import path from "node:path";
import { need, run, winKey } from "./lib.mjs";

const STARFIELD_APP = "1716740"; // Steam's app id for Starfield; libraryfolders.vdf lists installed apps by id.

// libraryfolders.vdf: "N" { "path" "D:\\SteamLibrary" ... "apps" { "1716740" "123" ... } }
function libraries(vdf) {
  const out = [];
  const re = /"path"\s+"([^"]+)"([\s\S]*?)(?="\d+"\s*\{\s*"path"|$)/g;
  let m;
  while ((m = re.exec(vdf))) {
    const apps = /"apps"\s*\{([^}]*)\}/.exec(m[2])?.[1] ?? "";
    out.push({ path: m[1].replace(/\\\\/g, "\\"), apps: [...apps.matchAll(/"(\d+)"\s+"\d+"/g)].map((x) => x[1]) });
  }
  return out;
}

run("STEAM PATH RECORDED", ({ ev, flag }) => {
  const kv = ev.kv("steam-path.txt");
  if (!need(kv, ["steam_root", "starfield_library", "starfield_install"], "steam-path.txt", flag)) return;
  const libs = libraries(ev.text("steam-libraryfolders.vdf"));
  if (!libs.length) return flag("E_VDF", "steam-libraryfolders.vdf lists no library");
  const lib = libs.find((l) => winKey(l.path) === winKey(kv.starfield_library));
  if (!lib) flag("E_LIBRARY", `starfield_library ${kv.starfield_library} is not a library in libraryfolders.vdf`);
  else if (!lib.apps.includes(STARFIELD_APP)) flag("E_LIBRARY", `library ${lib.path} does not hold app ${STARFIELD_APP} (Starfield)`);
  if (winKey(kv.starfield_install) !== winKey(path.win32.join(kv.starfield_library, "steamapps", "common", "Starfield")))
    flag("E_INSTALL", `starfield_install ${kv.starfield_install} is not <library>\\steamapps\\common\\Starfield`);
  const copy = ev.kv("game-copy.txt");
  if (winKey(copy.source) !== winKey(kv.starfield_install)) flag("E_SOURCE", `the game copy's source ${copy.source} is not the recorded Steam install`);
  if (/wabbajack/i.test(copy.source ?? "")) flag("E_SOURCE", "the game copy's source is in the Wabbajack instance");
});
