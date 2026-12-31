param([string]$Suite='slice')
. ./database/local.ps1
if ($Suite -eq 'integration') {
 $testName='fieldsync_test'+[DateTime]::UtcNow.Ticks
 ./database/setup.ps1 -Database $testName
 $env:ConnectionStrings__Db=$env:ConnectionStrings__Db.Replace('fieldsync_db',$testName)
 dotnet tests/bin/Debug/net10.0/TrackingTests.dll
 if ($LASTEXITCODE) {throw 'Clock checks failed'}
}
$env:ASPNETCORE_WEBROOT="$PWD\frontend\dist\browser"
if(Get-NetTCPConnection -LocalPort 5090 -State Listen -ErrorAction SilentlyContinue){throw 'Stop the app on port 5090 before running tests.'}
$server=Start-Process dotnet -ArgumentList 'backend/bin/Debug/net10.0/FieldSync.dll' -WindowStyle Hidden -PassThru -RedirectStandardOutput "$local/api.log" -RedirectStandardError "$local/error.log"
try {
 for($i=0;$i -lt 30;$i++){
 Start-Sleep 1
 if ($server.HasExited) {throw 'Check .local/error.log'}
 try {Invoke-RestMethod http://127.0.0.1:5090/swagger/v1/swagger.json | Out-Null;break} catch {}
 }
 node "frontend/$Suite.mjs"
 if($LASTEXITCODE){throw 'Integration failed'}
} finally {if(!$server.HasExited){Stop-Process -Id $server.Id}}
