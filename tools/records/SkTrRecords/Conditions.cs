// The condition subset the generator supports (tools/records/schema/fields.json "conditionFunctions").
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Starfield;

namespace SkTrRecords;

public static class Conditions
{
    public static Condition Write(JsonObject c)
    {
        var fn = Plan.Str(c, "function");
        var p1 = Plan.Key(c, "param1");
        ConditionData data;
        switch (fn)
        {
            case "GetStage": { var d = new GetStageConditionData(); d.FirstParameter.Link.SetTo(p1); data = d; break; }
            case "GetStageDone":
                {
                    var d = new GetStageDoneConditionData { SecondParameter = (int)Plan.Int(c, "param2") };
                    d.FirstParameter.Link.SetTo(p1);
                    data = d;
                    break;
                }
            case "GetGlobalValue": { var d = new GetGlobalValueConditionData(); d.FirstParameter.Link.SetTo(p1); data = d; break; }
            case "GetIsID": { var d = new GetIsIDConditionData(); d.FirstParameter.Link.SetTo(p1); data = d; break; }
            case "GetQuestRunning": { var d = new GetQuestRunningConditionData(); d.FirstParameter.Link.SetTo(p1); data = d; break; }
            case "GetInFaction": { var d = new GetInFactionConditionData(); d.FirstParameter.Link.SetTo(p1); data = d; break; }
            default: throw new InvalidDataException($"E_UNSUPPORTED: condition function {fn}");
        }
        data.RunOnType = Plan.Enum<Condition.RunOnType>(c, "runOn");
        return new ConditionFloat
        {
            CompareOperator = Plan.Enum<CompareOperator>(c, "op"),
            Flags = Plan.Bool(c, "or") ? Condition.Flag.OR : 0,
            ComparisonValue = (float)Plan.Num(c, "value"),
            Data = data,
        };
    }

    public static JsonObject Dump(IConditionGetter c)
    {
        var o = new JsonObject();
        var d = c.Data;
        string fn;
        FormKey? p1;
        long? p2 = null;
        switch (d)
        {
            case IGetStageConditionDataGetter x: fn = "GetStage"; p1 = x.FirstParameter.Link.FormKeyNullable; break;
            case IGetStageDoneConditionDataGetter x: fn = "GetStageDone"; p1 = x.FirstParameter.Link.FormKeyNullable; p2 = x.SecondParameter; break;
            case IGetGlobalValueConditionDataGetter x: fn = "GetGlobalValue"; p1 = x.FirstParameter.Link.FormKeyNullable; break;
            case IGetIsIDConditionDataGetter x: fn = "GetIsID"; p1 = x.FirstParameter.Link.FormKeyNullable; break;
            case IGetQuestRunningConditionDataGetter x: fn = "GetQuestRunning"; p1 = x.FirstParameter.Link.FormKeyNullable; break;
            case IGetInFactionConditionDataGetter x: fn = "GetInFaction"; p1 = x.FirstParameter.Link.FormKeyNullable; break;
            default: fn = "unsupported:" + d.GetType().Name.Replace("BinaryOverlay", ""); p1 = null; break;
        }
        o["function"] = fn;
        o["runOn"] = d.RunOnType.ToString();
        o["op"] = c.CompareOperator.ToString();
        o["value"] = c is IConditionFloatGetter f ? f.ComparisonValue : null;
        o["or"] = c.Flags.HasFlag(Condition.Flag.OR);
        o["param1"] = p1 is { IsNull: false } k ? k.ToString() : null;
        o["param2"] = p2;
        return o;
    }
}
