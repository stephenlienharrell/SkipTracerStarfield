// Copied from tools/records/SkTrRecords/MediumEncoding.cs (WP-141/FID; same Mutagen pin) for the WP-015 test plugins.
// The CK-native FormID encoding for a medium plugin's own records (FID change, docs/parts/FID/research.md).
//
// Starfield counts a plugin's masters per style: full masters take the top byte 00..; medium masters take
// FD <medium index> xxxx. A medium plugin's own records are FD <number of medium masters> xxxx: FD01xxxx for
// SkipTracer.esm with Starfield.esm (full) and SFBGS003.esm (medium). The Creation Kit writes them so when it saves a
// medium .esm (bor FH-3 mode A) and SF1Edit treats any other own form as a HITME (xEdit GetFileFileID).
//
// Mutagen 0.54.4 already encodes this way, but only for the plugins in a hard-coded list:
// SeparatedMasterPackage._starfieldMasters ("Hack until this is better understood"; Bethesda's medium masters).
// Every other plugin's own records go to the full list (01xxxxxx here), which is what the old flag-only convert
// shipped. Register() adds our plugin to that list, so Mutagen's own writer encodes every FormID of the plugin
// (record headers, group labels and every FormID field) in the medium style. Reading needs no registration: an FD
// index past the medium masters already resolves to the plugin itself.
// Pinned to Mutagen.Bethesda.Starfield [0.54.4]; if the field is gone or changes type the write fails with
// E_MUTAGEN_MEDIUM instead of silently writing 01xxxxxx (tools/records/SkTrRecords.Tests MediumEncodingTests).
using System.Reflection;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Masters;

namespace SkTrShips015;

public static class MediumEncoding
{
    public const string FieldName = "_starfieldMasters";
    static readonly object Gate = new();

    static HashSet<ModKey> List()
    {
        var field = typeof(SeparatedMasterPackage).GetField(FieldName, BindingFlags.NonPublic | BindingFlags.Static);
        if (field?.GetValue(null) is not HashSet<ModKey> set)
            throw new InvalidOperationException(
                $"E_MUTAGEN_MEDIUM: Mutagen's SeparatedMasterPackage.{FieldName} (HashSet<ModKey>) was not found; this Mutagen " +
                "version cannot be told to write a medium plugin's own records as FD<medium count>xxxx. Re-check docs/parts/FID/research.md before changing the pin.");
        return set;
    }

    /// <summary>Make Mutagen encode this plugin's own records in its own (medium) style. Idempotent.</summary>
    public static void Register(ModKey modKey)
    {
        lock (Gate) List().Add(modKey);
    }

    public static bool IsRegistered(ModKey modKey)
    {
        lock (Gate) return List().Contains(modKey);
    }

    /// <summary>Test helper: undo Register (so a test can show the unregistered behaviour).</summary>
    public static void Unregister(ModKey modKey)
    {
        lock (Gate) List().Remove(modKey);
    }
}
