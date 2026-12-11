Scriptname SkTr200_P08_SelfOnlyCall extends Quest
{WP-200 sample P08 (planted): one call of a SelfOnly function on another object. ScriptObject declares StartTimer
"native protected selfonly" (vanilla ScriptObject.psc), so a script may start timers only on itself.}

Quest Property OtherQuest Auto Const

Event OnQuestInit()
	StartTimer(5.0, 1)
	OtherQuest.StartTimer(5.0, 2) ; PLANTED: SelfOnly function called on another object
EndEvent
