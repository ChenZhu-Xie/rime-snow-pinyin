#Requires -Version 5.1
[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [ValidateSet('editor', 'status', 'stop', 'logs')]
    [string]$Service = 'editor',
    [ValidateRange(1024, 65535)]
    [int]$Port = 3939,
    [switch]$NoOpen
)

$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) {
    # Windows PowerShell parses the whole file before forwarding, so keep its UTF-8 BOM.
    $pwsh = Get-Command pwsh.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    $exe = @(
        if ($pwsh) { $pwsh.Source }
        Join-Path $env:ProgramFiles 'PowerShell\7\pwsh.exe'
        if ($env:SCOOP) { Join-Path $env:SCOOP 'apps\pwsh\current\pwsh.exe' }
        Join-Path $env:USERPROFILE 'scoop\apps\pwsh\current\pwsh.exe'
    ) | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    if (-not $exe) {
        throw '赛文器需要 PowerShell 7。请安装 PowerShell 7 并将 pwsh.exe 加入 PATH。'
    }
    $forward = @('-NoProfile', '-File', $PSCommandPath, $Service, '-Port', $Port)
    if ($NoOpen) { $forward += '-NoOpen' }
    & $exe @forward
    if ($LASTEXITCODE -ne 0) { throw "赛文器启动脚本执行失败（退出码 $LASTEXITCODE）。" }
    return
}
$url = "http://127.0.0.1:$Port/"
$entry = Join-Path $PSScriptRoot 'scripts\text-bench.ts'
$logDir = Join-Path $PSScriptRoot 'output\text-bench'
$stdout = Join-Path $logDir "server-$Port.stdout.log"
$stderr = Join-Path $logDir "server-$Port.stderr.log"

if ($Service -eq 'logs') {
    foreach ($file in $stdout, $stderr) {
        if (Test-Path -LiteralPath $file) {
            Write-Output $file
            Get-Content -LiteralPath $file -Tail 40
        }
    }
    return
}

function Test-BenchFrontend {
    try {
        $response = Invoke-WebRequest "${url}api/schemes" -NoProxy -TimeoutSec 2 -MaximumRedirection 0
        return $response.Headers['X-Rime-Plan'] -contains 'coverage' -and
            $response.Headers['X-Rime-Words'] -contains '512' -and
            ($response.Content | ConvertFrom-Json).id -contains 'snow_hedao'
    } catch { return $false }
}

$listener = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() |
    Where-Object { $_.Port -eq $Port -and $_.Address.ToString() -in '127.0.0.1', '0.0.0.0', '::' }
if ($listener -and $Service -eq 'stop') {
    $listener = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue |
        Where-Object LocalAddress -in '127.0.0.1', '0.0.0.0', '::' | Select-Object -First 1
    $ownerId = $listener.OwningProcess
    $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$ownerId"
    $ours = $owner.Name -eq 'bun.exe' -and $owner.CommandLine -and
        $owner.CommandLine.EndsWith("`"$entry`" serve --port $Port --rime-words auto", [StringComparison]::OrdinalIgnoreCase)
    if (-not $ours) { throw "拒绝停止其他服务（端口 $Port，PID $ownerId）。" }
    $target = Get-Process -Id $ownerId
    Stop-Process -InputObject $target
    if (-not $target.WaitForExit(5000)) { throw "赛文器尚未退出（PID $ownerId）。" }
    Write-Output "赛文器已停止 $url"
    return
}
if ($listener) {
    if (-not (Test-BenchFrontend)) {
        throw "端口 $Port 正被占用，未检测到支持按赛文核验的赛文器。请用 -Port 指定其他端口。"
    }
} elseif ($Service -ne 'editor') {
    Write-Output "赛文器未运行 $url"
    return
} else {
    # GUI launchers may inherit only the persisted PATH, without shell profile additions.
    $command = Get-Command bun.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    $bun = @(
        if ($command) { $command.Source }
        if ($env:BUN_INSTALL) { Join-Path $env:BUN_INSTALL 'bin\bun.exe' }
        Join-Path $env:USERPROFILE '.bun\bin\bun.exe'
        if ($env:SCOOP) { Join-Path $env:SCOOP 'apps\bun\current\bun.exe' }
    ) | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    if (-not $bun) { throw '请安装 Bun，或将 BUN_INSTALL 指向包含 bin\bun.exe 的安装目录。' }
    if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'scripts\node_modules'))) {
        throw "请先运行 bun install --cwd `"$(Join-Path $PSScriptRoot 'scripts')`""
    }
    New-Item -ItemType Directory -Force -Path $logDir | Out-Null
    $process = Start-Process -FilePath $bun -ArgumentList "`"$entry`" serve --port $Port --rime-words auto" `
        -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    $deadline = [DateTime]::UtcNow.AddSeconds(30)
    while (-not (Test-BenchFrontend)) {
        if ($process.HasExited -or [DateTime]::UtcNow -ge $deadline) {
            throw "赛文器未就绪，请查看 $stderr"
        }
        Start-Sleep -Milliseconds 200
    }
}
Write-Output "赛文器已就绪 $url"
if ($Service -eq 'editor' -and -not $NoOpen) { Start-Process -FilePath $url }
