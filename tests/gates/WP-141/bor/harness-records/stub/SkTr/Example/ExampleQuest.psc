ScriptName SkTr:Example:ExampleQuest extends Quest
{Dev-only stub for records-generator.md H5 on bor: the generated stage fragments call OnStage10/OnDone. OnStage10
sets the VMAD-filled global SkTr_Tuning to 42 and logs every VMAD property, so the harness can see the fragment ran.}

Message Property SkTr_Msg Auto Const
GlobalVariable Property SkTr_Tuning Auto Const
Int Property SkTr_Count Auto Const
Float Property SkTr_Scale Auto Const
Bool Property SkTr_Debug Auto Const
String Property SkTr_Tag Auto Const
Race Property SkTr_PlayerRace Auto Const

Function OnStage10()
    Debug.TraceUser("SkTr_Harness", "SKTR|EXAMPLE|OnStage10|msg=" + SkTr_Msg + " tuning=" + SkTr_Tuning + " count=" + SkTr_Count + " scale=" + SkTr_Scale + " debug=" + SkTr_Debug + " tag=" + SkTr_Tag + " race=" + SkTr_PlayerRace)
    Debug.Trace("SkTr_Harness SKTR|EXAMPLE|OnStage10")
    SkTr_Tuning.SetValue(42.0)
EndFunction

Function OnDone()
    Debug.TraceUser("SkTr_Harness", "SKTR|EXAMPLE|OnDone")
EndFunction
