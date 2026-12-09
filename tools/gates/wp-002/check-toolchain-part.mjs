// WP-002 Outputs line and §2.11: "`docs/parts/WP-002/toolchain.md` (the §2.11 table with every "Pinned" cell filled,
// paths, the shell PC gates run from and the Python launcher; merged into `docs/toolchain.md`)".
// The part must hold a table with the §2.11 Tool rows (from pins-2.11.md) whose Pinned cells are all filled; each
// filled cell must contain the version tool-versions.json records for that row (deferred rows: "deferred to WP-nnn");
// and the "Recorded shell and launchers" table must fill every item the docs/toolchain.md skeleton names, with the
// shell and Python launcher equal to shell.txt. With --current-path (on bor) the PATH digest must be the SHA-256 of
// the PATH this gate runs under, binding the record to the shell and PATH the approvals use.
//   node tools/gates/wp-002/check-toolchain-part.mjs [--evidence DIR] [--part FILE] [--current-path] [--must-flag CODE]
//   prints TOOLCHAIN PART FILLED
import path from "node:path";
import { REPO_ROOT, parseTables, pinRows, readTextFile, run, sha256Text } from "./lib.mjs";

run("TOOLCHAIN PART FILLED", ({ ev, args, flag }) => {
  const text = args.part ? readTextFile(path.resolve(process.cwd(), args.part)) : ev.text("toolchain.md");
  const tables = parseTables(text);
  const pins = tables.find((t) => /^tool$/i.test(t.header[0]) && t.header.some((h) => /^pinned$/i.test(h)));
  if (!pins) return flag("E_TABLE", "no table with Tool and Pinned columns");
  const iPin = pins.header.findIndex((h) => /^pinned$/i.test(h));
  const tools = ev.json("tool-versions.json").tools ?? [];
  for (const r of pinRows()) {
    const row = pins.rows.find((x) => x[0] === r.tool);
    if (!row) { flag("E_ROW", `§2.11 row "${r.tool}" missing`); continue; }
    const cell = (row[iPin] ?? "").trim();
    if (!cell) { flag("E_EMPTY", `"${r.tool}": Pinned cell empty`); continue; }
    for (const t of tools.filter((x) => x.row === r.tool)) {
      if (t.status === "deferred") { if (!cell.includes(t.owner ?? "?")) flag("E_MISMATCH", `"${r.tool}": deferred to ${t.owner} but the cell does not say so`); continue; }
      const v = t.commit ?? t.version;
      if (v && !cell.includes(v)) flag("E_MISMATCH", `"${r.tool}": Pinned cell does not show ${t.name} ${v}`);
      if (t.sha256 && !cell.toLowerCase().includes(t.sha256.toLowerCase())) flag("E_MISMATCH", `"${r.tool}": Pinned cell does not show ${t.name}'s SHA-256`);
    }
  }
  // The recorded-shell table: item names from the repo skeleton docs/toolchain.md.
  const skel = parseTables(readTextFile(path.join(REPO_ROOT, "docs", "toolchain.md"))).find((t) => /^item$/i.test(t.header[0]));
  if (!skel) throw new Error("docs/toolchain.md: recorded-shell table missing");
  const rec = tables.find((t) => /^item$/i.test(t.header[0]) && t.header.some((h) => /^value$/i.test(h)));
  if (!rec) return flag("E_TABLE", "no Item | Value table (recorded shell and launchers)");
  const iVal = rec.header.findIndex((h) => /^value$/i.test(h));
  const val = (re) => rec.rows.find((r) => re.test(r[0]))?.[iVal] ?? "";
  for (const s of skel.rows) {
    const got = rec.rows.find((r) => r[0] === s[0]);
    if (!got || !(got[iVal] ?? "").trim()) flag("E_EMPTY", `recorded item "${s[0]}" not filled`);
  }
  const sh = ev.kv("shell.txt");
  if (!val(/^Shell/).toLowerCase().includes((sh.shell ?? "?").toLowerCase())) flag("E_MISMATCH", `the Shell row does not name the recorded shell ${sh.shell}`);
  if (!val(/^Python launcher/).toLowerCase().includes((sh.python_launcher ?? "?").toLowerCase())) flag("E_MISMATCH", `the Python launcher row does not name ${sh.python_launcher}`);
  const digest = /\b([0-9a-f]{64})\b/i.exec(val(/^PATH digest/))?.[1];
  if (!digest) flag("E_PATH", "the PATH digest row holds no SHA-256");
  else if (args.flags.has("current-path")) {
    const p = process.env.PATH ?? process.env.Path ?? "";
    if (sha256Text(p) !== digest.toLowerCase()) flag("E_PATH", "this gate runs under a PATH whose SHA-256 is not the recorded PATH digest (wrong shell or PATH)");
  }
});
