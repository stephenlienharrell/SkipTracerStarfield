Scriptname SkTr:Log extends Quest
{Skip Tracer logging (F-02; MASTER-PLAN §2.6; E-11). Attached to SkTr_Core beside SkTr:CoreQuest.
Every other script reaches it through a property "SkTr:Log Property Log Auto Const Mandatory" filled with SkTr_Core.

Rules this script carries (lint: tools/gates/wp-005/lint-papyrus.mjs):
- The only Debug call in our scripts is Debug.Trace, and it lives only here. Debug is "Native DebugOnly" [Src: Debug.psc],
  so nothing a player must see ever goes through it (console-safe UI: Message forms, terminals, slates).
- One build (§2.5 step 2): the trace calls ship. Each writer checks the cached level before it builds a string, and a caller
  that builds text for a writer does so only inside "If Log.<Level>On()" (P-01).
- Human lines are "[<Tag>] <text>" with a tag tools/pc/sktr_log.py knows (OUR_TAGS_RE: Core, Ledger, Director, Roster, Enc,
  Capture, Device, Alerts, Sides, Boards, Story, Kidnap, Debug).
- Machine lines start "SKTR|" and are built only by the functions below, so their formats live in one place and the gate
  tools/gates/wp-006/check-sktr-formats.mjs renders each one and feeds it to sktr_log.py's parser (plan/03 §8.1, §12).
- Severity is always 0, so the engine adds nothing before the text [Unverified: whether a non-zero aiSeverity changes the
  line prefix in Starfield's Papyrus log; 0 avoids the question].}

; Cached level: 0 off, 1 error, 2 warn, 3 info (default), 4 trace. Read from SkTr_G_LogLevel by Refresh(), which Core calls
; at OnQuestInit and on every load and the "loglevel" debug verb calls on demand. Our scripts never write the global; a tester
; sets it from the console ("set SkTr_G_LogLevel to 4") and reloads or runs "dbg loglevel".
GlobalVariable Property SkTr_G_LogLevel Auto Const Mandatory

Int Property LVL_OFF = 0 AutoReadOnly
Int Property LVL_ERROR = 1 AutoReadOnly
Int Property LVL_WARN = 2 AutoReadOnly
Int Property LVL_INFO = 3 AutoReadOnly
Int Property LVL_TRACE = 4 AutoReadOnly

Int iLevel = 3

; ---------------------------------------------------------------- level cache

Function Refresh()
	Int lvl = SkTr_G_LogLevel.GetValueInt()
	If lvl < LVL_OFF
		lvl = LVL_OFF
	ElseIf lvl > LVL_TRACE
		lvl = LVL_TRACE
	EndIf
	iLevel = lvl
EndFunction

Int Function GetLevel()
	Return iLevel
EndFunction

Bool Function ErrorOn()
	Return iLevel >= LVL_ERROR
EndFunction

Bool Function WarnOn()
	Return iLevel >= LVL_WARN
EndFunction

Bool Function InfoOn()
	Return iLevel >= LVL_INFO
EndFunction

Bool Function TraceOn()
	Return iLevel >= LVL_TRACE
EndFunction

; Machine lines (SKTR|) are written whenever logging is not off. They come only from debug verbs, which refuse unless
; SkTr_G_DebugMode is 1, and from scene owners (WP-088), so they cost nothing in normal play.
Bool Function MachineOn()
	Return iLevel >= LVL_ERROR
EndFunction

; ---------------------------------------------------------------- human lines: "[<Tag>] <text>"

Function Error(String asTag, String asText)
	If iLevel >= LVL_ERROR
		Debug.Trace("[" + asTag + "] " + asText)
	EndIf
EndFunction

Function Warn(String asTag, String asText)
	If iLevel >= LVL_WARN
		Debug.Trace("[" + asTag + "] " + asText)
	EndIf
EndFunction

Function Info(String asTag, String asText)
	If iLevel >= LVL_INFO
		Debug.Trace("[" + asTag + "] " + asText)
	EndIf
EndFunction

Function TraceLine(String asTag, String asText)
	If iLevel >= LVL_TRACE
		Debug.Trace("[" + asTag + "] " + asText)
	EndIf
EndFunction

; ---------------------------------------------------------------- machine lines (plan/03 §8.1; sktr_log.py parse_sktr)

; SKTR|MARK|<ID>, nothing after the ID (sktr_log.py find_marker compares the whole rest of the line).
Function Mark(String asID)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|MARK|" + asID)
	EndIf
EndFunction

; SKTR|STATE|BEGIN|id=<n>
Function StateBegin(Int aiDumpID)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|STATE|BEGIN|id=" + aiDumpID)
	EndIf
EndFunction

; SKTR|STATE|<key>=<value>; asKeyValue is one "key=value" entry from a GetStateLines() array.
Function StateLine(String asKeyValue)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|STATE|" + asKeyValue)
	EndIf
EndFunction

; SKTR|STATE|END|id=<n>|lines=<k>; k is the number of key=value lines written since BEGIN.
Function StateEnd(Int aiDumpID, Int aiLines)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|STATE|END|id=" + aiDumpID + "|lines=" + aiLines)
	EndIf
EndFunction

; SKTR|AUDIT|spawned_loaded=<n> aliases_filled=<n> enc_running=<n>
Function Audit(Int aiSpawnedLoaded, Int aiAliasesFilled, Int aiEncRunning)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|AUDIT|spawned_loaded=" + aiSpawnedLoaded + " aliases_filled=" + aiAliasesFilled + " enc_running=" + aiEncRunning)
	EndIf
EndFunction

; SKTR|SEQ|<name>|step=<n>
Function SeqStep(String asName, Int aiStep)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|SEQ|" + asName + "|step=" + aiStep)
	EndIf
EndFunction

; SKTR|SEQ|<name>|END
Function SeqEnd(String asName)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|SEQ|" + asName + "|END")
	EndIf
EndFunction

; SKTR|SEQ|<name>|FAIL|step=<n>|why=<reason>
Function SeqFail(String asName, Int aiStep, String asWhy)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|SEQ|" + asName + "|FAIL|step=" + aiStep + "|why=" + asWhy)
	EndIf
EndFunction

; SKTR|SAY|<line ID>; written only after the line's topic was actually played (sktr_voice_cover.py counts it as fired).
Function Say(String asLineID)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|SAY|" + asLineID)
	EndIf
EndFunction

; SKTR|SCENE|<scene>|<phase>; for the scene owner scripts of WP-088 (docs/dialogue-records.md §6).
Function Scene(String asScene, String asPhase)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|SCENE|" + asScene + "|" + asPhase)
	EndIf
EndFunction

; SKTR|PROBE|ff=<hex>
Function Probe(String asHexFormID)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|PROBE|ff=" + asHexFormID)
	EndIf
EndFunction

; SKTR|HB|late_ms=<n>
Function Heartbeat(Int aiLateMs)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|HB|late_ms=" + aiLateMs)
	EndIf
EndFunction

; SKTR|DBG|refused|verb=<verb>; the one line a verb writes while SkTr_G_DebugMode is not 1.
Function DbgRefused(String asVerb)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|DBG|refused|verb=" + asVerb)
	EndIf
EndFunction

; SKTR|DBG|<verb>|<result> or SKTR|DBG|<verb>|<result>|<detail>; result is ok, stub, unknown, busy, bad_args or failed.
Function DbgResult(String asVerb, String asResult, String asDetail)
	If iLevel >= LVL_ERROR
		If asDetail == ""
			Debug.Trace("SKTR|DBG|" + asVerb + "|" + asResult)
		Else
			Debug.Trace("SKTR|DBG|" + asVerb + "|" + asResult + "|" + asDetail)
		EndIf
	EndIf
EndFunction

; SKTR|CMD|ready (SkTr_DebugCmd is ready for the next setstage; plan/03 §8.1 fallback)
Function CmdReady()
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|CMD|ready")
	EndIf
EndFunction

; SKTR|CMD|run|stage=<n>
Function CmdRun(Int aiStage)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|CMD|run|stage=" + aiStage)
	EndIf
EndFunction

; SKTR|REFS|BEGIN, then SKTR|REFS|<owner>|<hex> per held ref, then SKTR|REFS|END|count=<n> ("dbg dump-refs", RT-34)
Function RefsBegin()
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|REFS|BEGIN")
	EndIf
EndFunction

Function RefsLine(String asOwner, String asHexFormID)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|REFS|" + asOwner + "|" + asHexFormID)
	EndIf
EndFunction

Function RefsEnd(Int aiCount)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|REFS|END|count=" + aiCount)
	EndIf
EndFunction

; SKTR|TERM|item=<id>; the debug terminal's item <id> (its code) was run (WP-006 acceptance: each action logs).
Function TermItem(Int aiItemID)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|TERM|item=" + aiItemID)
	EndIf
EndFunction

; SKTR|TERM|later|item=<n>: the item's verb was queued (latent work) and runs when the terminal menu closes (WP-006 b11:
; Papyrus timers are held while the menu is open). Written right after SKTR|TERM|item=<n>.
Function TermLater(Int aiItemID)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|TERM|later|item=" + aiItemID)
	EndIf
EndFunction

; SKTR|WAIT|hours=<n> game_days_before=<d> game_days_after=<d> ("dbg wait", plan/03 §8.1, FH-12)
Function TimePassed(Int aiHours, Float afDaysBefore, Float afDaysAfter)
	If iLevel >= LVL_ERROR
		Debug.Trace("SKTR|WAIT|hours=" + aiHours + " game_days_before=" + afDaysBefore + " game_days_after=" + afDaysAfter)
	EndIf
EndFunction

; ---------------------------------------------------------------- global (no instance available)

; Used only by SkTr:Debug.Run when it cannot find the SkTr_Debug quest, so a console call never fails silently.
; SKTR|DBG|<verb>|failed|no_debug_quest
Function NoDebugQuest(String asVerb) Global
	Debug.Trace("SKTR|DBG|" + asVerb + "|failed|no_debug_quest")
EndFunction
