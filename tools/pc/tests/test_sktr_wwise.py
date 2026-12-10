"""sktr_wwise.py with the fake WwiseConsole of fakes141/ (WP-141 leaf 141.2). The WAV/WEM header reader, the
.wsources list, the output check and the name map are the real code; WwiseConsole is a fake (P7 ran the real one)."""
import struct
import unittest
from pathlib import Path

from _helpers import TempDir, env, read, run_main
import sktr_wwise

HERE = Path(__file__).resolve().parent
FAKE = str(HERE / "fakes141" / "fake_wwiseconsole.py")


def wav(path, rate=44100, ch=1, bits=16, frames=4410, tag=1):
    data = b"\x00\x01" * frames * ch
    fmt = struct.pack("<HHIIHH", tag, ch, rate, rate * ch * bits // 8, ch * bits // 8, bits)
    body = b"WAVE" + b"fmt " + struct.pack("<I", 16) + fmt + b"data" + struct.pack("<I", len(data)) + data
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_bytes(b"RIFF" + struct.pack("<I", len(body)) + body)
    return Path(path)


def setup(d, n=3):
    wd = Path(d) / "wav"
    for i in range(n):
        wav(wd / ("line%02d.wav" % i))
    proj = Path(d) / "proj" / "Starfield.wproj"
    proj.parent.mkdir(parents=True)
    proj.write_text("<WwiseDocument/>", encoding="utf-8")
    return wd, proj


def convert(d, wd, proj, *extra, **e):
    args = ["convert", "--wav-dir", str(wd), "--out", str(Path(d) / "out"), "--project", str(proj),
            "--wwise-console", FAKE, "--timeout", "60"] + list(extra)
    with env(**e):
        return run_main(sktr_wwise.main, args)


class ConvertTests(unittest.TestCase):
    def test_convert_ok_manifest_and_wsources(self):
        with TempDir() as d:
            wd, proj = setup(d)
            code, out, err = convert(d, wd, proj)
            self.assertEqual(code, 0, out + err)
            self.assertIn("WWISE OK converted=3", out)
            self.assertIn("convert-external-source", out)
            self.assertIn("--no-wwise-dat", out)
            ws = read(Path(d) / "out" / "sources.wsources")
            self.assertIn("\r\n", ws)
            self.assertEqual(ws.count("<Source Path="), 3)
            self.assertIn('Conversion="VOC_VoiceCompressionTest_D_Vorbis_01"', ws)
            man = read(Path(d) / "out" / "wem-manifest.txt")
            self.assertIn("COUNT=3", man)
            self.assertRegex(man, r"line00\.wem  \d+  [0-9a-f]{64}  tag=0xFFFF ch=1 rate=44100 dur_s=6\.009")

    def test_dropped_file_is_exit_8(self):
        with TempDir() as d:
            wd, proj = setup(d)
            code, out, err = convert(d, wd, proj, SKTR_FAKE_WWISE_DROP="1")
            self.assertEqual(code, 8)
            self.assertIn("BAD COUNT 2 .wem for 3 input(s)", out)
            self.assertIn("BAD MISSING line02.wem", out)

    def test_wrong_rate_and_channels_are_exit_8(self):
        for knob, val, word in (("SKTR_FAKE_WWISE_RATE", "48000", "rate=48000"), ("SKTR_FAKE_WWISE_CHANNELS", "2", "ch=2")):
            with TempDir() as d:
                wd, proj = setup(d)
                code, out, err = convert(d, wd, proj, **{knob: val})
                self.assertEqual(code, 8, knob)
                self.assertIn(word, out)

    def test_console_failure_is_exit_5(self):
        with TempDir() as d:
            wd, proj = setup(d)
            code, out, err = convert(d, wd, proj, SKTR_FAKE_WWISE_EXIT="3")
            self.assertEqual(code, 5)
            self.assertIn("EXIT=3", read(Path(d) / "out" / "wwiseconsole.log"))

    def test_no_wav_and_non_pcm_refused(self):
        with TempDir() as d:
            (Path(d) / "empty").mkdir()
            self.assertEqual(convert(d, Path(d) / "empty", Path(d) / "p.wproj")[0], 3)
            wd, proj = setup(d, 1)
            wav(wd / "float.wav", tag=3, bits=32)
            code, out, err = convert(d, wd, proj)
            self.assertEqual(code, 3)
            self.assertIn("float.wav", err)

    def test_out_with_old_wem_refused(self):
        with TempDir() as d:
            wd, proj = setup(d)
            self.assertEqual(convert(d, wd, proj)[0], 0)
            self.assertNotEqual(convert(d, wd, proj)[0], 0)

    def test_name_map_copies_to_info_names(self):
        with TempDir() as d:
            wd, proj = setup(d, 2)
            m = Path(d) / "map.csv"
            m.write_text("wav_stem,target_file\nline00,0031bbe8.wem\nline01,0031bbe9.wem\n", encoding="utf-8")
            dest = Path(d) / "dest"
            code, out, err = convert(d, wd, proj, "--name-map", str(m), "--dest", str(dest))
            self.assertEqual(code, 0, out + err)
            self.assertEqual(sorted(p.name for p in dest.iterdir()), ["0031bbe8.wem", "0031bbe9.wem"])

    def test_name_map_bad_target_refused(self):
        with TempDir() as d:
            wd, proj = setup(d, 1)
            m = Path(d) / "map.csv"
            m.write_text("line00,..\\up.wem\n", encoding="utf-8")
            code, out, err = convert(d, wd, proj, "--name-map", str(m), "--dest", str(Path(d) / "dest"))
            self.assertEqual(code, 8)


class InfoCheckTests(unittest.TestCase):
    def test_info_on_wav(self):
        with TempDir() as d:
            w = wav(Path(d) / "a.wav", frames=44100)
            code, out, err = run_main(sktr_wwise.main, ["info", str(w)])
            self.assertEqual(code, 0)
            self.assertIn("tag=0x0001 ch=1 rate=44100 bits=16", out)
            self.assertIn("dur_s=1.0", out)

    def test_check_flags_non_vorbis(self):
        with TempDir() as d:
            wav(Path(d) / "x.wem")
            code, out, err = run_main(sktr_wwise.main, ["check", d.as_posix(), "--expect", "1"])
            self.assertEqual(code, 8)
            self.assertIn("BAD FORMAT x.wem", out)

    def test_wsources_escapes_names(self):
        t = sktr_wwise.wsources(Path("."), [Path('a"b&c.wav')], "C")
        self.assertIn('Path="a&quot;b&amp;c.wav"', t)


if __name__ == "__main__":
    unittest.main()
