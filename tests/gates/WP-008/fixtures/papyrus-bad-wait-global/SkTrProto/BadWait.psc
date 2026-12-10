ScriptName SkTrProto:BadWait extends ScriptObject
{Positive control for check-papyrus.mjs: a cgf-called global that waits (FH-9 says it never resumes).}

Function Run(String asA) Global
    Debug.Trace("SKTR|ECHO|bad|a=" + asA)
    Utility.Wait(1.0)
    Debug.Trace("SKTR|ECHO|bad|resumed")
EndFunction
