ScriptName SkTr_FH12 Hidden
; WP-002 first-hour test 12, throwaway: read game days, local time and the planet day length at the player's place
Function Dump(string asTag) global
  Actor p = Game.GetPlayer()
  Debug.Trace("SKTR|FH12|" + asTag + "|game_days=" + Utility.GetCurrentGameTime() + "|local=" + Game.GetLocalTime() + "|dayLength=" + p.GetDayLength() + "|cell=" + p.GetParentCell() + "|loc=" + p.GetCurrentLocation() + "|real=" + Utility.GetCurrentRealTime())
EndFunction
