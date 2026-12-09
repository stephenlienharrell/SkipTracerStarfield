Scriptname Fragments:Quests:QF_SkTr_Logic_02000900 Extends Quest Hidden Const

Function Fragment_Stage_0010_Item_00()
If GetStageDone(5)
    (Self as Quest as SkTr:CoreQuest).Init()
EndIf
EndFunction
