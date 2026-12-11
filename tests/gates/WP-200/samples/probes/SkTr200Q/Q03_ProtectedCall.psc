Scriptname SkTr200Q:Q03_ProtectedCall extends Quest
{WP-200 probe Q03 (CK behaviour unknown): a call of a vanilla function declared Protected (CompanionCrimeResponseScript
Pacify, vanilla) from a script that does not extend its script. The cloud checker rejects it; does the CK?}

CompanionCrimeResponseScript Property CrimeResponse Auto Const

Function Calm()
	CrimeResponse.Pacify() ; PROBE: Protected function called from an unrelated script
EndFunction
