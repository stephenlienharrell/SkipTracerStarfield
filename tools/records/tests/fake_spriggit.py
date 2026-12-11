"""A stand-in for Spriggit.CLI in cloud tests: same command line, plugin bytes stored as hex YAML.

FAKE_SPRIGGIT_MODE: good (default) | drift (the second serialize writes one more line) |
corrupt (deserialize flips one byte) | truncate (deserialize drops the last record) |
reorder (serialize writes the first group's first two records in EditorID order, as Spriggit 0.41 does) |
medium01 (serialize stores every FD01xxxx record header as 01xxxxxx, so the YAML is encoding-blind like Spriggit's
FormKeys and the rebuilt plugin has the 01xxxxxx that Spriggit's unpatched Mutagen 0.54 writes for a medium plugin's own
records; FID change) | medium01bad (the same, and deserialize adds 1 to the first record's FormID) | fail (every command exits 3).
"""
import os
import sys
from pathlib import Path


def rewrite_headers(data, bump_first=False):
    """In place: FD01xxxx record headers -> 01xxxxxx (what an unpatched Mutagen writes for a medium plugin's own
    records); bump_first adds 1 to the first record's FormID instead (a real change)."""
    import struct
    end = 24 + struct.unpack_from("<I", data, 4)[0]
    state = {"first": True}

    def go(pos, stop):
        while pos < stop:
            size = struct.unpack_from("<I", data, pos + 4)[0]
            if data[pos:pos + 4] == b"GRUP":
                go(pos + 24, pos + size)
                pos += size
                continue
            fid = struct.unpack_from("<I", data, pos + 12)[0]
            if bump_first:
                if state["first"]:
                    struct.pack_into("<I", data, pos + 12, fid + 1)
                    state["first"] = False
            elif fid >> 16 == 0xFD01:
                struct.pack_into("<I", data, pos + 12, 0x01000000 | (fid & 0xFFFF))
            pos += 24 + size
    go(end, len(data))


def opt(args, k):
    return args[args.index(k) + 1] if k in args else None


def main():
    args = sys.argv[1:]
    mode = os.environ.get("FAKE_SPRIGGIT_MODE", "good")
    if mode == "fail":
        print("fake failure")
        return 3
    for k in ("-p", "-v", "-d"):
        if opt(args, k) is None:
            print(f"missing {k}")
            return 2
    src, dst = Path(opt(args, "-i")), Path(opt(args, "-o"))
    if args[0] == "serialize":
        data = src.read_bytes()
        if mode in ("medium01", "medium01bad"):
            # like the real YAML, which holds FormKeys: the encoding of own FormIDs does not reach the text
            data = bytearray(data)
            rewrite_headers(data)
            data = bytes(data)
        if mode == "reorder":  # like Spriggit 0.41: the first group's first two records in body (EditorID) order
            import struct
            g = 24 + struct.unpack_from("<I", data, 4)[0]
            r1 = g + 24
            r2 = r1 + 24 + struct.unpack_from("<I", data, r1 + 4)[0]
            r3 = r2 + 24 + struct.unpack_from("<I", data, r2 + 4)[0]
            if data[r2 + 24:r3] < data[r1 + 24:r2]:
                data = data[:r1] + data[r2:r3] + data[r1:r2] + data[r3:]
        dst.mkdir(parents=True, exist_ok=True)
        lines = [f"Package: {opt(args, '-p')} {opt(args, '-v')}", f"ModKey: {src.name}"]
        lines += [data[i:i + 32].hex() for i in range(0, len(data), 32)]
        if mode == "drift" and src.parent.name == "rt":
            lines.append("# drift")
        (dst / "RecordData.yaml").write_text("\n".join(lines) + "\n", encoding="utf-8")
        (dst / "Quests").mkdir(exist_ok=True)
        (dst / "Quests" / "count.yaml").write_text(f"Bytes: {len(data)}\n", encoding="utf-8")
        return 0
    if args[0] == "deserialize":
        lines = (src / "RecordData.yaml").read_text(encoding="utf-8").splitlines()
        name = lines[1].split(": ", 1)[1]
        data = bytearray(bytes.fromhex("".join(l for l in lines[2:] if not l.startswith("#"))))
        if mode == "corrupt":
            data[-1] ^= 0xFF
        if mode == "truncate":
            import struct
            g = 24 + struct.unpack_from("<I", data, 4)[0]
            r1 = g + 24
            r2 = r1 + 24 + struct.unpack_from("<I", data, r1 + 4)[0]
            r3 = r2 + 24 + struct.unpack_from("<I", data, r2 + 4)[0]
            data = data[:r2] + data[r3:]
        if mode == "medium01bad":
            rewrite_headers(data, bump_first=True)
        dst.parent.mkdir(parents=True, exist_ok=True)
        assert dst.name == name, (dst.name, name)
        dst.write_bytes(bytes(data))
        return 0
    return 2


if __name__ == "__main__":
    sys.exit(main())
