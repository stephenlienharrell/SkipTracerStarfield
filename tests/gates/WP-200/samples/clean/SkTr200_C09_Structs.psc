Scriptname SkTr200_C09_Structs extends Quest
{WP-200 sample C09 (clean): structs, struct arrays and the Starfield array functions (FindStruct, GetAllMatchingStructs),
a custom event whose Var[] arguments are cast back, timers and remote events registered on Self (SelfOnly functions
called the allowed ways: implicitly and on Self).}

Struct Entry
	Int Id = 0
	String Name
	Bool Active = False
EndStruct

Entry[] Entries
CustomEvent EntryChanged

Int Property TIMER_TICK = 1 AutoReadOnly

Event OnQuestInit()
	Entries = new Entry[0]
	StartTimer(5.0, TIMER_TICK)
	Self.StartTimer(10.0, TIMER_TICK + 1)
	RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame")
	RegisterForCustomEvent(Self, "EntryChanged")
EndEvent

Event OnTimer(Int aiTimerID)
	If aiTimerID == TIMER_TICK
		StartTimer(5.0, TIMER_TICK)
	EndIf
EndEvent

Event Actor.OnPlayerLoadGame(Actor akSender)
	Int i = Entries.FindStruct("Active", True)
	If i >= 0
		Entries[i].Active = False
	EndIf
EndEvent

Event SkTr200_C09_Structs.EntryChanged(SkTr200_C09_Structs akSender, Var[] akArgs)
	Entry[] changed = akArgs as Entry[]
	If changed != None && changed.Length > 0
		Debug.Trace("SKTR|C09|changed=" + changed[0].Id)
	EndIf
EndEvent

Function AddEntry(Int aiId, String asName)
	Entry e = new Entry
	e.Id = aiId
	e.Name = asName
	e.Active = True
	Entries.Add(e)
	Var[] args = new Var[1]
	args[0] = e
	SendCustomEvent("EntryChanged", args)
EndFunction

Entry[] Function ActiveEntries()
	Return Entries.GetAllMatchingStructs("Active", True)
EndFunction
