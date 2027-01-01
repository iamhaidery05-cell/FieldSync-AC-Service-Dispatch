# Dot-source from the repository root. Secrets stay encrypted for this Windows login.
$ErrorActionPreference='Stop'
$local=Join-Path $PWD '.local'
New-Item -ItemType Directory -Force $local | Out-Null
$env:DOTNET_CLI_HOME=$local
$env:NUGET_PACKAGES="$local\packages"
function Get-FieldSyncSecret($name) {
  $file="$local\$name.xml"
  if (!(Test-Path $file)) {
    $bytes=New-Object byte[] 36
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force | Export-Clixml $file
  }
  [Net.NetworkCredential]::new('',(Import-Clixml $file)).Password
}
$dbKey=Get-FieldSyncSecret 'db'
$env:ConnectionStrings__Db="Server=127.0.0.1;Port=33384;Database=fieldsync_db;User ID=field_app;Password=$dbKey;SslMode=Required;DateTimeKind=Utc"
$env:JwtKey=Get-FieldSyncSecret 'jwt'
$env:DemoPassword=Get-FieldSyncSecret 'demo'
$env:ASPNETCORE_URLS='http://127.0.0.1:5090'
