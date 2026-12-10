# Gates: leaf-wp-002.1 WP-002 gate scripts, evidence spec and fixtures (cloud)

OWNS: tools/gates/wp-002/**, tests/gates/WP-002/.gitattributes, tests/gates/WP-002/EVIDENCE-SPEC.md, tests/gates/WP-002/pins-2.11.md, tests/gates/WP-002/approvals-snapshot.md, tests/gates/WP-002/plan03-3.1-3.3.md, tests/gates/WP-002/first-hour-3.7.md, tests/gates/WP-002/wp-002-block.md, tests/gates/WP-002/fixtures/**, tests/gates/WP-002/leaf-wp-002.1.md, tests/gates/WP-002/leaf-wp-002.2.md (first version; leaf-wp-002.2 owns it from dispatch)

Scope: one Node gate script per WP-002 acceptance clause (tools/gates/wp-002/check-*.mjs, no dependencies, Windows paths through path.win32, CRLF and UTF-8/UTF-16LE BOM tolerant), the bor collectors (list-tree, record-freespace, print-path-digest), the committed plan snapshots the scripts parse their targets from, the evidence spec the bor session writes to (tests/gates/WP-002/EVIDENCE-SPEC.md), the PC leaf ledger leaf-wp-002.2, and proof here that every script passes on a synthetic good evidence set and flags each bad fixture with the intended problem code. Notes: the WP-002 block is snapshotted whole in tests/gates/WP-002/wp-002-block.md (G2 keeps it equal to MASTER-PLAN); the fixtures are synthetic (built by make-fixtures.mjs to fit the plan's targets), not bor data, so these gates prove the scripts, not the bor setup, which leaf-wp-002.2 proves on bor. Rev 5 (2026-12-10): the WP-002 block snapshot now carries the m0 contract rev 5 clauses; G93-G97 gate check-contentcatalog (ContentCatalog.txt backup, restore, equal hash; Pipeline.cache in the backup) and the first-hour rules (FH-8b exempt, FH-4 may be blocked), and leaf-wp-002.2 G39-G41 observe them on bor. Run: node tools/unlazy/scripts/gate-check.mjs --root . --cwd . --reverify --approve tests/gates/WP-002/leaf-wp-002.1.md

- [x] G0: this ledger states outcomes that can fail (strict lint)
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-002/leaf-wp-002.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2b6179147628f08a7078fe82380568dbcc272c7cdb2a42d1418dd8132653d298; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G1: the PC ledger leaf-wp-002.2 has zero lint errors (its manual-gate warnings are expected)
  CHECK: node tools/unlazy/scripts/gate-lint.mjs tests/gates/WP-002/leaf-wp-002.2.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ed58f240e64ee134140be67a6ea692566a993f56cf81a019cb71170fdc01fc0a; exit=0; EXPECT=matched; output-sha256=6a4feaa8af8834669dc2ee8071e6c826f027f724a2522b1a295ff0dee54ff58b; output-bytes=784; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G2: the committed plan snapshots (pins-2.11, approvals rows, plan/03 §3.1-§3.3, §3.7 first-hour table, WP-002 block) equal the plan text in project files (cloud only)
  CHECK: node tools/gates/wp-002/check-snapshots.mjs --plan-dir /mnt/project-files/plan
  EXPECT: SNAPSHOTS MATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=ba7a4ea8197ce680d517121cd6cf5a0735643a4c264a9551daadb102e39f95b2; exit=0; EXPECT=matched; output-sha256=dd05d46163111822b66f69854e2bcccb70b14d1eb10edf7ba0357dc64d1126ba; output-bytes=16; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G3: every fixture file equals what make-fixtures.mjs builds, nothing else is in fixtures/, and the good set mixes UTF-16LE, UTF-8 BOM and CRLF files
  CHECK: node tools/gates/wp-002/make-fixtures.mjs --check
  EXPECT: FIXTURES IN SYNC
  EVIDENCE: automatic-evidence=v1; definition-sha256=f118b86195958ae8914cca799c81d20e5c4669b29eec78e968243f3fa1f06680; exit=0; EXPECT=matched; output-sha256=3da3df8ac51a074611adbddfc26cae1c1ecc614311cd963742528883c5cd4521; output-bytes=73; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G4: EVIDENCE-SPEC.md has a row for every file in the good set, an example for every row, and lists exactly the bor gate scripts
  CHECK: node tools/gates/wp-002/check-spec.mjs
  EXPECT: EVIDENCE SPEC COMPLETE
  EVIDENCE: automatic-evidence=v1; definition-sha256=6b40330d345c49fefb34c113d1c1f45469632667902927f0876477bc25b3d377; exit=0; EXPECT=matched; output-sha256=bf584d20570d4bf7b07414f6cf5ee41935e6469958d237ce4972a73f8aae450e; output-bytes=23; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G5: the spec check flags a spec that lacks the pip-freeze.txt row (positive control)
  CHECK: node tools/gates/wp-002/check-spec.mjs --spec tests/gates/WP-002/fixtures/spec-bad/EVIDENCE-SPEC.md --must-flag E_UNLISTED
  EXPECT: CONTROL FLAGGED E_UNLISTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bca161ce631e7ab41e6ee97c2c6ab2f7e2282faf8a1f278fa8bd78860b6c7dcc; exit=0; EXPECT=matched; output-sha256=e3ad23b5e17edc78894048c31d1038b8f9c1047ae996add185d84c37280e2c8e; output-bytes=100; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G6: every WP-002 script imports only node: built-ins and siblings, shells out to nothing, prints a token, has LF line ends, and the library decodes UTF-16LE and BOMs with path.win32
  CHECK: node tools/gates/wp-002/check-portable.mjs
  EXPECT: WP-002 SCRIPTS PORTABLE
  EVIDENCE: automatic-evidence=v1; definition-sha256=960c67489ae47c53ef5ed06666bb69a0dacba1b6de92b2733fc2f1ef08cc9178; exit=0; EXPECT=matched; output-sha256=fa41cee20d863ff921ece637f54946bb22474a3eeb306eb8a4fc1015d6c5e74b; output-bytes=24; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G7: the portability check flags a script that shells out to findstr (positive control)
  CHECK: node tools/gates/wp-002/check-portable.mjs --dir tests/gates/WP-002/fixtures/portable-bad --must-flag E_SHELL_OUT
  EXPECT: CONTROL FLAGGED E_SHELL_OUT
  EVIDENCE: automatic-evidence=v1; definition-sha256=2d4f05a19f33e53b275b9694fdbeed7f264d11a44d4f088bc4d5f1a6da90a1c5; exit=0; EXPECT=matched; output-sha256=564dd406256c99f7bac6db59a7675f991b2f7d1b4215ac6e45d03013e92d1fa0; output-bytes=198; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G8: the live options bor uses (node --live, tool-versions --live, owned --live, toolchain --current-path) pass on matching data and fail on changed data, and the collectors list-tree and record-freespace round-trip through the gate library
  CHECK: node tools/gates/wp-002/selftest-live.mjs
  EXPECT: LIVE MODES AND COLLECTORS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=96446532afdf9bdcad8e2cd5d816b437db6b53da43147fdf0e0ebe22d3e4120f; exit=0; EXPECT=matched; output-sha256=bbf722c5f380a772232b544e314c88fd4825dd38af9685db93668a83259c3043; output-bytes=29; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G9: check-shell passes on the synthetic good evidence set: the Remote Control shell and Python launcher are recorded first (shell.txt before every other evidence time)
  CHECK: node tools/gates/wp-002/check-shell.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: SHELL RECORDED FIRST
  EVIDENCE: automatic-evidence=v1; definition-sha256=bf1446f5f72da726950849b43d287e0f1617b27fae1c263947176fe5a864d3cf; exit=0; EXPECT=matched; output-sha256=a06c6a84f04d78a22aba1d5a6d419cb2fbaefc23452eefc95af018c5d5d59726; output-bytes=21; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G10: check-shell flags fixtures/bad-shell-late (changes shell.txt) with E_ORDER
  CHECK: node tools/gates/wp-002/check-shell.mjs --evidence tests/gates/WP-002/fixtures/bad-shell-late --must-flag E_ORDER
  EXPECT: CONTROL FLAGGED E_ORDER
  EVIDENCE: automatic-evidence=v1; definition-sha256=bc353cbcb3d51ba62e9d68eb754d94f5873b7110520769712f5065e47e91378d; exit=0; EXPECT=matched; output-sha256=c5bc12732e22493963294d0deb7998d60e2a2abc99c9eced5afccc8fe3becf39; output-bytes=2168; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G11: check-shell flags fixtures/bad-shell-python3 (changes shell.txt) with E_PYTHON
  CHECK: node tools/gates/wp-002/check-shell.mjs --evidence tests/gates/WP-002/fixtures/bad-shell-python3 --must-flag E_PYTHON
  EXPECT: CONTROL FLAGGED E_PYTHON
  EVIDENCE: automatic-evidence=v1; definition-sha256=1c918a5015ee4572b3ee9f0e0c41ca535e513985e5212f288217d855857b41ef; exit=0; EXPECT=matched; output-sha256=37aec407f946e5d92ba957b1c7188b9d0d698472d7ee1829a50ff0cfa12798ab; output-bytes=198; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G12: check-node passes on the synthetic good evidence set: Node 16 or newer is on PATH in the recorded shell
  CHECK: node tools/gates/wp-002/check-node.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: NODE ON PATH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ffa74fb6846dbec086d647bb585b1e4f1501cb6e901346f2d0e4c65ceea6158e; exit=0; EXPECT=matched; output-sha256=4d138eac0239e9cc87c8a87200c8015f620005b5cf4b06eae791e516e31cbeb0; output-bytes=16; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G13: check-node flags fixtures/bad-node-old (changes node-version.txt) with E_VERSION
  CHECK: node tools/gates/wp-002/check-node.mjs --evidence tests/gates/WP-002/fixtures/bad-node-old --must-flag E_VERSION
  EXPECT: CONTROL FLAGGED E_VERSION
  EVIDENCE: automatic-evidence=v1; definition-sha256=a07d11f4a1a69f0d4f65c17f85b57219494c502544741b623213979f01d40cca; exit=0; EXPECT=matched; output-sha256=cd12e4180449a1fc57ca4435edbfa09c5e7630801e31428fa248e314d5b79375; output-bytes=69; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G14: check-tool-versions passes on the synthetic good evidence set: every §2.11 row has an installed tool at a version that meets the target parsed from pins-2.11.md
  CHECK: node tools/gates/wp-002/check-tool-versions.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: TOOL VERSIONS MATCH 2.11
  EVIDENCE: automatic-evidence=v1; definition-sha256=222aabd6c34d4d9765dd1da216dc58a28d734bd33538872cc72302f41ad5fee4; exit=0; EXPECT=matched; output-sha256=08d401602320b7315472e7411748cf6d7a35fd253ec78cb58e79216fb625d237; output-bytes=25; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G15: check-tool-versions flags fixtures/bad-tool-below-target (changes tool-versions.json) with E_TARGET
  CHECK: node tools/gates/wp-002/check-tool-versions.mjs --evidence tests/gates/WP-002/fixtures/bad-tool-below-target --must-flag E_TARGET
  EXPECT: CONTROL FLAGGED E_TARGET
  EVIDENCE: automatic-evidence=v1; definition-sha256=e4ae00bb03c6c4892321f99da93359e2d468ba09d37c12d3dc67f259321d0325; exit=0; EXPECT=matched; output-sha256=5043c2d416ad5e12b3573cbd1f21e58cfe392268bc049ff4310e4b40c535eca0; output-bytes=168; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G16: check-tool-versions flags fixtures/bad-tool-missing (changes tool-versions.json) with E_MISSING_TOOL
  CHECK: node tools/gates/wp-002/check-tool-versions.mjs --evidence tests/gates/WP-002/fixtures/bad-tool-missing --must-flag E_MISSING_TOOL
  EXPECT: CONTROL FLAGGED E_MISSING_TOOL
  EVIDENCE: automatic-evidence=v1; definition-sha256=afd2a18417ae47c8597a26c1a09e9e647669477f37c7caef365711f7a622095b; exit=0; EXPECT=matched; output-sha256=7a9b7ee313729a7525dbdd3132b2b01496d09f9bb0fd7264af84dfd40600bbeb; output-bytes=104; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G17: check-tool-versions flags fixtures/bad-tool-pip-missing (changes pip-freeze.txt) with E_TARGET
  CHECK: node tools/gates/wp-002/check-tool-versions.mjs --evidence tests/gates/WP-002/fixtures/bad-tool-pip-missing --must-flag E_TARGET
  EXPECT: CONTROL FLAGGED E_TARGET
  EVIDENCE: automatic-evidence=v1; definition-sha256=dbd33f80df3974001e1e9aca8df25b5a6cdb317aac326189ce9636051dce2370; exit=0; EXPECT=matched; output-sha256=205a0ac6c1a3a95897c1b43e1df4587aa1d158ef6ac9845d2429ea412e538f89; output-bytes=119; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G18: check-freespace passes on the synthetic good evidence set: free space on E: was measured before the game copy and covers the copy's measured size
  CHECK: node tools/gates/wp-002/check-freespace.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: FREE SPACE MEASURED AND ENOUGH
  EVIDENCE: automatic-evidence=v1; definition-sha256=a90622577eb0941a9cee28f3fb5c956d94b11fd7e2c0552706c03dac1bc5f7e4; exit=0; EXPECT=matched; output-sha256=3b223bbf922cf7cfea501b750cf998857a68bc72ca9a826bf8a4a2d239aa08ce; output-bytes=31; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G19: check-freespace flags fixtures/bad-freespace-after-copy (changes freespace-before.txt) with E_ORDER
  CHECK: node tools/gates/wp-002/check-freespace.mjs --evidence tests/gates/WP-002/fixtures/bad-freespace-after-copy --must-flag E_ORDER
  EXPECT: CONTROL FLAGGED E_ORDER
  EVIDENCE: automatic-evidence=v1; definition-sha256=775d68af4b576e9ab080dbfbd08ce9ec125f6ced9732d3c3ecaa65a2dfb75d6e; exit=0; EXPECT=matched; output-sha256=bbd3faa4c79deca53a827da1bda505629234731c8ead3c459c93c63177d149bd; output-bytes=134; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G20: check-freespace flags fixtures/bad-freespace-not-enough (changes freespace-before.txt) with E_NOT_ENOUGH
  CHECK: node tools/gates/wp-002/check-freespace.mjs --evidence tests/gates/WP-002/fixtures/bad-freespace-not-enough --must-flag E_NOT_ENOUGH
  EXPECT: CONTROL FLAGGED E_NOT_ENOUGH
  EVIDENCE: automatic-evidence=v1; definition-sha256=a110ce28df2574f9976262772d63e50247ceb752c8be14b96bd0380c0b3731fd; exit=0; EXPECT=matched; output-sha256=b12a3eb29163e4c4e0fc76d38de5fdef594e540b954474fe9c509abf97b4c4c3; output-bytes=146; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G21: check-freespace-n10 passes on the synthetic good evidence set: the measured free space confirms the about-250-GB of §1.2 N10 (amount parsed from the snapshot)
  CHECK: node tools/gates/wp-002/check-freespace-n10.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: N10 FREE SPACE CONFIRMED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a8e2dacb4e93ef4f9744ba26426f22916a4838954b5b1798d296022adf01684b; exit=0; EXPECT=matched; output-sha256=6e67550be6bd4428a3a5702de33ac7a917d968acd6bc9194d2b03e530dbbb6ab; output-bytes=74; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G22: check-freespace-n10 flags fixtures/bad-n10-low (changes freespace-before.txt) with E_N10
  CHECK: node tools/gates/wp-002/check-freespace-n10.mjs --evidence tests/gates/WP-002/fixtures/bad-n10-low --must-flag E_N10
  EXPECT: CONTROL FLAGGED E_N10
  EVIDENCE: automatic-evidence=v1; definition-sha256=caa7ee8e77156a22b752a7ff9167ce6bdc55ae1ced39bc315913829c33a91553; exit=0; EXPECT=matched; output-sha256=0717ccd155b9e7cdc671428991765a057aef0046ace3fbbe0294b8cc9526ddc9; output-bytes=91; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G23: check-ck-launch passes on the synthetic good evidence set: the CK runs from the dev copy with MO2 as its parent and loads Starfield.esm and SFBGS003.esm
  CHECK: node tools/gates/wp-002/check-ck-launch.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: CK LAUNCH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=53b69653ac8b1e77d8b97793bde1e535a66684c5270a11150c8e0d317c7e633c; exit=0; EXPECT=matched; output-sha256=31f61a2b253ffd1241be066d6f44a2e2c9a7a9ea62a41744cca9567cecfe6d24; output-bytes=13; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G24: check-ck-launch flags fixtures/bad-ck-not-mo2 (changes ck-process.txt) with E_NOT_MO2
  CHECK: node tools/gates/wp-002/check-ck-launch.mjs --evidence tests/gates/WP-002/fixtures/bad-ck-not-mo2 --must-flag E_NOT_MO2
  EXPECT: CONTROL FLAGGED E_NOT_MO2
  EVIDENCE: automatic-evidence=v1; definition-sha256=517e912fe419083101581998f1a1eacfbf01dc3acdeeea57814eaad2bdd28a23; exit=0; EXPECT=matched; output-sha256=0eaf2afdb793897723aabf893d396687772492d2afa12d226450cca60990574d; output-bytes=125; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G25: check-ck-launch flags fixtures/bad-ck-no-sfbgs003 (changes ck-load.log) with E_MASTERS
  CHECK: node tools/gates/wp-002/check-ck-launch.mjs --evidence tests/gates/WP-002/fixtures/bad-ck-no-sfbgs003 --must-flag E_MASTERS
  EXPECT: CONTROL FLAGGED E_MASTERS
  EVIDENCE: automatic-evidence=v1; definition-sha256=9606f7ef5c2e0f066f82d09d8d4d4dac1278d8ea89a8089b6b3c5d01e382a12b; exit=0; EXPECT=matched; output-sha256=537981b484eaa5850934a622a5b9d0aa7b6db9144b318c80dc713a1455c9a9a0; output-bytes=75; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G26: check-sf1edit-readonly passes on the synthetic good evidence set: SF1Edit ran read-only on the dev copy (load finished, nothing saved, MO2 overwrite empty)
  CHECK: node tools/gates/wp-002/check-sf1edit-readonly.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: SF1EDIT READ-ONLY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f9d8c3637305441bcb472c6ab82147908a01486efac8503c999f8b6f9ce7f955; exit=0; EXPECT=matched; output-sha256=99acf9170d6f9a841791a7d3d65f747f0c4862bba93c6dfbae27a4d352292075; output-bytes=21; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G27: check-sf1edit-readonly flags fixtures/bad-sf1edit-overwrite (changes overwrite-after-sf1edit.txt) with E_OVERWRITE
  CHECK: node tools/gates/wp-002/check-sf1edit-readonly.mjs --evidence tests/gates/WP-002/fixtures/bad-sf1edit-overwrite --must-flag E_OVERWRITE
  EXPECT: CONTROL FLAGGED E_OVERWRITE
  EVIDENCE: automatic-evidence=v1; definition-sha256=db0e8f9ce481e05a0285ed9c06fed75a9cae24892700e8a6166446e4dd259912; exit=0; EXPECT=matched; output-sha256=932a7fd153962abac3d56e42ac85a13bd108ddb0522e02bf28c0ed60395e891b; output-bytes=122; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G28: check-sf1edit-readonly flags fixtures/bad-sf1edit-saved (changes sf1edit-session.log) with E_SAVED
  CHECK: node tools/gates/wp-002/check-sf1edit-readonly.mjs --evidence tests/gates/WP-002/fixtures/bad-sf1edit-saved --must-flag E_SAVED
  EXPECT: CONTROL FLAGGED E_SAVED
  EVIDENCE: automatic-evidence=v1; definition-sha256=59f652652ccff6640ad5bec5c90d7e3247f8dfde89e4de36cab9cac9555dadc9; exit=0; EXPECT=matched; output-sha256=73ae2dac3d38a42af41e48a95d5f8738552d51c60c4f1ed808f0ee57470f3b36; output-bytes=99; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G29: check-spriggit passes on the synthetic good evidence set: the Spriggit CLI under Tools\Spriggit prints the version tool-versions.json records
  CHECK: node tools/gates/wp-002/check-spriggit.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: SPRIGGIT PRINTS VERSION
  EVIDENCE: automatic-evidence=v1; definition-sha256=d34649ce607516b31c77d5dee2f8c9ff54b39ddc9945422eeeb537a312f08b61; exit=0; EXPECT=matched; output-sha256=a07e32ebf0aa373418590060a9849ba76135c927792dcf1481b85878846736d2; output-bytes=24; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G30: check-spriggit flags fixtures/bad-spriggit-mismatch (changes spriggit-version.txt) with E_MISMATCH
  CHECK: node tools/gates/wp-002/check-spriggit.mjs --evidence tests/gates/WP-002/fixtures/bad-spriggit-mismatch --must-flag E_MISMATCH
  EXPECT: CONTROL FLAGGED E_MISMATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=d6f5353733171d9a0093c2a8a0416c96c0d5cf67f5a33c5586f814aabbf30809; exit=0; EXPECT=matched; output-sha256=3effb8d953706d70ad4fef6718ab1faa42f69303cd549771d2e6ec558c95abf3; output-bytes=102; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G31: check-owned-snapshot passes on the synthetic good evidence set: the Owned-Creations snapshot mod exists, holds sfta01-06 and its hash list matches its files
  CHECK: node tools/gates/wp-002/check-owned-snapshot.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: OWNED SNAPSHOT MATCHES
  EVIDENCE: automatic-evidence=v1; definition-sha256=34a9d958f27108ce66c361e840d10fb7ae3ecba0330d4894d9ce3004268e6a1d; exit=0; EXPECT=matched; output-sha256=af46f1655a9963e5bc95d622b8a4d2130bb648437e79a72999c687558fe17aef; output-bytes=23; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G32: check-owned-snapshot flags fixtures/bad-owned-missing-sfta (changes owned-creations-hashes.csv) with E_REQUIRED
  CHECK: node tools/gates/wp-002/check-owned-snapshot.mjs --evidence tests/gates/WP-002/fixtures/bad-owned-missing-sfta --must-flag E_REQUIRED
  EXPECT: CONTROL FLAGGED E_REQUIRED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bfefb2c0ae166bfc1e2d5b6c291779d4e529d7817866d8118ef62647de81906c; exit=0; EXPECT=matched; output-sha256=42aebe74a7bcb0b16e853258ff630cc773cc6e92b561acdcc86172b1e203ba3d; output-bytes=192; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G33: check-owned-snapshot flags fixtures/bad-owned-unlisted-file (changes dev-listing.txt) with E_HASH_LIST
  CHECK: node tools/gates/wp-002/check-owned-snapshot.mjs --evidence tests/gates/WP-002/fixtures/bad-owned-unlisted-file --must-flag E_HASH_LIST
  EXPECT: CONTROL FLAGGED E_HASH_LIST
  EVIDENCE: automatic-evidence=v1; definition-sha256=f026ebad3815d6d9ad423cc24ffab1dc72650c2ab1ca9204c5c8398e97e0f285; exit=0; EXPECT=matched; output-sha256=3958ec1b282f658f1abcc9b24e05b7d691369e87311c97a439bfe8fceddaf7f1; output-bytes=135; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G34: check-rc-idle passes on the synthetic good evidence set: the Remote Control two-hour idle result is recorded with a measured idle of at least two hours
  CHECK: node tools/gates/wp-002/check-rc-idle.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: RC IDLE RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f65be65e576fe9928a8d9c117c7176f0f9291aa5ad06dda9d1b7b50814723c5d; exit=0; EXPECT=matched; output-sha256=bf2ae6e8325a3d3e8c1f9b7fdadebca398c22df74b42f2aa50141ebcd232bf81; output-bytes=17; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G35: check-rc-idle flags fixtures/bad-rc-idle-short (changes rc-idle.md) with E_TOO_SHORT
  CHECK: node tools/gates/wp-002/check-rc-idle.mjs --evidence tests/gates/WP-002/fixtures/bad-rc-idle-short --must-flag E_TOO_SHORT
  EXPECT: CONTROL FLAGGED E_TOO_SHORT
  EVIDENCE: automatic-evidence=v1; definition-sha256=951ac446973b46427b9a259242b31a7fce36e4eab2058f7b89dc6887bdd8f762; exit=0; EXPECT=matched; output-sha256=a602caeb2c56c46c08197cbf322a5abc0cfd87e125df4774c14821929202b739; output-bytes=88; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G36: check-no-ack passes on the synthetic good evidence set: AgentCreationKit is absent from the dev folder, the tool list and the MO2 executables
  CHECK: node tools/gates/wp-002/check-no-ack.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: NO AGENTCREATIONKIT
  EVIDENCE: automatic-evidence=v1; definition-sha256=b73e885416890dd29212299251b3e246c50e2dff09459460069bcac98382977d; exit=0; EXPECT=matched; output-sha256=54d43542ad8f99f5b2170e10a3a7edeadadbf77a1fd5c1c896b4c77de6b5c7c2; output-bytes=20; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G37: check-no-ack flags fixtures/bad-ack-present (changes dev-listing.txt) with E_ACK_PRESENT
  CHECK: node tools/gates/wp-002/check-no-ack.mjs --evidence tests/gates/WP-002/fixtures/bad-ack-present --must-flag E_ACK_PRESENT
  EXPECT: CONTROL FLAGGED E_ACK_PRESENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=92d948a3ceaf8e8a75de9d91928be810935875499169140753de13de416db7f3; exit=0; EXPECT=matched; output-sha256=18bfa00433c3be74fc391b6afddb26764d827da6a1989fb08c2810f25baea1f9; output-bytes=157; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G38: check-install-paths passes on the synthetic good evidence set: Python with the py launcher, git without lfs, Spriggit and CKPE sit at their recorded paths
  CHECK: node tools/gates/wp-002/check-install-paths.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: INSTALL PATHS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=86a48ca995b5b99783adebc6cde14879ea1ba5d35f8b826cee138ddc257126e2; exit=0; EXPECT=matched; output-sha256=4c1a885e1ed30a815abe4205cc6d64be1d80704d1d5cb6de3a78c49f4ceb8b76; output-bytes=17; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G39: check-install-paths flags fixtures/bad-install-store-python (changes py-launcher.txt, tool-versions.json) with E_PYTHON
  CHECK: node tools/gates/wp-002/check-install-paths.mjs --evidence tests/gates/WP-002/fixtures/bad-install-store-python --must-flag E_PYTHON
  EXPECT: CONTROL FLAGGED E_PYTHON
  EVIDENCE: automatic-evidence=v1; definition-sha256=f531da2ff5a2e4afc76511b6516693a6784d838a8a667728751c511deb4e6d4c; exit=0; EXPECT=matched; output-sha256=13a30430e6af223b83ce8346d6ea43a005a178d69a7da8f6ae0dbad2036c68b9; output-bytes=98; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G40: check-install-paths flags fixtures/bad-install-lfs-present (changes git-lfs.txt) with E_GIT_LFS
  CHECK: node tools/gates/wp-002/check-install-paths.mjs --evidence tests/gates/WP-002/fixtures/bad-install-lfs-present --must-flag E_GIT_LFS
  EXPECT: CONTROL FLAGGED E_GIT_LFS
  EVIDENCE: automatic-evidence=v1; definition-sha256=8a316f48cdc668e4f4e3368fbd8b369986495bdc2b6e75565526735615385785; exit=0; EXPECT=matched; output-sha256=fb58fefc24771eb441575db67cb5826e8b934513dfe25d738a86fab216684ba7; output-bytes=87; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G41: check-ck-before-copy passes on the synthetic good evidence set: the CK was fully installed or updated in Steam before the game copy, and the copy's CK is byte-identical
  CHECK: node tools/gates/wp-002/check-ck-before-copy.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: CK UPDATED BEFORE COPY
  EVIDENCE: automatic-evidence=v1; definition-sha256=4409e9f9fa1fb7129e0c701744ee5f7ac8964a5495f5d119b9fd2ee858bfa16e; exit=0; EXPECT=matched; output-sha256=9ba6b8ba8f0bf80c662f09ebe3185b063d902a99754b0f7f8c46233b2500c1ae; output-bytes=23; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G42: check-ck-before-copy flags fixtures/bad-ck-updated-after-copy (changes appmanifest_2722710.acf) with E_ORDER
  CHECK: node tools/gates/wp-002/check-ck-before-copy.mjs --evidence tests/gates/WP-002/fixtures/bad-ck-updated-after-copy --must-flag E_ORDER
  EXPECT: CONTROL FLAGGED E_ORDER
  EVIDENCE: automatic-evidence=v1; definition-sha256=690e145bc7083470f8ace4abb21e487aea185ede46d20fc54ec9b289e14763f0; exit=0; EXPECT=matched; output-sha256=1f3b542c97d81ea071b7ef13b9b870cbf482dd51ee323b7bd6fe8a41403f416f; output-bytes=140; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G43: check-mo2-fresh passes on the synthetic good evidence set: MO2 was downloaded fresh from its GitHub release page this session and the Starfield plugin fix is recorded as skipped (option a) (contract rev 6)
  CHECK: node tools/gates/wp-002/check-mo2-fresh.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: MO2 FRESH DOWNLOAD
  EVIDENCE: automatic-evidence=v1; definition-sha256=899d462fff581a0e7bb8429fc961114e7c51d576ca8bc2b53ac9d6ea0a2112c6; exit=0; EXPECT=matched; output-sha256=2b7342e558083efc52164ccb7ace019a0dd11fa12f6b19564c0d4e7e27b97489; output-bytes=19; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G44: check-mo2-fresh flags fixtures/bad-mo2-not-fresh (changes mo2-download.md) with E_NOT_FRESH
  CHECK: node tools/gates/wp-002/check-mo2-fresh.mjs --evidence tests/gates/WP-002/fixtures/bad-mo2-not-fresh --must-flag E_NOT_FRESH
  EXPECT: CONTROL FLAGGED E_NOT_FRESH
  EVIDENCE: automatic-evidence=v1; definition-sha256=59548fc427d9c9cebe768d1b60e3b116ebc620ae09cf3e954173c74c39574025; exit=0; EXPECT=matched; output-sha256=ff8be4da471bd47aff7ed66292e6925951d0488d61d59e598b8a1c96ac759126; output-bytes=128; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G45: check-mo2-fresh flags fixtures/bad-mo2-wrong-source (changes mo2-download.md) with E_URL
  CHECK: node tools/gates/wp-002/check-mo2-fresh.mjs --evidence tests/gates/WP-002/fixtures/bad-mo2-wrong-source --must-flag E_URL
  EXPECT: CONTROL FLAGGED E_URL
  EVIDENCE: automatic-evidence=v1; definition-sha256=fac6ddaa1240674f9825d42e161d2f6c8163d8169c154f1bab5f201aded278fd; exit=0; EXPECT=matched; output-sha256=f8dc67126d1b277907ff4cd51ba090802b068757c86879095a8c66f72e029565; output-bytes=231; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G46: check-steam-path passes on the synthetic good evidence set: the Steam install path is recorded and is the game copy's source per libraryfolders.vdf
  CHECK: node tools/gates/wp-002/check-steam-path.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: STEAM PATH RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=79cd737f82349fc6e42ba6366df0bd842355c2fd37822d7bfe484b59fccc92bb; exit=0; EXPECT=matched; output-sha256=5a41f066ce6d5de1c0a6d793d4099f1b2a524d2db7848066f5deabe76b1cfd13; output-bytes=20; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G47: check-steam-path flags fixtures/bad-steam-wrong-library (changes steam-path.txt) with E_LIBRARY
  CHECK: node tools/gates/wp-002/check-steam-path.mjs --evidence tests/gates/WP-002/fixtures/bad-steam-wrong-library --must-flag E_LIBRARY
  EXPECT: CONTROL FLAGGED E_LIBRARY
  EVIDENCE: automatic-evidence=v1; definition-sha256=a3ddef4896a7d3e71461f25e2674e738c4f76db9e92cd8f0a326431f74e13b47; exit=0; EXPECT=matched; output-sha256=52a75f0cd995226ddd373a5b4093cb944f05e6771639c5470a1fc6397a0b42e8; output-bytes=230; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G48: check-game-build passes on the synthetic good evidence set: the game build is recorded as the milestone pin and meets the §2.11 target
  CHECK: node tools/gates/wp-002/check-game-build.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: GAME BUILD PINNED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8ba0dc24d9224db79e598025586465d64ed23850ca5733bd3cb409add8d1b435; exit=0; EXPECT=matched; output-sha256=21fdd379eaf9934ca70d52a03a89a6dec55ee3b6a0852decebf3843f52c8d6a2; output-bytes=18; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G49: check-game-build flags fixtures/bad-game-build-mismatch (changes game-build.txt) with E_MISMATCH
  CHECK: node tools/gates/wp-002/check-game-build.mjs --evidence tests/gates/WP-002/fixtures/bad-game-build-mismatch --must-flag E_MISMATCH
  EXPECT: CONTROL FLAGGED E_MISMATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=62681f837b79cb1fd1d735729628db8da72444b5b5721f8329b7fa572be75f1f; exit=0; EXPECT=matched; output-sha256=270ed97350a23b46840ec90e75bb915d0e8d5cf26c2b4ebc7db333c7a30084db; output-bytes=115; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G50: check-dev-setup passes on the synthetic good evidence set: the dev folder, profiles (lockedorder, local saves and INIs, StarfieldCustom.ini) and MO2 executables match plan/03 §3.1 and §3.3
  CHECK: node tools/gates/wp-002/check-dev-setup.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: DEV SETUP MATCHES 3.1 3.3
  EVIDENCE: automatic-evidence=v1; definition-sha256=9a30a4109c22231c90ce1ee95e7e8ce0f290934f68fe5c3a12aee4ef3082cb03; exit=0; EXPECT=matched; output-sha256=72bb409658fd6abed5b283497fe8bd91e5d0086baddd99247e3008487a62598b; output-bytes=26; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G51: check-dev-setup flags fixtures/bad-dev-no-lockedorder (changes dev-config/profiles/SkTr-dev/lockedorder.txt) with E_PROFILE
  CHECK: node tools/gates/wp-002/check-dev-setup.mjs --evidence tests/gates/WP-002/fixtures/bad-dev-no-lockedorder --must-flag E_PROFILE
  EXPECT: CONTROL FLAGGED E_PROFILE
  EVIDENCE: automatic-evidence=v1; definition-sha256=9d5c8dfe3102db66ea95c8263cfe11d0f99bbcfac9463aa0c5942b4879854518; exit=0; EXPECT=matched; output-sha256=5c79896a906ce0d72553bae1e0814da98023e4b67c8f22fd5b8d601e6d2d3a33; output-bytes=109; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G52: check-dev-setup flags fixtures/bad-dev-local-saves-off (changes dev-config/profiles/SkTr-vanilla/settings.ini) with E_LOCAL
  CHECK: node tools/gates/wp-002/check-dev-setup.mjs --evidence tests/gates/WP-002/fixtures/bad-dev-local-saves-off --must-flag E_LOCAL
  EXPECT: CONTROL FLAGGED E_LOCAL
  EVIDENCE: automatic-evidence=v1; definition-sha256=28571d1b33c147d7fd094ee493c3fa296f1e20f484f475555c6d33246e9eff7f; exit=0; EXPECT=matched; output-sha256=47ec5527c4194872792373309d3636457aa631a5128b1fb155d0bb5fd3618a5e; output-bytes=84; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G53: check-dev-setup flags fixtures/bad-dev-exe-sfse (changes dev-config/ModOrganizer.ini) with E_EXE
  CHECK: node tools/gates/wp-002/check-dev-setup.mjs --evidence tests/gates/WP-002/fixtures/bad-dev-exe-sfse --must-flag E_EXE
  EXPECT: CONTROL FLAGGED E_EXE
  EVIDENCE: automatic-evidence=v1; definition-sha256=bf00f6ee92d9527973061c941ad3237f2c3f3e8996a9a2be17de59445b2b1943; exit=0; EXPECT=matched; output-sha256=6b4cff64a084fcd6568853ead6674919a8717d766bbabe1398cf68f8a515575a; output-bytes=199; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G54: check-dev-setup flags fixtures/bad-dev-fresh-extra-ini (changes dev-config/profiles/SkTr-fresh/StarfieldCustom.ini) with E_INI
  CHECK: node tools/gates/wp-002/check-dev-setup.mjs --evidence tests/gates/WP-002/fixtures/bad-dev-fresh-extra-ini --must-flag E_INI
  EXPECT: CONTROL FLAGGED E_INI
  EVIDENCE: automatic-evidence=v1; definition-sha256=1f79811baabe6da27698c26f2acf7e5e5f46333375377fc52bbb3fa822e1a9c9; exit=0; EXPECT=matched; output-sha256=a571a5ebdbceb104cbac2a9f62a232e7a62255cf43fed688ca3e600574e2bc1d; output-bytes=137; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G55: check-no-sfse passes on the synthetic good evidence set: no SFSE loader, SFSE folder, ASI or DLL plugin is in the dev copy, its mods or its MO2 executables
  CHECK: node tools/gates/wp-002/check-no-sfse.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: NO SFSE IN DEV
  EVIDENCE: automatic-evidence=v1; definition-sha256=3b01cb4c3b304f29449ae89204774da65da44e8b501eeb5e49fbddd07336a480; exit=0; EXPECT=matched; output-sha256=f3c46033ee62c30d994c7cdd90f245c1e809c7604f227ac878ea636f55a11bec; output-bytes=15; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G56: check-no-sfse flags fixtures/bad-sfse-loader (changes dev-listing.txt) with E_SFSE_LOADER
  CHECK: node tools/gates/wp-002/check-no-sfse.mjs --evidence tests/gates/WP-002/fixtures/bad-sfse-loader --must-flag E_SFSE_LOADER
  EXPECT: CONTROL FLAGGED E_SFSE_LOADER
  EVIDENCE: automatic-evidence=v1; definition-sha256=74cbfaf39415c42d11e17a8d263641824544662c98a466f1a6e80732c6fab963; exit=0; EXPECT=matched; output-sha256=5e5abcc82b836744b1b78e2a7d835ed0aaaae99bc487ab390ceffd5d435e1236; output-bytes=73; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G57: check-no-sfse flags fixtures/bad-sfse-dll-in-mod (changes dev-listing.txt) with E_DLL_PLUGIN
  CHECK: node tools/gates/wp-002/check-no-sfse.mjs --evidence tests/gates/WP-002/fixtures/bad-sfse-dll-in-mod --must-flag E_DLL_PLUGIN
  EXPECT: CONTROL FLAGGED E_DLL_PLUGIN
  EVIDENCE: automatic-evidence=v1; definition-sha256=c5950f2fec0bd33b72103c50a05a40fed17862afb4b033867c16d810b1a392da; exit=0; EXPECT=matched; output-sha256=8a8c0a63708270e675f6107446da9c73f088b699352f31c4784ac3542381c108; output-bytes=230; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G58: check-wabbajack-unchanged passes on the synthetic good evidence set: the Wabbajack instance's top level and profiles are equal before and after the session
  CHECK: node tools/gates/wp-002/check-wabbajack-unchanged.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: WABBAJACK UNCHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a6989e3970336016269f0eb54055593d652d56eaed0fbae3087551bec9541fd8; exit=0; EXPECT=matched; output-sha256=15f6e8e5a577061c406267ad4628db14043e6d03df15fd331cd81b63f7ae01e9; output-bytes=20; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G59: check-wabbajack-unchanged flags fixtures/bad-wabbajack-changed (changes wabbajack-listing-after.txt) with E_CHANGED
  CHECK: node tools/gates/wp-002/check-wabbajack-unchanged.mjs --evidence tests/gates/WP-002/fixtures/bad-wabbajack-changed --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=43007eb0f4fb8dd52ac992901d3469ceb1666140b441b43244bb4b0c4eaa9979; exit=0; EXPECT=matched; output-sha256=bf0546fcdf7af50e2e232c34e69f8a9e9befde6e3e24f625ce0e78c0af49de0d; output-bytes=93; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G60: check-ck-paths passes on the synthetic good evidence set: SkTr-ck and SkipTracer-work exist, SkTr-ck enables only the allowed plugins, and the CK's plugin, pex and fragment landing paths plus FaceGen and voice folders and the start-from-MO2 decision are recorded
  CHECK: node tools/gates/wp-002/check-ck-paths.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: CK PATHS RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=5a1d007a6314221a60eb9d884b3fed3f44894b84eac7aa71caf7d2d4c68e0945; exit=0; EXPECT=matched; output-sha256=060783fa85dc335bbcab6c69a76326d0f25d18c35a4b2e5643cb2487bcbafa29; output-bytes=18; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G61: check-ck-paths flags fixtures/bad-ck-paths-not-landed (changes overwrite-after-ck.txt) with E_NOT_LANDED
  CHECK: node tools/gates/wp-002/check-ck-paths.mjs --evidence tests/gates/WP-002/fixtures/bad-ck-paths-not-landed --must-flag E_NOT_LANDED
  EXPECT: CONTROL FLAGGED E_NOT_LANDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=424d2a97d32b2e24be6b983776c42964eab79532f79dc73a2855e11714c54fc4; exit=0; EXPECT=matched; output-sha256=73bb1b6e475349c6b96d70b688db0f4785a19995f63169886e92a8424a1a107e; output-bytes=423; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G62: check-ck-paths flags fixtures/bad-ck-profile-extra-plugin (changes dev-config/profiles/SkTr-ck/plugins.txt) with E_CK_PLUGINS
  CHECK: node tools/gates/wp-002/check-ck-paths.mjs --evidence tests/gates/WP-002/fixtures/bad-ck-profile-extra-plugin --must-flag E_CK_PLUGINS
  EXPECT: CONTROL FLAGGED E_CK_PLUGINS
  EVIDENCE: automatic-evidence=v1; definition-sha256=88a33919f75e00d59499f79b162e06765e3ae293655284fb594b97b778dcaed7; exit=0; EXPECT=matched; output-sha256=c7f25f5d3d666c58287528b2967008329327999a9707f4deaee692c34203e2ec; output-bytes=142; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G63: check-ck-ini-ckpe passes on the synthetic good evidence set: CreationKitCustom.ini holds the §3.3 settings in the dev copy's root and its text is in the toolchain part, and CKPE version, files and patch list are recorded
  CHECK: node tools/gates/wp-002/check-ck-ini-ckpe.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: CK INI AND CKPE RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=e24c2d2711b588c67d52664a47a46ac44e43b68018ea4142a147159868cd1e3e; exit=0; EXPECT=matched; output-sha256=362443c3f7c6c7f9ca95b96832057e9d10498a3381a043cfbefda70d5ff93450; output-bytes=25; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G64: check-ck-ini-ckpe flags fixtures/bad-ck-ini-no-multimaster (changes creationkitcustom-ini.txt) with E_INI
  CHECK: node tools/gates/wp-002/check-ck-ini-ckpe.mjs --evidence tests/gates/WP-002/fixtures/bad-ck-ini-no-multimaster --must-flag E_INI
  EXPECT: CONTROL FLAGGED E_INI
  EVIDENCE: automatic-evidence=v1; definition-sha256=08b0706548ac3ffe8850447973d09d6d8bf62945f984466c7c0896180b13ef41; exit=0; EXPECT=matched; output-sha256=4de352be6847367ee8459235646aa283d082bcd1190806418bc4b47725b5f76c; output-bytes=180; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G65: check-ck-ini-ckpe flags fixtures/bad-ck-ini-not-in-toolchain (changes toolchain.md) with E_TOOLCHAIN
  CHECK: node tools/gates/wp-002/check-ck-ini-ckpe.mjs --evidence tests/gates/WP-002/fixtures/bad-ck-ini-not-in-toolchain --must-flag E_TOOLCHAIN
  EXPECT: CONTROL FLAGGED E_TOOLCHAIN
  EVIDENCE: automatic-evidence=v1; definition-sha256=c1e0dc50fb86dc7c0546fc06c9dde159cb00166a179d5f7cf93ccec9578148ab; exit=0; EXPECT=matched; output-sha256=b5e8ed516b3e96b4b4e0c5c97cd8ac1dabce0a8cc283ebc3acfaf09eb77c06ac; output-bytes=112; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G66: check-ckpe-not-in-game passes on the synthetic good evidence set: Starfield.exe started from the dev copy loads no CKPE module
  CHECK: node tools/gates/wp-002/check-ckpe-not-in-game.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: NO CKPE MODULE IN GAME
  EVIDENCE: automatic-evidence=v1; definition-sha256=4e934e6769a00e7f8c1f2b9b7a3c01a726f6cae70e0276492afad7455e00fa2d; exit=0; EXPECT=matched; output-sha256=e91a8496c9d12a7c25c3bc64b15d479a9c4d7a99c4178a7802bae2718be03219; output-bytes=23; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G67: check-ckpe-not-in-game flags fixtures/bad-ckpe-in-game (changes starfield-modules.txt) with E_CKPE_LOADED
  CHECK: node tools/gates/wp-002/check-ckpe-not-in-game.mjs --evidence tests/gates/WP-002/fixtures/bad-ckpe-in-game --must-flag E_CKPE_LOADED
  EXPECT: CONTROL FLAGGED E_CKPE_LOADED
  EVIDENCE: automatic-evidence=v1; definition-sha256=71b35536c32e3a3d668e9fa7928513ed53db9f4f19e50de7727866b80c6befa1; exit=0; EXPECT=matched; output-sha256=1720847186a250d400387d759fca7e1e3564184ddd9f1b08baa2eb6e0488131c; output-bytes=107; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G68: check-real-saves passes on the synthetic good evidence set: Stephen's real Saves and INIs hash equal before and after one dev session, and the session's save landed in the profile
  CHECK: node tools/gates/wp-002/check-real-saves.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: REAL SAVES AND INIS UNCHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=326edceb5f6fb06a480a44041936b5cd601b3c44c1b4b9d8eb64e32d5055887c; exit=0; EXPECT=matched; output-sha256=c8a4e03026d2627ef52a1874bd6861d80b88f70bb39a7da061bc9a9b00190ffb; output-bytes=30; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G69: check-real-saves flags fixtures/bad-real-ini-changed (changes real-saves-ini-hashes-after.txt) with E_CHANGED
  CHECK: node tools/gates/wp-002/check-real-saves.mjs --evidence tests/gates/WP-002/fixtures/bad-real-ini-changed --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=4c2e1e9d0dd296d2e59e1fd338374b35e344949501d7a2fd0fae45524c668b36; exit=0; EXPECT=matched; output-sha256=d7847521d549d93981e3ba18d75406746077d33ad4be970fa9769901f98a489e; output-bytes=88; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G70: check-real-saves flags fixtures/bad-real-saves-not-local (changes profile-saves-after.txt) with E_LOCAL
  CHECK: node tools/gates/wp-002/check-real-saves.mjs --evidence tests/gates/WP-002/fixtures/bad-real-saves-not-local --must-flag E_LOCAL
  EXPECT: CONTROL FLAGGED E_LOCAL
  EVIDENCE: automatic-evidence=v1; definition-sha256=3fb0339bf0a34c0a734663bed2b2e861657f6478abb6b4d30ebd1d0f65b745cf; exit=0; EXPECT=matched; output-sha256=c31401d5684b0ac2cf3c14bce5597546dbed067d128f8695fcc0314563708b17; output-bytes=159; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G71: check-sf1edit-source passes on the synthetic good evidence set: SF1Edit is the one file §1.2 N11 names, copied alone with equal SHA-256
  CHECK: node tools/gates/wp-002/check-sf1edit-source.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: SF1EDIT IS THE NAMED FILE
  EVIDENCE: automatic-evidence=v1; definition-sha256=d1b82d8c07914becd78e51c791ee17ea69312c9da739d4ffc790d27356c94e15; exit=0; EXPECT=matched; output-sha256=7329c23fdfd213c56dd5bea91b39e3098b257215927d4c3436c48313835ec0b8; output-bytes=26; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G72: check-sf1edit-source flags fixtures/bad-sf1edit-other-source (changes sf1edit-source.md) with E_SOURCE
  CHECK: node tools/gates/wp-002/check-sf1edit-source.mjs --evidence tests/gates/WP-002/fixtures/bad-sf1edit-other-source --must-flag E_SOURCE
  EXPECT: CONTROL FLAGGED E_SOURCE
  EVIDENCE: automatic-evidence=v1; definition-sha256=2ecbe0ae0428674acd8554b0ae14246b5165220f7dde93feb66e7fb4ead11c97; exit=0; EXPECT=matched; output-sha256=cd070d9f3e34d00b68ec14df6d0fd8014ef9d97311e2e8e20e408fecd949bc9f; output-bytes=156; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G73: check-sf1edit-source flags fixtures/bad-sf1edit-extra-dll (changes dev-listing.txt) with E_EXTRA
  CHECK: node tools/gates/wp-002/check-sf1edit-source.mjs --evidence tests/gates/WP-002/fixtures/bad-sf1edit-extra-dll --must-flag E_EXTRA
  EXPECT: CONTROL FLAGGED E_EXTRA
  EVIDENCE: automatic-evidence=v1; definition-sha256=14b7e4dc2371ec82dc93149ac80b5121cf211d615a2b271115da96f590c4f856; exit=0; EXPECT=matched; output-sha256=4c90a23bc80ae68bb5b38abedc6f2ac25c504dc61bcfa8992af28a1ecbd00c7b; output-bytes=98; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G74: check-terran-armada passes on the synthetic good evidence set: SFBGS050.esm is in the dev copy and in the owned snapshot hash list
  CHECK: node tools/gates/wp-002/check-terran-armada.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: TERRAN ARMADA PRESENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=c4972a4b6815932efa1f8bc34275569fad83c6700441b3eb2ffd71cb7abdcd43; exit=0; EXPECT=matched; output-sha256=5a5b357e32151d88d443f393279655f83de71cac7f6403a60fc38621c612e9e8; output-bytes=22; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G75: check-terran-armada flags fixtures/bad-ta-missing (changes owned-creations-hashes.csv) with E_NOT_IN_SNAPSHOT
  CHECK: node tools/gates/wp-002/check-terran-armada.mjs --evidence tests/gates/WP-002/fixtures/bad-ta-missing --must-flag E_NOT_IN_SNAPSHOT
  EXPECT: CONTROL FLAGGED E_NOT_IN_SNAPSHOT
  EVIDENCE: automatic-evidence=v1; definition-sha256=9504bbeb1285f9ca3f55d2be30a3ceea00de704a2ecfab8347398092243f5c08; exit=0; EXPECT=matched; output-sha256=7f24dfa4ba252eca7afc814b8f3f58b2e9fb34696675023a3b1cdfa3421797ef; output-bytes=104; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G76: check-night-settings passes on the synthetic good evidence set: sleep never on AC, screen lock off, Windows Update paused, crash dumps for Starfield and the CK, audio output recorded
  CHECK: node tools/gates/wp-002/check-night-settings.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: NIGHT SETTINGS SET
  EVIDENCE: automatic-evidence=v1; definition-sha256=bffb412cb752d493c50c688b66066a783c55cfd8f85fe22b235da3ad2b19fa12; exit=0; EXPECT=matched; output-sha256=7b14774fb899752889c21357befd05f45a3d25b992e7e0839d4a2988a3d929de; output-bytes=19; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G77: check-night-settings flags fixtures/bad-night-sleep-on (changes powercfg-sleep.txt) with E_SLEEP
  CHECK: node tools/gates/wp-002/check-night-settings.mjs --evidence tests/gates/WP-002/fixtures/bad-night-sleep-on --must-flag E_SLEEP
  EXPECT: CONTROL FLAGGED E_SLEEP
  EVIDENCE: automatic-evidence=v1; definition-sha256=accb7022d5534ee2c0b7c5433b8d4eb485a6e18fff4fecb4e98390503f0ccc40; exit=0; EXPECT=matched; output-sha256=d6f1f3b15efb34454218d1bab49a16ffea99171a41d2a35b13c5ff203cb5fbd3; output-bytes=77; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G78: check-night-settings flags fixtures/bad-night-no-ck-dumps (changes localdumps-reg.txt) with E_DUMPS
  CHECK: node tools/gates/wp-002/check-night-settings.mjs --evidence tests/gates/WP-002/fixtures/bad-night-no-ck-dumps --must-flag E_DUMPS
  EXPECT: CONTROL FLAGGED E_DUMPS
  EVIDENCE: automatic-evidence=v1; definition-sha256=9dbe989025840f0010f613da6821d093b786bb3d5e509056826b4f33643611e6; exit=0; EXPECT=matched; output-sha256=f6e94de9b9bd38bc528155340c3b8801aa3bb04f10ee50aa5f1842a628509c70; output-bytes=72; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G79: check-admin-installs passes on the synthetic good evidence set: the admin-install list is empty or every item is done by Stephen with a time
  CHECK: node tools/gates/wp-002/check-admin-installs.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: ADMIN LIST EMPTY OR DONE
  EVIDENCE: automatic-evidence=v1; definition-sha256=ccf6098485920937420eb41511fedca718ca9a2acac70644f8547c7185d2b0f8; exit=0; EXPECT=matched; output-sha256=fe36ff0401cfc6b512664ce17da79353251a199f087f186740145984c3b31b92; output-bytes=25; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G80: check-admin-installs flags fixtures/bad-admin-not-done (changes admin-installs.md) with E_NOT_DONE
  CHECK: node tools/gates/wp-002/check-admin-installs.mjs --evidence tests/gates/WP-002/fixtures/bad-admin-not-done --must-flag E_NOT_DONE
  EXPECT: CONTROL FLAGGED E_NOT_DONE
  EVIDENCE: automatic-evidence=v1; definition-sha256=eb56a4d3a59ad5529f3fed36457cf5dce461ba3a9ce0400e597d885a30c3efd9; exit=0; EXPECT=matched; output-sha256=6b0fbd942d6d39638920888c4ecc4ac7b10b1018fa72f567a67d697ebe79a61c; output-bytes=152; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G81: check-first-hour passes on the synthetic good evidence set: every FH row of §3.7 has its own result, existing evidence paths and a contradicts-plan answer (rev 5: FH-8b left out, FH-4 recorded as blocked)
  CHECK: node tools/gates/wp-002/check-first-hour.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: FIRST HOUR TABLE COMPLETE
  EVIDENCE: automatic-evidence=v1; definition-sha256=82830ac159df2559fefb7b7114b91fc30aba3c658a8add803a9a2eba94d17e5f; exit=0; EXPECT=matched; output-sha256=49c6cdafedb142841359e21a9941fc79c63f77da86cf5dcef1ee415387582cad; output-bytes=26; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G82: check-first-hour flags fixtures/bad-first-hour-no-evidence (changes fh/FH-05.md) with E_EVIDENCE_MISSING
  CHECK: node tools/gates/wp-002/check-first-hour.mjs --evidence tests/gates/WP-002/fixtures/bad-first-hour-no-evidence --must-flag E_EVIDENCE_MISSING
  EXPECT: CONTROL FLAGGED E_EVIDENCE_MISSING
  EVIDENCE: automatic-evidence=v1; definition-sha256=6ff26d14c2897295dd499fad5fc7eef27e9e664b25ed2ebd2c20f4ce888122a2; exit=0; EXPECT=matched; output-sha256=b682f076ded8c88341358c493ffa8672e0d6e0bfb620b99ba56b7fbcb71a54f7; output-bytes=98; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G83: check-first-hour flags fixtures/bad-first-hour-plan03-order (changes first-hour.md) with E_WRONG_TEST
  CHECK: node tools/gates/wp-002/check-first-hour.mjs --evidence tests/gates/WP-002/fixtures/bad-first-hour-plan03-order --must-flag E_WRONG_TEST
  EXPECT: CONTROL FLAGGED E_WRONG_TEST
  EVIDENCE: automatic-evidence=v1; definition-sha256=f590590c6e3230eedbf1b4ed9e82889492d1bbbb2a137ad42a665b7b18a80956; exit=0; EXPECT=matched; output-sha256=f723577f93d751c379ab9559cfba72339031adccec43f9c5ae50efe43c9e820e; output-bytes=286; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G84: check-first-hour flags fixtures/bad-first-hour-pending (changes first-hour.md) with E_NO_RESULT
  CHECK: node tools/gates/wp-002/check-first-hour.mjs --evidence tests/gates/WP-002/fixtures/bad-first-hour-pending --must-flag E_NO_RESULT
  EXPECT: CONTROL FLAGGED E_NO_RESULT
  EVIDENCE: automatic-evidence=v1; definition-sha256=1ff38d3a288927addfe1d088caf445451bfb5c2f95d51be6ea6425d5e42a4a8e; exit=0; EXPECT=matched; output-sha256=f7c80716fcf35b027e064206da9de32e72a9fc8d5a12d6f55b10bee62b360e96; output-bytes=58; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G85: check-toolchain-part passes on the synthetic good evidence set: the toolchain part fills every §2.11 Pinned cell with the recorded versions and every recorded-shell item
  CHECK: node tools/gates/wp-002/check-toolchain-part.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: TOOLCHAIN PART FILLED
  EVIDENCE: automatic-evidence=v1; definition-sha256=13cd173685e0acdded868a892012c212ca120a6977b7221d7adea90ecf5bc95c; exit=0; EXPECT=matched; output-sha256=e01369a76fcb30a2d3ccbb2389e5ff966a059c4881d1a6b0eb2ccd3d47433947; output-bytes=22; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G86: check-toolchain-part flags fixtures/bad-toolchain-empty-pin (changes toolchain.md) with E_EMPTY
  CHECK: node tools/gates/wp-002/check-toolchain-part.mjs --evidence tests/gates/WP-002/fixtures/bad-toolchain-empty-pin --must-flag E_EMPTY
  EXPECT: CONTROL FLAGGED E_EMPTY
  EVIDENCE: automatic-evidence=v1; definition-sha256=1f8fd4e954679c324bcaf406c5ad1019356bbd1f986b8663c793c8ff5a5bd465; exit=0; EXPECT=matched; output-sha256=9874c79ac3139f89af3abe9ef53b772f8596a31497abe5f88e4f92be198c414c; output-bytes=68; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G87: check-tool-versions flags fixtures/bad-tool-mo2-fix-missing (changes tool-versions.json) with E_MISSING_TOOL (contract rev 7: the plugin-fix row with no entry)
  CHECK: node tools/gates/wp-002/check-tool-versions.mjs --evidence tests/gates/WP-002/fixtures/bad-tool-mo2-fix-missing --must-flag E_MISSING_TOOL
  EXPECT: CONTROL FLAGGED E_MISSING_TOOL
  EVIDENCE: automatic-evidence=v1; definition-sha256=b7553188d377217a1d2a333c6e0eb6d1ad1ee286215cbdafe920d4a754fd9240; exit=0; EXPECT=matched; output-sha256=54568fdfc045b296705d44695cc47574b3b36d40b2217bb20b2587eba0424d92; output-bytes=114; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G88: check-tool-versions flags fixtures/bad-tool-mo2-fix-status (changes tool-versions.json) with E_STATUS (contract rev 7: plugin fix status "skipped", not "skipped (option a)")
  CHECK: node tools/gates/wp-002/check-tool-versions.mjs --evidence tests/gates/WP-002/fixtures/bad-tool-mo2-fix-status --must-flag E_STATUS
  EXPECT: CONTROL FLAGGED E_STATUS
  EVIDENCE: automatic-evidence=v1; definition-sha256=685fb745d5ca32c85976b3bbd14929ea27a53c78f57501be905de108b2727587; exit=0; EXPECT=matched; output-sha256=19c51d47c4eec5f168b3cdc085fa3f9cbc7dcee1885d6ab9853593711287e171; output-bytes=114; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G89: check-ck-ini-ckpe flags fixtures/bad-ck-ini-no-facegen (changes creationkitcustom-ini.txt) with E_INI (contract rev 7: no FaceGen key and no facegen_ini_key finding)
  CHECK: node tools/gates/wp-002/check-ck-ini-ckpe.mjs --evidence tests/gates/WP-002/fixtures/bad-ck-ini-no-facegen --must-flag E_INI
  EXPECT: CONTROL FLAGGED E_INI
  EVIDENCE: automatic-evidence=v1; definition-sha256=6273fd486ac3eb64c760715ae97799db43f6fa27ebf7eaf9c8e133205cf92d16; exit=0; EXPECT=matched; output-sha256=cab25f76346be77f3a4f770eabb3ea2c59e867885fbafc50adebdb1a9c5eb62d; output-bytes=236; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G90: check-mo2-fresh flags fixtures/bad-mo2-fix-unrecorded (changes mo2-download.md) with E_FIX (contract rev 6: neither the skip nor a fix download recorded)
  CHECK: node tools/gates/wp-002/check-mo2-fresh.mjs --evidence tests/gates/WP-002/fixtures/bad-mo2-fix-unrecorded --must-flag E_FIX
  EXPECT: CONTROL FLAGGED E_FIX
  EVIDENCE: automatic-evidence=v1; definition-sha256=eade9e5328e3325958aaa04a49c26134057cf25fbd58d904989a1014a199818e; exit=0; EXPECT=matched; output-sha256=5629cf4ddcc2f70aa45e06d889515d3ccc4cb6b9ebfa733c8a134590e859333c; output-bytes=362; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G91: check-mo2-fresh flags fixtures/bad-mo2-fix-not-fresh (changes mo2-download.md) with E_NOT_FRESH (contract rev 6: a fix download recorded, but not fresh)
  CHECK: node tools/gates/wp-002/check-mo2-fresh.mjs --evidence tests/gates/WP-002/fixtures/bad-mo2-fix-not-fresh --must-flag E_NOT_FRESH
  EXPECT: CONTROL FLAGGED E_NOT_FRESH
  EVIDENCE: automatic-evidence=v1; definition-sha256=7ebb2a24a72e167e5bd57f2346b751279d791ec1d20aaa19b7943244a0a14a1e; exit=0; EXPECT=matched; output-sha256=e2599202077f4c2361dc00fc53357365c4a6bfccf56d8ef93c50c76a9aab260e; output-bytes=145; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G92: check-wabbajack-unchanged flags fixtures/bad-wabbajack-no-profiles (changes wabbajack-listing-after.txt) with E_FORMAT (contract rev 6: the after listing does not cover the profiles folder)
  CHECK: node tools/gates/wp-002/check-wabbajack-unchanged.mjs --evidence tests/gates/WP-002/fixtures/bad-wabbajack-no-profiles --must-flag E_FORMAT
  EXPECT: CONTROL FLAGGED E_FORMAT
  EVIDENCE: automatic-evidence=v1; definition-sha256=4d8aaecdeb7fdb23ab73a9f6790e6cb4a28e793b1a4a982f7e8ee9055a9f7cb1; exit=0; EXPECT=matched; output-sha256=b38d98a5a2652a65a1104d1b5c297051a69e45c85141571e564bf7f3f475e12d; output-bytes=238; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G93: check-contentcatalog passes on the synthetic good evidence set (m0 contract rev 5, FH-11): ContentCatalog.txt and Pipeline.cache were copied to a folder under E:\SkipTracerBackup\ before the dev session, ContentCatalog.txt was restored after it, and its hash after the restore equals its hash before the session
  CHECK: node tools/gates/wp-002/check-contentcatalog.mjs --evidence tests/gates/WP-002/fixtures/good
  EXPECT: CONTENTCATALOG BACKED UP AND RESTORED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d7721430331045ffdff192807bbe1fb716d429e736800ed0751d6a2ef2643338; exit=0; EXPECT=matched; output-sha256=3e5af51e8455c9e15fa64a5496ddc3efae8c64d8e37971ce1a140af946b084a9; output-bytes=89; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G94: check-contentcatalog flags fixtures/bad-cc-restore-differs (changes localappdata-restored.txt) with E_CHANGED (rev 5: a restored hash that differs from the pre-session hash)
  CHECK: node tools/gates/wp-002/check-contentcatalog.mjs --evidence tests/gates/WP-002/fixtures/bad-cc-restore-differs --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=3a36affbcc60f186969b983955811b0002fd39c01a1285b24ae76dc9b50b5891; exit=0; EXPECT=matched; output-sha256=6a650a0a197afc25ce990669a441aebc8db7fdb75ba6c190b7c7c5fbc90c8ac7; output-bytes=188; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G95: check-contentcatalog flags fixtures/bad-cc-backup-late (changes localappdata-backup.txt) with E_ORDER (rev 5: the backup taken after the session started)
  CHECK: node tools/gates/wp-002/check-contentcatalog.mjs --evidence tests/gates/WP-002/fixtures/bad-cc-backup-late --must-flag E_ORDER
  EXPECT: CONTROL FLAGGED E_ORDER
  EVIDENCE: automatic-evidence=v1; definition-sha256=39f4c84e2a829cbd7290c6470e7d907178d411d454716b40f7a43253768d4d45; exit=0; EXPECT=matched; output-sha256=fef7802d5eb8e194addd5c5f3b73dccfa075ed6e5318895a251be7e30d12d2f0; output-bytes=183; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G96: check-contentcatalog flags fixtures/bad-cc-backup-no-pipeline (changes localappdata-backup.txt) with E_BACKUP (rev 5: Pipeline.cache not backed up the same way)
  CHECK: node tools/gates/wp-002/check-contentcatalog.mjs --evidence tests/gates/WP-002/fixtures/bad-cc-backup-no-pipeline --must-flag E_BACKUP
  EXPECT: CONTROL FLAGGED E_BACKUP
  EVIDENCE: automatic-evidence=v1; definition-sha256=bd5a0cc3feab4f4261e644ed9f265a1bad9940396cdd1d1826df39dff43b0132; exit=0; EXPECT=matched; output-sha256=285f5e49816763464b89edcbc88a5b2ec0c09d32037d02930a2c3e6f54a13293; output-bytes=143; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries

- [x] G97: check-first-hour flags fixtures/bad-first-hour-fh8-missing (changes first-hour.md) with E_ROW (rev 5: the FH-8b exemption, parsed from the WP-002 block, does not exempt FH-8; the good set already leaves FH-8b out and records FH-4 as blocked, and G81 passes it)
  CHECK: node tools/gates/wp-002/check-first-hour.mjs --evidence tests/gates/WP-002/fixtures/bad-first-hour-fh8-missing --must-flag E_ROW
  EXPECT: CONTROL FLAGGED E_ROW
  EVIDENCE: automatic-evidence=v1; definition-sha256=715bfdfd5d5ddbfa625f923cbff5469048696281c78fea27333de98dce2fe911; exit=0; EXPECT=matched; output-sha256=cc307c33327b1610dad0dd7f748d39e5c9fc8a754c86ac16e1491d081963a4e9; output-bytes=62; shell=/bin/sh; cwd=/tmp/w2; path=ed81c5e140f9/16 entries
