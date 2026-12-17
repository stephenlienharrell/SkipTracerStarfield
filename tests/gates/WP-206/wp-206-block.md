**WP-206 Verify: generated quests with several reference aliases** *(added 2026-12-11 by the orchestrator from WP-021 b12, §1.1 "When a package hits an unknown")*
- F/D: F-19, F-22 · D24
- Depends: 141, 021 · Runs: C (generator), PC shell + PC-G (one harness session) · feeds WP-044, WP-045, WP-048 and every quest with more than one alias
- Question (yes/no): can tools/records write a quest with 3 or more reference aliases that the game resolves correctly (`GetAlias(i)` returns alias i for every i, ForceRefTo and GetReference work on each), with no CK step?
- Evidence so far: WP-021 b12 alias-probe on SkTr_Proto021_Enc (2 aliases, ALST 0 and 1, no ALFG/VTCK): enc0=the ALST 1 alias, enc1=None; a one-alias quest works.
- Acceptance (one gate each): a cloud byte-level comparison of our QUST alias layout against vanilla multi-alias quests (ALST/ALID/FNAM/ALFG/VTCK/ALED order and presence, ANAM), with the difference named; the generator fix (or the reason none is possible); a harness session on bor logging `GetAlias(i)` for i = 0..N-1 on a 4-alias generated quest, every alias resolving to itself. Fallback if No: quests with several aliases are authored in the CK and harvested (WP-205 route), recorded in §2.2.

**WP-205 Verify: text-only toolchain proof** *(added 2026-12-10, Stephen: "add the text-only testing first"; research `research/tooling/text-only-alternatives.md`, step inventory `plan/reviews/2026-12-10-gui-steps.md` and `research/tooling/parts/00-gui-step-inventory.md`)*
