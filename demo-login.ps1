# Run locally only. Never paste the clipboard in chat or Git.
$ErrorActionPreference='Stop'
$file=Join-Path $PSScriptRoot '.local/demo.xml'
if (!(Test-Path $file)) {throw 'Run start.ps1 first.'}
Set-Clipboard -Value ([Net.NetworkCredential]::new('',(Import-Clixml $file)).Password)
Write-Host 'Demo password copied. Paste into FieldSync only, then clear clipboard and history.'
