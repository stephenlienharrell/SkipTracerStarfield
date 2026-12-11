{
  SkTr_Report.pas - read-only plugin report for Skip Tracer: Settled Systems (WP-037; line format defined
  in WP-007, plan/03 s.4.1, plan/02 E1-F01).

  READ-ONLY: this script never adds, removes or changes a record or element and never saves a plugin
  (checked by tools/gates/wp-037/check-xedit-readonly.mjs). Its only output is a text file in
  <SF1Edit folder>\SkTr-reports\, which tools\pc\sktr_xedit.py creates and copies to the evidence folder.

  Run unattended through tools\pc\sktr_xedit.ps1 (-autoload -nobuildrefs -script:SkTr_Report.pas -autoexit).
  One FILE line per loaded plugin named SkipTracer.esm or starting with SkTr (throwaway SkTr_Proto_WPNNN.esm):
    FILE=<name> MASTERS=<a,b> MEDIUM=<0|1> LOCALIZED=<0|1> OVERRIDES=<n> ITM=<n> DELETED=<n> HITME=<n>
    ERRORS=<n> SKIPPED_SIGS=<list> RECORDS=<n> SLOT=FDxx OUTOFRANGE=<n> FLAGS=0x<hex> SIGCOUNTS=<SIG:n;...>
  then a REF line with SFBGS003.esm's raw header flags (a known medium master) so the MEDIUM bit can be
  checked on bor, and one ERRDETAIL line per record whose Check() is not empty.
  "No errors" means ERRORS=0 over every signature not in SKIPPED_SIGS (audit P-07, TP-07).
  [Inferred, confirmed on bor by WP-007: header flag bits ESM $1, Localized $80, Medium $400; the
  ConflictThis constant ctIdenticalToMaster and ProgramPath are available to xEdit 4.1.5s scripts.]
}
unit SkTr_Report;

const
  SKIPPED = 'GPOF,GPOG,RELA,TMLM';
  FLAG_LOCALIZED = $80;
  FLAG_MEDIUM = $400;

var
  Report: TStringList;

function IsSkipped(sig: string): boolean;
begin
  Result := Pos(sig + ',', SKIPPED + ',') > 0;
end;

function IsOurFile(name: string): boolean;
begin
  Result := SameText(name, 'SkipTracer.esm') or SameText(Copy(name, 1, 4), 'SkTr');
end;

function HeaderFlags(f: IInterface): cardinal;
begin
  Result := GetElementNativeValues(ElementByIndex(f, 0), 'Record Header\Record Flags');
end;

{ '1' if the bit is set, else '0'. JvInterpreter's Ord(True) is -1, so no Ord here (bor 2026-12-10). }
function BitText(flags, bit: cardinal): string;
begin
  if (flags and bit) <> 0 then Result := '1' else Result := '0';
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

{ sigs holds one entry per record; sorted, equal neighbours are counted. }
function SigCountText(sigs: TStringList): string;
var
  i, run: integer;
  last: boolean;
begin
  Result := '';
  sigs.Sort;
  run := 0;
  for i := 0 to sigs.Count - 1 do begin
    run := run + 1;
    { JvInterpreter evaluates both sides of "or" (no short circuit), so sigs[i + 1] is read only when i is not the
      last index (bor 2026-12-10, same fix as SkTr_HeaderGate.pas). }
    last := i = sigs.Count - 1;
    if not last then last := sigs[i + 1] <> sigs[i];
    if last then begin
      if Result <> '' then Result := Result + ';';
      Result := Result + sigs[i] + ':' + IntToStr(run);
      run := 0;
    end;
  end;
end;

function ReportFile(f: IInterface): integer;
var
  i, overrides, itm, deleted, hitme, errors, outOfRange: integer;
  e: IInterface;
  sig, slot, err: string;
  fid, lofid: cardinal;
  counts: TStringList;
  flags: cardinal;
begin
  overrides := 0; itm := 0; deleted := 0; hitme := 0; errors := 0; outOfRange := 0;
  slot := '';
  counts := TStringList.Create;
  try
    for i := 0 to RecordCount(f) - 1 do begin
      e := RecordByIndex(f, i);
      sig := Signature(e);
      if sig <> 'TES4' then begin
        counts.Add(sig);
        fid := FormID(e);
        if not IsMaster(e) then begin
          Inc(overrides);
          if ConflictThisForMainRecord(e) = ctIdenticalToMaster then Inc(itm);
        end else begin
          { HITME exactly when SF1Edit warns "internal file FormID is a HITME": the stored FormID is not the fixed one
            (a medium plugin's own records are FD<number of medium masters>xxxx; FID change). An FD FormID holds
            a 16-bit object ID; any other own form with an object ID above $FFFF is out of the medium range. }
          if fid <> FixedFormID(e) then Inc(hitme);
          if ((fid shr 24) <> $FD) and ((fid and $00FFFFFF) > $FFFF) then Inc(outOfRange);
          if slot = '' then begin
            lofid := GetLoadOrderFormID(e);
            slot := IntToHex(lofid shr 16, 4);
          end;
        end;
        if GetIsDeleted(e) then Inc(deleted);
        if not IsSkipped(sig) then begin
          err := Check(e);
          if err <> '' then begin
            Inc(errors);
            Report.Add('ERRDETAIL FILE=' + GetFileName(f) + ' SIG=' + sig + ' EDID=' + EditorID(e) +
              ' FORMID=' + IntToHex(fid, 8) + ' MSG=' + err);
          end;
        end;
      end;
    end;
    flags := HeaderFlags(f);
    Report.Add('FILE=' + GetFileName(f) +
      ' MASTERS=' + MasterList(f) +
      ' MEDIUM=' + BitText(flags, FLAG_MEDIUM) +
      ' LOCALIZED=' + BitText(flags, FLAG_LOCALIZED) +
      ' OVERRIDES=' + IntToStr(overrides) +
      ' ITM=' + IntToStr(itm) +
      ' DELETED=' + IntToStr(deleted) +
      ' HITME=' + IntToStr(hitme) +
      ' ERRORS=' + IntToStr(errors) +
      ' SKIPPED_SIGS=' + SKIPPED +
      ' RECORDS=' + IntToStr(counts.Count) +
      ' SLOT=' + slot +
      ' OUTOFRANGE=' + IntToStr(outOfRange) +
      ' FLAGS=0x' + IntToHex(flags, 8) +
      ' SIGCOUNTS=' + SigCountText(counts));
  finally
    counts.Free;
  end;
  Result := 0;
end;

function Initialize: integer;
var
  i, found: integer;
  f: IInterface;
begin
  Report := TStringList.Create;
  found := 0;
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if IsOurFile(GetFileName(f)) then begin
      ReportFile(f);
      Inc(found);
    end;
    if SameText(GetFileName(f), 'SFBGS003.esm') then
      Report.Add('REF FILE=SFBGS003.esm FLAGS=0x' + IntToHex(HeaderFlags(f), 8));
  end;
  Report.Add('SKTR_REPORT_END files=' + IntToStr(found));
  Report.SaveToFile(ProgramPath + 'SkTr-reports\SkTr_Report.txt');
  AddMessage('SkTr_Report: ' + IntToStr(found) + ' file(s) reported');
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
