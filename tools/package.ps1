# Builds one release zip (server mod + client plugin, extracted into the SPT folder) on the desktop. Entry paths use forward slashes.
param([string]$Out = "$env:USERPROFILE\Desktop")
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$root = Split-Path $PSScriptRoot -Parent
$ver = '1.0.0'

function New-Zip($zipPath, $entries) {
    if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
    $zip = [System.IO.Compression.ZipFile]::Open($zipPath, 'Create')
    try {
        foreach ($e in $entries) {
            [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $e.Src, $e.Dst, 'Optimal')
        }
    } finally { $zip.Dispose() }
}

$srv = Join-Path $root 'bin\Release\LeagueProgressionOverhaul'
$mod = 'SPT_Runtime/user/mods/LeagueProgressionOverhaul'
$entries = @(
    @{ Src = "$srv\LeagueProgressionOverhaul.dll"; Dst = "$mod/LeagueProgressionOverhaul.dll" },
    @{ Src = "$root\config\config.json"; Dst = "$mod/config/config.json" },
    @{ Src = "$root\README.md"; Dst = "$mod/README.md" },
    @{ Src = "$root\README.ru.md"; Dst = "$mod/README.ru.md" },
    @{ Src = "$root\LICENSE"; Dst = "$mod/LICENSE" }
)
foreach ($f in Get-ChildItem "$root\locales\*.json") { $entries += @{ Src = $f.FullName; Dst = "$mod/locales/$($f.Name)" } }
foreach ($f in Get-ChildItem "$root\wwwroot" -File) { $entries += @{ Src = $f.FullName; Dst = "$mod/wwwroot/$($f.Name)" } }

$cli = Join-Path $root 'client\LeagueProgressionOverhaul.Client\bin\Release\BepInEx\plugins\LeagueProgressionOverhaul'
$plug = 'BepInEx/plugins/LeagueProgressionOverhaul'
$entries += @{ Src = "$cli\LeagueProgressionOverhaul.Client.dll"; Dst = "$plug/LeagueProgressionOverhaul.Client.dll" }
New-Zip (Join-Path $Out "LeagueProgressionOverhaul-$ver.zip") $entries
Get-ChildItem $Out -Filter "LeagueProgressionOverhaul-$ver.zip" | ForEach-Object {
    $z = [System.IO.Compression.ZipFile]::OpenRead($_.FullName)
    "$($_.Name) ($([math]::Round($_.Length/1KB)) KB)"; $z.Entries | ForEach-Object { "  $($_.FullName)" }; $z.Dispose()
}
