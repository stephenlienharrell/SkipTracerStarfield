ScriptName SkTr_WP205Harness extends Quest
{WP-205 throwaway dev harness (SkTr_Proto_WP205.esm only, never shipped).
Waits for the player's 3D, writes SKTR|... lines to Logs\Script\User\SkTr_Probe.0.log, runs the P2b-P2d sub-probes,
holds the game for HoldSeconds so the shell can capture it (P3), then quits by itself (P2).}

GlobalVariable Property SkTr_WP205_ExecGlobal Auto Const
{our own global; P2c sets it through Debug.ExecuteConsole}
Float Property HoldSeconds = 25.0 Auto Const
Float Property P8Dist = 1.0 Auto Const
{metres: Starfield positions are in metres (P8 run 3 used 80 and placed him out of sight)}

Function Log(string s)
    Debug.TraceUser("SkTr_Probe", s)
    Debug.Trace("SkTr_Probe " + s)
EndFunction

Event OnQuestInit()
    Debug.OpenUserLog("SkTr_Probe")
    Log("SKTR|PROBE|START version=" + Debug.GetVersionNumber() + " config=" + Debug.GetConfigName())
    Actor p = Game.GetPlayer()
    int i = 0
    While !p.Is3DLoaded() && i < 240
        Utility.Wait(0.5)
        i += 1
    EndWhile
    Utility.Wait(3.0)
    Cell c = p.GetParentCell()
    int cellId = 0
    If c
        cellId = c.GetFormID()
    EndIf
    Log("SKTR|PROBE|3D loaded=" + p.Is3DLoaded() + " waits=" + i + " cell=" + c + " cellid=" + cellId)

    ; P2b: the startup bat loaded a library save when the player is not in qasmoke
    ; qasmoke is a test cell with no location; the library save stands in New Atlantis, which has one
    Location loc = p.GetCurrentLocation()
    If loc
        Log("SKTR|P2B|PASS cell=" + c + " location=" + loc + " (not qasmoke; a save was loaded)")
    Else
        Log("SKTR|P2B|NOTLOADED cell=" + c + " location=None (qasmoke start)")
    EndIf

    ; P2c: Debug.ExecuteConsole in the retail build
    SkTr_WP205_ExecGlobal.SetValue(0.0)
    Debug.ExecuteConsole("set SkTr_WP205_ExecGlobal to 7")
    Utility.Wait(1.0)
    float ev = SkTr_WP205_ExecGlobal.GetValue()
    If ev == 7.0
        Log("SKTR|P2C|PASS global=" + ev)
    Else
        Log("SKTR|P2C|FAIL global=" + ev + " (ExecuteConsole did nothing)")
    EndIf

    ; P2d: game time passes from Papyrus with no input
    GlobalVariable gh = Game.GetFormFromFile(0x00000038, "Starfield.esm") as GlobalVariable
    float t0 = Utility.GetCurrentGameTime()
    float h0 = -1.0
    If gh
        h0 = gh.GetValue()
        gh.SetValue(h0 + 2.0)
    EndIf
    Utility.Wait(2.0)
    float t1 = Utility.GetCurrentGameTime()
    float h1 = -1.0
    If gh
        h1 = gh.GetValue()
    EndIf
    float dHours = (t1 - t0) * 24.0
    If gh && dHours >= 1.8
        Log("SKTR|P2D|PASS gamehour " + h0 + " -> " + h1 + ", game time +" + dHours + " h")
    Else
        Log("SKTR|P2D|FAIL gamehour " + h0 + " -> " + h1 + ", game time +" + dHours + " h, global=" + gh)
    EndIf

    ; P5: records written by Mutagen, when that plugin is loaded
    Form mq = Game.GetFormFromFile(0x800, "SkTr_Proto_WP205M.esm")
    If mq
        Log("SKTR|P5|FOUND quest=" + mq + " msg=" + Game.GetFormFromFile(0x803, "SkTr_Proto_WP205M.esm") + " term=" + Game.GetFormFromFile(0x804, "SkTr_Proto_WP205M.esm") + " info=" + Game.GetFormFromFile(0x802, "SkTr_Proto_WP205M.esm"))
        Quest q = mq as Quest
        If q
            Log("SKTR|P5|QUEST running=" + q.IsRunning() + " stage=" + q.GetStage())
        EndIf
    Else
        Log("SKTR|P5|ABSENT SkTr_Proto_WP205M.esm not loaded")
    EndIf

    ; P8: in-game playback of a LipGenerator .ffxanim. Only when the throwaway lips mod is loaded:
    ; SkTr_Proto_FH08B.esm (topic 0x801, INFO WEM File 0x0031BBE8) with loose
    ; sound\voice\SkTr_Proto_FH08B.esm\npcmbarrett\0031bbe8.wem/.ffxanim from the WP-205 P7/P8 tools.
    ; Barrett (Starfield.esm 0x5787) is placed P8Dist units in front of the player, facing the player, restrained so
    ; he stays in view. Order: ours, vanilla control (Starfield.esm topic 0x33B1A9, Barrett line 0033B1CF with
    ; vanilla lips, as in FH-8), ours, vanilla. The shell captures a frame burst on each SAY line.
    Topic t8 = Game.GetFormFromFile(0x801, "SkTr_Proto_FH08B.esm") as Topic
    If t8
        Topic tv = Game.GetFormFromFile(0x33B1A9, "Starfield.esm") as Topic
        ActorBase b8 = Game.GetFormFromFile(0x5787, "Starfield.esm") as ActorBase
        Actor a8 = p.PlaceActorAtMe(b8)
        float ang8 = p.GetAngleZ()
        a8.MoveTo(p, Math.Sin(ang8) * P8Dist, Math.Cos(ang8) * P8Dist, 0.0, false)
        a8.SetAngle(0.0, 0.0, ang8 + 180.0)
        a8.SetRestrained(true)
        Utility.Wait(5.0)
        Log("SKTR|P8|PLACE playerAngZ=" + ang8 + " dx=" + (a8.GetPositionX() - p.GetPositionX()) + " dy=" + (a8.GetPositionY() - p.GetPositionY()) + " dist=" + a8.GetDistance(p) + " actorAngZ=" + a8.GetAngleZ())
        int k = 0
        While k < 4
            Topic ts = t8
            string kind = "OURS"
            If k % 2 == 1
                ts = tv
                kind = "VANILLA"
            EndIf
            Log("SKTR|P8|SAY n=" + k + " kind=" + kind + " actor=" + a8 + " topic=" + ts + " rt=" + Utility.GetCurrentRealTime())
            Utility.Wait(1.0)
            a8.Say(ts, None, false, p)
            Utility.Wait(13.0)
            k += 1
        EndWhile
        Log("SKTR|P8|DONE")
    EndIf

    Log("SKTR|PROBE|PASS holding " + HoldSeconds + " s for capture, then QuitGame")
    Utility.Wait(HoldSeconds)
    Log("SKTR|PROBE|QUIT")
    Debug.CloseUserLog("SkTr_Probe")
    Debug.QuitGame()
EndEvent
