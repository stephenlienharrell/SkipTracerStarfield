# Night-run settings (MASTER-PLAN 1.2 N15), recorded 2026-12-09T09:57:08.6150625-06:00
| Setting | Before | Now | How |
|---|---|---|---|
| Sleep on AC |     Current AC Power Setting Index: 0x00000000     Current DC Power Setting Index: 0x000000b4 | never (0) | powercfg /change standby-timeout-ac 0 (no admin) |
| Display off on AC | (not recorded) | never (0) | powercfg /change monitor-timeout-ac 0 |
| Hibernate on AC | (not recorded) | never (0) | powercfg /change hibernate-timeout-ac 0 |
| Screensaver / lock on resume | Active=1 Secure= Timeout= | Active=0 Secure=0 | HKCU\Control Panel\Desktop (no admin) |
| Dynamic Lock | EnableGoodbye= | unchanged | not touched |
| Windows Update | not paused | paused to 2027-01-13 15:56Z (35 days) | admin\B1-admin-once.ps1, Stephen approved UAC (admin-run.txt) |
| Crash dumps | none | Starfield.exe + CreationKit.exe minidumps (DumpType 1, 10 each) to E:\SkipTracerDev\crashdumps | admin script (HKLM WER LocalDumps) |
| PresentMon without elevation | - | steph in Performance Log Users (effective after next sign-in) | admin script |
| Default audio output stays on | not checked yet | - | checked at the first audio self-test (WP-008) |
Power scheme: Power Scheme GUID: 6fecc5ae-f350-48a5-b669-b472cb895ccf  (Turbo)
