#!/usr/bin/env python3
"""POSITIVE CONTROL for leaf-wp-037.1:G27 (never run): POSIX-only code the portability scan must flag."""
import fcntl
import os
from pathlib import Path

pid = os.fork()
log = open("/tmp/sktr.log")
text = Path("x.txt").read_text()
