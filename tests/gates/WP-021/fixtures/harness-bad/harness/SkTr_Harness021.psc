ScriptName SkTr_Harness021 extends Quest
{Dev-only test driver for WP-021, Gate G-15 (plugin removal behaviour; leaf-wp-021.2). Never shipped: it lives in
tests/gates/WP-021/bor/harness/, not scripts/Source/, so tools/build.ps1 never compiles or packs it; its quest is in
the dev-only plugin SkTr_Harness021.esm (records generator, config in this folder) that only the WP-021 runs enable.

It must keep running after Skip Tracer is removed, so it uses vanilla script types only: it reaches SkipTracer.esm and
the stand-in plugin SkTr_Proto_WP021.esm through Game.GetFormFromFile (as Quest, GlobalVariable, ReferenceAlias) and
never names a SkTr script type; its compile imports only this folder and the vanilla sources (wp021_runs.py compile),
so a SkTr type here would fail the compile. The one non-base vanilla type is SQ_PlayerShipScript (GiveShip).

Each session runs one Mode, a Const property: its value comes from the plugin variant, not the save, so the driver
(wp021_runs.py) swaps the plugin file between sessions while the harness plugin stays in the list.
  MAKE        coc start, everything on: give the home ship, start the stand-in encounter, let it run HoldSeconds,
              record the spawned actors' FormIDs, save SaveName.
  MAKE_CLEAN  as MAKE, then ask the stand-in to stand down (the cleanup routine run first), check it, save SaveName.
  KEEP        load the MAKE save with everything on (the control): the encounter is still live; hold HoldSeconds.
  REMOVED     load a save with SkipTracer.esm and the stand-in removed: check both are gone, record what is left of
              the spawned actors, then a heartbeat every HeartbeatSeconds for HoldSeconds (the 30-minute stability
              record), record the actors again, save SaveName (the save after removal).
  RELOAD      load the save after removal, still without Skip Tracer: the same checks and a short hold.
Lines go to the user log LogName (Debug.TraceUser) and to the Papyrus log:
  SKTR|H021|START session=<id> mode=<mode> when=<start|load> made_by=<id> save=<name> method=<m>
  SKTR|H021|<item>|PASS <detail> or SKTR|H021|<item>|FAIL <detail>
  SKTR|H021|REC|<what>|<key=value ...>          recorded facts (not pass/fail)
  SKTR|H021|hb|n=<k> t=<seconds since the hold began> gap=<seconds since the last beat> gt=<game days> cell=<cell>
  SKTR|DONE|H021|mode=<mode> when=<when> pass=<n> fail=<n>
then the game quits itself (Debug.QuitGame, proven in WP-205 P2). Console commands are not available here
(Debug.ExecuteConsole does nothing in retail, WP-205 P2c): the start command (coc or load) is in the startup bat.
A save keeps the running stack (WP-005): a load resumes the run that made the save; that run reads SessionId again
after each wait and ends quietly when it is not its own (Stale).}

Int Property CoreFormId Auto Const
{local FormID of SkTr_Core in CorePlugin (plugin/records/formids.lock.json)}
String Property CorePlugin = "SkipTracer.esm" Auto Const
Int Property CoreQuestCount = 11 Auto Const
{the section 2.10 quests hold the local IDs CoreFormId .. CoreFormId + CoreQuestCount - 1 (checked against the lock)}
Bool Property GiveHomeShip = False Auto Const
{True for the coc-start sessions (MAKE, MAKE_CLEAN): a coc start skips MQ101, so the player has no home ship and
SkTr_Core waits for one (MASTER-PLAN 2.10); the harness gives the vanilla Frontier as WP-005's harness does}
Float Property HeartbeatSeconds = 30.0 Auto Const
Float Property HoldSeconds = 60.0 Auto Const
{MAKE, MAKE_CLEAN: seconds the encounter runs before the save; KEEP, REMOVED, RELOAD: the heartbeat hold}
Int Property HomeShipQuestId Auto Const
{local FormID of the vanilla quest SQ_PlayerShip in Starfield.esm: QUST 000174A2 (decimal 95394), as WP-005}
String Property LogName = "SkTr_Harness021" Auto Const
String Property Mode = "MAKE" Auto Const
{MAKE | MAKE_CLEAN | KEEP | REMOVED | RELOAD}
Int Property ProtoAliasOwnId = 0 Auto Const
{alias ID of the own-base slot in the stand-in's slot quest ProtoOwnQuestId (b11: alias 1 of the encounter quest was
not reachable through GetAlias, so the own-base actor sits in alias 0 of its own quest)}
Int Property ProtoAliasVanillaId = 0 Auto Const
Int Property ProtoCmdId Auto Const
{local FormID of SkTr_Proto021_G_Cmd: the harness sets it to 1 to ask the stand-in to stand down}
String Property ProtoPlugin = "SkTr_Proto_WP021.esm" Auto Const
Int Property ProtoOwnQuestId Auto Const
{local FormID of SkTr_Proto021_Slot, the stand-in quest whose alias ProtoAliasOwnId holds the own-base actor}
Int Property ProtoQuestId Auto Const
{local FormID of SkTr_Proto021_Enc, the stand-in encounter quest}
Int Property ProtoStateId Auto Const
{local FormID of SkTr_Proto021_G_State: 0 idle, 1 live, 2 stood down, -1 setup failed, -2 stand-down incomplete}
Float Property ReadyTimeout = 300.0 Auto Const
String Property SaveMethod = "byname" Auto Const
{byname: Game.RequestSaveByName(SaveName) (DebugOnly: this script is compiled without -release; proven to write the
named save in the WP-005 runs); request: Game.RequestSave() (the driver then takes the newest save)}
String Property SaveName = "" Auto Const
{empty: no save}
String Property SessionId = "" Auto Const
Float Property StandDownTimeout = 120.0 Auto Const

Int Property TIMER_HB = 21 AutoReadOnly
Int Property STATE_LIVE = 1 AutoReadOnly
Int Property STATE_STOOD_DOWN = 2 AutoReadOnly

; kept in the save, so a later session knows what the MAKE session spawned (FormIDs as Int: holding the refs in script
; variables would make them persistent and change what the removal leaves behind)
Int iVanillaActorId = 0
Int iOwnActorId = 0
String sMadeBy = ""

Int passCount = 0
Int failCount = 0
Bool bRunning = False
String sWhen = ""
String sHbSession = ""
Int iBeats = 0
Float fHoldStart = 0.0
Float fLastBeat = 0.0
Float fMaxGap = 0.0

; ---------------------------------------------------------------- log

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Harness021 " + s)
EndFunction

Function Check(String asItem, Bool abOk, String asDetail = "")
	If abOk
		passCount += 1
		Line("SKTR|H021|" + asItem + "|PASS " + asDetail)
	Else
		failCount += 1
		Line("SKTR|H021|" + asItem + "|FAIL " + asDetail)
	EndIf
EndFunction

Function Rec(String asWhat, String asDetail)
	Line("SKTR|H021|REC|" + asWhat + "|" + asDetail)
EndFunction

; ---------------------------------------------------------------- entry

Event OnQuestInit()
    SkTr:CoreQuest planted = None
    Debug.Notification("planted")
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
	sWhen = asWhen
	passCount = 0
	failCount = 0
	Line("SKTR|H021|START session=" + sid + " mode=" + Mode + " when=" + asWhen + " made_by=" + sMadeBy + " save=" + SaveName + " method=" + SaveMethod)
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	If Stale(sid)
		Return
	EndIf
	Check("3d", p.Is3DLoaded(), "waited=" + waited + " cell=" + p.GetParentCell())
	If Mode == "MAKE" || Mode == "MAKE_CLEAN"
		RunMake(sid)
		If Stale(sid)
			Return
		EndIf
		Finish(sid)
	ElseIf Mode == "KEEP"
		RunKeep()
		StartHold(sid)
	ElseIf Mode == "REMOVED" || Mode == "RELOAD"
		RunRemoved()
		If failCount > 0
			; the plugin is still there (or the load failed): no removal test, no hold, no save
			Line("SKTR|H021|NOTE removal not in effect; no hold and no save")
			Finish(sid)
		Else
			StartHold(sid)
		EndIf
	Else
		Check("mode-known", False, "mode=" + Mode)
		Finish(sid)
	EndIf
EndFunction

; True when this run was resumed from a save in a later session (its session id is not the plugin's now).
Bool Function Stale(String asSid)
	If asSid != SessionId
		Line("SKTR|H021|NOTE run of session " + asSid + " resumed from the save and ended (now " + SessionId + ")")
		Return True
	EndIf
	Return False
EndFunction

; ---------------------------------------------------------------- MAKE and MAKE_CLEAN: a live stand-in encounter, then the save

Function RunMake(String asSid)
	Check("core-present", Game.IsPluginInstalled(CorePlugin), CorePlugin)
	Check("proto-present", Game.IsPluginInstalled(ProtoPlugin), ProtoPlugin)
	Quest core = Game.GetFormFromFile(CoreFormId, CorePlugin) as Quest
	Check("core-form", core != None, "id=" + CoreFormId)
	If GiveHomeShip
		GiveShip()
	EndIf
	Quest enc = Game.GetFormFromFile(ProtoQuestId, ProtoPlugin) as Quest
	Quest slot = Game.GetFormFromFile(ProtoOwnQuestId, ProtoPlugin) as Quest
	GlobalVariable st = Game.GetFormFromFile(ProtoStateId, ProtoPlugin) as GlobalVariable
	GlobalVariable cmd = Game.GetFormFromFile(ProtoCmdId, ProtoPlugin) as GlobalVariable
	Check("proto-forms", enc != None && slot != None && st != None && cmd != None, "quest=" + enc + " slot=" + slot + " state=" + st + " cmd=" + cmd)
	If enc == None || slot == None || st == None || cmd == None || core == None
		Return
	EndIf
	cmd.SetValue(0.0)
	Bool started = enc.Start()
	Check("proto-start", started || enc.IsRunning(), "started=" + started + " running=" + enc.IsRunning())
	; the stand-in waits for SkTr_Core to be ready (it needs the home ship) before it spawns anything
	Float waited = 0.0
	While st.GetValueInt() == 0 && waited < ReadyTimeout
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	If Stale(asSid)
		Return
	EndIf
	Check("core-running", core.IsRunning(), "quest=" + core)
	Check("encounter-live", st.GetValueInt() == STATE_LIVE, "state=" + st.GetValueInt() + " waited=" + waited)
	iVanillaActorId = AliasActorId(enc, ProtoAliasVanillaId)
	iOwnActorId = AliasActorId(slot, ProtoAliasOwnId)
	sMadeBy = asSid
	Check("aliases-filled", iVanillaActorId != 0 && iOwnActorId != 0, "vanilla_id=" + iVanillaActorId + " own_id=" + iOwnActorId)
	RecordActors("live")
	; let the encounter's own timers fire before the save (its heartbeat every 5 s, its game-time timer)
	waited = 0.0
	While waited < HoldSeconds
		Utility.Wait(5.0)
		waited += 5.0
		If Stale(asSid)
			Return
		EndIf
	EndWhile
	Rec("pre-save", "state=" + st.GetValueInt() + " enc_running=" + enc.IsRunning() + " core_running=" + core.IsRunning() + " held=" + waited)
	If Mode == "MAKE_CLEAN"
		StandDown(asSid, enc, slot, st, cmd)
	EndIf
EndFunction

; The cleanup routine run first (MAKE_CLEAN): ask the stand-in to stand down through its command global; it runs the
; merged shutdown path and the stand-in steps (SkTr_Proto021_Enc.StandDown) and reports through its state global.
Function StandDown(String asSid, Quest akEnc, Quest akSlot, GlobalVariable akState, GlobalVariable akCmd)
	akCmd.SetValue(1.0)
	Float waited = 0.0
	While akState.GetValueInt() == STATE_LIVE && waited < StandDownTimeout
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	; the stand-in stops its own quest last; give it a moment
	Float stopWait = 0.0
	While !akEnc.IsStopped() && stopWait < 30.0
		Utility.Wait(1.0)
		stopWait += 1.0
	EndWhile
	If Stale(asSid)
		Return
	EndIf
	Check("cleanup-done", akState.GetValueInt() == STATE_STOOD_DOWN, "state=" + akState.GetValueInt() + " waited=" + waited)
	Check("cleanup-proto-stopped", akEnc.IsStopped() && akSlot.IsStopped(), "running=" + akEnc.IsRunning() + " slot_running=" + akSlot.IsRunning())
	Int stopped = 0
	Int i = 0
	While i < CoreQuestCount
		Quest q = Game.GetFormFromFile(CoreFormId + i, CorePlugin) as Quest
		If q != None && q.IsStopped()
			stopped += 1
		ElseIf q != None
			Rec("still-running", "quest=" + q)
		EndIf
		i += 1
	EndWhile
	Check("cleanup-sktr-quests-stopped", stopped == CoreQuestCount, "stopped=" + stopped + " of=" + CoreQuestCount)
	Check("cleanup-actors-gone", ActorGone(iVanillaActorId) && ActorGone(iOwnActorId), "vanilla_id=" + iVanillaActorId + " own_id=" + iOwnActorId)
	RecordActors("after-cleanup")
EndFunction

Int Function AliasActorId(Quest akEnc, Int aiAliasId)
	ReferenceAlias ra = akEnc.GetAlias(aiAliasId) as ReferenceAlias
	If ra == None
		Return 0
	EndIf
	ObjectReference r = ra.GetReference()
	If r == None
		Return 0
	EndIf
	Return r.GetFormID()
EndFunction

Bool Function ActorGone(Int aiFormId)
	If aiFormId == 0
		Return False
	EndIf
	ObjectReference r = Game.GetForm(aiFormId) as ObjectReference
	Return r == None || r.IsDeleted()
EndFunction

; ---------------------------------------------------------------- KEEP: the control load, everything present

Function RunKeep()
	Check("core-present", Game.IsPluginInstalled(CorePlugin), CorePlugin)
	Check("proto-present", Game.IsPluginInstalled(ProtoPlugin), ProtoPlugin)
	Quest enc = Game.GetFormFromFile(ProtoQuestId, ProtoPlugin) as Quest
	Quest slot = Game.GetFormFromFile(ProtoOwnQuestId, ProtoPlugin) as Quest
	GlobalVariable st = Game.GetFormFromFile(ProtoStateId, ProtoPlugin) as GlobalVariable
	If enc == None || slot == None || st == None
		Check("encounter-still-live", False, "quest=" + enc + " slot=" + slot + " state=" + st)
		Return
	EndIf
	Check("encounter-still-live", enc.IsRunning() && slot.IsRunning() && st.GetValueInt() == STATE_LIVE, "running=" + enc.IsRunning() + " slot_running=" + slot.IsRunning() + " state=" + st.GetValueInt())
	Int v = AliasActorId(enc, ProtoAliasVanillaId)
	Int o = AliasActorId(slot, ProtoAliasOwnId)
	Check("aliases-same", v == iVanillaActorId && o == iOwnActorId && v != 0, "vanilla_id=" + v + " own_id=" + o + " made_by=" + sMadeBy)
	RecordActors("keep")
EndFunction

; ---------------------------------------------------------------- REMOVED and RELOAD: Skip Tracer gone

Function RunRemoved()
	Bool coreIn = Game.IsPluginInstalled(CorePlugin)
	Bool protoIn = Game.IsPluginInstalled(ProtoPlugin)
	Check("core-absent", !coreIn, CorePlugin)
	Check("proto-absent", !protoIn, ProtoPlugin)
	; GetFormFromFile only when the file is loaded, so the harness itself adds no "file not loaded" line to the log
	Bool coreForm = False
	If coreIn
		coreForm = Game.GetFormFromFile(CoreFormId, CorePlugin) != None
	EndIf
	Bool protoForm = False
	If protoIn
		protoForm = Game.GetFormFromFile(ProtoQuestId, ProtoPlugin) != None
	EndIf
	Check("core-form-gone", !coreForm, "id=" + CoreFormId)
	Check("proto-form-gone", !protoForm, "id=" + ProtoQuestId)
	Rec("save", "made_by=" + sMadeBy + " vanilla_id=" + iVanillaActorId + " own_id=" + iOwnActorId)
	RecordActors("load")
EndFunction

; What is left of the two spawned actors: the vanilla-base one (runtime ref of a Starfield.esm NPC) and the one whose
; base is the stand-in plugin's NPC record. Facts only; the gate reads them.
Function RecordActors(String asTag)
	RecordActor(asTag, "vanilla-base", iVanillaActorId)
	RecordActor(asTag, "own-base", iOwnActorId)
EndFunction

Function RecordActor(String asTag, String asRole, Int aiFormId)
	If aiFormId == 0
		Rec("actor", "tag=" + asTag + " role=" + asRole + " id=0 known=0")
		Return
	EndIf
	Form f = Game.GetForm(aiFormId)
	ObjectReference r = f as ObjectReference
	If r == None
		Rec("actor", "tag=" + asTag + " role=" + asRole + " id=" + aiFormId + " known=1 exists=0")
		Return
	EndIf
	Actor a = r as Actor
	Bool dead = False
	If a != None
		dead = a.IsDead()
	EndIf
	Rec("actor", "tag=" + asTag + " role=" + asRole + " id=" + aiFormId + " known=1 exists=1 ref=" + r + " deleted=" + r.IsDeleted() + " disabled=" + r.IsDisabled() + " loaded3d=" + r.Is3DLoaded() + " dead=" + dead + " cell=" + r.GetParentCell() + " base=" + r.GetBaseObject())
EndFunction

; ---------------------------------------------------------------- the hold: heartbeat on a timer (never a Wait loop)

Function StartHold(String asSid)
	sHbSession = asSid
	iBeats = 0
	fHoldStart = Utility.GetCurrentRealTime()
	fLastBeat = fHoldStart
	fMaxGap = 0.0
	Line("SKTR|H021|hold|BEGIN seconds=" + HoldSeconds + " every=" + HeartbeatSeconds)
	StartTimer(HeartbeatSeconds, TIMER_HB)
EndFunction

Event OnTimer(Int aiTimerID)
	If aiTimerID != TIMER_HB
		Return
	EndIf
	If sHbSession != SessionId
		; a heartbeat timer of another session came back from a save: drop it (the hold never saves while it runs)
		Line("SKTR|H021|NOTE heartbeat of session " + sHbSession + " dropped (now " + SessionId + ")")
		Return
	EndIf
	Float now = Utility.GetCurrentRealTime()
	Float gap = now - fLastBeat
	Float t = now - fHoldStart
	If gap > fMaxGap
		fMaxGap = gap
	EndIf
	fLastBeat = now
	iBeats += 1
	Line("SKTR|H021|hb|n=" + iBeats + " t=" + t + " gap=" + gap + " gt=" + Utility.GetCurrentGameTime() + " cell=" + Game.GetPlayer().GetParentCell())
	If t >= HoldSeconds
		Check("hold-complete", True, "beats=" + iBeats + " seconds=" + t + " maxgap=" + fMaxGap)
		If Mode == "REMOVED"
			RecordActors("after-hold")
		EndIf
		Finish(sHbSession)
	Else
		StartTimer(HeartbeatSeconds, TIMER_HB)
	EndIf
EndEvent

; ---------------------------------------------------------------- end of a session

Function Finish(String asSid)
	If SaveName != "" && failCount == 0
		DoSave()
		If Stale(asSid)
			Return
		EndIf
	ElseIf SaveName != ""
		Line("SKTR|H021|NOTE no save: every check above must pass first")
	EndIf
	Line("SKTR|DONE|H021|mode=" + Mode + " when=" + sWhen + " pass=" + passCount + " fail=" + failCount)
	Utility.Wait(3.0)
	If Stale(asSid)
		Return
	EndIf
	Debug.QuitGame()
EndFunction

Function DoSave()
	If SaveMethod == "request"
		Game.RequestSave()
	Else
		Game.RequestSaveByName(SaveName)
	EndIf
	Utility.Wait(8.0)
	Line("SKTR|H021|NOTE save requested name=" + SaveName + " method=" + SaveMethod)
EndFunction

; ---------------------------------------------------------------- home ship (coc starts), as WP-005's harness

; Give the player a home ship on a coc start, the way the game itself does it. PROVEN in the WP-005 bor run of
; 2026-12-10 (tests/gates/WP-005/evidence/sessions/vanilla/SkTr_Harness005.user.log: homeship-given|PASS). Vanilla
; sources (rux616/modding-sf1-scripts-vanilla, tag Starfield-v1.16.244.0-23518663, Source/): MQ101Script.psc:144-145
; (SQ_PlayerShip.ResetHomeShip(FrontierShipREF)), SQ_PlayerShipScript.psc:455-469 (ResetHomeShip), 148 and 154 (the
; autofill properties Frontier_ModularREF and NewAtlantisShipLandingMarker), 1244-1249 (debugMovePlayerShip);
; excerpt with blob hashes: tests/gates/WP-005/vanilla-homeship-excerpt.md. DebugCreateHomeShipLanded is not called:
; it can open a Debug.MessageBox (SQ_PlayerShipScript.psc:1167) that would stall an unattended run.
Function GiveShip()
	If Game.GetPlayerHomeSpaceShip() != None
		Check("homeship-given", True, "already ship=" + Game.GetPlayerHomeSpaceShip())
		Return
	EndIf
	SQ_PlayerShipScript sq = Game.GetFormFromFile(HomeShipQuestId, "Starfield.esm") as SQ_PlayerShipScript
	Check("homeship-quest", sq != None, "id=" + HomeShipQuestId)
	If sq == None
		Check("homeship-given", False, "no SQ_PlayerShip")
		Return
	EndIf
	Float waited = 0.0
	While !sq.IsRunning() && waited < 60.0
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	SpaceshipReference frontier = sq.Frontier_ModularREF as SpaceshipReference
	ObjectReference marker = sq.NewAtlantisShipLandingMarker
	If frontier == None
		Check("homeship-given", False, "Frontier_ModularREF is None")
		Return
	EndIf
	sq.ResetHomeShip(frontier)
	Bool ok = WaitHomeShip(frontier, 20.0)
	If !ok && marker != None
		sq.debugMovePlayerShip(frontier, marker)
		sq.ResetHomeShip(frontier)
		ok = WaitHomeShip(frontier, 20.0)
	ElseIf ok && marker != None
		sq.debugMovePlayerShip(frontier, marker)
		Utility.Wait(5.0)
	EndIf
	Check("homeship-given", ok, "ship=" + Game.GetPlayerHomeSpaceShip())
EndFunction

Bool Function WaitHomeShip(SpaceshipReference akShip, Float afSeconds)
	Float waited = 0.0
	While Game.GetPlayerHomeSpaceShip() != akShip && waited < afSeconds
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	Return Game.GetPlayerHomeSpaceShip() == akShip
EndFunction
