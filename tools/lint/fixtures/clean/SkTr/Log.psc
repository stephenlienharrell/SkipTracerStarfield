ScriptName SkTr:Log extends ScriptObject Const
{ Fixture (leaf-prep-b1-tooling:G13): the one script that writes Debug.Trace. Building text here is fine. }

Int Function Level() Global
    Return 1
EndFunction

Bool Function IsOn(Int aiLevel) Global
    Return aiLevel <= Level()
EndFunction

Function Info(String asSystem, String asText) Global
    Debug.Trace("[" + asSystem + "] " + asText)
EndFunction
