# WP-023 delivery analysis (bor b20, 2026-12-20)

Stephen, b20 listening session, clip 1 (Mags_a1): the splice "combines yelling and talking all into one sentence";
the words and cuts were fine, the tones were not. The old picks matched words and cut points only.
Tool: `tests/gates/WP-023/bor/wp023_delivery.py` (features, classify, select, ab), with `wp023_listen.py` (the local
speech recognizer already used for the word timings). Measurement only: no generated audio; every piece is a vanilla
recording.

## How a delivery is measured
- 10 ms tracks per file: pitch (autocorrelation of the compressed spectrum, robust to a missing fundamental), spectral
  tilt (1-5 kHz against 80 Hz-1 kHz) and level.
- Per line: medians over voiced frames. Per voice the four features are z-scored against that voice's own ordinary
  talk (scenes, hellos, idles), and weighted by how well each separates the voice's combat and detection barks from
  that talk (AUC on the game's own categories). Score cuts at the 15th, 75th and 95th percentile of talk:
  quiet / normal / raised / yell.
- Separation of combat barks from talk (AUC): 0.89-0.95 for seven voices; 0.82 for eclipticfemale01 (Harrow), whose
  lines are recorded through a helmet radio (nothing below 300 Hz, distorted), so no pitch can be read and only tilt
  and level count [Inferred from the spectrum: -29 dB at 80-120 Hz against +20 dB at 300-450 Hz].
- Results per line: `tests/gates/WP-023/delivery/<voice>.csv` (numbers and the game's category, subtype, emotion, quest
  only), `classes.json` (weights, cuts, counts).

## What the old splices were
Every old splice mixed classes (each piece classed by its own sentence): see `proposal.json` `old`. For clip 1:
"you're not" raised, "crew" normal, "yet" yell. That is what Stephen heard.

## How pieces are picked again (`select`)
- All splits of the line into phrases found in the voice's transcribed base-game lines (no full stop inside a piece).
- One common score level per set; every piece's sentence within 0.6 of it, of that level's class, the word itself not
  measuring yell. The class wanted per line: `INTENT` in the tool (normal for all; raised also allowed for Patience,
  Harrow, Mags_h1 and Brask_s1). Cost: cut cleanness (energy dip at each edge), sentence position, recognition
  probability, pitch and tilt jumps at the joins, a bonus for pieces from the same file, a cost per piece.
- The 60 cheapest sets per line (no piece in more than its share) are built at four cut margins (20, 0, -30, -60 ms;
  never more than a quarter of a word) and heard by the recognizer with no hint of the words. A set counts as clean
  when it hears exactly the words.
- Joins: 40 ms inside a phrase as before, 120 ms at a comma, 220 ms at a full stop.

## Result (`proposal.json`; not in cutspec.json until Stephen has heard the pairs)
| Line | Result |
|---|---|
| Patience_e5, Pell_p3, Merriday_k1 | one tone (normal), words heard exactly |
| Mags_a1, Brask_k1, Mags_h1, Plumb_s4 | one tone (normal), but the recognizer hears a stray syllable or misses a word |
| Harrow_p5, Brask_s1, Marrick_m2 | no set of one tone: "far" exists only yelled; "wearing" only quiet; Harrow's pieces too far apart. Rewrite candidates |

The recognizer is stricter than a listener: it also mishears old clip 1 ("You're not my crew. Done yet?"), whose words
Stephen called fine. It ranks the sets; Stephen's ears decide.

A/B files for Stephen (not in git): `E:\SFVoiceWork\WP023\delivery-ab\NN_<line>_OLD.wav` / `_NEW.wav` and README.txt.
No radio/PA effect is added to either, so the tone is easier to judge.

## Checks
- `test_wp023_delivery.py`, 16 tests (pitch with and without fundamental, noise, words, classes, trim, resample,
  choose() refusing a yelled piece or a missing word); written and mutation-checked by a separate agent. 53/53 with the
  others.
- An independent review agent found five bugs in the first version (too few sets kept, pieces of other classes
  allowed, short words overrun at tight margins, counts, stale A/B files); all fixed before these results.

## For the cloud
- If Stephen prefers NEW cuts: copy the chosen sets from `proposal.json` into the cut spec (through `make-testset`),
  rebuild, re-run the CK lip step if timing moves more than about 50 ms, and run the paced session again.
- A few vanilla files are 48 kHz; `wp023_voice.py cut` refuses mixed rates. `wp023_delivery.build` resamples
  (band-limited FFT) to 44.1 kHz; the cut step needs the same before these sets can go in.
