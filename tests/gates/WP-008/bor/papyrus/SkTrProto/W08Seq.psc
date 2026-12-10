ScriptName SkTrProto:W08Seq extends Quest
{WP-008 throwaway: a dbg seq-style sequence (plan/03 section 8.1, audit TP-17) for the unattended-start gate.
Quest SkTr_Proto_W08_Seq, start-game-enabled, in SkTr_Proto_WP008.esm (dev only, never shipped).
It polls SkTr_Proto_W08_G_SeqRequest on its own timer; when the request is above 0 it runs that many steps, one per
timer tick, writing SKTR|SEQ|W08|step=<k>|... per step and SKTR|SEQ|W08|END|... at the end, then sets the request to
-1 (done). The request comes from cgf "SkTrProto:Echo.StartSeq" (starter 1) or from the harness (starter 2) when no
console call arrived. Every wait is a timer tick in this quest's own OnTimer event, never a wait inside a global (FH-9).}

GlobalVariable Property SeqRequest Auto Const
{SkTr_Proto_W08_G_SeqRequest: steps asked for; -1 after END}
GlobalVariable Property SeqStarter Auto Const
{SkTr_Proto_W08_G_SeqStarter: 1 console (cgf), 2 harness fallback}
String Property LogName = "SkTr_W08" Auto Const
Float Property PollSeconds = 0.5 Auto Const
Float Property StepSeconds = 0.25 Auto Const

Int Property TimerPoll = 1 AutoReadOnly
Int Property TimerStep = 2 AutoReadOnly

Int stepsWanted = 0
Int stepDone = 0
Float startDays = 0.0
Float startReal = 0.0

Function Log(String s)
    Debug.TraceUser(LogName, s)
    Debug.Trace("SkTr_W08 " + s)
EndFunction

Event OnQuestInit()
    StartTimer(PollSeconds, TimerPoll)
EndEvent

Event OnTimer(Int aiTimerID)
    If aiTimerID == TimerPoll
        Float req = SeqRequest.GetValue()
        If req > 0.0 && stepsWanted == 0
            stepsWanted = req as Int
            stepDone = 0
            startDays = Utility.GetCurrentGameTime()
            startReal = Utility.GetCurrentRealTime()
            Debug.OpenUserLog(LogName)
            Log("SKTR|SEQ|W08|BEGIN|steps=" + stepsWanted + "|starter=" + (SeqStarter.GetValue() as Int) + "|rt=" + startReal)
            StartTimer(StepSeconds, TimerStep)
        Else
            StartTimer(PollSeconds, TimerPoll)
        EndIf
    ElseIf aiTimerID == TimerStep
        stepDone += 1
        ; the settle check of a real dbg seq step: the player is still loaded and game time still moves forward
        Bool settled = Game.GetPlayer().Is3DLoaded() && Utility.GetCurrentGameTime() >= startDays
        Log("SKTR|SEQ|W08|step=" + stepDone + "|starter=" + (SeqStarter.GetValue() as Int) + "|settled=" + settled + "|rt=" + Utility.GetCurrentRealTime())
        If stepDone < stepsWanted
            StartTimer(StepSeconds, TimerStep)
        Else
            Log("SKTR|SEQ|W08|END|steps=" + stepDone + "|starter=" + (SeqStarter.GetValue() as Int) + "|real_s=" + (Utility.GetCurrentRealTime() - startReal))
            SeqRequest.SetValue(-1.0)
            stepsWanted = 0
            StartTimer(PollSeconds, TimerPoll)
        EndIf
    EndIf
EndEvent
