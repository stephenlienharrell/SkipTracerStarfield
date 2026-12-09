Scriptname SkTr:Core:ManagerQuest extends Quest Hidden
{Base of the ten manager quest scripts that SkTr:CoreQuest initialises (MASTER-PLAN §2.10; E-01, P-12).
Never attached by itself (Hidden). A manager quest is start-game-enabled but inert: it does nothing at game start, has no
OnInit or OnQuestInit work, and starts acting only when Core calls Init() in the fixed order. Core alone handles the load
event and fans it out through OnGameLoad() in the same order. Child scripts override the hooks marked "override".
Helper of the Core system, so it lives in scripts/Source/SkTr/Core/ under the §2.4 path rule.}

SkTr:Log Property Log Auto Const Mandatory

Bool bInitialized = False
Bool bInert = False

; ---------------------------------------------------------------- called by SkTr:CoreQuest only

Bool Function IsInitialized()
	Return bInitialized
EndFunction

Bool Function IsInert()
	Return bInert
EndFunction

; Returns True once the system is set up; False asks Core to retry on its next pass (Core logs "[Core] init <EditorID>" once,
; when this first returns True). Safe to call again after True.
Bool Function Init()
	If bInitialized
		Return True
	EndIf
	If !IsRunning()
		; A start-game-enabled quest that is not running yet (or was stopped): ask once, let Core retry later.
		Start()
		Return False
	EndIf
	If !SetupSystem()
		Return False
	EndIf
	bInitialized = True
	Return True
EndFunction

; Core calls this on every load after the version check, in the §2.10 order. Nothing runs while inert.
Function GameLoaded()
	If bInitialized && !bInert
		OnGameLoad()
	EndIf
EndFunction

; Stops the system's own work (timers, registrations, spawned refs) and leaves its data in place. Core calls it in reverse
; order on a plugin/script version mismatch (RT-30); WP-061 (Prepare to uninstall, F-72) reuses it.
Function Shutdown()
	bInert = True
	ShutdownSystem()
EndFunction

; Core calls it when a later load finds the versions in step again.
Function Resume()
	If bInert
		bInert = False
		ResumeSystem()
	EndIf
EndFunction

; ---------------------------------------------------------------- hooks (override)

; One-time setup of this system. Runs inside Init(), from Core's timer, never from OnInit (E-01).
Bool Function SetupSystem()
	Return True
EndFunction

Function OnGameLoad()
EndFunction

; Step aiFrom -> aiFrom + 1 of the data migration (§2.8; P-10, P-13). An alias added in an update is filled here by script,
; never by CK fill. DataVersion 1 has one empty step (0 -> 1).
Function Migrate(Int aiFrom)
EndFunction

Function ShutdownSystem()
EndFunction

Function ResumeSystem()
EndFunction

; "key=value" entries for "dbg dump" (plan/03 §8.1). Keys use "." between parts and never hold "|" or "=". At most 100
; entries (script arrays cap at 128, E-07).
String[] Function GetStateLines()
	Return new String[0]
EndFunction

; Every ObjectReference this system holds outside aliases, for "dbg dump-refs" (RT-34). Encounter scripts hold none.
ObjectReference[] Function GetHeldRefs()
	Return new ObjectReference[0]
EndFunction

; Handles a debug verb this system owns. Returns "" when the verb is not built yet (SkTr:Debug then logs it as a stub),
; else "ok" or "ok|<detail>" or "bad_args|<detail>". Called only by SkTr:Debug, which has already checked debug mode.
String Function DebugCommand(String asVerb, String asArg1, String asArg2, String asArg3)
	Return ""
EndFunction
