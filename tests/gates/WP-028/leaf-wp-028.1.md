# Gates: leaf-wp-028.1 patent self-check v0, claim by claim (cloud)

OWNS: docs/patent-self-check.md, docs/parts/WP-028/**, tools/gates/wp-028/**, tests/gates/WP-028/**

Scope: docs/patent-self-check.md checks every claim of the claims guide element by element against our decided design, with the grey areas, the D02 price recommendation for WP-071, D50 and D212, each acceptance clause of WP-028 observed by one gate below. Not legal advice.

WP-028 block (MASTER-PLAN, copied whole):
- F/D: F-71 · D24, D02, D40, D41, D50, D61, D84, D124, D131, D134, D138, D139, D211, D212
- Depends: 003 · Runs: C (Claude; no outside party)
- Inputs: the claims guide (§6 and §8 Q1-Q12), the earlier patent research note, research/hunter-memory/00-synthesis.md G1-G6, the D24 rules in story/decisions.md, docs/design-around-log.md (WP-003).
- Outputs: docs/patent-self-check.md (each claim, each element, met or not by our design, the D24 rule or design choice that keeps us outside, the evidence; G1-G6 with the design-around chosen; the D02 per-kill vs per-mission question answered with a recommendation; D50 and D212 checked); tools/gates/wp-028/**, tests/gates/WP-028/**. Not legal advice; the file says so.
- Acceptance (one gate each): every claim in the design guide has a row with each element marked met or not met by our design and a reason (runnable: a Node check of the claim IDs in the file against the guide); no row says "met" for every element of one claim (runnable: same script, with a positive-control fixture where one claim is fully met); every D24 rule and the dialogue guard D139 are cited at least once (runnable); the recommendation on per-kill vs per-mission price is recorded for WP-071, and any recommendation that changes what players see goes to Stephen through WP-030 (manual: the orchestrator reads it). Done before WP-070 (WP-070 depends on it).

- [x] G0: this ledger states outcomes that can fail
  CHECK: node tools/unlazy/scripts/gate-lint.mjs .unlazy/m0/gates/leaf-wp-028.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=bcf3af8aa5738239450c6f0738140165a048647d47fd9e7549d5907e0ec4c96a; exit=0; EXPECT=matched; output-sha256=66bc11aa4eaeeb0d40c00f532d131320adddab10226ce6bc25cf80d0bef58201; output-bytes=548; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [x] G1: every claim ID in the claims snapshot has a section in docs/patent-self-check.md whose element table lists exactly that claim's elements, each marked "met" or "not met" with a reason of at least 6 words, every "not met" row names what keeps us outside (a D-ID, D24 rule, DA or DR id) and its evidence (an F-ID or WP-ID), every dependent-claim group has a row, and the summary table agrees with the element tables
  CHECK: node tools/gates/wp-028/check-claims.mjs --rule coverage --snapshot tests/gates/WP-028/claims-snapshot.txt docs/patent-self-check.md
  EXPECT: CLAIM ROWS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2ce97430a601a7f9362ecedd4d8762679a7cdacfbec799458cdffe8ae16a927e; exit=0; EXPECT=matched; output-sha256=24ec0734f18a25eead148eafe1537bcc5b1beccb55d221f46502bfe74faf06ad; output-bytes=66; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [x] G2: the claims snapshot equals the claim IDs, element labels and dependent-claim groups extracted afresh from the claims guide in project files (the guide path is read from the Sources list of docs/patent-self-check.md)
  CHECK: node tools/gates/wp-028/extract-claims.mjs --compare tests/gates/WP-028/claims-snapshot.txt --sources docs/patent-self-check.md --project-files /mnt/project-files
  EXPECT: SNAPSHOT MATCHES GUIDE
  EVIDENCE: automatic-evidence=v1; definition-sha256=b841915cf00011e0873a3b88fc853da012a31f1fb76f475d92bfd0422924ffe1; exit=0; EXPECT=matched; output-sha256=0fd9afe5eb767b93e2b2cc0d9c70df3bb4796b1b0027f356b76e52cc35812d29; output-bytes=66; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [x] G3: the coverage rule flags a fixture where one claim's table is missing an element and another has a row with no reason (positive control for G1)
  CHECK: node tools/gates/wp-028/check-claims.mjs --rule coverage --snapshot tests/gates/WP-028/claims-snapshot.txt --must-flag tests/gates/WP-028/fixtures/missing-element.md
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d67c6cbdc2e4bf157193ecc0da788c2b2a3c1dcb5fa3c121a1a2b7907b3f12d4; exit=0; EXPECT=matched; output-sha256=177b13d401de61088efd0181636a35f82802539f6e02d235eb5dc77589733934; output-bytes=616; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [x] G4: no claim in docs/patent-self-check.md has every element marked "met"
  CHECK: node tools/gates/wp-028/check-claims.mjs --rule not-all-met --snapshot tests/gates/WP-028/claims-snapshot.txt docs/patent-self-check.md
  EXPECT: NO CLAIM FULLY MET
  EVIDENCE: automatic-evidence=v1; definition-sha256=f52b3fdcc69ef4c71a65a1b5a9df6c42da050f8365ca4cc362b718e48fb6f09d; exit=0; EXPECT=matched; output-sha256=91c892e0460870d46212b8e253c33e8ac1d8d46d3e4a06a5b8b472d5792d2200; output-bytes=74; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [x] G5: the same rule flags a fixture where one claim has every element marked "met" (positive control for G4)
  CHECK: node tools/gates/wp-028/check-claims.mjs --rule not-all-met --snapshot tests/gates/WP-028/claims-snapshot.txt --must-flag tests/gates/WP-028/fixtures/claim-fully-met.md
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=19915a5535100ec3f817a8b32b7f154df27d51ae0ccc727730adc69ab3119194; exit=0; EXPECT=matched; output-sha256=1a4b6b3366cf747f71a3cb84c1da63c53cc70df01cdd14f08fc868cc8dd6a850; output-bytes=147; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [x] G6: every D24 rule id and its text from tests/gates/WP-003/d24-rules.txt, and the dialogue guard D139, are cited in the body of docs/patent-self-check.md (outside the Sources list)
  CHECK: node tools/gates/wp-028/check-citations.mjs --rules tests/gates/WP-003/d24-rules.txt docs/patent-self-check.md
  EXPECT: CITATIONS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=80a8a067c56cb26c9379ac863e64406252209bfb833497d3edf068a93d46f52e; exit=0; EXPECT=matched; output-sha256=5a00a484f056faabc8f24e45ca62e4fbea7c18b90148a1b7efce38f1a081bb85; output-bytes=39; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [x] G7: the citation check flags a fixture that omits one D24 rule and D139 (positive control for G6)
  CHECK: node tools/gates/wp-028/check-citations.mjs --rules tests/gates/WP-003/d24-rules.txt --must-flag tests/gates/WP-028/fixtures/missing-citation.md
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=0458c3059403485716fbf600216f7b179d930780d1ff5b3884af73da5332d1f9; exit=0; EXPECT=matched; output-sha256=e8caea12a2e6c865d322d5e2de946c9cf3d0985a8d6cb4ac84d987a6c4028fc7; output-bytes=121; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [x] G8: the per-kill vs per-mission section of docs/patent-self-check.md holds one Recommendation line that names WP-071, and the list of player-visible recommendations has at least one row, each row routed to Stephen through WP-030
  CHECK: node tools/gates/wp-028/check-recommendations.mjs docs/patent-self-check.md
  EXPECT: RECOMMENDATIONS RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=497997545744c0078f74d0ac62719efac52a35830f1d266c85e0d5d769d5ab14; exit=0; EXPECT=matched; output-sha256=17637feaf152d64bfbc2b532f8f79df76f0ec50f403bce1a7ef4e6ce121fd2df; output-bytes=99; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [ ] G9: the orchestrator has read the per-kill vs per-mission recommendation for WP-071 and the player-visible recommendations, and put the player-visible ones to Stephen through WP-030 (reviewer: orchestrator; evidence: the orchestrator's note with the WP-030 packet line or Stephen's quoted answer)
  EVIDENCE: pending

- [x] G10: docs/patent-self-check.md says in its first 12 lines that it is not legal advice, and every D-ID in the WP-028 F/D line is cited in its body
  CHECK: node tools/gates/wp-028/check-citations.mjs --rules tests/gates/WP-003/d24-rules.txt --header --dids D24,D02,D40,D41,D50,D61,D84,D124,D131,D134,D138,D139,D211,D212 docs/patent-self-check.md
  EXPECT: HEADER AND DIDS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0f3868c0a568594978a8fa1d59657ae9a647f1ad4f8fa3d91d7e5a7d76fe86fd; exit=0; EXPECT=matched; output-sha256=36eac3a89b9fe2df27fa568e48a594b1af7f17d24663d00bc4a8d0f8f9b5f615; output-bytes=71; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [x] G11: no file this leaf owns spells the banned word of D131, except inside a research path in the Sources list of docs/patent-self-check.md, and the scanner flags a generated temporary file that holds the word (built-in positive control)
  CHECK: node tools/gates/wp-028/check-banned-word.mjs
  EXPECT: BANNED WORD CLEAN AND CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c712fb4fc897a394b5cb84d02bb53aa11309dfb78d23f2a421999207ff908fa7; exit=0; EXPECT=matched; output-sha256=da513b58e38f94b59467e5da98e3a8158eab16bba65546a239740f5b0266bba8; output-bytes=61; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries

- [x] G12: docs/parts/WP-028/design-around-log.md has a dated row with a reason for every design requirement (DR id) that docs/patent-self-check.md defines
  CHECK: node tools/gates/wp-028/check-log-part.mjs docs/patent-self-check.md docs/parts/WP-028/design-around-log.md
  EXPECT: LOG PART OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=529988974582821bb9308ffc7e175466a7b3d57783151426110f1d9123bb94e1; exit=0; EXPECT=matched; output-sha256=773acdf424fb2524d0bf1445728cee0cdb805f2db7fc667e95363b121d81304e; output-bytes=42; shell=/bin/sh; cwd=/home/user/wp-028/repo; path=5fd2dd24cc46/16 entries
