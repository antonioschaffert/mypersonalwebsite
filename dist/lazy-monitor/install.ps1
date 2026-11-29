# lazy-monitor installer (Windows)
#   irm https://tonyschaffert.com/lazy-monitor/install.ps1 | iex
# Downloads the tool into %USERPROFILE%\lazy-monitor and seeds a config. Sends nothing.
$ErrorActionPreference = "Stop"

$Base = "https://tonyschaffert.com/lazy-monitor"
$Dir  = if ($env:LAZY_MONITOR_DIR) { $env:LAZY_MONITOR_DIR } else { Join-Path $HOME "lazy-monitor" }

Write-Host "lazy-monitor: installing to $Dir"

$py = Get-Command python -ErrorAction SilentlyContinue
if (-not $py) { $py = Get-Command python3 -ErrorAction SilentlyContinue }
if (-not $py) {
  Write-Host "Python 3 is required. Install it from https://www.python.org/downloads/ and re-run."
  exit 1
}

New-Item -ItemType Directory -Force -Path $Dir | Out-Null
Invoke-WebRequest "$Base/lazy_monitor.py"     -OutFile (Join-Path $Dir "lazy_monitor.py")
Invoke-WebRequest "$Base/config.example.json" -OutFile (Join-Path $Dir "config.example.json")

$cfg = Join-Path $Dir "config.json"
if (-not (Test-Path $cfg)) { Copy-Item (Join-Path $Dir "config.example.json") $cfg }

Write-Host ""
Write-Host "Installed. Next steps:"
Write-Host "  1. Edit your settings:   $cfg"
Write-Host "       On Windows set alert_via to 'ntfy' (phone push) or 'http' (text via a Mac hub)."
Write-Host "  2. Check the setup:      cd `"$Dir`"; python lazy_monitor.py doctor"
Write-Host "  3. Run it:               python lazy_monitor.py      (or: python lazy_monitor.py install)"
Write-Host ""
Write-Host "The bundled README explains the browser hook, the alert hub, and delivery options."
