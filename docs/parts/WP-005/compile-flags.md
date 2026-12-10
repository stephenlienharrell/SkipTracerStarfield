# WP-005: one script compiled with and without `-release` (final audit P-01, FH-1)

Acceptance (WP-005 block, added 2026-12-09): one script is compiled with and without `-release`, both run, and what
reaches the log is recorded here; the check is runnable on the evidence files.

## Method

- Script: `scripts/Source/SkTr/Log.psc` (`SkTr:Log`), the only script that calls `Debug.Trace`. `Debug` is declared
  `Native DebugOnly` in the vanilla `Debug.psc` [Src: vanilla script sources, mirror at commit 35607beb], so a
  `-release` compile is expected to drop those calls; this run measures it instead of assuming it.
- Compiles (`wp005_runs.py compile`, the build's compiler, flags file and imports from `build.config.json`): every
  `.psc` without `-release` (the dev build the runs use), then `SkTr\Log.psc` again with `-release`. Command lines,
  exit codes and `.pex` hashes: `tests/gates/WP-005/evidence/compile.json` and `evidence/compile/`.
- Runs: the same scratch start twice (`coc NewAtlantisSpaceport` from the main menu, plugin and harness on, harness
  mode FIRST): session `scratch` with the dev `Log.pex`, session `flagsrel` with the `-release` `Log.pex` swapped into
  the `SkTr-WP005` mod (put back after). Every other `.pex` is the dev one in both runs.
- Measured in each session's full `Papyrus.0.log` (`evidence/sessions/<id>/papyrus.log`): "ours" = lines whose text
  starts with a `SkTr:Log` tag (`[Core] ...`, the tags of `tools/pc/sktr_log.py`) or is a `SKTR|` machine line that is
  not the harness's; "harness" = lines with `SKTR|H005|` (the harness is compiled without `-release` in both runs,
  so these show the log was on); "core ready" = the harness's `core-ready` result (Core worked in both builds).
- Gate: `node tools/gates/wp-005/check-compile-flags.mjs` (leaf-wp-005.2). `--emit` prints the two rows below from
  the evidence; paste them unchanged.

## Results

Measured on bor 2026-12-10 (sessions `scratch` 22:25Z and `flagsrel` 22:37Z, both coc starts with the home ship
given by the harness); rows pasted unchanged from `check-compile-flags.mjs --emit`.

| Build | Log.pex SHA-256 (first 12) | Skip Tracer lines in Papyrus.0.log | Harness lines | Core ready |
|---|---|---|---|---|
| dev (no -release) | 60b54774ad26 | 15 | 12 | PASS |
| release (-release) | a2756709b726 | 0 | 12 | PASS |

## What it means

The `-release` build of `SkTr:Log` dropped every Skip Tracer line (15 in the dev run, 0 in the release run): all of
them go through `Debug.Trace`, which `-release` strips because `Debug` is `DebugOnly`. Nothing else changed: the
harness, compiled without `-release` in both runs, wrote the same 12 lines, so the Papyrus log was on both times, and
Core initialised in both (`core-ready|PASS`), so stripping the trace calls did not change what Core does. This
confirms the section 2.5 rule by measurement: a `-release` compile would ship a silent log path, so the shipped build
is compiled without `-release`.
