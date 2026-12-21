<!-- fixture for tools/gates/wp-018/record-answer.mjs --doc-file (leaf-wp-018.1): the answer block written from the weak fixture logs; not the real results (those are docs/parts/WP-018/gate-results.md). -->

## Answers

<!-- answers:start (written by tools/gates/wp-018/record-answer.mjs --doc; do not edit by hand) -->
| Gate | Answer | Findings (why not Yes) | Proposed branch (WP-038 confirms) |
|---|---|---|---|
| G-07 | No | na ally: no guard fought the quarry beside the hunter (joined=0); na enemy: no guard attacked the hunter (joined=0); akila ally: no guard fought the quarry beside the hunter (joined=0); akila enemy: no guard attacked the hunter (joined=0) | Fallback if no: security stays out of hunts (F-37 dropped to no relation writes; WP-048 tier 2 strikes stay in unguarded places, RT-22). |
| G-24 | Partial | no test actor was answered red | Use what worked: if the scan event reaches our script but no red silhouette showed, spotting works by scanning (no red cue); if red showed but the event did not arrive, the cue works and the first move comes from proximity. WP-038 confirms the mix. |
| G-25 | Partial | alive: still in combat after NPCSurrendered (incombat=yes) | Reuse the parts that worked (per the findings) and write our own script for the rest; WP-077 builds it. |
<!-- answers:end -->
