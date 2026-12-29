$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $nodeVersion = 0
    if (Get-Command node.exe -ErrorAction SilentlyContinue) {
        $nodeVersion = [int](& node.exe -p 'process.versions.node.split(".")[0]')
    }
    if (($nodeVersion -lt 24) -or (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue))) {
        $version = 'v26.13.0'
        $arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'x64' }
        $folder = "node-$version-win-$arch"
        $tools = Join-Path $PSScriptRoot '.local\tools'
        $bin = Join-Path $tools $folder
        if (-not (Test-Path -LiteralPath (Join-Path $bin 'node.exe'))) {
            New-Item -ItemType Directory -Path $tools -Force | Out-Null
            $file = "$folder.zip"
            $dist = "https://nodejs.org/dist/$version"
            $zip = Join-Path $tools $file
            $checksums = (Invoke-WebRequest -UseBasicParsing -Uri "$dist/SHASUMS256.txt" -TimeoutSec 45).Content
            if ($checksums -is [byte[]]) { $checksums = [Text.Encoding]::UTF8.GetString($checksums) }
            $hash = (($checksums -split '\r?\n' | Where-Object { $_.EndsWith("  $file") }) -split ' ')[0]
            if ($hash -notmatch '^[a-fA-F0-9]{64}$') { throw 'SHA-256 do Node indisponivel.' }
            Invoke-WebRequest -UseBasicParsing -Uri "$dist/$file" -OutFile $zip -TimeoutSec 240
            if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $hash) { throw 'SHA-256 do Node divergente.' }
            Expand-Archive -LiteralPath $zip -DestinationPath $tools -Force
        }
        $env:PATH = "$bin;$env:PATH"
    }
    & node.exe scripts/setup.mjs @args
    if ($LASTEXITCODE -ne 0) { throw 'Falha na preparacao local de Startup Valley.' }
} finally {
    Pop-Location
}
