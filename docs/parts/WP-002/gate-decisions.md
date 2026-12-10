# WP-002 gate decisions and manual-gate reviews (leaf-wp-002.2)

Written 2026-12-10 in the cloud on branch `wp-002-gatefix`, against the PC evidence on `wp-002-pc` (056dfff, ledger
text commit 63ed90c). The PC ledger is `tests/gates/WP-002/leaf-wp-002.2.md` on `wp-002-pc`; no box is ticked here.

## G3: the MO2 Starfield plugin fix row (contract rev 7)

- Problem: `check-tool-versions.mjs` failed only with `E_MISSING_TOOL` for "MO2 Starfield plugin fix": the §2.11 MO2
  target says "plus the drvictorvs Starfield plugin fix", and Stephen chose option a on 2026-12-09 (fix skipped,
  `plugins.txt` restored from a template), so no fix is installed.
- Decision: the fix row is met when `tool-versions.json` has an object for row `MO2` whose name contains "fix" and whose
  `status` is exactly `skipped (option a)`, the same wording G15 reads from `mo2-download.md`. No entry, or any other
  status that is not `installed` (for example plain `skipped`), still fails.
- Controls (leaf-wp-002.1 fixtures, built by `make-fixtures.mjs`): `good/` now records the fix as skipped and passes;
  `bad-tool-mo2-fix-missing` (entry removed) is flagged `E_MISSING_TOOL`; `bad-tool-mo2-fix-status` (status `skipped`)
  is flagged `E_STATUS`; `bad-tool-missing` (PresentMon removed) is still flagged `E_MISSING_TOOL`.
- Real evidence (wp-002-pc): still `E_MISSING_TOOL` until bor adds the object (pc-followup.md step 3). With the object
  added to a copy of the real `tool-versions.json`, the check prints `TOOL VERSIONS MATCH 2.11` (run without `--live`
  here; `--live` re-hashes SF1Edit on bor).

## G25: CreationKitCustom.ini as plan/03 §3.3 gives it (contract rev 7)

What §3.3 says (read from `plan/03-claude-run-playtests.md` §3.3 and the snapshot `tests/gates/WP-002/plan03-3.1-3.3.md`):
"`CreationKitCustom.ini` with the Papyrus script source folder and compiled folder, multiple-master loading, FaceGen
export, and `[Materials] bUseCompiledDB=0` only if WP-002 finds it needed [Inferred: exact keys confirmed by WP-002 on
bor]". It names no key and no path format.

- Path format: §3.3 does not require backslashes. The CK's own default `CreationKit.ini` in the dev copy uses
  `sScriptSourceFolder=Data/Scripts/Source/` (STATE-2026-12-09, PC session), and FH-2/FH-3 and the 2026-12-10 G24 rerun
  compiled fragments with our ini. **Decision:** the source folder may use `/` or `\` (`Scripts/Source` or
  `Scripts\Source`). The check was the problem; the ini stays as it is.
- FaceGen: §3.3 does list "FaceGen export" as something the ini holds, so the requirement is **not dropped**. But the key
  is marked [Inferred], and the PC session reports that no CK ini on bor has a FaceGen key and did not invent one
  (correct under the never-invent rule). WP-002's job under that tag is to confirm the key, and "there is none" is a
  confirmation. **Decision:** FaceGen export is met by either (a) a key whose section or name contains FaceGen in
  `CreationKitCustom.ini`, copied from a CK ini on bor, or (b) the finding
  `facegen_ini_key: none (searched: <files>)` in `ckpe.md`, where the list names at least the dev copy's
  `CreationKit.ini`. Anything else is `E_INI`. **For the orchestrator:** if (b) is what bor records, plan/03 §3.3
  should say in its next revision that FaceGen export has no ini key on this CK build, so the [Inferred] item is closed
  (my reading, not checked in game: in the Bethesda CKs FaceGen export is a menu action, not an ini setting).
- Controls: `good/` (backslash paths, a FaceGen key) passes; new `bad-ck-ini-no-facegen` (key removed, no finding) is
  flagged `E_INI`; `bad-ck-ini-no-multimaster` and `bad-ck-ini-not-in-toolchain` still flagged.
- Real evidence (wp-002-pc): the forward-slash problem is gone; the only problem left is
  `E_INI ... no FaceGen export setting, and ckpe.md records no facegen_ini_key`. With the finding line added to a copy
  of the real `ckpe.md` the check prints `CK INI AND CKPE RECORDED`; a malformed finding (`absent`) is flagged.
  bor records (a) or (b) per pc-followup.md step 4.
- The EVIDENCE-SPEC rows for `creationkitcustom-ini.txt`, `ckpe.md` and `tool-versions.json` were updated to match.

## G28 review: approvals survive a relaunch (approval-tests.md, section T1 relaunch)

Gate text: approvals survive Starfield and MO2 exiting and relaunching, or the record says they do not; the record has
what was done, UTC times, result and bor screenshot paths.

- What was done: yes. 2026-12-09: Starfield (dev) and MO2 quit and relaunched four times; 2026-12-10: grants for
  `starfield.exe` and `modorganizer.exe` (dev paths) approved, game started through MO2, quit (`qqq`), started again,
  MO2 started again for the CK.
- UTC times: yes for the 2026-12-10 run (04:03:13Z grant, 04:07:42Z start, 04:12:00Z restart, 04:23:49Z MO2,
  04:24Z grant still listed, 04:24:22Z/04:24:35Z CK grant) and for the second 2026-12-09 round (22:05-22:17Z). The
  first 2026-12-09 round is "12:xx CT" only, with no UTC time.
- Result: yes. Approvals survived each relaunch; held keys, screenshots and console input kept working with no new
  prompt. Two findings recorded honestly: a Start-menu "Starfield" grant names the Steam copy, so the dev game must be
  granted by process name; `CreationKit.exe` needs its own grant (a new app), and the full-screen re-approval at 04:24:35Z
  followed Claude's own release, not an expiry.
- Screenshot paths: bor folders, not files (`E:\SkipTracerDev\evidence\first-hour\fh08-lip\`,
  `...\fh08b-lip\` "04:05Z"). The 04:05Z folder predates the 04:07:42Z and 04:12:00Z relaunches it is meant to show.
- **Verdict: satisfies the gate text** on the strength of the 2026-12-10 run (what, UTC times, result, bor paths all
  present). Not blocking, but worth fixing on bor when convenient: name one screenshot file taken after the 04:12:00Z
  relaunch, and drop or convert the "12:xx CT" round.

## G29 review: what resets the idle clock (approval-tests.md, section T2 idle clock)

Gate text: whether a shell screenshot or only a computer-use action resets the approval idle clock is recorded.

- What was done: no computer-use call 22:25Z-00:19Z (2026-12-09/10); a shell screenshot at 114 idle minutes; then a
  computer-use screenshot.
- UTC times: the idle window is in UTC (also as CT). The times of the shell screenshot (file name `...-181951`, i.e.
  18:19:51 CT = 00:19:51Z) and of the computer-use call that found the approvals expired are not given in UTC; the
  latter is not given at all. `rc-idle.md` (Remote Control idle, G27) is separate and consistent (22:02:44Z-00:19:32Z).
- Result: recorded: the shell screenshot worked but did not reset the idle clock; computer use then reported the
  approvals expired; the re-request card timed out unanswered.
- Screenshot path: one bor file, `E:\SkipTracerDev\evidence\first-hour\fh10-shell-screenshot-181951.png`.
- Caveat: the test cannot tell "a shell screenshot does not reset the clock" from "the approvals had already expired
  before the shell screenshot at 114 minutes": there was no shell screenshot early in the idle window followed by a
  computer-use call past the expiry. What it shows for certain is that approvals were gone after ~114 idle minutes and
  a shell screenshot at that point did not bring them back. plan/03 v1.3 already plans on the safe reading (night runs
  are shell-driven; computer-use lines run in blocks with a fresh request), so nothing downstream depends on the
  stronger claim.
- **Verdict: satisfies the gate text** ("is recorded": an answer with what, times, result and a screenshot path is on
  file), with the caveat above written into the review. If the orchestrator wants the stronger claim proved, the
  cheap retest is: after a fresh grant, shell screenshots every 20 minutes for 130 minutes with no computer use, then
  one computer-use screenshot, all times in UTC.

## G30 proposal: approvals after a real game crash

G30 cannot be met in WP-002: plan/03 §3.6 and §11 say the crash test is recorded at the first real crash, never forced,
and there has been none (approval-tests.md T3: "not yet"). Leaving it open holds WP-002 on an event nobody controls.

**Proposal (for the orchestrator; MASTER-PLAN not edited):** close WP-002's G30 as "carried" and move the clause to
**WP-008** (Console cookbook check and first `NEW` save; PC-G, B1, depends on 002). WP-008 is the next PC package and
the first with many game starts, `coc`/`load`/`bat` runs and timed waits, so it is the likeliest place for a first
crash, and its acceptance already carries the other FH-10 follow-ups (unattended start). Suggested WP-008 gate text:
"approvals after a game crash: at the first real crash in any PC session from WP-002 on, approval-tests.md section
crash records what crashed, UTC time, whether the computer-use grants for Starfield and MO2 still worked after the
relaunch, and bor screenshot paths (manual, orchestrator reads it); if no crash happened by WP-008's end, the section
says so and the check becomes a standing step of plan/03 §13 (crash handling) for every later PC package". The second
half keeps WP-008 from blocking on a crash too. Matching small edit for a later plan/03 revision: add "record whether
the computer-use approvals survived" to the §13 crash list. WP-037 (PC test tools and case files) is the other
candidate, but it runs in the cloud (Runs: C), so it cannot observe an approval on bor.

## G41 (reviewed 2026-12-10 18:55Z, orchestrator): met

- localappdata-session.md: `pipeline_cache: backed up, not restored, not compared (both installs rebuild it)`.
- localappdata-backup.txt lists Pipeline.cache 79255026 bytes, sha256 3130517a…26c5, the same as localappdata-before.txt: backed up with its hash recorded.
- localappdata-after.txt and -restored.txt: Pipeline.cache is unchanged in this run; ContentCatalog.txt was rewritten by the game (after e9cc… -> 1972…) and restored to e9cc… (restored = before), which is G39/G40.
