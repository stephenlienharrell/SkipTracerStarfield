Scriptname SkTr200_P06_ArgumentCount extends Quest
{WP-200 sample P06 (planted): one call with too many arguments (StartTimer takes an interval and a timer ID).}

Int Property TIMER_TICK = 1 AutoReadOnly

Event OnQuestInit()
	StartTimer(5.0, TIMER_TICK, 3) ; PLANTED: wrong argument count
EndEvent
