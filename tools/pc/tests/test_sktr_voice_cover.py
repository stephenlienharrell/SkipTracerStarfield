import json
import os
import shutil
import unittest

from _helpers import FIX, TempDir, read, run_main
import sktr_voice_cover as v

VF = FIX / "voice"


def assets(d):
    for row in v.read_manifest(VF / "manifest.csv"):
        wav, lip = d / row["wav"], d / row["lip"]
        wav.parent.mkdir(parents=True, exist_ok=True)
        lip.parent.mkdir(parents=True, exist_ok=True)
        wav.write_bytes(b"RIFF")
        os.utime(wav, (1_000_000, 1_000_000))
        if row["line_id"] != "MER-d1":
            lip.write_bytes(b"lip")
            t = 900_000 if row["line_id"] == "MER-a5" else 1_100_000
            os.utime(lip, (t, t))


class VoiceCoverTests(unittest.TestCase):
    def test_fired_only_from_say_and_scene(self):
        exp = json.loads(read(VF / "expected.json"))
        rows = v.read_manifest(VF / "manifest.csv")
        import sktr_log
        fired = v.fired_from_log(sktr_log.read_entries(VF / "session.log"), rows)
        self.assertEqual(fired, exp["fired"])

    def test_cli_and_lips(self):
        exp = json.loads(read(VF / "expected.json"))
        with TempDir() as d:
            assets(d)
            code, out, _ = run_main(v.main, ["--manifest", str(VF / "manifest.csv"), "--log", str(VF / "session.log"),
                                             "--asset-root", str(d), "--out", str(d / "cover.csv"), "--require-all"])
            self.assertEqual(code, 1)
            self.assertIn("VOICE-COVER voiced=7 fired=3 not_fired=4 lip_problems=2", out)
            csv_text = read(d / "cover.csv")
            for lid, status in exp["lip"].items():
                self.assertIn("%s," % lid, csv_text)
                self.assertRegex(csv_text, r"%s,[a-z]+,[^,\n]*,%s" % (lid, status))

    def test_missing_line_id_column(self):
        with TempDir() as d:
            (d / "m.csv").write_text("id_x,wav\n", encoding="utf-8")
            code, out, err = run_main(v.main, ["--manifest", str(d / "m.csv"), "--log", str(VF / "session.log")])
            self.assertEqual(code, 2)


if __name__ == "__main__":
    unittest.main()
