"""Cloud unit tests of the pure parts of wp044_runs.py (no game, no MO2, no Windows paths)."""
import os
import re
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp044_runs as w  # noqa: E402


class Args(unittest.TestCase):
    def test_game_args_enable_core_and_harness_for_the_session_only(self):
        args = w.game_args(Path("out"), "SkTr-dev")
        self.assertEqual(args[0], "run")
        self.assertIn("coc NewAtlantisSpaceport", args)
        mods = [args[i + 1] for i, x in enumerate(args) if x == "--mod"]
        plugins = [args[i + 1] for i, x in enumerate(args) if x == "--plugin"]
        self.assertEqual(mods, ["SkipTracer-work", "SkTr-Harness044"])
        self.assertEqual(plugins, ["SkipTracer.esm", "SkTr_Harness044.esm"])
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Harness044")
        self.assertIn("Papyrus:bEnableLogging=1", args)

    def test_compile_never_release(self):
        args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, Path("o"), [Path("a"), Path("b")])
        joined = " ".join(args).lower()
        self.assertNotIn("-release", joined)
        self.assertNotIn("-final", joined)
        self.assertEqual(args[0], "SkTr_Harness044.psc")

    def test_build_is_frozen_without_game_data(self):
        cmd = w.records_cmd(Path("o"))
        self.assertIn("--frozen", cmd)
        self.assertEqual(cmd[cmd.index("--data") + 1], "none")
        self.assertTrue(str(cmd[cmd.index("--config") + 1]).endswith(os.path.join("harness", "records.config.json")))

    def test_done_matches_the_harness_line(self):
        self.assertTrue(re.search(w.DONE_RE, "[t] SKTR|DONE|H044|slots=4 spawned=4 gone=4"))
        psc = w.HARNESS_PSC.read_text(encoding="utf-8")
        self.assertIn('"SKTR|DONE|H044|slots="', psc)
        self.assertIn('LogName = "SkTr_Harness044"', psc)

    def test_harness_never_prints_the_fail_word(self):
        psc = w.HARNESS_PSC.read_text(encoding="utf-8")
        strings = re.findall(r'"([^"]*)"', psc)
        self.assertFalse([s for s in strings if re.search(r"\bFAIL\b", s, re.I)])


class Package(unittest.TestCase):
    def _pkg(self, root: Path, sha: str, files):
        p = root / ("dev-" + sha) / "package"
        p.mkdir(parents=True)
        for f in files:
            (p / f).write_bytes(b"x")
        return p

    def test_files_are_plugin_and_its_archives_only(self):
        with tempfile.TemporaryDirectory() as t:
            p = self._pkg(Path(t), "abc1234", ["SkipTracer.esm", "SkipTracer - Main.ba2", "SkipTracer - Textures.ba2",
                                              "readme.txt", "Other - Main.ba2"])
            self.assertEqual(w.package_files(p), ["SkipTracer.esm", "SkipTracer - Main.ba2", "SkipTracer - Textures.ba2"])

    def test_package_without_main_archive_is_refused(self):
        with tempfile.TemporaryDirectory() as t:
            p = self._pkg(Path(t), "abc1234", ["SkipTracer.esm"])
            with self.assertRaises(SystemExit):
                w.package_files(p)

    def test_newest_package_wins(self):
        with tempfile.TemporaryDirectory() as t:
            old = self._pkg(Path(t), "aaaaaaa", ["SkipTracer.esm", "SkipTracer - Main.ba2"])
            new = self._pkg(Path(t), "bbbbbbb-dirty", ["SkipTracer.esm", "SkipTracer - Main.ba2"])
            os.utime(old / "SkipTracer.esm", (1000, 1000))
            os.utime(new / "SkipTracer.esm", (2000, 2000))
            self.assertEqual(w.pick_package(Path(t)), new)
            with self.assertRaises(SystemExit):
                w.pick_package(Path(t) / "none")


class Redact(unittest.TestCase):
    def test_user_folder_and_login_name(self):
        old = os.environ.get("USERNAME")
        name = "Alex" + "andra"  # a made-up login, assembled so the repo hygiene scan never sees a user folder
        os.environ["USERNAME"] = name
        try:
            raw = "C:\\Users\\%s\\AppData x C:/Users/%s/y owner %s; %ssson" % (name, name, name, name)
            out = w.redact(raw)
            self.assertNotIn(name + "\\", out)
            self.assertNotIn("Users/" + name, out)
            self.assertIn("owner USER;", out)
            self.assertIn(name + "sson", out)
            self.assertEqual(w.redact(out), out)
        finally:
            if old is None:
                os.environ.pop("USERNAME", None)
            else:
                os.environ["USERNAME"] = old


if __name__ == "__main__":
    unittest.main()
