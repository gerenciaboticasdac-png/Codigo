# Run as Administrator
# This script downloads NSSM, extracts it and installs the notifier as a Windows service.
# Edit $NodePath and $AppPath if needed.

$ErrorActionPreference = 'Stop'

# Paths
$NodePath = 'C:\Program Files\nodejs\node.exe'
$AppPath = 'C:\Users\GerenciaBoticas\Documents\Visual Studio\Codigo'
$Notifier = Join-Path $AppPath 'notifier.js'
$NssmDir = 'C:\nssm'
$NssmZip = Join-Path $env:TEMP 'nssm.zip'

Write-Host 'Creating NSSM folder' -ForegroundColor Green
if (!(Test-Path $NssmDir)) { New-Item -ItemType Directory -Path $NssmDir -Force | Out-Null }

Write-Host 'Downloading NSSM...' -ForegroundColor Green
Invoke-WebRequest -Uri 'https://nssm.cc/release/nssm-2.24.zip' -OutFile $NssmZip

Write-Host 'Extracting NSSM...' -ForegroundColor Green
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::ExtractToDirectory($NssmZip, $env:TEMP)
$found = Get-ChildItem -Path $env:TEMP -Filter nssm.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
if ($found) { Copy-Item $found.FullName -Destination (Join-Path $NssmDir 'nssm.exe') -Force }

Write-Host 'Installing service drpronto-notifier' -ForegroundColor Green
$NssmExe = Join-Path $NssmDir 'nssm.exe'
& $NssmExe install drpronto-notifier $NodePath $Notifier
& $NssmExe set drpronto-notifier AppDirectory $AppPath
& $NssmExe start drpronto-notifier

Write-Host 'Service installed and started.' -ForegroundColor Green
