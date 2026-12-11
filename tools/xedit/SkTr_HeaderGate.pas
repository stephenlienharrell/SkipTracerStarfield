{
  SkTr_HeaderGate.pas - read-only header gate report for SkipTracer.esm (and any loaded plugin whose name
  starts with SkTr) after every CK save (MASTER-PLAN s.2.2 "Header gate after every CK save", s.2.3;
  plan/03 s.6.5 step 4; final audit P-04, P-06, P-07; WP-004).

  READ-ONLY: no call adds, removes or changes anything and no plugin is saved (WP-037 rules, enforced by
  tools/pc/sktr_xedit.py and tools/gates/wp-004/check-pas.mjs). The only output is
  <SF1Edit folder>\SkTr-reports\SkTr_HeaderGate.txt; the decision is made by the Node gate
  tools/gates/wp-004/check-header.mjs, which reads that report (and, with --previous, the last committed one).

  Report format (version 1), one block per plugin:
    SKTR_HEADERGATE v1
    FILE=<plugin>
    MASTERS=<a,b>
    FLAGS=0x<8 hex>
    FLAGNAMES=<name;name>       (the set flags as SF1Edit names them; empty if the API gives no names)
    COUNTS RECORDS=<n> OWN=<n> OVERRIDES=<n> HITME=<n> OUTOFRANGE=<n> MINOBJ=<6 hex> MAXOBJ=<6 hex>
    SIG <sig> <n>               (one per signature, own records and overrides together, sorted)
    OVERRIDE SIG=<sig> FID=<8 hex> MASTERFILE=<file> EDID=<id>
    OUTOFRANGE SIG=<sig> FID=<8 hex> EDID=<id>
    HITME SIG=<sig> FID=<8 hex> EDID=<id>
    ENDFILE
  then REF lines for SFBGS003.esm (a known medium master) with its FLAGS and FLAGNAMES, so the medium bit can be
  cross-checked on bor, and SKTR_HEADERGATE_END files=<n>.
  OUTOFRANGE: an own record whose object ID is above $FFFF (a medium plugin has 4-hex-digit local IDs).
  HITME: a record whose stored FormID is not the one SF1Edit fixes it to (FormID <> FixedFormID), exactly when
  SF1Edit warns "internal file FormID is a HITME". Starfield counts masters per style: a medium plugin's own records
  are FD <number of medium masters> xxxx (FD01xxxx with Starfield.esm + the medium SFBGS003.esm), the form the CK
  writes; the old flag-only convert's 01xxxxxx is a HITME (FID change, docs/parts/FID/research.md). The object ID of
  an FD FormID is its low 16 bits, of any other its low 24.
  Counting matches tools/pc/xedit/SkTr_Report.pas (WP-037), so the two reports can be compared line by line.

  xEdit scripting API relied on (docs/parts/WP-004/xedit-api.md): FileCount, FileByIndex, GetFileName,
  MasterCount, MasterByIndex, RecordCount, RecordByIndex, ElementByIndex, ElementCount, ElementByPath, Name,
  Signature, FormID, FixedFormID, EditorID, IsMaster, MasterOrSelf, GetFile, GetElementNativeValues, ProgramPath, AddMessage;
  Pascal RTL: Assigned, IntToHex, IntToStr, SameText, Copy; TStringList Create/Add/Sort/SaveToFile/Free/Count.
  [Unverified, bor]: that the children of 'Record Header\Record Flags' are the set flags with their names.
}
unit SkTr_HeaderGate;

const
  REPORT_NAME = 'SkTr_HeaderGate';

var
  Report: TStringList;

function IsOurFile(fname: string): boolean;
begin
  Result := SameText(fname, 'SkipTracer.esm') or SameText(Copy(fname, 1, 4), 'SkTr');
end;

function MasterList(f: IInterface): string;
var
  i: integer;
begin
  Result := '';
  for i := 0 to MasterCount(f) - 1 do begin
    if i > 0 then Result := Result + ',';
    Result := Result + GetFileName(MasterByIndex(f, i));
  end;
end;

function HeaderFlags(f: IInterface): cardinal;
begin
  Result := GetElementNativeValues(ElementByIndex(f, 0), 'Record Header\Record Flags');
end;

{ The names of the set header flags, as SF1Edit shows them (children of the flags element). }
function FlagNames(f: IInterface): string;
var
  fl: IInterface;
  i: integer;
begin
  Result := '';
  fl := ElementByPath(ElementByIndex(f, 0), 'Record Header\Record Flags');
  if not Assigned(fl) then Exit;
  for i := 0 to ElementCount(fl) - 1 do begin
    if Result <> '' then Result := Result + ';';
    Result := Result + Name(ElementByIndex(fl, i));
  end;
end;

{ sigs holds one entry per record; sorted, equal neighbours are counted. }
procedure AddSigCounts(sigs: TStringList);
var
  i, run: integer;
  flush: boolean;
begin
  sigs.Sort;
  run := 0;
  for i := 0 to sigs.Count - 1 do begin
    run := run + 1;
    { JvInterpreter does not short-circuit 'or': never index sigs[i + 1] on the last item. }
    flush := (i = sigs.Count - 1);
    if not flush then flush := (sigs[i + 1] <> sigs[i]);
    if flush then begin
      Report.Add('SIG ' + sigs[i] + ' ' + IntToStr(run));
      run := 0;
    end;
  end;
end;

procedure GateFile(f: IInterface);
var
  i, own, overrides, hitme, outOfRange: integer;
  e: IInterface;
  sig: string;
  fid, obj, minObj, maxObj: cardinal;
  sigs, details: TStringList;
begin
  own := 0; overrides := 0; hitme := 0; outOfRange := 0;
  minObj := $FFFFFF; maxObj := 0;
  sigs := TStringList.Create;
  details := TStringList.Create;
  try
    for i := 0 to RecordCount(f) - 1 do begin
      e := RecordByIndex(f, i);
      sig := Signature(e);
      if sig <> 'TES4' then begin
        sigs.Add(sig);
        fid := FormID(e);
        if (fid shr 24) = $FD then obj := fid and $FFFF else obj := fid and $FFFFFF;
        if fid <> FixedFormID(e) then begin
          Inc(hitme);
          details.Add('HITME SIG=' + sig + ' FID=' + IntToHex(fid, 8) + ' EDID=' + EditorID(e));
        end;
        if IsMaster(e) then begin
          Inc(own);
          if obj < minObj then minObj := obj;
          if obj > maxObj then maxObj := obj;
          if obj > $FFFF then begin
            Inc(outOfRange);
            details.Add('OUTOFRANGE SIG=' + sig + ' FID=' + IntToHex(fid, 8) + ' EDID=' + EditorID(e));
          end;
        end else begin
          Inc(overrides);
          details.Add('OVERRIDE SIG=' + sig + ' FID=' + IntToHex(fid, 8) +
            ' MASTERFILE=' + GetFileName(GetFile(MasterOrSelf(e))) + ' EDID=' + EditorID(e));
        end;
      end;
    end;
    if own = 0 then minObj := 0;
    Report.Add('FILE=' + GetFileName(f));
    Report.Add('MASTERS=' + MasterList(f));
    Report.Add('FLAGS=0x' + IntToHex(HeaderFlags(f), 8));
    Report.Add('FLAGNAMES=' + FlagNames(f));
    Report.Add('COUNTS RECORDS=' + IntToStr(sigs.Count) + ' OWN=' + IntToStr(own) +
      ' OVERRIDES=' + IntToStr(overrides) + ' HITME=' + IntToStr(hitme) +
      ' OUTOFRANGE=' + IntToStr(outOfRange) + ' MINOBJ=' + IntToHex(minObj, 6) + ' MAXOBJ=' + IntToHex(maxObj, 6));
    AddSigCounts(sigs);
    details.Sort;
    for i := 0 to details.Count - 1 do Report.Add(details[i]);
    Report.Add('ENDFILE');
  finally
    sigs.Free;
    details.Free;
  end;
end;

function Initialize: integer;
var
  i, found: integer;
  f: IInterface;
begin
  Report := TStringList.Create;
  Report.Add('SKTR_HEADERGATE v1');
  found := 0;
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if IsOurFile(GetFileName(f)) then begin
      GateFile(f);
      Inc(found);
    end;
  end;
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if SameText(GetFileName(f), 'SFBGS003.esm') then
      Report.Add('REF FILE=SFBGS003.esm FLAGS=0x' + IntToHex(HeaderFlags(f), 8) + ' FLAGNAMES=' + FlagNames(f));
  end;
  Report.Add('SKTR_HEADERGATE_END files=' + IntToStr(found));
  Report.SaveToFile(ProgramPath + 'SkTr-reports\' + REPORT_NAME + '.txt');
  AddMessage(REPORT_NAME + ': ' + IntToStr(found) + ' file(s) checked');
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
