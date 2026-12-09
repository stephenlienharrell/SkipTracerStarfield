{
  POSITIVE CONTROL for leaf-wp-037.1:G10 (never copied to SF1Edit). One call of each forbidden kind; the
  read-only scan must flag every one. A forbidden name inside this comment or a string must NOT count:
  SetEditValue AddNewFile
}
unit SkTr_Writes;

function Initialize: integer;
var
  f, e, n: IInterface;
  sl: TStringList;
begin
  f := AddNewFile;
  AddMasterIfMissing(f, 'Starfield.esm', False);
  e := wbCopyElementToFile(RecordByIndex(FileByIndex(0), 1), f, False, True);
  n := Add(e, 'FULL', True);
  SetEditValue(n, 'changed');
  SetElementEditValues(e, 'EDID', 'SkTr_Changed');
  SetElementNativeValues(e, 'Record Header\Record Flags', 1);
  RemoveElement(e, 'DESC');
  Remove(n);
  SetIsDeleted(e, True);
  SetEditorID(e, 'SkTr_X');
  ElementAssign(e, HighInteger, nil, False);
  sl := TStringList.Create;
  sl.Add('a method Add is fine');
  sl.SaveToFile(DataPath + 'SkTr_out.txt');
  sl.Free;
  AddMessage('SetEditValue in a string does not count');
  Result := 0;
end;

end.
