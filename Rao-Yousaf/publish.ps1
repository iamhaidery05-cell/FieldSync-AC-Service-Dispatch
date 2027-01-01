$ErrorActionPreference='Stop'
function Invoke-CheckedGit {
    & git @args
    if ($LASTEXITCODE -ne 0) { throw "Git failed. Check Git installation, account, access and connection." }
}
$branch='team/Rao-Yousaf'
$repo='https://github.com/iamhaidery05-cell/FieldSync.git'
$files='frontend/src/main.ts frontend/src/app.html backend/Controllers/JobsController.cs backend/Repositories/Jobs.cs frontend/src/report.ts backend/Services/Images.cs backend/Repositories/Revisits.cs docs/modules/Rao-Yousaf.md'.Split(' ')
$work=Join-Path $env:TEMP ("FieldSync-"+[guid]::NewGuid())
Invoke-CheckedGit clone --quiet --branch main $repo $work
Set-Location -LiteralPath $work
Write-Host "Local copy: $work"
Invoke-CheckedGit checkout -b $branch 6f5558e3da335e9b3b7d2850eb80b116c3bcf21a
foreach($file in $files){
    $target=Join-Path $work $file
    New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot "Module\$file") -Destination $target
}
Invoke-CheckedGit add -- @files
Invoke-CheckedGit --no-pager diff --cached --stat
foreach($key in 'user.name','user.email'){
    $value=git config --get $key
    if (!$value) {
        $value=Read-Host "Enter your own $key for this commit"
        if (!$value) {throw 'Missing identity'}
        Invoke-CheckedGit config --local $key $value
    }
}
Invoke-CheckedGit var GIT_AUTHOR_IDENT
if ((Read-Host "Check identity and files. Type YES to push $branch") -cne 'YES'){exit 0}
Invoke-CheckedGit commit -m 'Add Reports and revisits review checklist and module updates'
Invoke-CheckedGit push origin "HEAD:refs/heads/$branch"
Write-Host "https://github.com/iamhaidery05-cell/FieldSync/tree/$branch"
