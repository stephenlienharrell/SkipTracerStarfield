; PAP-GUARD: a latent call and a call into another script inside a guard, and guards out of order
Scriptname SkTr:BadGuard extends Quest
Guard LedgerGuard
Guard RosterGuard
SkTr:Log Property Log Auto Const Mandatory
Int iCount = 0
Function Bump()
	LockGuard RosterGuard, LedgerGuard
		iCount += 1
		Utility.Wait(1.0)
		Log.Info("Core", "inside")
	EndLockGuard
EndFunction
