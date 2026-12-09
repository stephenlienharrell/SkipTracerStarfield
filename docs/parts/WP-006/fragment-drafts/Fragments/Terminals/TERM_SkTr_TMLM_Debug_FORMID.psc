;BEGIN FRAGMENT CODE - Do not edit anything between this and the end comment
Scriptname Fragments:Terminals:TERM_SkTr_TMLM_Debug_FORMID Extends TerminalMenu Hidden Const

;BEGIN FRAGMENT Fragment_TerminalMenu_01
Function Fragment_TerminalMenu_01(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(1)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_02
Function Fragment_TerminalMenu_02(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(2)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_03
Function Fragment_TerminalMenu_03(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(3)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_04
Function Fragment_TerminalMenu_04(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(4)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_05
Function Fragment_TerminalMenu_05(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(5)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_06
Function Fragment_TerminalMenu_06(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(6)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_07
Function Fragment_TerminalMenu_07(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(7)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_08
Function Fragment_TerminalMenu_08(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(13)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_09
Function Fragment_TerminalMenu_09(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(14)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_10
Function Fragment_TerminalMenu_10(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(12)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_11
Function Fragment_TerminalMenu_11(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(22)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_12
Function Fragment_TerminalMenu_12(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(9)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_13
Function Fragment_TerminalMenu_13(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(20)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_14
Function Fragment_TerminalMenu_14(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(23)
;END CODE
EndFunction
;END FRAGMENT

;BEGIN FRAGMENT Fragment_TerminalMenu_15
Function Fragment_TerminalMenu_15(ObjectReference akTerminalRef)
;BEGIN CODE
SkTr_DebugQuest.RunTerminalItem(24)
;END CODE
EndFunction
;END FRAGMENT

;END FRAGMENT CODE - Do not edit anything between this and the begin comment

SkTr:Debug Property SkTr_DebugQuest Auto Const Mandatory

; DRAFT (prep-b1, not compiled): what the CK writes when menu item <n> of SkTr_TMLM_Debug gets the one-line fragment shown.
; The CK names the real file after the menu's FormID and owns it; the harvest (sktr_ck_harvest.ps1) brings it into
; scripts/Source/Fragments/Terminals/. Item order and labels: docs/parts/WP-006/records.md, SkTr_TMLM_Debug.
