$ErrorActionPreference = 'Stop'
$helper = Join-Path (Split-Path $PSScriptRoot -Parent) 'build\updater-handoff.ps1'
$root = Join-Path $env:TEMP ('farmdash-handoff-test-' + [guid]::NewGuid().ToString('N'))
$local = Join-Path $root 'local'
$cache = Join-Path $local 'fs25-farm-dashboard-rf-updater'
$pending = Join-Path $cache 'pending'
$temp = Join-Path $root 'temp'
$outside = Join-Path $root 'outside.exe'
$source = Join-Path $pending 'installer.exe'
$installer = Join-Path (Split-Path $PSScriptRoot -Parent) 'build\installer.nsh'
$lookalikeDir = Join-Path $temp ('FarmDashV5-update-handoff-' + [guid]::NewGuid().ToString('N') + '-extra')
$lookalike = Join-Path $lookalikeDir 'installer.exe'

try {
    [void][IO.Directory]::CreateDirectory($pending)
    [void][IO.Directory]::CreateDirectory($temp)
    [void][IO.Directory]::CreateDirectory($lookalikeDir)
    [IO.File]::WriteAllBytes($source, [byte[]](0, 1, 2, 3, 254, 255))
    [IO.File]::WriteAllBytes($outside, [byte[]](4, 5, 6))
    [IO.File]::WriteAllBytes($lookalike, [byte[]](7, 8, 9))

    $copy = & powershell.exe -NoProfile -NonInteractive -File $helper -SourceExe $source -LocalRoot $local -TempRoot $temp
    if ($LASTEXITCODE -ne 0) { throw "Cache handoff exited $LASTEXITCODE" }
    if (-not (Test-Path -LiteralPath $copy -PathType Leaf)) { throw 'No handoff copy was created.' }
    if ((Get-FileHash -LiteralPath $copy -Algorithm SHA256).Hash -ne
        (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash) { throw 'The handoff copy differs.' }
    if (-not $copy.StartsWith($temp + '\', [StringComparison]::OrdinalIgnoreCase)) {
        throw 'The copy was not placed under the test temp root.'
    }
    $validated = & powershell.exe -NoProfile -NonInteractive -File $helper -Action ValidateRelay -SourceExe $copy -TempRoot $temp
    if ($LASTEXITCODE -ne 0 -or $validated) { throw 'The valid relay path was rejected.' }
    foreach ($bad in @($outside, $source, $lookalike)) {
        $ErrorActionPreference = 'Continue'
        $ignored = & powershell.exe -NoProfile -NonInteractive -File $helper -Action ValidateRelay -SourceExe $bad -TempRoot $temp 2>$null
        $ErrorActionPreference = 'Stop'
        if ($LASTEXITCODE -eq 0 -or $ignored) { throw "Unsafe relay path accepted: $bad" }
    }
    $nsh = [IO.File]::ReadAllText($installer)
    if ($nsh -notmatch '(?s)!macro preInit.*?FarmDashV5RelayCachedUpdate.*?!macroend' -or
        $nsh -notmatch 'WaitForSingleObject\(p r6, i 60000\)' -or
        $nsh -notmatch '(?s)OpenProcess\(i 0x00100000, i 0, i r8\) p \.r6 \?e.*?Pop \$R0.*?\$R6 == 0.*?\$R0 == 87.*?Goto FarmDashRelayDone' -or
        $nsh -notmatch '(?s)IntFmt \$R0 "%u" \$R8.*?\$R0 != \$R8.*?\$R8 == "0"' -or
        $nsh -notmatch 'Exec `"\$R7" --farmdash-updater-handoff=\$R8 \$R9`' -or
        $nsh -match 'Exec `"\$R7" \$R9 --farmdash-updater-handoff') {
        throw 'The pre-mutex wait or original argument ordering regressed.'
    }

    $ignored = & powershell.exe -NoProfile -NonInteractive -File $helper -SourceExe $outside -LocalRoot $local -TempRoot $temp
    if ($LASTEXITCODE -ne 10 -or $ignored) { throw 'An installer outside the updater cache was relayed.' }
    Write-Output 'Updater handoff copy, relay validation, argument order and outside-cache control passed.'
} finally {
    if ($copy -and (Test-Path -LiteralPath $copy)) { Remove-Item -LiteralPath $copy -Force }
    if ($copy) {
        $copyDir = Split-Path $copy -Parent
        if (Test-Path -LiteralPath $copyDir) { Remove-Item -LiteralPath $copyDir -Force }
    }
    if (Test-Path -LiteralPath $source) { Remove-Item -LiteralPath $source -Force }
    if (Test-Path -LiteralPath $outside) { Remove-Item -LiteralPath $outside -Force }
    if (Test-Path -LiteralPath $lookalike) { Remove-Item -LiteralPath $lookalike -Force }
    if (Test-Path -LiteralPath $lookalikeDir) { Remove-Item -LiteralPath $lookalikeDir -Force }
    foreach ($dir in @($pending, $cache, $local, $temp, $root)) {
        if (Test-Path -LiteralPath $dir) { Remove-Item -LiteralPath $dir -Force }
    }
}
