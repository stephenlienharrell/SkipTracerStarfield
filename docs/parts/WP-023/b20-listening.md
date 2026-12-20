# b20: the listening session, paced by Stephen (2026-12-20, bor)

Stephen stopped the first listening run (New Atlantis, mode 7) after 10 clips: too noisy, clips too close together.
The b18 and b20 logs show no test clip starting before the last one ended. The likely noise is the spaceport crowd and
the earlier speakers, who stayed in front of the player [Inferred].

Changed on bor (test harness only, `wp023_spec.py` and what it generates; nothing under `scripts/Source/`):
- Mode bit 8: after each clip the new MESG `SkTr_P023_MSG_Next` (000845) asks Continue (0), Repeat (1), Stop (2); each
  answer is logged as `SKTR|P023|choice|clip=<n> button=<b>`. Without bit 8 nothing asks, so modes 1 and 7 still run
  unattended.
- Every mode: the label `Clip N/42: speaker - what it tests (what to expect)` shows 2 s before the clip, and each NPC
  speaker is disabled and deleted after its clip.
- The plugin hash changed (one more record); build, patch, compile, stage and the three deploys were re-run. The b18
  sessions were made with the earlier plugin.

Session command (from the repo root; the tag `listen` keeps the b18 evidence of `lines`):

    .venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag listen --mode 15 --cell qasmoke --timeout 3600 --shots off

For the cloud: `check-evidence --step session` counts each clip once, so a session with Repeat or Stop fails it; this
session is for the marks, not for B16-B25. `tools/papyrus-check` was not run (cloud only); the CK compiler passed.
