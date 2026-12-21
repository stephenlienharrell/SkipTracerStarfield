// wp-017 b23: the game's SFBGS003.esm names its master "starfield.esm"; our header must still say "Starfield.esm"
// (the config's spelling) and a truly different master must stay as it is (so the checks still refuse it).
using System.Text;
using Mutagen.Bethesda.Plugins;
using Xunit;

namespace SkTrRecords.Tests;

public class MasterCaseTests
{
    static byte[] Plugin(params string[] masters)
    {
        var body = new List<byte>();
        void Sub(string t, byte[] b) { body.AddRange(Encoding.ASCII.GetBytes(t)); body.AddRange(BitConverter.GetBytes((ushort)b.Length)); body.AddRange(b); }
        Sub("HEDR", new byte[12]);
        foreach (var m in masters) { Sub("MAST", Encoding.UTF8.GetBytes(m + "\0")); Sub("DATA", new byte[8]); }
        var head = new List<byte>(Encoding.ASCII.GetBytes("TES4"));
        head.AddRange(BitConverter.GetBytes((uint)body.Count));
        head.AddRange(new byte[16]);
        return head.Concat(body).Concat(Encoding.ASCII.GetBytes("GRUPtail")).ToArray();
    }

    [Fact]
    public void ModKeysCompareWithoutCase() // the writer and the copy remap rely on it
    {
        Assert.Equal(ModKey.FromFileName("Starfield.esm"), ModKey.FromFileName("starfield.esm"));
        Assert.NotEqual(ModKey.FromFileName("Starfield.esm"), ModKey.FromFileName("BlueprintShips-Starfield.esm"));
    }

    [Fact]
    public void LowerCaseMasterIsRespelledAndNothingElseMoves()
    {
        var path = RoundTripTests.Temp("lower.esp");
        var before = Plugin("starfield.esm", "SFBGS003.esm");
        File.WriteAllBytes(path, before);
        Assert.Equal(1, MasterCase.Respell(path, new[] { "Starfield.esm", "SFBGS003.esm" }));
        Assert.Equal(new[] { "Starfield.esm", "SFBGS003.esm" }, MasterCase.Read(path));
        var after = File.ReadAllBytes(path);
        Assert.Equal(before.Length, after.Length);
        var diff = Enumerable.Range(0, before.Length).Where(i => before[i] != after[i]).ToList();
        Assert.Single(diff); // only the 's' of starfield.esm
        Assert.Equal(0, MasterCase.Respell(path, new[] { "Starfield.esm", "SFBGS003.esm" })); // idempotent
    }

    [Fact]
    public void ControlDifferentMasterIsLeftAlone()
    {
        var path = RoundTripTests.Temp("other.esp");
        File.WriteAllBytes(path, Plugin("BlueprintShips-Starfield.esm", "Starfeld.esm"));
        Assert.Equal(0, MasterCase.Respell(path, new[] { "Starfield.esm", "SFBGS003.esm" }));
        Assert.Equal(new[] { "BlueprintShips-Starfield.esm", "Starfeld.esm" }, MasterCase.Read(path));
    }
}
