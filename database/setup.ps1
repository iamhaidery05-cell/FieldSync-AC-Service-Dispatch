param([switch]$Stop,[ValidatePattern("^fieldsync_(db|test[0-9]+)$")][string]$Database="fieldsync_db")
. ./database/local.ps1
$adminKey=Get-FieldSyncSecret 'admin'
$data="$local\data"
if (!(Test-Path $data)) {
  if ($Stop) {return}
  $init="$local\init.sql"
  try {
    "ALTER USER 'root'@'localhost' IDENTIFIED BY '$adminKey';" | Set-Content $init -Encoding Ascii
    mysqld --no-defaults --initialize-insecure "--datadir=$data" "--init-file=$init" --console
    if ($LASTEXITCODE) {throw 'Database initialization failed'}
  } finally { Remove-Item -LiteralPath $init -ErrorAction SilentlyContinue }
}
if (!$Stop -and !(Get-NetTCPConnection -LocalPort 33384 -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process mysqld -WindowStyle Hidden -ArgumentList "--no-defaults --datadir=`"$data`" --bind-address=127.0.0.1 --port=33384 --mysqlx=OFF --secure-file-priv=NULL"
  for ($i=0;$i -lt 30;$i++) {
    Start-Sleep 1
    if (Get-NetTCPConnection -LocalPort 33384 -State Listen -ErrorAction SilentlyContinue) {break}
  }
}
$env:MYSQL_PWD=$adminKey
try {
  if ($Stop) { mysqladmin --no-defaults --host=127.0.0.1 -P33384 -uroot shutdown; return }
  $schema=Get-Content database/schema.sql -Raw
  $seed=Get-Content database/seed.sql -Raw
  $grants="CREATE USER IF NOT EXISTS 'field_app'@'localhost' IDENTIFIED BY '$dbKey'; CREATE USER IF NOT EXISTS 'field_app'@'127.0.0.1' IDENTIFIED BY '$dbKey';"
  foreach ($hostName in @('localhost','127.0.0.1')) {
    $account="'field_app'@'$hostName'"
    $grants+="GRANT SELECT,INSERT ON fieldsync_db.* TO $account; GRANT DELETE ON fieldsync_db.LocationPings TO $account;"
    foreach ($tbl in 'Users','Jobs','Sites','Customers','DutySessions') {$grants+="GRANT UPDATE ON fieldsync_db.$tbl TO $account;"}
  }
  "$schema`n$seed`n$grants".Replace("fieldsync_db",$Database) | mysql --no-defaults --host=127.0.0.1 -P33384 -uroot --ssl-mode=REQUIRED
  if ($LASTEXITCODE) {throw 'MySQL setup failed'}
} finally {Remove-Item Env:MYSQL_PWD}
