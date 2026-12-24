# Builds art/thumbnail.svg from art/thumbnail.template.svg + the two source silhouettes in art/src.
param([string]$Art = $PSScriptRoot,
      [double]$HrX = -25, [double]$HrY = 13, [double]$HrW = 325, [double]$HrH = 477,
      [double]$StX = 218, [double]$StY = 125, [double]$StW = 182, [double]$StH = 345)
function Get-Inner([string]$path, [string]$prefix) {
    $t = [IO.File]::ReadAllText($path)
    $t = $t -replace '<\?xml[^>]*\?>', ''
    $vb = [regex]::Match($t, 'viewBox="([^"]+)"').Groups[1].Value
    $inner = [regex]::Match($t, '(?s)<svg[^>]*>(.*)</svg>').Groups[1].Value
    # prefix ids so the two files cannot clash
    $inner = [regex]::Replace($inner, 'id="([^"]+)"', "id=`"$prefix`$1`"")
    $inner = [regex]::Replace($inner, 'url\(#([^)]+)\)', "url(#$prefix`$1)")
    return @{ ViewBox = $vb; Inner = $inner }
}
$a = Get-Inner "$Art\src\clker-free-vector-images-soldier-310078.svg" 'hr_'
$b = Get-Inner "$Art\src\openclipart-vectors-army-1299938.svg" 'st_'
$tpl = [IO.File]::ReadAllText("$Art\thumbnail.template.svg")
$out = $tpl.Replace('{{HR_VIEWBOX}}', $a.ViewBox).Replace('{{HR_INNER}}', $a.Inner).Replace('{{ST_VIEWBOX}}', $b.ViewBox).Replace('{{ST_INNER}}', $b.Inner).Replace('{{HR_X}}', "$HrX").Replace('{{HR_Y}}', "$HrY").Replace('{{HR_W}}', "$HrW").Replace('{{HR_H}}', "$HrH").Replace('{{ST_X}}', "$StX").Replace('{{ST_Y}}', "$StY").Replace('{{ST_W}}', "$StW").Replace('{{ST_H}}', "$StH")
[IO.File]::WriteAllText("$Art\thumbnail.svg", $out, [Text.UTF8Encoding]::new($false))
