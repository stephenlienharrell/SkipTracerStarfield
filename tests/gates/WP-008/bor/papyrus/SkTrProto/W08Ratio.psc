ScriptName SkTrProto:W08Ratio extends Quest
{WP-008 throwaway (m0 contract rev 5, FH-12): the local-to-universal ratio of a wait place of tests/pc/travel-loop.md.
Quest SkTr_Proto_W08_Ratio, start-game-enabled, in SkTr_Proto_WP008.esm (dev only). It acts only in a W run (selector
SkTr_Proto_WP008_W.esm installed), which starts with coc <wait-place cell>.
It reads the clock with SkTr_FH12.Dump, the first-hour test's own global function (bor only:
E:\SkipTracerDev\scratch\FH\src\SkTr_FH12.psc; its line is SKTR|FH12|<tag>|game_days=..|local=..|dayLength=..|cell=..,
tests/gates/WP-002/evidence/fh/raw/papyrus-fh12.log), passes one hour by the working method 1 of plan/03 section 8.3
(GameHour.SetValue, WP-205 P2d) and reads it again. ratio = universal hours passed / local hours passed.
Kept apart from the harness: if SkTr_FH12 is missing on bor only this script fails to compile (bor-run.md, step P4).}

String Property SelW = "SkTr_Proto_WP008_W.esm" Auto Const
GlobalVariable Property GameHour Auto Const
GlobalVariable Property G_RatioDone Auto Const
Cell Property WaitCellW1 Auto Const
Cell Property WaitCellW2 Auto Const
Float Property Hours = 1.0 Auto Const

Event OnQuestInit()
    If !Game.IsPluginInstalled(SelW)
        Return
    EndIf
    Actor p = Game.GetPlayer()
    Float waited = 0.0
    While !p.Is3DLoaded() && waited < 120.0
        Utility.Wait(0.5)
        waited += 0.5
    EndWhile
    Utility.Wait(5.0)
    Cell c = p.GetParentCell()
    String tag = "other"
    If WaitCellW1 && c == WaitCellW1
        tag = "W1"
    ElseIf WaitCellW2 && c == WaitCellW2
        tag = "W2"
    EndIf
    Float u0 = Utility.GetCurrentGameTime()
    SkTr_FH12.Dump(tag + "-before")
    GameHour.SetValue(GameHour.GetValue() + Hours)
    Utility.Wait(2.0)
    SkTr_FH12.Dump(tag + "-after")
    Float u1 = Utility.GetCurrentGameTime()
    Debug.Trace("SKTR|W08|RATIO|tag=" + tag + "|cell=" + c + "|loc=" + p.GetCurrentLocation() + "|method=papyrus-gamehour|hours_set=" + Hours + "|universal_h=" + ((u1 - u0) * 24.0))
    G_RatioDone.SetValue(1.0)
EndEvent
