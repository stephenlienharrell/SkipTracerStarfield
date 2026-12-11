Scriptname SkTr200Q:Q01_SiblingType extends Quest
{WP-200 probe Q01 (CK behaviour unknown): a script names a sibling in its own namespace without the namespace prefix.
The cloud checker does not resolve the short name (Unable to resolve type); does the CK compiler?}

Helper Property HelperQuest Auto Const ; PROBE: unqualified sibling type in the same namespace

Int Function Ask()
	Return HelperQuest.Answer()
EndFunction
