ScriptName SkTr_Proto014Core extends Quest
{Dev-only stand-in for SkTr_Core's capture control lock (WP-014, F-40 punch item "Control lock", audit P-24). Never
shipped: its quest SkTr_Proto014_Core lives in the dev-only plugin SkTr_Proto_WP014.esm. It proves the pattern the
shipped SkTr_Core takes over (docs/parts/WP-014/capture-design.md "Control lock"):
  - one InputEnableLayer, created only here (LockControls) and held only in this script, never by the capture code;
  - released on every game load when no capture is live (OnPlayerLoadGame, registered once in OnQuestInit), so a lock
    saved while active can never leave dead controls; when a capture is live the load hands back to the capture, which
    finishes and releases;
  - released first by the shutdown routine (Shutdown: the release is its first action, before anything else runs).
Lines (user log LogName and the Papyrus log):
  SKTR|H014|lock|on owner=<s> created=<yes|no> layers=<n> move=<bool>
  SKTR|H014|lock|off reason=<s> had=<yes|no> layers=<n> move=<bool>
  SKTR|H014|lock|load live=<yes|no> had=<yes|no> layers=<n> move=<bool>
  SKTR|H014|shutdown|step=<k> what=<s>}

String Property LogName = "SkTr_Proto014" Auto Const
String Property ProtoPlugin = "SkTr_Proto_WP014.esm" Auto Const
Int Property HarnessQuestId = 0 Auto Const
{SkTr_Proto014_Quest}

InputEnableLayer CaptureLayer = None
Bool bCaptureLive = False
Bool bLoadRegistered = False

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto014 " + s)
EndFunction

String Function YesNo(Bool b)
	If b
		Return "yes"
	EndIf
	Return "no"
EndFunction

Int Function Layers()
	If CaptureLayer != None
		Return 1
	EndIf
	Return 0
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	bLoadRegistered = RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame")
	Line("SKTR|H014|core|init loadreg=" + YesNo(bLoadRegistered))
EndEvent

; The one lock. A second call while the layer exists keeps the same layer (never a second one).
Function LockControls(String asOwner)
	Bool created = False
	If CaptureLayer == None
		CaptureLayer = InputEnableLayer.Create()
		created = True
	EndIf
	CaptureLayer.DisablePlayerControls(True, True, True, False, True, True, True, True, True, True, True)
	Line("SKTR|H014|lock|on owner=" + asOwner + " created=" + YesNo(created) + " layers=" + Layers() + " move=" + Game.IsMovementControlsEnabled())
EndFunction

Function UnlockControls(String asReason)
	Bool had = CaptureLayer != None
	If had
		CaptureLayer.EnablePlayerControls()
		CaptureLayer.Delete()
		CaptureLayer = None
	EndIf
	String reason = "=" + asReason
	If asReason == "load" ; whole "=word" literals: the game prints a known word in the case it first met (b22, bor)
		reason = "=load"
	ElseIf asReason == "shutdown"
		reason = "=shutdown"
	EndIf
	Line("SKTR|H014|lock|off reason= reason" + reason + " had=" + YesNo(had) + " layers=" + Layers() + " move=" + Game.IsMovementControlsEnabled())
EndFunction

Function SetCaptureLive(Bool abLive)
	bCaptureLive = abLive
EndFunction

Bool Function IsCaptureLive()
	Return bCaptureLive
EndFunction

Bool Function HasLock()
	Return CaptureLayer != None
EndFunction

Event Actor.OnPlayerLoadGame(Actor akSender)
	Debug.OpenUserLog(LogName)
	Bool had = CaptureLayer != None
	Line("SKTR|H014|lock|load live=" + YesNo(bCaptureLive) + " had=" + YesNo(had) + " layers=" + Layers() + " move=" + Game.IsMovementControlsEnabled())
	If !bCaptureLive
		UnlockControls("load")
	EndIf
	SkTr_Proto014 h = Game.GetFormFromFile(HarnessQuestId, ProtoPlugin) as SkTr_Proto014
	If h != None
		h.AfterLoad(bCaptureLive)
	EndIf
EndEvent

; The shutdown routine's order (F-72): the control lock is released first, then the capture state, then the rest.
Function Shutdown(String asWhy)
	Line("SKTR|H014|shutdown|step=0 what=begin why=" + asWhy)
	UnlockControls("shutdown")
	Line("SKTR|H014|shutdown|step=1 what=lock")
	bCaptureLive = False
	Line("SKTR|H014|shutdown|step=2 what=capture")
	SkTr_Proto014 h = Game.GetFormFromFile(HarnessQuestId, ProtoPlugin) as SkTr_Proto014
	If h != None
		h.ShutdownCleanup()
	EndIf
	Line("SKTR|H014|shutdown|step=3 what=done move=" + Game.IsMovementControlsEnabled())
EndFunction
