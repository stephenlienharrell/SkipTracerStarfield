Scriptname SkTr:Test:SayTable extends Quest
{"dbg say <line ID>" lookup (plan/03 §8.1; final audit VO-16; docs/dialogue-records.md §4 DebugSayOr). Attached to
SkTr_DebugCmd; SkTr:Debug reaches it through its SayTable property. Every voiced INFO carries "GetGlobalValue SkTr_G_DebugSay == <debug_say_id>" ORed with its
other conditions; Play() sets the global, makes the line's speaker say the line's topic, and resets the global.
M0: the table is empty (no voiced line exists yet), so every ID is unknown and SKTR|SAY is never written for a line that
did not play. WP-088 and WP-125 generate the table from docs/dialogue-index.csv (columns line_key, debug_say_id, topic,
speaker), split by speaker so no array passes 100 entries.}

GlobalVariable Property SkTr_G_DebugSay Auto Const Mandatory

; Line ID or its debug_say_id written as digits -> debug_say_id; 0 when unknown.
Int Function NumberFor(String asLine)
	Int asNumber = asLine as Int
	If asNumber > 0 && LineFor(asNumber) != ""
		Return asNumber
	EndIf
	Return 0
EndFunction

; debug_say_id -> line ID; "" when unknown.
String Function LineFor(Int aiNumber)
	Return ""
EndFunction

; Plays the line; True only if its topic was handed to its speaker. M0: no lines, so never.
Bool Function Play(Int aiNumber)
	If LineFor(aiNumber) == ""
		Return False
	EndIf
	SkTr_G_DebugSay.SetValueInt(aiNumber)
	; WP-088: <speaker alias>.GetActorReference().Say(<topic>) ... then reset below once the line has started.
	SkTr_G_DebugSay.SetValueInt(0)
	Return False
EndFunction
