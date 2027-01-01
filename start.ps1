param([switch]$Build,[switch]$Test)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
. ./database/local.ps1
./database/setup.ps1
if ($Build -or !(Test-Path frontend/dist/browser/index.html)) {
 Push-Location frontend
 try {
  if (!(Test-Path node_modules/.bin/ng.cmd)) {
   npm.cmd ci --prefer-offline --no-audit --no-fund
   if($LASTEXITCODE){throw 'npm ci failed'}
  }
  npm.cmd run build
  if($LASTEXITCODE){throw 'Angular build failed'}
 } finally {Pop-Location}
}
if ($Build -or !(Test-Path backend/bin/Debug/net10.0/FieldSync.dll) -or $Test) {
 dotnet build tests
 if($LASTEXITCODE){throw 'API or test build failed'}
}
if ($Test) {
 ./tests/run.ps1 integration
 return
}
$env:ASPNETCORE_WEBROOT="$PWD\frontend\dist\browser"
Write-Host 'FieldSync http://127.0.0.1:5090   Swagger http://127.0.0.1:5090/swagger'
dotnet backend/bin/Debug/net10.0/FieldSync.dll
