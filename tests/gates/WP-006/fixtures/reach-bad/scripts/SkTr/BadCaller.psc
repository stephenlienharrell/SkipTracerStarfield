Scriptname SkTr:BadCaller extends Quest
{WP-006 positive control for check-reach.mjs: a player-side script that calls the debug backend. Never compiled.}

Event OnQuestInit()
	SkTr:Debug.Run("band", "3")
EndEvent
