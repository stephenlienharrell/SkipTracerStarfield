{
  SkTr_W08Lookup.pas - READ-ONLY lookup for WP-008's throwaway harness (docs/parts/WP-008/bor-run.md step W1).
  No record or element is added, removed or changed and no plugin is saved (the read-only rules of
  tools/pc/xedit/readonly-rules.json, checked by tools/pc/sktr_xedit.py before the run).
  Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1
         tests\gates\WP-008\bor\xedit\SkTr_W08Lookup.pas -Short -Out <evidence>\lookup-report.txt
  Output: <SF1Edit folder>\SkTr-reports\SkTr_W08Lookup.txt, one tab-separated line per match, Starfield.esm only:
    LOOKUP <sig> <local FormID, 6 hex> <EditorID> <FULL name>
  for: GLOB GameHour, GameDaysPassed, TimeScale; AVIF CarryWeight; MISC 00000F (credits); NPC_ 005787;
  FURN whose EditorID holds "Bed"; interior CELL whose EditorID or name holds "Lodge" or "Akila".
  tests/gates/WP-008/bor/wp008.mjs lookup-pick turns the report into lookups.json by fixed rules.
  The CELL walk descends Block and Sub-Block groups only, never a cell's Children group (no references are read).
}
unit SkTr_W08Lookup;

var
  Report: TStringList;
  Hits: integer;

function Hex6(e: IInterface): string;
begin
  Result := IntToHex(FormID(e) and $FFFFFF, 6);
end;

procedure Hit(e: IInterface);
begin
  Report.Add('LOOKUP' + #9 + Signature(e) + #9 + Hex6(e) + #9 + EditorID(e) + #9 + GetElementEditValues(e, 'FULL'));
  Inc(Hits);
end;

function Wanted(sig, edid, full: string; id: cardinal): boolean;
var
  u, n: string;
begin
  u := UpperCase(edid);
  n := UpperCase(full);
  Result := False;
  if sig = 'GLOB' then
    Result := SameText(edid, 'GameHour') or SameText(edid, 'GameDaysPassed') or SameText(edid, 'TimeScale')
  else if sig = 'AVIF' then
    Result := SameText(edid, 'CarryWeight')
  else if sig = 'MISC' then
    Result := (id = $00000F)
  else if sig = 'NPC_' then
    Result := (id = $005787)
  else if sig = 'FURN' then
    Result := Pos('BED', u) > 0
  else if sig = 'CELL' then
    Result := (Pos('LODGE', u) > 0) or (Pos('AKILA', u) > 0) or (Pos('LODGE', n) > 0) or (Pos('AKILA', n) > 0);
end;

procedure ScanFlat(f: IInterface; sig: string);
var
  i: integer;
  grp, e: IInterface;
begin
  grp := GroupBySignature(f, sig);
  for i := 0 to ElementCount(grp) - 1 do begin
    e := ElementByIndex(grp, i);
    if Signature(e) = sig then
      if Wanted(sig, EditorID(e), GetElementEditValues(e, 'FULL'), FormID(e) and $FFFFFF) then
        Hit(e);
  end;
end;

procedure ScanCells(g: IInterface);
var
  i: integer;
  c: IInterface;
begin
  for i := 0 to ElementCount(g) - 1 do begin
    c := ElementByIndex(g, i);
    if Signature(c) = 'CELL' then begin
      if Wanted('CELL', EditorID(c), GetElementEditValues(c, 'FULL'), FormID(c) and $FFFFFF) then
        Hit(c);
    end
    else if (Signature(c) = 'GRUP') and (Pos('CHILDREN', UpperCase(Name(c))) = 0) then
      ScanCells(c);
  end;
end;

function Initialize: integer;
var
  i: integer;
  f: IInterface;
begin
  Report := TStringList.Create;
  Hits := 0;
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if SameText(GetFileName(f), 'Starfield.esm') then begin
      ScanFlat(f, 'GLOB');
      ScanFlat(f, 'AVIF');
      ScanFlat(f, 'MISC');
      ScanFlat(f, 'NPC_');
      ScanFlat(f, 'FURN');
      ScanCells(GroupBySignature(f, 'CELL'));
    end;
  end;
  Report.Add('LOOKUPS hits=' + IntToStr(Hits));
  Report.SaveToFile(ProgramPath + 'SkTr-reports\SkTr_W08Lookup.txt');
  AddMessage('SkTr_W08Lookup: ' + IntToStr(Hits) + ' hits');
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
