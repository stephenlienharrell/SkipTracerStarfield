{
  SkTr_Lookup006.pas - read-only: the vanilla bases WP-006's cells and debug probe are built from (leaf-wp-006.2,
  docs/parts/WP-006/bor-run.md). READ-ONLY: no record or element is added, removed or changed and no plugin is saved
  (tools/pc/xedit/readonly-rules.json, checked by tools\pc\sktr_xedit.py before it runs). Output:
  <SF1Edit folder>\SkTr-reports\SkTr_Lookup006.txt, copied to the evidence folder by tools\pc\sktr_xedit.py --out.

  Lists records of Starfield.esm only, one line each:
    REC|<slot>|<SIG>|<local FormID, 6 hex>|<EditorID>|<OBND X1>|<Y1>|<Z1>|<X2>|<Y2>|<Z2>
  slots: marker (STAT COCMarkerHeading, XMarkerHeading, XMarker), floor (STAT whose EditorID holds "Floor"),
  terminal (every TERM), lighting (every LGTM), race (RACE HumanRace), npc (NPC_ whose EditorID starts "Crowd").
  Records without OBND print 0 for the box. Last line:
    LOOKUP006 END marker=<n> floor=<n> terminal=<n> lighting=<n> race=<n> npc=<n>
  tools/gates/wp-006/render-cells.mjs pick reads it and applies the pick rules.
  [Confirmed on bor 2026-12-10 (tests/gates/WP-006/evidence/obnd-probe.txt): SF1Edit names the bounds
  'OBND - Object Bounds\Min\X|Y|Z' and '\Max\X|Y|Z', floats in metres; the first guess 'OBND\X1' read 0 everywhere
  and the floor pick failed (E_PICK). A different path still leaves the box at 0 and the pick fails, never guesses.]
}
unit SkTr_Lookup006;

var
  Report: TStringList;
  CntMarker, CntFloor, CntTerm, CntLight, CntRace, CntNpc: integer;

function Num(e: IInterface; path: string): string;
begin
  Result := GetElementEditValues(e, path);
  if Result = '' then Result := '0';
end;

function Line(slot: string; e: IInterface): string;
begin
  Result := 'REC|' + slot + '|' + Signature(e) + '|' + IntToHex(FormID(e) and $FFFFFF, 6) + '|' + EditorID(e) + '|' +
    Num(e, 'OBND\Min\X') + '|' + Num(e, 'OBND\Min\Y') + '|' + Num(e, 'OBND\Min\Z') + '|' +
    Num(e, 'OBND\Max\X') + '|' + Num(e, 'OBND\Max\Y') + '|' + Num(e, 'OBND\Max\Z');
end;

function Scan(f: IInterface; sig: string): integer;
var
  g, e: IInterface;
  i: integer;
  edid: string;
begin
  Result := 0;
  g := GroupBySignature(f, sig);
  if not Assigned(g) then Exit;
  for i := 0 to ElementCount(g) - 1 do begin
    e := ElementByIndex(g, i);
    if Signature(e) <> sig then Continue;
    edid := EditorID(e);
    if sig = 'STAT' then begin
      if SameText(edid, 'COCMarkerHeading') or SameText(edid, 'XMarkerHeading') or SameText(edid, 'XMarker') then begin
        Report.Add(Line('marker', e)); Inc(CntMarker);
      end else if Pos('floor', LowerCase(edid)) > 0 then begin
        Report.Add(Line('floor', e)); Inc(CntFloor);
      end;
    end else if sig = 'TERM' then begin
      Report.Add(Line('terminal', e)); Inc(CntTerm);
    end else if sig = 'LGTM' then begin
      Report.Add(Line('lighting', e)); Inc(CntLight);
    end else if sig = 'RACE' then begin
      if SameText(edid, 'HumanRace') then begin Report.Add(Line('race', e)); Inc(CntRace); end;
    end else if sig = 'NPC_' then begin
      if SameText(Copy(edid, 1, 5), 'Crowd') then begin Report.Add(Line('npc', e)); Inc(CntNpc); end;
    end;
  end;
end;

function Initialize: integer;
var
  i: integer;
  f: IInterface;
begin
  Report := TStringList.Create;
  Report.Add('SkTr_Lookup006 report (read-only lookup of Starfield.esm for WP-006)');
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if SameText(GetFileName(f), 'Starfield.esm') then begin
      Report.Add('FILE=Starfield.esm');
      Scan(f, 'STAT');
      Scan(f, 'TERM');
      Scan(f, 'LGTM');
      Scan(f, 'RACE');
      Scan(f, 'NPC_');
    end;
  end;
  Report.Add('LOOKUP006 END marker=' + IntToStr(CntMarker) + ' floor=' + IntToStr(CntFloor) + ' terminal=' + IntToStr(CntTerm) +
    ' lighting=' + IntToStr(CntLight) + ' race=' + IntToStr(CntRace) + ' npc=' + IntToStr(CntNpc));
  Report.SaveToFile(ProgramPath + 'SkTr-reports\SkTr_Lookup006.txt');
  AddMessage('SkTr_Lookup006: done');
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
