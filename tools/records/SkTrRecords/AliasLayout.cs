// Quest alias subrecord layout (WP-206). Every vanilla Starfield quest alias carries ALFG (xEdit: "Orbit Altitude
// Mult", a float, 0.0 in every vanilla alias read) right after FNAM, and every vanilla reference alias carries VTCK
// ("Voice Types", NULL when unset; xEdit wbDefinitionsSF1 marks it SetRequired) just before ALED. Mutagen 0.54.4
// models both as nullable fields and writes neither unless set, so the WP-021 b12 plugin had neither: on its 2-alias
// quest the game returned the alias with ID 1 for GetAlias(0) and None for GetAlias(1). "vanilla" is the generator's
// layout for every real plugin; the others exist only to rebuild the broken shapes for the WP-206 in-game test
// (the planner allows them only with the config flag allowAliasLayoutProbe).
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Starfield;

namespace SkTrRecords;

public readonly record struct AliasLayout(bool Alfg, bool Vtck)
{
    public static AliasLayout Parse(string? name) => name switch
    {
        null or "vanilla" => new(true, true),
        "noVtck" => new(true, false),
        "noAlfg" => new(false, true),
        "b12" => new(false, false),
        _ => throw new InvalidDataException($"E_ENUM: alias layout {name}"),
    };

    /// <summary>The layout name of a reference alias read back: ALFG present and 0, VTCK present and NULL.</summary>
    public static string Of(IQuestReferenceAliasGetter a)
    {
        if (a.ALFG is { } f && f != 0) return $"other:alfg={f}";
        var vt = a.VoiceTypes.FormKeyNullable;
        if (vt is { } k && !k.IsNull) return $"other:vtck={k}";
        return Name(a.ALFG.HasValue, vt.HasValue, reference: true);
    }

    /// <summary>The layout name of a location alias read back (no VTCK in a location alias).</summary>
    public static string Of(IQuestLocationAliasGetter a)
    {
        if (a.ALFG is { } f && f != 0) return $"other:alfg={f}";
        return Name(a.ALFG.HasValue, true, reference: false);
    }

    static string Name(bool alfg, bool vtck, bool reference) => (alfg, vtck) switch
    {
        (true, true) => "vanilla",
        (true, false) => "noVtck",
        (false, true) => reference ? "noAlfg" : "b12",
        (false, false) => "b12",
    };
}
