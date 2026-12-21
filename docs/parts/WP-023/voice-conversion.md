# WP-023 voice conversion (draft for `docs/voice-conversion.md`)

The orchestrator owns `docs/voice-conversion.md`, the file `docs/toolchain.md` names for the Wwise settings. This
draft goes there when the bor run of leaf-wp-023.2 fills in the measured numbers (marked TBD).

## Route

- WAV to `.wem` conversion is unattended, from a command line, for a whole folder:
  - `tools\pc\sktr_wwise.py convert` (WP-141 leaf 141.2; WP-205 P7)
  - it writes a `.wsources` list and runs `WwiseConsole.exe convert-external-source <wproj> --source-file <wsources>
    --output Windows <out> --platform Windows --no-wwise-dat`
- No Wwise GUI or Launcher step is needed.
- WP-023 calls it through `tests\gates\WP-023\bor\wp023_voice.py convert` (one run for every master) and `abclip`
  (one file).

## Settings

| Setting | Value | Source |
|---|---|---|
| Wwise | 2021.1.10.7883, unregistered (WwiseConsole) | `tools/pc/sktr_wwise.py` DEFAULT_CONSOLE; WP-205 P7 PROVEN on bor |
| Project | `<dev root>\scratch\wwise\Starfield\Starfield.wproj`, copied once from the CK's `<Stock Game>\Tools\wwise\Starfield\` (never converted inside the game folder) | `sktr_wwise.py` default_project |
| Conversion | `VOC_VoiceCompressionTest_D_Vorbis_01` | `sktr_wwise.py` DEFAULT_CONVERSION |
| Input | 16-bit PCM mono WAV at the vanilla rate (wp023_dsp.write_wav keeps the decoded file's rate) | `tests/gates/WP-023/bor/wp023_dsp.py` |
| Output check | RIFF, format tag 0xFFFF (Wwise Vorbis), 1 channel, 44100 Hz: the vanilla voice format | `sktr_wwise.py` step 4 |
| File name | the response's WEM File number as 8 lower-case hex digits; for our plugin the number the generator gives (CK-12). The test set uses 0x0023NNVV. | FH-8b; `docs/parts/WP-002/first-hour.md` |

## Measured on bor (leaf-wp-023.2; TBD until the run)

- Files per run and seconds per file: `tests/gates/WP-023/evidence/convert.json` (`files`, `seconds`,
  `seconds_per_file`).
- A/B clip: `tests/gates/WP-023/evidence/abclip.json`.
  - It holds the correlation between the vanilla line decoded once (A) and the same line decoded, re-encoded and
    decoded again (B).
  - The listening file is `E:\SFVoiceWork\WP023\abclip\A-then-B.wav`.
- Lip files: one CK GUI run (P8: LipGenerator output is editor data, not runtime lips). The time per file is in
  `tests/gates/WP-023/evidence/lips.json` (`seconds_per_file_from_mtimes`), which is added to WP-125's size per line.
- Packing (MASTER-PLAN §2.5 step 4): the result of `deploy --pack main` (Main, default compression) against `deploy
  --pack voices` (Voices_en, compression None), from the heard checks of the sessions `main` and `voices`.
