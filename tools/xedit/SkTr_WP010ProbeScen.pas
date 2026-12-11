{
  SkTr_WP010ProbeScen.pas - WP-010 read-only probe (leaf-wp-010.2, run sheet Part D). Written by hand (not generated;
  tools/gates/wp-010/check-pas.mjs checks it with the same rules as the generated scripts).

  Why: the first bor run of SkTr_WP010Records.pas found 0 SCEN records for HAIL-SCENES (kind prefix, target
  SE_Player_KT_Trait_Wanted) although QUST SE_Player_KT_Trait_Wanted (000EA112) exists. This probe shows how SF1Edit
  exposes that quest's child group, so the api-confirm rows "data-shape assumption 1" and "ChildrenOf" can be
  marked held or failed from report lines:
    - every version of the quest (any loaded file), its index in the file's QUST top group, its ChildGroup and the
      element that follows it in the top group (xEdit keeps a record's child group as the next sibling);
    - every element under that child group, groups included (DIAL topics hold their INFO in a nested group), with
      ElementType, signature, FormID, file, IsMaster, EditorID and the name SF1Edit shows;
    - ChildrenOf of the child group (must give the quest back);
    - for four placed references of the first-pass Refs report, the Cell element (ElementByName) next to the
      fallback ChildrenOf(GetContainer(r)), with GetIsPersistent, so the fallback is exercised on bor.

  READ-ONLY: no call adds, removes or changes a record, element, flag or master, and no plugin is saved (WP-037
  rules, tools/pc/xedit/readonly-rules.json, enforced by tools/pc/sktr_xedit.py before every run and by
  tools/gates/wp-010/check-pas.mjs). The only output is <SF1Edit folder>\SkTr-reports\SkTr_WP010ProbeScen.txt, which
  sktr_xedit.py copies to --out. Run unattended (docs/parts/WP-010/bor-run.md, Part D).

  Report format "SKTR_WP010 v1" (TAB-separated; values have CR, LF and TAB written as \r, \n, \t):
    SKTR_WP010 v1 SkTr_WP010ProbeScen
    FILE <file> 0x<header flags> <flag names a;b> <masters a,b>
    QUEST <file> <FormID> <EditorID> <IsMaster 0|1> <index in QUST top group> <child group 0|1> <child group name> <child count>
    NEXT <file> <quest FormID> <index> <GRUP|REC> <name of the element after the quest in the top group>
    PARENT <file> <quest FormID> <child group name> <ChildrenOf FormID> <ChildrenOf EditorID>
    CHILD <file> <quest FormID> <depth> <GRUP|REC> <sig> <FormID> <file of record> <IsMaster 0|1> <EditorID> <name>
    CELLOF <FormID> <found 0|1> <sig> <persistent 0|1> <Cell element FormID> <ChildrenOf(GetContainer) FormID> <same 0|1> <container name>
    SKTR_WP010_END SkTr_WP010ProbeScen quests=<n> children=<n> scen=<n> scenmaster=<n> cellof=<n>
  FormIDs are 8 hex digits as SF1Edit's FormID() gives them (load-order form). SkipTracer.esm and SkTr* files are
  skipped.

  xEdit scripting API relied on: docs/parts/WP-010/xedit-api.md (each identifier with its evidence).
}
unit SkTr_WP010ProbeScen;

const
  REPORT_NAME = 'SkTr_WP010ProbeScen';
  QUEST_EDID = 'SE_Player_KT_Trait_Wanted';
  MAX_DEPTH = 6;
  MAX_CHILDREN = 3000;

var
  Report: TStringList;
  NQuest, NChild, NScen, NScenMaster, NCellOf: integer;

function IsOurFile(fname: string): boolean;
begin
  Result := SameText(fname, 'SkipTracer.esm') or SameText(Copy(fname, 1, 4), 'SkTr');
end;

function OneLine(s: string): string;
begin
  Result := StringReplace(s, #13, '\r', [rfReplaceAll]);
  Result := StringReplace(Result, #10, '\n', [rfReplaceAll]);
  Result := StringReplace(Result, #9, '\t', [rfReplaceAll]);
end;

function Hex8(e: IInterface): string;
begin
  if Assigned(e) then Result := IntToHex(FormID(e), 8) else Result := '';
end;

function FileOf(e: IInterface): string;
begin
  if Assigned(e) then Result := GetFileName(GetFile(e)) else Result := '';
end;

function B01(b: boolean): string;
begin
  if b then Result := '1' else Result := '0';
end;

function KindOf(e: IInterface): string;
begin
  if ElementType(e) = etGroupRecord then Result := 'GRUP' else Result := 'REC';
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

function HeaderFlags(f: IInterface): cardinal;
begin
  Result := GetElementNativeValues(ElementByIndex(f, 0), 'Record Header\Record Flags');
end;

procedure ReportFiles;
var
  i: integer;
  f: IInterface;
begin
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    Report.Add('FILE' + #9 + GetFileName(f) + #9 + '0x' + IntToHex(HeaderFlags(f), 8) + #9 +
      FlagNames(f) + #9 + MasterList(f));
  end;
end;

{ Every element under group g, groups included, down to MAX_DEPTH. }
procedure ListGroup(fname, qfid: string; g: IInterface; depth: integer);
var
  i: integer;
  e: IInterface;
begin
  if not Assigned(g) then Exit;
  for i := 0 to ElementCount(g) - 1 do begin
    if NChild >= MAX_CHILDREN then Exit;
    e := ElementByIndex(g, i);
    Inc(NChild);
    if ElementType(e) = etGroupRecord then begin
      Report.Add('CHILD' + #9 + fname + #9 + qfid + #9 + IntToStr(depth) + #9 + 'GRUP' + #9 + '' + #9 + '' + #9 + '' + #9 +
        '' + #9 + '' + #9 + OneLine(Name(e)));
      if depth < MAX_DEPTH then ListGroup(fname, qfid, e, depth + 1);
    end else begin
      if SameText(Signature(e), 'SCEN') then begin
        Inc(NScen);
        if IsMaster(e) then Inc(NScenMaster);
      end;
      Report.Add('CHILD' + #9 + fname + #9 + qfid + #9 + IntToStr(depth) + #9 + 'REC' + #9 + Signature(e) + #9 + Hex8(e) + #9 +
        FileOf(e) + #9 + B01(IsMaster(e)) + #9 + EditorID(e) + #9 + OneLine(Name(e)));
    end;
  end;
end;

procedure ProbeQuest(f, g, q: IInterface; i: integer);
var
  cg, nx, p: IInterface;
  fname, qfid, cgName: string;
  n: integer;
begin
  Inc(NQuest);
  fname := GetFileName(f);
  qfid := Hex8(q);
  cg := ChildGroup(q);
  cgName := '';
  n := 0;
  if Assigned(cg) then begin
    cgName := OneLine(Name(cg));
    n := ElementCount(cg);
  end;
  Report.Add('QUEST' + #9 + fname + #9 + qfid + #9 + EditorID(q) + #9 + B01(IsMaster(q)) + #9 + IntToStr(i) + #9 +
    B01(Assigned(cg)) + #9 + cgName + #9 + IntToStr(n));
  if i + 1 < ElementCount(g) then begin
    nx := ElementByIndex(g, i + 1);
    Report.Add('NEXT' + #9 + fname + #9 + qfid + #9 + IntToStr(i + 1) + #9 + KindOf(nx) + #9 + OneLine(Name(nx)));
  end;
  if Assigned(cg) then begin
    p := ChildrenOf(cg);
    Report.Add('PARENT' + #9 + fname + #9 + qfid + #9 + cgName + #9 + Hex8(p) + #9 + EditorID(p));
    ListGroup(fname, qfid, cg, 1);
  end;
end;

procedure ProbeQuests;
var
  i, j: integer;
  f, g, e: IInterface;
begin
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if not IsOurFile(GetFileName(f)) then begin
      g := GroupBySignature(f, 'QUST');
      if Assigned(g) then
        for j := 0 to ElementCount(g) - 1 do begin
          e := ElementByIndex(g, j);
          if ElementType(e) <> etGroupRecord then
            if SameText(EditorID(e), QUEST_EDID) then ProbeQuest(f, g, e, j);
        end;
    end;
  end;
end;

{ One placed reference of Starfield.esm by its FormID (file-relative there: Starfield.esm has no masters). }
procedure ProbeRef(f: IInterface; fid: string);
var
  r, c1, c2, ct: IInterface;
  ctName: string;
begin
  Inc(NCellOf);
  r := RecordByFormID(f, StrToInt('$' + fid), True);
  if not Assigned(r) then begin
    Report.Add('CELLOF' + #9 + fid + #9 + '0' + #9 + '' + #9 + '' + #9 + '' + #9 + '' + #9 + '' + #9 + '');
    Exit;
  end;
  c1 := LinksTo(ElementByName(r, 'Cell'));
  ct := GetContainer(r);
  c2 := ChildrenOf(ct);
  ctName := '';
  if Assigned(ct) then ctName := OneLine(Name(ct));
  Report.Add('CELLOF' + #9 + fid + #9 + '1' + #9 + Signature(r) + #9 + B01(GetIsPersistent(r)) + #9 + Hex8(c1) + #9 +
    Hex8(c2) + #9 + B01(Hex8(c1) = Hex8(c2)) + #9 + ctName);
end;

procedure ProbeRefs;
var
  i: integer;
  f: IInterface;
begin
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if SameText(GetFileName(f), 'Starfield.esm') then begin
      ProbeRef(f, '0022EEE3');
      ProbeRef(f, '000482F7');
      ProbeRef(f, '0006185D');
      ProbeRef(f, '000D4615');
    end;
  end;
end;

function Initialize: integer;
begin
  Report := TStringList.Create;
  NQuest := 0;
  NChild := 0;
  NScen := 0;
  NScenMaster := 0;
  NCellOf := 0;
  try
    Report.Add('SKTR_WP010 v1' + #9 + REPORT_NAME);
    ReportFiles;
    ProbeQuests;
    ProbeRefs;
    Report.Add('SKTR_WP010_END' + #9 + REPORT_NAME + #9 + 'quests=' + IntToStr(NQuest) + #9 + 'children=' + IntToStr(NChild) +
      #9 + 'scen=' + IntToStr(NScen) + #9 + 'scenmaster=' + IntToStr(NScenMaster) + #9 + 'cellof=' + IntToStr(NCellOf));
    Report.SaveToFile(ProgramPath + 'SkTr-reports\' + REPORT_NAME + '.txt');
    AddMessage(REPORT_NAME + ': quests=' + IntToStr(NQuest) + ' scen=' + IntToStr(NScen));
  finally
    Report.Free;
  end;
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
