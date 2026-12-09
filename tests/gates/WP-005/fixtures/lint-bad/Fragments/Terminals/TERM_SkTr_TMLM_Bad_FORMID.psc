;BEGIN FRAGMENT CODE - PAP-FRAG: a fragment with logic and two statements
Scriptname Fragments:Terminals:TERM_SkTr_TMLM_Bad_FORMID Extends TerminalMenu Hidden Const

;BEGIN FRAGMENT Fragment_TerminalMenu_01
Function Fragment_TerminalMenu_01(ObjectReference akTerminalRef)
;BEGIN CODE
SomeQuest.SetStage(10)
SomeQuest.SetStage(20)
;END CODE
EndFunction
;END FRAGMENT
;END FRAGMENT CODE

Quest Property SomeQuest Auto Const Mandatory
