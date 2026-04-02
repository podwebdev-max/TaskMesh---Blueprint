param(
  [string]$BaseUrl = $env:BASE_URL
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($BaseUrl)) {
  Write-Error "Set BASE_URL to your TaskMesh site URL."
  exit 1
}

$BaseUrl = $BaseUrl.TrimEnd("/")
$Version = if ($env:CONNECTOR_VERSION) { $env:CONNECTOR_VERSION } else { "v0.1.0" }
$PairingMode = if ($env:PAIRING_MODE) { $env:PAIRING_MODE } else { "browser" }

$arch = $env:PROCESSOR_ARCHITECTURE
switch -Regex ($arch) {
  "AMD64" { $suffix = "windows-amd64" }
  "ARM64" { $suffix = "windows-arm64" }
  default {
    Write-Error "Unsupported CPU architecture: $arch"
    exit 1
  }
}

$installRoot = Join-Path $env:APPDATA "TaskMesh"
$binDir = Join-Path $installRoot "bin"
$binPath = Join-Path $binDir "taskmesh-connector.exe"
$cfgDir = Join-Path $env:APPDATA "TaskMesh"
$envFile = Join-Path $cfgDir "connector.env"
$binUrl = "$BaseUrl/releases/connector/$Version/taskmesh-connector-$suffix.exe"
$taskName = "TaskMesh Connector"

New-Item -ItemType Directory -Force -Path $binDir | Out-Null
New-Item -ItemType Directory -Force -Path $cfgDir | Out-Null

@"
BACKEND_URL=$BaseUrl
PAIRING_MODE=$PairingMode
"@ | Set-Content -Path $envFile -Encoding ASCII

Write-Host "Downloading connector ($suffix)..."
Invoke-WebRequest -UseBasicParsing -Uri $binUrl -OutFile "$binPath.download"
Move-Item -Force "$binPath.download" $binPath

$taskAction = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-WindowStyle Hidden -ExecutionPolicy Bypass -Command `"Get-Content '$envFile' | ForEach-Object { if (`$_ -match '^(.*?)=(.*)$') { [Environment]::SetEnvironmentVariable(`$matches[1], `$matches[2], 'Process') } }; & '$binPath'`""
$taskTrigger = New-ScheduledTaskTrigger -AtLogOn
$taskSettings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -StartWhenAvailable
Register-ScheduledTask -TaskName $taskName -Action $taskAction -Trigger $taskTrigger -Settings $taskSettings -Force | Out-Null
Start-ScheduledTask -TaskName $taskName

$completeUrl = "$BaseUrl/install/windows/complete"
Start-Process $completeUrl | Out-Null

Write-Host ""
Write-Host "Done. The connector runs in the background and will try to open a browser tab to approve this Windows computer."
Write-Host "If you need help, open: $completeUrl"
Write-Host "Task check: Get-ScheduledTask -TaskName '$taskName'"
