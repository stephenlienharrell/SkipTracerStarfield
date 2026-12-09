{
  Positive-control fixture for tools/gates/wp-004/check-pas.mjs (leaf-prep-b1-tooling:G2). NOT a real script:
  it writes to a record, calls an API that docs/parts/WP-004/xedit-api.md does not list, and saves its report
  outside SkTr-reports. A comment that says SetEditValue must not count; only the call in the code does.
}
unit SkTr_BadDump;

const
  REPORT_NAME = 'SkTr_BadDump';

var
  Report: TStringList;

function Initialize: integer;
var
  e: IInterface;
begin
  Report := TStringList.Create;
  e := RecordByIndex(FileByIndex(0), 1);
  SetEditValue(ElementByPath(e, 'EDID'), 'SkTr_Changed');
  Report.Add(GetFileName(GetContainer(e)));
  Report.SaveToFile('C:\Temp\' + REPORT_NAME + '.txt');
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
