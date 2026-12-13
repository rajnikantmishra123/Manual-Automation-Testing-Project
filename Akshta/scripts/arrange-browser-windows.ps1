param(
  [Parameter(Mandatory = $true)]
  [string[]]$BrowserNames
)

Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System;
using System.Runtime.InteropServices;

public static class BrowserWindowPosition {
  [DllImport("user32.dll")]
  public static extern bool SetWindowPos(
    IntPtr hWnd,
    IntPtr hWndInsertAfter,
    int x,
    int y,
    int width,
    int height,
    uint flags
  );
}
'@

$browserDefinitions = @{
  chromium = @{ ProcessName = 'chrome'; TitlePattern = '*Google Chrome for Testing*' }
  firefox = @{ ProcessName = 'firefox'; TitlePattern = 'Nightly' }
  webkit = @{ ProcessName = 'Playwright'; TitlePattern = 'Playwright' }
  brave = @{ ProcessName = 'brave'; TitlePattern = 'about:blank - Brave' }
  edge = @{ ProcessName = 'msedge'; TitlePattern = '*Microsoft*Edge*' }
}

function Get-BrowserProcess([hashtable]$Definition) {
  $deadline = (Get-Date).AddSeconds(60)

  while ((Get-Date) -lt $deadline) {
    $process = Get-Process -Name $Definition.ProcessName `
      -ErrorAction SilentlyContinue |
      Where-Object {
        $_.MainWindowHandle -ne [IntPtr]::Zero -and
        $_.MainWindowTitle -like $Definition.TitlePattern
      } |
      Sort-Object StartTime -Descending |
      Select-Object -First 1

    if ($process) {
      return $process
    }

    Start-Sleep -Milliseconds 250
  }

  return $null
}

$workingArea = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$columnWidth = [int][Math]::Floor($workingArea.Width / 3)
$browserNames = @(
  $BrowserNames |
  ForEach-Object { $_.Split(',') } |
  ForEach-Object { $_.Trim() } |
  Where-Object { $_ }
)

if ($browserNames.Count -ne 3) {
  throw 'Exactly three browser names are required'
}

$positions = @(
  @{ Name = $browserNames[0]; X = $workingArea.X },
  @{ Name = $browserNames[1]; X = $workingArea.X + $columnWidth },
  @{ Name = $browserNames[2]; X = $workingArea.X + ($columnWidth * 2) }
)

foreach ($position in $positions) {
  $browserName = $position.Name
  $definition = $browserDefinitions[$browserName]
  $process = Get-BrowserProcess $definition

  if (-not $process) {
    throw "No browser window found for $browserName"
  }

  $flags = [uint32]0x0040 -bor [uint32]0x0004
  $placed = [BrowserWindowPosition]::SetWindowPos(
    $process.MainWindowHandle,
    [IntPtr]::Zero,
    $position.X,
    $workingArea.Y,
    $columnWidth,
    $workingArea.Height,
    $flags
  )

  if (-not $placed) {
    throw "Could not arrange $($position.Name) window"
  }
}
