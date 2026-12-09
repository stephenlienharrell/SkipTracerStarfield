import unittest

from _helpers import TempDir, run_main, write
import sktr_owned


class OwnedTests(unittest.TestCase):
    def test_presence_and_enabled(self):
        with TempDir() as d:
            prof, data, mods, docs = d / "prof", d / "Data", d / "mods", d / "docs"
            write(prof / "plugins.txt", "# comment\n*Starfield.esm\n*sfta01.esm\nsfta02.esm\n*ShatteredSpace.esm\n*sfta03.esm\n", crlf=True)
            write(prof / "modlist.txt", "+Owned-Creations-20261209\n-Disabled\n", crlf=True)
            (data).mkdir()
            write(data / "ShatteredSpace.esm", "x")
            write(mods / "Owned-Creations-20261209" / "SFTA01.esm", "x")
            write(mods / "Disabled" / "sfta03.esm", "x")
            write(docs / "sfta02.esm", "x")
            args = ["--profile-dir", str(prof), "--data", str(data), "--mods", str(mods), "--creations", str(docs)]
            code, out, _ = run_main(sktr_owned.main, args)
            self.assertEqual(code, 0)
            self.assertIn("OWNED compat_sfta01=1 compat_sfta02=0 compat_sfta03=0 compat_sfta04=0 compat_sfta05=0 compat_sfta06=0 compat_ss=1", out)
            log = write(d / "p.log", "[12/09/2026 - 10:00:00PM] Papyrus log opened\n"
                        "[12/09/2026 - 10:00:01PM] SKTR|STATE|BEGIN|id=1\n"
                        + "".join("[12/09/2026 - 10:00:01PM] SKTR|STATE|compat_sfta%02d=%s\n" % (i, "1" if i == 1 else "0") for i in range(1, 7))
                        + "[12/09/2026 - 10:00:01PM] SKTR|STATE|compat_ss=0\n"
                        "[12/09/2026 - 10:00:01PM] SKTR|STATE|END|id=1|lines=7\n")
            code, out, _ = run_main(sktr_owned.main, args + ["--compare-dump", "--log", str(log)])
            self.assertEqual(code, 1)
            self.assertIn("DIFF compat_ss file=1 dump=0", out)


if __name__ == "__main__":
    unittest.main()
