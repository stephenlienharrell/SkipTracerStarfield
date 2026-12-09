// WP-002 clause (added 2026-12-09, D220): "Python 3 with the `py` launcher, git (no git-lfs), the Spriggit CLI and
// CKPE are installed under the recorded paths (§1.2 N7, O4)".
// Evidence: tool-versions.json (paths), py-launcher.txt (raw `py -0p` output), git-lfs.txt (raw output of
// `git lfs version`, which must show lfs is not installed), dev-listing.txt. Spriggit must sit under Tools\Spriggit\,
// CKPE in the dev copy's root, both present in the listing; the recorded Python must be one `py -0p` lists, and
// that Python must not be the Microsoft Store stub (WindowsApps).
//   node tools/gates/wp-002/check-install-paths.mjs [--evidence DIR] [--must-flag CODE]     prints INSTALL PATHS OK
import path from "node:path";
import { devRoot, listingHas, run, stockGame, toolByName, winInside, winKey, winNorm } from "./lib.mjs";

const W = path.win32;

run("INSTALL PATHS OK", ({ ev, flag }) => {
  const dev = ev.listing("dev-listing.txt");
  const py = toolByName(ev, /^python$/i);
  if (!py?.path) flag("E_PYTHON", "tool-versions.json: no Python entry with a path");
  else {
    const lines = ev.text("py-launcher.txt").split("\n").map((l) => l.trim()).filter(Boolean);
    const paths = lines.map((l) => /([A-Za-z]:\\.+?\.exe)\s*$/i.exec(l)?.[1]).filter(Boolean).map(winKey);
    if (!paths.length) flag("E_PYTHON", "py-launcher.txt lists no interpreter (is it `py -0p` output?)");
    if (!paths.includes(winKey(py.path))) flag("E_PYTHON", `the recorded Python ${py.path} is not among the interpreters the py launcher lists`);
    if (/\\WindowsApps\\/i.test(winNorm(py.path))) flag("E_PYTHON", "the recorded Python is the Microsoft Store stub (WindowsApps)");
  }
  const git = toolByName(ev, /^git$/i);
  if (!git?.path || !/\\git\.exe$/i.test(winNorm(git.path))) flag("E_GIT", "tool-versions.json: no git entry with a git.exe path");
  const lfs = ev.text("git-lfs.txt");
  if (/git-lfs\/\d/i.test(lfs) || !/not a git command|is not a git command|unknown command/i.test(lfs)) flag("E_GIT_LFS", "git-lfs.txt does not show that git lfs is absent");
  const spr = toolByName(ev, /spriggit/i);
  if (!spr?.path || !winInside(spr.path, W.join(devRoot(), "Tools", "Spriggit"))) flag("E_SPRIGGIT", `Spriggit path ${spr?.path} is not under Tools\\Spriggit`);
  else if (!listingHas(dev, spr.path)) flag("E_SPRIGGIT", `Spriggit ${spr.path} is not in dev-listing.txt`);
  const ckpe = toolByName(ev, /ckpe|platform extended/i);
  if (!ckpe?.path || winKey(W.dirname(winNorm(ckpe.path))) !== winKey(stockGame())) flag("E_CKPE", `CKPE path ${ckpe?.path} is not in the dev copy's root`);
  else if (!listingHas(dev, ckpe.path)) flag("E_CKPE", `CKPE ${ckpe.path} is not in dev-listing.txt`);
});
