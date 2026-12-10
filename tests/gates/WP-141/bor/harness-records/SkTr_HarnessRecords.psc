ScriptName SkTr_HarnessRecords extends SkTr_HarnessCase
{Dev-only case for records-generator.md H5, H7, H8 on bor (WP-141 leaf 141.5). Never shipped. Needs the generator's
example SkipTracer.esm (tools/records/examples, lock in the H2 build) loaded next to the dev-only harness plugin.
  H5  every example record found by Game.GetFormFromFile(<lock id>, "SkipTracer.esm") and of its kind; the example
      quest set to stage 10, its generated fragment calls the stub SkTr:Example:ExampleQuest.OnStage10, which sets the
      VMAD-filled global SkTr_Tuning to 42 (so the fragment and the VMAD properties ran)
  H7  the templated NPC placed in front of the player: race HumanCrowdRace, example faction rank 1
  H8  the NPC says the example topic (INFO 00080F, WEM File 0x0031BBE8); the shell measures audio after "presay"}

String Property PluginName = "SkipTracer.esm" Auto Const

Form Function CheckForm(Int aiId, String asHex, String asKind)
    Form f = Game.GetFormFromFile(aiId, PluginName)
    Bool ok = f != None
    If ok
        If asKind == "Global"
            ok = (f as GlobalVariable) != None
        ElseIf asKind == "Keyword"
            ok = (f as Keyword) != None
        ElseIf asKind == "Faction"
            ok = (f as Faction) != None
        ElseIf asKind == "Message"
            ok = (f as Message) != None
        ElseIf asKind == "Npc"
            ok = (f as ActorBase) != None
        ElseIf asKind == "Quest"
            ok = (f as Quest) != None
        ElseIf asKind == "DialogTopic"
            ok = (f as Topic) != None
        ElseIf asKind == "DialogResponses"
            ok = (f as TopicInfo) != None
        ElseIf asKind == "TerminalMenu"
            ok = (f as TerminalMenu) != None
        EndIf
    EndIf
    Check(asHex, ok, "kind=" + asKind + " form=" + f + " formid=" + f.GetFormID())
    Return f
EndFunction

Function RunCase()
    Actor p = Game.GetPlayer()
    ; H5: one line per record of the lock
    CheckForm(0x800, "000800", "Npc")
    CheckForm(0x801, "000801", "Npc")
    CheckForm(0x802, "000802", "TerminalMenu")
    CheckForm(0x803, "000803", "TerminalMenu")
    CheckForm(0x804, "000804", "Terminal")
    CheckForm(0x805, "000805", "Global")
    GlobalVariable tuning = CheckForm(0x806, "000806", "Global") as GlobalVariable
    CheckForm(0x807, "000807", "Keyword")
    CheckForm(0x808, "000808", "Keyword")
    Faction fac = CheckForm(0x809, "000809", "Faction") as Faction
    CheckForm(0x80A, "00080A", "Faction")
    CheckForm(0x80B, "00080B", "Message")
    CheckForm(0x80C, "00080C", "Message")
    Quest q = CheckForm(0x80D, "00080D", "Quest") as Quest
    Topic t = CheckForm(0x80E, "00080E", "DialogTopic") as Topic
    CheckForm(0x80F, "00080F", "DialogResponses")
    CheckForm(0x810, "000810", "DialogTopic")
    CheckForm(0x811, "000811", "DialogResponses")
    ActorBase npc = Game.GetFormFromFile(0x800, PluginName) as ActorBase

    ; H5: stage 10 fragment
    If q
        Log("SKTR|" + CaseId + "|quest|running=" + q.IsRunning() + " stage=" + q.GetStage() + " tuning=" + tuning.GetValue())
        q.SetStage(10)
        Float w = 0.0
        While tuning.GetValue() != 42.0 && w < 10.0
            Utility.Wait(0.5)
            w += 0.5
        EndWhile
        Check("stage10", q.GetStageDone(10), "stage=" + q.GetStage())
        Check("fragment10", tuning.GetValue() == 42.0, "tuning=" + tuning.GetValue() + " waited=" + w)
    Else
        NotRun("stage10", "example quest not found")
    EndIf

    ; H7: templated NPC in front of the player (Starfield units are metres)
    If npc == None
        NotRun("npc", "templated NPC not found")
        Return
    EndIf
    Actor a = p.PlaceActorAtMe(npc)
    Float ang = p.GetAngleZ()
    a.MoveTo(p, Math.Sin(ang) * 2.0, Math.Cos(ang) * 2.0, 0.0, false)
    a.SetAngle(0.0, 0.0, ang + 180.0)
    Float w3 = 0.0
    While !a.Is3DLoaded() && w3 < 30.0
        Utility.Wait(0.5)
        w3 += 0.5
    EndWhile
    Race hr = Game.GetFormFromFile(0x2BBC09, "Starfield.esm") as Race
    Check("npc3d", a.Is3DLoaded(), "ref=" + a + " base=" + a.GetBaseObject() + " waited=" + w3)
    Check("npcbase", a.GetBaseObject() == npc, "base=" + a.GetBaseObject() + " want=" + npc)
    Check("npcrace", a.GetRace() == hr, "race=" + a.GetRace() + " want=" + hr)
    Check("npcfaction", a.GetFactionRank(fac) == 1, "infaction=" + a.IsInFaction(fac) + " rank=" + a.GetFactionRank(fac))

    ; H8: the shell starts its audio level + window capture on "presay"
    Log("SKTR|" + CaseId + "|presay|t=" + Utility.GetCurrentRealTime())
    Utility.Wait(5.0)
    a.Say(t, None, false, p)
    Log("SKTR|" + CaseId + "|say|topic=" + t + " actor=" + a + " t=" + Utility.GetCurrentRealTime())
    Utility.Wait(12.0)
    Log("SKTR|" + CaseId + "|postsay|stage=" + q.GetStage() + " t=" + Utility.GetCurrentRealTime())
EndFunction
