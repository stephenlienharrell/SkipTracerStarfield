import json
import os
import socket
import unittest
from unittest import mock

from _helpers import TempDir, env, run_main
from fake_obs import FakeObs
import sktr_rec


class RecTests(unittest.TestCase):
    def test_refuses_other_hosts_before_any_socket(self):
        for host in ("example.com", "10.0.0.5", "192.168.1.2", "0.0.0.0", "obs.local"):
            with self.subTest(host=host), mock.patch.object(socket, "socket", side_effect=AssertionError("socket opened")):
                code, out, err = run_main(sktr_rec.main, ["status", "--host", host])
                self.assertEqual(code, 4)
                self.assertIn("refused", err)

    def test_forbidden_target_refused_before_obs(self):
        bad = r"E:\Wabbajack\My Starfield List\_project\evidence"  # sktr-guard: refusal test input
        with mock.patch.object(socket, "socket", side_effect=AssertionError("socket opened")):
            code, out, err = run_main(sktr_rec.entry, ["start", "E1-F07", "capture", "--epoch", "E1", "--out-root", bad])
        self.assertEqual(code, 9)
        self.assertIn("Wabbajack tree", err)  # sktr-guard: refusal test check

    def test_start_stop_with_password(self):
        with TempDir() as d, FakeObs(password="pw", output_dir=d / "obs") as obs:
            with env(SKTR_OBS_PASSWORD="pw"):
                args = ["--port", str(obs.port), "--state", str(d / "state.json")]
                code, out, err = run_main(sktr_rec.main, ["start", "E1-F07", "capture", "--epoch", "E1",
                                                          "--out-root", str(d / "evidence")] + args)
                self.assertEqual(code, 0, err)
                code, out, err = run_main(sktr_rec.main, ["status"] + args)
                self.assertIn("active=True", out)
                code, out, err = run_main(sktr_rec.main, ["stop"] + args)
                self.assertEqual(code, 0, err)
                target = d / "evidence" / "E1" / "E1-F07-capture.mkv"
                self.assertTrue(target.is_file())
                self.assertIn("sha256=", out)
                self.assertEqual(obs.requests, ["StartRecord", "GetRecordStatus", "StopRecord"])

    def test_wrong_password(self):
        with TempDir() as d, FakeObs(password="pw", output_dir=d) as obs:
            with env(SKTR_OBS_PASSWORD="nope"):
                code, out, err = run_main(sktr_rec.main, ["status", "--port", str(obs.port)])
                self.assertEqual(code, 1)


if __name__ == "__main__":
    unittest.main()
