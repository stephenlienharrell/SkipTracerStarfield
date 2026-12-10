ScriptName SkTr_HarnessCase extends Quest
{Dev-only test driver (WP-141 leaf 141.2), built on the WP-205 P2 harness. Never shipped: it lives in tools/pc/harness/,
not scripts/Source/, so tools/build.ps1 never compiles or packs it, and its quest is in the dev-only plugin
SkTr_Harness.esm that only dev profiles enable (records written by the generator, leaf 141.3).
A case script extends this one and overrides RunCase(). On quest start: open the user log, wait for the player's 3D,
run the case, write SKTR|DONE|<case>|pass=<n> fail=<n>, hold, quit the game (Debug.QuitGame, proven by P2).
tools/pc/sktr_game.py waits for the DONE line in Logs/Script/User/<LogName>.0.log. Console commands are not
available from here (Debug.ExecuteConsole does nothing in retail, P2c): put them in the startup bat; after start use
native calls (SetStage, SetValue, MoveTo, PlaceAtMe). Waits only in this quest's events (FH-9).}

String Property CaseId = "CASE" Auto Const
{the case or line id written in every line}
String Property LogName = "SkTr_Harness" Auto Const
{Debug.OpenUserLog name; sktr_game.py --user-log}
Float Property Wait3DSeconds = 120.0 Auto Const
Float Property HoldSeconds = 5.0 Auto Const
{seconds between DONE and the quit, so the shell can take a PrintWindow capture (P3)}
Bool Property QuitWhenDone = True Auto Const

int passCount = 0
int failCount = 0

Function Log(String s)
    Debug.TraceUser(LogName, s)
    Debug.Trace("SkTr_Harness " + s)
EndFunction

Function Check(String item, Bool ok, String detail = "")
    If ok
        passCount += 1
        Log("SKTR|" + CaseId + "|" + item + "|PASS " + detail)
    Else
        failCount += 1
        Log("SKTR|" + CaseId + "|" + item + "|FAIL " + detail)
    EndIf
EndFunction

Function NotRun(String item, String reason)
    Log("SKTR|" + CaseId + "|" + item + "|NOTRUN " + reason)
EndFunction

Function RunCase()
    ; each case script overrides this
EndFunction

Event OnQuestInit()
    Debug.OpenUserLog(LogName)
    Log("SKTR|HARNESS|START case=" + CaseId + " version=" + Debug.GetVersionNumber() + " config=" + Debug.GetConfigName())
    Actor p = Game.GetPlayer()
    Float waited = 0.0
    While !p.Is3DLoaded() && waited < Wait3DSeconds
        Utility.Wait(0.5)
        waited += 0.5
    EndWhile
    Check("3d", p.Is3DLoaded(), "waited=" + waited + " cell=" + p.GetParentCell())
    RunCase()
    Log("SKTR|DONE|" + CaseId + "|pass=" + passCount + " fail=" + failCount)
    If QuitWhenDone
        Utility.Wait(HoldSeconds)
        Debug.QuitGame()
    EndIf
EndEvent
