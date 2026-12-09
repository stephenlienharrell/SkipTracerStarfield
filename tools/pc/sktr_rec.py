"""sktr_rec.py: start and stop OBS recording through obs-websocket v5 on this PC only (plan/03 §4.3; WP-037).

Run through the venv path (never bare python3):
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_rec.py start <line ID> <name> --epoch E1
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_rec.py stop
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_rec.py status

OBS 28+ has obs-websocket built in (Tools > WebSocket Server Settings; default port 4455). On stop, OBS's
output file is moved to evidence\\E<n>\\[build-<k>\\]<ID>-<name>.mkv (never overwriting) and its SHA-256 is
printed; recordings stay on bor and never enter git (MASTER-PLAN §2.1).
Password: environment SKTR_OBS_PASSWORD, else the file E:\\SkipTracerDev\\Tools\\OBS\\sktr-ws-password.txt.

Network rule (WP-037 gate): this is the only tool that opens a socket, and only to this PC. The host must be
127.0.0.1, ::1 or localhost; anything else is refused before a socket is opened. The websocket client is
written here with the standard library (no third-party network package).
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import shutil
import socket
import struct
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import SafetyError, dev_path, die, guard_write, read_text, sha256_file, unique_path, write_text_lf  # noqa: E402

LOCAL_HOSTS = ("127.0.0.1", "::1", "localhost")
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


class LocalOnlyError(RuntimeError):
    pass


def check_local(host: str) -> str:
    """Refuse every host but this PC (WP-037: no network except OBS's local websocket)."""
    if host.strip().lower() not in LOCAL_HOSTS:
        raise LocalOnlyError("refused: OBS host %r is not this PC (only %s)" % (host, ", ".join(LOCAL_HOSTS)))
    return "127.0.0.1" if host.strip().lower() == "localhost" else host.strip()


class LocalWebSocket:
    """A minimal RFC 6455 client: text frames, ping/pong, close. Local hosts only."""

    def __init__(self, host: str, port: int, timeout: float = 5.0):
        addr = check_local(host)
        family = socket.AF_INET6 if ":" in addr else socket.AF_INET
        self.sock = socket.socket(family, socket.SOCK_STREAM)
        self.sock.settimeout(timeout)
        self.sock.connect((addr, port))
        key = base64.b64encode(os.urandom(16)).decode()
        req = ("GET / HTTP/1.1\r\nHost: %s:%d\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
               "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Protocol: obswebsocket.json\r\n\r\n"
               % (host, port, key))
        self.sock.sendall(req.encode())
        head = b""
        while b"\r\n\r\n" not in head:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise ConnectionError("websocket handshake closed")
            head += chunk
        head, self.buf = head.split(b"\r\n\r\n", 1)
        lines = head.decode("latin-1").split("\r\n")
        if " 101 " not in lines[0] + " ":
            raise ConnectionError("websocket handshake refused: " + lines[0])
        accept = base64.b64encode(hashlib.sha1((key + WS_GUID).encode()).digest()).decode()
        hdrs = {l.split(":", 1)[0].strip().lower(): l.split(":", 1)[1].strip() for l in lines[1:] if ":" in l}
        if hdrs.get("sec-websocket-accept") != accept:
            raise ConnectionError("bad Sec-WebSocket-Accept")

    def _recv_exact(self, n: int) -> bytes:
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise ConnectionError("websocket closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def _send_frame(self, opcode: int, payload: bytes) -> None:
        mask = os.urandom(4)
        n = len(payload)
        head = bytes([0x80 | opcode])
        if n < 126:
            head += bytes([0x80 | n])
        elif n < 65536:
            head += bytes([0x80 | 126]) + struct.pack("!H", n)
        else:
            head += bytes([0x80 | 127]) + struct.pack("!Q", n)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(head + mask + masked)

    def send_json(self, obj) -> None:
        self._send_frame(0x1, json.dumps(obj).encode())

    def recv_json(self):
        data = b""
        while True:
            b1, b2 = self._recv_exact(2)
            opcode, fin = b1 & 0x0F, b1 & 0x80
            n = b2 & 0x7F
            if n == 126:
                n = struct.unpack("!H", self._recv_exact(2))[0]
            elif n == 127:
                n = struct.unpack("!Q", self._recv_exact(8))[0]
            mask = self._recv_exact(4) if b2 & 0x80 else None
            payload = self._recv_exact(n)
            if mask:
                payload = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
            if opcode == 0x9:
                self._send_frame(0xA, payload)
                continue
            if opcode == 0x8:
                raise ConnectionError("websocket closed by OBS")
            if opcode in (0x1, 0x0):
                data += payload
                if fin:
                    return json.loads(data.decode("utf-8"))

    def close(self) -> None:
        try:
            self._send_frame(0x8, b"")
        except OSError:
            pass
        self.sock.close()


class Obs:
    def __init__(self, host: str, port: int, password: str | None):
        self.ws = LocalWebSocket(host, port)
        hello = self.ws.recv_json()
        if hello.get("op") != 0:
            raise ConnectionError("no Hello from OBS")
        ident = {"rpcVersion": 1}
        auth = hello["d"].get("authentication")
        if auth:
            if not password:
                raise ConnectionError("OBS asks for a password (set SKTR_OBS_PASSWORD or the password file)")
            secret = base64.b64encode(hashlib.sha256((password + auth["salt"]).encode()).digest()).decode()
            ident["authentication"] = base64.b64encode(hashlib.sha256((secret + auth["challenge"]).encode()).digest()).decode()
        self.ws.send_json({"op": 1, "d": ident})
        if self.ws.recv_json().get("op") != 2:
            raise ConnectionError("OBS did not identify this client")
        self.n = 0

    def request(self, rtype: str, data: dict | None = None) -> dict:
        self.n += 1
        rid = "sktr-%d" % self.n
        self.ws.send_json({"op": 6, "d": {"requestType": rtype, "requestId": rid, "requestData": data or {}}})
        while True:
            msg = self.ws.recv_json()
            if msg.get("op") == 7 and msg["d"].get("requestId") == rid:
                status = msg["d"].get("requestStatus", {})
                if not status.get("result"):
                    raise RuntimeError("%s failed: %s %s" % (rtype, status.get("code"), status.get("comment", "")))
                return msg["d"].get("responseData") or {}

    def close(self) -> None:
        self.ws.close()


def password(args) -> str | None:
    if os.environ.get("SKTR_OBS_PASSWORD"):
        return os.environ["SKTR_OBS_PASSWORD"]
    f = Path(args.password_file) if args.password_file else dev_path("Tools", "OBS", "sktr-ws-password.txt")
    return read_text(f).strip() if f.is_file() else None


def state_file(args) -> Path:
    return Path(args.state) if args.state else dev_path("evidence", ".sktr-rec.json")


def connect(args) -> Obs:
    check_local(args.host)
    return Obs(args.host, args.port, password(args))


def cmd_start(args) -> int:
    import re
    for v in (args.id, args.name):
        if not re.match(r"^[A-Za-z0-9][A-Za-z0-9_.-]*$", v):
            die("bad name part %r" % v)
    root = Path(args.out_root) if args.out_root else dev_path("evidence")
    folder = root / args.epoch / (("build-%s" % args.build) if args.build else "")
    target = folder / ("%s-%s.mkv" % (args.id, args.name))
    guard_write(target)
    guard_write(state_file(args))  # refuse every write target before OBS is contacted
    obs = connect(args)
    try:
        obs.request("StartRecord")
    finally:
        obs.close()
    sf = state_file(args)
    guard_write(sf)
    sf.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(sf, json.dumps({"target": str(target), "started": time.time()}) + "\n")
    print("REC START %s" % target)
    return 0


def cmd_stop(args) -> int:
    obs = connect(args)
    try:
        out = obs.request("StopRecord").get("outputPath")
    finally:
        obs.close()
    sf = state_file(args)
    if not out:
        die("OBS returned no output path", 1)
    if not sf.is_file():
        print("REC STOP %s (no start record; file left where OBS wrote it)" % out)
        return 0
    target = Path(json.loads(read_text(sf))["target"])
    target = unique_path(target)
    guard_write(target)
    target.parent.mkdir(parents=True, exist_ok=True)
    for _ in range(20):  # OBS may still be closing the file
        try:
            shutil.move(out, str(target))
            break
        except PermissionError:
            time.sleep(0.5)
    else:
        die("could not move %s" % out, 1)
    sf.unlink()
    print("REC STOP %s sha256=%s" % (target, sha256_file(target)))
    return 0


def cmd_status(args) -> int:
    obs = connect(args)
    try:
        st = obs.request("GetRecordStatus")
    finally:
        obs.close()
    print("REC STATUS active=%s duration_ms=%s" % (st.get("outputActive"), st.get("outputDuration")))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_rec.py")
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--host", default="127.0.0.1")
    common.add_argument("--port", type=int, default=4455)
    common.add_argument("--password-file")
    common.add_argument("--state", help="default E:\\SkipTracerDev\\evidence\\.sktr-rec.json")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("start", parents=[common]); p.add_argument("id"); p.add_argument("name")
    p.add_argument("--epoch", required=True); p.add_argument("--build"); p.add_argument("--out-root"); p.set_defaults(fn=cmd_start)
    p = sub.add_parser("stop", parents=[common]); p.set_defaults(fn=cmd_stop)
    p = sub.add_parser("status", parents=[common]); p.set_defaults(fn=cmd_status)
    args = ap.parse_args(argv)
    try:
        return args.fn(args)
    except LocalOnlyError as exc:
        print(str(exc), file=sys.stderr)
        return 4
    except SafetyError:
        raise  # entry() reports it with exit 9; never mistaken for an OBS error
    except (OSError, ConnectionError, RuntimeError) as exc:
        print("OBS: %s" % exc, file=sys.stderr)
        return 1


def entry(argv=None) -> int:
    try:
        return main(argv)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(entry())
