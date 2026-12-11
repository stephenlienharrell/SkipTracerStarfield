# WP-200: the cloud Papyrus checker (toolchain part)

Leaf leaf-wp-200.1 (cloud), 2026-12-11; patch extended the same day after the bor comparison (leaf-wp-200.2). The
orchestrator merges the table row below into `docs/toolchain.md` and MASTER-PLAN §2.11 once WP-200 is Done. Whether
the checker may be used as a gate is decided by the comparison with the CK compiler (`docs/parts/WP-200/answer.md`,
written by `record-answer.mjs` from the cloud list and the committed bor CK list).

## Pin

| Field | Value |
|---|---|
| Tool | Caprica, an open-source Papyrus compiler (Starfield, Fallout 4, Fallout 76, Skyrim) |
| Version | `Caprica Papyrus Compiler v0.3.0` (the first line the built binary prints for `--help`) |
| Source repo | https://github.com/nikitalita/Caprica, branch `os-independent` (the Linux/macOS port of the Starfield fork) |
| Commit | `932705b74bd4380f2ead4f49455980856742b399` (2023-10-16) |
| Upstream | https://github.com/Orvid/Caprica, master `e4dee0860914d75e770d3f9ab374f7aba474b701` (2024-06-14); its five commits not in the pin change only the vcpkg build files, the compiler sources are the same |
| License | MIT (`LICENSE` at the pinned commit: "The MIT License (MIT) Copyright (c) 2015 Orvid King"); use, modification and redistribution allowed, the notice must be kept. Nothing of Caprica is committed here: setup fetches it |
| Our patch | `tools/papyrus-check/patches/caprica-linux-starfield.patch`, SHA-256 `058781a9bd3f8dedb26d8b080c5895a76bd416d4a17684b2b7aaecc977f907a5` (pinned in `tools/papyrus-check/pins.json`) |
| Build | `clang++` (Ubuntu clang 18.1.3 in the cloud container), `-msse4.2`, CMake Release, Boost 1.83, fmt, pugixml from apt |
| Vanilla headers | https://github.com/rux616/modding-sf1-scripts-vanilla at `35607bebe68411be3ac9e962df0254244490470d` (Creation Kit and Starfield 1.16.244.0, Papyrus Compiler 4.7.0.5, per the mirror's README), folder `Scripts/Source`, flags file `Scripts/Source/Starfield_Papyrus_Flags.flg`; fetched at setup into the ignored cache `tools/papyrus-check/.cache/vanilla/`, never committed (D220). Their hashes (no text) are in `tests/gates/WP-200/vanilla-headers.json` so bor can confirm the CK compiles against the same headers |
| Runs where | the Linux cloud container only (bor keeps the CK's `PapyrusCompiler.exe`) |

## Commands

```
node tools/papyrus-check/setup.mjs                 # once per container: deps (apt), fetch, patch, build, vanilla (about 1 min)
node tools/papyrus-check/check.mjs <a.psc> [...]   # exit 0 + "PAPYRUS CHECK OK files=<n>", else exit 1 + "PAPYRUS CHECK FAILED failed=<k> files=<n>"
node tools/papyrus-check/check.mjs --all-repo      # every .psc under scripts/Source
node tools/papyrus-check/check.mjs --list <file> --results <csv>
node tools/papyrus-check/check.mjs --vanilla-corpus --quiet   # every vanilla script (5033): the false-error check
```

`check.mjs` runs `setup.mjs` itself when the cache is missing or does not match the pins. Each script is compiled on
its own (one error never hides another script's result), from its namespace root (the folder that holds its namespace
folders, MASTER-PLAN §2.4), with the imports: that root, `scripts/Source`, the vanilla `Scripts/Source`. No `-release`
and no `-final`, like the build (MASTER-PLAN §2.5). Caprica's own language extensions stay off (its default).

## Why a patch, and what it changes

The pinned Caprica predates the Starfield Creation Kit (it says so in its own banner: the Starfield syntax was "experimental",
to be fixed "when the Creation Kit comes out in early 2024"), and its Linux port did not build or run. The patch
(27 files of the compiler, 469 lines added and 96 removed) does only this:

1. **Linux build and run.** POSIX headers instead of `io.h`/`intrin.h`, `<algorithm>` includes, no `ptrace` probe, a
   user name fallback in containers, file mode on `open`; a crash on blank lines when reading a script's name (and
   names now stop at `\r` for CRLF files); the serial job queue stopped at the first job that had already run, so
   nothing was ever compiled without `-p` (exit 0, no output); it now drains the queue.
2. **The final Starfield syntax of the CK's compiler 4.7.0.5**, as the vanilla scripts use it: `Guard <name>
   [ProtectsFunctionLogic]` at script level; `LockGuard a[, b]` and `LockGuard(a)` ... `EndLockGuard`; `TryLockGuard a`
   ... `[Else ...]` `EndTryLockGuard`; `RequiresGuard(<guard>)` on variables, properties and functions; the function
   flags `Protected`, `SelfOnly`, `Private` and `Internal`; the array function `GetAllMatchingStructs(member, value
   [, start[, count]])`. The experimental words `EndGuard` and `TryGuard` are no longer keywords and `Guard` inside a
   function is an error. A lock parameter that is not a guard is an error.
3. **Rules the CK compiler applies that Caprica lacked or got wrong**: a call of a `SelfOnly` function on anything but
   Self or Parent is an error (StartTimer, RegisterForRemoteEvent, SendCustomEvent and the other ScriptObject event
   and timer functions are `native protected selfonly` in vanilla `ScriptObject.psc`); a `Protected` function may be
   called only from its script or a script that extends it; a `Private` one only from its script; too many arguments
   is an error (it crashed); an explicit cast of `Var[]` to an array of another type is allowed (vanilla
   `RQ_DeliverScript` does it); an unqualified type name is looked up in the root namespace before the script's own
   namespace (the CK compiled `SkTr:Log`'s `Debug.Trace` against the native `Debug` while `SkTr:Debug` exists, WP-005
   bor evidence).
4. **Rules and fixes from the CK comparison on bor (leaf-wp-200.2, `tests/gates/WP-200/evidence/ck-logs/`)**, each
   checked against all 5033 vanilla scripts (no new false error):
   - *Guards* (CK messages quoted): a plain `Guard X` (no `ProtectsFunctionLogic`) that no script variable or `Auto`
     property names in `RequiresGuard` is an error ("guard X is not protecting any variables or auto properties", C08);
     a variable or property may not require a `ProtectsFunctionLogic` guard ("... because the guard is flagged as
     protecting function logic only", C08); reading or writing a script variable or `Auto` property that has
     `RequiresGuard(G)` is an error unless an enclosing `LockGuard`/`TryLockGuard` (not its `Else`) locks G or the
     enclosing function has `RequiresGuard(G)` ("variable iCount requires guard countguard to be locked", Q04, P07); every
     plain guard named in a `LockGuard`/`TryLockGuard` must have a member that requires it used inside the block, else
     the lock line is an error listing the unused ones in lower case ("Guards were locked, but no members requiring them
     were used: countguard, listguard", C08 line 24 of the first bor run; "...: countguard" for `LockGuard CountGuard,
     ListGuard` whose block used only a ListGuard member, C08 line 25 of bor b11, so the rule is per guard, not per
     lock; a call of a `RequiresGuard` function counts as a use; `ProtectsFunctionLogic` guards are exempt); a lock of an undeclared guard is the error "guard X is undefined" and no longer stops the compile (P07).
     In vanilla every plain guard is required by a variable or auto property (31 guards) and no `ProtectsFunctionLogic`
     guard is (73 guards; counted from the mirror).
     The per-guard lock rule passes all 222 vanilla `LockGuard`/`TryLockGuard` statements, of which one locks two guards.
   - *Native overrides*: a function (not an event) of a non-native script may not override a function of a `Native`
     script ("function Reset cannot override function defined in quest because functions defined in non-native scripts
     cannot override functions in native scripts", P03 line 6, an error the sample did not plant).
   - *Sibling types*: an unqualified type name resolves in the script's own namespace (probe Q01: the CK compiles
     `Helper` for `SkTr200Q:Helper`). The rule was already in Caprica; the bug was in the import step, which inserted
     into the namespace map while iterating it, so whole import folders could be dropped, and whose clean-up loop
     skipped entries. The temporary import namespaces are now collected first and moved in import order.
   - *Line numbers*: Caprica put a token in column 1 on the previous line (`lower_bound` on the line-start table;
     now `upper_bound`). Every script-level error (a `Guard`, a property, a function header) was one line early.

Evidence that the patched checker gives no false errors: all 5033 vanilla scripts at the pinned mirror commit compile
(`check.mjs --vanilla-corpus`, gate leaf-wp-200.1:G6), and the repo's 17 scripts that the CK compiled clean on bor in
WP-005 pass (G7). Evidence that it flags errors: the 10 planted samples each fail with an error on their planted line
(G11). Evidence that it flags **the same** errors as the CK compiler: on the 20 samples the verdict and the lowest
error line equal the CK's (leaf-wp-200.2:C5), and on all 25 scripts (samples and probes) the set of lines with an
error equals the set the CK printed (G11b, `compare-all-errors.mjs`).

**Compare rule: the lowest error line.** A failing script is recorded with its error on the lowest line (then column),
on both sides (`lowestError` in `tools/papyrus-check/lib.mjs`). Both compilers print errors in the order of their
passes, not by line: the CK printed P07's `(12,2)` guard-access error before the `(11,11)` undeclared guard, and
Caprica prints C08's line-24 lock error before its line-12 and line-7 declaration errors. "First printed" would compare
the compilers' pass order, which says nothing about whether they found the same errors; the lowest line does not
depend on it. The CK list is re-derived from the raw compiler output in the committed logs
(`ck-run.mjs --from-logs`), and `check-ck-evidence.mjs` (leaf-wp-200.2:C4) proves every row equals what its log says.

## Known limits (read before trusting a PASS)

- The access rules of point 3 were inferred from the vanilla declarations; the CK agrees on sample P08 (SelfOnly) and
  probe Q03 (Protected) [PROVEN on those two cases]. Private and Internal are not tested against the CK.
- Caprica's documented deliberate differences remain: it refuses an implicit `None` to `Bool`/`String` coercion that is
  not a literal (the CK allows it) and is stricter about `None` to objects; the CK reads parent `Auto` properties
  directly. These make the checker stricter, not looser.
- Guard rules not modelled (no CK evidence either way): a call of a `RequiresGuard` function outside a lock of its
  guard is not checked (it only counts as a use of an enclosing lock); access through `Self.x` or another object is
  not checked. A latent call inside
  `LockGuard` (probe Q02) is accepted by both.
- The checker does not produce the shipped `.pex` (the CK compiler on bor does, MASTER-PLAN §2.5) and does not check
  the CK-only parts of a build: fragments the CK writes, property fills, or anything in the plugin.
- It checks against the headers of game 1.16.244 (the mirror pin). A game update means a logged re-pin of the mirror
  commit (MASTER-PLAN §2.11) and a fresh `--vanilla-corpus` run.
