"""Fake SF1Edit for leaf-wp-037.1:G7 and the harvest fixtures (cloud; on bor via run-ps1-fixtures.ps1).
sktr_xedit.py runs a --sf1edit path that ends in .py with its own interpreter (documented test hook).
Writes <this folder>/SkTr-reports/<script stem>.txt from FAKE_XEDIT_REPORT (a file to copy) or a default
good report. If FAKE_XEDIT_OVERWRITE names a folder, it also writes SkipTracer.esm there, as xEdit does when
a script changes a plugin and the program closes normally (the failure G7 must catch)."""
import os
import shutil
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
args = sys.argv[1:]
script = next((a.split(":", 1)[1] for a in args if a.lower().startswith("-script:")), None)
for need in ("-autoload", "-autoexit"):
    if need not in args:
        print("fake SF1Edit: missing " + need, file=sys.stderr)
        sys.exit(1)
if not script or not any(a.startswith("-D:") for a in args) or not any(a.startswith("-P:") for a in args):
    print("fake SF1Edit: missing -script:, -D: or -P:", file=sys.stderr)
    sys.exit(1)
if not (here / "Edit Scripts" / script).is_file():
    print("fake SF1Edit: script not copied to Edit Scripts", file=sys.stderr)
    sys.exit(1)
reports = here / "SkTr-reports"
reports.mkdir(exist_ok=True)
out = reports / (Path(script).stem + ".txt")
src = os.environ.get("FAKE_XEDIT_REPORT")
if src:
    shutil.copyfile(src, out)
else:
    out.write_text("FILE=SkipTracer.esm MASTERS=Starfield.esm,SFBGS003.esm MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 "
                   "DELETED=0 HITME=0 ERRORS=0 SKIPPED_SIGS=GPOF,GPOG,RELA,TMLM RECORDS=12 SLOT=FD01 OUTOFRANGE=0 "
                   "FLAGS=0x00000401 SIGCOUNTS=GLOB:2;QUST:10\nSKTR_REPORT_END files=1\n", encoding="utf-8")
ow = os.environ.get("FAKE_XEDIT_OVERWRITE")
if ow:
    Path(ow).mkdir(parents=True, exist_ok=True)
    (Path(ow) / "SkipTracer.esm").write_bytes(b"TES4 fake auto-saved plugin")
sys.exit(0)
