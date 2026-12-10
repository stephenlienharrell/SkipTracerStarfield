ScriptName SkTrProto:W08Prof extends Quest
{WP-008 throwaway (final audit TP-20): tries [Papyrus] bEnableProfiling=1 with the Debug profiling calls.
Quest SkTr_Proto_W08_Prof, start-game-enabled, in SkTr_Proto_WP008.esm (dev only). It acts only in the MAIN run (no
selector plugin installed), which sktr_game.py starts with --ini Papyrus:bEnableProfiling=1: it starts script
profiling of SkTrProto:W08Main, waits for that case to finish (SkTr_Proto_W08_G_Phase = 9) and stops it. The run's
evidence lists every file the game wrote under Logs\Script\ (bor-run.md, step W3), which is what this gives.
Kept apart from the harness so that a profiling call the compiler does not know cannot stop the harness compiling.}

GlobalVariable Property G_Phase Auto Const
String Property SelW = "SkTr_Proto_WP008_W.esm" Auto Const
String Property SelLoad = "SkTr_Proto_WP008_LOAD.esm" Auto Const
String Property SelC = "SkTr_Proto_WP008_C.esm" Auto Const
String Property Target = "SkTrProto:W08Main" Auto Const
Float Property MaxSeconds = 300.0 Auto Const

Event OnQuestInit()
    If Game.IsPluginInstalled(SelW) || Game.IsPluginInstalled(SelLoad) || Game.IsPluginInstalled(SelC)
        Return
    EndIf
    Debug.StartScriptProfiling(Target)
    Debug.Trace("SKTR|W08|PROF|started|script=" + Target + "|rt=" + Utility.GetCurrentRealTime())
    Float waited = 0.0
    While G_Phase.GetValue() < 9.0 && waited < MaxSeconds
        Utility.Wait(1.0)
        waited += 1.0
    EndWhile
    Debug.StopScriptProfiling(Target)
    Debug.Trace("SKTR|W08|PROF|stopped|script=" + Target + "|waited=" + waited + "|rt=" + Utility.GetCurrentRealTime())
EndEvent
