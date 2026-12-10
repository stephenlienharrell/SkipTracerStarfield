# CK launch through MO2 (WP-002, plan/03 3.3), recorded 2026-12-09T10:15:53.9489413-06:00
Result: **the Creation Kit starts through the dev MO2 and loads Starfield.esm + SFBGS003.esm.**
- MO2 2.5.2 portable, profile SkTr-ck, executable "Creation Kit (dev)" = Stock Game\ckpe_loader.exe, steamAppID 2722710. Started with `ModOrganizer.exe -p SkTr-ck "moshortcut://:Creation Kit (dev)"`.
- Process: E:\SkipTracerDev\Stock Game\CreationKit.exe, title "Starfield Creation Kit 64-bit [Branch: Main, Version: 1.16.244.0]".
- File > Data: only the dev copy's masters listed (Owned-Creations disabled in SkTr-ck); ticked Starfield.esm and SFBGS003.esm, OK; status bar "Done" after about 1 minute; 16 GB working set.
- Stock Game\EditorDataFilesLoaded.txt: `000 (00XXXXXX) Starfield.esm`, `001 (FD00XXXX) SFBGS003.esm` (SFBGS003 loads as a medium master in slot FD00).
- EditorWarnings.txt head: Havok hkCompatFormats.dll missing (versioning only), "Missing AssetDB checkpoint file", shader pipeline library out of date. None blocked the load.
- Files the CK wrote into the dev copy root (not MO2 overwrite): CreationKitPrefs.ini, EditorStartUpTimes.txt, EditorWarnings.txt, EditorDataFilesLoaded.txt. These are CK logs/prefs, added to the written-exception list.
- CKPE: the "Creation Kit (dev)" entry starts ckpe_loader.exe, but CKPE.dll was NOT in the CK's module list (only C:\WINDOWS\SYSTEM32\WINHTTP.dll), and no ckpe.log was written. See ckpe.md.
- Community warning ("do not launch the CK from MO2"): not borne out for start + load. The save/compile half is FH-2 (ck-paths.md).
