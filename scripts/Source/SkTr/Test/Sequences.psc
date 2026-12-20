Scriptname SkTr:Test:Sequences extends Quest
{Named sequences for "dbg seq <name>" (plan/03 §8.1, §8.2; final audit TP-17). Attached to SkTr_DebugCmd; SkTr:Debug drives the steps on timers (a batch file cannot wait, and the console pauses scripts). Each step returns True when
its settle check passes; SkTr:Debug retries an unsettled step and logs SKTR|SEQ|<name>|FAIL|... after too many retries.
Number table (fallback and terminal): 1 = selftest50. Later WPs add their sequences here (for example "soak", §9.3).}

GlobalVariable Property SkTr_G_DebugMode Auto Const Mandatory

Int Property GAMEHOUR_ID = 0x00000038 AutoReadOnly
{GameHour global in Starfield.esm (WP-205 P2d, bor: GameHour +2 from Papyrus moved GetCurrentGameTime by +2.0 h)}
Int Property TOPUP_MAX_STEPS = 4 AutoReadOnly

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

; "dbg wait" settle helper (SkTr:Debug.DoWait, FH-12): adds to the GameHour global until GetCurrentGameTime is afHours
; past afDaysBefore (within afSlack hours). Each step is the remaining shortfall scaled by what the previous step really
; moved; when a step shows no movement at once it waits 0.5 s once for the engine to apply it. Never steps over midnight
; (a GameHour above 24 is not proven). Returns "" when done, else why it stopped (midnight, no_gamehour,
; gamehour_no_effect, steps). Runs in SkTr_Debug's timer event, never under a cgf global (FH-9).
String Function TopUpGameHour(Float afDaysBefore, Float afHours, Float afSlack)
	GlobalVariable gh = Game.GetFormFromFile(GAMEHOUR_ID, "Starfield.esm") as GlobalVariable
	If gh == None
		Return "no_gamehour"
	EndIf
	Float scale = 1.0
	Int step = 0
	Float shortH = afHours - (Utility.GetCurrentGameTime() - afDaysBefore) * 24.0
	While shortH > afSlack && step < TOPUP_MAX_STEPS
		Float add = shortH * scale
		Float h = gh.GetValue()
		If h + add >= 24.0
			Return "midnight"
		EndIf
		Float t0 = Utility.GetCurrentGameTime()
		gh.SetValue(h + add)
		Float t1 = Utility.GetCurrentGameTime()
		If (t1 - t0) * 24.0 < 0.001
			Utility.Wait(0.5)
			t1 = Utility.GetCurrentGameTime()
		EndIf
		Float got = (t1 - t0) * 24.0
		If got < 0.001
			Return "gamehour_no_effect"
		EndIf
		scale = add / got
		shortH = afHours - (t1 - afDaysBefore) * 24.0
		step += 1
	EndWhile
	If shortH > afSlack
		Return "steps"
	EndIf
	Return ""
EndFunction
