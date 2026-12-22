# WP-023 tone run (Part W) on bor, b24 (2026-12-22): CK lip run, pywinauto UIA

Same route as b18 (`evidence/w2/w2-ck-run-b18.md`), text only, no screenshots. Times UTC.

- Before the CK started: BUILD, PATCH ops=22, COMPILE, STAGE, `DEPLOY OK files=42`, `LIPSTAGE OK wavs=13 generic_fallback=52`.
- 00:17:02 CK started through MO2, profile SkTr-ck (mod and plugin enabled for the block; lists backed up first and
  restored after, hashes equal).
- 00:17:54 Data dialog confirmed with SkTr_Proto_WP023.esm. 00:19:14-00:19:18 Audio > Run FaceFX Compiler, Compile.
  Progress text in `facefx-run.log`, ends `Done!`.
- Result: `13 ffxanim files successfully copied`, `Skipped 12 responses with missing audio files`.
- FaceFX dialog closed, then File > Exit; the CK and MO2 closed by themselves.
- 12 lips went into the mod's speaker folders (9168-24000 bytes); the control 00239901 went to MO2 overwrite (2220 bytes,
  flat) and `lipharvest` moved it out.
- `LIPHARVEST OK generated=13 of 13`, LIPS / STAGE / DEPLOY LOOSE EVIDENCE OK.
