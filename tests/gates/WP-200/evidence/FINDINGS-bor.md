# WP-200 leaf-wp-200.2 on bor (2026-12-11 ~02:00Z): findings

Result: CK RUN OK samples=20 probes=5; compare RESULTS DIFFER diffs=2; answer recorded **No** (18/20). Ledger 6/7 met,
C5 unmet (the expected outcome of a No; C6 met). Vanilla headers 11/11 equal (all=same, 5033 files). PapyrusCompiler
4.7.0.5, never -release/-final.

## The two DIFFs

1. **C08 (clean) cloud=PASS ck=FAIL@7** - CK: `guard ListGuard is not protecting any variables or auto properties`.
   A plain `Guard X` that no variable/property/function names in `RequiresGuard(X)` is an error in the CK. The same
   rule bit WP-004 C2 (CoreQuest.psc, fixed there with `ProtectsFunctionLogic`). Checker bug: the cloud checker should
   flag an unused plain guard; or the sample should give ListGuard a `RequiresGuard` user. (Which one is the
   orchestrator's call; samples were not edited.)
2. **P07 (planted) cloud=FAIL@11 ck=FAIL@12** - the CK lists `(12,2) variable iCount requires guard countguard to be
   locked` (twice) **before** `(11,11) guard ListGuard is undefined`. So the CK does report the planted line 11, but not
   first in its output. With "first error" = lowest line number, P07 would be SAME. Compare-rule question, not a
   checker bug.

## Probes (information only)

- Q01 sibling type unqualified: cloud FAIL@4, **CK PASS** (the CK resolves the unqualified sibling type in the same
  namespace; the cloud checker is stricter).
- Q02 latent call in LockGuard: both PASS.
- Q03 Protected call from an unrelated script: both FAIL@8 (`Cannot access Protected function Pacify ...`).
- Q04 RequiresGuard variable written outside its guard: cloud PASS, **CK FAIL@10**
  (`variable iCount requires guard countguard to be locked`). The CK enforces RequiresGuard access; the cloud checker
  does not. Same rule is what puts P07's line 12 first.

## b11 re-run (2026-12-11 ~08:40Z, cloud fixes to C08 and P03 at 1799de5)

- S2 VANILLA HEADERS MATCH key=11/11 all=same. S3 CK RUN OK samples=20 probes=5 pass=12 fail=13; CK EVIDENCE OK logs=25.
- P03 now SAME (cloud FAIL@7, CK FAIL@7). P07 SAME at 11.
- C08 still DIFF: CK FAIL@25 "Guards were locked, but no members requiring them were used: countguard".
  Line 25 is `LockGuard CountGuard, ListGuard` whose block only touches iValues (ListGuard). The CK rejects any guard in
  a LockGuard list that the block does not use; the cloud checker does not check this. Either the sample drops
  CountGuard from line 25 (then the two-guard form needs a block that uses both, e.g. `iCount += 1` too) or the checker
  gains the rule. Sample left untouched per the run sheet.
- Probes: Q01 PASS, Q02 PASS, Q03 FAIL@8 (Protected Pacify), Q04 FAIL@10 (iCount requires countguard) - CK and cloud agree on all four.
- Result: RESULTS DIFFER diffs=1, ANSWER No 19/20. Gate check: 6/7 met, C5 unmet.
