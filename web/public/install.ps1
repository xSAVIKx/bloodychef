# BloodyChef (bchef) installer for Windows x86_64.
# Usage:
#   irm https://xsavikx.github.io/bloodychef/install.ps1 | iex
# Options (env vars):
#   $env:BCHEF_VERSION      Release tag to install (default: latest)
#   $env:BCHEF_INSTALL_DIR  Target directory (default: %LOCALAPPDATA%\BloodyChef\bin)
#   $env:BCHEF_NO_PATH      Set to 1 to skip updating user PATH

$ErrorActionPreference = "Stop"

$Repo = "xSAVIKx/bloodychef"
$Version = if ($env:BCHEF_VERSION) { $env:BCHEF_VERSION } else { "latest" }
$InstallDir = if ($env:BCHEF_INSTALL_DIR) { $env:BCHEF_INSTALL_DIR } else { Join-Path $env:LOCALAPPDATA "BloodyChef\bin" }
$Archive = "bloodychef-windows-x86_64.zip"

if ($Version -eq "latest") {
  $BaseUrl = "https://github.com/$Repo/releases/latest/download"
} else {
  $BaseUrl = "https://github.com/$Repo/releases/download/$Version"
}

$TempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("bloodychef-" + [System.Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $TempDir | Out-Null

try {
  $ArchivePath = Join-Path $TempDir $Archive
  $SumsPath = Join-Path $TempDir "SHA256SUMS.txt"

  Write-Host "Downloading $Archive ($Version)..."
  Invoke-WebRequest -Uri "$BaseUrl/$Archive" -OutFile $ArchivePath -UseBasicParsing
  Invoke-WebRequest -Uri "$BaseUrl/SHA256SUMS.txt" -OutFile $SumsPath -UseBasicParsing

  $ExpectedLine = Get-Content $SumsPath | Where-Object { $_ -match [regex]::Escape($Archive) } | Select-Object -First 1
  if (-not $ExpectedLine) {
    throw "Checksum for $Archive not found in SHA256SUMS.txt."
  }
  $ExpectedHash = ($ExpectedLine -split '\s+')[0].ToLowerInvariant()
  $ActualHash = (Get-FileHash -Path $ArchivePath -Algorithm SHA256).Hash.ToLowerInvariant()

  if ($ActualHash -ne $ExpectedHash) {
    throw "SHA-256 verification failed for $Archive.`n  expected: $ExpectedHash`n  actual:   $ActualHash"
  }
  Write-Host "SHA-256 verified."

  New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
  Expand-Archive -Path $ArchivePath -DestinationPath $InstallDir -Force

  Write-Host "Installed BloodyChef to ${InstallDir}:"
  Get-ChildItem -Path $InstallDir -Filter "bchef*.exe" | ForEach-Object {
    Write-Host "  - $($_.FullName)"
  }

  if ($env:BCHEF_NO_PATH -ne "1") {
    $UserPath = [Environment]::GetEnvironmentVariable("Path", "User")
    $PathParts = if ($UserPath) { $UserPath -split ';' | Where-Object { $_ -ne '' } } else { @() }
    if ($PathParts -notcontains $InstallDir) {
      $NewPath = ($PathParts + $InstallDir) -join ';'
      [Environment]::SetEnvironmentVariable("Path", $NewPath, "User")
      $env:Path = "$InstallDir;$env:Path"
      Write-Host ""
      Write-Host "Added $InstallDir to your user PATH. Restart open terminals to use 'bchef' directly."
    }
  }

  Write-Host ""
  Write-Host "Try it:"
  Write-Host '  "Hello, BloodyChef!" | bchef to-base64'
} finally {
  Remove-Item -Path $TempDir -Recurse -Force -ErrorAction SilentlyContinue
}
