ScriptName SkTr_Proto017 extends Quest
{Dev-only test driver for WP-017 (gates G-01, G-02, G-29, G-35; leaf-wp-017.2). Never shipped: it lives in the
throwaway plugin SkTr_Proto_WP017.esm (MASTER-PLAN WP-017 Outputs: bor only, never committed as a binary), which is
on only for the WP-017 sessions. Design and expected results: docs/parts/WP-017/prototype.md.

Session S1 (a coc start at Trackers Alliance HQ, both proto plugins on) runs RunFresh:
  1. poster (G-01): on a start where SFTA00 is not done our own gate starts no poster quest (the vanilla system adds a
     poster whenever a quest asks: docs/parts/WP-017/g35-poster-scripts.md); then SFTA00 is completed synthetically
     and our quest SkTr_Proto017_PosterQuest (SFBGS003_WantedPosterQuestScript, zero overrides) sets its
     AddPosterStage; the HQ display's count of our poster is logged, and two SHOT lines ask the runner for window
     captures of the display;
  2. boards at HQ (G-02): our quests are registered in the board parent's MissionTypes/missionQuests (the Astroneer
     route, plan/01 F-51) and Refreshes board resets run (game time moved RefreshAdvanceHours before each, as a real
     board resets once a day); per refresh: how many vanilla Trackers jobs are ready, and whether our own-keyword job
     (plugin A and plugin B) and our shared-keyword job (no registration; it shares the vanilla event) are ready;
  3. placement at HQ (G-29): the placement routine (one handle per slot, anchor enabled and within 2 m of its first
     position, else nothing) places our display copy beside the HQ display twice: one object; a probe object that
     is not persistent and not held is placed too (it disappears when the cell resets: the reset's control);
  4. The Key: the display copy and two buttons are placed and linked at runtime (SetLinkedRef, remote OnActivate),
     three posters go in, each button is activated (cycling); the anchor is disabled and the routine places nothing;
     a probe; then the Key board test as in 2;
  5. saves (RequestSaveByName SaveName), arms the load check and quits.
Session S2 (bat "load <SaveName>") runs RunLoaded on OnPlayerLoadGame (or the fallback timer): registration after
load, every placed object and link at The Key, cycling, the HQ poster, RefreshesAfterLoad board resets after
re-registering, then the cell-reset test: game time moves ResetDays with the player away from each cell in turn,
and on return the placed objects, links, probes and the HQ poster are checked.
It prints facts only; tools/gates/wp-017/check-session.mjs decides. The word of a failing check is never printed
(tools/pc/sktr_game.py counts it as a harness failure). Line formats: docs/parts/WP-017/prototype.md "Log lines".}

; ------------------------------------------------------------------ our records (SkTr_Proto_WP017.esm)
Form Property ButtonBase Auto Const
{SkTr_Proto017_Button: copy of the HQ display's cycle button with its vanilla script dropped}
Form Property DisplayBase Auto Const
{SkTr_Proto017_Display: copy of the Wanted Poster Display container}
Keyword Property KwKey Auto Const
{SkTr_Proto017_KW_Key: our event keyword for the Key node (copy of MissionStoryKeywordSteal)}
Keyword Property KwTA Auto Const
{SkTr_Proto017_KW_TA: our event keyword for the Trackers node (copy of MissionStoryKeywordBounty_TA)}
Quest Property MissionKey Auto Const
Quest Property MissionKeyShared Auto Const
Quest Property MissionTA Auto Const
Quest Property MissionTAShared Auto Const
MiscObject Property Poster Auto Const
{SkTr_Proto017_Poster: copy of the SFTA00 poster (the WantedPoster of SFBGS003_MiscPointer)}
MiscObject Property PosterDone Auto Const
Quest Property PosterQuest Auto Const
Form Property ProbeBase Auto Const
{SkTr_Proto017_Probe: a plain misc item copy, the cell-reset control}

; ------------------------------------------------------------------ vanilla records (by FormKey in the spec)
ObjectReference Property HQBoard Auto Const
{the Wanted Poster Display in Trackers Alliance HQ (REFR 00F9CE in SFBGS003.esm): poster target and HQ anchor}
ObjectReference Property KeyAnchor Auto Const
{CFTheKey_InitialNovaScene01Ref (REFR 08CBD1, XMarkerHeading in StationTheKeyShipInterior): the Key anchor}
Quest Property MiscPointer Auto Const
Quest Property SFTA00 Auto Const
Quest Property SystemQuest Auto Const
{SFBGS003_SQ_WantedPosters}
Quest Property VanillaKey1 Auto Const
Quest Property VanillaKey2 Auto Const
Quest Property VanillaTA1 Auto Const
Quest Property VanillaTA2 Auto Const
Quest Property VanillaTASpace1 Auto Const
Quest Property VanillaTASpace2 Auto Const
Keyword Property VanillaKwKey Auto Const
Keyword Property VanillaKwTA Auto Const

; ------------------------------------------------------------------ plugin B (local IDs of its lock; check-proto.mjs keeps them equal)
Int Property BKwKeyId = 0 Auto Const
Int Property BKwTAId = 0 Auto Const
Int Property BMissionKeyId = 0 Auto Const
Int Property BMissionTAId = 0 Auto Const
String Property PluginB = "SkTr_Proto_WP017b.esm" Auto Const

; ------------------------------------------------------------------ settings
Int Property GameDaysPassedId = 57 Auto Const
{GameDaysPassed (0x39) in Starfield.esm; the skip checks GetCurrentGameTime and falls back to Game.PassTime}
String Property LogName = "SkTr_Proto017" Auto Const
Float Property PlaceRadius = 10.0 Auto Const
{metres: the count of a base near its anchor (one object per slot)}
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property RefreshAdvanceHours = 25.0 Auto Const
Int Property Refreshes = 20 Auto Const
Int Property RefreshesAfterLoad = 5 Auto Const
Float Property ResetDays = 31.0 Auto Const
String Property SaveName = "SkTr_WP017_S1" Auto Const
Float Property SettleSeconds = 4.0 Auto Const
Float Property ShotSeconds = 6.0 Auto Const

Int Property SLOT_HQ = 0 AutoReadOnly
Int Property SLOT_KEYDISPLAY = 1 AutoReadOnly
Int Property SLOT_BTNLEFT = 2 AutoReadOnly
Int Property SLOT_BTNRIGHT = 3 AutoReadOnly
Int Property SLOT_OFFTEST = 4 AutoReadOnly
Int Property SLOT_COUNT = 5 AutoReadOnly
Int Property T_FRESH = 1 AutoReadOnly
Int Property T_LOADED = 2 AutoReadOnly
Int Property T_FALLBACK = 3 AutoReadOnly
Float Property ANCHOR_TOLERANCE = 2.0 AutoReadOnly

Int Phase = 0
Bool LoadRan = False
Bool LoadSeen = False
Int CycleCount = 0
ObjectReference[] Slots
Float[] SlotX
Float[] SlotY
Float[] SlotZ
Float[] AnchorX
Float[] AnchorY
Float[] AnchorZ

Event OnQuestInit()
	Slots = new ObjectReference[5]
	SlotX = new Float[5]
	SlotY = new Float[5]
	SlotZ = new Float[5]
	AnchorX = new Float[5]
	AnchorY = new Float[5]
	AnchorZ = new Float[5]
	RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame")
	StartTimer(2.0, T_FRESH)
EndEvent

Event Actor.OnPlayerLoadGame(Actor akSender)
	LoadSeen = True
	If Phase == 1 && !LoadRan
		StartTimer(SettleSeconds, T_LOADED)
	EndIf
EndEvent

Event OnTimer(Int aiTimerID)
	If aiTimerID == T_FRESH && Phase == 0
		RunFresh()
	ElseIf (aiTimerID == T_LOADED || aiTimerID == T_FALLBACK) && Phase == 1 && !LoadRan
		LoadRan = True
		RunLoaded(aiTimerID == T_FALLBACK)
	EndIf
EndEvent

Function L(String asLine)
	Debug.TraceUser(LogName, asLine)
	Debug.Trace(asLine)
EndFunction

Bool Function WaitReady()
	Actor player = Game.GetPlayer()
	Float waited = 0.0
	While !player.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	Utility.Wait(SettleSeconds)
	L("SKTR|P017|ready|p3d=" + player.Is3DLoaded() + " waited=" + waited + " cell=" + player.GetParentCell() + " loc=" + player.GetCurrentLocation())
	Return player.Is3DLoaded()
EndFunction

; ------------------------------------------------------------------ session S1
Function RunFresh()
	Phase = 0
	Debug.OpenUserLog(LogName)
	L("SKTR|P017|START phase=fresh pluginb=" + Game.IsPluginInstalled(PluginB) + " gametime=" + Utility.GetCurrentGameTime())
	WaitReady()
	L("SKTR|P017|forms|poster=" + Poster + " posterquest=" + PosterQuest + " display=" + DisplayBase + " button=" + ButtonBase + " probe=" + ProbeBase + " hqboard=" + HQBoard + " keyanchor=" + KeyAnchor + " kwta=" + KwTA + " kwkey=" + KwKey + " bta=" + BMission(BMissionTAId) + " bkey=" + BMission(BMissionKeyId))
	PosterTest()
	BoardTest("ta", Refreshes, True)
	PlaceHQ()
	MovePlayer(KeyAnchor, 0.0, 2.0, "key")
	PlaceKey()
	BoardTest("key", Refreshes, True)
	ReportPoster("s1-end")
	Phase = 1
	StartTimer(90.0, T_FALLBACK)
	L("SKTR|P017|save|name=" + SaveName)
	Game.RequestSaveByName(SaveName)
	Utility.Wait(8.0)
	If LoadSeen
		; the save holds this waiting function: loaded in S2 it goes on here and would end S2 (WP-005 handbook notes)
		Return
	EndIf
	L("SKTR|DONE|P017|phase=fresh cycles=" + CycleCount)
	If QuitWhenDone
		Debug.QuitGame()
	EndIf
EndFunction

; ------------------------------------------------------------------ session S2
Function RunLoaded(Bool abFallback)
	Debug.OpenUserLog(LogName)
	L("SKTR|P017|START phase=loaded fallback=" + abFallback + " pluginb=" + Game.IsPluginInstalled(PluginB) + " gametime=" + Utility.GetCurrentGameTime())
	WaitReady()
	ReportRegistration("ta", "afterload")
	ReportRegistration("key", "afterload")
	CheckSlots("afterload")
	ReportProbe("key", "afterload", KeyAnchor)
	Cycle(SLOT_BTNRIGHT, "afterload")
	ReportPoster("afterload")
	BoardTest("key", RefreshesAfterLoad, True)
	MovePlayer(HQBoard, 3.0, 0.0, "hq")
	CheckSlots("hq1")
	ReportProbe("hq", "hq1", HQBoard)
	ReportPoster("hq1")
	BoardTest("ta", RefreshesAfterLoad, True)
	SkipDays(ResetDays, "reset-key")
	MovePlayer(KeyAnchor, 0.0, 2.0, "key")
	CheckSlots("key2")
	ReportProbe("key", "key2", KeyAnchor)
	Cycle(SLOT_BTNLEFT, "key2")
	SkipDays(ResetDays, "reset-hq")
	MovePlayer(HQBoard, 3.0, 0.0, "hq")
	CheckSlots("hq2")
	ReportProbe("hq", "hq2", HQBoard)
	ReportPoster("hq2")
	Phase = 2
	L("SKTR|DONE|P017|phase=loaded cycles=" + CycleCount)
	If QuitWhenDone
		Debug.QuitGame()
	EndIf
EndFunction

; ------------------------------------------------------------------ G-01 poster
Function PosterTest()
	Bool pre = SFTA00.IsCompleted()
	Int before = HQBoard.GetItemCount(Poster)
	Bool started = False
	If pre
		started = StartPoster()
	EndIf
	L("SKTR|P017|poster|stage=pre sfta00=" + pre + " started=" + started + " count=" + HQBoard.GetItemCount(Poster) + " before=" + before + " mp400=" + MiscPointer.GetStageDone(400) + " mp1000=" + MiscPointer.GetStageDone(1000))
	If !pre
		String route = "complete"
		SFTA00.CompleteQuest()
		Utility.Wait(1.0)
		If !SFTA00.IsCompleted()
			route = "setstage2000"
			SFTA00.SetStage(2000)
			Utility.Wait(3.0)
		EndIf
		L("SKTR|P017|poster|stage=synthetic route=" + route + " sfta00=" + SFTA00.IsCompleted())
		If SFTA00.IsCompleted()
			started = StartPoster()
		EndIf
	EndIf
	L("SKTR|P017|poster|stage=post sfta00=" + SFTA00.IsCompleted() + " started=" + started + " count=" + HQBoard.GetItemCount(Poster) + " running=" + PosterQuest.IsRunning() + " system=" + SystemQuest.IsRunning())
	Shot(HQBoard, 2.5, "poster_front", 180.0)
	Shot(HQBoard, -2.5, "poster_back", 0.0)
EndFunction

Bool Function StartPoster()
	If !PosterQuest.IsRunning()
		PosterQuest.Start()
	EndIf
	PosterQuest.SetStage(10)
	Utility.Wait(2.0)
	Return PosterQuest.GetStageDone(10)
EndFunction

Function ReportPoster(String asWhen)
	L("SKTR|P017|posterboard|when=" + asWhen + " count=" + HQBoard.GetItemCount(Poster) + " done=" + HQBoard.GetItemCount(PosterDone) + " questrunning=" + PosterQuest.IsRunning())
EndFunction

Function Shot(ObjectReference akAt, Float afFront, String asName, Float afTurn)
	Actor player = Game.GetPlayer()
	Float a = akAt.GetAngleZ()
	player.MoveTo(akAt, afFront * Math.Sin(a), afFront * Math.Cos(a), 0.0, False)
	player.SetAngle(0.0, 0.0, a + afTurn)
	Utility.Wait(2.0)
	L("SKTR|SHOT|" + asName)
	Utility.Wait(ShotSeconds)
EndFunction

; ------------------------------------------------------------------ G-02 boards
MissionQuestScript Function BMission(Int aiId)
	If aiId <= 0 || !Game.IsPluginInstalled(PluginB)
		Return None
	EndIf
	Return Game.GetFormFromFile(aiId, PluginB) as MissionQuestScript
EndFunction

Keyword Function BKeyword(Int aiId)
	If aiId <= 0 || !Game.IsPluginInstalled(PluginB)
		Return None
	EndIf
	Return Game.GetFormFromFile(aiId, PluginB) as Keyword
EndFunction

MissionParentScript Function ParentOf(String asBoard)
	If asBoard == "ta"
		Return (VanillaTA1 as MissionQuestScript).MissionParent
	EndIf
	Return (VanillaKey1 as MissionQuestScript).MissionParent
EndFunction

Function Register(MissionParentScript akParent, Keyword akKw, MissionQuestScript akQuest)
	If akParent == None || akKw == None || akQuest == None
		Return
	EndIf
	If akParent.MissionTypes.FindStruct("missionTypeKeyword", akKw) < 0
		MissionParentScript:MissionType mt = new MissionParentScript:MissionType
		mt.missionTypeKeyword = akKw
		akParent.MissionTypes.Add(mt)
	EndIf
	If akParent.missionQuests.Find(akQuest) < 0
		akParent.missionQuests.Add(akQuest)
	EndIf
EndFunction

String Function Has(MissionParentScript akParent, Keyword akKw, MissionQuestScript akQuest)
	If akParent == None || akKw == None || akQuest == None
		Return "na"
	EndIf
	Int t = 0
	Int q = 0
	If akParent.MissionTypes.FindStruct("missionTypeKeyword", akKw) >= 0
		t = 1
	EndIf
	If akParent.missionQuests.Find(akQuest) >= 0
		q = 1
	EndIf
	Return "types" + t + "/quests" + q
EndFunction

Function ReportRegistration(String asBoard, String asWhen)
	MissionParentScript mp = ParentOf(asBoard)
	Keyword vkw = VanillaKwTA
	Keyword kw = KwTA
	MissionQuestScript own = MissionTA as MissionQuestScript
	MissionQuestScript v1 = VanillaTA1 as MissionQuestScript
	Int bk = BKwTAId
	Int bq = BMissionTAId
	If asBoard == "key"
		vkw = VanillaKwKey
		kw = KwKey
		own = MissionKey as MissionQuestScript
		v1 = VanillaKey1 as MissionQuestScript
		bk = BKwKeyId
		bq = BMissionKeyId
	EndIf
	If mp == None
		L("SKTR|P017|reg|board=" + asBoard + " when=" + asWhen + " mp=none")
		Return
	EndIf
	L("SKTR|P017|reg|board=" + asBoard + " when=" + asWhen + " mp=" + mp + " types=" + mp.MissionTypes.Length + " quests=" + mp.missionQuests.Length + " vanilla=" + Has(mp, vkw, v1) + " own=" + Has(mp, kw, own) + " b=" + Has(mp, BKeyword(bk), BMission(bq)))
EndFunction

String Function Ready(Quest akQuest)
	If akQuest == None
		Return "na"
	EndIf
	MissionQuestScript m = akQuest as MissionQuestScript
	If m == None
		Return "noscript"
	EndIf
	If akQuest.IsRunning() && akQuest.GetStageDone(m.ReadyStage)
		Return "1"
	EndIf
	Return "0"
EndFunction

Function BoardTest(String asBoard, Int aiCount, Bool abRegister)
	MissionParentScript mp = ParentOf(asBoard)
	Quest own = MissionTA
	Quest shared = MissionTAShared
	Quest bq = BMission(BMissionTAId)
	Keyword kw = KwTA
	Keyword bkw = BKeyword(BKwTAId)
	Quest[] vanilla = new Quest[4]
	vanilla[0] = VanillaTA1
	vanilla[1] = VanillaTA2
	vanilla[2] = VanillaTASpace1
	vanilla[3] = VanillaTASpace2
	If asBoard == "key"
		own = MissionKey
		shared = MissionKeyShared
		bq = BMission(BMissionKeyId)
		kw = KwKey
		bkw = BKeyword(BKwKeyId)
		vanilla = new Quest[2]
		vanilla[0] = VanillaKey1
		vanilla[1] = VanillaKey2
	EndIf
	ReportRegistration(asBoard, "before")
	If mp == None
		L("SKTR|P017|board|" + asBoard + "|skipped mp=none")
		Return
	EndIf
	If abRegister
		Register(mp, kw, own as MissionQuestScript)
		Register(mp, bkw, bq as MissionQuestScript)
		ReportRegistration(asBoard, "registered")
	EndIf
	Location loc = Game.GetPlayer().GetCurrentLocation()
	Int i = 1
	While i <= aiCount
		If RefreshAdvanceHours > 0.0
			SkipDays(RefreshAdvanceHours / 24.0, "refresh")
		EndIf
		If shared.IsRunning() && !(shared as MissionQuestScript).PlayerAcceptedQuest
			shared.Stop()
		EndIf
		mp.ResetMissions(True, False, loc, True)
		Utility.Wait(SettleSeconds)
		Int vready = 0
		String vlist = ""
		Int j = 0
		While j < vanilla.Length
			String r = Ready(vanilla[j])
			vlist += r
			If r == "1"
				vready += 1
			EndIf
			j += 1
		EndWhile
		L("SKTR|P017|board|" + asBoard + "|i=" + i + " vanilla=" + vready + " vlist=" + vlist + " own=" + Ready(own) + " shared=" + Ready(shared) + " b=" + Ready(bq) + " loc=" + loc)
		i += 1
	EndWhile
EndFunction

; ------------------------------------------------------------------ G-29 placement
ObjectReference Function PlaceSlot(Int aiSlot, ObjectReference akAnchor, Form akBase, Float afFwd, Float afSide, String asTag)
	ObjectReference had = Slots[aiSlot]
	If had != None && !had.IsDeleted()
		L("SKTR|P017|place|tag=" + asTag + " slot=" + aiSlot + " result=kept ref=" + had)
		Return had
	EndIf
	If akAnchor == None || akAnchor.IsDisabled()
		L("SKTR|P017|place|tag=" + asTag + " slot=" + aiSlot + " result=anchor_off")
		Return None
	EndIf
	If AnchorX[aiSlot] != 0.0 || AnchorY[aiSlot] != 0.0 || AnchorZ[aiSlot] != 0.0
		Float dx0 = akAnchor.GetPositionX() - AnchorX[aiSlot]
		Float dy0 = akAnchor.GetPositionY() - AnchorY[aiSlot]
		Float dz0 = akAnchor.GetPositionZ() - AnchorZ[aiSlot]
		If Math.Sqrt(dx0 * dx0 + dy0 * dy0 + dz0 * dz0) > ANCHOR_TOLERANCE
			L("SKTR|P017|place|tag=" + asTag + " slot=" + aiSlot + " result=anchor_moved")
			Return None
		EndIf
	Else
		AnchorX[aiSlot] = akAnchor.GetPositionX()
		AnchorY[aiSlot] = akAnchor.GetPositionY()
		AnchorZ[aiSlot] = akAnchor.GetPositionZ()
	EndIf
	Float a = akAnchor.GetAngleZ()
	Float dx = afFwd * Math.Sin(a) + afSide * Math.Cos(a)
	Float dy = afFwd * Math.Cos(a) - afSide * Math.Sin(a)
	ObjectReference placed = akAnchor.PlaceAtMe(akBase, 1, True, True, False)
	If placed == None
		L("SKTR|P017|place|tag=" + asTag + " slot=" + aiSlot + " result=none")
		Return None
	EndIf
	placed.MoveTo(akAnchor, dx, dy, 0.0, True)
	placed.Enable()
	Slots[aiSlot] = placed
	SlotX[aiSlot] = placed.GetPositionX()
	SlotY[aiSlot] = placed.GetPositionY()
	SlotZ[aiSlot] = placed.GetPositionZ()
	L("SKTR|P017|place|tag=" + asTag + " slot=" + aiSlot + " result=placed ref=" + placed + " cell=" + placed.GetParentCell())
	Return placed
EndFunction

Int Function CountNear(ObjectReference akAnchor, Form akBase)
	If akAnchor == None || akBase == None
		Return -1
	EndIf
	ObjectReference[] found = akAnchor.FindAllReferencesOfType(akBase, PlaceRadius)
	Return found.Length
EndFunction

Function PlaceHQ()
	PlaceSlot(SLOT_HQ, HQBoard, DisplayBase, 0.0, 3.0, "hq")
	PlaceSlot(SLOT_HQ, HQBoard, DisplayBase, 0.0, 3.0, "hq-again")
	L("SKTR|P017|placecount|tag=hq count=" + CountNear(HQBoard, DisplayBase))
	HQBoard.PlaceAtMe(ProbeBase, 1, False, False, False)
	ReportProbe("hq", "placed", HQBoard)
EndFunction

Function PlaceKey()
	ObjectReference disp = PlaceSlot(SLOT_KEYDISPLAY, KeyAnchor, DisplayBase, 1.5, 0.0, "key")
	PlaceSlot(SLOT_KEYDISPLAY, KeyAnchor, DisplayBase, 1.5, 0.0, "key-again")
	L("SKTR|P017|placecount|tag=key count=" + CountNear(KeyAnchor, DisplayBase))
	If disp != None
		ObjectReference left = PlaceSlot(SLOT_BTNLEFT, disp, ButtonBase, 0.3, -1.2, "btnleft")
		ObjectReference right = PlaceSlot(SLOT_BTNRIGHT, disp, ButtonBase, 0.3, 1.2, "btnright")
		If left != None
			left.SetLinkedRef(disp)
			RegisterForRemoteEvent(left, "OnActivate")
		EndIf
		If right != None
			right.SetLinkedRef(disp)
			RegisterForRemoteEvent(right, "OnActivate")
		EndIf
		disp.AddItem(Poster, 1, True)
		disp.AddItem(PosterDone, 1, True)
		disp.AddItem(Poster, 1, True)
		L("SKTR|P017|keydisplay|items=" + disp.GetItemCount(None) + " left=" + (left != None) + " right=" + (right != None))
		Shot(disp, 2.5, "key_before", 180.0)
		Cycle(SLOT_BTNRIGHT, "s1")
		Cycle(SLOT_BTNLEFT, "s1")
		Shot(disp, 2.5, "key_after", 180.0)
	EndIf
	KeyAnchor.Disable()
	Utility.Wait(1.0)
	PlaceSlot(SLOT_OFFTEST, KeyAnchor, DisplayBase, -1.5, 0.0, "anchoroff")
	KeyAnchor.Enable()
	L("SKTR|P017|anchoroff|slot=" + Slots[SLOT_OFFTEST] + " anchorenabled=" + !KeyAnchor.IsDisabled())
	KeyAnchor.PlaceAtMe(ProbeBase, 1, False, False, False)
	ReportProbe("key", "placed", KeyAnchor)
EndFunction

Function Cycle(Int aiSlot, String asWhen)
	ObjectReference b = Slots[aiSlot]
	Int before = CycleCount
	If b != None
		b.Activate(Game.GetPlayer())
		Utility.Wait(1.5)
	EndIf
	L("SKTR|P017|cyclecheck|when=" + asWhen + " slot=" + aiSlot + " button=" + b + " fired=" + (CycleCount - before))
EndFunction

Event ObjectReference.OnActivate(ObjectReference akSender, ObjectReference akActionRef)
	ObjectReference disp = akSender.GetLinkedRef()
	Int dir = 1
	String side = "right"
	If akSender == Slots[SLOT_BTNLEFT]
		dir = -1
		side = "left"
	EndIf
	If disp != None
		disp.RotateCarouselDisplayCase(dir)
	EndIf
	CycleCount += 1
	L("SKTR|P017|cycle|button=" + side + " linked=" + (disp != None) + " samedisplay=" + (disp == Slots[SLOT_KEYDISPLAY]) + " n=" + CycleCount)
EndEvent

Function CheckSlots(String asWhen)
	Int i = 0
	While i < SLOT_COUNT
		ObjectReference r = Slots[i]
		If r == None
			L("SKTR|P017|slot|when=" + asWhen + " slot=" + i + " ref=none")
		Else
			Float dx = r.GetPositionX() - SlotX[i]
			Float dy = r.GetPositionY() - SlotY[i]
			Float dz = r.GetPositionZ() - SlotZ[i]
			String linked = "na"
			If i == SLOT_BTNLEFT || i == SLOT_BTNRIGHT
				linked = "" + (r.GetLinkedRef() == Slots[SLOT_KEYDISPLAY] && r.GetLinkedRef() != None)
			EndIf
			ObjectReference anchor = KeyAnchor
			If i == SLOT_HQ
				anchor = HQBoard
			EndIf
			L("SKTR|P017|slot|when=" + asWhen + " slot=" + i + " ref=" + r + " deleted=" + r.IsDeleted() + " disabled=" + r.IsDisabled() + " samecell=" + (r.GetParentCell() == anchor.GetParentCell()) + " moved=" + Math.Sqrt(dx * dx + dy * dy + dz * dz) + " linked=" + linked + " items=" + r.GetItemCount(None))
		EndIf
		i += 1
	EndWhile
	L("SKTR|P017|placecount|tag=" + asWhen + " hq=" + CountNear(HQBoard, DisplayBase) + " key=" + CountNear(KeyAnchor, DisplayBase) + " buttons=" + CountNear(KeyAnchor, ButtonBase))
EndFunction

Function ReportProbe(String asCell, String asWhen, ObjectReference akAnchor)
	L("SKTR|P017|probe|cell=" + asCell + " when=" + asWhen + " count=" + CountNear(akAnchor, ProbeBase) + " loaded=" + akAnchor.Is3DLoaded())
EndFunction

Function MovePlayer(ObjectReference akTo, Float afFwd, Float afSide, String asTag)
	Actor player = Game.GetPlayer()
	Float a = akTo.GetAngleZ()
	player.MoveTo(akTo, afFwd * Math.Sin(a) + afSide * Math.Cos(a), afFwd * Math.Cos(a) - afSide * Math.Sin(a), 0.0, True)
	L("SKTR|P017|move|to=" + asTag)
	WaitReady()
EndFunction

Function SkipDays(Float afDays, String asTag)
	Float t0 = Utility.GetCurrentGameTime()
	String route = "gdp"
	GlobalVariable gdp = Game.GetFormFromFile(GameDaysPassedId, "Starfield.esm") as GlobalVariable
	If gdp != None
		gdp.SetValue(gdp.GetValue() + afDays)
		Utility.Wait(0.5)
	EndIf
	If Utility.GetCurrentGameTime() - t0 < afDays * 0.9
		route = "passtime"
		Game.PassTime((afDays * 24.0) as Int)
		Utility.Wait(1.0)
	EndIf
	L("SKTR|P017|skip|tag=" + asTag + " want=" + afDays + " moved=" + (Utility.GetCurrentGameTime() - t0) + " route=" + route)
EndFunction
