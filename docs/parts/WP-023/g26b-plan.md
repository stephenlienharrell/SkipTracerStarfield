# WP-023 G-26b plan: reference without copy

Question (MASTER-PLAN WP-023, P-43, VO-09): can a new INFO in our plugin play an existing vanilla response without
copying the file? First read how a vanilla or SFBGS003 INFO that repeats another INFO's line is stored. Then test
whether one response of a multi-response INFO can be referenced alone. The fallback is a byte copy of the vanilla
`.wem` and `.ffxanim` under our file name, with no re-encode, plus a check that the renamed vanilla lip file still
drives the face.

Evidence levels: PROVEN (seen on bor), READ (read in a source), INFERRED (reasoned, not yet seen).

## What is already known

- READ (xEdit `Core/wbDefinitionsSF1.pas`, dev-4.1.6; `tools/gates/wp-023/check-xedit-def.mjs` re-reads it). An INFO
  has two fields for this:
  - `DNAM 'Shared INFO' [INFO]` sits on the INFO, ahead of its responses.
  - `TROI 'Original INFO' [INFO]` sits inside each response, after `TRDA 'Response Data'` (Emotion, `WEM File`
    u32, Emotion Out) and `TROT`, and before `NAM1` (the text).

  So DNAM shares a whole INFO, and TROI names a source per response.
- PROVEN (FH-8b, `docs/parts/WP-002/first-hour.md`): the game finds a response's audio at
  `sound\voice\<our plugin>\<voice type>\<WEM File as 8 hex>.wem`. The name comes from the TRDA's WEM File value, not
  from the INFO FormID.
- PROVEN (FH-8a): a plugin's file at a vanilla voice path did not override the vanilla file.
- READ (the records generator): `tools/records` writes INFO as EDID, TRDA, NAM1-4, TIQS, NAM0. It has no DNAM or
  TROI field and rejects `sharedInfo`. The test plugin therefore gets them from a byte patch:
  `tests/gates/WP-023/bor/wp023_esm.py`, with the ops listed in `tests/gates/WP-023/bor/proto/patches.json`.
  - `tools/gates/wp-023/check-proto.mjs` builds, patches and re-reads the plugin in the cloud.
  - Mutagen reads the patched file.

## Step 1: the SF1Edit read (bor W1; read-only, the window opens and closes by itself)

`tests/gates/WP-023/bor/xedit/SkTr_WP023SharedInfo.pas` scans every INFO of Starfield.esm and SFBGS003.esm. It writes
`tests/gates/WP-023/evidence/g26b-sharedinfo.txt`, which holds:

- per file:
  - the number of INFOs with DNAM, split into those with and without their own responses
  - the number of responses with TROI, split into those whose WEM File equals the original's and those whose
    differs
- 40 examples of each kind
- a full leaf dump of the vanilla INFOs the test set uses:
  - 0024EB0F (Delgado d10)
  - 0028B75F (Harrow p2)
  - 0024F993 (the player line)
  - FD00E2DB, FD00E29B, FD000E4F (Inevitable i1-i3)
  - FD000E0A (Agent No. 1 a16)

`node tools\gates\wp-023\check-evidence.mjs --step g26b` checks that the read is complete (gate leaf-wp-023.2 B12).

How to read it before the session:

| What the read shows | Meaning | What the session variant tests |
|---|---|---|
| DNAM INFOs with no responses of their own (DNAM_NORESP > 0) | vanilla shares a whole INFO by DNAM | `ref-dnam`: our INFO holds only DNAM = the vanilla INFO, its responses stripped |
| TROI responses whose WEM File equals the original's (TROI_SAMEWEM > 0) | vanilla repeats one response by keeping the original WEM number and naming the original INFO | `ref-troi`: our response keeps the vanilla WEM number and has TROI = the vanilla INFO |
| TROI with another WEM File (TROI_OTHERWEM > 0) | TROI is an edit trail, not the audio source | `ref-troi` is expected silent; the `ctl-nopath` control separates the two |
| Neither field is used | no vanilla precedent | the session still tests both; if neither plays, take the byte copy |

If the read shows a layout none of the variants matches (for example, DNAM plus kept responses), the orchestrator
changes `patches.json` before the session (`op: dnam` without `strip`). It then re-runs `check-proto.mjs`. Nothing
else changes.

## Step 2: the single-response test (bor G1, session `lines`, section R)

Per INFO, the test plugin holds these variants (`tests/gates/WP-023/bor/proto/voice-files.csv`).

**Delgado d10** (0024EB0F, two responses; the wanted line is response 2):

| Variant | WEM File | How it is written | What it tells |
|---|---|---|---|
| `bytecopy` | 00230d01 | vanilla 0017f885 `.wem` and `.ffxanim` copied under our number | the fallback plays, and lips follow the renamed lip file |
| `ref-troi` | 0017f885 (vanilla) | TRDA keeps the vanilla number, TROI = 0024EB0F | **one response referenced alone**: Yes if response 2 plays and nothing else |
| `ref-dnam` | 00230d03 | DNAM = 0024EB0F, responses stripped | whether DNAM can only share the whole INFO (expected: both responses, or response 1) |
| `ctl-nopath` | 0017f885 (vanilla) | same TRDA, no TROI or DNAM, no file of ours | **control**: must be silent (FH-8a); if it plays, the engine falls back to vanilla paths, and every "played" reference result is in doubt |

**Harrow p2** (0028B75F, single response; the WHOLE line): `ref-dnam` (00230e02), `ref-troi` (00d52d27) and
`bytecopy` (00230e04).

**Inevitable i1** (FD00E2DB in SFBGS003.esm: a medium master, stored as FD00xxxx): `ref-dnam`, `ref-troi` and
`bytecopy`. This tells whether a reference works across our master to SFBGS003.

**Player line** (0024F993, both body types; G-26c): `player-ref-dnam` and `player-bytecopy`. The player speaks it
through `Say` with the player as speaker (the harness `PlayerLine`). A player *choice* needs a dialogue menu, which the
generator cannot write yet. That part is CK-only: see leaf-wp-023.2.

The shell records game audio by loopback, and the harness log gives each line's start and end. `measure` calls a line
played when its peak is above -45 dBFS and its level is at least 6 dB above the second before it. Before that, it
checks the ambience between "ready" and the first line, which must be above -70 dBFS. That is the positive control
the carried H8 finding asks for: a loopback that heard nothing makes every "silent" meaningless. Captures 1.5 s into
each line show the subtitle name and the face for Stephen (leaf-wp-023.2 manual gates).
`node tools\gates\wp-023\check-evidence.mjs --step answers --tag lines` prints the answer table.

## Step 3: the answer and the branch

- **Yes:** a reference variant plays the vanilla audio, with lips and the right subtitle, and the control stays
  silent. Record which field (TROI or DNAM) and whether d10 response 2 played alone. A WHOLE line then needs no file of
  ours. WP-033 `docs/dialogue-records.md` is revised to that mechanism. The records generator needs a TROI or DNAM
  field (a WP-141 follow-up: the generator rejects `sharedInfo` today).
- **Partial:** DNAM shares whole INFOs, but no variant plays one response alone. WHOLE lines from single-response
  INFOs go by reference. A response of a multi-response INFO (the TRIM d10 kind) takes the byte copy.
- **No:** every WHOLE and whole-response TRIM line takes the byte copy. The `.wem` and `.ffxanim` are copied under our
  WEM number with no re-encode (`bytecopy` variants). This holds if the LIPCOPY mark shows the renamed lip file still
  drives the face. If it does not, those lines get a CK lip run like the spliced ones.

Bethesda's published rules allow splicing and trimming vanilla audio (D219). A byte copy ships vanilla audio in our
archive, the same as a splice does.
