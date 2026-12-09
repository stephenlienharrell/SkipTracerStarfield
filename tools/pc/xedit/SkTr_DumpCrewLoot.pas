{
  SkTr_DumpCrewLoot.pas - read-only: what every actor of ours can drop, resolved to the final items
  (WP-037; plan/02 E4-F23, F-90, D24: template crews give vanilla loot only). READ-ONLY: no record or
  element is added, removed or changed and no plugin is saved (tools/gates/wp-037/check-xedit-readonly.mjs).
  Output: <SF1Edit folder>\SkTr-reports\SkTr_DumpCrewLoot.txt:
    LOOT npc=<EDID> crew=<0|1> via=<chain> item=<EDID> file=<plugin that defines the item>
  for every NPC_ in SkipTracer.esm or SkTr*: inventory (CNTO), death item (INAM), default outfit (DOFT),
  each leveled list (LVLI, LVLN) followed down to its leaves (depth limit 8), then
    CREWLOOT_ENTRIES=<n> NONVANILLA=<k>
  where NONVANILLA counts leaves defined outside Starfield.esm and SFBGS003.esm (must be 0, E4-F23).
  [Inferred, confirmed on bor by WP-008: element names 'CNTO\Item', 'LVLO\Reference', 'INAM', 'DOFT' in
  xEdit 4.1.5s for Starfield.]
}
unit SkTr_DumpCrewLoot;

const
  MAX_DEPTH = 8;

var
  Report: TStringList;
  Entries, NonVanilla: integer;

function IsOurFile(name: string): boolean;
begin
  Result := SameText(name, 'SkipTracer.esm') or SameText(Copy(name, 1, 4), 'SkTr');
end;

function Origin(e: IInterface): string;
begin
  Result := GetFileName(GetFile(MasterOrSelf(e)));
end;

function IsVanillaFile(name: string): boolean;
begin
  Result := SameText(name, 'Starfield.esm') or SameText(name, 'SFBGS003.esm');
end;

function RecLabel(e: IInterface): string;
begin
  Result := EditorID(e);
  if Result = '' then Result := '[' + Signature(e) + ':' + IntToHex(GetLoadOrderFormID(e), 8) + ']';
end;

function Leaf(npc: IInterface; crew: integer; via: string; item: IInterface): integer;
var
  org: string;
begin
  org := Origin(item);
  Inc(Entries);
  if not IsVanillaFile(org) then Inc(NonVanilla);
  Report.Add('LOOT npc=' + EditorID(npc) + ' crew=' + IntToStr(crew) + ' via=' + via +
    ' item=' + RecLabel(item) + ' file=' + org);
  Result := 0;
end;

{ One self-recursive walker (xEdit's script engine has no forward declarations).
  isRef = True: el is a referenced form; leveled lists and outfits are opened, anything else is a leaf.
  isRef = False: el is an element inside the record recSig; LVLO references and outfit items are followed. }
function Resolve(npc: IInterface; crew: integer; via, recSig: string; el: IInterface; isRef: boolean; depth: integer): integer;
var
  i: integer;
  child, target: IInterface;
  sig: string;
begin
  Result := 0;
  if not Assigned(el) then Exit;
  if isRef then begin
    target := WinningOverride(el);
    sig := Signature(target);
    if (depth < MAX_DEPTH) and ((sig = 'LVLI') or (sig = 'LVLN') or (sig = 'OTFT')) then begin
      for i := 0 to ElementCount(target) - 1 do
        Resolve(npc, crew, via + '>' + RecLabel(target), sig, ElementByIndex(target, i), False, depth + 1);
    end else
      Leaf(npc, crew, via, target);
    Exit;
  end;
  sig := Signature(el);
  if sig = 'LVLO' then
    Resolve(npc, crew, via, recSig, LinksTo(ElementByName(el, 'Reference')), True, depth)
  else if (recSig = 'OTFT') and (sig = 'INAM') then begin
    for i := 0 to ElementCount(el) - 1 do
      Resolve(npc, crew, via, recSig, LinksTo(ElementByIndex(el, i)), True, depth);
  end else
    for i := 0 to ElementCount(el) - 1 do begin
      child := ElementByIndex(el, i);
      Resolve(npc, crew, via, recSig, child, False, depth);
    end;
end;

function DumpNpc(npc: IInterface): integer;
var
  i, crew: integer;
  items, cnto: IInterface;
begin
  crew := Ord(Pos('CREW', UpperCase(EditorID(npc))) > 0);
  items := ElementByName(npc, 'Items');
  for i := 0 to ElementCount(items) - 1 do begin
    cnto := ElementBySignature(ElementByIndex(items, i), 'CNTO');
    if not Assigned(cnto) then cnto := ElementByIndex(items, i);
    Resolve(npc, crew, 'inventory', 'NPC_', LinksTo(ElementByName(cnto, 'Item')), True, 0);
  end;
  Resolve(npc, crew, 'death', 'NPC_', LinksTo(ElementBySignature(npc, 'INAM')), True, 0);
  Resolve(npc, crew, 'outfit', 'NPC_', LinksTo(ElementBySignature(npc, 'DOFT')), True, 0);
  Result := 0;
end;

function Initialize: integer;
var
  i, j: integer;
  f, e: IInterface;
begin
  Report := TStringList.Create;
  Entries := 0;
  NonVanilla := 0;
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if IsOurFile(GetFileName(f)) then
      for j := 0 to RecordCount(f) - 1 do begin
        e := RecordByIndex(f, j);
        if Signature(e) = 'NPC_' then DumpNpc(e);
      end;
  end;
  Report.Add('CREWLOOT_ENTRIES=' + IntToStr(Entries) + ' NONVANILLA=' + IntToStr(NonVanilla));
  Report.SaveToFile(ProgramPath + 'SkTr-reports\SkTr_DumpCrewLoot.txt');
  AddMessage('SkTr_DumpCrewLoot: ' + IntToStr(Entries) + ' entries, ' + IntToStr(NonVanilla) + ' not vanilla');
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
