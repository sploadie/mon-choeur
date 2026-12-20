# Generates the PNG app icons (Windows PowerShell, System.Drawing). Run from the repo root:
#   powershell -ExecutionPolicy Bypass -File scripts/make-icons.ps1
# The same drawing exists as icons/favicon.svg.
Add-Type -AssemblyName System.Drawing

$bg = [System.Drawing.ColorTranslator]::FromHtml('#2F5D62')
$bg2 = [System.Drawing.ColorTranslator]::FromHtml('#3D7A7F')
$fg = [System.Drawing.ColorTranslator]::FromHtml('#FAF6EF')
$glow = [System.Drawing.ColorTranslator]::FromHtml('#E8B54D')

function New-Icon([int]$size, [double]$content, [string]$path) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $bg2, $bg, 90)
  $g.FillRectangle($brush, $rect)

  # Content drawn in a 100x100 box, scaled to $content of the icon and centred.
  $s = $size * $content / 100.0
  $o = ($size - 100 * $s) / 2.0
  $P = { param($x, $y) New-Object System.Drawing.PointF(($o + $x * $s), ($o + $y * $s)) }

  # Warm glow behind the notes (the "lantern").
  $glowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(70, $glow))
  $g.FillEllipse($glowBrush, [single]($o + 14 * $s), [single]($o + 10 * $s), [single](72 * $s), [single](72 * $s))

  $fgBrush = New-Object System.Drawing.SolidBrush($fg)
  # Note heads
  $g.FillEllipse($fgBrush, [single]($o + 22 * $s), [single]($o + 62 * $s), [single](24 * $s), [single](18 * $s))
  $g.FillEllipse($fgBrush, [single]($o + 58 * $s), [single]($o + 54 * $s), [single](24 * $s), [single](18 * $s))
  # Stems
  $g.FillRectangle($fgBrush, [single]($o + 40 * $s), [single]($o + 26 * $s), [single](6 * $s), [single](46 * $s))
  $g.FillRectangle($fgBrush, [single]($o + 76 * $s), [single]($o + 18 * $s), [single](6 * $s), [single](46 * $s))
  # Beam
  $beam = [System.Drawing.PointF[]]@((& $P 40 26), (& $P 82 18), (& $P 82 30), (& $P 40 38))
  $g.FillPolygon($fgBrush, $beam)

  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

$out = Join-Path (Get-Location) 'icons'
New-Item -ItemType Directory -Force $out | Out-Null
New-Icon 180 0.78 (Join-Path $out 'apple-touch-icon.png')
New-Icon 192 0.78 (Join-Path $out 'icon-192.png')
New-Icon 512 0.78 (Join-Path $out 'icon-512.png')
New-Icon 512 0.58 (Join-Path $out 'icon-maskable-512.png')
New-Icon 32 0.9 (Join-Path $out 'icon-32.png')
Write-Output "Icons written to $out"
