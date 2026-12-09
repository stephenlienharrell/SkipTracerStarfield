// leaf-wp-037.1:G14 and G15. No tool under tools/pc opens a network connection other than OBS's local
// websocket.
//  Static: network code (Python socket/urllib/http/requests/ftplib/..., PowerShell Invoke-WebRequest,
//  WebClient, BITS, curl/wget, ...) may appear only in tools/pc/sktr_rec.py, whose one socket is opened after
//  check_local(), and in tools/pc/tests/fake_obs.py, which binds 127.0.0.1 only and connects nowhere;
//  tools/pc/tests/test_sktr_rec.py may import socket only to patch it.
//  Run time: sktr_rec.py run against non-local hosts is refused (exit 4) with no socket created, seen through
//  a Python audit hook (the hook itself is proven by a local run that does create one).
//   --must-flag  positive control: every file in the folder must be flagged (prints CONTROL FLAGGED)
import path from "node:path";
import { py, tool, listFiles, readText, finish, positional, REPO_ROOT, rel } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tools/pc");
const mustFlag = process.argv.includes("--must-flag");
const PY_NET = /^\s*(import|from)\s+(socket|socketserver|ssl|urllib|urllib3|http|requests|httpx|aiohttp|ftplib|smtplib|poplib|imaplib|telnetlib|xmlrpc|websocket|websockets|webbrowser|paramiko)\b|\b(urlopen|create_connection|open_connection|getaddrinfo)\s*\(/m;
const PS_NET = /Invoke-WebRequest|Invoke-RestMethod|\biwr\b|\birm\b|Net\.WebClient|Net\.Sockets|Net\.Http|HttpClient|Start-BitsTransfer|bitsadmin|\bcurl(\.exe)?\b|\bwget\b|certutil\s+-urlcache|DownloadFile|DownloadString/i;
const PAS_NET = /TIdHTTP|TIdTCP|TNetHTTP|URLDownloadToFile/i;

function scan(root) {
  const flagged = new Map();
  const add = (f, why) => flagged.set(path.basename(f), (flagged.get(path.basename(f)) || []).concat(rel(f) + ": " + why));
  for (const f of listFiles(root)) {
    const t = readText(f);
    const r = path.relative(root, f).split(path.sep).join("/");
    if (/\.py$/i.test(f)) {
      if (!PY_NET.test(t)) continue;
      if (!mustFlag && r === "sktr_rec.py") {
        const iCheck = t.indexOf("addr = check_local(host)"), iSock = t.indexOf("socket.socket(");
        if (iCheck < 0 || iSock < 0 || iCheck > iSock) add(f, "the socket is not opened after check_local()");
        if ((t.match(/socket\.socket\(/g) || []).length !== 1) add(f, "more than one socket");
        if ((t.match(/\.connect\(/g) || []).length !== 1 || !/self\.sock\.connect\(\(addr, port\)\)/.test(t)) add(f, "connects other than to the checked address");
        if (/^\s*(import|from)\s+(urllib|http|requests|ssl|ftplib|smtplib|websocket)/m.test(t) || /urlopen|create_connection/.test(t)) add(f, "other network code");
        if (!/LOCAL_HOSTS\s*=\s*\("127\.0\.0\.1",\s*"::1",\s*"localhost"\)/.test(t)) add(f, "LOCAL_HOSTS is not exactly 127.0.0.1, ::1, localhost");
        continue;
      }
      if (!mustFlag && r === "tests/fake_obs.py") {
        const binds = t.match(/\.bind\(\(([^)]*)\)/g) || [];
        if (!binds.length || binds.some((b) => !/\.bind\(\("127\.0\.0\.1",/.test(b))) add(f, "binds other than 127.0.0.1");
        if (/\.connect\(|create_connection|urlopen|^\s*(import|from)\s+(urllib|http|requests)/m.test(t)) add(f, "connects out");
        continue;
      }
      if (!mustFlag && r === "tests/test_sktr_rec.py") {
        if (/\.connect\(|create_connection|urlopen|socket\.socket\(|^\s*(import|from)\s+(urllib|http|requests)/m.test(t)) add(f, "opens a connection itself");
        continue;
      }
      add(f, "network code");
    } else if (/\.(ps1|psm1|cmd|bat)$/i.test(f)) {
      if (PS_NET.test(t)) add(f, "network command");
    } else if (/\.pas$/i.test(f)) {
      if (PAS_NET.test(t)) add(f, "network component");
    }
  }
  return flagged;
}

const failures = [];
const flagged = scan(dir);
if (mustFlag) {
  const files = listFiles(dir).map((f) => path.basename(f));
  if (files.length < 3) failures.push("control folder needs a URL fetch, a raw socket and a PowerShell download");
  for (const f of files) if (!flagged.has(f)) failures.push("control not flagged: " + f);
  finish(failures, "CONTROL FLAGGED");
} else {
  for (const [, why] of flagged) failures.push(why.join("; "));
  const hook = `
import runpy, sys
events = []
def hook(name, args):
    if name.startswith("socket."):
        events.append(name)
sys.addaudithook(hook)
sys.argv = [sys.argv[1]] + sys.argv[2:]
code = 0
try:
    runpy.run_path(sys.argv[0], run_name="__main__")
except SystemExit as e:
    code = e.code if isinstance(e.code, int) else 1
sys.stdout.flush()
print("SOCKET_EVENTS=" + ",".join(events) + " EXIT=" + str(code))
`;
  const rec = tool("sktr_rec.py");
  for (const host of ["192.0.2.10", "example.com", "0.0.0.0", "127.0.0.1.nip.io", "localhost.example.com", "10.0.0.5"]) {
    const r = py(["-c", hook, rec, "status", "--host", host, "--port", "4455"]);
    if (!/SOCKET_EVENTS= EXIT=4\b/.test(r.out) || !/refused/.test(r.err)) failures.push("host " + host + " not refused before any socket: " + r.all.trim());
  }
  const ctl = py(["-c", hook, rec, "status", "--host", "127.0.0.1", "--port", "9"]);
  if (!/SOCKET_EVENTS=socket\./.test(ctl.out)) failures.push("audit-hook control: a local run should create a socket and be seen: " + ctl.all.trim());
  finish(failures, "NO NETWORK BEYOND LOCAL OBS");
}
