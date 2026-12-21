# Build-ready story text (WP-079)

This folder holds the player-facing text that the story files do not already hold as finished lines, in a form the
quest builders (WP-080 to WP-083 and the reward, settings and device packages) can copy into records, and that the
WP-079 gates can check. Per Stephen's plan the stage maps live here, in the repo (`docs/text/`), not in `story/`.

Source of truth stays `story/decisions.md` and the story files in the project files. Nothing here changes a
decision; a text that no draft or decision covers is not written here but asked in
`docs/parts/WP-079/questions-for-stephen.md` (all 18 answered by Stephen on 2026-12-20; the approved drafts are
`docs/parts/WP-079/approved-2026-12-20.md`).

## Files

| File | What it is | Edited by hand? |
|---|---|---|
| `data/<category>.json` | the text rows, one file per category (below) | yes (the source) |
| `stage-maps.json` | per-quest stage maps: stage, beat, dialogue lines (`docs/dialogue-index.csv` keys) and text rows | yes (the source) |
| `text-index.csv` | every row in one table (newlines as `\n`) | no: `node tools/text/build-text.mjs` |
| `stage-maps.md` | the stage maps as readable tables | no: `node tools/text/build-text.mjs` |
| `limits.json` | the length limits each field is held to, with the measured vanilla values | yes; the gate re-measures |
| `coverage.json` | the WP-079 output list, item by item, and where each is covered | yes; the gate re-reads the plan |
| `d135-allow.json` | the gendered words in Broker cards that are about someone else, each with its source | yes; stale entries fail |

## A text row

| Field | Meaning |
|---|---|
| `id` | `SkTr_TXT_<name>`, unique; the key the gates and questions use |
| `cat` | category: `quest`, `minor`, `dossier`, `warnings`, `juno`, `deal`, `closing`, `marrick`, `merriday`, `mags`, `misc`, `burned`, `board`, `betrayal`, `firstmark`, `callsign`, `epilogue`, `reward`, `venator`, `contact`, `tells`, `settings`, `help` |
| `record` | the record field it goes into: `QUST.FULL` (quest title), `QUST.NNAM` (objective), `QUST.CNAM` (journal log entry), `MESG.FULL` / `MESG.DESC` (message box title / body; `buttons` are its button texts), `BOOK.DESC` (slate or note), `TMLM.BODY` / `TMLM.ITEM` (device terminal page / menu item), `PERK.DESC` |
| `edid` | suggested EditorID for the record that shows it (the builder may rename; the row id stays) |
| `text`, `title`, `buttons` | what the player sees; `[token]` marks a value filled at run time |
| `d` | the D-IDs it rests on (each a Decided row of `story/decisions.md`) |
| `src` | sources: the first is `path:line` (project-files path, or `repo:` path) holding `quote` |
| `basis` | `verbatim` (word for word from the source), `approved` (word for word from a draft or answer Stephen approved: `docs/parts/WP-079/approved-2026-12-20.md` or the Q-01 drafts, with his answer in `plan/asks/2026-12-17-story-text-questions.md` "Answers" cited as well; the gate checks the wording like `verbatim`), `adapted` (source text, trimmed or re-cut for the field), `derived` (restates what the source says, no new story), `drafted` (new text a decision asks WP-079 to draft for review) |
| `status` | absent = ready; `for-review` = drafted for Stephen's review; `question:Q-nn` = waits on that question |
| `quest`, `stage`, `when` | where and when it shows; rows with a quest sit on that quest's stage map |
| `speaker` | who it is from: `journal`, `device`, `system`, `board`, `handler`, `Broker` or a character (their slate or note; spoken lines are never here, they are in `docs/dialogue-index.csv`) |
| `hunter` | the roster slot (`docs/roster.md`) whose text it is |
| `save_keyed` | a CLIENT or REASON line chosen from the save (D230: slate text only) |
| `supersedes` | the `docs/dialogue-index.csv` TEXT line this row replaces (a later content file wins over the older draft) |

## Tokens

| Token | Filled with |
|---|---|
| `[codename]` | the player's codename: the vanilla *Starjacker* callsign, the one picked from Mags at *Buy-In*, or `Unknown` (D160, D220) |
| `[callsign 1]` .. `[callsign 10]` | the ten vanilla callsigns (read in the CK, G-3) |
| `[orbit]` | the Counting Room orbit of the player's arc (D155, D227): WP-094 picks a non-aligned vanilla system per arc and the text prints its name (Q-02 a) |
| `[Freestar settlement]` | the settlement the *Sworn* target works in (Q-11) |
| `[convoy route]`, `[date - 1 day]` | the *Big Score* convoy's route, and the day before the Fleet bought it (escort captain's slate, Q-12) |
| `[system name]` | the non-aligned system of Patience's parley (Q-13) |
| `[level]` | the level number of the "not before" setting (Q-08) |
| `[callsign]` | the player's callsign on Mags's Buy-In slate |
| `[lot]`, `[warrant]`, `[hunter]`, `[name]`, `[companion]`, `[location]`, `[place]`, `[system]`, `[spaceport]`, `[amount]`, `[price]`, `[fee]`, `[time]`, `[item]`, `[side]`, `[days]`, `[parts]`, `[milestone]`, `[reward list]` | the value the script knows when the text shows |
| `[room line]`, `[stillwater line]` | the next row (`..._RoomLine`, `..._StillwaterLine`) when its condition holds, else nothing |
| `[on/off]` | On or Off |

## Length limits

Each field is held to the longest text vanilla Starfield shows in that field, measured from the project's xEdit
dumps by `node tools/text/measure-limits.mjs` (values in `limits.json`), except message box bodies, held to the
500 characters of `story/content/warnings.md` (vanilla's longest is far longer). A token counts as 24 characters
(`[on/off]` as 3); a button written whole in brackets, like `[Refuse]`, is measured without its brackets.
These are measured vanilla maxima, not engine limits; a CK display check is still owed.

## Gates

`tests/gates/WP-079/leaf-wp-079.1.md` lists every check; the scripts are in `tools/gates/wp-079/`.
