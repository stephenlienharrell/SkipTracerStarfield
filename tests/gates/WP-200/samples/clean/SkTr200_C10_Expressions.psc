Scriptname SkTr200_C10_Expressions extends Quest
{WP-200 sample C10 (clean): everyday expressions that must not be flagged: string building from Int, Float and Bool,
casts with As, None checks, array Length, default and named arguments, a global helper, a const property, a while loop,
compound assignment, and a call into the repo's own SkTr:Log through a typed property.}

SkTr:Log Property Log Auto Const
Float Property RATE = 1.5 AutoReadOnly
Int iTicks
Float fTotal

Int Function Clamp(Int aiValue, Int aiMin = 0, Int aiMax = 100) Global
	If aiValue < aiMin
		Return aiMin
	ElseIf aiValue > aiMax
		Return aiMax
	EndIf
	Return aiValue
EndFunction

String Function Describe(ObjectReference akRef, Bool abVerbose = False)
	If akRef == None
		Return "none"
	EndIf
	String s = "ref=" + akRef + " ticks=" + iTicks + " total=" + fTotal + " verbose=" + abVerbose
	Actor a = akRef as Actor
	If a
		s += " actor"
	EndIf
	Return s
EndFunction

Int Function SumAll(Int[] aiValues)
	Int sum = 0
	Int i = 0
	While i < aiValues.Length
		sum += aiValues[i]
		i += 1
	EndWhile
	Return Clamp(sum, aiMax = 1000)
EndFunction

Function Tick()
	iTicks += 1
	fTotal += RATE * iTicks as Float
	If Log
		Log.Info("C10", Describe(Game.GetPlayer(), abVerbose = True))
	EndIf
EndFunction
