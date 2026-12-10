// WP-002 clause: "every tool in §2.11 is installed at a recorded version and a Node script compares the installed
// versions with the §2.11 targets (runnable on evidence files: the version listing)".
// Targets are parsed from tests/gates/WP-002/pins-2.11.md (the committed §2.11 snapshot), one rule per row; a row
// without a rule fails, so a new §2.11 row forces this script to be updated. Evidence: tool-versions.json,
// pip-freeze.txt, dev-listing.txt. The MO2 plugin fix may be recorded as status "skipped (option a)" (contract rev 6).
// With --live (on bor) every entry that records a sha256 is re-hashed from its path.
//   node tools/gates/wp-002/check-tool-versions.mjs [--evidence DIR] [--live] [--must-flag CODE]   prints TOOL VERSIONS MATCH 2.11
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  HEX64, REPO_ROOT, cmpVersion, decode, devRoot, listingHas, mo2Dir, parseVersion, pinRows, run, sha256File, stockGame, winInside, winKey, winNorm,
} from "./lib.mjs";

const W = path.win32;
const v3 = (s) => (parseVersion(s) ?? []).slice(0, 3).join(".");

run("TOOL VERSIONS MATCH 2.11", ({ ev, args, flag }) => {
  const j = ev.json("tool-versions.json");
  const list = Array.isArray(j.tools) ? j.tools : [];
  if (!list.length) flag("E_FORMAT", "tool-versions.json: tools array missing or empty");
  const dev = ev.listing("dev-listing.txt");
  const rows = pinRows();
  const byRow = new Map();
  for (const t of list) {
    if (!t.row) { flag("E_FORMAT", `tool entry "${t.name}" has no "row"`); continue; }
    if (!rows.some((r) => r.tool === t.row)) flag("E_FORMAT", `tool entry "${t.name}": row "${t.row}" is not a §2.11 Tool cell`);
    if (!byRow.has(t.row)) byRow.set(t.row, []);
    byRow.get(t.row).push(t);
  }
  const one = (row, re) => (byRow.get(row) ?? []).find((t) => !re || re.test(t.name ?? ""));
  const installed = (row, t, label = row) => {
    if (!t) { flag("E_MISSING_TOOL", `§2.11 "${label}": no entry in tool-versions.json`); return false; }
    if (t.status && t.status !== "installed") { flag("E_STATUS", `"${t.name}": status "${t.status}" (must be installed)`); return false; }
    if (!t.version) { flag("E_VERSION", `"${t.name}": no version recorded`); return false; }
    if (!t.path) { flag("E_PATH", `"${t.name}": no path recorded`); return false; }
    if (winInside(t.path, devRoot())) {
      const e = listingHas(dev, t.path);
      if (!e) flag("E_PATH", `"${t.name}": ${t.path} is not in dev-listing.txt`);
    }
    if (t.sha256 !== undefined && !HEX64.test(t.sha256)) flag("E_HASH", `"${t.name}": sha256 is not 64 hex digits`);
    if (args.flags.has("live") && t.sha256 && HEX64.test(t.sha256)) {
      if (!existsSync(t.path)) flag("E_LIVE", `"${t.name}": ${t.path} not found on this machine`);
      else if (sha256File(t.path) !== t.sha256.toLowerCase()) flag("E_LIVE", `"${t.name}": ${t.path} hash differs from the recorded sha256`);
    }
    return true;
  };
  const atLeast = (t, min, label) => {
    const v = parseVersion(t.version);
    if (!v || cmpVersion(v, min, min.length) < 0) flag("E_TARGET", `"${t.name}" ${t.version} is below the §2.11 target ${min.join(".")} (${label})`);
  };
  const firstVer = (s, label) => {
    const v = parseVersion(s);
    if (!v || v.length < 2) throw new Error(`pins-2.11.md: no version in ${label}`);
    return v;
  };

  const ck = () => one("Creation Kit");
  const game = () => one("Starfield (dev copy)");
  const RULES = {
    "Starfield (dev copy)": (r) => {
      const t = game();
      if (!installed(r.tool, t)) return;
      if (winKey(t.path) !== winKey(W.join(stockGame(), "Starfield.exe"))) flag("E_PATH", `Starfield: ${t.path} is not the dev copy's Starfield.exe`);
      atLeast(t, firstVer(r.target, "Starfield target"), r.target);
    },
    "Creation Kit": (r) => {
      const t = ck();
      if (!installed(r.tool, t)) return;
      if (winKey(t.path) !== winKey(W.join(stockGame(), "CreationKit.exe"))) flag("E_PATH", `Creation Kit: ${t.path} is not the dev copy's CreationKit.exe`);
      // "the build that matches the pinned game": same major.minor.build as the game's file version.
      if (game() && v3(t.version) !== v3(game().version)) flag("E_TARGET", `Creation Kit ${t.version} does not match the pinned game ${game().version}`);
    },
    "Papyrus compiler, Archive2": (r) => {
      for (const [re, label] of [[/papyrus/i, "Papyrus compiler"], [/archive2/i, "Archive2"]]) {
        const t = one(r.tool, re);
        if (!installed(r.tool, t, label)) continue;
        // "shipped with the pinned CK ... never updated separately": inside the dev copy, beside the CK.
        if (!winInside(t.path, stockGame())) flag("E_TARGET", `${label}: ${t.path} is not inside the dev copy (shipped with the CK)`);
      }
    },
    CKPE: (r) => {
      const t = one(r.tool);
      if (!installed(r.tool, t)) return;
      if (winKey(W.dirname(winNorm(t.path))) !== winKey(stockGame())) flag("E_PATH", `CKPE: ${t.path} is not in the dev copy's root beside CreationKit.exe`);
      if (!t.for_ck) flag("E_TARGET", "CKPE: for_ck (the CK build this release is for) not recorded");
      else if (ck() && v3(t.for_ck) !== v3(ck().version)) flag("E_TARGET", `CKPE is for CK ${t.for_ck}, not the pinned CK ${ck().version}`);
      if (!t.release_url) flag("E_TARGET", "CKPE: release_url not recorded");
    },
    SF1Edit: (r) => {
      const t = one(r.tool);
      if (!installed(r.tool, t)) return;
      const want = firstVer(r.target, "SF1Edit target").slice(0, 3);
      if (v3(t.version) !== want.join(".")) flag("E_TARGET", `SF1Edit ${t.version} is not ${want.join(".")} (target ${r.target.split("(")[0].trim()})`);
      if (!t.sha256) flag("E_HASH", "SF1Edit: sha256 not recorded (§2.11 Pinned column: file version and SHA-256)");
      if (!winInside(t.path, W.join(devRoot(), "Tools", "SF1Edit"))) flag("E_PATH", `SF1Edit: ${t.path} is not under Tools\\SF1Edit`);
    },
    "Spriggit CLI": (r) => {
      const t = one(r.tool);
      if (!installed(r.tool, t)) return;
      const m = /(\d+)\.(\d+)\.x/.exec(r.target);
      if (!m) throw new Error("pins-2.11.md: Spriggit target has no N.N.x");
      atLeast(t, [Number(m[1]), Number(m[2])], r.target);
      if (!winInside(t.path, W.join(devRoot(), "Tools", "Spriggit"))) flag("E_PATH", `Spriggit: ${t.path} is not under Tools\\Spriggit`);
    },
    MO2: (r) => {
      const t = one(r.tool, /^(?!.*fix)/i);
      if (installed(r.tool, t, "MO2")) {
        atLeast(t, firstVer(r.target, "MO2 target"), r.target);
        if (!winInside(t.path, mo2Dir())) flag("E_PATH", `MO2: ${t.path} is not in the dev MO2 folder`);
      }
      // Contract rev 6 (Stephen option a, 2026-12-09): the drvictorvs plugin fix is skipped (plugins.txt restored from a
      // template instead). Its row is then recorded with status "skipped (option a)", the same wording G15 reads in
      // mo2-download.md; any other non-installed status, or no entry at all, still fails.
      if (/plugin fix/i.test(r.target)) {
        const fx = one(r.tool, /fix/i);
        if (!(fx && /^skipped \(option a\)$/i.test(String(fx.status ?? "").trim()))) installed(r.tool, fx, "MO2 Starfield plugin fix");
      }
    },
    "Node.js": (r) => {
      const t = one(r.tool);
      if (!installed(r.tool, t)) return;
      const major = Number(/^(\d+)/.exec(r.target)?.[1]);
      if (!major) throw new Error("pins-2.11.md: Node target has no major");
      if (parseVersion(t.version)?.[0] !== major) flag("E_TARGET", `Node ${t.version} is not the ${major} LTS line`);
    },
    Python: (r) => {
      const t = one(r.tool);
      if (!installed(r.tool, t)) return;
      atLeast(t, firstVer(r.target, "Python target"), r.target);
      const venv = /venv `([^`]+)`/.exec(r.target)?.[1];
      if (!venv) throw new Error("pins-2.11.md: Python target has no venv path");
      if (winKey(t.venv) !== winKey(venv)) flag("E_TARGET", `Python venv "${t.venv}" is not ${venv}`);
      if (!/py/.test(t.launcher ?? "")) flag("E_TARGET", "Python: launcher (the py launcher) not recorded");
      const req = /`(tools\/[^`]+requirements\.txt)`/.exec(r.notes)?.[1];
      if (!req) throw new Error("pins-2.11.md: Python notes name no requirements file");
      pipPinned(req, "Python packages");
    },
    "git (no git-lfs, §1.2 O3)": (r) => {
      const t = one(r.tool);
      if (!installed(r.tool, t)) return;
      if (t.lfs !== "absent") flag("E_TARGET", `git: lfs is "${t.lfs}", must be "absent" (no git-lfs, §1.2 O3)`);
    },
    "OBS portable": (r) => {
      const t = one(r.tool);
      if (installed(r.tool, t)) atLeast(t, [Number(/^(\d+)/.exec(r.target)[1])], r.target);
    },
    "PresentMon CLI": (r) => installed(r.tool, one(r.tool)),
    unlazy: (r) => {
      const t = one(r.tool);
      const sha = /\b([0-9a-f]{40})\b/.exec(r.target)?.[1];
      if (!sha) throw new Error("pins-2.11.md: unlazy target has no commit");
      if (!t) return flag("E_MISSING_TOOL", "§2.11 unlazy: no entry");
      if (t.commit !== sha) flag("E_TARGET", `unlazy commit "${t.commit}" is not ${sha}`);
      const up = path.join(REPO_ROOT, "tools", "unlazy", "UPSTREAM");
      if (!existsSync(up) || !decode(readFileSync(up)).includes(`commit: ${sha}`)) flag("E_TARGET", "tools/unlazy/UPSTREAM in this checkout does not name the pinned commit");
    },
    Wwise: (r) => {
      const t = one(r.tool);
      if (!installed(r.tool, t)) return;
      const community = /(\d{4}\.\d+\.\d+\.\d+)/.exec(r.target)?.[1];
      if (t.version !== community && !t.note) flag("E_TARGET", `Wwise ${t.version} differs from ${community} with no note saying which version the CK's Wwise project needs`);
    },
    "FaceFX compiler": (r) => {
      const t = one(r.tool);
      if (!t) return flag("E_MISSING_TOOL", "§2.11 FaceFX compiler: no entry");
      if (!ck() || v3(t.version) !== v3(ck().version)) flag("E_TARGET", `FaceFX compiler version "${t.version}" is not the pinned CK's (it ships with the CK)`);
    },
    "`.wem` decoder, Starfield Voice Tool": (r) => {
      const m = /vgmstream (\S+) and Starfield Voice Tool (\S+?),?\s/.exec(r.target);
      if (!m) throw new Error("pins-2.11.md: .wem row target not parsed");
      for (const [re, want, label] of [[/vgmstream/i, m[1], "vgmstream"], [/voice tool/i, m[2], "Starfield Voice Tool"]]) {
        const t = one(r.tool, re);
        if (!installed(r.tool, t, label)) continue;
        if (t.version !== want) flag("E_TARGET", `${label} ${t.version} is not ${want}`);
      }
    },
    "Audio packages for the splice builder": (r) => {
      const req = /`(tools\/[^`]+requirements\.txt)`/.exec(r.target + " " + r.notes)?.[1];
      if (!req) throw new Error("pins-2.11.md: audio row names no requirements file");
      if (existsSync(path.join(REPO_ROOT, ...req.split("/")))) pipPinned(req, "audio packages");
      else deferred(r, one(r.tool), /WP-1\d\d|WP-114/);
    },
    "Archive2 options": (r) => deferred(r, one(r.tool), /WP-007/),
  };
  function deferred(r, t, ownerRe) {
    if (!t) return flag("E_MISSING_TOOL", `§2.11 "${r.tool}": no entry (record it as deferred)`);
    if (t.status !== "deferred" || !ownerRe.test(t.owner ?? "")) flag("E_STATUS", `"${r.tool}": must be status "deferred" with the owning WP (${ownerRe}) until that WP sets it`);
  }
  function pipPinned(req, label) {
    const reqText = decode(readFileSync(path.join(REPO_ROOT, ...req.split("/"))));
    const pins = reqText.split("\n").map((l) => l.replace(/#.*/, "").trim()).filter((l) => /==/.test(l));
    if (!pins.length) throw new Error(`${req}: no pinned lines`);
    const frozen = new Set(ev.text("pip-freeze.txt").split("\n").map((l) => l.trim().toLowerCase().replace(/_/g, "-")));
    for (const p of pins) if (!frozen.has(p.toLowerCase().replace(/_/g, "-"))) flag("E_TARGET", `${label}: ${p} (${req}) is not in pip-freeze.txt`);
  }

  for (const r of rows) {
    const key = Object.keys(RULES).find((k) => r.tool === k || r.tool.startsWith(k + " ") || r.tool.startsWith(k + " ("));
    if (!key) { flag("E_NO_RULE", `§2.11 row "${r.tool}" has no rule in check-tool-versions.mjs`); continue; }
    RULES[key](r);
  }
});
