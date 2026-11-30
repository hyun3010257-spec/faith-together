Add-Type -AssemblyName System.Drawing
foreach ($size in 192,512) {
  $canvas = [Drawing.Bitmap]::new($size,$size)
  $g = [Drawing.Graphics]::FromImage($canvas)
  $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.ScaleTransform($size/100.0,$size/100.0)
  $g.Clear([Drawing.ColorTranslator]::FromHtml('#244C3E'))
  $line = [Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml('#E8F2BC'),4.5)
  $line.StartCap = $line.EndCap = [Drawing.Drawing2D.LineCap]::Round
  $g.DrawEllipse($line,37,37,26,26)
  foreach ($index in 0..7) {
    $angle = $index * [Math]::PI / 4
    $g.DrawLine($line, [single](50+21*[Math]::Cos($angle)), [single](50+21*[Math]::Sin($angle)), [single](50+31*[Math]::Cos($angle)), [single](50+31*[Math]::Sin($angle)))
  }
  $dir = Join-Path $PSScriptRoot '../public'
  [IO.Directory]::CreateDirectory($dir) | Out-Null
  $canvas.Save((Join-Path $dir "icon-$size.png"), [Drawing.Imaging.ImageFormat]::Png)
  $line.Dispose()
  $g.Dispose()
  $canvas.Dispose()
}
