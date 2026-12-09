import json
import unittest

from _helpers import TempDir, run_main, tree, write
import sktr_common
import sktr_save


def S(*argv):
    return run_main(sktr_save.main, list(argv))


def make_dev(d):
    lib = d / "SaveLibrary"
    (lib / "NEW").mkdir(parents=True)
    (lib / "NEW" / "NEW.sfs").write_bytes(b"fake save NEW" * 100)
    meta = {"code": "NEW", "hash": sktr_common.sha256_file(lib / "NEW" / "NEW.sfs"), "made": "natural", "build_tag": "v0.0.1"}
    write(lib / "NEW" / "meta.json", json.dumps(meta))
    prof = d / "MO2" / "profiles" / "SkTr-dev"
    (prof / "saves").mkdir(parents=True)
    write(prof / "StarfieldCustom.ini", "[Papyrus]\nbEnableLogging=1\n", crlf=True)
    return lib, prof


class SaveTests(unittest.TestCase):
    def test_restore_ok_and_no_overwrite(self):
        with TempDir() as d:
            lib, prof = make_dev(d)
            code, out, err = S("restore", "NEW", "as", "E1-F02-NEW", "--dev-root", str(d), "--build", "v0.0.2")
            self.assertEqual(code, 0, err)
            self.assertTrue((prof / "saves" / "E1-F02-NEW.sfs").is_file())
            self.assertIn("CROSS-BUILD", out)
            code, out, err = S("restore", "NEW", "as", "E1-F02-NEW", "--dev-root", str(d))
            self.assertNotEqual(code, 0)

    def test_restore_refuses_library(self):
        with TempDir() as d:
            lib, _ = make_dev(d)
            before = tree(lib)
            for target in (lib, lib / "NEW", lib / "sub" / "deeper", d / "elsewhere" / "SaveLibrary" / "x"):
                with self.subTest(target=str(target)):
                    code, out, err = S("restore", "NEW", "as", "copy", "--dev-root", str(d), "--saves-dir", str(target))
                    self.assertEqual(code, 4, out + err)
                    self.assertIn("never a restore target", err)
            self.assertEqual(tree(lib), before)

    def test_backup_refuses_library_and_copies(self):
        with TempDir() as d:
            lib, prof = make_dev(d)
            (prof / "saves" / "a.sfs").write_bytes(b"a")
            code, out, err = S("backup", "--dev-root", str(d), "--backup-dir", str(lib / "bk"))
            self.assertEqual(code, 4)
            self.assertFalse((lib / "bk").exists())
            code, out, err = S("backup", "--dev-root", str(d), "--backup-dir", str(d / "backup" / "b1"))
            self.assertEqual(code, 0, err)
            self.assertTrue((d / "backup" / "b1" / "saves" / "a.sfs").is_file())
            self.assertTrue((d / "backup" / "b1" / "StarfieldCustom.ini").is_file())

    def test_hash_mismatch_refused(self):
        with TempDir() as d:
            lib, prof = make_dev(d)
            (lib / "NEW" / "NEW.sfs").write_bytes(b"tampered")
            code, out, err = S("restore", "NEW", "--dev-root", str(d))
            self.assertNotEqual(code, 0)
            self.assertEqual(list((prof / "saves").iterdir()), [])

    def test_size_list_index(self):
        with TempDir() as d:
            lib, prof = make_dev(d)
            for n, size in (("a", 100), ("b", 300), ("c", 200), ("v1", 50), ("v2", 70), ("v3", 60)):
                (prof / "saves" / (n + ".sfs")).write_bytes(b"x" * size)
            code, out, _ = S("size", "a", "b", "c", "--vanilla", "v1", "v2", "v3", "--dev-root", str(d))
            self.assertIn("median=200 vanilla_median=60 dev_minus_vanilla=140", out)
            code, out, _ = S("list", "--dev-root", str(d))
            self.assertIn("LIST library=1 profile_saves=6", out)
            code, out, _ = S("index", "--dev-root", str(d))
            self.assertEqual(code, 0, out)
            self.assertIn("| NEW | natural | v0.0.1 |", (lib / "index.md").read_text(encoding="utf-8"))
            (lib / "BROKEN").mkdir()
            code, out, _ = S("index", "--check", "--dev-root", str(d))
            self.assertEqual(code, 1)


if __name__ == "__main__":
    unittest.main()
