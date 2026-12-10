// leaf-wp-141.2:G2-G6. sktr_game.py end to end on the fake layout (tools/pc/tests/fakes141/), and the session-record
// check that the WP-141 brief §5 asks for: ContentCatalog.txt is restored per session from the backup-root copy
// (m0 contract rev 5, plan/03 §2 rule 11), not from a scratch copy, and its restored hash equals the pre-session hash.
//   --scenario self-quit   fake game writes DONE and quits: exit 0, EXIT_REASON=SELF, everything restored
//   --scenario hang        fake game never quits: killed at --timeout 3, exit 7, everything still restored
//   --scenario busy        a fake ModOrganizer.exe is running: exit 6 and nothing written
//   --records <dir> [--backup-root <dir>, default E:\SkipTracerBackup]   the record check alone (controls G5, G6)
// The records are read with the WP-002 parsers (tools/gates/wp-002/lib.mjs: sktr-listing v1, KV), so a pass here
// also shows the tool writes the format tools/gates/wp-002/check-contentcatalog.mjs reads on bor.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { listingHas, parseIso, parseKV, parseListing, winInside, winKey, winNorm } from "../wp-002/lib.mjs";
import { py, rmTree, tmpDir } from "../wp-037/lib.mjs";
import { REPO_ROOT, readText, run } from "./lib.mjs";

const TOOL = path.join(REPO_ROOT, "tools", "pc", "sktr_game.py");
const LAYOUT = path.join(REPO_ROOT, "tools", "pc", "tests", "fakes141", "layout.py");
const CATALOG = "ContentCatalog.txt";

// sktr_game.py redacts the user's profile folder to C:\Users\USER in every record (public repo). On bor the fake
// layout's temp folder lies under %USERPROFILE%, so the backup root is compared in the same redacted form.
function redactProfile(p) {
  const prof = (process.env.USERPROFILE || "").replace(/[\\/]+$/, "");
  if (!prof || !p) return p;
  const esc = prof.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return p.replace(new RegExp(esc, "ig"), "C:\\Users\\USER");
}

export function checkRecords(dir, backupRoot, flag, { expectChange = false } = {}) {
  backupRoot = redactProfile(backupRoot);
  const need = (f) => { const p = path.join(dir, f); if (!existsSync(p)) { flag("E_MISSING", `${f} missing in ${dir}`); return null; } return readText(p); };
  const sTxt = need("localappdata-session.md");
  const L = {};
  for (const n of ["before", "backup", "after", "restored"]) {
    const t = need(`localappdata-${n}.txt`);
    if (t === null) continue;
    L[n] = parseListing(t, n);
    for (const p of L[n].problems) flag("E_FORMAT", p);
    if (L[n].meta.hashes !== "yes") flag("E_FORMAT", `localappdata-${n}.txt has no hashes`);
  }
  if (sTxt === null || Object.keys(L).length < 4) return;
  const s = parseKV(sTxt);
  for (const k of ["profile", "backup_dir", "started_utc", "finished_utc", "restored_utc", "pipeline_cache", "restore_source", "before_sha256", "restored_sha256"])
    if (!s[k]) flag("E_FIELD", `localappdata-session.md: "${k}:" missing`);
  for (const n of ["before", "after", "restored"]) if (!/[\\/]AppData[\\/]Local[\\/]Starfield$/i.test(L[n].meta.root || "")) flag("E_ROOT", `localappdata-${n}.txt lists ${L[n].meta.root}, not ...\\AppData\\Local\\Starfield`);
  const bdir = winNorm(s.backup_dir || "");
  if (!winInside(bdir, backupRoot) || winKey(bdir) === winKey(backupRoot)) flag("E_NO_BACKUP", `backup_dir ${bdir} is not a session folder under the backup root ${backupRoot}`);
  if (winKey(s.restore_source || "") !== winKey(path.win32.join(bdir, CATALOG))) flag("E_NO_BACKUP", `ContentCatalog.txt was restored from ${s.restore_source}, not from the session copy ${path.win32.join(bdir, CATALOG)}`);
  if (winKey(L.backup.root) !== winKey(bdir)) flag("E_NO_BACKUP", `localappdata-backup.txt lists ${L.backup.root}, not backup_dir`);
  const file = (l, n) => listingHas(l, path.win32.join(l.root, n));
  const before = file(L.before, CATALOG), bk = file(L.backup, CATALOG), after = file(L.after, CATALOG), restored = file(L.restored, CATALOG);
  if (!before || !before.sha) return flag("E_FORMAT", "no hashed ContentCatalog.txt before the session");
  if (!bk || bk.sha !== before.sha) flag("E_BACKUP", "the session folder holds no ContentCatalog.txt with the pre-session hash");
  const pcB = file(L.before, "Pipeline.cache"), pcK = file(L.backup, "Pipeline.cache");
  if (pcB && (!pcK || pcK.sha !== pcB.sha)) flag("E_BACKUP", "the session folder holds no Pipeline.cache with the pre-session hash");
  if (!restored || restored.sha !== before.sha) flag("E_CHANGED", `ContentCatalog.txt after the restore (${restored ? restored.sha.slice(0, 12) : "missing"}) differs from before the session (${before.sha.slice(0, 12)})`);
  if (s.restored_sha256 && s.before_sha256 && (s.restored_sha256 !== s.before_sha256 || s.before_sha256 !== before.sha)) flag("E_CHANGED", "session record hashes disagree with the listings");
  if (expectChange && after && after.sha === before.sha) flag("E_NO_CHANGE", "the fake game did not change ContentCatalog.txt, so the restore was not exercised");
  if (!/not compared/i.test(s.pipeline_cache || "")) flag("E_FIELD", "pipeline_cache does not record that Pipeline.cache is not compared");
  const t = [L.before.meta.recorded_utc, L.backup.meta.recorded_utc, s.started_utc, s.finished_utc, L.after.meta.recorded_utc, s.restored_utc, L.restored.meta.recorded_utc].map(parseIso);
  if (t.some(Number.isNaN)) flag("E_TIME", "a time is not ISO 8601 UTC");
  else if (!(t[0] <= t[1] && t[1] <= t[2] && t[2] < t[3] && t[3] <= t[4] && t[4] <= t[5] && t[5] <= t[6])) flag("E_ORDER", "times are not before <= backup <= started < finished <= after <= restored");
}

function scenario(name, flag) {
  const root = tmpDir("sktr-game-");
  try {
    const lay = py([LAYOUT, root]);
    if (lay.code !== 0) return flag("E_SCRIPT", "layout failed: " + lay.all);
    const L = JSON.parse(lay.out);
    const env = { ...L.env };
    if (name === "hang") env.SKTR_FAKE_MODE = "hang";
    if (name === "busy") writeFileSync(env.SKTR_FAKE_PROCS, JSON.stringify([{ name: "ModOrganizer.exe", pid: 4242 }]));
    const id = "G141-" + name;
    const args = [TOOL, "run", "--id", id, "--bat-line", "coc qasmoke", "--bat-line", "player.additem f 10", "--mo2", L.paths.mo2,
      "--out", L.paths.out, "--poll", "0.1", "--mo2-grace", "0.5", "--start-timeout", "10", "--timeout", name === "hang" ? "3" : "30"];
    const r = py(args, { env });
    const want = { "self-quit": 0, hang: 7, busy: 6 }[name];
    if (r.code !== want) flag("E_EXIT", `${name}: exit ${r.code}, want ${want}: ${r.all.slice(-600)}`);
    const prof = L.paths.profile;
    for (const [n, text] of Object.entries(L.profile_files)) {
      const have = readFileSync(path.join(prof, n), "utf8");
      if (have !== text) flag("E_NOT_RESTORED", `${name}: profile ${n} is not byte-identical to before the run`);
    }
    const bats = readdirSync(L.paths.game_root);
    if (bats.length) flag("E_NOT_RESTORED", `${name}: left in the game root: ${bats.join(", ")}`);
    const cat = readFileSync(path.join(L.paths.localappdata, CATALOG), "utf8");
    if (!/"Timestamp": 1765000000/.test(cat)) flag("E_CHANGED", `${name}: ContentCatalog.txt is not the pre-session file`);
    if (name === "busy") {
      if (existsSync(L.paths.backup_root)) flag("E_WROTE", "busy: a backup folder was created");
      if (existsSync(L.paths.out)) flag("E_WROTE", "busy: an evidence folder was written");
      if (existsSync(path.join(L.paths.state, "seen.json"))) flag("E_WROTE", "busy: the game was started");
      return;
    }
    const seen = JSON.parse(readFileSync(path.join(L.paths.state, "seen.json"), "utf8"));
    if (seen.ini_cmd !== `bat sktr_${id}`) flag("E_RUN", `${name}: the game saw sStartingConsoleCommand="${seen.ini_cmd}"`);
    if (!/^coc qasmoke\r\nplayer\.additem f 10\r\n$/.test(seen.bat_text)) flag("E_RUN", `${name}: the bat the game read was ${JSON.stringify(seen.bat_text)}`);
    if (!seen.fullscreen_off) flag("E_RUN", `${name}: the game did not run windowed (P3 captures need a window)`);
    if (JSON.stringify(seen.argv) !== JSON.stringify(["-p", "SkTr-dev", "run", "-e", "Starfield (dev)"])) flag("E_RUN", `${name}: MO2 got ${JSON.stringify(seen.argv)}`);
    const exit = readText(path.join(L.paths.out, "exit.txt"));
    const reason = { "self-quit": "SELF", hang: "KILLED_AT_TIMEOUT" }[name];
    if (!new RegExp(`^EXIT_REASON=${reason}$`, "m").test(exit)) flag("E_EXIT", `${name}: exit.txt has no EXIT_REASON=${reason}`);
    if (!/^overwrite_after=EMPTY$/m.test(exit)) flag("E_EXIT", `${name}: overwrite not recorded empty`);
    const ul = path.join(L.paths.out, "SkTr_Harness.user.log");
    if (!existsSync(ul)) flag("E_LOGS", `${name}: the harness user log was not collected`);
    else if (name === "self-quit" && !/SKTR\|DONE\|/.test(readText(ul))) flag("E_LOGS", "self-quit: collected log has no DONE line");
    checkRecords(L.paths.out, L.paths.backup_root, flag, { expectChange: true });
    console.log(`${name}: exit ${r.code}, ${reason}, profile files, bat and ContentCatalog.txt restored, records checked`);
  } finally {
    rmTree(root);
  }
}

run((args) => (args.records ? "RECORDS OK" : `GAME SESSION ${args.scenario} OK`), ({ args, flag }) => {
  if (args.records) return checkRecords(path.resolve(REPO_ROOT, args.records), args["backup-root"] || "E:\\SkipTracerBackup", flag);
  if (!["self-quit", "hang", "busy"].includes(args.scenario)) return flag("E_USAGE", "--scenario self-quit|hang|busy or --records <dir>");
  scenario(args.scenario, flag);
});
