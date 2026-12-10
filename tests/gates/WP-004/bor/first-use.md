# Gates: first-use-wp-004 (WP-004 acceptance: the first PC use of unlazy on bor)

OWNS: tests/gates/WP-004/bor/first-use.md

Scope: on bor, in the shell WP-002 recorded (cmd.exe, repo root E:\SkipTracerDev\repo), the vendored unlazy checker lints the WP-003 sample ledger and runs this one approved Node gate to ALL MET with --reverify. The output of that run is evidence for leaf-wp-004.2 (docs/parts/WP-004/bor-run.md, step W2).

- [x] G1: the vendored checker lints the WP-003 sample ledger in strict mode with zero findings
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-003/sample/GATES.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8eaee231a5ea0f8748025fc8ee728bff646e504f8eca4abe0796c7f590e11e1d; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries
