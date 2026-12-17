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

    public static double Num(JsonObject o, string k) => o[k] is JsonValue v ? AsDouble(v, k) : 0.0;

    public static long Int(JsonObject o, string k) => o[k] is JsonValue v ? AsLong(v, k) : 0;

    // A parsed plan holds JsonElement numbers; a plan built in code (the tests) holds the CLR type it was given
    // (an int literal is Int32). GetValue<T> converts only between equal types, so read either form here.
    static long AsLong(JsonValue v, string k)
    {
        if (v.TryGetValue<long>(out var l)) return l;
        if (v.TryGetValue<int>(out var i)) return i;
        if (v.TryGetValue<uint>(out var u)) return u;
        if (v.TryGetValue<short>(out var s)) return s;
        if (v.TryGetValue<byte>(out var b)) return b;
        throw new InvalidDataException($"E_TYPE: {k} is not an integer");
    }

    static double AsDouble(JsonValue v, string k)
    {
        if (v.TryGetValue<double>(out var d)) return d;
        if (v.TryGetValue<float>(out var f)) return f;
        if (v.TryGetValue<decimal>(out var m)) return (double)m;
        return AsLong(v, k);
    }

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
