// WP-002 clause (final audit N14): "the list of installs that would need admin is empty or done by Stephen (N14)".
// Evidence: admin-installs.md with recorded_utc and either "admin_needed: none" or a Markdown table with the columns
// Item | Needs admin because | Done by | Done (UTC); every row must be done by Stephen, with a time.
//   node tools/gates/wp-002/check-admin-installs.mjs [--evidence DIR] [--must-flag CODE]   prints ADMIN LIST EMPTY OR DONE
import { parseIso, parseTables, run } from "./lib.mjs";

run("ADMIN LIST EMPTY OR DONE", ({ ev, flag }) => {
  const text = ev.text("admin-installs.md");
  const kv = ev.kv("admin-installs.md");
  if (Number.isNaN(parseIso(kv.recorded_utc))) flag("E_FIELD", "admin-installs.md: recorded_utc missing or not ISO 8601");
  const t = parseTables(text).find((x) => x.header.some((h) => /^done by$/i.test(h)));
  if (/^none$/i.test(kv.admin_needed ?? "")) {
    if (t && t.rows.length) flag("E_CONFLICT", "admin_needed: none, but the table lists items");
    return;
  }
  if (kv.admin_needed !== "listed") flag("E_FIELD", 'admin_needed must be "none" or "listed"');
  if (!t || !t.rows.length) return flag("E_FIELD", "admin_needed: listed, but there is no table with a Done by column");
  const iBy = t.header.findIndex((h) => /^done by$/i.test(h));
  const iAt = t.header.findIndex((h) => /^done \(utc\)$/i.test(h));
  if (iAt < 0) return flag("E_FIELD", 'the table has no "Done (UTC)" column');
  for (const r of t.rows) {
    if (!/^stephen$/i.test(r[iBy] ?? "")) flag("E_NOT_DONE", `"${r[0]}" is done by "${r[iBy] ?? ""}", not Stephen`);
    if (Number.isNaN(parseIso(r[iAt] ?? ""))) flag("E_NOT_DONE", `"${r[0]}" has no done time`);
  }
});
