# WP-205 P8: tracked mouth contact sheet from a p2-game.ps1 -LipsMod frame burst (scratch\WP205\p8-frames\<run>).
# Tracks the eyes+nose patch of a reference frame (SAD search, +-70 px) and crops the mouth below it every -Step frames.
# Windowless: reads files only. Used by eye: a talking mouth opens (teeth show), a still one keeps the same shape.
param([string]$Run='p2-run5',[int]$Block=0,[string]$RefFrame='say0-020',[int]$Rx=608,[int]$Ry=370,[int]$Rw=80,[int]$Rh=60,[int]$Step=3,[string]$Out)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging;
public static class TK {
  public static double[,] Luma(string path) {
    using (var b = new Bitmap(path)) {
      var d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
      var buf = new byte[d.Stride * b.Height]; System.Runtime.InteropServices.Marshal.Copy(d.Scan0, buf, 0, buf.Length);
      var l = new double[b.Height, b.Width];
      for (int y = 0; y < b.Height; y++) for (int x = 0; x < b.Width; x++) { int i = y * d.Stride + x * 3; l[y, x] = 0.114 * buf[i] + 0.587 * buf[i + 1] + 0.299 * buf[i + 2]; }
      b.UnlockBits(d); return l; } }
  public static double[] Find(double[,] r, int rx, int ry, int w, int h, double[,] f, int cx, int cy, int rad) {
    double best = 1e18; int bx = 0, by = 0; int H=f.GetLength(0), W=f.GetLength(1);
    for (int dy = -rad; dy <= rad; dy+=1) for (int dx = -rad; dx <= rad; dx+=1) {
      int fx=cx+dx, fy=cy+dy; if (fx<0||fy<0||fx+w>=W||fy+h>=H) continue;
      double s=0; for (int y=0;y<h;y+=2){ for(int x=0;x<w;x+=2) s+=Math.Abs(r[ry+y,rx+x]-f[fy+y,fx+x]); if (s>best) break; }
      if (s<best){best=s;bx=fx;by=fy;} }
    return new double[]{bx,by,best/((w/2)*(h/2))}; }
}
'@
$s="E:\SkipTracerDev\scratch\WP205\p8-frames\$Run"
$r=[TK]::Luma("$s\$RefFrame.png")
$fs=@(Get-ChildItem $s -Filter "say$Block-*.png" | Sort-Object Name)
$sel=@(); for($i=0;$i -lt $fs.Count;$i+=$Step){ $sel+=$fs[$i] }
$cw=120;$ch=70;$sc=2; $cols=9; $rows=[Math]::Ceiling($sel.Count/$cols)
$sheet=New-Object Drawing.Bitmap ([int]($cols*$cw*$sc)),([int]($rows*$ch*$sc)); $g=[Drawing.Graphics]::FromImage($sheet); $g.InterpolationMode='NearestNeighbor'
$cx=$Rx;$cy=$Ry;$k=0; $log=@()
foreach($f in $sel){ $l=[TK]::Luma($f.FullName); $t=[TK]::Find($r,$Rx,$Ry,$Rw,$Rh,$l,$cx,$cy,70); $cx=[int]$t[0];$cy=[int]$t[1]; $log+=('{0} at ({1},{2}) sad={3:N1}' -f $f.BaseName,$cx,$cy,$t[2])
  $b=[Drawing.Bitmap]::FromFile($f.FullName); $g.DrawImage($b,(New-Object Drawing.Rectangle (($k%$cols)*$cw*$sc),([Math]::Floor($k/$cols)*$ch*$sc),($cw*$sc),($ch*$sc)),(New-Object Drawing.Rectangle ($cx+$Rw/2-$cw/2),($cy+$Rh+12),$cw,$ch),'Pixel'); $b.Dispose(); $k++ }
$g.Dispose(); $sheet.Save($Out); $log -join "`n"


