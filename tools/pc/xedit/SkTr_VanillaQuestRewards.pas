{
  SkTr_VanillaQuestRewards.pas - read-only: vanilla quest reward credit tables, for the pay comparison at
  L10, L30 and L60 (WP-037; plan/02 E1-F17, E4 pay lines; D183). READ-ONLY: no record or element is added,
  removed or changed and no plugin is saved (tools/gates/wp-037/check-xedit-readonly.mjs).
  Output: <SF1Edit folder>\SkTr-reports\SkTr_VanillaQuestRewards.txt:
    REWARD_LVLI file=<plugin> edid=<EDID> entries=<level>:<count>:<item EDID>;...
    REWARD_GLOB file=<plugin> edid=<EDID> value=<value>
    REWARDS lvli=<n> glob=<n>
  for Starfield.esm and SFBGS003.esm only: leveled item lists whose EditorID holds "Reward" and "Credit"
  (or "Cred"), and globals whose EditorID holds "Reward". The naming pattern is [Inferred: vanilla quest
  reward lists are named like LL_Quest_Reward_Credits_*; WP-036 or the E1-F17 run confirms on bor and
  adds patterns here if vanilla uses others]. Element names 'LVLO\Level', 'LVLO\Count', 'LVLO\Reference'
  and 'FLTV' [Inferred, xEdit 4.1.5s Starfield definitions].
}
unit SkTr_VanillaQuestRewards;

var
  Report: TStringList;
  Lists, Globals: integer;

function IsVanillaFile(name: string): boolean;
begin
  Result := SameText(name, 'Starfield.esm') or SameText(name, 'SFBGS003.esm');
end;

function IsRewardCredit(edid: string): boolean;
var
  u: string;
begin
  u := UpperCase(edid);
  Result := (Pos('REWARD', u) > 0) and (Pos('CRED', u) > 0);
end;

{ level:count:item for every LVLO inside el, walking recursively. }
function EntryText(el: IInterface): string;
var
  i: integer;
  child: IInterface;
  part: string;
begin
  Result := '';
  for i := 0 to ElementCount(el) - 1 do begin
    child := ElementByIndex(el, i);
    part := '';
    if Signature(child) = 'LVLO' then
      part := GetElementEditValues(child, 'Level') + ':' + GetElementEditValues(child, 'Count') + ':' +
        EditorID(LinksTo(ElementByName(child, 'Reference')))
    else if ElementCount(child) > 0 then
      part := EntryText(child);
    if part <> '' then begin
      if Result <> '' then Result := Result + ';';
      Result := Result + part;
    end;
  end;
end;

function ScanGroup(f: IInterface; sig: string): integer;
var
  i: integer;
  grp, e: IInterface;
  edid: string;
begin
  grp := GroupBySignature(f, sig);
  for i := 0 to ElementCount(grp) - 1 do begin
    e := ElementByIndex(grp, i);
    edid := EditorID(e);
    if (sig = 'LVLI') and IsRewardCredit(edid) then begin
      Report.Add('REWARD_LVLI file=' + GetFileName(f) + ' edid=' + edid + ' entries=' + EntryText(e));
      Inc(Lists);
    end;
    if (sig = 'GLOB') and (Pos('REWARD', UpperCase(edid)) > 0) then begin
      Report.Add('REWARD_GLOB file=' + GetFileName(f) + ' edid=' + edid + ' value=' + GetElementEditValues(e, 'FLTV'));
      Inc(Globals);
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
  Lists := 0;
  Globals := 0;
  for i := 0 to FileCount - 1 do begin
    f := FileByIndex(i);
    if IsVanillaFile(GetFileName(f)) then begin
      ScanGroup(f, 'LVLI');
      ScanGroup(f, 'GLOB');
    end;
  end;
  Report.Add('REWARDS lvli=' + IntToStr(Lists) + ' glob=' + IntToStr(Globals));
  Report.SaveToFile(ProgramPath + 'SkTr-reports\SkTr_VanillaQuestRewards.txt');
  AddMessage('SkTr_VanillaQuestRewards: ' + IntToStr(Lists) + ' lists, ' + IntToStr(Globals) + ' globals');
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
