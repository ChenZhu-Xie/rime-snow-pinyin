param([string]$OutputBase='output/current-5500', [string[]]$Schemes = @())
$ErrorActionPreference='Stop'
$catalog = Get-Content -LiteralPath (Join-Path $PSScriptRoot '../../config/benchmark-schemes.json') -Raw | ConvertFrom-Json
$allIds = @($catalog.current.id) + @($catalog.legacy.id) + @('sbxh', 'flypy')
if (!$Schemes.Count) { $Schemes = $allIds }
$Schemes = @($Schemes | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ } | Select-Object -Unique)
if (!$Schemes.Count) { throw 'Select at least one benchmark scheme' }
foreach ($id in $Schemes) { if ($id -notin $allIds) { throw "Unknown benchmark scheme: $id" } }

$base=[IO.Path]::GetFullPath($OutputBase)
[IO.Directory]::CreateDirectory($base)|Out-Null
$lock=[IO.File]::Open((Join-Path $base 'run.lock'),[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
try {
 $env:BENCHMARK_CORPUS='mixed5500'
 $env:BENCHMARK_PHYSICAL='1'
 $env:BENCHMARK_SHORTEST='0'
 bun scripts/experiments/current-5500-external-inputs.ts $base ($Schemes -join ',')
 if($LASTEXITCODE -ne 0){throw 'External input fingerprint check failed'}
 bun scripts/experiments/benchmark-long-inputs.ts $base
 if($LASTEXITCODE -ne 0){throw 'Input fingerprint check failed'}
 foreach($id in $Schemes) {
  if(!(Test-Path -LiteralPath (Join-Path $base "$id-summary.json"))) {
   & scripts/experiments/benchmark-long-corpus.ps1 -Parallelism 1 -OutputBase $base -Schemes @($id)
   if($LASTEXITCODE -ne 0){throw "Collection failed: $id"}
  }
  if($id -ne 'flypy' -and !(Test-Path -LiteralPath (Join-Path $base "$id-replay-validation.json"))) {
   bun scripts/experiments/verify-long-replay.ts $id $base
   if($LASTEXITCODE -ne 0){throw "Replay failed: $id"}
  }
 }
 bun scripts/experiments/current-5500-external-inputs.ts $base ($Schemes -join ',')
 if($LASTEXITCODE -ne 0){throw 'External input fingerprint changed'}
 bun scripts/experiments/summarize-current-5500.ts $base --schemes ($Schemes -join ',')
 if($LASTEXITCODE -ne 0){throw 'Summary failed'}
} finally { $lock.Dispose() }
