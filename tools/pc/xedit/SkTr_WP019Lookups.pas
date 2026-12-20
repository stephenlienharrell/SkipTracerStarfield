{
  SkTr_WP019Lookups.pas - read-only lookups for WP-019 (G-18 cruise exit, G-30 PCM overlays; leaf-wp-019.2 A2).
  READ-ONLY: no record or element is added, removed or changed and no plugin is saved
  (tools/gates/wp-037/check-xedit-readonly.mjs, tools/pc/xedit/readonly-rules.json). Output: <SF1Edit folder>\
  SkTr-reports\SkTr_WP019Lookups.txt, copied to the evidence folder by tools\pc\sktr_xedit.py; decided by
  tools/gates/wp-019/check-lookups.mjs.

  Run with the full load order (no --short): the Free Lanes records live in the official SFBGS00D.esm, which the
  engine always loads but our plugin may not master (D214), so the lookups read it to learn the vanilla pattern only.

  Lines (one per item; values never hold a TAB or a line break):
    SKTR_WP019_LOOKUPS v1
    FILE name=<plugin> idx=<load index>
    NODE sig=<PCMT|PCBN|PCCN> edid=<EditorID> master=<file> ovr=<file;file|-> parent=<ref|-> prev=<ref|->
         content=<ref|-> kw=<edid;edid|-> kids=<ref;ref|-> mkids=<ref;ref|->
         (ref = SIG:file:EditorID of the record's master; parent, prev, content and kids from the winning version,
          mkids from the master version: a child that a later file lists only in its override shows in kids alone)
    QUEST edid=<EditorID> master=<file> win=<file>
    QLEAF edid=<quest> path=<element path> value=<display value>      (aliases and scripts subtrees of the quest)
    QLINK edid=<quest> path=<element path> to=<ref> kw=<edid;edid|->    (records an alias leaf points to)
    NAMED sig=<sig> file=<file> edid=<EditorID>                          (EditorID contains Cruise or Interdict)
    SKTR_WP019_END nodes=<n> pcmt=<n> pcbn=<n> pccn=<n> quests=<n> named=<n>
  [Inferred, confirmed on bor by the first run (leaf-wp-019.2 A2): the PCM element names PRTN, PRVN, PCCC and
  'Nodes' follow xEdit's wbDefinitionsSF1.pas (dev-4.1.6, 286490d9), as tools/gates/wp-019/check-sources.mjs
  re-reads; the group signatures PCMT, PCBN and PCCN are the record signatures.]
}
unit SkTr_WP019Lookups;

const
  MAX_LINES = 60000;
  MAX_NAMED = 400;

var
  Report, Quests: TStringList;
  NodeTotal, NPcmt, NPcbn, NPccn, QuestTotal, NamedTotal: integer;

function OneLine(s: string): string;
begin
  Result := StringReplace(s, #13, '\r', [rfReplaceAll]);
  Result := StringReplace(Result, #10, '\n', [rfReplaceAll]);
  Result := StringReplace(Result, #9, '\t', [rfReplaceAll]);
  Result := StringReplace(Result, ' ', '_', [rfReplaceAll]);
end;

function Emit(s: string): integer;
begin
  if Report.Count < MAX_LINES then Report.Add(s);
  Result := 0;
end;

function RefText(r: IInterface): string;
var
  m: IInterface;
begin
  if not Assigned(r) then begin
    Result := '-';
    Exit;
  end;
  m := MasterOrSelf(r);
  Result := Signature(m) + ':' + GetFileName(GetFile(m)) + ':' + EditorID(m);
end;

function LinkText(e: IInterface): string;
begin
  if Assigned(e) then Result := RefText(LinksTo(e)) else Result := '-';
end;

{ Every record that a leaf under e links to, as ref texts joined by ';'. }
function CollectLinks(e: IInterface; acc: string): string;
var
  i: integer;
  c, t: IInterface;
begin
  Result := acc;
  if not Assigned(e) then Exit;
  if ElementCount(e) = 0 then begin
    t := LinksTo(e);
    if Assigned(t) then begin
      if Result <> '' then Result := Result + ';';
      Result := Result + RefText(t);
    end;
    Exit;
  end;
  for i := 0 to ElementCount(e) - 1 do begin
    c := ElementByIndex(e, i);
    Result := CollectLinks(c, Result);
  end;
end;

function OrDash(s: string): string;
begin
  if s = '' then Result := '-' else Result := s;
end;

function KeywordText(rec: IInterface): string;
var
  i: integer;
  s: string;
  kw, t: IInterface;
begin
  s := '';
  kw := ElementBySignature(ElementByName(rec, 'Keywords'), 'KWDA');
  if Assigned(kw) then
    for i := 0 to ElementCount(kw) - 1 do begin
      t := LinksTo(ElementByIndex(kw, i));
      if Assigned(t) then begin
        if s <> '' then s := s + ';';
        s := s + EditorID(t);
      end;
    end;
  Result := OrDash(s);
end;

function OverrideFiles(m: IInterface): string;
var
  i: integer;
  s: string;
begin
  s := '';
  for i := 0 to OverrideCount(m) - 1 do begin
    if s <> '' then s := s + ';';
    s := s + GetFileName(GetFile(OverrideByIndex(m, i)));
  end;
  Result := OrDash(s);
end;

function DoNode(m: IInterface): integer;
var
  w: IInterface;
  sig: string;
begin
  w := WinningOverride(m);
  sig := Signature(m);
  Inc(NodeTotal);
  if sig = 'PCMT' then Inc(NPcmt);
  if sig = 'PCBN' then Inc(NPcbn);
  if sig = 'PCCN' then Inc(NPccn);
  Emit('NODE sig=' + sig + ' edid=' + OneLine(EditorID(m)) + ' master=' + GetFileName(GetFile(m)) +
    ' ovr=' + OverrideFiles(m) + ' parent=' + LinkText(ElementBySignature(w, 'PRTN')) +
    ' prev=' + LinkText(ElementBySignature(w, 'PRVN')) + ' content=' + LinkText(ElementBySignature(w, 'PCCC')) +
    ' kw=' + KeywordText(w) + ' kids=' + OrDash(CollectLinks(ElementByName(w, 'Nodes'), '')) +
    ' mkids=' + OrDash(CollectLinks(ElementByName(m, 'Nodes'), '')));
  Result := 0;
end;

function ScanNodes(f: IInterface; sig: string): integer;
var
  g, e: IInterface;
  i: integer;
begin
  g := GroupBySignature(f, sig);
  if Assigned(g) then
    for i := 0 to ElementCount(g) - 1 do begin
      e := ElementByIndex(g, i);
      if (Signature(e) = sig) and IsMaster(e) then DoNode(e);
    end;
  Result := 0;
end;

function DumpLeaves(q: string; e: IInterface; path: string): integer;
var
  i: integer;
  c, t: IInterface;
  p: string;
begin
  if not Assigned(e) then begin
    Result := 0;
    Exit;
  end;
  if ElementCount(e) = 0 then begin
    Emit('QLEAF edid=' + q + ' path=' + OneLine(path) + ' value=' + OneLine(GetEditValue(e)));
    t := LinksTo(e);
    if Assigned(t) then
      if (Signature(t) <> 'QUST') and (Signature(t) <> 'KYWD') then
        Emit('QLINK edid=' + q + ' path=' + OneLine(path) + ' to=' + RefText(t) + ' kw=' + KeywordText(WinningOverride(t)));
  end else
    for i := 0 to ElementCount(e) - 1 do begin
      c := ElementByIndex(e, i);
      p := path + '\' + Name(c);
      DumpLeaves(q, c, p);
    end;
  Result := 0;
end;

function DoQuest(m: IInterface): integer;
var
  w: IInterface;
begin
  w := WinningOverride(m);
  Inc(QuestTotal);
  Emit('QUEST edid=' + EditorID(m) + ' master=' + GetFileName(GetFile(m)) + ' win=' + GetFileName(GetFile(w)));
  DumpLeaves(EditorID(m), ElementByName(w, 'Aliases'), 'Aliases');
  DumpLeaves(EditorID(m), ElementBySignature(w, 'VMAD'), 'VMAD');
  Result := 0;
end;

function ScanQuests(f: IInterface): integer;
var
  g, e: IInterface;
  i: integer;
begin
  g := GroupBySignature(f, 'QUST');
  if Assigned(g) then
    for i := 0 to ElementCount(g) - 1 do begin
      e := ElementByIndex(g, i);
      if (Signature(e) = 'QUST') and IsMaster(e) then
        if Quests.IndexOf(UpperCase(EditorID(e))) >= 0 then DoQuest(e);
    end;
  Result := 0;
end;

function ScanNamed(f: IInterface): integer;
var
  i: integer;
  e: IInterface;
  u: string;
begin
  for i := 0 to RecordCount(f) - 1 do begin
    e := RecordByIndex(f, i);
    if IsMaster(e) then begin
      u := UpperCase(EditorID(e));
      if (Pos('CRUISE', u) > 0) or (Pos('INTERDICT', u) > 0) then
        if NamedTotal < MAX_NAMED then begin
          Inc(NamedTotal);
          Emit('NAMED sig=' + Signature(e) + ' file=' + GetFileName(f) + ' edid=' + OneLine(EditorID(e)));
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
  Quests := TStringList.Create;
  try
    Quests.Add('SFFL_SE_JG04_B_STARBORN');
    Quests.Add('SFFL_SE_JG04_B_CF_INTERDICTION');
    Quests.Add('SFFL_SE_JG04_B_SPACER_INTERDICTION');
    Quests.Add('SFFL_SE_JG04_B_VARUUN_INTERDICTION');
    Quests.Add('SFFL_SE_JG04_B_ECLIPTIC_INTERDICTION');
    Quests.Add('SE_PLAYER_KMK01_STARBORNPATROL');
    Quests.Add('SFBGS00D_CRUISEMODE_TUTORIAL');
    NodeTotal := 0;
    NPcmt := 0;
    NPcbn := 0;
    NPccn := 0;
    QuestTotal := 0;
    NamedTotal := 0;
    Report.Add('SKTR_WP019_LOOKUPS v1');
    for i := 0 to FileCount - 1 do begin
      f := FileByIndex(i);
      Emit('FILE name=' + GetFileName(f) + ' idx=' + IntToStr(i));
      ScanNodes(f, 'PCMT');
      ScanNodes(f, 'PCBN');
      ScanNodes(f, 'PCCN');
      ScanQuests(f);
      ScanNamed(f);
    end;
    Report.Add('SKTR_WP019_END nodes=' + IntToStr(NodeTotal) + ' pcmt=' + IntToStr(NPcmt) + ' pcbn=' +
      IntToStr(NPcbn) + ' pccn=' + IntToStr(NPccn) + ' quests=' + IntToStr(QuestTotal) + ' named=' + IntToStr(NamedTotal));
    Report.SaveToFile(ProgramPath + 'SkTr-reports\SkTr_WP019Lookups.txt');
    AddMessage('SkTr_WP019Lookups: ' + IntToStr(NodeTotal) + ' PCM node(s), ' + IntToStr(QuestTotal) + ' quest(s)');
  finally
    Report.Free;
    Quests.Free;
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
