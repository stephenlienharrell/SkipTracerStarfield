; PAP-LOGSTR: a string built for the log with no level check
Scriptname SkTr:BadLogStr extends Quest
SkTr:Log Property Log Auto Const Mandatory
Function Note(Int aiBand)
	Log.Info("Ledger", "band now " + aiBand)
EndFunction
