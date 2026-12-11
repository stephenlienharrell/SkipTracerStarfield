ScriptName SkTr_Proto021_Enc extends Quest
{Dev-only stand-in for a running Skip Tracer encounter in the WP-021 removal test (Gate G-15; leaf-wp-021.2). Never
shipped: it lives in tests/gates/WP-021/bor/proto/ and its quest SkTr_Proto021_Enc is in the throwaway plugin
SkTr_Proto_WP021.esm (MASTER-PLAN section 1.1 rule 4), removed together with SkipTracer.esm in the test.

Why a stand-in: SkipTracer.esm has no encounter yet (no encounter quest, alias slots or hunter records: WP-045 and
WP-048 build them), so this quest holds what a real encounter would leave in a save, using what the merged code has:
- the merged SkTr code itself: SkTr_Core initialised (its OnPlayerLoadGame registration and init timer), debug mode on
  and SkTr:Debug's heartbeat verb running (a SkTr quest with a live 1-second timer, SkTr:Debug TIMER_HB);
- this quest: a real-time heartbeat timer, a game-time timer, remote-event registrations (the player's
  OnPlayerLoadGame, each spawned actor's OnDeath), two reference alias slots each holding a spawned actor (one from a
  vanilla NPC base in this quest's alias 0, one from this plugin's NPC record in alias 0 of SkTr_Proto021_Slot, a
  second quest of this plugin that this quest starts and stops), runtime membership in this plugin's faction, and a
  struct array with the actors' FormIDs (encounter scripts hold refs only in aliases, RT-34).
Why the own-base slot is in a second quest (bor batch b11): GetAlias(1) on this quest returned None although the
  SF1Edit dump shows its alias ID 1, while GetAlias(0) worked; the generator cannot yet write VMAD alias properties
  (tools/records/README.md, unsupported alias-scripts), so the reachable shape, alias 0 of a generated quest, is
  used for both slots. Setup logs GetAlias(0..2) of this quest and GetAlias(0) of the slot quest (alias-probe line)
  so the next run records what the engine returns.
Stand-down (the cleanup routine run first): there is no "Prepare to uninstall" routine yet (F-72, WP-061) and no
Go to ground (F-58), so StandDown() runs (1) the one merged shutdown path, SkTr:CoreQuest.StopSystems(), which calls
every manager's Shutdown() in reverse order (SkTr:Core:ManagerQuest says WP-061 reuses it), and (2) stand-ins for the
F-72 steps that are not built: cancel this quest's timers, unregister its events, despawn the actors (alias cleared,
faction removed, disabled, deleted), stop every SkTr quest, then stop itself.
The harness (SkTr_Harness021, vanilla types only) starts this quest and talks to it through two globals of this plugin:
StateGlobal 0 idle, 1 live, 2 stood down, -1 setup failed, -2 stand-down incomplete; CmdGlobal 1 = stand down.
Lines go to the Papyrus log only: SKTR|P021|<item>|PASS <detail>, SKTR|P021|<item>|FAIL <detail>, SKTR|P021|hb|...}

Struct EncSlot
	Int FormId = 0
	Int Role = 0
	Bool DeathSeen = False
EndStruct

Int Property AliasOwnId = 0 Auto Const
{alias ID of the own-base slot in OwnSlotQuest}
Int Property AliasVanillaId = 0 Auto Const
GlobalVariable Property CmdGlobal Auto Const Mandatory
Int Property CoreFormId Auto Const
{local FormID of SkTr_Core (plugin/records/formids.lock.json)}
String Property CorePlugin = "SkipTracer.esm" Auto Const
Int Property DebugModeFormId Auto Const
{local FormID of SkTr_G_DebugMode (plugin/records/formids.lock.json)}
Faction Property EncFaction Auto Const Mandatory
Float Property GameTimerHours = 0.25 Auto Const
Float Property HeartbeatSeconds = 5.0 Auto Const
ActorBase Property OwnNpc Auto Const Mandatory
{SkTr_Proto021_Npc: this plugin's NPC record (template Crowd_NA_Man_Coffee), like a hunter grunt record of ours}
Quest Property OwnSlotQuest Auto Const Mandatory
{SkTr_Proto021_Slot: holds the own-base actor in its alias AliasOwnId; started in Setup, stopped in StandDown}
Float Property ReadyTimeout = 300.0 Auto Const
GlobalVariable Property StateGlobal Auto Const Mandatory
ActorBase Property VanillaNpc Auto Const Mandatory
{Crowd_NA_Man_Coffee, Starfield.esm NPC_ 06631A: a runtime ref of a vanilla base outlives the plugin unless deleted}

Int Property TIMER_SETUP = 1 AutoReadOnly
Int Property TIMER_HB = 2 AutoReadOnly
Int Property TIMER_GT = 3 AutoReadOnly
Float Property SETUP_RETRY = 2.0 AutoReadOnly

EncSlot[] Slots
Int iBeats = 0
Int iGtBeats = 0
Int iLoads = 0
Float fSetupWaited = 0.0
Bool bStandingDown = False

; ---------------------------------------------------------------- log

Function Line(String s)
	Debug.Trace("SKTR|P021|" + s)
EndFunction

Bool Function Check(String asItem, Bool abOk, String asDetail = "")
	If abOk
		Line(asItem + "|PASS " + asDetail)
	Else
		Line(asItem + "|FAIL " + asDetail)
	EndIf
	Return abOk
EndFunction

; ---------------------------------------------------------------- start: OnQuestInit only registers and arms a timer

Event OnQuestInit()
	Line("START quest=" + Self)
	Check("reg-load", RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame"))
	fSetupWaited = 0.0
	StartTimer(1.0, TIMER_SETUP)
EndEvent

Event OnTimer(Int aiTimerID)
	If aiTimerID == TIMER_SETUP
		Setup()
	ElseIf aiTimerID == TIMER_HB
		Beat()
	EndIf
EndEvent

Event OnTimerGameTime(Int aiTimerID)
	If aiTimerID == TIMER_GT && !bStandingDown
		iGtBeats += 1
		Line("gt|n=" + iGtBeats + " gt=" + Utility.GetCurrentGameTime())
		StartTimerGameTime(GameTimerHours, TIMER_GT)
	EndIf
EndEvent

Event Actor.OnPlayerLoadGame(Actor akSender)
	iLoads += 1
	Line("load|n=" + iLoads + " beats=" + iBeats + " state=" + StateGlobal.GetValueInt() + " v=" + AliasRef(Self, AliasVanillaId) + " o=" + AliasRef(OwnSlotQuest, AliasOwnId))
EndEvent

Event Actor.OnDeath(Actor akSender, ObjectReference akKiller)
	Int i = 0
	While Slots != None && i < Slots.Length
		If Slots[i].FormId == akSender.GetFormID()
			Slots[i].DeathSeen = True
		EndIf
		i += 1
	EndWhile
	Line("death|ref=" + akSender + " killer=" + akKiller)
EndEvent

; ---------------------------------------------------------------- setup: wait for Core, then the live encounter

Function Setup()
	SkTr:CoreQuest core = Game.GetFormFromFile(CoreFormId, CorePlugin) as SkTr:CoreQuest
	If core == None
		Check("core-form", False, "id=" + CoreFormId)
		StateGlobal.SetValue(-1.0)
		Return
	EndIf
	If !core.IsReady()
		If fSetupWaited < ReadyTimeout
			; SkTr_Core waits for the player's home ship (the harness gives it on a coc start); retry on the timer
			fSetupWaited += SETUP_RETRY
			StartTimer(SETUP_RETRY, TIMER_SETUP)
			Return
		EndIf
		Check("core-ready", False, "waited=" + fSetupWaited)
		StateGlobal.SetValue(-1.0)
		Return
	EndIf
	Check("core-ready", True, "waited=" + fSetupWaited)
	; the merged SkTr code's own live timer: debug mode on, then SkTr:Debug's heartbeat verb (TIMER_HB, every second)
	GlobalVariable dbg = Game.GetFormFromFile(DebugModeFormId, CorePlugin) as GlobalVariable
	If dbg != None
		dbg.SetValue(1.0)
		SkTr:Debug.Run("hb", "1")
	EndIf
	Check("sktr-debug-hb", dbg != None, "debugmode=" + dbg)
	; the own-base slot quest must run before its alias can take a reference
	Bool slotStarted = OwnSlotQuest.Start()
	Check("slot-start", slotStarted || OwnSlotQuest.IsRunning(), "quest=" + OwnSlotQuest + " started=" + slotStarted + " running=" + OwnSlotQuest.IsRunning())
	ProbeAliases()
	Slots = new EncSlot[0]
	Actor v = SpawnInto(VanillaNpc, Self, AliasVanillaId, 0)
	Actor o = SpawnInto(OwnNpc, OwnSlotQuest, AliasOwnId, 1)
	StartTimer(HeartbeatSeconds, TIMER_HB)
	StartTimerGameTime(GameTimerHours, TIMER_GT)
	If v != None && o != None
		StateGlobal.SetValue(1.0)
		Check("live", True, "v=" + v + " o=" + o + " slots=" + Slots.Length + " hb=" + HeartbeatSeconds + " gt_hours=" + GameTimerHours)
	Else
		StateGlobal.SetValue(-1.0)
		Check("live", False, "v=" + v + " o=" + o)
	EndIf
EndFunction

; Facts only (no PASS/FAIL): what GetAlias returns for this quest's IDs 0..2 (0 and 1 exist in the record, 2 does not)
; and for the slot quest's ID 0, as the Alias and as the ReferenceAlias cast.
Function ProbeAliases()
	String s = ""
	Int i = 0
	While i < 3
		Alias a = GetAlias(i)
		s += " enc" + i + "=" + a + "/" + (a as ReferenceAlias)
		i += 1
	EndWhile
	Alias b = OwnSlotQuest.GetAlias(AliasOwnId)
	Line("alias-probe|" + s + " slot" + AliasOwnId + "=" + b + "/" + (b as ReferenceAlias))
EndFunction

; A grunt-style spawn: placed disabled, put in its alias slot and our faction, registered, then enabled.
Actor Function SpawnInto(ActorBase akBase, Quest akQuest, Int aiAliasId, Int aiRole)
	ReferenceAlias ra = akQuest.GetAlias(aiAliasId) as ReferenceAlias
	If akBase == None || ra == None
		Check("spawn-" + aiRole, False, "base=" + akBase + " quest=" + akQuest + " alias_id=" + aiAliasId + " alias=" + ra)
		Return None
	EndIf
	Actor a = Game.GetPlayer().PlaceActorAtMe(akBase, 4, None, False, True)
	If a == None
		Check("spawn-" + aiRole, False, "PlaceActorAtMe gave None base=" + akBase)
		Return None
	EndIf
	ra.ForceRefTo(a)
	a.AddToFaction(EncFaction)
	Bool reg = RegisterForRemoteEvent(a, "OnDeath")
	a.Enable()
	EncSlot s = new EncSlot
	s.FormId = a.GetFormID()
	s.Role = aiRole
	Slots.Add(s)
	Check("spawn-" + aiRole, ra.GetReference() == a && a.IsInFaction(EncFaction) && reg, "ref=" + a + " id=" + s.FormId + " base=" + a.GetBaseObject() + " alias=" + aiAliasId + " reg=" + reg)
	Return a
EndFunction

ObjectReference Function AliasRef(Quest akQuest, Int aiAliasId)
	ReferenceAlias ra = akQuest.GetAlias(aiAliasId) as ReferenceAlias
	If ra == None
		Return None
	EndIf
	Return ra.GetReference()
EndFunction

; ---------------------------------------------------------------- heartbeat; the harness's stand-down request is read here

Function Beat()
	If bStandingDown
		Return
	EndIf
	iBeats += 1
	Line("hb|n=" + iBeats + " state=" + StateGlobal.GetValueInt() + " v=" + AliasRef(Self, AliasVanillaId) + " o=" + AliasRef(OwnSlotQuest, AliasOwnId))
	If CmdGlobal.GetValueInt() == 1 && StateGlobal.GetValueInt() == 1
		StandDown()
		Return
	EndIf
	StartTimer(HeartbeatSeconds, TIMER_HB)
EndFunction

; ---------------------------------------------------------------- stand-down: the cleanup routine run before removal

Function StandDown()
	bStandingDown = True
	Line("standdown|BEGIN")
	Int bad = 0
	SkTr:CoreQuest core = Game.GetFormFromFile(CoreFormId, CorePlugin) as SkTr:CoreQuest
	; (1) the merged path: SkTr:CoreQuest.StopSystems -> SkTr:Core:ManagerQuest.Shutdown() in reverse order (it cancels
	; SkTr:Debug's heartbeat and sequence timers). No uninstall reason exists before WP-061, so the version-stop reason
	; is passed; it only sets Core's stop flag (IsReady() turns False).
	If core != None
		core.StopSystems(core.STOP_VERSION)
		If !Check("sd-merged-stop", !core.IsReady(), "core_ready=" + core.IsReady())
			bad += 1
		EndIf
	Else
		Check("sd-merged-stop", False, "no SkTr_Core")
		bad += 1
	EndIf
	; (2) stand-ins for the F-72 steps that are not built yet
	CancelTimer(TIMER_HB)
	CancelTimer(TIMER_SETUP)
	CancelTimerGameTime(TIMER_GT)
	Check("sd-timers", True, "hb gt setup cancelled")
	UnregisterForAllRemoteEvents()
	Check("sd-unregister", True, "all remote events")
	If !Despawn(Self, AliasVanillaId, 0)
		bad += 1
	EndIf
	If !Despawn(OwnSlotQuest, AliasOwnId, 1)
		bad += 1
	EndIf
	OwnSlotQuest.Stop()
	Float slotWait = 0.0
	While !OwnSlotQuest.IsStopped() && slotWait < 10.0
		Utility.Wait(0.5)
		slotWait += 0.5
	EndWhile
	If !Check("sd-slot-stopped", OwnSlotQuest.IsStopped(), "quest=" + OwnSlotQuest + " waited=" + slotWait)
		bad += 1
	EndIf
	Slots = None
	GlobalVariable dbg = Game.GetFormFromFile(DebugModeFormId, CorePlugin) as GlobalVariable
	If dbg != None
		dbg.SetValue(0.0)
	EndIf
	Check("sd-debugmode-off", dbg != None && dbg.GetValueInt() == 0, "debugmode=" + dbg)
	If core != None
		; every SkTr quest: the ten managers in reverse section 2.10 order, then SkTr_Core
		SkTr:Core:ManagerQuest[] order = core.ManagersInOrder()
		Int i = order.Length - 1
		While i >= 0
			If order[i] != None
				order[i].Stop()
			EndIf
			i -= 1
		EndWhile
		core.Stop()
		Float waited = 0.0
		Int running = CountNotStopped(core, order)
		While running > 0 && waited < 30.0
			Utility.Wait(1.0)
			waited += 1.0
			running = CountNotStopped(core, order)
		EndWhile
		If !Check("sd-sktr-quests-stopped", running == 0, "not_stopped=" + running + " waited=" + waited)
			bad += 1
		EndIf
	EndIf
	If bad == 0
		StateGlobal.SetValue(2.0)
	Else
		StateGlobal.SetValue(-2.0)
	EndIf
	Check("stood-down", bad == 0, "bad=" + bad)
	Stop()
EndFunction

Bool Function Despawn(Quest akQuest, Int aiAliasId, Int aiRole)
	ReferenceAlias ra = akQuest.GetAlias(aiAliasId) as ReferenceAlias
	If ra == None
		Return Check("sd-despawn-" + aiRole, False, "no alias " + aiAliasId + " on " + akQuest)
	EndIf
	Actor a = ra.GetActorReference()
	If a == None
		Return Check("sd-despawn-" + aiRole, False, "alias empty")
	EndIf
	Int id = a.GetFormID()
	a.RemoveFromFaction(EncFaction)
	ra.Clear()
	a.Disable()
	a.Delete()
	Return Check("sd-despawn-" + aiRole, ra.GetReference() == None && !a.IsInFaction(EncFaction), "id=" + id + " ref=" + a)
EndFunction

Int Function CountNotStopped(Quest akCore, SkTr:Core:ManagerQuest[] akOrder)
	Int n = 0
	If !akCore.IsStopped()
		n += 1
	EndIf
	Int i = 0
	While i < akOrder.Length
		If akOrder[i] != None && !akOrder[i].IsStopped()
			n += 1
		EndIf
		i += 1
	EndWhile
	Return n
EndFunction
