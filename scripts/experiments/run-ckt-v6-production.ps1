param(
 [Parameter(Mandatory=$true)][string]$Manifest,
 [Parameter(Mandatory=$true)][string]$OutputBase,
 [Parameter(Mandatory=$true)][string]$EngineDirectory,
 [int]$BatchSize=1024,
 [int]$MaximumBatches=0
)
$ErrorActionPreference='Stop'
if($BatchSize -lt 1 -or $MaximumBatches -lt 0){throw 'Invalid batch limits'}
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$manifestFile=[IO.Path]::GetFullPath($Manifest)
$base=[IO.Path]::GetFullPath($OutputBase)
$engine=[IO.Path]::GetFullPath($EngineDirectory)
$env:RIME_DLL=Join-Path $engine 'rime.dll'
$env:RIME_SHARED_DATA=Join-Path $engine 'data'
if(!(Test-Path -LiteralPath $env:RIME_DLL)){throw 'Missing Rime DLL'}
$taskData=Get-Content -LiteralPath $manifestFile -Raw -Encoding utf8 | ConvertFrom-Json
$total=$taskData.tasks.Count
$ids=@('liandao','zhudao','classic-shape','classic-tone','oc21-shape','oc21-tone','rc26-shape','rc26-tone')
$limits=@();$sum=0
foreach($class in $taskData.classes){$sum+=$class.tasks;$limits+=,$sum}
$rounds=@(0,0,0,0,0)
$schedule=for($offset=0;$offset -lt $total;$offset+=$BatchSize){
 $group=0
 while($group -lt 4 -and $offset -ge $limits[$group]){$group++}
 [pscustomobject]@{Start=$offset;Group=$group;Round=$rounds[$group]}
 $rounds[$group]++
}
$schedule=$schedule|Sort-Object Round,Group
[IO.Directory]::CreateDirectory($base)|Out-Null
$lock=[IO.File]::Open((Join-Path $base 'runner.lock'),'OpenOrCreate','ReadWrite','None')
try{
 $completed=0
 foreach($batch in $schedule){
  $start=$batch.Start
  foreach($id in $ids){
   if($MaximumBatches -gt 0 -and $completed -ge $MaximumBatches){
    [IO.File]::WriteAllText((Join-Path $base 'progress.json'),(@{phase='pilot-complete';batches=$completed;total=$total;taskHash=$taskData.taskHash;updatedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json))
    return
   }
   $count=[Math]::Min($BatchSize,$total-$start)
   $file=Join-Path $base "$id-$start-$count.json"
   if(Test-Path -LiteralPath $file){
    $prior=Get-Content -LiteralPath $file -Raw -Encoding utf8 | ConvertFrom-Json
    if($prior.identity.taskHash -ne $taskData.taskHash -or $prior.identity.count -ne $count -or $prior.records.Count -ne $count){throw "Batch identity mismatch: $file"}
    # The collector also validates the full production/generator/DLL hash.
   }
   $argsList=@((Join-Path $root 'scripts/experiments/collect-ckt-v6-production.ts'),$id,$manifestFile,$base,[string]$start,[string]$count)
   $quoted=($argsList|ForEach-Object {'"'+$_+'"'}) -join ' '
   $p=Start-Process bun -ArgumentList $quoted -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $base "$id-$start.stdout.log") -RedirectStandardError (Join-Path $base "$id-$start.stderr.log")
   [IO.File]::WriteAllText((Join-Path $base 'progress.json'),(@{phase='collecting';scheme=$id;start=$start;count=$count;total=$total;pid=$p.Id;taskHash=$taskData.taskHash;updatedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json))
   $p.WaitForExit()
   if($p.ExitCode -ne 0){throw "Collector failed: $id/$start; exit $($p.ExitCode)"}
   if(!(Test-Path -LiteralPath $file)){throw "Missing completed batch: $file"}
   $completed++
  }
 }
 [IO.File]::WriteAllText((Join-Path $base 'progress.json'),(@{phase='collection-complete';total=$total;taskHash=$taskData.taskHash;updatedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json))
}catch{
 [IO.File]::WriteAllText((Join-Path $base 'failure.txt'),$_.ToString())
 throw
}finally{$lock.Dispose()}
