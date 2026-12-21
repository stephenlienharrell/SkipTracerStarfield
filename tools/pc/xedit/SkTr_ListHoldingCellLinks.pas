{
  SkTr_ListHoldingCellLinks.pas - read-only: every way into SkTr_HoldingCell without the console
  (WP-037; plan/02 E1-F04; F-06). READ-ONLY: no record or element is added, removed or changed and no
  plugin is saved (tools/gates/wp-037/check-xedit-readonly.mjs). Output: <SF1Edit folder>\SkTr-reports\
  SkTr_ListHoldingCellLinks.txt, copied to the evidence folder by tools\pc\sktr_xedit.py.

  Scans the loaded plugins named SkipTracer.esm or SkTr* (no other plugin can point into our cell
  without our plugin as a master, and vanilla cannot). Reports:
    LINK kind=door      a reference whose teleport (XTEL) leads to a door inside the holding cell
    LINK kind=mapmarker a map marker reference placed inside the holding cell
    LINK kind=questtarget a quest objective target whose alias is forced to a reference inside the cell
  Each LINK carries allowed=1 when its source record is one of our debug records (EditorID starting
  SkTr_Debug or SkTr_Test), else allowed=0. Last line:
    HOLDINGCELL_LINKS=<allowed=0 count> ALLOWED=<allowed=1 count> CELL_FOUND=<0|1>
  [Inferred, confirmed on bor by WP-005/WP-008: element names 'Cell', 'XTEL\Door', 'XMRK', 'QSTA',
  'ALST', 'ALFR' and 'Parameter' follow the xEdit 4.1.5s Starfield definitions.]
}
unit SkTr_ListHoldingCellLinks;

const
  CELL_EDID = 'SkTr_HoldingCell';

var
  Report: TStringList;
  HoldingCell: IInterface;
  Bad, Allowed: integer;
  CellFoundText: string;

function IsOurFile(name: string): boolean;
begin
  Result := SameText(name, 'SkipTracer.esm') or SameText(Copy(name, 1, 4), 'SkTr');
end;

function IsDebugRecord(e: IInterface): boolean;
var
  edid: string;
begin
  edid := EditorID(e);
  Result := SameText(Copy(edid, 1, 10), 'SkTr_Debug') or SameText(Copy(edid, 1, 9), 'SkTr_Test');
end;

function Describe(e: IInterface): string;
begin
  Result := EditorID(e);
  if Result = '' then Result := '[' + Signature(e) + ':' + IntToHex(GetLoadOrderFormID(e), 8) + ']';
end;

function CellOf(ref: IInterface): IInterface;
begin
  Result := LinksTo(ElementByName(ref, 'Cell'));
end;

function InHoldingCell(ref: IInterface): boolean;
var
  c: IInterface;
begin
  Result := False;
  if not Assigned(ref) then Exit;
  c := CellOf(ref);
  if Assigned(c) then
    Result := GetLoadOrderFormID(MasterOrSelf(c)) = GetLoadOrderFormID(MasterOrSelf(HoldingCell));
end;

function AddLink(kind: string; src: IInterface; detail: string): integer;
var
  ok: integer;
begin
  ok := Ord(IsDebugRecord(src));
  if ok = 1 then Inc(Allowed) else Inc(Bad);
  Report.Add('LINK kind=' + kind + ' from=' + Describe(src) + ' ' + detail + ' allowed=' + IntToStr(ok));
  Result := 0;
end;

function FindCell: integer;
var
  i, j: integer;
  f, e: IInterface;
begin
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if IsOurFile(GetFileName(f)) then
      for j := 0 to RecordCount(f) - 1 do begin
        e := RecordByIndex(f, j);
        if (Signature(e) = 'CELL') and SameText(EditorID(e), CELL_EDID) then HoldingCell := e;
      end;
  end;
  Result := 0;
end;

{ Collect the alias numbers that quest objectives target (QSTA), walking the record recursively. }
function CollectTargets(el: IInterface; targets: TStringList): integer;
var
  i: integer;
  child: IInterface;
begin
  for i := 0 to ElementCount(el) - 1 do begin
    child := ElementByIndex(el, i);
    if Signature(child) = 'QSTA' then
      targets.Add(GetElementEditValues(child, 'Alias'))
    else if ElementCount(child) > 0 then
      CollectTargets(child, targets);
  end;
  Result := 0;
end;

{ Report aliases whose number is targeted and whose forced reference (ALFR) sits in the holding cell. }
function CheckAliases(quest, el: IInterface; targets: TStringList): integer;
var
  i: integer;
  child, forced: IInterface;
  id: string;
begin
  for i := 0 to ElementCount(el) - 1 do begin
    child := ElementByIndex(el, i);
    if Assigned(ElementBySignature(child, 'ALST')) then begin
      id := GetElementEditValues(child, 'ALST');
      forced := LinksTo(ElementBySignature(child, 'ALFR'));
      if (targets.IndexOf(id) >= 0) and InHoldingCell(forced) then
        AddLink('questtarget', quest, 'alias=' + id + ' ref=' + Describe(forced));
    end else if ElementCount(child) > 0 then
      CheckAliases(quest, child, targets);
  end;
  Result := 0;
end;

function ScanFile(f: IInterface): integer;
var
  j: integer;
  e, dest: IInterface;
  sig: string;
  targets: TStringList;
begin
  for j := 0 to RecordCount(f) - 1 do begin
    e := RecordByIndex(f, j);
    sig := Signature(e);
    if (sig = 'REFR') or (sig = 'ACHR') then begin
      if Assigned(ElementBySignature(e, 'XTEL')) then begin
        dest := LinksTo(ElementByPath(e, 'XTEL\Door'));
        if InHoldingCell(dest) and not InHoldingCell(e) then
          AddLink('door', e, 'to=' + Describe(dest) + ' fromcell=' + Describe(CellOf(e)));
      end;
      if Assigned(ElementBySignature(e, 'XMRK')) and InHoldingCell(e) then
        AddLink('mapmarker', e, 'cell=' + CELL_EDID);
    end;
    if sig = 'QUST' then begin
      targets := TStringList.Create;
      try
        CollectTargets(e, targets);
        if targets.Count > 0 then CheckAliases(e, e, targets);
      finally
        targets.Free;
      end;
    end;
  end;
  Result := 0;
end;

function Initialize: integer;
var
  i: integer;
  f: IInterface;
begin
  Report := TStringList.Create;
  Bad := 0;
  Allowed := 0;
  FindCell;
  // Ord(True) is -1 in JvInterpreter (WP-010 xedit-api notes), so the flag is written as text (bor b10 read CELL_FOUND=-1).
  if Assigned(HoldingCell) then CellFoundText := '1' else CellFoundText := '0';
  if Assigned(HoldingCell) then
    for i := 0 to FileCount - 1 do begin
      f := FileByIndex(i);
      if IsOurFile(GetFileName(f)) then ScanFile(f);
    end;
  Report.Add('HOLDINGCELL_LINKS=' + IntToStr(Bad) + ' ALLOWED=' + IntToStr(Allowed) +
    ' CELL_FOUND=' + CellFoundText);
  Report.SaveToFile(ProgramPath + 'SkTr-reports\SkTr_ListHoldingCellLinks.txt');
  AddMessage('SkTr_ListHoldingCellLinks: ' + IntToStr(Bad) + ' link(s) outside debug records');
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
