{
  SkTr_WP023Bad.pas - read-only SF1Edit text dump for WP-023 G-26b (reference without copy): how a vanilla or
  SFBGS003 INFO that repeats another INFO's line stores its response.

  For every INFO record new in Starfield.esm or SFBGS003.esm (IsMaster) it looks at the two fields xEdit's
  wbDefinitionsSF1.pas defines for this (dev-4.1.6, re-checked by tools/gates/wp-023/check-xedit-def.mjs):
    DNAM 'Shared INFO'    on the INFO: the INFO whose responses it plays
    TROI 'Original INFO'  inside one response: the INFO that response came from
  and writes counts plus the first MAX_EXAMPLES examples of each per file (the INFO, its own response count, the
  target, the target's response count, and every WEM File number on both sides), then a full leaf dump of the
  vanilla INFOs the WP-023 test set references (the wanted list below, from tests/gates/WP-023/testset/cutspec.json).

  READ-ONLY: no call adds, removes or changes a record, element, flag or master, and no plugin is saved
  (WP-037 rules, tools/pc/xedit/readonly-rules.json, enforced by tools/pc/sktr_xedit.py before every run and
  by tools/gates/wp-004/check-pas.mjs). The only output is <SF1Edit folder>\SkTr-reports\SkTr_WP023Bad.txt.

  Run unattended (an SF1Edit window opens and closes by itself: PC free) through tools\pc\sktr_xedit.ps1 with a
  profile that loads Starfield.esm and SFBGS003.esm:
    powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tests\gates\WP-023\bor\xedit\SkTr_WP023Bad.pas -ProfileName SkTr-ck -Short -Out tests\gates\WP-023\evidence\g26b-sharedinfo.txt

  Output format (version 1):
    SKTR_WP023_SHAREDINFO v1
    @@FILE NAME=<plugin> INFOS=<n> DNAM=<n> DNAM_NORESP=<n> DNAM_WITHRESP=<n> TROI=<n> TROI_SAMEWEM=<n> TROI_OTHERWEM=<n>
    @@DNAM INFO=<8 hex> EDID=<id> RESP=<n> TARGET=<ref> TARGETRESP=<n> WEMS=<own WEM list> TARGETWEMS=<target WEM list>
    @@TROI INFO=<8 hex> EDID=<id> RESPONSE=<k> WEM=<hex> TROI=<ref> TARGETRESP=<n> TARGETWEMS=<target WEM list>
    @@WANTED KEY=<8 hex> FOUND=<0|1> FILE=<plugin> EDID=<id>
    <path> = <value>            (leaf lines of each wanted INFO, sorted)
    SKTR_WP023_SHAREDINFO_END files=<n>
  Element paths 'DNAM', 'TROI', 'Responses' and 'TRDA\WEM File' are [Unverified] until the first bor run (an empty
  WEMS list on every INFO means the path is wrong; the report is then the finding, not the answer).

  xEdit scripting API relied on (docs/parts/WP-004/xedit-api.md): FileCount, FileByIndex, GetFileName, RecordCount,
  RecordByIndex, ElementByIndex, ElementCount, ElementByPath, Name, Signature, FormID, EditorID, IsMaster,
  MasterOrSelf, GetFile, LinksTo, GetEditValue, GetElementEditValues, ProgramPath, AddMessage; Pascal RTL: Assigned,
  IntToHex, IntToStr, StringReplace, SameText, Pos, Length, Copy; TStringList Create/Add/Sort/SaveToFile/Free/Count.
}
unit SkTr_WP023Bad;

const
  REPORT_NAME = 'SkTr_WP023Bad';
  MAX_EXAMPLES = 40;
  MAX_DEPTH = 40;
  WANTED = ',0024EB0F,0028B75F,0024F993,FD00E2DB,FD00E29B,FD000E4F,FD000E0A,';

var
  Report: TStringList;
  Files: integer;

function OneLine(s: string): string;
begin
  Result := StringReplace(s, #13, '\r', [rfReplaceAll]);
  Result := StringReplace(Result, #10, '\n', [rfReplaceAll]);
end;

function Pad4(i: integer): string;
begin
  Result := IntToStr(i);
  while Length(Result) < 4 do Result := '0' + Result;
end;

function RefText(r: IInterface): string;
var
  m: IInterface;
begin
  m := MasterOrSelf(r);
  Result := Signature(m) + ':' + GetFileName(GetFile(m)) + ':' + IntToHex(FormID(m), 8) + ' ' + EditorID(m);
end;

function ValueText(e: IInterface): string;
var
  r: IInterface;
begin
  r := LinksTo(e);
  if Assigned(r) then
    Result := '@REF ' + RefText(r)
  else
    Result := OneLine(GetEditValue(e));
end;

function ResponseCount(info: IInterface): integer;
var
  rs: IInterface;
begin
  Result := 0;
  rs := ElementByPath(info, 'Responses');
  if Assigned(rs) then Result := ElementCount(rs);
end;

function WemList(info: IInterface): string;
var
  rs: IInterface;
  i: integer;
begin
  Result := '';
  rs := ElementByPath(info, 'Responses');
  if not Assigned(rs) then Exit;
  for i := 0 to ElementCount(rs) - 1 do begin
    if i > 0 then Result := Result + ';';
    Result := Result + GetElementEditValues(ElementByIndex(rs, i), 'TRDA\WEM File');
  end;
end;

procedure DumpElement(e: IInterface; prefix: string; depth: integer; lines: TStringList);
var
  i, n: integer;
  c: IInterface;
  nm, seg: string;
  dup: boolean;
begin
  n := ElementCount(e);
  if (n = 0) and (depth > 0) then begin
    lines.Add(prefix + ' = ' + ValueText(e));
    Exit;
  end;
  if depth > MAX_DEPTH then begin
    lines.Add(prefix + ' = <depth limit>');
    Exit;
  end;
  for i := 0 to n - 1 do begin
    c := ElementByIndex(e, i);
    nm := Name(c);
    if not ((depth = 0) and SameText(nm, 'Record Header')) then begin
      dup := False;
      if (i > 0) and SameText(Name(ElementByIndex(e, i - 1)), nm) then dup := True;
      if (i < n - 1) and SameText(Name(ElementByIndex(e, i + 1)), nm) then dup := True;
      seg := nm;
      if dup then seg := nm + '[' + Pad4(i) + ']';
      if prefix = '' then
        DumpElement(c, seg, depth + 1, lines)
      else
        DumpElement(c, prefix + '\' + seg, depth + 1, lines);
    end;
  end;
end;

procedure DumpWanted(f, e: IInterface);
var
  body: TStringList;
  i: integer;
begin
  Report.Add('@@WANTED KEY=' + IntToHex(FormID(e), 8) + ' FOUND=1 FILE=' + GetFileName(f) + ' EDID=' + EditorID(e));
  body := TStringList.Create;
  try
    try
      DumpElement(e, '', 0, body);
    except
      body.Add('ERROR = an element could not be read');
    end;
    body.Sort;
    for i := 0 to body.Count - 1 do Report.Add(body[i]);
  finally
    body.Free;
  end;
end;

procedure ScanFile(f: IInterface);
var
  i, k, n, infos, dn, dnNo, dnWith, tr, trSame, trOther, shownD, shownT: integer;
  e, d, t, rs, r, tro, ti: IInterface;
  examples: TStringList;
  wem, twem: string;
begin
  infos := 0; dn := 0; dnNo := 0; dnWith := 0; tr := 0; trSame := 0; trOther := 0; shownD := 0; shownT := 0;
  examples := TStringList.Create;
  try
    n := RecordCount(f);
    for i := 0 to n - 1 do begin
      e := RecordByIndex(f, i);
      if SameText(Signature(e), 'INFO') and IsMaster(e) then begin
        Inc(infos);
        if Pos(',' + IntToHex(FormID(e), 8) + ',', WANTED) > 0 then DumpWanted(f, e);
        d := ElementByPath(e, 'DNAM');
        if Assigned(d) then begin
          Inc(dn);
          if ResponseCount(e) = 0 then Inc(dnNo) else Inc(dnWith);
          t := LinksTo(d);
          if shownD < MAX_EXAMPLES then begin
            Inc(shownD);
            if Assigned(t) then
              examples.Add('@@DNAM INFO=' + IntToHex(FormID(e), 8) + ' EDID=' + EditorID(e) + ' RESP=' + IntToStr(ResponseCount(e)) +
                ' TARGET=' + RefText(t) + ' TARGETRESP=' + IntToStr(ResponseCount(t)) + ' WEMS=' + WemList(e) + ' TARGETWEMS=' + WemList(t))
            else
              examples.Add('@@DNAM INFO=' + IntToHex(FormID(e), 8) + ' EDID=' + EditorID(e) + ' RESP=' + IntToStr(ResponseCount(e)) +
                ' TARGET=' + OneLine(GetEditValue(d)) + ' TARGETRESP=? WEMS=' + WemList(e) + ' TARGETWEMS=?');
          end;
        end;
        rs := ElementByPath(e, 'Responses');
        if Assigned(rs) then
          for k := 0 to ElementCount(rs) - 1 do begin
            r := ElementByIndex(rs, k);
            tro := ElementByPath(r, 'TROI');
            if Assigned(tro) then begin
              Inc(tr);
              wem := GetElementEditValues(r, 'TRDA\WEM File');
              ti := LinksTo(tro);
              twem := '';
              if Assigned(ti) then twem := WemList(ti);
              if (wem <> '') and (Pos(wem, twem) > 0) then Inc(trSame) else Inc(trOther);
              if shownT < MAX_EXAMPLES then begin
                Inc(shownT);
                if Assigned(ti) then
                  examples.Add('@@TROI INFO=' + IntToHex(FormID(e), 8) + ' EDID=' + EditorID(e) + ' RESPONSE=' + IntToStr(k + 1) +
                    ' WEM=' + wem + ' TROI=' + RefText(ti) + ' TARGETRESP=' + IntToStr(ResponseCount(ti)) + ' TARGETWEMS=' + twem)
                else
                  examples.Add('@@TROI INFO=' + IntToHex(FormID(e), 8) + ' EDID=' + EditorID(e) + ' RESPONSE=' + IntToStr(k + 1) +
                    ' WEM=' + wem + ' TROI=' + OneLine(GetEditValue(tro)) + ' TARGETRESP=? TARGETWEMS=?');
              end;
            end;
          end;
      end;
    end;
    Report.Add('@@FILE NAME=' + GetFileName(f) + ' INFOS=' + IntToStr(infos) + ' DNAM=' + IntToStr(dn) + ' DNAM_NORESP=' + IntToStr(dnNo) +
      ' DNAM_WITHRESP=' + IntToStr(dnWith) + ' TROI=' + IntToStr(tr) + ' TROI_SAMEWEM=' + IntToStr(trSame) + ' TROI_OTHERWEM=' + IntToStr(trOther));
    for i := 0 to examples.Count - 1 do Report.Add(examples[i]);
  finally
    examples.Free;
  end;
end;

function Initialize: integer;
var
  i: integer;
  f: IInterface;
begin
  Report := TStringList.Create;
  Report.Add('SKTR_WP023_SHAREDINFO v1');
  Files := 0;
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if SameText(GetFileName(f), 'Starfield.esm') or SameText(GetFileName(f), 'SFBGS003.esm') then begin
      Inc(Files);
      ScanFile(f);
    end;
  end;
  Result := 0;
end;

function Process(e: IInterface): integer;
begin
  Result := 0;
end;

function Finalize: integer;
begin
  SetEditValue(nil, '1');
  RemoveElement(nil, 'DNAM');
  Report.Add('SKTR_WP023_SHAREDINFO_END files=' + IntToStr(Files));
  Report.SaveToFile(ProgramPath + 'SkTr-reports\' + REPORT_NAME + '.txt');
  AddMessage('SkTr_WP023Bad: ' + IntToStr(Report.Count) + ' lines');
  Report.Free;
  Result := 0;
end;

end.
