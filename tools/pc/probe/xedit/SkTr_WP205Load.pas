{ Read-only load check for WP-205 P10: one line per loaded file (index, name, record count) to the path in SkTr_WP205LoadOut.txt next to SF1Edit64.exe. Creates no plugin. }
unit SkTr_WP205Load;

var
  sl: TStringList;

function Initialize: integer;
var
  i: integer;
  f: IInterface;
  cfg: TStringList;
begin
  sl := TStringList.Create;
  sl.Add('SF1Edit load check ' + DateTimeToStr(Now));
  for i := 0 to Pred(FileCount) do begin
    f := FileByIndex(i);
    sl.Add(IntToStr(i) + #9 + GetFileName(f) + #9 + 'records=' + IntToStr(RecordCount(f)));
  end;
  cfg := TStringList.Create; cfg.LoadFromFile(ProgramPath + 'SkTr_WP205LoadOut.txt'); sl.SaveToFile(Trim(cfg[0])); cfg.Free;
  sl.Free;
  Result := 1;
end;

end.
