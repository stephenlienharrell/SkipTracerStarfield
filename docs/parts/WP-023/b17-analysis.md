# WP-023 bor b17 (re-run 2) analysis: did the NPC lines play?

Cloud analysis, 2026-12-17, of the two b17 recordings brought to the cloud for analysis only (session `lines`, mode 7,
42 lines, 399.5 s; session `main`, mode 1, 17 lines, 217.5 s; both 48 kHz mono 16-bit loopback). No audio, master or
vanilla file is in the repo; the masters were not in the cloud, so every number below is master-free, except the
detector scores, which bor measured with the masters (`measure-*.json`, copied to `tests/gates/WP-023/fixtures/b17/`).
Reproduce: `python tests/gates/WP-023/bor/wp023_recheck.py --session lines=<lines.wav> --session main=<main.wav>`.

## Answer

**No NPC line was audible.** Only the player's byte copy played. Evidence, in order of weight:

1. **The detector, with the masters, on bor.** Played: `PLAYER_Harrow_p6 player-bytecopy` only (score 0.728, best decoy
   0.229, rise 7.4 dB). Every NPC line scored 0.032-0.209 (lines), 0.036-0.163 (main), 0.047-0.198 (voices), inside
   the decoy range (best decoy per line 0.10-0.29) and the ambience-alone null (0.137-0.150).
2. **The same audio twice did not repeat** (master-free). A line that sounds repeats its own waveform. The same vanilla
   file was said twice in session `lines`: Inevitable_i1 `ref-troi` and `bytecopy` (the same .wem, by TROI and as our
   copy), Harrow_p2 `ref-troi` and `bytecopy`, Delgado_d10 `ref-troi` and `bytecopy`. The speaker model repeated
   Mags_h1 and Inevitable_i1 `bytecopy`. Best NCC of any loud 0.5 s chunk of one window against the other (8 kHz speech band):

   | pair (session lines) | best NCC | offset in A / B (s from the line stamp) |
   |---|---|---|
   | R Inevitable_i1 ref-troi / R Inevitable_i1 bytecopy | 0.498 | 4.5 / -0.17 |
   | R Harrow_p2 ref-troi / R Harrow_p2 bytecopy | 0.352 | 2.5 / 4.94 |
   | R Delgado_d10 ref-troi / L Delgado_d10 bytecopy | 0.410 | 7.6 / 3.99 |
   | L Mags_h1 splice / S Mags_h1 splice near | 0.267 | -1.0 / 5.36 |
   | R Inevitable_i1 bytecopy / S Inevitable_i1 bytecopy near | 0.276 | -0.6 / -0.97 |
   | S Inevitable_i1 bytecopy near / inhead | 0.372 | 4.5 / -0.61 |
   | S Mags_h1 splice near / inhead | 0.312 | 5.8 / 3.41 |
   | unrelated L-section pairs (120) | median 0.371, p90 0.541 | |

   Every same-audio pair is inside the unrelated distribution, at offsets that disagree between the two windows. The
   method does find a repeated waveform through this loopback chain: between the two recordings, 18 of 33 one-second
   chunks matched at NCC 0.48-0.97, 15 of them at one constant lag (2.4 s; positive control, item 5).
3. **Talk time follows the text, not the audio.** `said ... talked=true secs=` for the NPC lines fits
   0.38 s + 0.069 s per character (r 0.969, n 25, session lines; main 0.49 s + 0.070 s/char, r 0.912). Lines with the
   same text but different audio had the same time: Delgado_d10 `bytecopy` 5.2 s, `ref-troi` 5.1 s, and the no-file control
   `ctl-nopath` (no audio of ours, expected silent) 5.1 s. Harrow_p2 `ref-troi` and `bytecopy` 2.3 s each
   (vanilla audio 1.357 s); Inevitable_i1 `filtered`, `ref-troi`, `bytecopy` 1.7 s each (vanilla 1.209 s). So
   `talked=true` and `said=true` do not show that audio played [Inferred: the engine times a line it has no audio for
   from its text].
4. **Level.** The player byte copy rose 17.3 dB (p90 of 25 ms speech-band frames over the ambience median, -39.0 dB);
   the NPC line windows rose -5.0 to 14.2 dB (median 4.8, n 40). 2.5 s slices of the ambience window alone rose -0.2 to 8.3 dB
   (main: -0.2 to 10.3). Windows where nothing was said rose as much as line windows: R Inevitable_i1 `ref-dnam`
   (`talked=false`) 14.1 dB; S `pa` and `selfdisabled` (`talked=false`) 10.9 and 10.1 dB. The burst in the Mags_a1
   window (lines +4.2 s) recurs in that `talked=false` window (NCC 0.92) and in main at +0.1 s (0.86): a game sound, not
   the line.
5. **The ambience is the same in every session.** The two recordings carry the same soundscape: 15 of the 33 chunks
   from 20-195 s best match at lag +2.42 s (NCC up to 0.97; the main menu at 20-35 s at +0.13-0.16 s, 0.93-0.97). The
   session timelines differ by the same 2.5 s (Brask_t5 line at 107.4 s and 109.9 s). The New Atlantis ambience holds
   real speech (crowd, PA): it is why decoys reached 0.29 and the null 0.15, and why a matching burst at the same
   offset in two sessions (Brask_t5, Mags_h1) is no evidence that a line played.

Log alignment: recording start (meta `started_local`) to the log: START at +46.4 s (lines) / +48.9 s (main), `ready` +10 s,
`ambience` +8 s after it. The player byte copy's detector lag (1.90 s from a window that starts 1 s before the stamp)
puts its audio 0.9 s after the whole-second stamp, so the two clocks agree within 1 s.

## Why the NPC lines were silent (cause)

The speaker NPCs took their voice type from their crowd template. Each had `useTemplateActors` with **Traits**, and
Traits carry the voice type. The templates' voice types are GenericCrowdFemale04 (CrowdActor_NA_Female_09_Thin
00346D1D) and GenericCrowdMale04 (Crowd_NA_Man_Coffee 0006631A) [Read: `SF_NPC_Export.tsv` rows 596, 6118]. Those
are exactly the folders the b17 CK FaceFX run searched for every ck row (`facefx-run.log`: 23 of its 25 `Could not find` lines are under
GenericCrowdFemale04/Male04, `0 ffxanim files`) [Proven for the CK]. In game, every NPC line was silent, including
the vanilla files referenced by TROI, which exist only in their own voice folders. The player line (the player's own
voice type, no template) played. This is consistent with the game also resolving the file path from the template's
voice type, despite `SetOverrideVoiceType` and `GetVoiceType()` logging the override [Inferred]. The audio is not the
cause: the vanilla references never touch our .wem. Distance is not the cause either: 2 m, and the vanilla references
are silent at the same spot. The ANAM speaker is not the cause: b16 had no ANAM, and its lines also rose only 0-4 dB.

Fix (this branch): the speaker NPCs no longer use Traits. They have their own VTCK, the Female flag for a female
voice, and a byte-patched height 1.0 (NAM6/NAM4; the generator writes 0.0 and has no height field), checked by
`wp023_esm.py verify` (E_TEMPLATE_VOICE, E_VOICE, E_SEX, E_NO_HEIGHT), `check-proto` and `check-evidence --step patch`.
The harness also logs each NPC line's speaker sex and distance.

## Detector retune

Scores bor measured with the masters (b17, three sessions):

| | lines | main | voices |
|---|---|---|---|
| null control (ambience alone, max) | 0.147 | 0.137 | 0.150 |
| best decoy, any line | 0.279 | 0.253 | 0.286 |
| best NPC expected score | 0.209 | 0.163 | 0.198 |
| player byte copy (played) | 0.728 (decoy 0.229) | - | - |

New threshold `NCC_MIN` 0.35 (was 0.10), ratio 2.0 kept: 1.2x the worst chance score (0.286), 2.1x under the line
that played, and the null control (0.150) under it by 2.3x. Re-scored with it, b17 gives the same answer (played:
the player byte copy only) and its null control passes. `check-evidence --step measure` refuses a threshold under 0.35
and a null score not under the threshold (b17's own `measure-lines.json` is a flagged control). The cross-correlation
detector stays primary. The master-free checks above (`wp023_recheck.py`) do not separate a line from this ambience
on level alone (item 4), so they are diagnostics, not a detector.

## Lip run (finding 1 and 2)

- b17 `facefx-run.log`: `Skipped 25 responses with missing audio files`, `0 ffxanim files`; searched folders:
  GenericCrowdFemale04, GenericCrowdMale04 (ck rows and the control), GenericMale/FemaleEvenToned (the player row only).
- b17 `lips.json` (format /2): `generated=12 routes=speaker:12`, lip mtimes 21:50:19-21:50:20Z (b16 run 3), lipstage
  22:41:23Z: every lip predates the staging by about 51 min. A false pass, now flagged: lips.json format /3 records
  the staging time, the FaceFX log (fresh, `copied`), and each lip's mtime.
