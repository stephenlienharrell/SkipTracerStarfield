ScriptName SkTr:BadDebug extends Quest
{ Positive control (leaf-prep-b1-tooling:G14): player text through Debug, and another Debug call. }

Function Warn()
    Debug.Notification("A hunter is on your trail.")
    Debug.MessageBox("Pay the bounty?")
    Debug.SetGodMode(true)
    Debug.Trace("this one is allowed")
EndFunction
