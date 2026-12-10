ScriptName SkTrProto_EchoFlat extends ScriptObject
{WP-008 throwaway: the same call as SkTrProto:Echo.Run, in a script without a namespace. If the namespaced cgf call
fails and this one works, the colon in the script name is the cause (plan/03 section 8.1, audit TP-34).
Console line: cgf "SkTrProto_EchoFlat.Run" "flat-hy-phen"
Dev-only, never shipped (tests/gates/WP-008/bor/papyrus/, never scripts/Source/). No waits (FH-9).}

Function Run(String asA, String asB = "", String asC = "") Global
    Debug.Trace("SKTR|ECHO|flat|a=" + asA + "|b=" + asB + "|c=" + asC + "|rt=" + Utility.GetCurrentRealTime())
EndFunction
