param(
    [Parameter(Mandatory = $true)][string]$SourceExe,
    [string]$LocalRoot,
    [Parameter(Mandatory = $true)][string]$TempRoot,
    [ValidateSet('Copy', 'ValidateRelay')][string]$Action = 'Copy'
)

$ErrorActionPreference = 'Stop'

function FullPath([string]$Value) {
    if (-not [IO.Path]::IsPathRooted($Value) -or $Value -match '["\r\n]') {
        throw 'A rooted Windows path is required.'
    }
    [IO.Path]::GetFullPath($Value).TrimEnd('\', '/')
}

try {
    $source = FullPath $SourceExe
    $temp = FullPath $TempRoot
    if ($Action -eq 'ValidateRelay') {
        $parent = [IO.Path]::GetDirectoryName($source)
        $name = [IO.Path]::GetFileName($parent)
        if (-not [string]::Equals([IO.Path]::GetDirectoryName($parent), $temp,
                [StringComparison]::OrdinalIgnoreCase) -or
            $name -cnotmatch '^FarmDashV5-update-handoff-[0-9a-f]{32}$' -or
            -not (Test-Path -LiteralPath $source -PathType Leaf)) {
            throw 'The relay executable is not in a handoff directory.'
        }
        foreach ($path in @($temp, $parent, $source)) {
            if ((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) {
                throw 'A relay path uses a reparse point.'
            }
        }
        exit 0
    }
    if (-not $LocalRoot) { throw 'The updater local root is required.' }
    $local = FullPath $LocalRoot
    $cacheRoots = @(
        (Join-Path $local 'fs25-farm-dashboard-rf-updater'),
        (Join-Path $local 'com.farmdashboard.rf-updater')
    ) | ForEach-Object { (FullPath $_) + '\' }
    $fromCache = @($cacheRoots | Where-Object {
        $source.StartsWith($_, [StringComparison]::OrdinalIgnoreCase)
    }).Count -gt 0
    if (-not $fromCache) { exit 10 }
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) {
        throw 'The updater installer is missing.'
    }

    $handoffDir = Join-Path $temp ('FarmDashV5-update-handoff-' + [guid]::NewGuid().ToString('N'))
    $handoffDir = FullPath $handoffDir
    foreach ($root in $cacheRoots) {
        if (($handoffDir + '\').StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
            throw 'The handoff location is inside the updater cache.'
        }
    }
    [void][IO.Directory]::CreateDirectory($handoffDir)
    $copy = Join-Path $handoffDir ([IO.Path]::GetFileName($source))
    try {
        Copy-Item -LiteralPath $source -Destination $copy -ErrorAction Stop
        $originalHash = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash
        $copyHash = (Get-FileHash -LiteralPath $copy -Algorithm SHA256).Hash
        if ($originalHash -ne $copyHash) { throw 'The copied installer hash differs.' }
    } catch {
        if (Test-Path -LiteralPath $copy) { Remove-Item -LiteralPath $copy -Force }
        Remove-Item -LiteralPath $handoffDir -Force
        throw
    }
    [Console]::Out.Write($copy)
    exit 0
} catch {
    [Console]::Error.Write('Farm Dashboard updater handoff failed: ' + $_.Exception.Message)
    exit 3
}
