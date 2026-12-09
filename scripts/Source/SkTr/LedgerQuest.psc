Scriptname SkTr:LedgerQuest extends SkTr:Core:ManagerQuest
{SkTr_Ledger: bounty ledger, prices and bands (F-10, F-11; WP-040, WP-041). M0 shell: inert until Core calls Init();
no state yet. Guards on ledger writes follow docs/save-rules.md §4 (lock order Ledger, Memory, Roster, Director).}

String[] Function GetStateLines()
	String[] lines = new String[4]
	lines[0] = "ledger.built=0"
	lines[1] = "band=none"
	lines[2] = "price.fleet=none"
	lines[3] = "price.tracker=none"
	Return lines
EndFunction
