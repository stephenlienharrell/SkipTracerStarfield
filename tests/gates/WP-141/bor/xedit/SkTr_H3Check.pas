{ Read-only check for WP-141 H3 (copy of WP-205's SkTr_WP205Check.pas, filter SkipTracer*): was WP-205 P5/P11 (Mutagen-written plugin readback): header flags, masters, every record's FormIDs, EditorID, xEdit Check() errors and full edit-value text. Output path comes from the file SkTr_WP205Out.txt next to SF1Edit64.exe. Saves nothing. }
unit SkTr_H3Check;

var
  sl: TStringList;
  nErr: integer;

procedure DumpElem(e: IInterface; ind: string);
var
  k: integer;
  c: IInterface;
begin
  for k := 0 to Pred(ElementCount(e)) do begin
    c := ElementByIndex(e, k);
    if Name(c) = 'Record Header' then Continue;
    sl.Add(ind + Name(c) + ' = ' + GetEditValue(c));
    DumpElem(c, ind + '  ');
  end;
end;

function Initialize: integer;
var
  i, j, m: integer;
  f, r, h: IInterface;
  outp, err: string;
  cfg: TStringList;
begin
  cfg := TStringList.Create;
  cfg.LoadFromFile(ProgramPath + 'SkTr_WP205Out.txt');
  outp := Trim(cfg[0]);
  cfg.Free;
  sl := TStringList.Create;
  nErr := 0;
  sl.Add('SF1Edit H3 check ' + DateTimeToStr(Now) + ' data=' + DataPath);
  for i := 0 to Pred(FileCount) do begin
    f := FileByIndex(i);
    sl.Add('file ' + IntToStr(i) + #9 + GetFileName(f) + #9 + 'loadorder=' + IntToHex(GetLoadOrder(f), 2));
    if Pos('skiptracer', LowerCase(GetFileName(f))) = 1 then begin
      h := ElementByIndex(f, 0);
      sl.Add('  header flags=' + GetElementEditValues(h, 'Record Header\Record Flags'));
      for m := 0 to Pred(MasterCount(f)) do
        sl.Add('  master ' + IntToStr(m) + ' ' + GetFileName(MasterByIndex(f, m)));
      for j := 0 to Pred(RecordCount(f)) do begin
        r := RecordByIndex(f, j);
        err := Check(r);
        if err <> '' then nErr := nErr + 1;
        sl.Add('  ' + Signature(r) + #9 + 'fileFormID=' + IntToHex(FormID(r), 8) + #9 + 'loadOrderFormID=' + IntToHex(GetLoadOrderFormID(r), 8) + #9 + EditorID(r) + #9 + 'check=' + err);
        DumpElem(r, '      ');
      end;
    end;
  end;
  sl.Add('errors=' + IntToStr(nErr));
  sl.SaveToFile(outp);
  sl.Free;
  Result := 1;
end;

end.
