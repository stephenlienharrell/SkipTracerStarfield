// Master file names in our TES4 header, spelled as the config spells them (wp-017 b23).
// The game's SFBGS003.esm names its master "starfield.esm" in lower case. Mutagen reads that spelling into the ModKey
// of every link in a copied SFBGS003 record and, as ModKeys compare without case, may write it into our header
// (MAST "starfield.esm"), so the dump and every check that compared master names with case refused the build
// (E_MASTERS_DIFF, then E_MASTER_NOT_ALLOWED). Windows file names are case-insensitive, so both spellings load the
// same file; we write the canonical spelling and compare without case everywhere. The respell changes only MAST
// bytes of the same length (same letters, other case), so no size or offset moves.
using System.Text;

namespace SkTrRecords;

public static class MasterCase
{
    /// <summary>The MAST names of a plugin's TES4 header, in order.</summary>
    public static string[] Read(string path) => Masts(File.ReadAllBytes(path)).Select(m => m.Name).ToArray();

    /// <summary>
    /// Rewrites every MAST name that equals one of <paramref name="canonical"/> without regard to case but differs
    /// in case, to that spelling. Returns how many names were changed (0 leaves the file untouched).
    /// </summary>
    public static int Respell(string path, IEnumerable<string> canonical)
    {
        var want = canonical.ToList();
        var data = File.ReadAllBytes(path);
        var changed = 0;
        foreach (var (name, offset) in Masts(data))
        {
            var c = want.FirstOrDefault(w => string.Equals(w, name, StringComparison.OrdinalIgnoreCase));
            if (c == null || c == name) continue;
            var bytes = Encoding.UTF8.GetBytes(c);
            if (bytes.Length != Encoding.UTF8.GetByteCount(name))
                throw new InvalidDataException($"E_MASTER_CASE: cannot respell master {name} as {c} (byte lengths differ)");
            bytes.CopyTo(data, offset);
            changed++;
        }
        if (changed > 0) File.WriteAllBytes(path, data);
        return changed;
    }

    static List<(string Name, int Offset)> Masts(byte[] d)
    {
        if (d.Length < 24 || Encoding.ASCII.GetString(d, 0, 4) != "TES4")
            throw new InvalidDataException("E_NOT_PLUGIN: file does not start with a TES4 record");
        var end = 24 + (int)BitConverter.ToUInt32(d, 4);
        var o = 24;
        uint? big = null;
        var res = new List<(string, int)>();
        while (o + 6 <= end)
        {
            var typ = Encoding.ASCII.GetString(d, o, 4);
            int sz = BitConverter.ToUInt16(d, o + 4);
            o += 6;
            if (big != null) { sz = (int)big.Value; big = null; }
            if (typ == "XXXX") big = BitConverter.ToUInt32(d, o);
            else if (typ == "MAST")
            {
                var n = Array.IndexOf(d, (byte)0, o, sz);
                res.Add((Encoding.UTF8.GetString(d, o, (n < 0 ? o + sz : n) - o), o));
            }
            o += sz;
        }
        return res;
    }
}
