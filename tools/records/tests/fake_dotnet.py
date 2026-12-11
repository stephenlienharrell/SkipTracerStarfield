#!/usr/bin/env python3
"""A stand-in for `dotnet run --project SkTrRecords -- esm ...` in cloud tests of sktr_records.py esm (FID change).

It copies the file named by FAKE_ESM_SOURCE to --out and prints the C# writer's success line, so the test can feed the
Python side a correct or a broken .esm and see the byte-level re-encode check pass or fail."""
import os
import shutil
import sys


def main():
    args = sys.argv[1:]
    if "--" not in args:
        return 2
    rest = args[args.index("--") + 1:]
    if rest[:1] != ["esm"]:
        print("fake dotnet: only the esm command", file=sys.stderr)
        return 2
    out = rest[rest.index("--out") + 1]
    shutil.copyfile(os.environ["FAKE_ESM_SOURCE"], out)
    print(f"ESM OK {out} (fake)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
