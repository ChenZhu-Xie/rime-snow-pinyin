param([string]$OutputBase='output/ckt-v6-multidomain-v1')
$ErrorActionPreference='Stop'
$root=(Get-Location).Path
$base=[IO.Path]::GetFullPath($OutputBase)
$ids=@('sipin','oc21-shape','oc21-tone','qingyun','rc26-shape','rc26-tone','liandao','huandao','classic-shape','classic-tone')
$env:BENCHMARK_PHYSICAL='1'
$env:BENCHMARK_SHORTEST='0'
# This batch writes its own cache; do not silently share an old mutable cache.
$env:BENCHMARK_CACHE_BASE=$base
if(!$env:RIME_DLL){$env:RIME_DLL=Join-Path $root 'output/bench-transfer/engine/rime.dll'}
if(!$env:RIME_SHARED_DATA){$env:RIME_SHARED_DATA=Join-Path $root 'output/bench-transfer/engine/data'}
if(!(Test-Path -LiteralPath $env:RIME_DLL)){throw 'Missing RIME_DLL; restore the transferred engine'}
if(!(Test-Path -LiteralPath (Join-Path $env:RIME_SHARED_DATA 'essay.txt'))){throw 'Missing RIME_SHARED_DATA/essay.txt'}
[IO.Directory]::CreateDirectory($base)|Out-Null
# Serial operation avoids concurrent deployment/cache writes and does not kill a
# whole batch merely because a sampled memory threshold was exceeded.
$lockPath=Join-Path $base 'runner.lock'
$lock=[IO.File]::Open($lockPath,'OpenOrCreate','ReadWrite','None')
try {
 bun scripts/experiments/benchmark-multidomain.ts --check $base
 if($LASTEXITCODE -ne 0){throw 'Corpus/scope validation failed'}
 $scope=Get-Content -LiteralPath (Join-Path $base 'corpus-scope.json') -Raw -Encoding utf8 | ConvertFrom-Json
 foreach($id in $ids){
  bun scripts/experiments/benchmark-long-inputs.ts $base
  if($LASTEXITCODE -ne 0){throw 'Production inputs changed'}
  $summaryPath=Join-Path $base "$id-summary.json"
  if(Test-Path -LiteralPath $summaryPath){
   $summary=Get-Content -LiteralPath $summaryPath -Raw -Encoding utf8 | ConvertFrom-Json
   if($summary.sampleSha256 -ne $scope.sampleSha256){throw "Corpus mismatch: $id"}
  }else{
   $argsList=@('scripts/experiments/benchmark-multidomain.ts',$id,$base)
   $quoted=($argsList|ForEach-Object {'"'+$_+'"'}) -join ' '
   $p=Start-Process bun -ArgumentList $quoted -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $base "$id.stdout.log") -RedirectStandardError (Join-Path $base "$id.stderr.log")
   $peak=0L
   while(!$p.HasExited){
    $p.Refresh();$peak=[Math]::Max($peak,$p.WorkingSet64)
    [IO.File]::WriteAllText((Join-Path $base 'progress.json'),(@{scheme=$id;pid=$p.Id;workingSetBytes=$p.WorkingSet64;peakBytes=$peak;updatedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json))
    Start-Sleep -Seconds 5
   }
   $p.WaitForExit()
   if($p.ExitCode -ne 0){throw "Collector failed: $id; see stderr log"}
  }
  $replayPath=Join-Path $base "$id-replay-validation.json"
  $replayed=$false
  if(Test-Path -LiteralPath $replayPath){
   $r=Get-Content -LiteralPath $replayPath -Raw -Encoding utf8 | ConvertFrom-Json
   $replayed=($r.sourceSampleSha256 -eq $scope.sampleSha256 -and $r.failures.Count -eq 0)
  }
  if(!$replayed){
   bun scripts/experiments/verify-long-replay.ts $id $base
   if($LASTEXITCODE -ne 0){throw "Independent replay failed: $id"}
  }
 }
 bun scripts/experiments/benchmark-long-inputs.ts $base
 if($LASTEXITCODE -ne 0){throw 'Production inputs changed during collection'}
 bun scripts/experiments/benchmark-multidomain.ts --check $base
 if($LASTEXITCODE -ne 0){throw 'Corpus changed during collection'}
 python scripts/experiments/summarize-multidomain.py $base
 if($LASTEXITCODE -ne 0){throw 'Summary validation failed'}
 [IO.File]::WriteAllText((Join-Path $base 'progress.json'),(@{phase='complete';schemes=$ids;updatedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json))
}finally{$lock.Dispose()}
