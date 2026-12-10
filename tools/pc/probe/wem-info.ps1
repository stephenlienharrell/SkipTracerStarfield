# wem-info.ps1 <file...>: RIFF fmt fields of a .wem/.wav (format tag, channels, rate, duration) without vgmstream.
param([Parameter(ValueFromRemainingArguments)][string[]]$Files)
foreach ($f in $Files) {
    $b = [IO.File]::ReadAllBytes($f)
    $riff = [Text.Encoding]::ASCII.GetString($b, 0, 4)
    $o = 12; $fmt = $null; $dataLen = 0; $samples = $null
    while ($o + 8 -le $b.Length) {
        $id = [Text.Encoding]::ASCII.GetString($b, $o, 4); $len = [BitConverter]::ToUInt32($b, $o + 4)
        if ($id -eq 'fmt ') { $fmt = @{ tag = '0x{0:X4}' -f [BitConverter]::ToUInt16($b, $o + 8); ch = [BitConverter]::ToUInt16($b, $o + 10); rate = [BitConverter]::ToUInt32($b, $o + 12); avg = [BitConverter]::ToUInt32($b, $o + 16); bits = [BitConverter]::ToUInt16($b, $o + 22) }
            if ($fmt.tag -eq '0xFFFF' -and $len -ge 0x18 + 4) { $samples = [BitConverter]::ToUInt32($b, $o + 8 + 0x18) } }
        if ($id -eq 'data') { $dataLen = $len }
        $o += 8 + $len + ($len % 2)
    }
    $dur = if ($samples) { [Math]::Round($samples / $fmt.rate, 3) } elseif ($fmt -and $fmt.avg) { [Math]::Round($dataLen / $fmt.avg, 3) } else { 'n/a' }
    "{0}  {1}  riff={2} tag={3} ch={4} rate={5} bits={6} avgBps={7} data={8} dur_s={9}" -f (Split-Path $f -Leaf), $b.Length, $riff, $fmt.tag, $fmt.ch, $fmt.rate, $fmt.bits, $fmt.avg, $dataLen, $dur
}
