# WP-005 part for docs/save-rules.md: the rules of MASTER-PLAN §2.4 and §2.8 in detail

Drafted by the cloud prep (2026-12-09), adopted and updated by WP-005 (leaf-wp-005.1, 2026-12-10) for the orchestrator to merge into `docs/save-rules.md` (which WP-003 seeded). Each rule names its source and, where a scan can decide it, the lint that enforces it (`tools/gates/wp-005/lint-papyrus.mjs` now; WP-007 moves the rules into the build lint). [Src] read in a source, [Eng] Creation Engine behaviour from Fallout 4 / Skyrim, [Inf] inferred; each [Eng]/[Inf] item has the test that settles it.

## A. One bootstrap (P-12, E-01)

- **A1.** Only `SkTr_Core` acts at game start. The other ten §2.10 quests are start-game-enabled but inert: no work in any event until `SkTr:CoreQuest` calls their `Init()` in the fixed order Settings, Compat, Ledger, Memory, Roster, Sides, Director, Device, Alerts, Debug. Code: `SkTr:CoreQuest.ManagersInOrder()`; gates `check-bootstrap.mjs` (source, against the generator's plan) and `check-init-log.mjs --only order` (the in-game log).
- **A2.** One-time setup runs in `Event OnQuestInit()`, never in `OnInit` ("can run more than once per save", SFCP changelog [Src]). Lint PAP-ONINIT: no `Event OnInit` in any of our scripts.
- **A3.** Core retries on a short timer (5 s) until the player's home ship exists; an early `RegisterForRemoteEvent` can fail and is not retried by the engine (Community Patch issue 714 [Src]), so Core checks its `bool` result and retries on the same timer.
- **A4.** `OnPlayerLoadGame` is registered once, by Core, on the player (`RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame")`), and fanned out in the A1 order through `GameLoaded()`. No other script registers or handles it (G5). The same version check also runs when init completes, because the load event may not fire on the load that adds the plugin [Src: web-engine-facts §3, not found].
- **A5.** Every core quest is hidden: a start-game-enabled quest skips its start conditions and would show at once [Src: Venpi's notes]. The records carry no objectives, stages or journal text (`plugin/records/core.yaml`, `check-spec.mjs`); WP-005 manual gate: journal screenshot.
- **A6.** Exactly one `[Core] init <EditorID>` line per quest per save, after a new game, a mid-save install, five reloads, and quit and load (P-15). PC gate: `tools/gates/wp-005/check-init-log.mjs` on the Papyrus logs of each case (retail `[hh:mm:ss]` timestamps; case-insensitive, since the Papyrus string table folds the case of equal strings). The runs are text only (`tests/gates/WP-005/bor/wp005_runs.py`); every case is a fresh launch, so "five reloads" are five launches that each load the same save.

## B. Data versions and updates (P-10, P-13, RT-30)

- **B1.** `DataVersion` lives on `SkTr_Memory` (`SkTr:MemoryQuest`) beside the data it versions (P-10). 0 means never migrated. `SkTr:CoreQuest.DATA_VERSION` is the target; v1 has one empty step 0 -> 1.
- **B2.** Migration is stepwise: for each version v below the target, Core calls `Migrate(v)` on every system in the A1 order, then `SetDataVersion(v + 1)`, and logs `[Core] migrate v->v+1`. A step never skips.
- **B3.** A fix build that changes properties, structs, aliases or quest start flags raises `DataVersion` and adds the step (P-13). WP-059's update matrix turns each observed result into a rule here.
- **B4.** An alias added to a running quest in an update is filled by script in `Migrate()`, never by CK fill (P-10; [Eng]: added aliases do not fill until the quest restarts; WP-059 tests it).
- **B5.** Structs are append-only; never rename or retype a property, struct member or script ([Eng]: the save keeps values by name; struct-member addition mid-save has no Starfield source, web-engine-facts §1; WP-059 tests it).
- **B6.** `SkTr_Memory` has no aliases and is never stopped or restarted; `SkTr_Roster` holds the aliases and may be stopped and started (P-10). Gates: `check-memory-aliases.mjs --plan` (the generator's plan) and `--spriggit plugin/SkipTracer` (the record export, on bor).
- **B7.** Plugin and scripts in step (RT-30): `SkTr_G_PluginVersion` (Constant flag, so the save never holds an old value [Eng]) is compared on every load with `SkTr:CoreQuest.SCRIPT_VERSION`; a mismatch, or a save whose `DataVersion` is newer than the scripts, stops every system in reverse order (`Shutdown()`: inert, data kept) and shows `SkTr_MSG_VersionMismatch` once. A later load with matching versions resumes them. Raise both numbers on every build that changes scripts and records together.
- **B8.** A load with versions in step runs the version check once and does nothing: one `[Core] version check when=load ... action=none` line (WP-005 acceptance; `check-init-log.mjs --only loads --per-log-loads 1` over the reload logs: one such line in each).
- **B9.** Every new system checks its forms are not None and stops itself if they are (plugin/archive mismatch, the "LOOKUP FAILED" case). Core does it for the core forms before init and on every load (`FormsPresent()`; reason `STOP_FORMS`, logged `[Core] forms missing ...`); a later load with the forms back resumes. The M0 debug backend follows it: properties the WP-006 session fills are not Mandatory, and each verb that needs one logs `...|failed|not_built` while it is None.

## C. Guards (P-17, E-02; §2.4 rules a-d)

Syntax read in vanilla [Src]: `Guard <name>`; `LockGuard a` ... `EndLockGuard`; `LockGuard a, b`; `TryLockGuard g` ... `EndTryLockGuard` (skipped when the guard is held). Papyrus does not detect deadlock, and whether a guard survives a save made mid-lock is documented nowhere.
- **(a)** A guard wraps only reads and writes of that script's own variables: no latent call, no call into another SkTr script or any other object, no `Message.Show`. Lint PAP-GUARD fails on `MoveTo`, `Enable`, `Disable`, `Wait`, `Start(`, `Stop(`, `Show(` and on any call with a receiver between the guard and its end.
- **(b)** Fixed lock order Ledger, Memory, Roster, Director, or one `LockGuard a, b` statement in that order (lint PAP-GUARD reads the guard names).
- **(c)** Copy out, unlock, then act: the drafts' guards only flip a busy flag (`SkTr:CoreQuest.TryBeginInitPass`, `SkTr:Debug.TryEnterVerb`); the work runs after the guard closes.
- **(d)** `TryLockGuard` for anything a menu or terminal calls (`SkTr:Debug.RunVerb`, reached from the debug terminal, logs `busy` instead of waiting).

## D. Time windows (P-28, E-06)

- **D1.** Every time window stores its absolute due time (`Utility.GetCurrentGameTime()` plus the span, in game days); timers (`StartTimer`, `StartTimerGameTime`, which fire once [Src]) are only wake-ups.
- **D2.** On every wake and on every load the owner compares now with the due time; it never restarts a running window; a jump past a window makes it due once. A deadline that runs out during a wait or sleep is deferred with a 24-hour grace (docs/tuning.md TM-14).
- **D3.** `docs/tuning.md` names the clock of each timer; `docs/timers.md` (WP-070) lists owner, start, cancel points and expiry.
- **D4.** No polling loops: no `Utility.Wait` outside `SkTr/Test` (lint PAP-WAIT); the M0 drafts use only `StartTimer` chains.

## E. Arrays and references (E-07, E-10, RT-34)

- **E1.** No array of ours passes 100 entries (script-built arrays cap at 128 [Src: an SFSE fix exists to lift it]); the roster design limit is 40 records. Lint PAP-ARRAY: every `new T[n]` has a literal or AutoReadOnly size of at most 100.
- **E2.** No Actor, ObjectReference or ship variable or array outside aliases in any encounter script; a local ref variable in a debug verb is set to None before the function ends (`SkTr:Debug.DoProbe`). `dbg dump-refs` lists every ref a system holds outside aliases (`GetHeldRefs()`; M0: none).
- **E3.** `SetLinkedRef` always with the promote flag false; spawns with `abForcePersist = false`, `abDeleteWhenAble = true` (the probe and the audit probe do), and every spawned ref carries `SkTr_KW_Spawned` so `dbg audit` counts it.
- **E4.** Anything that must survive the Unity sits on the player as an actor value or perk, never in a global or script variable (`OnQuestInit` runs again in the new universe [Src]).
- **E5.** Tuning lives in Const properties or in globals our scripts never write (`SkTr_G_LogLevel` and `SkTr_G_DebugMode` are set from the console only; settings and layer flags are written only through `SkTr:Settings`).
- **E6.** The debug Message on load (`SkTr_MSG_Debug_Loaded`, debug mode only) is a HUD notice with no buttons, so a load never waits on it; Core logs `[Core] debug message shown on load` beside it, so a log reader sees it too. The version-mismatch Message is a message box with one OK button, shown once per session of the mismatch.

## F. Logging (P-01, E-11)

- **F1.** One build: compiled without `-release` and `-final`, so the trace calls ship. `SkTr:Log` checks its cached level before it builds a string; a caller that builds text for it does so only inside `If Log.<Level>On()` (lint PAP-LOGSTR). Only `Debug.Trace` is used, only inside `SkTr:Log` (lint PAP-DEBUG); player text goes through Message forms only.
- **F2.** Machine lines (`SKTR|...`) are built only by `SkTr:Log` (lint PAP-SKTR), in the formats plan/03 §8.1 gives; gate leaf-prep-b1.1:G6 feeds them to `tools/pc/sktr_log.py`.
