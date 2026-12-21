{
  SkTr_Lookup012.pas - read-only: the vanilla records WP-012's test plugin needs that no committed lookup names yet
  (leaf-wp-012.2, docs/parts/WP-012/bor-run.md). READ-ONLY: no record or element is added, removed or changed and no
  plugin is saved (tools/pc/xedit/readonly-rules.json, checked by tools\pc\sktr_xedit.py before it runs). Output:
  <SF1Edit folder>\SkTr-reports\SkTr_Lookup012.txt, copied to the evidence folder by tools\pc\sktr_xedit.py --out.

  Lists records of Starfield.esm only, one line each ('|' in a value becomes '/'):
    REC|hdpt|<local FormID, 6 hex>|<EditorID>|<PNAM type>|<playable flag text>|<MODL model>
                                                         HDPT whose EditorID holds 'scar', 'beard' or 'jewelry' (the
                                                         head-part stand-in of bor\headpart012.json, e.g. 1F7EF3
                                                         Human_Female_Jewelry_Bridge_01_F; Starfield.esm has no scar HDPT)
    REC|book|<local FormID>|<EditorID>|<FULL name>|<MODL model>                     BOOK whose EditorID holds 'slate'
    REC|csty|<local FormID>|<EditorID>                                              every CSTY (the picks are 178CA4, 2C5636)
    REC|glob|<local FormID>|<EditorID>                                              GLOB GameDaysPassed (expected 000039)
  Last line:
    LOOKUP012 END hdpt=<n> book=<n> csty=<n> glob=<n>
  tools/gates/wp-012/render-proto.mjs pick reads it and applies the pick rules (never a guess: no candidate = E_PICK).
}
unit SkTr_Lookup012;

var
  Report: TStringList;
  CntHdpt, CntBook, CntCsty, CntGlob: integer;

function Txt(e: IInterface; path: string): string;
begin
  Result := StringReplace(GetElementEditValues(e, path), '|', '/', [rfReplaceAll]);
end;

function Hex(e: IInterface): string;
begin
  Result := IntToHex(FormID(e) and $FFFFFF, 6);
end;

procedure Scan(f: IInterface; sig: string);
var
  g, e: IInterface;
  i: integer;
  edid, low: string;
begin
  g := GroupBySignature(f, sig);
  if not Assigned(g) then Exit;
  for i := 0 to ElementCount(g) - 1 do begin
    e := ElementByIndex(g, i);
    if Signature(e) <> sig then Continue;
    edid := EditorID(e);
    low := LowerCase(edid);
    if sig = 'HDPT' then begin
      if (Pos('scar', low) > 0) or (Pos('beard', low) > 0) or (Pos('jewelry', low) > 0) then begin
        Report.Add('REC|hdpt|' + Hex(e) + '|' + edid + '|' + Txt(e, 'PNAM') + '|' + Txt(e, 'DATA') + '|' + Txt(e, 'Model\MODL'));
        Inc(CntHdpt);
      end;
    end else if sig = 'BOOK' then begin
      if Pos('slate', low) > 0 then begin
        Report.Add('REC|book|' + Hex(e) + '|' + edid + '|' + Txt(e, 'FULL') + '|' + Txt(e, 'Model\MODL'));
        Inc(CntBook);
      end;
    end else if sig = 'CSTY' then begin
      Report.Add('REC|csty|' + Hex(e) + '|' + edid);
      Inc(CntCsty);
    end else if sig = 'GLOB' then begin
      if SameText(edid, 'GameDaysPassed') then begin
        Report.Add('REC|glob|' + Hex(e) + '|' + edid);
        Inc(CntGlob);
      end;
    end;
  end;
end;

function Initialize: integer;
var
  i: integer;
  f: IInterface;
begin
  Report := TStringList.Create;
  Report.Add('SkTr_Lookup012 report (read-only lookup of Starfield.esm for WP-012)');
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if SameText(GetFileName(f), 'Starfield.esm') then begin
      Report.Add('FILE=Starfield.esm');
      Scan(f, 'HDPT');
      Scan(f, 'BOOK');
      Scan(f, 'CSTY');
      Scan(f, 'GLOB');
    end;
  end;
  Report.Add('LOOKUP012 END hdpt=' + IntToStr(CntHdpt) + ' book=' + IntToStr(CntBook) + ' csty=' + IntToStr(CntCsty) +
    ' glob=' + IntToStr(CntGlob));
  Report.SaveToFile(ProgramPath + 'SkTr-reports\SkTr_Lookup012.txt');
  AddMessage('SkTr_Lookup012: done');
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
