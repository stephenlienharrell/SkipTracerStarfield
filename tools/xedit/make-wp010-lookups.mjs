// Generates the WP-010 read-only SF1Edit lookup scripts from the lookup list (leaf-wp-010.1).
//   node tools/xedit/make-wp010-lookups.mjs [--check]
// Reads tools/xedit/wp010-lookups.csv and writes, with CRLF line ends (SF1Edit on Windows; .gitattributes keeps
// *.pas CRLF):
//   tools/xedit/SkTr_WP010Records.pas  kinds edid, prefix, contains, has, haskw, hasvalue, childof (records by
//                                       EditorID, element, keyword, script name or parent quest; dumps of the named
//                                       elements)
//   tools/xedit/SkTr_WP010Refs.pas     kinds refs, cellrefs (placed references; walks every record of every file)
//   tools/xedit/SkTr_WP010RefBy.pas    kind refby (what references a record; needs SF1Edit's reference build,
//                                       so it runs with sktr_xedit.py --build-refs)
// --check writes nothing and exits 1 if a committed script differs from what the list gives (gate
// leaf-wp-010.1, tools/gates/wp-010/check-pas.mjs calls the same function). Never edit the .pas files by hand.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LIST = path.join(HERE, "wp010-lookups.csv");

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", q = false, atStart = true;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (atStart && c === "#") { const j = text.indexOf("\n", i); i = j < 0 ? text.length : j; continue; }
    atStart = false;
    if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; atStart = true; }
    else if (c !== "\r") cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  const good = rows.filter((r) => !(r.length === 1 && r[0].trim() === ""));
  const head = good[0];
  return good.slice(1).map((r) => Object.fromEntries(head.map((h, j) => [h, r[j] ?? ""])));
}

const SCRIPTS = {
  SkTr_WP010Records: ["edid", "prefix", "contains", "has", "haskw", "hasvalue", "childof"],
  SkTr_WP010Refs: ["refs", "cellrefs"],
  SkTr_WP010RefBy: ["refby"],
};

const pq = (s) => "'" + String(s).replace(/'/g, "''") + "'";

function queryLines(rows) {
  return rows.map((r) => `  AddQ(${pq(r.id)}, ${pq(r.kind)}, ${pq(r.sig)}, ${pq(r.target)}, ${pq(r.cell)}, ${pq(r.dump)}, ${Number(r.limit || 50)});`).join("\n");
}

const COMMON = `
const
  MAX_DEPTH = 30;
  MAX_LINES = 4000;

var
  Report: TStringList;
  QId, QKind, QSig, QTarget, QCell, QDump, QLimit, QHits: TStringList;
  TotalHits: integer;

procedure AddQ(id, kind, sig, target, cell, dump: string; limit: integer);
begin
  QId.Add(id);
  QKind.Add(kind);
  QSig.Add(sig);
  QTarget.Add(target);
  QCell.Add(cell);
  QDump.Add(dump);
  QLimit.Add(IntToStr(limit));
  QHits.Add('0');
end;

function IsOurFile(fname: string): boolean;
begin
  Result := SameText(fname, 'SkipTracer.esm') or SameText(Copy(fname, 1, 4), 'SkTr');
end;

{ Number of parts of s split at sep (always at least 1). }
function PartCount(s, sep: string): integer;
var
  p: integer;
  rest: string;
begin
  Result := 1;
  rest := s;
  p := Pos(sep, rest);
  while p > 0 do begin
    Inc(Result);
    rest := Copy(rest, p + Length(sep), Length(rest));
    p := Pos(sep, rest);
  end;
end;

{ Part n (from 0) of s split at sep; '' when there is no such part. }
function Part(s, sep: string; n: integer): string;
var
  p, i: integer;
  rest: string;
begin
  Result := '';
  rest := s;
  for i := 1 to n do begin
    p := Pos(sep, rest);
    if p = 0 then Exit;
    rest := Copy(rest, p + Length(sep), Length(rest));
  end;
  p := Pos(sep, rest);
  if p > 0 then Result := Copy(rest, 1, p - 1) else Result := rest;
end;

{ mode 0 = whole text, 1 = prefix, 2 = substring; case-insensitive; '*' matches anything. }
function MatchOne(s, pat: string; mode: integer): boolean;
var
  u, p: string;
begin
  u := UpperCase(s);
  p := UpperCase(pat);
  if p = '*' then Result := True
  else if p = '' then Result := False
  else if mode = 0 then Result := u = p
  else if mode = 1 then Result := Copy(u, 1, Length(p)) = p
  else Result := Pos(p, u) > 0;
end;

{ alts = a/b/c: true when any alternative matches. }
function MatchAlts(s, alts: string; mode: integer): boolean;
var
  i: integer;
begin
  Result := False;
  for i := 0 to PartCount(alts, '/') - 1 do
    if MatchOne(s, Part(alts, '/', i), mode) then begin
      Result := True;
      Exit;
    end;
end;

{ target = part+part: every part (each a/b list) must match. }
function MatchTarget(s, target: string; mode: integer): boolean;
var
  i: integer;
begin
  Result := True;
  for i := 0 to PartCount(target, '+') - 1 do
    if not MatchAlts(s, Part(target, '+', i), mode) then begin
      Result := False;
      Exit;
    end;
end;

function OneLine(s: string): string;
begin
  Result := StringReplace(s, #13, '\\r', [rfReplaceAll]);
  Result := StringReplace(Result, #10, '\\n', [rfReplaceAll]);
  Result := StringReplace(Result, #9, '\\t', [rfReplaceAll]);
end;

function Pad4(i: integer): string;
begin
  Result := IntToStr(i);
  while Length(Result) < 4 do Result := '0' + Result;
end;

function Hex8(e: IInterface): string;
begin
  if Assigned(e) then Result := IntToHex(FormID(e), 8) else Result := '';
end;

function FileOf(e: IInterface): string;
begin
  if Assigned(e) then Result := GetFileName(GetFile(e)) else Result := '';
end;

function MasterList(f: IInterface): string;
var
  i: integer;
begin
  Result := '';
  for i := 0 to MasterCount(f) - 1 do begin
    if i > 0 then Result := Result + ',';
    Result := Result + GetFileName(MasterByIndex(f, i));
  end;
end;

function FlagNames(f: IInterface): string;
var
  fl: IInterface;
  i: integer;
begin
  Result := '';
  fl := ElementByPath(ElementByIndex(f, 0), 'Record Header\\Record Flags');
  if not Assigned(fl) then Exit;
  for i := 0 to ElementCount(fl) - 1 do begin
    if Result <> '' then Result := Result + ';';
    Result := Result + Name(ElementByIndex(fl, i));
  end;
end;

function HeaderFlags(f: IInterface): cardinal;
begin
  Result := GetElementNativeValues(ElementByIndex(f, 0), 'Record Header\\Record Flags');
end;

procedure ReportFiles;
var
  i: integer;
  f: IInterface;
begin
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    Report.Add('FILE' + #9 + GetFileName(f) + #9 + '0x' + IntToHex(HeaderFlags(f), 8) + #9 +
      FlagNames(f) + #9 + MasterList(f));
  end;
end;

{ One TAB-separated line per leaf element: path, value (the edit value as SF1Edit shows it). }
procedure DumpElement(e: IInterface; prefix: string; depth: integer; lines: TStringList);
var
  i, n: integer;
  c: IInterface;
  nm, seg: string;
  dup: boolean;
begin
  n := ElementCount(e);
  if n = 0 then begin
    lines.Add(prefix + #9 + OneLine(GetEditValue(e)));
    Exit;
  end;
  if depth > MAX_DEPTH then begin
    lines.Add(prefix + #9 + '<depth limit>');
    Exit;
  end;
  for i := 0 to n - 1 do begin
    c := ElementByIndex(e, i);
    nm := Name(c);
    dup := False;
    if (i > 0) and SameText(Name(ElementByIndex(e, i - 1)), nm) then dup := True;
    if (i < n - 1) and SameText(Name(ElementByIndex(e, i + 1)), nm) then dup := True;
    seg := nm;
    if dup then seg := nm + '[' + Pad4(i) + ']';
    DumpElement(c, prefix + '\\' + seg, depth + 1, lines);
  end;
end;

{ spec = name;name or '*': SameText with the element name, or with its signature part ("VMAD" for
  "VMAD - Virtual Machine Adapter"). }
function SpecWants(spec, nm: string): boolean;
var
  i: integer;
  d: string;
begin
  Result := False;
  if spec = '' then Exit;
  if spec = '*' then begin
    Result := True;
    Exit;
  end;
  for i := 0 to PartCount(spec, ';') - 1 do begin
    d := Part(spec, ';', i);
    if SameText(nm, d) or SameText(Copy(nm, 1, Length(d) + 3), d + ' - ') then begin
      Result := True;
      Exit;
    end;
  end;
end;

procedure DumpSpec(id, spec: string; w: IInterface);
var
  i, n, last: integer;
  c: IInterface;
  nm, fid: string;
  lines: TStringList;
begin
  if (spec = '') or (not Assigned(w)) then Exit;
  fid := Hex8(w);
  lines := TStringList.Create;
  try
    n := ElementCount(w);
    for i := 0 to n - 1 do begin
      c := ElementByIndex(w, i);
      nm := Name(c);
      if (not SameText(nm, 'Record Header')) and SpecWants(spec, nm) then
        DumpElement(c, nm, 1, lines);
    end;
    last := lines.Count - 1;
    if last >= MAX_LINES then last := MAX_LINES - 1;
    for i := 0 to last do
      Report.Add('D' + #9 + id + #9 + fid + #9 + lines[i]);
    if lines.Count > MAX_LINES then
      Report.Add('D' + #9 + id + #9 + fid + #9 + '<line limit>' + #9 + IntToStr(lines.Count));
  finally
    lines.Free;
  end;
end;

function Hits(q: integer): integer;
begin
  Result := StrToInt(QHits[q]);
end;

function Full(q: integer): boolean;
begin
  Result := Hits(q) >= StrToInt(QLimit[q]);
end;

{ The count is replaced by Delete and Insert, so no indexed property is written. }
procedure CountHit(q: integer);
var
  n: integer;
begin
  n := Hits(q) + 1;
  QHits.Delete(q);
  QHits.Insert(q, IntToStr(n));
  Inc(TotalHits);
end;

procedure CreateLists;
begin
  Report := TStringList.Create;
  QId := TStringList.Create;
  QKind := TStringList.Create;
  QSig := TStringList.Create;
  QTarget := TStringList.Create;
  QCell := TStringList.Create;
  QDump := TStringList.Create;
  QLimit := TStringList.Create;
  QHits := TStringList.Create;
  TotalHits := 0;
end;

procedure FreeLists;
begin
  QId.Free;
  QKind.Free;
  QSig.Free;
  QTarget.Free;
  QCell.Free;
  QDump.Free;
  QLimit.Free;
  QHits.Free;
  Report.Free;
end;

procedure ReportQueries;
var
  q: integer;
begin
  for q := 0 to QId.Count - 1 do
    Report.Add('Q' + #9 + QId[q] + #9 + QKind[q] + #9 + QSig[q] + #9 + QTarget[q] + #9 + QCell[q] + #9 + QDump[q] + #9 + QLimit[q]);
end;

procedure ReportDone;
var
  q: integer;
  capped: string;
begin
  for q := 0 to QId.Count - 1 do begin
    if Full(q) then capped := '1' else capped := '0';
    Report.Add('DONE' + #9 + QId[q] + #9 + QHits[q] + #9 + capped);
  end;
end;
`;

function header(name, kinds, what) {
  return `{
  ${name}.pas - WP-010 read-only lookup pass (leaf-wp-010.1). GENERATED by tools/xedit/make-wp010-lookups.mjs from
  tools/xedit/wp010-lookups.csv (kinds ${kinds.join(", ")}); never edit by hand.
  ${what}

  READ-ONLY: no call adds, removes or changes a record, element, flag or master, and no plugin is saved (WP-037
  rules, tools/pc/xedit/readonly-rules.json, enforced by tools/pc/sktr_xedit.py before every run and by
  tools/gates/wp-010/check-pas.mjs). The only output is <SF1Edit folder>\\SkTr-reports\\${name}.txt, which
  sktr_xedit.py copies to --out. Run unattended (docs/parts/WP-010/bor-run.md).

  Report format "SKTR_WP010 v1" (TAB-separated; values have CR, LF and TAB written as \\r, \\n, \\t):
    SKTR_WP010 v1 <script>
    FILE <file> 0x<header flags> <flag names a;b> <masters a,b>      one per loaded file
    Q <id> <kind> <sig> <target> <cell> <dump> <limit>              one per query
    HIT <id> <sig> <FormID> <defining file> <winning file> <EditorID> <FULL name>
    REF <id> <role> <FormID> <sig> <file> <EditorID> <base sig> <base FormID> <base EditorID> <cell FormID> <cell EditorID>
    BY <id> <target FormID> <target EditorID> <sig> <FormID> <file> <EditorID> <name>
    D <id> <FormID> <element path> <value>                         dump lines of the winning override
    DONE <id> <hits> <capped 0|1>
    SKTR_WP010_END <script> queries=<n> hits=<n>
  FormIDs are 8 hex digits as SF1Edit's FormID() gives them, the load-order form (bor 2026-12-10); the gate
  scripts turn them into plugin-local IDs from each file's header (medium 4 digits, small 3, full 6).
  Only records new in a file are matched (IsMaster), so each match names its defining plugin; dumps read the
  winning override. Files named SkipTracer.esm or SkTr* are skipped.

  xEdit scripting API relied on: docs/parts/WP-010/xedit-api.md (each identifier with its evidence).
}
unit ${name};
`;
}

const RECORDS_BODY = `
function HasPath(w: IInterface; path: string): boolean;
begin
  Result := Assigned(ElementByPath(w, path));
  if (not Result) and (Length(path) = 4) then Result := Assigned(ElementBySignature(w, path));
end;

function HasKeyword(w: IInterface; alts: string): boolean;
var
  kw, k: IInterface;
  i: integer;
begin
  Result := False;
  kw := ElementBySignature(w, 'KWDA');
  if not Assigned(kw) then Exit;
  for i := 0 to ElementCount(kw) - 1 do begin
    k := LinksTo(ElementByIndex(kw, i));
    if Assigned(k) then
      if MatchAlts(EditorID(k), alts, 0) then begin
        Result := True;
        Exit;
      end;
  end;
end;

function HasValue(e: IInterface; alts: string; depth: integer): boolean;
var
  i, n: integer;
begin
  Result := False;
  if not Assigned(e) then Exit;
  n := ElementCount(e);
  if n = 0 then begin
    Result := MatchAlts(GetEditValue(e), alts, 0);
    Exit;
  end;
  if depth > MAX_DEPTH then Exit;
  for i := 0 to n - 1 do
    if HasValue(ElementByIndex(e, i), alts, depth + 1) then begin
      Result := True;
      Exit;
    end;
end;

function Matches(q: integer; r: IInterface): boolean;
var
  k, t: string;
begin
  k := QKind[q];
  t := QTarget[q];
  if k = 'edid' then Result := MatchAlts(EditorID(r), t, 0)
  else if k = 'prefix' then Result := MatchAlts(EditorID(r), t, 1)
  else if k = 'contains' then Result := MatchTarget(EditorID(r), t, 2)
  else if k = 'has' then Result := HasPath(WinningOverride(r), t)
  else if k = 'haskw' then Result := HasKeyword(WinningOverride(r), t)
  else if k = 'hasvalue' then Result := HasValue(ElementBySignature(WinningOverride(r), 'VMAD'), t, 0)
  else if k = 'childof' then Result := True
  else Result := False;
end;

procedure EmitHit(q: integer; r: IInterface);
var
  w: IInterface;
begin
  w := WinningOverride(r);
  Report.Add('HIT' + #9 + QId[q] + #9 + Signature(r) + #9 + Hex8(r) + #9 + FileOf(r) + #9 + FileOf(w) + #9 +
    EditorID(r) + #9 + OneLine(GetElementEditValues(w, 'FULL')));
  DumpSpec(QId[q], QDump[q], w);
  CountHit(q);
end;

{ Records of signature sig directly in group g; with recurse, also inside its child groups (scenes and topics
  are children of their quest). }
procedure ScanGroup(g: IInterface; q: integer; sig: string; recurse: boolean);
var
  i: integer;
  e: IInterface;
begin
  if not Assigned(g) then Exit;
  for i := 0 to ElementCount(g) - 1 do begin
    if Full(q) then Exit;
    e := ElementByIndex(g, i);
    if ElementType(e) = etGroupRecord then begin
      if recurse then ScanGroup(e, q, sig, recurse);
    end else if SameText(Signature(e), sig) then begin
      if IsMaster(e) then
        if Matches(q, e) then EmitHit(q, e);
    end;
  end;
end;

function IsQuestChild(sig: string): boolean;
begin
  Result := SameText(sig, 'SCEN') or SameText(sig, 'DIAL') or SameText(sig, 'DLBR') or SameText(sig, 'INFO');
end;

{ Kind childof: records of signature sig in the child group of every quest whose EditorID is one of the target
  names. Any version of the quest counts (a DLC file that adds scenes to a vanilla quest holds an override of the
  quest with its own child group); the records themselves must be new in their file. Found by the group they sit
  in, not by their names: the scenes of a quest need not start with the quest's EditorID (bor 2026-12-11,
  SE_Player_KT_Trait_Wanted). }
procedure ScanQuestChildren(f: IInterface; q: integer; sig: string);
var
  i: integer;
  g, e: IInterface;
begin
  g := GroupBySignature(f, 'QUST');
  if not Assigned(g) then Exit;
  for i := 0 to ElementCount(g) - 1 do begin
    if Full(q) then Exit;
    e := ElementByIndex(g, i);
    if ElementType(e) <> etGroupRecord then
      if SameText(Signature(e), 'QUST') then
        if MatchAlts(EditorID(e), QTarget[q], 0) then
          ScanGroup(ChildGroup(e), q, sig, True);
  end;
end;

procedure RunQuery(q: integer);
var
  i, s: integer;
  f: IInterface;
  sig: string;
begin
  for s := 0 to PartCount(QSig[q], '/') - 1 do begin
    sig := Part(QSig[q], '/', s);
    for i := 0 to FileCount - 1 do begin
      f := FileByIndex(i);
      if not IsOurFile(GetFileName(f)) then begin
        if QKind[q] = 'childof' then
          ScanQuestChildren(f, q, sig)
        else begin
          ScanGroup(GroupBySignature(f, sig), q, sig, False);
          if IsQuestChild(sig) then ScanGroup(GroupBySignature(f, 'QUST'), q, sig, True);
        end;
      end;
    end;
  end;
end;

procedure RunAll;
var
  q: integer;
begin
  for q := 0 to QId.Count - 1 do begin
    RunQuery(q);
    AddMessage(REPORT_NAME + ': ' + QId[q] + ' ' + QHits[q]);
  end;
end;
`;

const REFS_BODY = `
procedure DumpRef(id, spec: string; r: IInterface);
var
  lines: TStringList;
  i: integer;
  d: IInterface;
begin
  lines := TStringList.Create;
  try
    d := ElementBySignature(r, 'DATA');
    if Assigned(d) then DumpElement(d, 'DATA', 1, lines);
    for i := 0 to lines.Count - 1 do Report.Add('D' + #9 + id + #9 + Hex8(r) + #9 + lines[i]);
  finally
    lines.Free;
  end;
  if (spec <> '') and (spec <> 'DATA') then DumpSpec(id, spec, WinningOverride(r));
end;

procedure EmitRef(q: integer; role: string; r, base, cell: IInterface);
begin
  Report.Add('REF' + #9 + QId[q] + #9 + role + #9 + Hex8(r) + #9 + Signature(r) + #9 + FileOf(r) + #9 + EditorID(r) + #9 +
    Signature(base) + #9 + Hex8(base) + #9 + EditorID(base) + #9 + Hex8(cell) + #9 + EditorID(cell));
  DumpRef(QId[q], QDump[q], WinningOverride(r));
  CountHit(q);
end;

{ every placed reference under group g whose base signature is one of sigs (the neighbours of an anchor) }
procedure WalkCell(g: IInterface; q: integer; cell: IInterface);
var
  i: integer;
  e, b: IInterface;
begin
  if not Assigned(g) then Exit;
  for i := 0 to ElementCount(g) - 1 do begin
    if Full(q) then Exit;
    e := ElementByIndex(g, i);
    if ElementType(e) = etGroupRecord then
      WalkCell(e, q, cell)
    else if SameText(Signature(e), 'REFR') then begin
      b := LinksTo(ElementBySignature(e, 'NAME'));
      if Assigned(b) then
        if MatchAlts(Signature(b), QSig[q], 0) then EmitRef(q, 'near', e, b, cell);
    end;
  end;
end;

{ The cell of a placed reference: the reference's Cell element, else the record that owns the group holding it. }
function CellOf(r: IInterface): IInterface;
begin
  Result := LinksTo(ElementByName(r, 'Cell'));
  if not Assigned(Result) then Result := ChildrenOf(GetContainer(r));
end;

{ '/SIG/SIG/.../': every base signature some query can match ('' = no filter, when a query has '*'). Lets TestRef
  skip the query loop for the many references no query can match (bor 2026-12-11: the unfiltered walk ran past
  90 minutes on the full load order). }
function WantedSigs: string;
var
  q: integer;
begin
  Result := '/';
  for q := 0 to QId.Count - 1 do begin
    if QKind[q] = 'cellrefs' then Result := Result + 'NPC_/'
    else Result := Result + UpperCase(QSig[q]) + '/';
  end;
  if Pos('*', Result) > 0 then Result := '';
end;

procedure TestRef(r: IInterface; want: string);
var
  q: integer;
  b, c: IInterface;
  bs, be: string;
begin
  b := LinksTo(ElementBySignature(r, 'NAME'));
  if not Assigned(b) then Exit;
  bs := Signature(b);
  if want <> '' then
    if Pos('/' + UpperCase(bs) + '/', want) = 0 then Exit;
  be := EditorID(b);
  for q := 0 to QId.Count - 1 do begin
    if not Full(q) then begin
      if QKind[q] = 'refs' then begin
        if MatchAlts(bs, QSig[q], 0) and MatchTarget(be, QTarget[q], 2) then begin
          c := CellOf(r);
          if QCell[q] = '' then
            EmitRef(q, 'match', r, b, c)
          else if Assigned(c) then
            if MatchTarget(EditorID(c), QCell[q], 2) then EmitRef(q, 'match', r, b, c);
        end;
      end else if QKind[q] = 'cellrefs' then begin
        if SameText(bs, 'NPC_') and MatchTarget(be, QTarget[q], 2) then begin
          c := CellOf(r);
          EmitRef(q, 'anchor', r, b, c);
          if Assigned(c) then WalkCell(ChildGroup(c), q, c);
        end;
      end;
    end;
  end;
end;

procedure RunAll;
var
  i, j, n: integer;
  f, r: IInterface;
  s, want: string;
begin
  want := WantedSigs;
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if not IsOurFile(GetFileName(f)) then begin
      n := RecordCount(f);
      AddMessage(REPORT_NAME + ': ' + GetFileName(f) + ' ' + IntToStr(n) + ' records');
      for j := 0 to n - 1 do begin
        r := RecordByIndex(f, j);
        s := Signature(r);
        if SameText(s, 'REFR') or SameText(s, 'ACHR') then
          if IsMaster(r) then TestRef(r, want);
      end;
    end;
  end;
end;
`;

const REFBY_BODY = `
procedure EmitBy(q: integer; t: IInterface);
var
  j, n: integer;
  rb: IInterface;
begin
  n := ReferencedByCount(t);
  Report.Add('HIT' + #9 + QId[q] + #9 + Signature(t) + #9 + Hex8(t) + #9 + FileOf(t) + #9 + FileOf(WinningOverride(t)) + #9 +
    EditorID(t) + #9 + 'referencedby=' + IntToStr(n));
  for j := 0 to n - 1 do begin
    rb := ReferencedByIndex(t, j);
    Report.Add('BY' + #9 + QId[q] + #9 + Hex8(t) + #9 + EditorID(t) + #9 + Signature(rb) + #9 + Hex8(rb) + #9 +
      FileOf(rb) + #9 + EditorID(rb) + #9 + OneLine(Name(rb)));
  end;
  CountHit(q);
end;

procedure ScanGroup(g: IInterface; q: integer; sig: string);
var
  i: integer;
  e: IInterface;
begin
  if not Assigned(g) then Exit;
  for i := 0 to ElementCount(g) - 1 do begin
    if Full(q) then Exit;
    e := ElementByIndex(g, i);
    if ElementType(e) <> etGroupRecord then
      if SameText(Signature(e), sig) and IsMaster(e) then
        if MatchAlts(EditorID(e), QTarget[q], 0) then EmitBy(q, e);
  end;
end;

procedure RunAll;
var
  q, i, s: integer;
  f: IInterface;
  sig: string;
begin
  for q := 0 to QId.Count - 1 do begin
    for s := 0 to PartCount(QSig[q], '/') - 1 do begin
      sig := Part(QSig[q], '/', s);
      for i := 0 to FileCount - 1 do begin
        f := FileByIndex(i);
        if not IsOurFile(GetFileName(f)) then ScanGroup(GroupBySignature(f, sig), q, sig);
      end;
    end;
    AddMessage(REPORT_NAME + ': ' + QId[q] + ' ' + QHits[q]);
  end;
end;
`;

const BODIES = { SkTr_WP010Records: RECORDS_BODY, SkTr_WP010Refs: REFS_BODY, SkTr_WP010RefBy: REFBY_BODY };
const WHAT = {
  SkTr_WP010Records: "Finds records by EditorID, element, keyword, attached script name or parent quest and dumps the named elements.",
  SkTr_WP010Refs: "Walks every record of every loaded file once and reports the placed references the list asks for.",
  SkTr_WP010RefBy: "Lists what references each named record. Needs the reference build: run with sktr_xedit.py --build-refs.",
};

function entry(name) {
  return `
procedure LoadQueries;
begin
{QUERIES}
end;

function Initialize: integer;
begin
  CreateLists;
  try
    Report.Add('SKTR_WP010 v1' + #9 + REPORT_NAME);
    LoadQueries;
    ReportFiles;
    ReportQueries;
    RunAll;
    ReportDone;
    Report.Add('SKTR_WP010_END' + #9 + REPORT_NAME + #9 + 'queries=' + IntToStr(QId.Count) + #9 + 'hits=' + IntToStr(TotalHits));
    Report.SaveToFile(ProgramPath + 'SkTr-reports\\' + REPORT_NAME + '.txt');
    AddMessage(REPORT_NAME + ': ' + IntToStr(TotalHits) + ' hits');
  finally
    FreeLists;
  end;
  Result := 0;
end;

function Process(e: IInterface): integer;
begin
  Result := 0;
end;

function Finalize: integer;
begin
  Result := 0;
end;

end.
`;
}

export function generate(listText) {
  const rows = parseCsv(listText);
  const out = {};
  for (const [name, kinds] of Object.entries(SCRIPTS)) {
    const mine = rows.filter((r) => kinds.includes(r.kind));
    const common = COMMON.replace("const\n  MAX_DEPTH", `const\n  REPORT_NAME = '${name}';\n  MAX_DEPTH`);
    const text = header(name, kinds, WHAT[name]) + common + BODIES[name] + entry(name).replace("{QUERIES}", queryLines(mine));
    out[name + ".pas"] = text.replace(/\r?\n/g, "\r\n");
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = generate(readFileSync(LIST, "utf8"));
  const check = process.argv.includes("--check");
  let bad = 0;
  for (const [f, text] of Object.entries(files)) {
    const p = path.join(HERE, f);
    if (check) {
      const have = existsSync(p) ? readFileSync(p, "utf8") : null;
      if (have !== text) { console.log(`STALE ${f}`); bad++; }
    } else writeFileSync(p, text);
  }
  if (bad) process.exit(1);
  console.log(check ? "WP010 SCRIPTS IN STEP" : `WROTE ${Object.keys(files).join(", ")}`);
}
