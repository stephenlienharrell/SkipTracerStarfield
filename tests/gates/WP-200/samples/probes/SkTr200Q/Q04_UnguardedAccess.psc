Scriptname SkTr200Q:Q04_UnguardedAccess extends Quest
{WP-200 probe Q04 (CK behaviour unknown): a variable declared RequiresGuard(CountGuard) is written outside any LockGuard.
Every vanilla access of such a variable sits inside its guard or in a function that requires the guard; the cloud
checker parses RequiresGuard but does not enforce it. Does the CK compiler reject the unguarded access?}

Guard CountGuard
Int iCount = 0 RequiresGuard(CountGuard)

Function Bump()
	iCount += 1 ; PROBE: RequiresGuard variable written outside its guard
EndFunction
