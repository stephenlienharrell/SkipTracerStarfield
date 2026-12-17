// Plan readers accept numbers from a parsed plan file and from a plan built in code (b13: an Int32 literal broke Int).
using System.Text.Json.Nodes;
using Xunit;

namespace SkTrRecords.Tests;

public class PlanTests
{
    [Fact]
    public void IntReadsCodeBuiltAndParsedNumbers()
    {
        var built = new JsonObject { ["a"] = 50, ["b"] = 7L, ["c"] = (byte)3 };
        Assert.Equal(50L, Plan.Int(built, "a"));
        Assert.Equal(7L, Plan.Int(built, "b"));
        Assert.Equal(3L, Plan.Int(built, "c"));
        Assert.Equal(0L, Plan.Int(built, "missing"));
        var parsed = JsonNode.Parse("{\"a\":50,\"big\":4294967296}")!.AsObject();
        Assert.Equal(50L, Plan.Int(parsed, "a"));
        Assert.Equal(4294967296L, Plan.Int(parsed, "big"));
    }

    [Fact]
    public void NumReadsIntegersAndReals()
    {
        var built = new JsonObject { ["i"] = 2, ["d"] = 0.5, ["f"] = 1.5f };
        Assert.Equal(2.0, Plan.Num(built, "i"));
        Assert.Equal(0.5, Plan.Num(built, "d"));
        Assert.Equal(1.5, Plan.Num(built, "f"));
        Assert.Equal(0.25, Plan.Num(JsonNode.Parse("{\"x\":0.25}")!.AsObject(), "x"));
    }

    [Fact]
    public void IntRejectsAReal()
    {
        var parsed = JsonNode.Parse("{\"x\":1.5}")!.AsObject();
        Assert.Throws<InvalidDataException>(() => Plan.Int(parsed, "x"));
    }
}
