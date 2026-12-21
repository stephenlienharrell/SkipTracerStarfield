# WP-023 tone rework: one delivery per spliced line (leaf-wp-023.4, cloud, 2026-12-21)

Stephen, b20 listening session, clip 1: the splice "combines yelling and talking all into one sentence". He asked to
"classify all lines as yelling, or talking or do some other analysis... redo all the lines with that knowledge" and
for an interim test he can check. The b20 PC run classified the delivery of every base-game line of the eight test
voices (`delivery-analysis.md`) and re-picked the ten spliced test lines. This leaf makes the rule apply to every line
and fixes the cause of the stray syllables. The bor tone run is in `bor-run-tone.md`.

## The rule, for every line of the dialogue index

`tests/gates/WP-023/bor/wp023_pick.py` holds the picker and its hard rules. Every set it returns is checked again by
`violations()`. `select`, `ab` and `masters` on bor check each set once more before building it.

| Rule | What it refuses |
|---|---|
| R_ONE | pieces of different delivery classes (quiet, normal, raised, yell) in one line, or an unmeasured piece |
| R_SPREAD | delivery scores more than 1.2 apart, even inside one class |
| R_TYPE | a piece from a question ending a statement or the middle of a phrase, and a question line ending in a statement piece |
| R_EDGE | a cut inside a recording that sits neither in a 30 ms timed pause nor in a measured dip of at least 6 dB |
| R_YELL | (bor) a piece whose own words measure as a yell in a set that is not a yell |
| R_SIZE | more pieces than the staging allows (3 in person, 5 behind comms, PA or a helmet) |

Neighbouring words of one recording count as one cut, and the actor's own pause between them is kept. The continuity
score ranks the sets that pass: the jump in delivery score, pitch, loudness and spectral tilt at each join. Each set
reports its worst jump.

WHOLE (252) and TRIM (11) lines are each one recording, so they are single-delivery by construction. The rule decides
the 159 SPLICE lines.

## Coverage today (cloud estimate)

`tests/gates/WP-023/delivery/coverage-cloud.json`, from the committed per-file classes (`delivery/<voice>.csv`) and
the word timings. It is an estimate: classes are per file (bor measures per sentence), and R_EDGE is not applied
because the cut dips need the audio.

| | Lines |
|---|---|
| Voiced lines in the index | 422 (252 WHOLE, 11 TRIM, 159 SPLICE) |
| SPLICE lines in a measured voice | 147 (12 are in spacermale01 and eclipticmale01, which b20 did not measure) |
| SPLICE lines with a single-delivery set (estimate) | 132 (131 without a yell) |
| SPLICE lines with none | 15: Patience k1 and q2; Brask k3, r4, r5, w6, s1 and s2; Mags g6 and j6; Marrick t4 and s1; Merriday n1; Harrow h3; Pell f2 |
| The current cut list mixing classes (file level) | 90 of the 147 |
| Single-delivery today, all kinds (estimate) | 395 of 422 |

The estimate is an upper bound. b20 measured per sentence and found no one-tone set for Harrow p5 or Marrick m2, while
the file-level estimate finds one for both. bor's `coverage` (T2 in `bor-run-tone.md`) gives the measured numbers for
all 159 SPLICE lines, with R_EDGE applied, in `delivery/coverage-bor.json`.

Patience k1 has no set because "Akila" is not in the timed words under that spelling, not because of tone.

## Why b20's re-picked lines 01, 02, 08 and 09 had a stray syllable

From `delivery/proposal.json` (b20) and the word timings: every stray syllable sat at a cut with no pause [Measured: the
dips and the timing; the mechanism is Inferred].

| Line | Heard | The cut |
|---|---|---|
| 01 Mags a1 | "You're not breathing yet." | "yet" starts where "anything" ends (no gap in the timing, the level at the cut 4.4 dB above the piece's median); "crew" ends where "white-line" starts (dip -0.2 dB). The "-ing" of "anything" leaks in |
| 02 Brask k1 | "Make yourself here at home." | "at home" starts where "here" ends (no gap, dip -0.9 dB): "here" leaks in |
| 08 Mags h1 | "Get the star card. Get out." | four cuts at word boundaries with no gap, built with 20 ms of pad outward |
| 09 Plumb s4 | "Dead" | "faster" ends where "than" starts (dip -0.7 dB), built with 20 ms outward; "Dead" came from "Are you... dead?", a question |

The b20 cutter placed each inner cut near the Whisper boundary (± its search) and tried pads from 20 ms outward to
60 ms inward. Whisper boundaries abut, so outward pad at such a cut adds the neighbour.

The fix is measurement-based, with no ML editing:
- R_EDGE in the picker: no cut where the measured dip is under 6 dB and the timing shows no pause.
- `wp023_delivery.py build`: each inner cut goes to the quietest 5 ms frame within 40 ms of the boundary, never past
  either word's middle (`valley`). Offsets of 0, 15 or 30 ms go into the piece's own word only, never outward.
- R_TYPE for question pieces.

`select` on bor writes `delivery/edge-calibration.json`: the measured dips at every cut of b20's sets, beside what the
recognizer heard. `check-tone --step proposal` fails (E_CALIB) if a set heard wrong in b20 passes the new rules and
had no outward pad. This is the positive control on real recordings. If it fails, `MIN_DIP_DB` is set from those
numbers.

## Lines that can't be built in one tone: rewrite options

The test lines 05 (Harrow p5), 10 (Brask s1) and 11 (Marrick m2) have 2-3 options each. 01, 02, 08 and 09 have two
fallback options each, in case the edge rule refuses every set. Each option is estimated buildable in one delivery
class. Stephen picks: `plan/asks/2026-12-21-voice-rewrite-options.md` (project files). Machine-readable:
`tests/gates/WP-023/delivery/rewrite-options.json`. bor's `select` builds each option, and `ab` renders it as
`option-<X>.wav` in the interim A/B folder.

## Files

- `tests/gates/WP-023/bor/wp023_pick.py`: rules, picker, cloud corpus, coverage, option check
- `tests/gates/WP-023/bor/wp023_delivery.py`: new `sentences`, `coverage`, `seed` and `masters` commands; `select`
  and `ab` reworked; the 5 ms track; per-voice radio detection
- `tests/gates/WP-023/bor/test_wp023_tone.py`: 19 tests, each rule with a control; seven mutants of the rules killed
- `tests/gates/WP-023/bor/wp023_voice.py`: `SKTR_WP023_EVIDENCE=evidence-tone` keeps the tone run's evidence apart
- `tools/gates/wp-023/check-tone.mjs`: the gate checker, with a positive control per step
