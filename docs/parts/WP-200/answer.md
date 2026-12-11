# WP-200 answer (written by tools/gates/wp-200/record-answer.mjs from the two result lists, leaf-wp-200.2)

Question: can an open-source Papyrus compiler with Starfield support run in the cloud and flag the same errors as the
CK's compiler on a sample of 20 scripts (10 clean, 10 with one planted error each)?

**Answer: Yes** (20 of 20 samples give the same verdict and, for a failure, the same lowest error line).

Compare rule: for a failing script both lists record its error on the lowest line (tools/papyrus-check/lib.mjs
lowestError). Both compilers print errors in the order of their passes, not by line (the CK printed P07's line 12
before line 11), so "the first error printed" would compare pass order, not what was found.

Branch (MASTER-PLAN WP-200, Yes): every cloud leaf that writes Papyrus adds a gate "the checker passes on every changed script" (`node tools/papyrus-check/check.mjs <changed .psc files>`, token PAPYRUS CHECK OK). The CK compile on bor stays the build's compile (MASTER-PLAN 2.5); the cloud check is the early gate.

Evidence: cloud list `tests/gates/WP-200/results/cloud.csv`, CK list `tests/gates/WP-200/evidence/ck-results.csv`.

## Per sample (compare.mjs)

```
SAME C01 clean cloud=PASS ck=PASS scripts/Source/SkTr/CoreQuest.psc
SAME C02 clean cloud=PASS ck=PASS scripts/Source/SkTr/Log.psc
SAME C03 clean cloud=PASS ck=PASS scripts/Source/SkTr/Debug.psc
SAME C04 clean cloud=PASS ck=PASS scripts/Source/SkTr/Core/ManagerQuest.psc
SAME C05 clean cloud=PASS ck=PASS scripts/Source/SkTr/Test/DebugCmd.psc
SAME C06 clean cloud=PASS ck=PASS scripts/Source/SkTr/Settings.psc
SAME C07 clean cloud=PASS ck=PASS scripts/Source/SkTr/MemoryQuest.psc
SAME C08 clean cloud=FAIL@7 ck=FAIL@7 tests/gates/WP-200/samples/clean/SkTr200_C08_Guards.psc
SAME C09 clean cloud=PASS ck=PASS tests/gates/WP-200/samples/clean/SkTr200_C09_Structs.psc
SAME C10 clean cloud=PASS ck=PASS tests/gates/WP-200/samples/clean/SkTr200_C10_Expressions.psc
SAME P01 planted cloud=FAIL@7 ck=FAIL@7 tests/gates/WP-200/samples/planted/SkTr200_P01_Syntax.psc
SAME P02 planted cloud=FAIL@8 ck=FAIL@8 tests/gates/WP-200/samples/planted/SkTr200_P02_ReservedLength.psc
SAME P03 planted cloud=FAIL@6 ck=FAIL@6 tests/gates/WP-200/samples/planted/SkTr200_P03_TypeMismatch.psc
SAME P04 planted cloud=FAIL@8 ck=FAIL@8 tests/gates/WP-200/samples/planted/SkTr200_P04_UndefinedVariable.psc
SAME P05 planted cloud=FAIL@6 ck=FAIL@6 tests/gates/WP-200/samples/planted/SkTr200_P05_UnknownFunction.psc
SAME P06 planted cloud=FAIL@7 ck=FAIL@7 tests/gates/WP-200/samples/planted/SkTr200_P06_ArgumentCount.psc
SAME P07 planted cloud=FAIL@11 ck=FAIL@11 tests/gates/WP-200/samples/planted/SkTr200_P07_UndeclaredGuard.psc
SAME P08 planted cloud=FAIL@9 ck=FAIL@9 tests/gates/WP-200/samples/planted/SkTr200_P08_SelfOnlyCall.psc
SAME P09 planted cloud=FAIL@11 ck=FAIL@11 tests/gates/WP-200/samples/planted/SkTr200_P09_GlobalCallsInstance.psc
SAME P10 planted cloud=FAIL@6 ck=FAIL@6 tests/gates/WP-200/samples/planted/SkTr200_P10_ObjectTypeMismatch.psc
```

## Sample-set notes (measured from the CK list and the samples)

- C08 is listed clean, but the CK compiler rejects it (line 7: guard ListGuard is not protecting any variables or auto properties).
- P03 has its planted error on line 7 and an unplanted one the CK compiler reports on line 6 (function Reset cannot override function defined in quest because functions defined in non-native scripts cannot override functions in native scripts).

## Probes (information only, not part of the 20)

```
INFO probe Q01 cloud=PASS ck=PASS tests/gates/WP-200/samples/probes/SkTr200Q/Q01_SiblingType.psc
INFO probe Q02 cloud=PASS ck=PASS tests/gates/WP-200/samples/probes/SkTr200Q/Q02_LatentInGuard.psc
INFO probe Q03 cloud=FAIL@8 ck=FAIL@8 tests/gates/WP-200/samples/probes/SkTr200Q/Q03_ProtectedCall.psc  ck: Cannot access Protected function Pacify declared in companioncrimeresponsescript
INFO probe Q04 cloud=FAIL@10 ck=FAIL@10 tests/gates/WP-200/samples/probes/SkTr200Q/Q04_UnguardedAccess.psc  ck: variable iCount requires guard countguard to be locked
INFO probe Q00 cloud=PASS ck=PASS tests/gates/WP-200/samples/probes/SkTr200Q/Helper.psc
```
