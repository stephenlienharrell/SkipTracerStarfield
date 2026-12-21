"""Cloud unit tests of the pure parts of wp017_runs.py (no game, no MO2, no Windows paths)."""
import hashlib
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp017_runs as w  # noqa: E402


def opts(args, flag):
    return [args[i + 1] for i, x in enumerate(args) if x == flag]


class Sessions(unittest.TestCase):
    def test_s1_and_s3_use_both_load_orders(self):
        s1 = w.game_args("s1", Path("o"), "SkTr-dev")
        s3 = w.game_args("s3", Path("o"), "SkTr-dev")
        self.assertEqual(opts(s1, "--plugin"), ["SkTr_Proto_WP017.esm", "SkTr_Proto_WP017b.esm"])
        self.assertEqual(opts(s3, "--plugin"), ["SkTr_Proto_WP017b.esm", "SkTr_Proto_WP017.esm"])
        self.assertEqual(opts(s1, "--mod"), ["SkTr-Proto017"])
        self.assertEqual(opts(s1, "--bat-line"), ["coc SFBGS003TrackersAllianceHQ"])

    def test_s2_loads_the_save_the_harness_writes_in_the_same_order(self):
        s2 = w.game_args("s2", Path("o"), "SkTr-dev")
        self.assertEqual(opts(s2, "--bat-line"), ["load " + w.SAVE_NAME])
        self.assertEqual(opts(s2, "--plugin"), opts(w.game_args("s1", Path("o"), "SkTr-dev"), "--plugin"))
        spec = (w.HERE / "proto" / "records" / "proto017.yaml").read_text(encoding="utf-8")
        self.assertIn("{name: SaveName, type: string, value: %s}" % w.SAVE_NAME, spec)

    def test_user_log_done_and_shots_match_the_harness(self):
        psc = w.HARNESS_PSC.read_text(encoding="utf-8")
        spec = (w.HERE / "proto" / "records" / "proto017.yaml").read_text(encoding="utf-8")
        self.assertIn("{name: LogName, type: string, value: %s}" % w.USER_LOG, spec)
        self.assertIn('"SKTR|DONE|P017|phase=fresh', psc)
        self.assertTrue(re.search(w.DONE_RE, "[t] SKTR|DONE|P017|phase=loaded cycles=4"))
        for s in w.SHOTS:
            self.assertIn('"%s"' % s, psc)
        self.assertNotIn("FAIL", psc)

    def test_every_session_has_logging_and_a_timeout(self):
        for s in w.SESSIONS:
            a = w.game_args(s, Path("o"), "P")
            self.assertIn("Papyrus:bEnableLogging=1", a)
            self.assertEqual(a[a.index("--user-log") + 1], "SkTr_Proto017")
            self.assertGreaterEqual(int(a[a.index("--timeout") + 1]), 900)


class Build(unittest.TestCase):
    def test_build_is_frozen_with_game_data(self):
        cmd = w.records_cmd("a", Path("o"), "D")
        self.assertIn("--frozen", cmd)
        self.assertEqual(cmd[cmd.index("--data") + 1], "D")
        self.assertTrue(cmd[cmd.index("--config") + 1].endswith("records.config.json"))
        self.assertNotIn("--data", w.records_cmd("b", Path("o")))  # default: SKTR_GAME_DATA or the config's bor path

    def test_compile_never_release(self):
        args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, Path("o"), [Path("a"), Path("b")])
        joined = " ".join(args).lower()
        self.assertNotIn("-release", joined)
        self.assertNotIn("-final", joined)
        self.assertEqual(args[0], "SkTr_Proto017.psc")

    def test_configs_name_the_plugins_and_the_block(self):
        for k, cfg in w.PROTO.items():
            c = json.loads(cfg.read_text(encoding="utf-8"))
            self.assertEqual(c["esm"], w.PLUGINS[k])
            self.assertEqual((c["firstFormId"], c["lastFormId"]), ("001300", "0013FF"))
            self.assertEqual(list(c["allowedMasters"]), ["Starfield.esm", "SFBGS003.esm"])


class Pure(unittest.TestCase):
    def test_listed_protos(self):
        self.assertEqual(w.listed_protos(["*Starfield.esm", "*SkTr_Proto_WP017.esm", "sktr_proto_wp017b.esm", "Other.esm"]),
                         ["SkTr_Proto_WP017.esm", "sktr_proto_wp017b.esm"])
        self.assertEqual(w.listed_protos(["*SkipTracer.esm"]), [])

    def test_new_shots_once_in_order(self):
        text = "x SKTR|SHOT|poster_front\ny SKTR|SHOT|poster_back\nz SKTR|SHOT|poster_front\n"
        self.assertEqual(w.new_shots(text, set()), ["poster_front", "poster_back"])
        self.assertEqual(w.new_shots(text, {"poster_front"}), ["poster_back"])

    def test_g35_table_and_lf_hash(self):
        rows = w.g35_table(w.G35_DOC.read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(rows), 5)
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "Scripts" / "Source" / "SFBGS003" / "X.psc"
            p.parent.mkdir(parents=True)
            p.write_bytes(b"a\r\nb\r\n")
            self.assertEqual(w.sha256_lf(p), hashlib.sha256(b"a\nb\n").hexdigest())
            self.assertEqual(w.find_source([str(Path(d) / "Scripts" / "Source")], "SFBGS003/X.psc"), p)
            self.assertEqual(w.find_source([d], "SFBGS003/X.psc"), p)  # by name
            self.assertIsNone(w.find_source([d], "Y.psc"))

    def test_redact(self):
        t = w.redact("C:\\Users\\" + "Someone\\Documents and C:/Users/USER/x")
        self.assertNotIn("Someone", t)
        self.assertIn("C:\\Users\\USER\\Documents", t)


if __name__ == "__main__":
    unittest.main()
