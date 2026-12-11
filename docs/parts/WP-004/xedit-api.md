# WP-004 draft: xEdit scripting API used by the tools/xedit scripts

Draft by leaf-prep-b1-tooling (cloud, 2026-12-09) for the WP-004 leaves. Scripts: `tools/xedit/SkTr_DumpRecords.pas` (canonical dump script; MASTER-PLAN §2.2 name), `tools/xedit/SkTr_DumpPlugin.pas` (generated alias; the name `tools/pc/sktr_ck_harvest.py` looks for), `tools/xedit/SkTr_HeaderGate.pas` (the §2.2 header gate report). Target: SF1Edit 4.1.5s (xEdit 4.1.5 scripting, JvInterpreter Pascal), MASTER-PLAN §2.11.

`tools/gates/wp-004/check-pas.mjs` reads the table below: every identifier the scripts use that is not a Pascal keyword, a type, a name the script declares, or a parameter must appear in the first column, or the gate fails. Nothing can run SF1Edit in the cloud, so every row is evidence-ranked:

- **WP-037**: already relied on by `tools/pc/xedit/SkTr_Report.pas` (WP-037, same build); confirmed together with it on bor.
- **Confident**: a long-standing xEdit script function used by many published xEdit scripts; not yet run on 4.1.5s for this project.
- **[Unverified]**: behaviour this draft depends on that nobody has seen on 4.1.5s; bor confirms it on WP-004's first run (see "What bor confirms").

| Identifier | Kind | Used for | Evidence |
|---|---|---|---|
| `FileCount` | xEdit function | number of loaded files | WP-037 |
| `FileByIndex` | xEdit function | each loaded file | WP-037 |
| `GetFileName` | xEdit function | file name of a file handle | WP-037 |
| `MasterCount` | xEdit function | number of masters of a file (not the own index: Starfield counts masters per style, FID change) | WP-037 |
| `MasterByIndex` | xEdit function | the masters, in header order | WP-037 |
| `RecordCount` | xEdit function | number of records of a file (TES4 included) | WP-037 |
| `RecordByIndex` | xEdit function | each record of a file | WP-037 |
| `ElementByIndex` | xEdit function | child elements; `ElementByIndex(f, 0)` is the file header TES4 | WP-037 |
| `ElementCount` | xEdit function | number of child elements (0 = leaf value) | Confident |
| `ElementByPath` | xEdit function | `'Record Header\Record Flags'` of the file header | Confident; the path is the one WP-037's `GetElementNativeValues` call already uses |
| `Name` | xEdit function | element name used in dump paths; flag names | Confident |
| `Signature` | xEdit function | record signature | WP-037 |
| `FormID` | xEdit function | the FormID as stored in the file (full master index, or FD + medium index) | WP-037 |
| `FixedFormID` | xEdit function | the FormID SF1Edit fixes the stored one to; differs from `FormID` exactly when SF1Edit warns "internal file FormID is a HITME" (xejviScriptAdapterRecord.pas, wbImplementation.pas ComputeFixedFormID) | READ, xEdit source f18e880; [Unverified on bor] until the FID bor run |
| `EditorID` | xEdit function | EditorID | WP-037 |
| `IsMaster` | xEdit function | true when the record is new in this file (not an override) | WP-037 |
| `MasterOrSelf` | xEdit function | the original record of an override or reference target | Confident |
| `GetFile` | xEdit function | the file that holds a record | Confident |
| `LinksTo` | xEdit function | the record a FormID reference element points to | Confident; [Unverified]: returns nil, without raising, for elements that are not references |
| `GetEditValue` | xEdit function | display text of a leaf element | Confident |
| `GetElementEditValues` | xEdit function | display text of `Record Header\Record Flags` | Confident |
| `GetElementNativeValues` | xEdit function | numeric header flags | WP-037 |
| `GetIsDeleted` | xEdit function | the record's Deleted flag | WP-037 |
| `ProgramPath` | xEdit function | SF1Edit folder; reports go to `ProgramPath + 'SkTr-reports\'` | WP-037 |
| `AddMessage` | xEdit function | one line in the SF1Edit message log | WP-037 |
| `Initialize` | xEdit entry point | the whole work runs here (the scripts need no record selection) | WP-037 |
| `Process` | xEdit entry point | empty | WP-037 |
| `Finalize` | xEdit entry point | empty | WP-037 |
| `IInterface` | xEdit type | element handles | WP-037 |
| `TStringList` | RTL class | report lines | WP-037 |
| `Create` | TStringList method | new list | WP-037 |
| `Add` | TStringList method | append a line | WP-037 |
| `Sort` | TStringList method | sort a record's lines and the signature list | WP-037 |
| `SaveToFile` | TStringList method | write the report | WP-037 |
| `Free` | TStringList method | release | WP-037 |
| `Count` | TStringList property | number of lines | WP-037 |
| `Assigned` | RTL function | nil test | Confident |
| `IntToHex` | RTL function | hex text | WP-037 |
| `IntToStr` | RTL function | decimal text | WP-037 |
| `StringReplace` | RTL function | write CR and LF in values as `\r` and `\n` | Confident |
| `rfReplaceAll` | RTL constant | flag of `StringReplace` | Confident |
| `SameText` | RTL function | case-insensitive compare | WP-037 |
| `Copy` | RTL function | prefix of a file name | WP-037 |
| `Pos` | RTL function | skip-list lookup | WP-037 |
| `Length` | RTL function | zero-padding | Confident |
| `Ord` | RTL function | boolean to 0/1 | WP-037 |
| `Inc` | RTL procedure | counters | WP-037 |

## Language features relied on

| Feature | Where | Evidence |
|---|---|---|
| `try ... finally ... end` | both scripts | WP-037 |
| `try ... except ... end` (plain `except`, no `on E:` clause) | dump script: an element that raises is written as `ERROR = ...` and the run goes on | [Unverified] |
| `#13`, `#10` character literals | dump script, `OneLine` | [Unverified] (common Delphi syntax; if JvInterpreter rejects it the script does not start and `sktr_xedit.py` exits 5, no report) |
| recursive procedure (`DumpElement` calls itself) | dump script | Confident |
| `Exit` in a procedure | both scripts | Confident |
| `shr`, `and` on `cardinal` | header gate | WP-037 |
| indexed default property `list[i]` | both scripts | WP-037 |
| set literal `[rfReplaceAll]` | dump script | Confident |

## Data-shape assumptions [Unverified, bor]

1. The first child of every main record is named `Record Header` and holds the version-control info and form version (the parts that change on every CK save); the dump skips that subtree by name. If the name differs on 4.1.5s, `_header.txt` and every record file will show `Record Header\...` lines and `tools/gates/wp-004/check-split.mjs` (run on the bor dump) fails on the `Version Control` lines: then rename the skip.
2. The children of `Record Header\Record Flags` are the set flags, named as SF1Edit shows them (`ESM`, `Localized`, `Medium` or similar). `check-header.mjs` decides "medium" from a flag name matching `/medium/i`; when FLAGNAMES is empty it falls back to bit `0x400` and requires SFBGS003.esm (a known medium master) to carry the same bit in the REF line. Bits `0x1` ESM, `0x80` Localized and `0x400` Medium are the WP-037 [Inferred] values.
3. For a FormID element, `LinksTo` gives the referenced record and `MasterOrSelf` of it lives in the file that defines it, so `FormID(MasterOrSelf(r)) and $FFFFFF` is that file's object ID: the dump writes references as `@REF <SIG>:<file>:<object ID> <EditorID>` with no load-order slot. NULL references are written by `GetEditValue` (`NULL - Null Reference [00000000]`).
4. A record whose own master index is `MasterCount` (top byte of the file-relative FormID) is ours; `IsMaster` is true exactly for those. The object ID of a medium plugin's own record fits in 16 bits (MASTER-PLAN §2.3 "local IDs are 4 hex digits").

## What bor confirms (WP-004, first run)

Run both scripts on the throwaway `SkTr_Proto_WP004.esm` and then on `SkipTracer.esm` through `tools\pc\sktr_xedit.ps1 <script> -ProfileName SkTr-ck -Short -Out <file>`, then:
- `node tools/xedit/split-dump.mjs <dump> <tmp>` and `node tools/gates/wp-004/check-split.mjs <dump>`: no `ERROR =` line, no `Version Control` or `Timestamp` field, references written as `@REF`;
- `node tools/gates/wp-004/check-header.mjs <SkTr_HeaderGate report>`: prints `medium-by=name` (assumption 2 held) or `medium-by=bit` (fallback, then record which);
- compare `SkTr_HeaderGate.txt` with `SkTr_Report.txt` (WP-037) for the same plugin: MASTERS, FLAGS, OVERRIDES, HITME, OUTOFRANGE and the per-signature counts must agree.
Each [Unverified] row above that held is then re-marked "bor <date>" by the WP-004 leaf; one that failed is fixed in the script before WP-004 commits any dump.
