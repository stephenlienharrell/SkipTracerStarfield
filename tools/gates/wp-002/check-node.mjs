// WP-002 clause: "Node 16 or newer is on PATH in that shell".
// Reads node-version.txt (recorded in the shell of shell.txt). With --live (on bor) the Node running this
// script must be the recorded one: same version and same executable path, so the gate itself proves the claim.
//   node tools/gates/wp-002/check-node.mjs [--evidence DIR] [--live] [--must-flag CODE]     prints NODE ON PATH OK
import { need, parseVersion, pinRows, run, winKey } from "./lib.mjs";

run("NODE ON PATH OK", ({ ev, args, flag }) => {
  const sh = ev.kv("shell.txt");
  const kv = ev.kv("node-version.txt");
  if (!need(kv, ["recorded_utc", "shell", "node_path", "node_version", "where_node"], "node-version.txt", flag)) return;
  if ((kv.shell || "").toLowerCase() !== (sh.shell || "").toLowerCase()) flag("E_SHELL", `node-version.txt was recorded in "${kv.shell}", not in the recorded shell "${sh.shell}"`);
  // Minimum from the §2.11 Node row's target text: "(N or newer works for unlazy)".
  const row = pinRows().find((r) => /^Node\.js/i.test(r.tool));
  const m = /(\d+) or newer/.exec(row?.target ?? "");
  if (!m) throw new Error("pins-2.11.md: Node row has no 'N or newer'");
  const v = parseVersion(kv.node_version);
  if (!v || !/^v\d+\.\d+\.\d+$/.test(kv.node_version)) flag("E_VERSION", `node_version "${kv.node_version}" is not node --version output (vX.Y.Z)`);
  else if (v[0] < Number(m[1])) flag("E_VERSION", `Node ${kv.node_version} is older than ${m[1]}`);
  // "on PATH": `where node` (cmd) / Get-Command output; its first hit must be node_path.
  const first = kv.where_node.split(/\s*;\s*/)[0];
  if (winKey(first) !== winKey(kv.node_path)) flag("E_PATH", `where_node's first hit "${first}" is not node_path "${kv.node_path}"`);
  if (args.flags.has("live")) {
    if (process.version !== kv.node_version) flag("E_LIVE", `this gate runs under Node ${process.version}, not the recorded ${kv.node_version}`);
    if (process.platform === "win32" && winKey(process.execPath) !== winKey(kv.node_path)) flag("E_LIVE", `this gate runs ${process.execPath}, not the recorded ${kv.node_path}`);
  }
});
