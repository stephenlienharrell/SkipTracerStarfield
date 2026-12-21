# WP-200 on bor: the run for leaf-wp-200.2 (CK compiler comparison)

Written by leaf-wp-200.1 (cloud, 2026-12-11). Ledger: `tests/gates/WP-200/leaf-wp-200.2.md`. Everything runs in
**cmd.exe** (the shell WP-002 recorded) from `E:\SkipTracerDev\repo`, with `node` from PATH. **Windowless from start
to end:** the only program started besides Node and git is the Creation Kit's command-line compiler
`PapyrusCompiler.exe`, a console program that Node starts with a hidden window (`windowsHide`); no Creation Kit window,
no MO2, no game, no computer use. It can run while Stephen uses the PC ("PC free" is not needed). It reads only the
CK's compiler, the flags file and the vanilla sources, and writes only to the repo's evidence folder and the scratch
folder `E:\SkipTracerDev\scratch\WP200\`. Time: about 5 minutes.

Paths come from `E:\SkipTracerDev\build.config.json` (the build config WP-004/WP-005 use: `papyrusCompiler`,
`papyrusFlags`, `vanillaSourceDirs[0]`; in WP-005 these were the CK's `PapyrusCompiler.exe`,
`E:\SkipTracerDev\MO2\mods\Vanilla-Script-Sources\Scripts\Source\Starfield_Papyrus_Flags.flg` and that same
`Scripts\Source` folder). Nothing here passes `-release` or `-final` (ck-run.mjs refuses them; MASTER-PLAN §2.5).

## What is compared

20 samples (`tests/gates/WP-200/samples/samples.json`): 10 clean (7 of the repo's own `scripts\Source\SkTr` scripts, 3
written for WP-200 that use every guard form, structs and the Starfield array functions) and 10 with one planted error
each, marked `; PLANTED: <class>` on the error line (syntax, reserved word `Length`, type mismatch, undefined variable,
unknown function, argument count, undeclared guard, SelfOnly call on another object, instance call from a Global
function, object type mismatch). Plus 5 probes (`samples\probes\SkTr200Q\`, 4 questions and their support script) whose CK behaviour is unknown; they are
reported, never counted. The cloud list is `tests\gates\WP-200\results\cloud.csv` (leaf-wp-200.1 G11). A sample
matches when both lists give the same verdict and, for a failure, the same lowest error line (both lists record a
failing script's error on its lowest line, since 2026-12-11: the CK prints errors in pass order, not by line; the CK
list can be re-derived from the logs with `node tools\gates\wp-200\ck-run.mjs --from-logs <ck-logs> --results <csv>`).

## Steps

### S0 Branch and folders
```
git fetch origin
git checkout wp-200-papyrus-check
git pull --ff-only
if not exist tests\gates\WP-200\evidence mkdir tests\gates\WP-200\evidence
if not exist E:\SkipTracerDev\scratch\WP200\pex mkdir E:\SkipTracerDev\scratch\WP200\pex
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-200\leaf-wp-200.2.md
```
Gates: C0

### S1 Helpers and the compare on Windows (no compiler)
```
node tools\papyrus-check\test\run-tests.mjs
node tools\gates\wp-200\compare.mjs --cloud tests\gates\WP-200\results\cloud.csv --ck tests\gates\WP-200\fixtures\ck-mismatch.csv --must-flag 2
```
Must print `PAPYRUS CHECK TESTS OK ...` and `CONTROL FLAGGED MISMATCH`.
Gates: C1, C2

### S2 Same vanilla headers as the cloud
```
node tools\gates\wp-200\vanilla-headers.mjs --config E:\SkipTracerDev\build.config.json > tests\gates\WP-200\evidence\vanilla-headers.txt 2>&1
type tests\gates\WP-200\evidence\vanilla-headers.txt
```
Must print `VANILLA HEADERS MATCH key=11/11 ...` (`all=same` or `all=differs` is information: the CK's source folder may
hold more or fewer files than the mirror). If a key script differs, stop and report it: the cloud checker would be
compiling against other headers, and the comparison would not mean anything until the mirror pin is moved.
Gates: C3

### S3 The CK compiler on every sample (PapyrusCompiler.exe, windowless)
```
node tools\gates\wp-200\ck-run.mjs --config E:\SkipTracerDev\build.config.json --out E:\SkipTracerDev\scratch\WP200\pex --results tests\gates\WP-200\evidence\ck-results.csv --logs tests\gates\WP-200\evidence\ck-logs --run tests\gates\WP-200\evidence\ck-run.json > tests\gates\WP-200\evidence\ck-run-console.txt 2>&1
type tests\gates\WP-200\evidence\ck-run-console.txt
node tools\gates\wp-200\check-ck-evidence.mjs
```
The first command compiles each of the 25 scripts on its own: `PapyrusCompiler.exe <path below its namespace root>
-f=<flags> -i=<namespace root>;E:\SkipTracerDev\repo\scripts\Source;<vanilla Scripts\Source> -o=E:\SkipTracerDev\scratch\WP200\pex`,
from the namespace root (for `SkTr:Core:ManagerQuest` that is `scripts\Source` and the path `SkTr\Core\ManagerQuest.psc`,
the form WP-005 used). It must end `CK RUN OK samples=20 probes=5 pass=<p> fail=<f>` (a FAIL verdict is a result, not a
run failure). Each log in `ck-logs\` holds the exact command, the working folder, the exit code and the compiler's
full output. If it stops with `ERROR:` (a missing compiler, flags file or vanilla folder), fix the config path and
run S3 again; do not edit samples.
Gates: C4

### S4 Compare and record the answer
```
node tools\gates\wp-200\compare.mjs --cloud tests\gates\WP-200\results\cloud.csv --ck tests\gates\WP-200\evidence\ck-results.csv > tests\gates\WP-200\evidence\compare.txt 2>&1
type tests\gates\WP-200\evidence\compare.txt
node tools\gates\wp-200\record-answer.mjs --cloud tests\gates\WP-200\results\cloud.csv --ck tests\gates\WP-200\evidence\ck-results.csv --write
```
`compare.txt` has one `SAME` or `DIFF` line per sample, `INFO` lines for the probes, then `RESULTS MATCH samples=20` or
`RESULTS DIFFER diffs=<k>`. `record-answer.mjs --write` writes `docs\parts\WP-200\answer.md`: **Yes** when all 20
match, **No** otherwise, with the branch MASTER-PLAN WP-200 names. A **No** is a valid verify result (MASTER-PLAN §1.1:
a well-evidenced No meets the verify gate): C5 then stays unmet and C6 is met; report every DIFF line and the CK's
message (from `ck-logs\`) so the cloud checker can be fixed in a later leaf if the difference is a checker bug.
Gates: C5, C6

### S5 Gate check and commit
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-200\leaf-wp-200.2.md --out tests\gates\WP-200\evidence\gate-check-leaf-wp-200.2.txt
git add tests\gates\WP-200\evidence tests\gates\WP-200\leaf-wp-200.2.md docs\parts\WP-200\answer.md
git commit -m "WP-200 leaf-wp-200.2 (bor): CK compiler on the 20 samples, compare, answer"
git push origin wp-200-papyrus-check
```
`redact-gate-check.mjs` runs `tools\unlazy\scripts\gate-check.mjs` with the same arguments, cwd and environment (so
the PATH-keyed approvals are unchanged), prints its output and writes it to the evidence file with the Windows user
folder redacted: every `C:\Users\<name>` (in the `PATH=`, `PATH:` and `APPROVED:` lines and anywhere else) becomes
`C:\Users\USER`, and the login name as a whole word becomes `USER`, because the repo is public. It refuses to write a
file that still names a user. Never redirect `gate-check.mjs` into the evidence folder directly.
Since the WP-006 b21 fix the wrapper runs gate-check on a temp copy of the ledger, so it never modifies a committed cloud ledger (any ledger not named `leaf-*.2.md`; the output ends with `LEDGER UNCHANGED`); a bor ledger (`leaf-*.2.md`, whose bor ticks are the point of the run) is then replaced by the run's copy, redacted (`LEDGER UPDATED`) (`docs/parts/WP-006/b21-fixes.md`).
Approve only after reading every CHECK of the ledger and the scripts they call (`tools\gates\wp-200\*.mjs`,
`tools\papyrus-check\lib.mjs`, `tools\papyrus-check\test\run-tests.mjs`, `tools\gates\wp-004\lint-ledger.mjs`). The
`.pex` files in the scratch folder are throwaway and are never committed (`*.pex` is ignored).
Gates: all (re-verify)

## If something differs

- A clean repo script fails in the CK: the WP-005 compile passed on the same files, so look first at the imports in
  its log (`-i=`) and at S2.
- A planted sample passes in the CK: the CK does not treat that construct as an error; the cloud checker is stricter
  there. Record it (DIFF) and leave the sample as it is.
- Same verdict, other line: the CK reports the error elsewhere (usually a syntax error reported on the next token,
  or a second error on an earlier line). It is a DIFF under the strict rule; note it in the report, the orchestrator decides whether the answer stands.
- The probes never change the answer; their CK result is what WP-200 wants to learn from them (Q01 unqualified sibling
  type, Q02 latent call inside LockGuard, Q03 Protected call from an unrelated script, Q04 a RequiresGuard variable
  written outside its guard).
