ScriptName SkTr_HarnessSmoke extends SkTr_HarnessCase
{Dev-only plan/03 6.2 smoke test without input (WP-141 leaf 141.2). sktr_game.py starts the game with a startup bat
that loads the session's first save (P2b) or starts in a cell (P2); this case then checks, writing SKTR|SMOKE|... lines:
  loaded    the player stands in a cell (6.2 steps 1-2: the save loaded with no menu input)
  formid    the first core quest's FormID in decimal (a medium plugin's FDxxyyyy is a negative int here); the shell
            turns it into hex and compares FD plus the slot with the SLOT=FDxx of the SF1Edit report (6.2 step 3)
  core<i>   each core quest is running (6.2 step 4; the [Core] init lines themselves are counted by sktr_log.py)
  testcell  MoveTo the test-cell marker stands in for coc SkTr_TestCell (6.2 step 5)
  dt        NOTRUN: opening the debug terminal is a menu (map row GM-04); the case harness calls its verbs instead
6.2 step 6 (quit, relaunch, load) is the next sktr_game.py session. The properties are filled by the generator
(leaf 141.3); an empty property gives a NOTRUN line, never a PASS.}

Quest[] Property CoreQuests Auto Const
{SkTr_Core first, then the other core quests in the fixed init order}
ObjectReference Property TestCellMarker Auto Const

Function RunCase()
    Actor p = Game.GetPlayer()
    Check("loaded", p.GetParentCell() != None, "cell=" + p.GetParentCell() + " location=" + p.GetCurrentLocation())
    If CoreQuests == None || CoreQuests.Length == 0
        NotRun("formid", "CoreQuests is empty")
        NotRun("core", "CoreQuests is empty")
    Else
        Log("SKTR|" + CaseId + "|formid|core0=" + CoreQuests[0].GetFormID())
        Int i = 0
        While i < CoreQuests.Length
            Check("core" + i, CoreQuests[i].IsRunning(), "quest=" + CoreQuests[i])
            i += 1
        EndWhile
    EndIf
    If TestCellMarker
        Cell target = TestCellMarker.GetParentCell()
        p.MoveTo(TestCellMarker)
        Float waited = 0.0
        While (p.GetParentCell() != target || !p.Is3DLoaded()) && waited < 60.0
            Utility.Wait(0.5)
            waited += 0.5
        EndWhile
        Check("testcell", p.GetParentCell() == target, "waited=" + waited + " cell=" + p.GetParentCell())
    Else
        NotRun("testcell", "TestCellMarker is empty")
    EndIf
    NotRun("dt", "the debug terminal is a menu (GM-04); its verbs are called by the case harness")
EndFunction
