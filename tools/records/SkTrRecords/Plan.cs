// Small typed readers over the plan JSON (System.Text.Json.Nodes), shared by the writer and the tests.
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;

namespace SkTrRecords;

public static class Plan
{
    public static JsonObject Load(string path) =>
        JsonNode.Parse(File.ReadAllText(path))?.AsObject() ?? throw new InvalidDataException($"E_PARSE: {path} is not a JSON object");

    public static string? Str(JsonObject o, string k) => o[k] is JsonValue v ? v.GetValue<string>() : null;

    public static bool HasValue(JsonObject o, string k) => o[k] is JsonValue;

    public static double Num(JsonObject o, string k) => o[k] is JsonValue v ? v.GetValue<double>() : 0.0;

    public static long Int(JsonObject o, string k) => o[k] is JsonValue v ? v.GetValue<long>() : 0;

    public static bool Bool(JsonObject o, string k) => o[k] is JsonValue v && v.GetValue<bool>();

    public static JsonArray Arr(JsonObject o, string k) => o[k] as JsonArray ?? new JsonArray();

    /// <summary>A "XXXXXX:Plugin.esm" link (the plan always writes full FormKeys).</summary>
    public static FormKey Key(JsonObject o, string k) =>
        FormKey.Factory(Str(o, k) ?? throw new InvalidDataException($"E_REQUIRED: {k}"));

    public static FormKey? KeyOrNull(JsonObject o, string k) => Str(o, k) is { } s ? FormKey.Factory(s) : null;

    /// <summary>A bare local FormID ("000800") in the given mod.</summary>
    public static FormKey Key(JsonObject o, string k, ModKey mod) =>
        new FormKey(mod, Convert.ToUInt32(Str(o, k) ?? throw new InvalidDataException($"E_REQUIRED: {k}"), 16));

    public static T Enum<T>(JsonObject o, string k) where T : struct, System.Enum =>
        System.Enum.Parse<T>(Str(o, k) ?? throw new InvalidDataException($"E_REQUIRED: {k}"), ignoreCase: false);

    /// <summary>A list of single-bit enum names ORed together (the planner rejects multi-bit names).</summary>
    public static T Flags<T>(JsonObject o, string k) where T : struct, System.Enum
    {
        ulong v = 0;
        foreach (var n in Arr(o, k)) v |= Convert.ToUInt64(System.Enum.Parse<T>(n!.GetValue<string>(), ignoreCase: false));
        return (T)System.Enum.ToObject(typeof(T), v);
    }

    /// <summary>The single-bit names set in a flags value, sorted ordinally (the planner's order).</summary>
    public static JsonArray FlagNames<T>(T value) where T : struct, System.Enum
    {
        var v = Convert.ToUInt64(value);
        var names = System.Enum.GetValues<T>()
            .Select(e => (Bits: Convert.ToUInt64(e), Name: System.Enum.GetName(e)!))
            .Where(e => e.Bits != 0 && (e.Bits & (e.Bits - 1)) == 0 && (v & e.Bits) == e.Bits)
            .Select(e => e.Name)
            .Distinct()
            .OrderBy(n => n, StringComparer.Ordinal);
        return new JsonArray(names.Select(n => (JsonNode)JsonValue.Create(n)!).ToArray());
    }
}
