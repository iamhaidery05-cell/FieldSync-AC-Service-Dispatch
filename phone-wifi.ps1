$ErrorActionPreference='Stop'
$adb="$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
if (!(Test-Path $adb)) {throw 'Android SDK Platform Tools required.'}
if ((Invoke-WebRequest http://127.0.0.1:5091/ -UseBasicParsing -TimeoutSec 5).StatusCode -ne 200) {throw 'Start FieldSync preview first.'}
function Read-PhoneEndpoint([string]$prompt) {
 do {
  $address=(Read-Host $prompt).Trim()
  if ($address -match '^(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2[0-9]|3[01])\.\d{1,3}\.\d{1,3}):(\d{1,5})$' -and [int]$Matches[3] -in 1..65535) {return $address}
  Write-Host 'Enter the phone IP and port together, for example 192.168.100.12:41234'
 } while ($true)
}
Write-Host 'FieldSync | Android 11+ | Use only on your own trusted Wi-Fi and phone.' -ForegroundColor Cyan
Write-Host '1. On Android open Developer options > Wireless debugging > Pair device with pairing code.'
Write-Host 'Keep that screen open. Type the six-digit code only when adb asks here.'
$pair=Read-PhoneEndpoint 'Pairing screen IP:port'
& $adb pair $pair
if ($LASTEXITCODE) {throw 'Pairing failed. Reopen the pairing screen and retry.'}
Write-Host '2. Return to the main Wireless debugging page. Use its IP address & port (different port).'
$phone=Read-PhoneEndpoint 'Main screen IP:port'
if ($phone.Split(':')[0] -ne $pair.Split(':')[0]) {throw 'Phone IP changed. Check Wi-Fi.'}
& $adb connect $phone
if ((& $adb -s $phone get-state) -ne 'device') {throw 'Connection failed. Check the main screen port.'}
try {
 & $adb -s $phone reverse --no-rebind tcp:5091 tcp:5091
 if ($LASTEXITCODE) {throw 'Could not reserve phone port 5091.'}
 try {
  & $adb -s $phone shell am start -a android.intent.action.VIEW -d http://localhost:5091
  Write-Host 'Open http://localhost:5091 on your phone. Keep this window open during testing.' -ForegroundColor Green
  Read-Host 'Press Enter when finished to stop forwarding' | Out-Null
 } finally { & $adb -s $phone reverse --remove tcp:5091 }
} finally { & $adb disconnect $phone }
Write-Host 'Forget this laptop in Wireless debugging and turn Wireless debugging off.'
