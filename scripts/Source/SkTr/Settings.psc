Scriptname SkTr:Settings extends SkTr:Core:ManagerQuest
{SkTr_Settings: settings and feature flags (F-04; MASTER-PLAN §2.9; D54, D126). Every system reads them through this API,
never from the globals directly. Globals hold the values so the console and the settings terminal page (WP-043) can read
and set them; flags of unfinished layers ship at 0. Turning a layer's flag off while the layer holds state will run that
layer's Shutdown() (WP-117); in M0 no layer exists, so SetLayer only writes the flag.}

GlobalVariable Property SkTr_G_Freq Auto Const Mandatory
GlobalVariable Property SkTr_G_Cooldown Auto Const Mandatory
GlobalVariable Property SkTr_G_StartMilestone Auto Const Mandatory
GlobalVariable Property SkTr_G_Paused Auto Const Mandatory
GlobalVariable Property SkTr_G_QuestSafe Auto Const Mandatory
GlobalVariable Property SkTr_G_DebugMode Auto Const Mandatory
GlobalVariable Property SkTr_G_Flag_Space Auto Const Mandatory
GlobalVariable Property SkTr_G_Flag_OpenSeason Auto Const Mandatory
GlobalVariable Property SkTr_G_Flag_Kidnap Auto Const Mandatory
GlobalVariable Property SkTr_G_Flag_Shadows Auto Const Mandatory
GlobalVariable Property SkTr_G_Flag_Mantis Auto Const Mandatory
GlobalVariable Property SkTr_G_Flag_Voice Auto Const Mandatory
GlobalVariable Property SkTr_G_Flag_Security Auto Const Mandatory

; Layer numbers: also the number table of "dbg flag" in fallback mode (docs/parts/WP-006/console-cheatsheet.md).
Int Property LAYER_SPACE = 1 AutoReadOnly
Int Property LAYER_OPENSEASON = 2 AutoReadOnly
Int Property LAYER_KIDNAP = 3 AutoReadOnly
Int Property LAYER_SHADOWS = 4 AutoReadOnly
Int Property LAYER_MANTIS = 5 AutoReadOnly
Int Property LAYER_VOICE = 6 AutoReadOnly
Int Property LAYER_SECURITY = 7 AutoReadOnly
Int Property LAYER_COUNT = 7 AutoReadOnly

; ---------------------------------------------------------------- read API

Bool Function IsDebugMode()
	Return SkTr_G_DebugMode.GetValueInt() == 1
EndFunction

Bool Function IsPaused()
	Return SkTr_G_Paused.GetValueInt() != 0
EndFunction

Bool Function IsQuestSafe()
	Return SkTr_G_QuestSafe.GetValueInt() != 0
EndFunction

Float Function FrequencyMult()
	Return SkTr_G_Freq.GetValue()
EndFunction

Float Function CooldownMult()
	Return SkTr_G_Cooldown.GetValue()
EndFunction

Int Function StartMilestone()
	Return SkTr_G_StartMilestone.GetValueInt()
EndFunction

GlobalVariable Function LayerGlobal(Int aiLayer)
	If aiLayer == LAYER_SPACE
		Return SkTr_G_Flag_Space
	ElseIf aiLayer == LAYER_OPENSEASON
		Return SkTr_G_Flag_OpenSeason
	ElseIf aiLayer == LAYER_KIDNAP
		Return SkTr_G_Flag_Kidnap
	ElseIf aiLayer == LAYER_SHADOWS
		Return SkTr_G_Flag_Shadows
	ElseIf aiLayer == LAYER_MANTIS
		Return SkTr_G_Flag_Mantis
	ElseIf aiLayer == LAYER_VOICE
		Return SkTr_G_Flag_Voice
	ElseIf aiLayer == LAYER_SECURITY
		Return SkTr_G_Flag_Security
	EndIf
	Return None
EndFunction

Bool Function IsLayerOn(Int aiLayer)
	GlobalVariable g = LayerGlobal(aiLayer)
	Return g != None && g.GetValueInt() == 1
EndFunction

String Function LayerName(Int aiLayer)
	If aiLayer == LAYER_SPACE
		Return "space"
	ElseIf aiLayer == LAYER_OPENSEASON
		Return "openseason"
	ElseIf aiLayer == LAYER_KIDNAP
		Return "kidnap"
	ElseIf aiLayer == LAYER_SHADOWS
		Return "shadows"
	ElseIf aiLayer == LAYER_MANTIS
		Return "mantis"
	ElseIf aiLayer == LAYER_VOICE
		Return "voice"
	ElseIf aiLayer == LAYER_SECURITY
		Return "security"
	EndIf
	Return ""
EndFunction

; Accepts a layer name (case does not matter: Papyrus compares strings without case) or its number.
Int Function LayerIndex(String asName)
	Int i = 1
	While i <= LAYER_COUNT
		If LayerName(i) == asName
			Return i
		EndIf
		i += 1
	EndWhile
	Int n = asName as Int
	If n >= 1 && n <= LAYER_COUNT
		Return n
	EndIf
	Return 0
EndFunction

; ---------------------------------------------------------------- write API (settings page, WP-043; dbg flag)

Bool Function SetLayer(Int aiLayer, Bool abOn)
	GlobalVariable g = LayerGlobal(aiLayer)
	If g == None
		Return False
	EndIf
	g.SetValueInt(abOn as Int)
	; WP-117: if abOn is False and the layer holds state, run the layer's Shutdown() and restore its runtime-change rows.
	Return True
EndFunction

; ---------------------------------------------------------------- manager hooks

String[] Function GetStateLines()
	String[] lines = new String[12]
	lines[0] = "setting.freq=" + FrequencyMult()
	lines[1] = "setting.cooldown=" + CooldownMult()
	lines[2] = "setting.start_milestone=" + StartMilestone()
	lines[3] = "setting.paused=" + SkTr_G_Paused.GetValueInt()
	lines[4] = "setting.quest_safe=" + SkTr_G_QuestSafe.GetValueInt()
	lines[5] = "flag.space=" + SkTr_G_Flag_Space.GetValueInt()
	lines[6] = "flag.openseason=" + SkTr_G_Flag_OpenSeason.GetValueInt()
	lines[7] = "flag.kidnap=" + SkTr_G_Flag_Kidnap.GetValueInt()
	lines[8] = "flag.shadows=" + SkTr_G_Flag_Shadows.GetValueInt()
	lines[9] = "flag.mantis=" + SkTr_G_Flag_Mantis.GetValueInt()
	lines[10] = "flag.voice=" + SkTr_G_Flag_Voice.GetValueInt()
	lines[11] = "flag.security=" + SkTr_G_Flag_Security.GetValueInt()
	Return lines
EndFunction

; dbg flag <name|number> <0|1>
String Function DebugCommand(String asVerb, String asArg1, String asArg2, String asArg3)
	If asVerb != "flag"
		Return ""
	EndIf
	Int layer = LayerIndex(asArg1)
	If layer == 0
		; Not a feature layer: story flags belong to the arc quests (WP-080), so SkTr:Debug reports a stub.
		Return ""
	EndIf
	If asArg2 != "0" && asArg2 != "1"
		Return "bad_args|want=<layer> <0|1>"
	EndIf
	SetLayer(layer, asArg2 == "1")
	Return "ok|" + LayerName(layer) + "=" + asArg2
EndFunction
