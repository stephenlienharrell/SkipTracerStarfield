# WP-200 block (MASTER-PLAN, copied 2026-12-11 by leaf-wp-200.1)

**WP-200 Verify: cloud-side Papyrus syntax check** *(added 2026-12-09, pre-build review M10; first verify package)*
- F/D: F-05 · D85
- Depends: 002, 003 · Runs: C (set up the checker), PC (compare with the CK compiler on bor, in B1 or B2)
- Question (yes/no): can an open-source Papyrus compiler with Starfield support (for example Caprica [Inferred: not checked]) run in the cloud and flag the same errors as the CK's compiler on a sample of 20 scripts (10 clean, 10 with one planted error each)?
- Outputs: `tools/papyrus-check/` (if yes), `docs/parts/WP-200/toolchain.md` (tool, version, license), `tools/gates/wp-200/**`, `tests/gates/WP-200/**`.
- Acceptance (one gate each): the checker's result on each of the 20 samples equals the CK compiler's (runnable on evidence files: both result lists); if yes, every cloud leaf that writes Papyrus adds a gate "the checker passes on every changed script"; if no, every such leaf ends with a compile gate in its next PC batch, and this plan says so in §1.1 (manual: the orchestrator records the branch). A license that bars use is a No.
