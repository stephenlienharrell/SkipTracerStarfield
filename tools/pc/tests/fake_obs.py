"""A fake obs-websocket v5 server for test_sktr_rec.py. It binds 127.0.0.1 only (the network gate checks this)."""
import base64
import hashlib
import json
import os
import socket
import struct
import threading
from pathlib import Path

GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


class FakeObs:
    def __init__(self, password=None, output_dir="."):
        self.password = password
        self.output_dir = Path(output_dir)
        self.requests = []
        self.active = False

    def __enter__(self):
        self.srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.srv.bind(("127.0.0.1", 0))
        self.srv.listen(5)
        self.port = self.srv.getsockname()[1]
        self.thread = threading.Thread(target=self._serve, daemon=True)
        self.thread.start()
        return self

    def __exit__(self, *exc):
        self.srv.close()

    def _serve(self):
        while True:
            try:
                conn, _ = self.srv.accept()
            except OSError:
                return
            threading.Thread(target=self._client, args=(conn,), daemon=True).start()

    @staticmethod
    def _recv_frame(conn):
        head = conn.recv(2)
        if len(head) < 2:
            return None, None
        op, n = head[0] & 0x0F, head[1] & 0x7F
        if n == 126:
            n = struct.unpack("!H", conn.recv(2))[0]
        elif n == 127:
            n = struct.unpack("!Q", conn.recv(8))[0]
        mask = conn.recv(4)
        data = b""
        while len(data) < n:
            data += conn.recv(n - len(data))
        return op, bytes(b ^ mask[i % 4] for i, b in enumerate(data))

    @staticmethod
    def _send(conn, obj):
        data = json.dumps(obj).encode()
        n = len(data)
        head = bytes([0x81]) + (bytes([n]) if n < 126 else bytes([126]) + struct.pack("!H", n))
        conn.sendall(head + data)

    def _client(self, conn):
        try:
            req = b""
            while b"\r\n\r\n" not in req:
                req += conn.recv(4096)
            key = next(l.split(":", 1)[1].strip() for l in req.decode().split("\r\n") if l.lower().startswith("sec-websocket-key"))
            accept = base64.b64encode(hashlib.sha1((key + GUID).encode()).digest()).decode()
            conn.sendall(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                          "Sec-WebSocket-Accept: %s\r\nSec-WebSocket-Protocol: obswebsocket.json\r\n\r\n" % accept).encode())
            hello = {"obsWebSocketVersion": "5.0.0", "rpcVersion": 1}
            salt, challenge = "c2FsdA==", "Y2hhbGxlbmdl"
            if self.password:
                hello["authentication"] = {"salt": salt, "challenge": challenge}
            self._send(conn, {"op": 0, "d": hello})
            op, data = self._recv_frame(conn)
            ident = json.loads(data)
            if self.password:
                secret = base64.b64encode(hashlib.sha256((self.password + salt).encode()).digest()).decode()
                want = base64.b64encode(hashlib.sha256((secret + challenge).encode()).digest()).decode()
                if ident["d"].get("authentication") != want:
                    conn.sendall(bytes([0x88, 0]))
                    return
            self._send(conn, {"op": 2, "d": {"negotiatedRpcVersion": 1}})
            while True:
                op, data = self._recv_frame(conn)
                if op is None or op == 0x8:
                    return
                msg = json.loads(data)["d"]
                rtype = msg["requestType"]
                self.requests.append(rtype)
                resp = {}
                if rtype == "StartRecord":
                    self.active = True
                elif rtype == "StopRecord":
                    self.active = False
                    self.output_dir.mkdir(parents=True, exist_ok=True)
                    out = self.output_dir / "2026-12-09 23-00-00.mkv"
                    out.write_bytes(os.urandom(64))
                    resp = {"outputPath": str(out)}
                elif rtype == "GetRecordStatus":
                    resp = {"outputActive": self.active, "outputDuration": 1234}
                self._send(conn, {"op": 7, "d": {"requestType": rtype, "requestId": msg["requestId"],
                                                 "requestStatus": {"result": True, "code": 100}, "responseData": resp}})
        finally:
            conn.close()
