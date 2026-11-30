Add-Type -AssemblyName System.Drawing
foreach ($size in 192,512) {
  $canvas = [Drawing.Bitmap]::new($size,$size)
  $g = [Drawing.Graphics]::FromImage($canvas)
  $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.ScaleTransform($size/100.0,$size/100.0)
  $g.Clear([Drawing.ColorTranslator]::FromHtml('#244C3E'))
  $line = [Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml('#E8F2BC'),4.5)
  $line.StartCap = $line.EndCap = [Drawing.Drawing2D.LineCap]::Round
  $path = [Drawing.Drawing2D.GraphicsPath]::new()
  $path.AddBezier(50,72,44,66,24,53,24,39)
  $path.AddBezier(24,39,24,23,42,25,50,37)
  $path.AddBezier(50,37,58,25,76,23,76,39)
  $path.AddBezier(76,39,76,53,56,66,50,72)
  $g.DrawPath($line,$path)
  $g.DrawLine($line,50,43,50,61)
  $g.DrawLine($line,43,49,57,49)
  $dir = Join-Path $PSScriptRoot '../public'
  [IO.Directory]::CreateDirectory($dir) | Out-Null
  $canvas.Save((Join-Path $dir "icon-$size.png"), [Drawing.Imaging.ImageFormat]::Png)
  $path.Dispose()
  $line.Dispose()
  $g.Dispose()
  $canvas.Dispose()
}
