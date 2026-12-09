{
  SkTr_DumpText.pas - read-only: every player-facing string in our plugin, for tools\pc\text_lint.py
  (WP-037; plan/03 s.4.1; plan/02 E3, E4, E7, E8 text lines). READ-ONLY: no record or element is added,
  removed or changed and no plugin is saved (tools/gates/wp-037/check-xedit-readonly.mjs).
  Output: <SF1Edit folder>\SkTr-reports\SkTr_DumpText.txt, tab-separated, first line the header
    edid  sig  field  speaker  run  text
  speaker: for an INFO, the EditorID in its first GetIsID condition (who may say it), else '-'.
  run: 'ngp' when the INFO's, its topic's or its quest's EditorID contains NGP, else '1' (D168 lint).
  Tabs and line breaks inside a string are written as a space and the two characters \n.
  TMLM (terminal menus) is not dumped: SF1Edit 4.1.5s cannot parse it, so terminal text is linted from
  the source sheets in docs/ and from screenshots (plan/03 s.4.1, audit P-07, TP-07).
  [Inferred, confirmed on bor by WP-008: subrecord signatures FULL, SHRT, DESC, NNAM, CNAM, NAM1, RNAM,
  ITXT and the condition element names 'Function' and 'Parameter #1' in xEdit 4.1.5s for Starfield.]
}
unit SkTr_DumpText;

var
  Report: TStringList;
  StrCount: integer;

function IsOurFile(name: string): boolean;
begin
  Result := SameText(name, 'SkipTracer.esm') or SameText(Copy(name, 1, 4), 'SkTr');
end;

function Clean(s: string): string;
begin
  Result := StringReplace(s, #9, ' ', [rfReplaceAll]);
  Result := StringReplace(Result, #13#10, '\n', [rfReplaceAll]);
  Result := StringReplace(Result, #10, '\n', [rfReplaceAll]);
  Result := StringReplace(Result, #13, '\n', [rfReplaceAll]);
end;

{ Which subrecord signatures hold player-facing text for a record type. }
function TextSigs(recSig: string): string;
begin
  Result := ',FULL,SHRT,DESC,';
  if recSig = 'QUST' then Result := Result + 'NNAM,CNAM,';
  if recSig = 'INFO' then Result := Result + 'NAM1,RNAM,';
  if recSig = 'MESG' then Result := Result + 'ITXT,';
  if recSig = 'BOOK' then Result := Result + 'CNAM,';
end;

function FirstToken(s: string): string;
var
  p: integer;
begin
  p := Pos(' ', s);
  if p > 0 then Result := Copy(s, 1, p - 1) else Result := s;
end;

{ EditorID of the first GetIsID condition's subject, walking the INFO's elements. }
function SpeakerOf(el: IInterface): string;
var
  i: integer;
  child: IInterface;
begin
  Result := '';
  for i := 0 to ElementCount(el) - 1 do begin
    child := ElementByIndex(el, i);
    if Signature(child) = 'CTDA' then begin
      if SameText(GetElementEditValues(child, 'Function'), 'GetIsID') then begin
        Result := FirstToken(GetElementEditValues(child, 'Parameter #1'));
        Exit;
      end;
    end else if ElementCount(child) > 0 then begin
      Result := SpeakerOf(child);
      if Result <> '' then Exit;
    end;
  end;
end;

function Emit(edid, recSig, field, speaker, run, text: string): integer;
begin
  if Trim(text) <> '' then begin
    Report.Add(edid + #9 + recSig + #9 + field + #9 + speaker + #9 + run + #9 + Clean(text));
    Inc(StrCount);
  end;
  Result := 0;
end;

function WalkText(rec, el: IInterface; sigs, speaker, run: string): integer;
var
  i: integer;
  child: IInterface;
  s: string;
begin
  for i := 0 to ElementCount(el) - 1 do begin
    child := ElementByIndex(el, i);
    s := Signature(child);
    if (s <> '') and (Pos(',' + s + ',', sigs) > 0) and (ElementCount(child) = 0) then
      Emit(EditorID(rec), Signature(rec), s, speaker, run, GetEditValue(child))
    else if ElementCount(child) > 0 then
      WalkText(rec, child, sigs, speaker, run);
  end;
  Result := 0;
end;

function RunOf(a, b, c: string): string;
begin
  if (Pos('NGP', UpperCase(a)) > 0) or (Pos('NGP', UpperCase(b)) > 0) or (Pos('NGP', UpperCase(c)) > 0) then
    Result := 'ngp'
  else
    Result := '1';
end;

function DumpTopic(dial: IInterface): integer;
var
  i: integer;
  grp, info: IInterface;
  questEdid, speaker: string;
begin
  questEdid := EditorID(LinksTo(ElementBySignature(dial, 'QNAM')));
  WalkText(dial, dial, TextSigs('DIAL'), '-', RunOf(EditorID(dial), questEdid, ''));
  grp := ChildGroup(dial);
  for i := 0 to ElementCount(grp) - 1 do begin
    info := ElementByIndex(grp, i);
    if Signature(info) = 'INFO' then begin
      speaker := SpeakerOf(info);
      if speaker = '' then speaker := '-';
      WalkText(info, info, TextSigs('INFO'), speaker, RunOf(EditorID(info), EditorID(dial), questEdid));
    end;
  end;
  Result := 0;
end;

function DumpFile(f: IInterface): integer;
var
  j: integer;
  e: IInterface;
  sig: string;
begin
  for j := 0 to RecordCount(f) - 1 do begin
    e := RecordByIndex(f, j);
    sig := Signature(e);
    if sig = 'DIAL' then
      DumpTopic(e)
    else if (sig <> 'INFO') and (sig <> 'TMLM') and (sig <> 'TES4') then
      WalkText(e, e, TextSigs(sig), '-', RunOf(EditorID(e), '', ''));
  end;
  Result := 0;
end;

function Initialize: integer;
var
  i: integer;
  f: IInterface;
begin
  Report := TStringList.Create;
  StrCount := 0;
  Report.Add('edid' + #9 + 'sig' + #9 + 'field' + #9 + 'speaker' + #9 + 'run' + #9 + 'text');
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if IsOurFile(GetFileName(f)) then DumpFile(f);
  end;
  Report.SaveToFile(ProgramPath + 'SkTr-reports\SkTr_DumpText.txt');
  AddMessage('SkTr_DumpText: ' + IntToStr(StrCount) + ' string(s)');
  Report.Free;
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
