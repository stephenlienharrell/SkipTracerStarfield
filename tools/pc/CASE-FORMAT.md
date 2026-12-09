# Case file format: `tests/pc/cases/<line ID>.txt` (plan/03 §4.2; WP-037)

A case file is what a Claude-run line executes; the plan/02 CHECK and EXPECT lines are its summary.
Plain text, CRLF in the working tree (`.gitattributes`), one directive per line as `KEY: value`. Keys are
case-insensitive; blank lines and lines starting with `#` are ignored. Parsed by `tools/pc/sktr_case.py`
(used by `sktr_log.py check` and `sktr_bat.py`).

| Key | Count | Meaning |
|---|---|---|
| `ID` | 1 | the plan/02 line ID, equal to the file name |
| `TITLE`, `TAG` | 0-1 | short title; the plan/02 tag (`Claude-PC`, `Claude-PC + Stephen glance`, `synthetic save`) |
| `SAVE` | 1 | the library code restored with `sktr_save.py restore <code> as <ID>-<code>` |
| `PROFILE` | 0-1 | MO2 profile, default `SkTr-dev` |
| `VERIFIED` | 1 | `yes` when every console command used is verified in `tests/console-cheatsheet.md`, else `not run until verified: <command>` |
| `SLOT` | 0-1 | our medium slot (`FDxx`) when known for the run; else `sktr_log.py` takes it from `--report` |
| `STEP` | any | a manual step (menu, movement, dialogue choice) |
| `CONSOLE` | any | one console line; consecutive CONSOLE lines form one console visit (one batch file) |
| `WAIT` | any | a regex the log must show before the next step (closes the console visit; 30 s limit) |
| `SHOT` | any | `<name> - <what to see>`: a screenshot (`sktr_shot.py <ID> <name>`) |
| `CLIP` | any | `<name> <seconds>`: a recording (`sktr_rec.py`) |
| `LOG` | any | an expectation checked by `sktr_log.py check <ID>` from the mark (below) |
| `MANUAL` | any | what Claude reads on a screenshot (zoomed where text is small) |
| `NOTE`, `USES` | any | notes; commands or tools the case relies on |
| `PASS` | 1 | the pass rule in words |

`LOG` forms (the regex is Python syntax between slashes; flag `i` ignores case):

```
LOG: exactly <n> /<regex>/[i]
LOG: at-least <n> /<regex>/[i]
LOG: at-most <n> /<regex>/[i]
LOG: none /<regex>/[i]
LOG: errors <n>            bad-pattern hits after the vanilla baseline (the "zero SkTr errors" of plan/02)
LOG: state <key>=<value>   the last complete `dbg dump` after the mark has key=value
```

Rules every case file follows (checked by `tools/gates/wp-037/`):
- **No own FormIDs.** Never one of our 8-digit FormIDs (`FD…`, `FE…`): our medium slot moves with the load
  order, so our records are reached by EditorID or through `help`. Only SFBGS003.esm's fixed `FD00` slot may
  be written (audit P-39b, TP-09). A load-order check expects `FD` plus the `SLOT=FDxx` the SF1Edit report
  gives, never the position in `plugins.txt` (audit TP-08).
- **Venv only.** Every Python tool is called as `E:\SkipTracerDev\repo\.venv\Scripts\python.exe tools\pc\<tool>.py`,
  never `python3`, `python` or `py`.
- **No dependent commands in one visit** (audit TP-17): a command that reads state never follows, in the
  same console visit, a command that changes it; put a `WAIT` between them. `sktr_bat.py` refuses such a visit.
- **Console use is listed** (`plan/03` §8.5): a line about how something is reached uses no console for
  that part, and a line about defeat, capture, damage or difficulty uses no `tgm`, `kill` or AI toggles.

Example (format only; the real E1 case files are written by leaf-wp-037.2):

```
ID: E1-F02
TAG: Claude-PC
SAVE: NEW
VERIFIED: not run until verified: cgf
CONSOLE: dbg mark E1-F02
STEP: load the restored save E1-F02-NEW
WAIT: \[Core\] init
SHOT: sqv - SkTr_Core quest variables
LOG: exactly 10 /\[Core\] init /
LOG: errors 0
PASS: every LOG line passes
```
