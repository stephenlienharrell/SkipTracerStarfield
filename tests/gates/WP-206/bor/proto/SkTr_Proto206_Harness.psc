ScriptName SkTr_Proto206_Harness extends Quest
{Dev-only test driver for WP-206 (generated quests with several reference aliases; leaf-wp-206.2). Never shipped: it
lives in tests/gates/WP-206/bor/proto/, not scripts/Source/, so tools/build.ps1 never compiles or packs it; its quest is
in the dev-only plugin SkTr_Proto_WP206.esm (records generator, config in this folder) that only the WP-206 session
enables. Vanilla script types only.

On the first load of a session (coc start, startup bat) it waits for the player's 3D, then for each test quest:
  1. Start() it (every alias is Optional, so it starts with nothing filled);
  2. GetAlias(i) for i = 0 .. AliasCount (AliasCount is one past the last ID: a control that must give None), logged
     as the Alias and as its ReferenceAlias and LocationAlias casts;
  3. for every i below AliasCount that returned a ReferenceAlias: a fresh XMarker placed at the player, ForceRefTo;
     for a LocationAlias: ForceLocationTo the player's current location;
  4. after all are forced, GetReference (GetLocation) on each, compared with what was forced (so an alias that shares
     its storage with another shows here);
  5. Clear every alias, delete the markers, Stop() the quest.
It only logs facts; tools/gates/wp-206/check-session.mjs decides from the spec which result each quest must give.
The words of a failing check are never printed (tools/pc/sktr_game.py treats them as a harness failure; the control
quests are expected to misbehave). Lines (user log LogName, Debug.TraceUser, and the Papyrus log):
  SKTR|H206|START when=<start|load>
  SKTR|H206|ready|p3d=<bool> waited=<s>
  SKTR|H206|quest|tag=<tag> quest=<quest> started=<bool> running=<bool>
  SKTR|H206|get|tag=<tag> i=<i> alias=<Alias> ref=<ReferenceAlias> loc=<LocationAlias>
  SKTR|H206|ref|tag=<tag> i=<i> forced=<ref> got=<ref> same=<yes|no>
  SKTR|H206|loc|tag=<tag> i=<i> forced=<location> got=<location> same=<yes|no>
  SKTR|H206|stop|tag=<tag> running=<bool>
  SKTR|DONE|H206|quests=<n> aliascount=<n>
then, with QuitWhenDone, Debug.QuitGame (WP-205 P2).}

Int Property AliasCount = 4 Auto Const
{number of alias IDs per test quest (0 .. AliasCount - 1); GetAlias(AliasCount) is the None control}
String Property LogName = "SkTr_Harness206" Auto Const
Form Property Marker Auto Const
{vanilla XMarker STAT 00003B:Starfield.esm, one placed per reference alias}
Quest Property QB12 Auto Const
Quest Property QFixed Auto Const
Quest Property QMixed Auto Const
Quest Property QNoAlfg Auto Const
Quest Property QNoVtck Auto Const
Quest Property QOrder Auto Const
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property SettleSeconds = 10.0 Auto Const
{seconds after the player's 3D loads before the first quest starts}

Int Property MAX_ALIASES = 8 AutoReadOnly

Bool bRan = False

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto206_Harness " + s)
EndFunction

String Function YesNo(Bool b)
	If b
		Return "yes"
	EndIf
	Return "no"
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	Run("start")
EndEvent

Function Run(String asWhen)
	If bRan
		Return
	EndIf
	bRan = True
	Line("SKTR|H206|START when=" + asWhen)
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Line("SKTR|H206|ready|p3d=" + p.Is3DLoaded() + " waited=" + waited)
	Utility.Wait(SettleSeconds)
	Int n = 0
	n += TestQuest("Fixed", QFixed)
	n += TestQuest("Order", QOrder)
	n += TestQuest("Mixed", QMixed)
	n += TestQuest("NoVtck", QNoVtck)
	n += TestQuest("NoAlfg", QNoAlfg)
	n += TestQuest("B12", QB12)
	Line("SKTR|DONE|H206|quests=" + n + " aliascount=" + AliasCount)
	If QuitWhenDone
		Utility.Wait(2.0)
		Debug.QuitGame()
	EndIf
EndFunction

; Returns 1 when the quest property is set (the quest was tested), 0 otherwise.
Int Function TestQuest(String asTag, Quest akQuest)
	If akQuest == None
		Line("SKTR|H206|quest|tag=" + asTag + " quest=None started=False running=False")
		Return 0
	EndIf
	Bool started = akQuest.Start()
	Line("SKTR|H206|quest|tag=" + asTag + " quest=" + akQuest + " started=" + started + " running=" + akQuest.IsRunning())
	Int count = AliasCount
	If count > MAX_ALIASES
		count = MAX_ALIASES
	EndIf
	Alias[] aliases = new Alias[8]
	ObjectReference[] forced = new ObjectReference[8]
	Location[] forcedLoc = new Location[8]
	Actor p = Game.GetPlayer()
	Int i = 0
	While i <= count
		Alias a = akQuest.GetAlias(i)
		Line("SKTR|H206|get|tag=" + asTag + " i=" + i + " alias=" + a + " ref=" + (a as ReferenceAlias) + " loc=" + (a as LocationAlias))
		If i < count
			aliases[i] = a
		EndIf
		i += 1
	EndWhile
	; force every alias first, then read every alias back
	i = 0
	While i < count
		ReferenceAlias ra = aliases[i] as ReferenceAlias
		LocationAlias la = aliases[i] as LocationAlias
		If ra
			ObjectReference m = p.PlaceAtMe(Marker, 1, False, False, False)
			forced[i] = m
			ra.ForceRefTo(m)
		ElseIf la
			Location here = p.GetCurrentLocation()
			forcedLoc[i] = here
			la.ForceLocationTo(here)
		EndIf
		i += 1
	EndWhile
	i = 0
	While i < count
		ReferenceAlias rb = aliases[i] as ReferenceAlias
		LocationAlias lb = aliases[i] as LocationAlias
		If rb
			ObjectReference got = rb.GetReference()
			Line("SKTR|H206|ref|tag=" + asTag + " i=" + i + " forced=" + forced[i] + " got=" + got + " same=" + YesNo(got != None && got == forced[i]))
		ElseIf lb
			Location gotLoc = lb.GetLocation()
			Line("SKTR|H206|loc|tag=" + asTag + " i=" + i + " forced=" + forcedLoc[i] + " got=" + gotLoc + " same=" + YesNo(gotLoc != None && gotLoc == forcedLoc[i]))
		EndIf
		i += 1
	EndWhile
	; clean up: clear the aliases, delete the markers, stop the quest
	i = 0
	While i < count
		If aliases[i]
			ReferenceAlias rc = aliases[i] as ReferenceAlias
			LocationAlias lc = aliases[i] as LocationAlias
			If rc
				rc.Clear()
			ElseIf lc
				lc.Clear()
			EndIf
		EndIf
		If forced[i]
			forced[i].Delete()
		EndIf
		i += 1
	EndWhile
	akQuest.Stop()
	Line("SKTR|H206|stop|tag=" + asTag + " running=" + akQuest.IsRunning())
	Return 1
EndFunction
