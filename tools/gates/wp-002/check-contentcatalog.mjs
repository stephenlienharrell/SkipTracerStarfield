// WP-002 clause (m0 contract rev 5, FH-11, plan/03 §2 rule 11, §6.1 step 11, §6.4 step 8): "the real-saves hash
// listing also covers `%LOCALAPPDATA%\Starfield\ContentCatalog.txt`: it is copied to `E:\SkipTracerBackup\` before
// every dev session and restored after it, and its hash after the restore equals the hash before the session
// (runnable on evidence files)"; "`Pipeline.cache` is backed up the same way but left out of the equality check".
// The backup root and the file names are parsed from the wp-002-block.md snapshot, not typed here.
// Evidence (one dev session, both games closed at the start and at teardown):
//   localappdata-before.txt    list-tree --hash --max-depth 1 of %LOCALAPPDATA%\Starfield, before the backup
//   localappdata-backup.txt    list-tree --hash of the backup folder E:\SkipTracerBackup\localappdata-<date>-<time>
//   localappdata-session.md    KV: profile, backup_dir, started_utc, finished_utc, restored_utc, pipeline_cache
//   localappdata-after.txt     the same listing after the dev game closed, before the restore (shows what changed)
//   localappdata-restored.txt  the same listing after the restore
// Checks: order before <= backup <= started < finished <= after <= restored_utc <= restored listing; the backup sits
// under the backup root and holds ContentCatalog.txt and Pipeline.cache with the before hashes; the restored
// ContentCatalog.txt hash equals the before hash. Pipeline.cache is not compared after the session.
// Controls: fixtures/bad-cc-restore-differs (E_CHANGED), bad-cc-backup-late (E_ORDER), bad-cc-backup-no-pipeline (E_BACKUP).
//   node tools/gates/wp-002/check-contentcatalog.mjs [--evidence DIR] [--must-flag CODE]
//   prints CONTENTCATALOG BACKED UP AND RESTORED
import path from "node:path";
import { listingHas, need, parseIso, run, snapshotText, winInside, winKey, winNorm } from "./lib.mjs";

run("CONTENTCATALOG BACKED UP AND RESTORED", ({ ev, flag }) => {
  const block = snapshotText("wp-002-block.md");
  const rule = /`%LOCALAPPDATA%\\Starfield\\(ContentCatalog\.txt)`: it is copied to `(E:\\[^`]+?)\\?` before every dev session and restored after it/.exec(block);
  const pc = /`(Pipeline\.cache)` is backed up the same way but left out of the equality check/.exec(block);
  if (!rule || !pc) throw new Error("wp-002-block.md: the rev 5 ContentCatalog/Pipeline.cache clause is missing");
  const [, catalog, backupRoot] = rule;
  const cache = pc[1];

  const s = ev.kv("localappdata-session.md");
  if (!need(s, ["profile", "backup_dir", "started_utc", "finished_utc", "restored_utc", "pipeline_cache"], "localappdata-session.md", flag)) return;
  const L = {};
  for (const n of ["before", "backup", "after", "restored"]) {
    L[n] = ev.listing(`localappdata-${n}.txt`);
    if (L[n].meta.hashes !== "yes") flag("E_FORMAT", `localappdata-${n}.txt has no hashes`);
  }
  for (const n of ["before", "after", "restored"]) {
    if (!/\\AppData\\Local\\Starfield$/i.test(L[n].root)) flag("E_ROOT", `localappdata-${n}.txt lists ${L[n].root}, not %LOCALAPPDATA%\\Starfield`);
    if (winKey(L[n].root) !== winKey(L.before.root)) flag("E_ROOT", `localappdata-${n}.txt has another root than the before listing`);
  }
  const bdir = winNorm(s.backup_dir);
  if (!winInside(bdir, backupRoot) || winKey(bdir) === winKey(backupRoot)) flag("E_BACKUP_DIR", `backup_dir ${bdir} is not a folder under ${backupRoot}`);
  if (winKey(L.backup.root) !== winKey(bdir)) flag("E_BACKUP_DIR", `localappdata-backup.txt lists ${L.backup.root}, not backup_dir ${bdir}`);

  const file = (l, name) => listingHas(l, path.win32.join(l.root, name));
  const before = file(L.before, catalog);
  if (!before || !before.sha) return flag("E_FORMAT", `localappdata-before.txt has no hashed ${catalog}`);
  const bk = file(L.backup, catalog);
  if (!bk || bk.sha !== before.sha) flag("E_BACKUP", `the backup holds no ${catalog} with the before hash`);
  const pcBefore = file(L.before, cache), pcBk = file(L.backup, cache);
  if (pcBefore && (!pcBk || pcBk.sha !== pcBefore.sha)) flag("E_BACKUP", `the backup holds no ${cache} with the before hash`);
  if (!pcBefore && !pcBk) flag("E_BACKUP", `${cache} is in neither the before listing nor the backup`);

  const t = {
    before: parseIso(L.before.meta.recorded_utc), backup: parseIso(L.backup.meta.recorded_utc), started: parseIso(s.started_utc),
    finished: parseIso(s.finished_utc), after: parseIso(L.after.meta.recorded_utc), restore: parseIso(s.restored_utc), restored: parseIso(L.restored.meta.recorded_utc),
  };
  const bad = Object.entries(t).filter(([, v]) => Number.isNaN(v)).map(([k]) => k);
  if (bad.length) flag("E_TIME", `not ISO 8601 UTC: ${bad.join(", ")}`);
  else if (!(t.before <= t.backup && t.backup <= t.started && t.started < t.finished && t.finished <= t.after && t.after <= t.restore && t.restore <= t.restored))
    flag("E_ORDER", "times are not before <= backup <= started < finished <= after <= restored_utc <= restored listing");

  const after = file(L.after, catalog), restored = file(L.restored, catalog);
  if (!after || !after.sha) flag("E_FORMAT", `localappdata-after.txt has no hashed ${catalog}`);
  if (!restored || !restored.sha) flag("E_FORMAT", `localappdata-restored.txt has no hashed ${catalog}`);
  else if (restored.sha !== before.sha) flag("E_CHANGED", `${catalog} after the restore (${restored.sha.slice(0, 12)}) differs from before the session (${before.sha.slice(0, 12)})`);
  if (!/not compared/i.test(s.pipeline_cache)) flag("E_FIELD", `pipeline_cache "${s.pipeline_cache}" does not record that ${cache} is left out of the comparison`);
  if (after && after.sha) console.log(`${catalog} changed during the session: ${after.sha !== before.sha ? "yes" : "no"}`);
});
