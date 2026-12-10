"""Builds the sktr_game session-record fixtures (leaf-wp-141.2 G5, G6), Windows paths as on bor.
good/                        a correct session (check-game-session.mjs --records passes: RECORDS OK)
bad-restored-from-scratch/   restore_source is a scratch copy, as tools/pc/probe/launch-lib.ps1 did   -> E_NO_BACKUP
bad-restore-hash/            the restored ContentCatalog.txt hashes differently from before           -> E_CHANGED
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
LAD = r"C:\Users\USER\AppData\Local\Starfield"
BK = r"E:\SkipTracerBackup\localappdata-2026-12-11-0300Z"
H_BEFORE = "3696cf74a415a510c8dff735dec90fc76ebec298a5772909e89da1874799fb66"
H_AFTER = "9a740a65eb9d8224c51c2ca3cfd0599dc8b048b663ab37ae6ded6fe77d90e87d"
H_PC = "08249be67d0a7939782a5a7f17e4e6b6d4fdfa97475eaf213fc521c0e8299632"
H_PC2 = "731ec715803c2f91b89a800d0a6d6acbda6d316c009e5b95525f45ea634837c1"


def listing(root, when, rows):
    head = ["# format: sktr-listing v1", "# root: " + root, "# recorded_utc: " + when, "# hashes: yes", "# max_depth: 1", "# full: -", "# host: win32"]
    return "\n".join(head + ["\t".join(r) for r in rows]) + "\n"


def write(name, restore_source=BK + r"\ContentCatalog.txt", restored_hash=H_BEFORE):
    d = HERE / name
    d.mkdir(exist_ok=True)
    f = lambda n, s, h: ["F", n, s, "2026-12-11T02:00:00.000Z", h]  # noqa: E731
    (d / "localappdata-before.txt").write_text(listing(LAD, "2026-12-11T03:00:01.000Z", [f("ContentCatalog.txt", "5200", H_BEFORE), f("Pipeline.cache", "94523928", H_PC)]), encoding="utf-8")
    (d / "localappdata-backup.txt").write_text(listing(BK, "2026-12-11T03:00:03.000Z", [f("ContentCatalog.txt", "5200", H_BEFORE), f("Pipeline.cache", "94523928", H_PC), ["D", "profile-SkTr-dev", "-", "2026-12-11T03:00:02.000Z", "-"], f("session.txt", "50", "0" * 64)]), encoding="utf-8")
    (d / "localappdata-after.txt").write_text(listing(LAD, "2026-12-11T03:20:00.000Z", [f("ContentCatalog.txt", "5200", H_AFTER), f("Pipeline.cache", "94523999", H_PC2)]), encoding="utf-8")
    (d / "localappdata-restored.txt").write_text(listing(LAD, "2026-12-11T03:20:02.000Z", [f("ContentCatalog.txt", "5200", restored_hash), f("Pipeline.cache", "94523999", H_PC2)]), encoding="utf-8")
    (d / "localappdata-session.md").write_text("\n".join([
        "recorded_utc: 2026-12-11T03:20:03.000Z", "profile: SkTr-dev", "backup_dir: " + BK,
        "started_utc: 2026-12-11T03:00:05.000Z", "finished_utc: 2026-12-11T03:19:50.000Z", "restored_utc: 2026-12-11T03:20:01.000Z",
        "pipeline_cache: backed up, not restored, not compared (both installs rebuild it)",
        "restore_source: " + restore_source, "before_sha256: " + H_BEFORE, "restored_sha256: " + restored_hash,
        "run_id: E1-F02", "exit_reason: SELF", "what: fixture (leaf-wp-141.2)"]) + "\n", encoding="utf-8")


write("good")
write("bad-restored-from-scratch", restore_source=r"E:\SkipTracerDev\scratch\WP205\contentcatalog-E1-F02-before.txt")
write("bad-restore-hash", restored_hash=H_AFTER)
print("fixtures written")
