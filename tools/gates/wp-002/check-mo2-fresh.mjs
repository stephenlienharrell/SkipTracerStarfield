// WP-002 clause (added 2026-12-09, D220): "MO2 and the plugin fix came from a fresh download (O7)".
// Evidence: mo2-download.md (KV: mo2_url, mo2_archive, mo2_archive_sha256, mo2_downloaded_utc, fix_url,
// fix_archive, fix_archive_sha256, fix_downloaded_utc), shell.txt, tool-versions.json. Both URLs must be the
// official GitHub release pages (ModOrganizer2/modorganizer; drvictorvs), both downloads made in this session
// (after shell.txt was recorded), the archives saved under the dev folder (never the Wabbajack instance), and the
// MO2 release in the URL must be the version tool-versions.json records.
//   node tools/gates/wp-002/check-mo2-fresh.mjs [--evidence DIR] [--must-flag CODE]     prints MO2 FRESH DOWNLOAD
import { HEX64, devRoot, need, parseIso, parseVersion, run, toolByName, winInside } from "./lib.mjs";

run("MO2 FRESH DOWNLOAD", ({ ev, flag }) => {
  const kv = ev.kv("mo2-download.md");
  const keys = ["mo2_url", "mo2_archive", "mo2_archive_sha256", "mo2_downloaded_utc", "fix_url", "fix_archive", "fix_archive_sha256", "fix_downloaded_utc"];
  if (!need(kv, keys, "mo2-download.md", flag)) return;
  const t0 = parseIso(ev.kv("shell.txt").recorded_utc);
  const check = (pfx, urlRe, label) => {
    let u;
    try { u = new URL(kv[`${pfx}_url`]); } catch { return flag("E_URL", `${pfx}_url is not a URL`); }
    if (u.protocol !== "https:" || u.hostname !== "github.com" || !urlRe.test(u.pathname)) flag("E_URL", `${label} URL ${kv[`${pfx}_url`]} is not the official GitHub release page`);
    if (!HEX64.test(kv[`${pfx}_archive_sha256`])) flag("E_HASH", `${pfx}_archive_sha256 is not 64 hex digits`);
    if (/wabbajack/i.test(kv[`${pfx}_archive`]) || !winInside(kv[`${pfx}_archive`], devRoot())) flag("E_SOURCE", `${label} archive ${kv[`${pfx}_archive`]} is not under the dev folder`);
    const t = parseIso(kv[`${pfx}_downloaded_utc`]);
    if (Number.isNaN(t) || !(t > t0)) flag("E_NOT_FRESH", `${label} was downloaded at ${kv[`${pfx}_downloaded_utc`]}, not during this session (after shell.txt)`);
  };
  check("mo2", /^\/ModOrganizer2\/modorganizer\/releases\//i, "MO2");
  check("fix", /^\/drvictorvs\/[^/]+\/releases\//i, "Starfield plugin fix");
  const mo2 = toolByName(ev, /^mo2$|mod organizer/i);
  const inUrl = parseVersion(/\/(?:tag|download)\/v?(\d+\.\d+\.\d+[^/]*)/i.exec(kv.mo2_url)?.[1]);
  if (!mo2 || !inUrl || inUrl.join(".") !== (parseVersion(mo2.version) ?? []).slice(0, inUrl.length).join("."))
    flag("E_VERSION", `the MO2 release in mo2_url does not match the version tool-versions.json records (${mo2?.version})`);
});
