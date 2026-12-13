param(
  [Parameter(Mandatory = $true)]
  [string]$StopFile
)

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$output = [Console]::OpenStandardOutput()

try {
  while (-not (Test-Path -LiteralPath $StopFile)) {
    $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
    $bitmap = New-Object System.Drawing.Bitmap(
      $bounds.Width,
      $bounds.Height
    )
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)

    try {
      $graphics.CopyFromScreen(
        $bounds.Location,
        [System.Drawing.Point]::Empty,
        $bounds.Size
      )

      $stream = New-Object System.IO.MemoryStream
      try {
        $bitmap.Save(
          $stream,
          [System.Drawing.Imaging.ImageFormat]::Jpeg
        )
        $bytes = $stream.ToArray()
        $output.Write($bytes, 0, $bytes.Length)
        $output.Flush()
      } finally {
        $stream.Dispose()
      }
    } finally {
      $graphics.Dispose()
      $bitmap.Dispose()
    }

    Start-Sleep -Milliseconds 33
  }
} finally {
  $output.Close()
}
