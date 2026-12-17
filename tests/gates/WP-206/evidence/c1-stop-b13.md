# WP-206 leaf-wp-206.2, bor b13 (second run, after f2eec80): stopped at C1

Run 2026-12-17 17:23-17:32Z on wp-206-aliases (f2eec80 + the b13 A1 notes).

## Part A: all OK
- A1 `DOTNET TESTS PASSED 23/23`; `DOTNET ALIAS TESTS PASSED facts=3`; `DOTNET ALIAS CONTROL FLAGGED findings=4`;
  `RECORDS DOTNET TESTS PASSED` (WP-141 dotnet-test.json is the passing run).
- A2 `BUILD OK SkTr_Proto_WP206.esm 9334ee69...`; `BUILD EVIDENCE OK`.
- A3 `QUST ALIAS LAYOUT OK quests=3 aliases=12`; `LAYOUT CONTROL FLAGGED E_NO_VTCK findings=8`;
  `LAYOUT CONTROL FLAGGED E_NO_ALFG findings=8`.
- A4 `QUST ALIAS LAYOUT OK quests=4 aliases=68`; `VANILLA STATS RECORDED quests=1970 ref=19079 ref_alfg_4th=19079
  ref_vtck_last=19079 loc=3111 loc_alfg_4th=3111`.
- A5 `COMPILE OK`, `COMPILE EVIDENCE OK`. A6 `DEPLOY OK SkTr-Proto-WP206`, `DEPLOY EVIDENCE OK`.

## Part B: `RUN EXIT 0` (DONE seen, self quit, restore equal). ContentCatalog.txt hash equal before and after.

## Part C1: the checker misreads the log (case), so the answer is wrong
- `check-session.mjs` exit 1: `FAIL Fixed/Order/Mixed does not resolve`; `--controls` exit 0
  `B12 CONTROL REPRODUCED resolved=0/4`; `record-answer.mjs` wrote `ANSWER RECORDED No noVtck=broken noAlfg=broken
  b12=broken`.
- But every generator quest shows resolved=4/4 and its notes are only lines like
  `alias 0 ForceRefTo/GetReference: forced=[ObjectReference < (FF01ECB6)>] got=[ObjectReference < (FF01ECB6)>]`,
  i.e. forced equals got. The log lines are:
  `SKTR|H206|quest|tag=Fixed quest=[Quest <SkTr_Proto206_Fixed (FD080800)>] started=true running=true` and
  `SKTR|H206|ref|tag=Fixed i=0 forced=[ObjectReference < (FF01ECB6)>] got=[ObjectReference < (FF01ECB6)>] same=Yes`.
- `session-lib.mjs:42` wants `started === "True"` and `:53` wants `same === "yes"`; Papyrus printed `true` and `Yes`.
  (READ) So the "broken" verdicts for Fixed, Order, Mixed, NoVtck and NoAlfg come from that case mismatch, not from
  the game. (INFERRED from the log) Fixed, Order, Mixed, NoVtck and NoAlfg all resolve 4/4 in game; only the b12
  layout fails (GetAlias(0) gave P206_B12_A3, GetAlias(1..3) None), which reproduces the b12 symptom.
- Per the runbook ("report the line, do not change the checker") I did not edit the checker or the evidence, and did
  not run the C2 gate-check. answer.json as committed says No; it should be re-recorded after a checker fix.

Update 2026-12-17 17:3xZ: the cloud fixed the checker in 7fe85b8 (session-lib compares words without regard to case). C1 re-run on the same session log (no new game session): `ALIASES RESOLVE OK quests=3 aliases=12 refs_forced=11`, `B12 CONTROL REPRODUCED resolved=0/4`, `ANSWER RECORDED Yes noVtck=resolves noAlfg=resolves b12=broken`; answer.json rewritten. C2 gate-check run after that.
