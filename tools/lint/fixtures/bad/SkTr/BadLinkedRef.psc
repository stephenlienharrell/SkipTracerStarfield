ScriptName SkTr:BadLinkedRef extends Quest
Keyword Property SkTr_KW_Spawned Auto Const Mandatory

Function Link(ObjectReference a, ObjectReference b)
    a.SetLinkedRef(b, SkTr_KW_Spawned)
    b.SetLinkedRef(a, SkTr_KW_Spawned, true)
EndFunction
