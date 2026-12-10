# strings.ps1 <file> <outFile> [minLen]: ASCII and UTF-16LE printable runs, one per line, "A " or "U " prefixed.
param([string]$File, [string]$Out, [int]$Min = 5)
Add-Type -TypeDefinition @'
using System; using System.IO; using System.Text;
public static class SkStr {
  static bool P(int c) { return c >= 0x20 && c < 0x7f; }
  public static void Dump(string f, string o, int min) {
    byte[] b = File.ReadAllBytes(f);
    using (var w = new StreamWriter(o, false, new UTF8Encoding(false))) {
      var sb = new StringBuilder();
      for (int i = 0; i < b.Length; i++) { if (P(b[i])) sb.Append((char)b[i]); else { if (sb.Length >= min) w.WriteLine("A " + sb); sb.Clear(); } }
      if (sb.Length >= min) w.WriteLine("A " + sb);
      for (int s = 0; s < 2; s++) { sb.Clear();
        for (int i = s; i + 1 < b.Length; i += 2) { if (b[i+1] == 0 && P(b[i])) sb.Append((char)b[i]); else { if (sb.Length >= min) w.WriteLine("U " + sb); sb.Clear(); } }
        if (sb.Length >= min) w.WriteLine("U " + sb); }
    }
  }
}
'@
[SkStr]::Dump($File, $Out, $Min)
