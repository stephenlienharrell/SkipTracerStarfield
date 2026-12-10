"""WP-205 P9: dump the UI Automation control tree of a running app's top-level windows to text.

Read-only: walks the tree through UIA; sends no input, does not focus or move anything.
usage: python -I p9_uia_dump.py <process-name-substring> <out.txt> [depth]
"""
import sys
import time

from pywinauto import Desktop


def main() -> int:
    name, out = sys.argv[1].lower(), sys.argv[2]
    depth = int(sys.argv[3]) if len(sys.argv) > 3 else 8
    import psutil  # noqa: F401  (pywinauto dependency check)
    lines = []
    t0 = time.time()
    wins = []
    for w in Desktop(backend="uia").windows():
        try:
            pid = w.process_id()
            import psutil as ps
            pname = ps.Process(pid).name().lower()
        except Exception:
            continue
        if name in pname:
            wins.append((pid, pname, w))
    counts = {}
    for pid, pname, w in wins:
        lines.append(f"=== window pid={pid} process={pname} title={w.window_text()!r} class={w.class_name()!r}")

        def walk(e, d):
            if d > depth:
                return
            try:
                ei = e.element_info
                ct = ei.control_type
                counts[ct] = counts.get(ct, 0) + 1
                lines.append(f"{'  ' * d}{ct} name={ei.name!r} auto_id={ei.automation_id!r} class={ei.class_name!r}")
                for c in e.children():
                    walk(c, d + 1)
            except Exception as ex:  # a control that vanishes mid-walk
                lines.append(f"{'  ' * d}<error {type(ex).__name__}: {ex}>")

        walk(w, 0)
    lines.append(f"SUMMARY windows={len(wins)} seconds={time.time() - t0:.1f} control_types={sorted(counts.items())}")
    with open(out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(lines[-1])
    return 0 if wins else 1


if __name__ == "__main__":
    sys.exit(main())
