$ErrorActionPreference='Stop'
foreach ($scriptName in @('resume-long-bench.ps1', 'continue-ckt-bench.ps1')) {
    $entry = Get-Command (Join-Path $PSScriptRoot $scriptName) -ErrorAction Stop
    if ($entry.ScriptBlock.Ast.Extent.Text -match '(?i)-Publish\b|run-5500-benchmark\.ts') {
        throw "$scriptName still invokes publication or the independent 5500 report"
    }
    # Bind only the script parameters. Never launch the collector in this test.
    $scriptAst = $entry.ScriptBlock.Ast
    $bind = [scriptblock]::Create($scriptAst.Extent.Text.Substring(0, $scriptAst.ParamBlock.Extent.EndOffset))
    & $bind -OutputBase 'test'
    try {
        & $bind -OutputBase 'test' -Publish
        throw "$scriptName accepted the retired -Publish flag"
    } catch [System.Management.Automation.ParameterBindingException] {
        if ($_.FullyQualifiedErrorId -notlike 'NamedParameterNotFound*') { throw }
    }
}
$source=Join-Path $PSScriptRoot 'resume-long-bench.ps1'
$tokens=$null;$errors=$null
$ast=[Management.Automation.Language.Parser]::ParseFile($source,[ref]$tokens,[ref]$errors)
if($errors.Count){throw 'Supervisor parse failed'}
foreach($function in $ast.FindAll({param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst]},$false)){
 . ([scriptblock]::Create($function.Extent.Text))
}
$base=Join-Path ([IO.Path]::GetTempPath()) ('snow-resume-test-'+[guid]::NewGuid())
[IO.Directory]::CreateDirectory($base)|Out-Null
$statePath=Join-Path $base 'supervisor.json'
$ids=@('sipin','rc26-shape')
$failurePath=Join-Path $base 'failure.json'
function Expect-Rejected([scriptblock]$action){
 $rejected=$false
 try{& $action}catch{$rejected=$true}
 if(!$rejected){throw 'Expected rejection'}
}
# 只加载定位函数，使用空文件验证路径，不加载 DLL 或启动采集。
& {
 $entry = Get-Command (Join-Path $PSScriptRoot 'run-multidomain.ps1') -ErrorAction Stop
 foreach ($fn in $entry.ScriptBlock.Ast.FindAll({
  param($node)
  $node -is [Management.Automation.Language.FunctionDefinitionAst] -and
   $node.Name -in @('Resolve-RimeDll', 'Resolve-RimeSharedData')
 }, $false)) {
  . ([scriptblock]::Create($fn.Extent.Text))
 }
 $oldDll = $env:RIME_DLL
 $oldData = $env:RIME_SHARED_DATA
 try {
  $engine = Join-Path $base '引擎 [test]'
  $data = Join-Path $engine 'data'
  [IO.Directory]::CreateDirectory($data) | Out-Null
  $env:RIME_DLL = $engine
  Expect-Rejected {Resolve-RimeDll}
  $env:RIME_DLL = Join-Path $engine 'rime.dll'
  Expect-Rejected {Resolve-RimeDll}
  [IO.File]::WriteAllText($env:RIME_DLL, '')
  $dll = Resolve-RimeDll
  if ($dll -ne $env:RIME_DLL) {throw 'Unexpected RIME_DLL resolution'}
  $env:RIME_SHARED_DATA = $null
  Expect-Rejected {Resolve-RimeSharedData $dll}
  [IO.File]::WriteAllText((Join-Path $data 'essay.txt'), '')
  if ((Resolve-RimeSharedData $dll) -ne $data) {throw 'Unexpected shared data fallback'}
  $env:RIME_SHARED_DATA = Join-Path $base '共享 数据'
  [IO.Directory]::CreateDirectory((Join-Path $env:RIME_SHARED_DATA 'essay.txt')) | Out-Null
  Expect-Rejected {Resolve-RimeSharedData $dll}
 } finally {
  $env:RIME_DLL = $oldDll
  $env:RIME_SHARED_DATA = $oldData
 }
}
function Write-Failure([string]$message){
 @{error=$message;active=@('rc26-shape')}|ConvertTo-Json|Set-Content -LiteralPath $failurePath
}
Write-Failure 'Worker failed: rc26-shape'
Expect-Rejected {Archive-MemoryFailure}
if(!(Test-Path -LiteralPath $failurePath)){throw 'Non-resource failure lost'}
Write-Failure "Memory limit reached: free=$([long]7GB) workers=$([long]5GB)"
Expect-Rejected {Archive-MemoryFailure}
Write-Failure "Memory limit reached: free=$([long]9GB) workers=$([long]1GB)"
Expect-Rejected {Archive-MemoryFailure}
Write-Failure "Memory limit reached: free=$([long]7GB) workers=$([long]1GB)"
'preserved evidence'|Set-Content -LiteralPath (Join-Path $base 'rc26-shape.stderr.log')
Archive-MemoryFailure
if(Test-Path -LiteralPath $failurePath){throw 'Resource failure not archived'}
$saved=Get-Content -LiteralPath $statePath -Raw|ConvertFrom-Json
if((Get-Content -LiteralPath (Join-Path $saved.details.archive 'rc26-shape.stderr.log')).Trim() -ne 'preserved evidence'){throw 'Evidence lost'}
if(@(Get-Pending).Count -ne 2){throw 'Pending schemes lost'}
@{id='sipin';definition='真实边界';sampleSha256='same'}|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $base 'sipin-summary.json')
Expect-Rejected {Get-Pending}
''|Set-Content -LiteralPath (Join-Path $base 'sipin-paths.jsonl')
if(@(Get-Pending) -join ',' -ne 'rc26-shape'){throw 'Completed scheme not skipped'}
@{id='rc26-shape';definition='真实边界';sampleSha256='different'}|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $base 'rc26-shape-summary.json')
Expect-Rejected {Get-Pending}
Write-Host "Supervisor checks passed; retained test evidence: $base"
$collector=[Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot 'benchmark-long-corpus.ps1'),[ref]$tokens,[ref]$errors)
if($errors.Count){throw 'Collector parse failed'}
$budgetIf=$collector.Find({param($node) $node -is [Management.Automation.Language.IfStatementAst] -and $node.Extent.Text -like '*throw "Memory limit reached:*'},$true)
if(!$budgetIf){throw 'Missing memory budget check'}
$budgetCondition=[scriptblock]::Create($budgetIf.Clauses[0].Item1.Extent.Text)
foreach($free in @(0L,7GB,12GB)){
 foreach($usage in @(1GB,4GB,(4GB+1))){
  if([bool](& $budgetCondition) -ne ($usage -gt 4GB)){throw "Incorrect budget at free=$free usage=$usage"}
 }
}
$startLoop=$collector.Find({param($node) $node -is [Management.Automation.Language.WhileStatementAst] -and $node.Condition.Extent.Text -like '*Parallelism*'},$true)
$pending=[Collections.Generic.Queue[string]]::new();$pending.Enqueue('sipin')
$active=[Collections.Generic.List[object]]::new();$Parallelism=1;$free=0L
if(!(& ([scriptblock]::Create($startLoop.Condition.Extent.Text)))){throw 'Low system memory still prevents starting'}
Write-Host 'Worker-only memory budget checks passed (including exact 4 GiB boundary)'
