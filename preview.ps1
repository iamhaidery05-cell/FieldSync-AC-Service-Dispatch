. ./database/local.ps1
$env:ASPNETCORE_WEBROOT="$PWD\frontend\dist\browser"
$env:ASPNETCORE_URLS="http://127.0.0.1:5091"
if(Get-NetTCPConnection -LocalPort 5091 -State Listen -ErrorAction SilentlyContinue){throw 'Preview port already in use.'}
$copy=Join-Path $local ('preview'+[DateTime]::UtcNow.Ticks)
 Copy-Item backend/bin/Debug/net10.0 $copy -Recurse -Force
 $process=Start-Process dotnet -ArgumentList ('"'+$copy+'\FieldSync.dll"') -WindowStyle Hidden -PassThru -RedirectStandardOutput "$local/preview.log" -RedirectStandardError "$local/preview-error.log"
 $process.Id | Set-Content "$local/preview.pid"
 Start-Sleep 3
if($process.HasExited){throw 'Preview failed'}
Set-Location frontend
node preview.mjs
