// WP-002 clause: "free space on E: was measured before the game copy and was enough (runnable on evidence files)".
// freespace-before.txt (the measurement) must be recorded before game-copy.txt's started_utc, on the drive that
// holds the dev folder, and its free_bytes must cover the dev copy's size measured from dev-listing.txt (the sum
// of every file under Stock Game\).
//   node tools/gates/wp-002/check-freespace.mjs [--evidence DIR] [--must-flag CODE]     prints FREE SPACE MEASURED AND ENOUGH
import { devRoot, need, parseIso, run, stockGame, winInside } from "./lib.mjs";

run("FREE SPACE MEASURED AND ENOUGH", ({ ev, flag }) => {
  const fs = ev.kv("freespace-before.txt");
  const copy = ev.kv("game-copy.txt");
  if (!need(fs, ["recorded_utc", "drive", "free_bytes"], "freespace-before.txt", flag)) return;
  if (!need(copy, ["started_utc", "finished_utc", "dest"], "game-copy.txt", flag)) return;
  const tFs = parseIso(fs.recorded_utc), tStart = parseIso(copy.started_utc), tEnd = parseIso(copy.finished_utc);
  if ([tFs, tStart, tEnd].some(Number.isNaN)) return flag("E_TIME", "freespace-before.txt or game-copy.txt has a time that is not ISO 8601 UTC");
  if (!(tFs < tStart)) flag("E_ORDER", `free space was measured at ${fs.recorded_utc}, not before the copy started (${copy.started_utc})`);
  if (!(tStart < tEnd)) flag("E_TIME", "game-copy.txt: finished_utc is not after started_utc");
  const drive = fs.drive.replace(/\\$/, "").toUpperCase();
  if (!devRoot().toUpperCase().startsWith(drive + "\\")) flag("E_DRIVE", `measured drive ${fs.drive} is not the dev folder's drive (${devRoot()})`);
  if (!winInside(copy.dest, stockGame())) flag("E_DRIVE", `game-copy.txt dest ${copy.dest} is not ${stockGame()}`);
  const free = /^\d+$/.test(fs.free_bytes) ? BigInt(fs.free_bytes) : null;
  if (free === null) return flag("E_FORMAT", `free_bytes "${fs.free_bytes}" is not a whole number of bytes`);
  const dev = ev.listing("dev-listing.txt");
  let need_ = 0n, files = 0;
  for (const e of dev.entries.values()) {
    if (e.type === "F" && /^stock game\\/i.test(e.path)) { need_ += BigInt(e.size ?? 0); files++; }
  }
  if (files < 100) flag("E_LISTING", `dev-listing.txt lists only ${files} file(s) under Stock Game\\; the copy cannot be sized`);
  if (free < need_) flag("E_NOT_ENOUGH", `free space before the copy (${free} bytes) is less than the dev copy's size (${need_} bytes)`);
});
