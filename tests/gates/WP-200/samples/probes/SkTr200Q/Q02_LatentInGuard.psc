Scriptname SkTr200Q:Q02_LatentInGuard extends Quest
{WP-200 probe Q02 (CK behaviour unknown): a latent call (Utility.Wait) inside a LockGuard block. MASTER-PLAN 2.4 rule (a)
forbids it in our code; does the CK compiler itself reject it?}

Guard CountGuard
Int iCount = 0 RequiresGuard(CountGuard)

Function SlowBump()
	LockGuard CountGuard
		Utility.Wait(0.1) ; PROBE: latent call inside a guard
		iCount += 1
	EndLockGuard
EndFunction
