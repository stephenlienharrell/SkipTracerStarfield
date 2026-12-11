unit SkTr_Wrong;
// Positive control for tools/gates/wp-010/check-pas.mjs: a write call, LF line ends, a second SaveToFile,
// an identifier not in the API table and an unbalanced begin.
const
  REPORT_NAME = 'SkTr_Bad';

function Initialize: integer;
var
  e: IInterface;
  Report: TStringList;
begin
  Report := TStringList.Create;
  e := RecordByIndex(FileByIndex(0), 1);
  SetEditValue(e, 'changed');
  AddElement(e, 'KWDA');
  FrobnicateRecord(e);
  Report.SaveToFile(ProgramPath + 'SkTr-reports\' + REPORT_NAME + '.txt');
  Report.SaveToFile('C:\elsewhere.txt');
  begin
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
