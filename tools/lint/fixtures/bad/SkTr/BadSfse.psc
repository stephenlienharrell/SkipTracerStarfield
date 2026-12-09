ScriptName SkTr:BadSfse extends Quest

Int Function Version() Global Native

Function Probe()
    Int v = SFSE.GetVersion()
EndFunction
