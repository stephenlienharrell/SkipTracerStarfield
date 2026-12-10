ScriptName SkTrProto:W08Main extends Quest
{WP-008 throwaway harness (console cookbook check, plan/03 sections 3.4 step 9, 8.1-8.4). Quest SkTr_Proto_W08_Main,
start-game-enabled, in the dev-only plugin SkTr_Proto_WP008.esm (MO2 mod SkTr-Proto-WP008). Never shipped: the source
lives under tests/gates/WP-008/bor/papyrus/, never scripts/Source/.

How a run works (docs/parts/WP-008/bor-run.md). tools/pc/sktr_game.ps1 starts the game with
sStartingConsoleCommand=bat sktr_<run id>; the bat holds the console lines under test (WP-205 P2, P2b). Console
output never reaches a file without SFSE, so this script reads the EFFECT of each line with native calls and writes
SKTR|W08|... lines to Logs\Script\User\SkTr_W08.0.log (Debug.TraceUser) and to Papyrus.0.log (Debug.Trace).
Debug.ExecuteConsole is never used: it does nothing in retail (WP-205 P2c).

Which case runs is decided by the throwaway selector plugins the run enables (Game.IsPluginInstalled):
  none                      MAIN  coc start: effects of the post-coc bat lines, the time methods, the sequence, the bed
  SkTr_Proto_WP008_W.esm    W     coc into a wait place: the baseline values; SkTrProto:W08Ratio measures the ratio
  SkTr_Proto_WP008_LOAD.esm LOAD  load of the scratch save from the bat: effects of the post-load lines, the sequence
  SkTr_Proto_WP008_C.esm    C     a console visit typed while Stephen is at the PC: reads, prid, timers, wait menu
LOAD wins over C, C over W. A case started on a coc start runs from OnQuestInit; a case started by loading a save runs
from OnTimer after the remote OnPlayerLoadGame event. A stack that was saved mid-case and resumed by a later load stops
at its next pause, because the selectors (or the load count) no longer match.
Every wait is in this quest's own events, never in a global called by cgf (FH-9).}

String Property LogName = "SkTr_W08" Auto Const
String Property SelW = "SkTr_Proto_WP008_W.esm" Auto Const
String Property SelLoad = "SkTr_Proto_WP008_LOAD.esm" Auto Const
String Property SelC = "SkTr_Proto_WP008_C.esm" Auto Const
Form Property Credits Auto Const
{Starfield.esm 00000F, the credits item (plan/03 section 8.3: credits f)}
ActorValue Property CarryWeight Auto Const
{the AVIF the lookup found by EditorID (player.modav CarryWeight)}
Form Property BedBase Auto Const
{a bed FURN the lookup picked; placed and activated by script for the bed-sleep method}
ActorBase Property NpcBase Auto Const
{Starfield.esm 005787 (proven placeable in WP-205 P8): the ref for prid, showinventory and getfactionrelation}
GlobalVariable Property GameHour Auto Const
GlobalVariable Property GameDaysPassed Auto Const
GlobalVariable Property TimeScale Auto Const
GlobalVariable Property G_Marker Auto Const
GlobalVariable Property G_Order Auto Const
GlobalVariable Property G_PreCoc Auto Const
GlobalVariable Property G_PostStart Auto Const
GlobalVariable Property G_ConsoleDone Auto Const
GlobalVariable Property G_SeqRequest Auto Const
GlobalVariable Property G_SeqStarter Auto Const
GlobalVariable Property G_RatioDone Auto Const
GlobalVariable Property G_Phase Auto Const
GlobalVariable Property G_EchoCount Auto Const
Float Property SettleSeconds = 6.0 Auto Const
{after the player's 3D: time for bat lines that run after the load to land before the first read}
Float Property ShotHold = 4.0 Auto Const
{seconds held after a SKTR|W08|SHOT line so the shell can capture the window (sktr_shot.py --window, WP-205 P3)}
Float Property ConsoleWaitSeconds = 900.0 Auto Const
Float Property WaitMenuSeconds = 180.0 Auto Const

Int Property TimerLoadCase = 1 AutoReadOnly
Int Property TimerPassTime = 2 AutoReadOnly

String myMode = ""
Int myLoads = 0
Int loads = 0
Bool passTimeCalled = false
Int passHours = 0
Bool gt11 = false
Bool gt12 = false
Bool gt13 = false
Bool gt14 = false
Bool gt15 = false
Bool gt21 = false
Bool gt22 = false
Bool gt23 = false
Int failCount = 0

; ---------------------------------------------------------------- logging and control

Function Log(String s)
    Debug.TraceUser(LogName, s)
    Debug.Trace("SkTr_W08 " + s)
EndFunction

Function Problem(String s)
    ; only for a harness that cannot do its job (a missing property); a command that does not work is a result, not this
    failCount += 1
    Log("SKTR|W08|" + myMode + "|harness|FAIL " + s)
EndFunction

String Function PickMode()
    If Game.IsPluginInstalled(SelLoad)
        Return "LOAD"
    ElseIf Game.IsPluginInstalled(SelC)
        Return "C"
    ElseIf Game.IsPluginInstalled(SelW)
        Return "W"
    EndIf
    Return "MAIN"
EndFunction

Bool Function Live()
    Return PickMode() == myMode && loads == myLoads
EndFunction

Bool Function Pause(Float afSeconds)
    Utility.Wait(afSeconds)
    Return Live()
EndFunction

Float Function GV(GlobalVariable akGlobal)
    If akGlobal
        Return akGlobal.GetValue()
    EndIf
    Return -1.0
EndFunction

Float Function Days()
    Return Utility.GetCurrentGameTime()
EndFunction

Int Function CreditsOf(ObjectReference akRef)
    If Credits && akRef
        Return akRef.GetItemCount(Credits)
    EndIf
    Return -1
EndFunction

String Function B(Bool ab)
    If ab
        Return "1"
    EndIf
    Return "0"
EndFunction

Function Snap(String asTag)
    Actor p = Game.GetPlayer()
    Float cw = -1.0
    If CarryWeight
        cw = p.GetValue(CarryWeight)
    EndIf
    Log("SKTR|W08|" + myMode + "|snap|tag=" + asTag + "|credits=" + CreditsOf(p) + "|level=" + p.GetLevel() + "|carryweight=" + cw + "|hour=" + GV(GameHour) + "|dayspassed=" + GV(GameDaysPassed) + "|gametime=" + Days() + "|timescale=" + GV(TimeScale) + "|precoc=" + GV(G_PreCoc) + "|poststart=" + GV(G_PostStart) + "|marker=" + GV(G_Marker) + "|order=" + GV(G_Order) + "|echo=" + GV(G_EchoCount) + "|seqrequest=" + GV(G_SeqRequest) + "|seqstarter=" + GV(G_SeqStarter) + "|cell=" + p.GetParentCell() + "|loc=" + p.GetCurrentLocation() + "|rt=" + Utility.GetCurrentRealTime())
EndFunction

Function TimeLine(String asMethod, Float afBefore, Float afAfter, Float afRequestedHours, String asTimer, String asNote)
    Log("SKTR|W08|time|" + asMethod + "|days_before=" + afBefore + "|days_after=" + afAfter + "|hours=" + ((afAfter - afBefore) * 24.0) + "|requested=" + afRequestedHours + "|gttimer=" + asTimer + "|note=" + asNote)
EndFunction

Bool Function Shot(String asName)
    Log("SKTR|W08|SHOT|" + asName)
    Return Pause(ShotHold)
EndFunction

Function Done()
    G_Phase.SetValue(9.0)
    Log("SKTR|DONE|W08-" + myMode + "|fail=" + failCount + "|loads=" + loads)
EndFunction

Function Quit()
    Utility.Wait(3.0)
    If Live()
        Debug.QuitGame()
    EndIf
EndFunction

; ---------------------------------------------------------------- events

Event OnQuestInit()
    RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame")
    RunMode(PickMode(), "coc")
EndEvent

Event Actor.OnPlayerLoadGame(Actor akSender)
    loads += 1
    StartTimer(1.0, TimerLoadCase)
EndEvent

Event OnTimer(Int aiTimerID)
    If aiTimerID == TimerLoadCase
        RunMode(PickMode(), "load")
    ElseIf aiTimerID == TimerPassTime
        passTimeCalled = true
        Game.PassTime(passHours)
        Log("SKTR|W08|time|passtime-ontimer|called|hours=" + passHours + "|gametime=" + Days())
    EndIf
EndEvent

Event OnTimerGameTime(Int aiTimerID)
    If aiTimerID == 11
        gt11 = true
    ElseIf aiTimerID == 12
        gt12 = true
    ElseIf aiTimerID == 13
        gt13 = true
    ElseIf aiTimerID == 14
        gt14 = true
    ElseIf aiTimerID == 15
        gt15 = true
    ElseIf aiTimerID == 21
        gt21 = true
    ElseIf aiTimerID == 22
        gt22 = true
    ElseIf aiTimerID == 23
        gt23 = true
    EndIf
    Log("SKTR|W08|gttimer|id=" + aiTimerID + "|gametime=" + Days())
EndEvent

; ---------------------------------------------------------------- the cases

Function RunMode(String asMode, String asVia)
    myMode = asMode
    myLoads = loads
    failCount = 0
    Debug.OpenUserLog(LogName)
    Actor p = Game.GetPlayer()
    Log("SKTR|W08|" + myMode + "|start|via=" + asVia + "|version=" + Debug.GetVersionNumber() + "|rt=" + Utility.GetCurrentRealTime())
    Float waited = 0.0
    While !p.Is3DLoaded() && waited < 120.0
        If !Pause(0.5)
            Return
        EndIf
        waited += 0.5
    EndWhile
    Log("SKTR|W08|" + myMode + "|loaded|3d=" + p.Is3DLoaded() + "|waited=" + waited + "|cell=" + p.GetParentCell() + "|loc=" + p.GetCurrentLocation())
    Snap("init")
    If !Pause(SettleSeconds)
        Return
    EndIf
    Snap("settled")
    If myMode == "MAIN"
        CaseMain()
    ElseIf myMode == "W"
        CaseW()
    ElseIf myMode == "LOAD"
        CaseLoad()
    Else
        CaseC()
    EndIf
EndFunction

; The sequence of the unattended-start gate: started by the bat's cgf "SkTrProto:Echo.StartSeq" line if that line
; reached the game after the start, else by this harness (starter 2). Waits for its END (request -1).
Bool Function RunSeq(Int aiSteps)
    Float waited = 0.0
    While G_SeqStarter.GetValue() < 1.0 && waited < 10.0
        If !Pause(0.5)
            Return false
        EndIf
        waited += 0.5
    EndWhile
    If G_SeqStarter.GetValue() < 1.0 || (G_SeqRequest.GetValue() == 0.0)
        Log("SKTR|W08|" + myMode + "|seq|no-console-request|harness-starts|steps=" + aiSteps)
        G_SeqStarter.SetValue(2.0)
        G_SeqRequest.SetValue(aiSteps as Float)
    EndIf
    waited = 0.0
    While G_SeqRequest.GetValue() != -1.0 && waited < 90.0
        If !Pause(0.5)
            Return false
        EndIf
        waited += 0.5
    EndWhile
    Log("SKTR|W08|" + myMode + "|seq|ended=" + B(G_SeqRequest.GetValue() == -1.0) + "|starter=" + (G_SeqStarter.GetValue() as Int) + "|waited=" + waited)
    Return true
EndFunction

Function CaseMain()
    Actor p = Game.GetPlayer()
    If !Credits || !GameHour || !GameDaysPassed || !TimeScale
        Problem("a property the time and item reads need is empty (lookup)")
    EndIf
    G_Phase.SetValue(1.0)

    ; method: set timescale to <n> by console (the bat's post-coc line) over a timed real-time wait
    Float ts = GV(TimeScale)
    Float d0 = Days()
    StartTimerGameTime(0.5, 11)
    If !Pause(10.0)
        Return
    EndIf
    Float d1 = Days()
    TimeLine("console-timescale", d0, d1, (ts * 10.0) / 3600.0, B(gt11), "timescale_read=" + ts + " real_s=10 implied_timescale=" + ((d1 - d0) * 86400.0 / 10.0))
    If TimeScale
        TimeScale.SetValue(20.0)
        Log("SKTR|W08|MAIN|timescale-normalised|to=20 (Papyrus SetValue) so the next methods are not mixed with a fast clock")
    EndIf

    ; method 1 of plan/03 section 8.3: GameHour.SetValue from Papyrus (WP-205 P2d)
    d0 = Days()
    StartTimerGameTime(1.0, 12)
    If GameHour
        GameHour.SetValue(GameHour.GetValue() + 2.0)
    EndIf
    If !Pause(3.0)
        Return
    EndIf
    TimeLine("papyrus-gamehour", d0, Days(), 2.0, B(gt12), "GameHour.SetValue(+2) from the quest script")

    ; Game.PassTime called from this quest's OnTimer event (not from a cgf global; FH-12 recheck)
    d0 = Days()
    StartTimerGameTime(1.0, 13)
    passHours = 2
    StartTimer(0.5, TimerPassTime)
    If !Pause(5.0)
        Return
    EndIf
    TimeLine("passtime-ontimer", d0, Days(), 2.0, B(gt13), "called=" + B(passTimeCalled))

    ; the same call straight from this function (a quest-script stack, not an event of its own), for comparison
    d0 = Days()
    StartTimerGameTime(1.0, 14)
    Game.PassTime(2)
    If !Pause(3.0)
        Return
    EndIf
    TimeLine("passtime-direct", d0, Days(), 2.0, B(gt14), "Game.PassTime(2) inside the case function")

    ; the unattended-start sequence (dbg seq style)
    If !RunSeq(20)
        Return
    EndIf
    Snap("end")
    If !Shot("main-end")
        Return
    EndIf
    Done()

    ; after DONE (the shell already has the results): a bed sleep started by script. If Activate opens the sleep menu,
    ; the game waits for real input, this stack stops in menu mode and sktr_game.py kills the game after its quit
    ; grace (EXIT_REASON=KILLED_AFTER_DONE); the SHOT capture shows what opened.
    If BedBase
        ObjectReference bed = p.PlaceAtMe(BedBase)
        Float a = p.GetAngleZ()
        bed.MoveTo(p, Math.Sin(a) * 1.5, Math.Cos(a) * 1.5, 0.0, false)
        If !Pause(2.0)
            Return
        EndIf
        d0 = Days()
        StartTimerGameTime(1.0, 15)
        Log("SKTR|W08|time|bed-script|activating|bed=" + bed + "|base=" + BedBase + "|gametime=" + d0)
        bed.Activate(p)
        If !Shot("bed-after-activate")
            Return
        EndIf
        If !Pause(6.0)
            Return
        EndIf
        TimeLine("bed-script", d0, Days(), 0.0, B(gt15), "bed.Activate(player) returned and game time went on without input")
        Shot("bed-end")
    Else
        Log("SKTR|W08|time|bed-script|NOTRUN|no BedBase (lookup)")
    EndIf
    Quit()
EndFunction

Function CaseW()
    Float waited = 0.0
    While G_RatioDone.GetValue() < 1.0 && waited < 60.0
        If !Pause(1.0)
            Return
        EndIf
        waited += 1.0
    EndWhile
    Log("SKTR|W08|W|ratio-done=" + B(G_RatioDone.GetValue() >= 1.0) + "|waited=" + waited)
    Snap("end")
    If !Shot("wait-place")
        Return
    EndIf
    Done()
    Quit()
EndFunction

Function CaseLoad()
    If !RunSeq(50)
        Return
    EndIf
    Snap("end")
    If !Shot("load-end")
        Return
    EndIf
    Done()
    Quit()
EndFunction

Function CaseC()
    Actor p = Game.GetPlayer()
    If !NpcBase || !GameHour || !GameDaysPassed
        Problem("NpcBase, GameHour or GameDaysPassed is empty")
    EndIf
    Actor npc = p.PlaceActorAtMe(NpcBase)
    Float a = p.GetAngleZ()
    npc.MoveTo(p, Math.Sin(a) * 2.0, Math.Cos(a) * 2.0, 0.0, false)
    npc.SetRestrained(true)
    G_Marker.SetValue(4242.0)
    G_Order.SetValue(0.0)
    G_ConsoleDone.SetValue(0.0)
    If GameHour.GetValue() > 19.0
        Float dn = Days()
        GameHour.SetValue(8.0)
        Log("SKTR|W08|C|hour-normalised|to=8|days_before=" + dn + "|days_after=" + Days())
    EndIf
    If !Pause(2.0)
        Return
    EndIf
    Snap("before-visit")
    Log("SKTR|W08|C|npc|ref=" + npc + "|credits=" + CreditsOf(npc))
    Float d0 = Days()
    StartTimerGameTime(1.0, 21)
    Log("SKTR|W08|C|READY1|hour=" + GameHour.GetValue() + "|days=" + GV(GameDaysPassed) + "|gametime=" + d0 + "|npc=" + npc)

    ; console visit 1 (bat sktr_W08-C1, typed by computer use): reads, prid, items, level, modav, cgf order,
    ; set GameHour forward 3 hours; its last line sets G_ConsoleDone to 1
    Float waited = 0.0
    While G_ConsoleDone.GetValue() < 1.0 && waited < ConsoleWaitSeconds
        If !Pause(1.0)
            Return
        EndIf
        waited += 1.0
    EndWhile
    If !Pause(3.0)
        Return
    EndIf
    Snap("after-visit-1")
    Log("SKTR|W08|C|npc-after|ref=" + npc + "|credits=" + CreditsOf(npc))
    TimeLine("console-gamehour", d0, Days(), 3.0, B(gt21), "set GameHour to <hour+3> in console visit 1")

    d0 = Days()
    StartTimerGameTime(1.0, 22)
    Log("SKTR|W08|C|READY2|days=" + GV(GameDaysPassed) + "|gametime=" + d0)
    waited = 0.0
    While G_ConsoleDone.GetValue() < 2.0 && waited < ConsoleWaitSeconds
        If !Pause(1.0)
            Return
        EndIf
        waited += 1.0
    EndWhile
    If !Pause(3.0)
        Return
    EndIf
    TimeLine("console-gamedays", d0, Days(), 24.0, B(gt22), "set GameDaysPassed to <days+1> in console visit 2")
    Snap("after-visit-2")

    ; the wait menu, opened only by Stephen's own keypress (plan/03 section 8.3 method 6)
    d0 = Days()
    StartTimerGameTime(0.5, 23)
    Log("SKTR|W08|C|READY3|waitmenu|gametime=" + d0)
    waited = 0.0
    While Days() - d0 < 0.02 && waited < WaitMenuSeconds
        If !Pause(1.0)
            Return
        EndIf
        waited += 1.0
    EndWhile
    If Days() - d0 >= 0.02
        TimeLine("waitmenu-stephen", d0, Days(), 1.0, B(gt23), "the wait menu, opened and confirmed by Stephen")
    Else
        Log("SKTR|W08|time|waitmenu-stephen|NOTRUN|no wait within " + WaitMenuSeconds + " s")
    EndIf
    Snap("end")
    If !Shot("console-end")
        Return
    EndIf
    Done()
    Quit()
EndFunction
