Scriptname SkTr200_P05_UnknownFunction extends Quest
{WP-200 sample P05 (planted): one call to a function the vanilla type does not have.}

Function Reward(Int aiCredits)
	Actor player = Game.GetPlayer()
	player.AddCredits(aiCredits) ; PLANTED: unknown function on a vanilla type
EndFunction
