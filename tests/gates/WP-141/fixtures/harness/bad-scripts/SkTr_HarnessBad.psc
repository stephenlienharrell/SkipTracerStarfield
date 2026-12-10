ScriptName SkTr_HarnessBad extends SkTr_HarnessCase
{Positive control for leaf-wp-141.2:G11: a harness case that uses calls the harness must never make.}

Function RunCase()
    Debug.ExecuteConsole("coc SkTr_TestCell")
    Debug.Notification("smoke started")
    Check("x", True)
EndFunction
