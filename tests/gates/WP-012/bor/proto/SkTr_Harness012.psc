ScriptName SkTr_Harness012 extends Quest
{WP-012 harness (dev only, leaf-wp-012.2): persistence of runtime changes on parked hunters (G-11), names (G-06),
text tokens (G-27), alias fill on parked hunters, the guarded death counter, array caps, Reset().
Each session is one variant of SkTr_Proto_WP012.esm (tests/gates/WP-012/bor/wp012_runs.py writes Mode, SessionId,
SaveName and HoldSeconds into the plugin copy: a console "set" after "coc" does not reach scripts).
Lines go to the user log LogName (Debug.TraceUser) and the Papyrus log, all starting SKTR|H012|; the last line is
SKTR|DONE|H012|session=<id> mode=<mode> ...; then the game quits itself (Debug.QuitGame). A "shot" line asks the
runner to capture the game window (tools/pc/sktr_shot.py --window) during the wait after it.
A save keeps the running stack: a load resumes the run that made the save, so every run compares its session id
after each wait (Stale) and stops when a later session loaded its save.
Vanilla API (READ from the vanilla sources tools/papyrus-check/.cache/vanilla/Scripts/Source): Actor.SetOutfit,
CopyAppearance(Actor), ChangeHeadPart, SetCombatStyle, ObjectReference.SetOverrideName(Message), AddKeyword,
AddTextReplacementData/Value, Reset(ObjectReference), Game.PassTime(int hours), Game.RequestSaveByName (DebugOnly:
compiled without -release). No readback exists for combat style, outfit, head parts or override names: those are
screenshot evidence; AV, keyword, equipped suit, item count, dead and position are read back.}

Struct RowData
	Int Index
	String Label
	Float Weight
	Bool Flag
	Form Who
EndStruct

Actor Property ActA Auto Const
Actor Property ActAdded Auto Const
Actor Property ActB Auto Const
Actor Property ActC Auto Const
Actor Property ActDead Auto Const
Actor Property ActDeadNF Auto Const
Actor Property ActFill Auto Const
Actor Property ActFillNF Auto Const
Actor Property ActMoniker Auto Const
Actor Property ActP Auto Const
Actor Property ActR Auto Const
Actor Property ActRD Auto Const
ActorBase Property AppearanceBase Auto Const
ActorValue Property AVCopy Auto Const
ActorValue Property AVPlain Auto Const
GlobalVariable Property Band Auto Const
CombatStyle Property CombatStyleA Auto Const
GlobalVariable Property GameDays Auto Const
ActorBase Property GruntBase Auto Const
ObjectReference Property HoldMarker Auto Const
Float Property HoldSeconds = 0.0 Auto Const
Keyword Property KWMark Auto Const
String Property LogName = "SkTr_Harness012" Auto Const
Form Property Marker Auto Const
String Property Mode = "" Auto Const
Message Property MsgNotice Auto Const
Message Property MsgPlain Auto Const
Message Property MsgToken Auto Const
Outfit Property OutfitSuit Auto Const
Int Property PassHours = 744 Auto Const
Quest Property QFillDead Auto Const
Quest Property QFillDeadNF Auto Const
Quest Property QFillNF Auto Const
Quest Property QFillSGE Auto Const
Quest Property QNames Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
RowData[] Property Rows Auto Const
String Property SaveName = "" Auto Const
HeadPart Property Scar Auto Const
String Property SessionId = "" Auto Const
Book Property Slate Auto Const
ObjectReference Property SlateRef Auto Const
Armor Property SuitArmor Auto Const
ObjectReference Property TermRef Auto Const
Topic Property TopicLine Auto Const

Int Property KILL_ROUNDS = 5 AutoReadOnly
Int Property KILL_PER_ROUND = 20 AutoReadOnly

Guard CountGuard ProtectsFunctionLogic

Int iGuarded = 0
Int iRaw = 0
Int passCount = 0
Int failCount = 0
Bool bRunning = False
ObjectReference returnMarker = None

; ---------------------------------------------------------------- log

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Harness012 " + s)
EndFunction

Function Check(String asItem, Bool abOk, String asDetail = "")
	If abOk
		passCount += 1
		Line("SKTR|H012|" + asItem + "|PASS " + asDetail)
	Else
		failCount += 1
		Line("SKTR|H012|" + asItem + "|FAIL " + asDetail)
	EndIf
EndFunction

Function Rec(String asWhat, String asDetail)
	Line("SKTR|H012" + asWhat + asDetail)
EndFunction

; The game logs a whole string in the case it first met anywhere ("apply" may print as Apply), and the checkers
; compare case: values they read are parts of longer literals ("tag=...", "|REC|...|"), never a bare word (b22, bor).
String Function SessionField(String asSid)
	If asSid == "apply"
		Return "session=apply"
	ElseIf asSid == "reload"
		Return "session=reload"
	ElseIf asSid == "aged"
		Return "session=aged"
	ElseIf asSid == "aliasv2"
		Return "session=aliasv2"
	ElseIf asSid == "eyes"
		Return "session=eyes"
	EndIf
	Return "session=" + asSid
EndFunction

; the runner captures the game window while this waits (tools/pc/sktr_shot.py --window Starfield.exe)
Function Shot(String asName)
	Line("SKTR|H012|shot|" + asName)
	Utility.Wait(6.0)
EndFunction

; ---------------------------------------------------------------- entry

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame")
	Run("start")
EndEvent

Event Actor.OnPlayerLoadGame(Actor akSender)
	Debug.OpenUserLog(LogName)
	bRunning = False ; a new session: the flag in the save belongs to the run that made it
	Run("load")
EndEvent

Function Run(String asWhen)
	If bRunning
		Return
	EndIf
	bRunning = True
	String sid = SessionId
	passCount = 0
	failCount = 0
	Line("SKTR|H012|START session=" + sid + " mode=" + Mode + " when=" + asWhen + " save=" + SaveName)
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Utility.Wait(5.0)
	If Stale(sid)
		Return
	EndIf
	Check("3d", p.Is3DLoaded(), "waited=" + waited)
	If Mode == "APPLY"
		RunApply(sid)
	ElseIf Mode == "RELOAD"
		RunReload(sid)
	ElseIf Mode == "AGED"
		RunAged(sid)
	ElseIf Mode == "ALIASV2"
		RunAliasV2()
	ElseIf Mode == "EYES"
		RunEyes(sid)
	Else
		Check("mode-known", False, "mode=" + Mode)
	EndIf
	If Stale(sid)
		Return
	EndIf
	Finish(sid)
EndFunction

Bool Function Stale(String asSid)
	If asSid != SessionId
		Line("SKTR|H012|NOTE run of session " + asSid + " resumed from the save and ended (now " + SessionId + ")")
		Return True
	EndIf
	Return False
EndFunction

Function Finish(String asSid)
	If SaveName != ""
		Game.RequestSaveByName(SaveName)
		Utility.Wait(8.0)
		If Stale(asSid)
			Return
		EndIf
		Line("SKTR|H012|NOTE save requested name=" + SaveName)
	EndIf
	Line("SKTR|DONE|H012|" + SessionField(asSid) + " mode=" + Mode + " pass=" + passCount + " fail=" + failCount)
	Utility.Wait(3.0)
	If Stale(asSid)
		Return
	EndIf
	Debug.QuitGame()
EndFunction

; ---------------------------------------------------------------- helpers
; Distances are metres (WP-006 handbook note; before b22 they were 70 times too large).

Function BringFront(Actor akActor, Float afDist, Float afSide = 0.0)
	akActor.MoveTo(Game.GetPlayer(), afSide, afDist, 0.0, False, True)
	akActor.Enable()
	Float waited = 0.0
	While !akActor.Is3DLoaded() && waited < 20.0
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
EndFunction

Function Park(Actor akActor)
	akActor.MoveTo(HoldMarker, 0.0, 0.0, 0.0, False)
	akActor.Disable()
EndFunction

Function Read(String asTag, String asWho, Actor akActor)
	Rec("|REC|read|", asTag + asWho + " av_plain=" + akActor.GetValue(AVPlain) + " av_copy=" + akActor.GetValue(AVCopy) + " kw=" + akActor.HasKeyword(KWMark) + " suit=" + akActor.IsEquipped(SuitArmor) + " slates=" + akActor.GetItemCount(Slate) + " dead=" + akActor.IsDead() + " disabled=" + akActor.IsDisabled() + " dist_hold=" + (akActor.GetDistance(HoldMarker) as Int) + " loaded=" + akActor.Is3DLoaded())
EndFunction

Function Fill(String asTag, Quest akQuest, Int aiAlias, Actor akWant)
	Float waited = 0.0
	While !akQuest.IsRunning() && waited < 10.0
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	ReferenceAlias ra = akQuest.GetAlias(aiAlias) as ReferenceAlias
	ObjectReference got = None
	If ra
		got = ra.GetReference()
	EndIf
	Rec("|REC|fill|", asTag + " running=" + akQuest.IsRunning() + " alias=" + aiAlias + " has_alias=" + (ra != None) + " filled=" + (got != None) + " match=" + (got == akWant as ObjectReference) + " dead=" + akWant.IsDead())
EndFunction

; the player visits the holding cell (its detach time starts) and comes back
Function VisitHold(String asTag, String asShot)
	Actor p = Game.GetPlayer()
	If returnMarker == None
		returnMarker = p.PlaceAtMe(Marker, 1, True, False, False)
	Else
		returnMarker.MoveTo(p)
	EndIf
	p.MoveTo(HoldMarker)
	Utility.Wait(8.0)
	Rec("|REC|visit|", asTag + " cell=" + p.GetParentCell() + " hold_cell=" + HoldMarker.GetParentCell() + " in_hold=" + (p.GetParentCell() == HoldMarker.GetParentCell()))
	Read(asTag + "-in-hold", " who=A", ActA)
	Read(asTag + "-in-hold", " who=B", ActB)
	Shot(asShot)
	p.MoveTo(returnMarker)
	Utility.Wait(8.0)
EndFunction

; ---------------------------------------------------------------- APPLY (coc start; saves SaveName)

Function RunApply(String asSid)
	Arrays()
	Fill("tag=sge-flags", QFillSGE, 0, ActFill)
	Fill("tag=sge-noflags", QFillNF, 0, ActFillNF)
	ActDead.Kill()
	ActDeadNF.Kill()
	Utility.Wait(1.0)
	QFillDead.Start()
	QFillDeadNF.Start()
	Fill("tag=dead-flags", QFillDead, 0, ActDead)
	Fill("tag=dead-noflags", QFillDeadNF, 0, ActDeadNF)
	If Stale(asSid)
		Return
	EndIf
	KillRounds(asSid)
	If Stale(asSid)
		Return
	EndIf
	; G-11: every runtime change on hunter A, in front of the player, then parked
	BringFront(ActA, 1.8)
	Read("tag=apply-before", " who=A", ActA)
	ActA.SetValue(AVPlain, 7.0)
	ActA.SetValue(AVCopy, 11.0)
	ActA.AddKeyword(KWMark)
	ActA.SetOutfit(OutfitSuit)
	ActA.SetOutfit(OutfitSuit, True)
	Actor src = Game.GetPlayer().PlaceActorAtMe(AppearanceBase)
	src.MoveTo(Game.GetPlayer(), 1.5, 1.5, 0.0, False, True)
	Float waited = 0.0
	While !src.Is3DLoaded() && waited < 20.0
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	ActA.CopyAppearance(src)
	src.Disable()
	src.Delete()
	src = None
	ActA.ChangeHeadPart(Scar)
	ActA.SetCombatStyle(CombatStyleA)
	ActA.AddItem(Slate, 3, True)
	ActA.SetOverrideName(MsgToken)
	ActP.SetOverrideName(MsgPlain)
	Utility.Wait(3.0)
	Read("tag=apply-after", " who=A", ActA)
	Shot("name=apply-front-A")
	Park(ActA)
	; hunter B: killed in front of the player, then parked dead
	BringFront(ActB, 1.8)
	ActB.Kill()
	Utility.Wait(3.0)
	Read("tag=apply-killed", " who=B", ActB)
	Park(ActB)
	If Stale(asSid)
		Return
	EndIf
	ResetProbe()
	VisitHold("tag=apply", "name=apply-in-hold")
	Read("tag=apply-parked", " who=A", ActA)
	Read("tag=apply-parked", " who=B", ActB)
	Rec("|REC|days|", "tag=apply game_days=" + GameDays.GetValue())
EndFunction

Function Arrays()
	Int[] sizes = new Int[6]
	sizes[0] = 64
	sizes[1] = 128
	sizes[2] = 129
	sizes[3] = 256
	sizes[4] = 1000
	sizes[5] = 0
	Int i = 0
	While i < sizes.Length
		Int n = sizes[i]
		Int[] a = new Int[n]
		If a == None
			Rec("|REC|array-new|", "n=" + n + " none=True len=0")
		ElseIf a.Length > 0
			a[a.Length - 1] = 7
			Rec("|REC|array-new|", "n=" + n + " none=False len=" + a.Length + " last=" + a[a.Length - 1])
		Else
			Rec("|REC|array-new|", "n=" + n + " none=False len=0")
		EndIf
		i += 1
	EndWhile
	Int[] b = new Int[0]
	i = 0
	While i < 300
		b.Add(i)
		i += 1
	EndWhile
	Rec("|REC|array-add|", "adds=300 len=" + b.Length + " last=" + b[b.Length - 1])
	Int nRows = 0
	If Rows
		nRows = Rows.Length
	EndIf
	Rec("|REC|struct-array|", "rows=" + nRows)
	If nRows > 0
		RowData r0 = Rows[0]
		RowData rl = Rows[nRows - 1]
		Rec("|REC|struct-row|", "at=first index=" + r0.Index + " label=" + r0.Label + " weight=" + r0.Weight + " flag=" + r0.Flag + " who_set=" + (r0.Who != None))
		Rec("|REC|struct-row|", "at=last index=" + rl.Index + " label=" + rl.Label + " weight=" + rl.Weight + " flag=" + rl.Flag + " who_set=" + (rl.Who != None))
	EndIf
	Bool added = Game.GetPlayer().AddSpell(None, False)
	Rec("|REC|addspell|", "called=True returned=" + added)
EndFunction

; ---------------------------------------------------------------- deaths in one burst (guarded counter)

Event Actor.OnDeath(Actor akSender, ObjectReference akKiller)
	LockGuard CountGuard
		iGuarded += 1
	EndLockGuard
	Int r = iRaw
	Utility.Wait(0.05) ; widens the read-modify-write window of the unguarded counter (the control)
	iRaw = r + 1
EndEvent

Function KillRounds(String asSid)
	Int round = 1
	While round <= KILL_ROUNDS
		If Stale(asSid)
			Return
		EndIf
		KillRound(round)
		round += 1
	EndWhile
EndFunction

Function KillRound(Int aiRound)
	Actor p = Game.GetPlayer()
	Actor[] spawned = new Actor[20]
	Int i = 0
	While i < KILL_PER_ROUND
		Actor g = p.PlaceActorAtMe(GruntBase)
		g.MoveTo(p, (i % 5) * 0.8 - 1.6, 4.0 + (i / 5) * 0.8, 0.0, False, True)
		RegisterForRemoteEvent(g, "OnDeath")
		spawned[i] = g
		i += 1
	EndWhile
	Float waited = 0.0
	Int loaded = 0
	While loaded < KILL_PER_ROUND && waited < 20.0
		loaded = 0
		i = 0
		While i < KILL_PER_ROUND
			If spawned[i].Is3DLoaded()
				loaded += 1
			EndIf
			i += 1
		EndWhile
		If loaded < KILL_PER_ROUND
			Utility.Wait(0.5)
			waited += 0.5
		EndIf
	EndWhile
	iGuarded = 0
	iRaw = 0
	Var[] args = new Var[1]
	i = 0
	While i < KILL_PER_ROUND
		spawned[i].CallFunctionNoWait("Kill", args) ; all twenty queued at once: the deaths land together
		i += 1
	EndWhile
	waited = 0.0
	While iGuarded < KILL_PER_ROUND && waited < 30.0
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Utility.Wait(2.0)
	Int dead = 0
	i = 0
	While i < KILL_PER_ROUND
		If spawned[i].IsDead()
			dead += 1
		EndIf
		UnregisterForRemoteEvent(spawned[i], "OnDeath")
		spawned[i].Disable()
		spawned[i].Delete()
		spawned[i] = None
		i += 1
	EndWhile
	Rec("|REC|kill|", "round=" + aiRound + " spawned=" + KILL_PER_ROUND + " loaded=" + loaded + " dead=" + dead + " guarded=" + iGuarded + " raw=" + iRaw + " waited=" + waited)
EndFunction

; ---------------------------------------------------------------- Reset() (P-23)

Function ResetProbe()
	Float x0 = ActR.GetPositionX()
	Float y0 = ActR.GetPositionY()
	BringFront(ActR, 2.5, -1.2)
	ActR.SetValue(AVPlain, 5.0)
	ActR.AddKeyword(KWMark)
	ActR.SetOutfit(OutfitSuit)
	ActR.SetOutfit(OutfitSuit, True)
	ActR.AddItem(Slate, 2, True)
	Utility.Wait(2.0)
	Read("tag=reset-before", " who=R", ActR)
	ActR.Reset()
	Utility.Wait(4.0)
	Read("tag=reset-after", " who=R", ActR)
	Rec("|REC|reset-pos|", "who=R back_home=" + (Math.Abs(ActR.GetPositionX() - x0) < 0.5 && Math.Abs(ActR.GetPositionY() - y0) < 0.5) + " disabled=" + ActR.IsDisabled())
	BringFront(ActRD, 2.5, 1.2)
	ActRD.Kill()
	Utility.Wait(3.0)
	Read("tag=reset-dead-before", " who=RD", ActRD)
	ActRD.Reset()
	Utility.Wait(4.0)
	Read("tag=reset-dead-after", " who=RD", ActRD)
	Park(ActR)
	Park(ActRD)
EndFunction

; ---------------------------------------------------------------- RELOAD (load of the APPLY save; saves the aged save)

Function RunReload(String asSid)
	Read("tag=reload-parked", " who=A", ActA)
	Read("tag=reload-parked", " who=B", ActB)
	BringFront(ActA, 1.8)
	Utility.Wait(3.0)
	Read("tag=reload-front", " who=A", ActA)
	Shot("name=reload-front-A")
	Park(ActA)
	If Stale(asSid)
		Return
	EndIf
	Float d0 = GameDays.GetValue()
	Game.PassTime(PassHours)
	Utility.Wait(5.0)
	Rec("|REC|days|", "tag=reload before=" + d0 + " after=" + GameDays.GetValue() + " passed=" + (GameDays.GetValue() - d0))
	Read("tag=reload-aged-parked", " who=A", ActA)
	Read("tag=reload-aged-parked", " who=B", ActB)
EndFunction

; ---------------------------------------------------------------- AGED (load of the aged save): the holding-cell reset

Function RunAged(String asSid)
	Rec("|REC|days|", "tag=aged game_days=" + GameDays.GetValue())
	Read("tag=aged-parked", " who=A", ActA)
	Read("tag=aged-parked", " who=B", ActB)
	VisitHold("tag=aged", "name=aged-in-hold")
	If Stale(asSid)
		Return
	EndIf
	BringFront(ActA, 1.8, -0.6)
	BringFront(ActB, 1.8, 0.6)
	Utility.Wait(3.0)
	Read("tag=aged-front", " who=A", ActA)
	Read("tag=aged-front", " who=B", ActB)
	Shot("name=aged-front-AB")
EndFunction

; ---------------------------------------------------------------- ALIASV2 (load of the APPLY save with plugin v2)

Function RunAliasV2()
	Fill("tag=v2-old-alias", QFillSGE, 0, ActFill)
	Fill("tag=v2-added-on-load", QFillSGE, 1, ActAdded)
	ReferenceAlias ra = QFillSGE.GetAlias(1) as ReferenceAlias
	If ra
		ra.ForceRefTo(ActAdded)
		Utility.Wait(1.0)
	EndIf
	Fill("tag=v2-added-by-script", QFillSGE, 1, ActAdded)
EndFunction

; ---------------------------------------------------------------- EYES (load of the APPLY save): names and text

Function RunEyes(String asSid)
	Actor[] who = new Actor[4]
	who[0] = ActA
	who[1] = ActP
	who[2] = ActC
	who[3] = ActMoniker
	String[] tag = new String[4]
	tag[0] = "name=hud-A-token"
	tag[1] = "name=hud-P-plain"
	tag[2] = "name=hud-C-control"
	tag[3] = "name=hud-Moniker-source"
	Int i = 0
	While i < 4
		BringFront(who[i], 1.4)
		Utility.Wait(2.0)
		Shot(tag[i])
		Park(who[i])
		If Stale(asSid)
			Return
		EndIf
		i += 1
	EndWhile
	MsgNotice.Show(1234.0)
	Utility.Wait(1.0)
	Shot("name=notice")
	BringFront(ActA, 1.6)
	ActA.Say(TopicLine)
	Utility.Wait(1.0)
	Shot("name=say-subtitle")
	TermRef.AddTextReplacementData("Target", ActA)
	TermRef.AddTextReplacementValue("Owed", 1234.0)
	SlateRef.AddTextReplacementData("Target", ActA)
	SlateRef.AddTextReplacementValue("Owed", 1234.0)
	TermRef.MoveTo(Game.GetPlayer(), -2.2, 1.2, 0.0, False, True)
	SlateRef.MoveTo(Game.GetPlayer(), 1.2, 1.2, 0.4, False, True)
	Rec("|REC|eyes|", "band=" + Band.GetValue() + " term_moved=" + (TermRef.GetDistance(Game.GetPlayer()) < 6.0) + " slate_moved=" + (SlateRef.GetDistance(Game.GetPlayer()) < 6.0))
	; the operator part (docs/parts/WP-012/bor-run.md, part D): HUD, scanner, dialogue, terminal, slate by hand
	Line("SKTR|H012|operator|ready hold=" + HoldSeconds)
	Float held = 0.0
	While held < HoldSeconds
		Utility.Wait(5.0)
		held += 5.0
		If Stale(asSid)
			Return
		EndIf
	EndWhile
	Line("SKTR|H012|operator|end held=" + held)
EndFunction
