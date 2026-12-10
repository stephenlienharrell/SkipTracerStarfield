Scriptname SkTr:Test:Sequences extends Quest
{Named sequences for "dbg seq <name>" (plan/03 §8.1, §8.2; final audit TP-17). Attached to SkTr_Debug beside SkTr:Debug,
which drives the steps on timers (a batch file cannot wait, and the console pauses scripts). Each step returns True when
its settle check passes; SkTr:Debug retries an unsettled step and logs SKTR|SEQ|<name>|FAIL|... after too many retries.
Number table (fallback and terminal): 1 = selftest50. Later WPs add their sequences here (for example "soak", §9.3).}

GlobalVariable Property SkTr_G_DebugMode Auto Const Mandatory

Float fLastStepTime = 0.0

Int Function StepCount(String asName)
	If asName == "selftest50"
		Return 50
	EndIf
	Return 0
EndFunction

String Function NameFor(Int aiNumber)
	If aiNumber == 1
		Return "selftest50"
	EndIf
	Return "seq-" + aiNumber
EndFunction

; Real seconds before step aiStep runs.
Float Function Delay(String asName, Int aiStep)
	Return 0.2
EndFunction

Function Begin(String asName)
	fLastStepTime = 0.0
EndFunction

Bool Function RunStep(String asName, Int aiStep)
	If asName == "selftest50"
		Return SelfTestStep(aiStep)
	EndIf
	Return False
EndFunction

; selftest50: 50 unattended steps. Settle check: debug mode is still 1 and real time moved on since the previous step,
; which shows the scripts ran between steps with the console closed (WP-006 gate: a 50-step sequence runs to END).
Bool Function SelfTestStep(Int aiStep)
	If SkTr_G_DebugMode.GetValueInt() != 1
		Return False
	EndIf
	Float now = Utility.GetCurrentRealTime()
	If aiStep > 1 && now <= fLastStepTime
		Return False
	EndIf
	fLastStepTime = now
	Return True
EndFunction
