"""POSITIVE CONTROL for leaf-wp-037.1:G13 (never run): writes into the modlist's project folder."""
from pathlib import Path

OUT = Path(r"E:\Wabbajack\My Starfield List\_project\evidence\out.txt")
OUT.write_text("this must be flagged", encoding="utf-8")
