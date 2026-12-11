Scriptname SkTr200_C08_Guards extends Quest
{WP-200 sample C08 (clean): the final Starfield guard syntax the CK compiler 4.7 accepts, as the vanilla scripts use it:
script-level Guard declarations (plain and ProtectsFunctionLogic), RequiresGuard on a variable, a property and a
function, LockGuard with one guard, with two guards and in the parenthesised form, TryLockGuard with and without Else.}

Guard CountGuard
Guard ListGuard
Guard LogicGuard ProtectsFunctionLogic
Guard BusyGuard

Int iCount = 0 RequiresGuard(CountGuard)
Int[] iValues RequiresGuard(ListGuard)
Bool bBusy = False RequiresGuard(BusyGuard)
Int Property Total = 0 Auto Hidden RequiresGuard(CountGuard)

Function Bump() RequiresGuard(CountGuard)
	iCount += 1
EndFunction

Function AddValue(Int aiValue)
	LockGuard CountGuard
		Bump()
		Total = iCount
	EndLockGuard
	LockGuard CountGuard, ListGuard
		If iValues == None
			iValues = new Int[0]
		EndIf
		iValues.Add(aiValue)
		iCount = iValues.Length
	EndLockGuard
EndFunction

Int Function ReadCount()
	Int n = 0
	LockGuard(CountGuard)
		n = iCount
	EndLockGuard
	Return n
EndFunction

Bool Function TryBegin()
	Bool began = False
	TryLockGuard BusyGuard
		If !bBusy
			bBusy = True
			began = True
		EndIf
	EndTryLockGuard
	Return began
EndFunction

Bool Function TryEnd()
	TryLockGuard BusyGuard
		bBusy = False
		Return True
	Else
		Return False
	EndTryLockGuard
EndFunction

Function GuardedLogic()
	LockGuard LogicGuard
		Bump2()
	EndLockGuard
EndFunction

Function Bump2()
	LockGuard CountGuard
		iCount += 1
	EndLockGuard
EndFunction
