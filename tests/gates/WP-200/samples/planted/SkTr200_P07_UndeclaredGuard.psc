Scriptname SkTr200_P07_UndeclaredGuard extends Quest
{WP-200 sample P07 (planted): one LockGuard on a guard the script never declares.}

Guard CountGuard
Int iCount = 0 RequiresGuard(CountGuard)

Function Bump()
	LockGuard CountGuard
		iCount += 1
	EndLockGuard
	LockGuard ListGuard ; PLANTED: undeclared guard
		iCount -= 1
	EndLockGuard
EndFunction
