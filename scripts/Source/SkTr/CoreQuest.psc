Scriptname SkTr:CoreQuest extends Quest
{SkTr_Core: the one bootstrap (MASTER-PLAN §2.4, §2.8, §2.10; F-03; E-01; final audit P-10, P-12, P-13, RT-30).
- Only this quest acts at game start. One-time setup runs in OnQuestInit (once per quest start), never in OnInit.
- It initialises the other ten quests in the fixed order Settings, Compat, Ledger, Memory, Roster, Sides, Director, Device,
  Alerts, Debug, retrying on a short timer until the player's home ship exists (vanilla MQ101Script polls the same way).
- It alone registers the player's OnPlayerLoadGame, checks the registration's result and retries, and fans the load out in
  the same order. The same version check also runs once init completes, because the load event may not fire on the load
  that adds the plugin.
- DataVersion lives on SkTr_Memory; this script drives the stepwise migration Migrate(n -> n+1).
- A plugin-version global (Constant flag, so the save never keeps an old value) is compared with SCRIPT_VERSION on every
  load; a mismatch stops the systems and shows one Message.
- Log line per quest: "[Core] init <EditorID>", exactly once per save (WP-005 acceptance).}

SkTr:Log Property Log Auto Const Mandatory
SkTr:Settings Property Settings Auto Const Mandatory
SkTr:Compat Property Compat Auto Const Mandatory
SkTr:LedgerQuest Property Ledger Auto Const Mandatory
SkTr:MemoryQuest Property Memory Auto Const Mandatory
SkTr:RosterQuest Property Roster Auto Const Mandatory
SkTr:SidesQuest Property Sides Auto Const Mandatory
SkTr:DirectorQuest Property Director Auto Const Mandatory
SkTr:DeviceQuest Property Device Auto Const Mandatory
SkTr:AlertsQuest Property Alerts Auto Const Mandatory
SkTr:Debug Property DebugQuest Auto Const Mandatory

GlobalVariable Property SkTr_G_DebugMode Auto Const Mandatory
GlobalVariable Property SkTr_G_PluginVersion Auto Const Mandatory
Message Property SkTr_MSG_Debug_Loaded Auto Const Mandatory
Message Property SkTr_MSG_VersionMismatch Auto Const Mandatory

; Raise SCRIPT_VERSION together with SkTr_G_PluginVersion in the plugin on every build that changes scripts and records
; together. Raise DATA_VERSION (and add a Migrate step in every system that needs one) on every fix build that changes
; properties, structs, aliases or quest start flags (P-13).
Int Property SCRIPT_VERSION = 1 AutoReadOnly
Int Property DATA_VERSION = 1 AutoReadOnly

Int Property MANAGER_COUNT = 10 AutoReadOnly
Int Property TIMER_INIT = 1 AutoReadOnly
Float Property INIT_FIRST_DELAY = 0.5 AutoReadOnly
Float Property INIT_RETRY_SECONDS = 5.0 AutoReadOnly

Int Property STOP_NONE = 0 AutoReadOnly
Int Property STOP_VERSION = 1 AutoReadOnly
Int Property STOP_FORMS = 2 AutoReadOnly

; Guards only this script's own flags (§2.4 rule a). Event handlers run on their own threads, so the timer and the load
; event can both reach InitPass(); the guard lets one pass run at a time.
Guard InitPassGuard ProtectsFunctionLogic

Bool bInitPassRunning = False
Bool bLoadRegistered = False
Bool bLoadRegisterWarned = False
Bool bAllInitDone = False
Bool bWaitLogged = False
Int iStopReason = 0
Bool bMismatchShown = False

; ---------------------------------------------------------------- start (once per quest start; again after the Unity)

Event OnQuestInit()
	Log.Refresh()
	Log.Info("Core", "init SkTr_Core")
	TryRegisterLoad()
	StartTimer(INIT_FIRST_DELAY, TIMER_INIT)
EndEvent

Event OnTimer(Int aiTimerID)
	If aiTimerID == TIMER_INIT
		InitPass()
	EndIf
EndEvent

; ---------------------------------------------------------------- load (registered once, here)

Event Actor.OnPlayerLoadGame(Actor akSender)
	Log.Refresh()
	If !FormsPresent()
		; A form went missing since the save was made (plugin and scripts out of step): stop, never half-run (§2.8).
		If iStopReason != STOP_FORMS
			StopSystems(STOP_FORMS)
		EndIf
		Return
	EndIf
	If iStopReason == STOP_FORMS
		; Stopped for missing forms on an earlier load and the files are whole again: carry on.
		ResumeSystems()
	EndIf
	If !bAllInitDone
		; A save made before init finished: carry on from where it stopped.
		StartTimer(INIT_FIRST_DELAY, TIMER_INIT)
		Return
	EndIf
	VersionCheck("load")
	If iStopReason != STOP_NONE
		Return
	EndIf
	SkTr:Core:ManagerQuest[] order = ManagersInOrder()
	Int i = 0
	While i < order.Length
		order[i].GameLoaded()
		i += 1
	EndWhile
	If SkTr_G_DebugMode.GetValueInt() == 1
		; A HUD notice (no buttons), so a load never waits on it; the line below is what a log reader sees of it.
		SkTr_MSG_Debug_Loaded.Show(Memory.GetDataVersion() as Float, SCRIPT_VERSION as Float)
		Log.Info("Core", "debug message shown on load")
	EndIf
EndEvent

Function TryRegisterLoad()
	If bLoadRegistered
		Return
	EndIf
	bLoadRegistered = RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame")
	If !bLoadRegistered && !bLoadRegisterWarned
		bLoadRegisterWarned = True
		Log.Warn("Core", "OnPlayerLoadGame registration failed; retrying on the init timer")
	EndIf
EndFunction

; ---------------------------------------------------------------- init in the fixed order

; The order of §2.10. Built here, in code, so it never depends on the order of a CK array fill.
SkTr:Core:ManagerQuest[] Function ManagersInOrder()
	SkTr:Core:ManagerQuest[] order = new SkTr:Core:ManagerQuest[10]
	order[0] = Settings
	order[1] = Compat
	order[2] = Ledger
	order[3] = Memory
	order[4] = Roster
	order[5] = Sides
	order[6] = Director
	order[7] = Device
	order[8] = Alerts
	order[9] = DebugQuest
	Return order
EndFunction

; EditorIDs for the init lines, index for index with ManagersInOrder(). Literals, because Form.GetFormEditorID is DebugOnly.
String Function ManagerName(Int aiIndex)
	If aiIndex == 0
		Return "SkTr_Settings"
	ElseIf aiIndex == 1
		Return "SkTr_Compat"
	ElseIf aiIndex == 2
		Return "SkTr_Ledger"
	ElseIf aiIndex == 3
		Return "SkTr_Memory"
	ElseIf aiIndex == 4
		Return "SkTr_Roster"
	ElseIf aiIndex == 5
		Return "SkTr_Sides"
	ElseIf aiIndex == 6
		Return "SkTr_Director"
	ElseIf aiIndex == 7
		Return "SkTr_Device"
	ElseIf aiIndex == 8
		Return "SkTr_Alerts"
	ElseIf aiIndex == 9
		Return "SkTr_Debug"
	EndIf
	Return "SkTr_Unknown"
EndFunction

Bool Function TryBeginInitPass()
	Bool began = False
	TryLockGuard InitPassGuard
		If !bInitPassRunning
			bInitPassRunning = True
			began = True
		EndIf
	EndTryLockGuard
	Return began
EndFunction

Function EndInitPass()
	LockGuard InitPassGuard
		bInitPassRunning = False
	EndLockGuard
EndFunction

Function InitPass()
	If bAllInitDone || iStopReason != STOP_NONE
		Return
	EndIf
	If !TryBeginInitPass()
		Return
	EndIf
	TryRegisterLoad()
	If !FormsPresent()
		; Plugin and scripts out of step (an old plugin, a missing archive): stop for good, never half-start (§2.8).
		EndInitPass()
		StopSystems(STOP_FORMS)
		Return
	EndIf
	If Game.GetPlayerHomeSpaceShip() == None
		If !bWaitLogged
			bWaitLogged = True
			Log.Info("Core", "waiting for the player's home ship before init")
		EndIf
		EndInitPass()
		StartTimer(INIT_RETRY_SECONDS, TIMER_INIT)
		Return
	EndIf
	SkTr:Core:ManagerQuest[] order = ManagersInOrder()
	Bool blocked = False
	Int i = 0
	While i < order.Length && !blocked
		If !order[i].IsInitialized()
			If order[i].Init()
				If Log.InfoOn()
					Log.Info("Core", "init " + ManagerName(i))
				EndIf
			Else
				blocked = True
			EndIf
		EndIf
		i += 1
	EndWhile
	If blocked || !bLoadRegistered
		EndInitPass()
		StartTimer(INIT_RETRY_SECONDS, TIMER_INIT)
		Return
	EndIf
	bAllInitDone = True
	EndInitPass()
	Log.Info("Core", "all systems initialised")
	VersionCheck("init")
EndFunction

; Every form this script needs is there (save rule: a system checks its forms are not None and stops itself if not).
Bool Function FormsPresent()
	SkTr:Core:ManagerQuest[] order = ManagersInOrder()
	Bool ok = SkTr_G_DebugMode != None && SkTr_G_PluginVersion != None && SkTr_MSG_Debug_Loaded != None && SkTr_MSG_VersionMismatch != None
	Int i = 0
	While i < order.Length
		If order[i] == None
			ok = False
			If Log.ErrorOn()
				Log.Error("Core", "form missing: " + ManagerName(i) + "; systems stopped")
			EndIf
		EndIf
		i += 1
	EndWhile
	If !ok && Log.ErrorOn()
		Log.Error("Core", "forms missing (plugin and scripts out of step); systems stopped")
	EndIf
	Return ok
EndFunction

Bool Function IsReady()
	Return bAllInitDone && iStopReason == STOP_NONE
EndFunction

; ---------------------------------------------------------------- version check and migration (§2.8)

Function VersionCheck(String asWhen)
	Int plugin = SkTr_G_PluginVersion.GetValueInt()
	Int data = Memory.GetDataVersion()
	If plugin != SCRIPT_VERSION || data > DATA_VERSION
		If Log.ErrorOn()
			Log.Error("Core", "version mismatch when=" + asWhen + " plugin=" + plugin + " script=" + SCRIPT_VERSION + " data=" + data + " target=" + DATA_VERSION + "; systems stopped")
		EndIf
		StopSystems(STOP_VERSION)
		If !bMismatchShown
			bMismatchShown = True
			SkTr_MSG_VersionMismatch.Show()
		EndIf
		Return
	EndIf
	If iStopReason == STOP_VERSION
		; The files are in step again (for example after a re-download): resume.
		ResumeSystems()
	EndIf
	String result = "none"
	If data < DATA_VERSION
		RunMigrations(data)
		result = "migrated"
	EndIf
	If Log.InfoOn()
		Log.Info("Core", "version check when=" + asWhen + " data=" + data + " target=" + DATA_VERSION + " plugin=" + plugin + " action=" + result)
	EndIf
EndFunction

Function RunMigrations(Int aiFrom)
	SkTr:Core:ManagerQuest[] order = ManagersInOrder()
	Int v = aiFrom
	While v < DATA_VERSION
		Int i = 0
		While i < order.Length
			order[i].Migrate(v)
			i += 1
		EndWhile
		Memory.SetDataVersion(v + 1)
		If Log.InfoOn()
			Log.Info("Core", "migrate " + v + "->" + (v + 1))
		EndIf
		v += 1
	EndWhile
EndFunction

Function StopSystems(Int aiReason)
	iStopReason = aiReason
	CancelTimer(TIMER_INIT)
	SkTr:Core:ManagerQuest[] order = ManagersInOrder()
	Int i = order.Length - 1
	While i >= 0
		If order[i] != None
			order[i].Shutdown()
		EndIf
		i -= 1
	EndWhile
EndFunction

Function ResumeSystems()
	iStopReason = STOP_NONE
	SkTr:Core:ManagerQuest[] order = ManagersInOrder()
	Int i = 0
	While i < order.Length
		If order[i] != None
			order[i].Resume()
		EndIf
		i += 1
	EndWhile
	Log.Info("Core", "systems resumed")
	If !bAllInitDone
		StartTimer(INIT_FIRST_DELAY, TIMER_INIT)
	EndIf
EndFunction

; ---------------------------------------------------------------- debug support

; "key=value" entries for "dbg dump" (plan/03 §8.1), written before the managers' own entries.
String[] Function GetStateLines()
	String[] lines = new String[5]
	lines[0] = "core.ready=" + (IsReady() as Int)
	lines[1] = "core.stop_reason=" + iStopReason
	lines[2] = "plugin_version=" + SkTr_G_PluginVersion.GetValueInt()
	lines[3] = "script_version=" + SCRIPT_VERSION
	lines[4] = "log_level=" + Log.GetLevel()
	Return lines
EndFunction
