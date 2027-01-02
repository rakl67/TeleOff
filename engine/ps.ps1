param([Parameter(Mandatory = $true)][string]$JobFile)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$ProgressPreference = 'SilentlyContinue'

$job = Get-Content -LiteralPath $JobFile -Raw -Encoding UTF8 | ConvertFrom-Json

function Emit($obj) {
    try {
        [Console]::Out.WriteLine(($obj | ConvertTo-Json -Compress -Depth 8))
        [Console]::Out.Flush()
    } catch { }
}

function Test-Admin {
    $id = [Security.Principal.WindowsIdentity]::GetCurrent()
    $p = New-Object Security.Principal.WindowsPrincipal($id)
    return $p.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Get-Root([string]$hive) {
    if ($hive -eq 'HKLM') { return [Microsoft.Win32.Registry]::LocalMachine }
    return [Microsoft.Win32.Registry]::CurrentUser
}

function Read-Reg([string]$hive, [string]$path, [string]$name) {
    $k = (Get-Root $hive).OpenSubKey($path, $false)
    if ($null -eq $k) { return @{ existed = $false; found = $false; value = $null } }
    try {
        $v = $k.GetValue($name, $null, [Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
    } finally { $k.Close() }
    if ($null -eq $v) { return @{ existed = $true; found = $false; value = $null } }
    if ($v -is [byte[]]) { $v = ([BitConverter]::ToString($v) -replace '-', '').ToLowerInvariant() }
    return @{ existed = $true; found = $true; value = $v }
}

function Write-Reg([string]$hive, [string]$path, [string]$name, $value, [string]$kind) {
    $k = (Get-Root $hive).CreateSubKey($path)
    try {
        if ($kind -eq 'dword') { $k.SetValue($name, [int]$value, [Microsoft.Win32.RegistryValueKind]::DWord) }
        elseif ($kind -eq 'qword') { $k.SetValue($name, [long]$value, [Microsoft.Win32.RegistryValueKind]::QWord) }
        elseif ($kind -eq 'binary') {
            $hex = [string]$value
            $bytes = New-Object byte[] ([int]($hex.Length / 2))
            for ($i = 0; $i -lt $bytes.Length; $i++) { $bytes[$i] = [Convert]::ToByte($hex.Substring($i * 2, 2), 16) }
            $k.SetValue($name, $bytes, [Microsoft.Win32.RegistryValueKind]::Binary)
        }
        else { $k.SetValue($name, [string]$value, [Microsoft.Win32.RegistryValueKind]::String) }
    } finally { $k.Close() }
}

function Remove-Reg([string]$hive, [string]$path, [string]$name) {
    $k = (Get-Root $hive).OpenSubKey($path, $true)
    if ($null -eq $k) { return }
    try { $k.DeleteValue($name, $false) } catch { } finally { $k.Close() }
}

function Split-Task([string]$full) {
    $i = $full.LastIndexOf('\')
    return @{ path = $full.Substring(0, $i + 1); name = $full.Substring($i + 1) }
}

function Get-Task([string]$full) {
    $t = Split-Task $full
    return Get-ScheduledTask -TaskPath $t.path -TaskName $t.name -ErrorAction SilentlyContinue
}

$script:SvcMap = $null
$script:TaskMap = $null

function Get-Svc([string]$name) {
    if ($null -eq $script:SvcMap) {
        $script:SvcMap = @{}
        foreach ($s in @(Get-Service -ErrorAction SilentlyContinue)) { $script:SvcMap[$s.Name.ToLower()] = $s }
    }
    return $script:SvcMap[$name.ToLower()]
}

function Get-TaskCached([string]$full) {
    if ($null -eq $script:TaskMap) {
        $script:TaskMap = @{}
        foreach ($t in @(Get-ScheduledTask -ErrorAction SilentlyContinue)) { $script:TaskMap[($t.TaskPath + $t.TaskName).ToLower()] = $t }
    }
    return $script:TaskMap[$full.ToLower()]
}

function Get-MatchedTasks([string]$pattern) {
    if ($null -eq $script:TaskMap) { [void](Get-TaskCached '__teleoff_none__') }
    $out = @()
    foreach ($t in @($script:TaskMap.Values)) {
        $full = $t.TaskPath + $t.TaskName
        if ($full -match $pattern) { $out += $t }
    }
    return $out
}

function Get-FeatureState([string]$name) {
    try {
        $txt = (@(& dism.exe /English /Online /Get-FeatureInfo "/FeatureName:$name" 2>&1 | ForEach-Object { [string]$_ }) -join "`n")
        if ($LASTEXITCODE -ne 0) { return 'absent' }
        if ($txt -match '(?im)^\s*State\s*:\s*(.+?)\s*$') {
            $s = $Matches[1].Trim().ToLowerInvariant()
            if ($s -like 'enabled*' -or $s -like 'enable pending*') { return 'enabled' }
            if ($s -like 'disabled*' -or $s -like 'disable pending*') { return 'disabled' }
        }
    } catch { }
    return 'absent'
}

function Set-FeatureState([string]$name, [string]$state) {
    $arg = '/Disable-Feature'
    if ($state -ne 'disabled') { $arg = '/Enable-Feature' }
    $txt = (@(& dism.exe /English /Online $arg "/FeatureName:$name" /NoRestart /Quiet 2>&1 | ForEach-Object { [string]$_ }) -join "`n")
    if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne 3010) { throw "DISM не смог изменить компонент $name (код $LASTEXITCODE)" }
    return $txt
}

function Check-Label($c) {
    if ($c.label) { return [string]$c.label }
    if ($c.type -eq 'reg') { return "$($c.hive)\$($c.path) → $($c.name)" }
    if ($c.type -eq 'service') { return "Служба $($c.name)" }
    if ($c.type -eq 'task') { return "Задача $(Split-Task $c.path | ForEach-Object { $_.name })" }
    if ($c.type -eq 'taskmatch') { return "Задачи $($c.match)" }
    if ($c.type -eq 'feature') { return "Компонент Windows $($c.name)" }
    if ($c.type -eq 'netpower') { return 'Сетевые адаптеры → отключение для экономии энергии' }
    if ($c.type -eq 'cleanup') { return "Временные файлы и кэш: $(Format-Size ([Math]::Max(0, (Get-JunkSize))))" }
    if ($c.type -eq 'msi_gpu') { return 'Видеокарта → режим MSI (Message Signaled Interrupts)' }
    if ($c.type -eq 'nvidia_gpu') { return 'NVIDIA → принудительный P0-state' }
    if ($c.type -eq 'amd_gpu') { return 'AMD → отключение ULPS и power gating' }
    if ($c.type -eq 'winsxs') { return 'Хранилище компонентов Windows (WinSxS)' }
    if ($c.type -eq 'dns') { return 'DNS-серверы и DNS-кэш' }
    if ($c.type -eq 'appx') { return "Приложение $($c.name)" }
    if ($c.type -eq 'reserved') { return 'Зарезервированное хранилище Windows' }
    if ($c.type -eq 'lastaccess') { return 'NTFS → запись времени последнего доступа' }
    if ($c.type -eq 'trim') { return 'SSD → TRIM (DisableDeleteNotify)' }
    if ($c.type -eq 'tcp_lowlat') { return 'TCP → TcpAckFrequency и TCPNoDelay' }
    if ($c.type -eq 'boot') { return 'BCD → меню загрузки и анимация загрузки' }
    if ($c.type -eq 'lowdisk') {
        $di = Get-SysDiskInfo
        if ($di.ok) { return "Уведомление о малом месте на диске (свободно $($di.freePct)% на $($env:SystemDrive))" }
        return 'Уведомление о малом месте на диске'
    }
    return "$($c.type)"
}

$script:NetKeys = $null
function Get-NetKeys {
    if ($null -ne $script:NetKeys) { return $script:NetKeys }
    $script:NetKeys = @()
    $base = 'SYSTEM\CurrentControlSet\Control\Class\{4d36e972-e325-11ce-bfc1-08002be10318}'
    try {
        $k = [Microsoft.Win32.Registry]::LocalMachine.OpenSubKey($base, $false)
        if ($null -ne $k) {
            foreach ($n in $k.GetSubKeyNames()) {
                if ($n -notmatch '^\d{4}$') { continue }
                $sk = $k.OpenSubKey($n, $false)
                if ($null -eq $sk) { continue }
                $desc = [string]$sk.GetValue('DriverDesc', '')
                $hasNdi = $null -ne $sk.OpenSubKey('Ndi', $false)
                $sk.Close()
                if ($desc -and $hasNdi) { $script:NetKeys += @{ sub = $n; desc = $desc; path = "$base\$n" } }
            }
            $k.Close()
        }
    } catch { }
    return $script:NetKeys
}

function Get-GpuClassKeys([string]$vendor) {
    $out = @()
    $base = 'SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}'
    try {
        $k = [Microsoft.Win32.Registry]::LocalMachine.OpenSubKey($base, $false)
        if ($null -ne $k) {
            foreach ($n in $k.GetSubKeyNames()) {
                if ($n -notmatch '^\d{4}$') { continue }
                $sk = $k.OpenSubKey($n, $false)
                if ($null -eq $sk) { continue }
                $desc = [string]$sk.GetValue('DriverDesc', '')
                $sk.Close()
                $match = $false
                if ($vendor -eq 'nvidia' -and $desc -match 'nvidia') { $match = $true }
                if ($vendor -eq 'amd' -and ($desc -match 'amd' -or $desc -match 'radeon')) { $match = $true }
                if ($match) { $out += @{ sub = $n; path = "$base\$n"; desc = $desc } }
            }
            $k.Close()
        }
    } catch { }
    return $out
}

function Get-MsiAdapters {
    $out = @()
    try {
        foreach ($c in @(Get-CimInstance -ClassName Win32_VideoController -ErrorAction SilentlyContinue)) {
            $pnp = [string]$c.PNPDeviceID
            if ($pnp -match '^PCI\\VEN_') { $out += @{ pnp = $pnp; name = [string]$c.Name } }
        }
    } catch { }
    return $out
}

$script:JunkSize = $null
function Format-Size([long]$b) {
    if ($b -ge 1GB) { return ('{0:N1} ГБ' -f ($b / 1GB)) }
    if ($b -ge 1MB) { return ('{0:N0} МБ' -f ($b / 1MB)) }
    return ('{0:N0} КБ' -f ($b / 1KB))
}

function Get-JunkTargets {
    $t = @()
    $win = $env:SystemRoot
    if ($env:TEMP) { $t += @{ path = $env:TEMP; label = 'временные файлы пользователя'; age = $true } }
    $t += @{ path = (Join-Path $win 'Temp'); label = 'временные файлы Windows'; age = $true }
    $t += @{ path = (Join-Path $win 'SoftwareDistribution\Download'); label = 'скачанные обновления Windows'; age = $false }
    $t += @{ path = (Join-Path $win 'SoftwareDistribution\DeliveryOptimization'); label = 'кэш раздачи обновлений'; age = $false }
    $t += @{ path = (Join-Path $win 'ServiceProfiles\NetworkService\AppData\Local\Microsoft\Windows\DeliveryOptimization\Cache'); label = 'кэш раздачи обновлений'; age = $false }
    $t += @{ path = (Join-Path $win 'Prefetch'); label = 'кэш предзагрузки'; age = $false }
    $t += @{ path = (Join-Path $env:ProgramData 'Microsoft\Windows\WER\ReportArchive'); label = 'отчёты об ошибках'; age = $false }
    $t += @{ path = (Join-Path $env:ProgramData 'Microsoft\Windows\WER\ReportQueue'); label = 'отчёты об ошибках'; age = $false }
    if ($env:LOCALAPPDATA) {
        $t += @{ path = (Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\WER'); label = 'отчёты об ошибках'; age = $false }
        $t += @{ path = (Join-Path $env:LOCALAPPDATA 'D3DSCache'); label = 'кэш DirectX'; age = $false }
        $exp = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Explorer'
        $t += @{ path = (Join-Path $exp 'thumbcache_*.db'); label = 'кэш эскизов'; age = $false; glob = $true }
        $t += @{ path = (Join-Path $exp 'iconcache_*.db'); label = 'кэш значков'; age = $false; glob = $true }
        $t += @{ path = (Join-Path $env:LOCALAPPDATA 'IconCache.db'); label = 'кэш значков'; age = $false }
    }
    return $t
}

function Test-OldEnough([string]$file, [int]$ageMin) {
    if ($ageMin -le 0) { return $true }
    try { return ((Get-Date) - [System.IO.File]::GetLastWriteTime($file)).TotalMinutes -ge $ageMin } catch { return $false }
}

function Measure-Dir([string]$path, [int]$ageMin) {
    if ([System.IO.File]::Exists($path)) {
        try { if (Test-OldEnough $path $ageMin) { return (New-Object System.IO.FileInfo $path).Length } } catch { }
        return 0
    }
    if (-not (Test-Path -LiteralPath $path)) { return -1 }
    $sum = [long]0
    $stack = New-Object System.Collections.Stack
    $stack.Push($path)
    while ($stack.Count -gt 0) {
        $d = $stack.Pop()
        try {
            foreach ($f in [System.IO.Directory]::GetFiles($d)) {
                try {
                    if (Test-OldEnough $f $ageMin) { $sum += (New-Object System.IO.FileInfo $f).Length }
                } catch { }
            }
            foreach ($sd in [System.IO.Directory]::GetDirectories($d)) {
                try {
                    $attr = [System.IO.File]::GetAttributes($sd)
                    if (($attr -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { continue }
                    $stack.Push($sd)
                } catch { }
            }
        } catch { }
    }
    return $sum
}

function Get-JunkSize {
    if ($null -ne $script:JunkSize) { return $script:JunkSize }
    $total = [long]0; $found = $false
    foreach ($t in (Get-JunkTargets)) {
        $am = 0
        if ($t.age) { $am = 10 }
        if ($t.glob) {
            foreach ($f in @(Get-ChildItem -Path $t.path -File -Force -ErrorAction SilentlyContinue)) {
                try { if (Test-OldEnough $f.FullName $am) { $total += $f.Length; $found = $true } } catch { }
            }
            continue
        }
        if (-not (Test-Path -LiteralPath $t.path)) { continue }
        $found = $true
        $total += [Math]::Max(0, (Measure-Dir $t.path $am))
    }
    if (-not $found) { $script:JunkSize = -1; return -1 }
    $script:JunkSize = $total
    return $total
}

function Clean-StateFile {
    try { return (Join-Path (Split-Path $job.backupDir -Parent) 'cleanup.json') } catch { return $null }
}
function Read-CleanResidue {
    $f = Clean-StateFile
    if (-not $f -or -not (Test-Path -LiteralPath $f)) { return -1 }
    try { $o = Get-Content -LiteralPath $f -Raw -Encoding UTF8 | ConvertFrom-Json; return [long]$o.residue } catch { return -1 }
}
function Save-CleanResidue([long]$res) {
    $f = Clean-StateFile
    if (-not $f) { return }
    try { @{ residue = $res; at = (Get-Date).ToString('o') } | ConvertTo-Json | Set-Content -LiteralPath $f -Encoding UTF8 } catch { }
}

function Clear-Junk([string]$path, [int]$ageMin) {
    $freed = [long]0; $removed = 0
    if ($path -match '[\*\?]') {
        foreach ($f in @(Get-ChildItem -Path $path -File -Force -ErrorAction SilentlyContinue)) {
            try {
                if (-not (Test-OldEnough $f.FullName $ageMin)) { continue }
                $len = $f.Length
                [System.IO.File]::Delete($f.FullName)
                $freed += $len; $removed++
            } catch { }
        }
        return @{ freed = $freed; removed = $removed }
    }
    if ([System.IO.File]::Exists($path)) {
        try {
            if (Test-OldEnough $path $ageMin) {
                $len = (New-Object System.IO.FileInfo $path).Length
                [System.IO.File]::Delete($path)
                $freed += $len; $removed++
            }
        } catch { }
        return @{ freed = $freed; removed = $removed }
    }
    if (-not (Test-Path -LiteralPath $path)) { return @{ freed = 0; removed = 0 } }
    try {
        foreach ($f in @([System.IO.Directory]::GetFiles($path))) {
            try {
                $attr = [System.IO.File]::GetAttributes($f)
                if (($attr -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { continue }
                if (-not (Test-OldEnough $f $ageMin)) { continue }
                $len = (New-Object System.IO.FileInfo $f).Length
                [System.IO.File]::Delete($f)
                $freed += $len; $removed++
            } catch { }
        }
        foreach ($sd in @([System.IO.Directory]::GetDirectories($path))) {
            try {
                $attr = [System.IO.File]::GetAttributes($sd)
                if (($attr -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { continue }
                $before = Measure-Dir $sd $ageMin
                Remove-Item -LiteralPath $sd -Recurse -Force -ErrorAction SilentlyContinue
                if (-not (Test-Path -LiteralPath $sd)) { $freed += [Math]::Max(0, $before) }
                else { $after = Measure-Dir $sd $ageMin; $freed += [Math]::Max(0, $before - [Math]::Max(0, $after)) }
                $removed++
            } catch { }
        }
    } catch { }
    return @{ freed = $freed; removed = $removed }
}

function Clear-JunkSafe([string]$path, [int]$ageMin) {
    $freed = [long]0; $removed = 0
    if (-not (Test-Path -LiteralPath $path)) { return @{ freed = 0; removed = 0 } }
    if ([System.IO.File]::Exists($path)) {
        try {
            $attr = [System.IO.File]::GetAttributes($path)
            if (($attr -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { return @{ freed = 0; removed = 0 } }
            if (-not (Test-OldEnough $path $ageMin)) { return @{ freed = 0; removed = 0 } }
            $len = (New-Object System.IO.FileInfo $path).Length
            [System.IO.File]::Delete($path)
            return @{ freed = $len; removed = 1 }
        } catch { return @{ freed = 0; removed = 0 } }
    }
    $dirs = New-Object System.Collections.ArrayList
    $stack = New-Object System.Collections.Stack
    $stack.Push($path)
    while ($stack.Count -gt 0) {
        $d = $stack.Pop()
        [void]$dirs.Add($d)
        try {
            foreach ($f in @([System.IO.Directory]::GetFiles($d))) {
                try {
                    $attr = [System.IO.File]::GetAttributes($f)
                    if (($attr -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { continue }
                    if ((New-Object System.IO.FileInfo $f).Name -ieq 'desktop.ini') { continue }
                    if (-not (Test-OldEnough $f $ageMin)) { continue }
                    $len = (New-Object System.IO.FileInfo $f).Length
                    [System.IO.File]::Delete($f)
                    $freed += $len; $removed++
                } catch { }
            }
            foreach ($sd in @([System.IO.Directory]::GetDirectories($d))) {
                try {
                    $attr = [System.IO.File]::GetAttributes($sd)
                    if (($attr -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { continue }
                    $stack.Push($sd)
                } catch { }
            }
        } catch { }
    }
    foreach ($d in @($dirs | Sort-Object { $_.Length } -Descending)) {
        if ($d -eq $path) { continue }
        try {
            if (@([System.IO.Directory]::GetFileSystemEntries($d)).Count -eq 0) {
                [System.IO.Directory]::Delete($d); $removed++
            }
        } catch { }
    }
    return @{ freed = $freed; removed = $removed }
}

function Get-RecyclePaths {
    $out = @()
    try {
        foreach ($dr in [System.IO.DriveInfo]::GetDrives()) {
            try {
                if (-not $dr.IsReady) { continue }
                if ($dr.DriveType -ne [System.IO.DriveType]::Fixed) { continue }
                $p = Join-Path $dr.RootDirectory.FullName '$Recycle.Bin'
                if (Test-Path -LiteralPath $p) { $out += $p }
            } catch { }
        }
    } catch { }
    return @($out | Select-Object -Unique)
}

function Get-RecycleInfo {
    $size = [long]0; $count = 0
    foreach ($bin in @(Get-RecyclePaths)) {
        try {
            $stack = New-Object System.Collections.Stack
            $stack.Push($bin)
            while ($stack.Count -gt 0) {
                $d = $stack.Pop()
                try {
                    foreach ($f in @([System.IO.Directory]::GetFiles($d))) {
                        try {
                            $fi = New-Object System.IO.FileInfo $f
                            if ($fi.Name -ieq 'desktop.ini') { continue }
                            $size += $fi.Length; $count++
                        } catch { }
                    }
                    foreach ($sd in @([System.IO.Directory]::GetDirectories($d))) {
                        try {
                            $attr = [System.IO.File]::GetAttributes($sd)
                            if (($attr -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { continue }
                            $stack.Push($sd)
                        } catch { }
                    }
                } catch { }
            }
        } catch { }
    }
    return @{ size = $size; count = $count }
}

function Get-CatAgeMin($c) {
    if ($c.ageMin) { return [int]$c.ageMin }
    if ($c.age) { return 10 }
    return 0
}

$script:ProcSet = $null
function Get-ProcSet {
    if ($null -ne $script:ProcSet) { return $script:ProcSet }
    $set = @{}
    try {
        foreach ($p in @(Get-Process -ErrorAction SilentlyContinue)) {
            try { $set[([string]$p.ProcessName).ToLowerInvariant()] = $true } catch { }
        }
    } catch { }
    $script:ProcSet = $set
    return $set
}

function Get-JunkRunning($c) {
    if (-not $c.procs) { return @() }
    $set = Get-ProcSet
    $out = @()
    foreach ($pr in @($c.procs)) {
        if ($set.ContainsKey([string]$pr.n)) {
            if ($out -notcontains [string]$pr.label) { $out += [string]$pr.label }
        }
    }
    return @($out)
}

function Get-JunkCategories {
    $t = @()
    $win = $env:SystemRoot
    $local = $env:LOCALAPPDATA
    $appdata = $env:APPDATA
    $pd = $env:ProgramData

    $steam = $null
    try { $steam = [string](Get-ItemProperty -Path 'HKCU:\Software\Valve\Steam' -Name SteamPath -ErrorAction SilentlyContinue).SteamPath } catch { }
    if (-not $steam) { $steam = 'C:\Program Files (x86)\Steam' }
    $steam = $steam.Trim('"') -replace '/', '\'

    $t += @{ id = 'recycle'; title = 'Корзина'; hint = 'Удалённые вами файлы. После очистки восстановить их будет нельзя.'; special = 'recycle'; age = $false; files = $false; paths = @() }
    $t += @{ id = 'temp_user'; title = 'Временные файлы'; hint = 'Кэш программ и установщиков в папке TEMP. Свежие файлы (моложе 10 минут) не трогаю.'; paths = @($env:TEMP); ageMin = 10; files = $false }
    $t += @{ id = 'temp_windows'; title = 'Временные файлы Windows'; hint = 'Мусор системных служб в папках Windows\Temp и SystemTemp. Свежие файлы (моложе 10 минут) не трогаю.'; paths = @((Join-Path $win 'Temp'), (Join-Path $win 'SystemTemp')); ageMin = 10; files = $false }
    $t += @{ id = 'windows_update'; title = 'Кэш обновлений Windows'; hint = 'Скачанные пакеты обновлений и кэш раздачи. Windows скачает нужное снова.'; paths = @(
        (Join-Path $win 'SoftwareDistribution\Download'),
        (Join-Path $win 'SoftwareDistribution\DeliveryOptimization'),
        (Join-Path $win 'ServiceProfiles\NetworkService\AppData\Local\Microsoft\Windows\DeliveryOptimization\Cache'),
        (Join-Path $local 'Microsoft\Windows\DeliveryOptimization\Cache')
    ); ageMin = 1440; files = $false; procs = @(
        @{ n = 'tiworker'; label = 'Центр обновления Windows' },
        @{ n = 'trustedinstaller'; label = 'Центр обновления Windows' },
        @{ n = 'wuauclt'; label = 'Центр обновления Windows' },
        @{ n = 'usoclient'; label = 'Центр обновления Windows' },
        @{ n = 'mousocoreworker'; label = 'Центр обновления Windows' }
    ) }
    $t += @{ id = 'prefetch'; title = 'Кэш предзагрузки (Prefetch)'; hint = 'Помогает Windows быстрее запускать программы. Windows соберёт его заново. Свежие файлы (моложе суток) не трогаю.'; paths = @((Join-Path $win 'Prefetch')); ageMin = 1440; files = $false }
    $t += @{ id = 'browsers'; title = 'Кэш браузеров'; hint = 'Только кэш страниц Chrome, Edge, Firefox, Opera, Brave, Vivaldi, Chromium и Яндекс.Браузера. Пароли, куки, история и входы не трогаем.'; optional = $true; paths = @(
        (Join-Path $local 'Google\Chrome\User Data\*\Cache'), (Join-Path $local 'Google\Chrome\User Data\*\Code Cache'), (Join-Path $local 'Google\Chrome\User Data\*\GPUCache'),
        (Join-Path $local 'Google\Chrome\User Data\ShaderCache'), (Join-Path $local 'Google\Chrome\User Data\GrShaderCache'), (Join-Path $local 'Google\Chrome\User Data\GraphiteDawnCache'), (Join-Path $local 'Google\Chrome\User Data\DawnGraphiteCache'), (Join-Path $local 'Google\Chrome\User Data\DawnWebGPUCache'),
        (Join-Path $local 'Microsoft\Edge\User Data\*\Cache'), (Join-Path $local 'Microsoft\Edge\User Data\*\Code Cache'), (Join-Path $local 'Microsoft\Edge\User Data\*\GPUCache'),
        (Join-Path $local 'Microsoft\Edge\User Data\ShaderCache'), (Join-Path $local 'Microsoft\Edge\User Data\GrShaderCache'), (Join-Path $local 'Microsoft\Edge\User Data\GraphiteDawnCache'), (Join-Path $local 'Microsoft\Edge\User Data\DawnGraphiteCache'), (Join-Path $local 'Microsoft\Edge\User Data\DawnWebGPUCache'),
        (Join-Path $local 'BraveSoftware\Brave-Browser\User Data\*\Cache'), (Join-Path $local 'BraveSoftware\Brave-Browser\User Data\*\Code Cache'), (Join-Path $local 'BraveSoftware\Brave-Browser\User Data\*\GPUCache'),
        (Join-Path $local 'BraveSoftware\Brave-Browser\User Data\ShaderCache'), (Join-Path $local 'BraveSoftware\Brave-Browser\User Data\GrShaderCache'), (Join-Path $local 'BraveSoftware\Brave-Browser\User Data\GraphiteDawnCache'), (Join-Path $local 'BraveSoftware\Brave-Browser\User Data\DawnGraphiteCache'), (Join-Path $local 'BraveSoftware\Brave-Browser\User Data\DawnWebGPUCache'),
        (Join-Path $local 'Yandex\YandexBrowser\User Data\*\Cache'), (Join-Path $local 'Yandex\YandexBrowser\User Data\*\Code Cache'), (Join-Path $local 'Yandex\YandexBrowser\User Data\*\GPUCache'),
        (Join-Path $local 'Yandex\YandexBrowser\User Data\ShaderCache'), (Join-Path $local 'Yandex\YandexBrowser\User Data\GrShaderCache'), (Join-Path $local 'Yandex\YandexBrowser\User Data\GraphiteDawnCache'), (Join-Path $local 'Yandex\YandexBrowser\User Data\DawnGraphiteCache'), (Join-Path $local 'Yandex\YandexBrowser\User Data\DawnWebGPUCache'),
        (Join-Path $local 'Chromium\User Data\*\Cache'), (Join-Path $local 'Chromium\User Data\*\Code Cache'), (Join-Path $local 'Chromium\User Data\*\GPUCache'),
        (Join-Path $local 'Chromium\User Data\ShaderCache'), (Join-Path $local 'Chromium\User Data\GrShaderCache'), (Join-Path $local 'Chromium\User Data\GraphiteDawnCache'), (Join-Path $local 'Chromium\User Data\DawnGraphiteCache'), (Join-Path $local 'Chromium\User Data\DawnWebGPUCache'),
        (Join-Path $local 'Vivaldi\User Data\*\Cache'), (Join-Path $local 'Vivaldi\User Data\*\Code Cache'), (Join-Path $local 'Vivaldi\User Data\*\GPUCache'),
        (Join-Path $local 'Opera Software\Opera Stable\Cache'), (Join-Path $local 'Opera Software\Opera Stable\Code Cache'), (Join-Path $local 'Opera Software\Opera Stable\GPUCache'),
        (Join-Path $appdata 'Opera Software\Opera Stable\Cache'), (Join-Path $appdata 'Opera Software\Opera Stable\Code Cache'), (Join-Path $appdata 'Opera Software\Opera Stable\GPUCache'),
        (Join-Path $local 'Opera Software\Opera GX Stable\Cache'), (Join-Path $local 'Opera Software\Opera GX Stable\Code Cache'), (Join-Path $local 'Opera Software\Opera GX Stable\GPUCache'),
        (Join-Path $appdata 'Opera Software\Opera GX Stable\Cache'), (Join-Path $appdata 'Opera Software\Opera GX Stable\Code Cache'), (Join-Path $appdata 'Opera Software\Opera GX Stable\GPUCache'),
        (Join-Path $local 'Mozilla\Firefox\Profiles\*\cache2'), (Join-Path $local 'Mozilla\Firefox\Profiles\*\startupCache'), (Join-Path $local 'Mozilla\Firefox\Profiles\*\shader-cache')
    ); ageMin = 1440; files = $false; procs = @(
        @{ n = 'chrome'; label = 'Google Chrome' },
        @{ n = 'msedge'; label = 'Microsoft Edge' },
        @{ n = 'firefox'; label = 'Mozilla Firefox' },
        @{ n = 'opera'; label = 'Opera' },
        @{ n = 'brave'; label = 'Brave' },
        @{ n = 'vivaldi'; label = 'Vivaldi' },
        @{ n = 'chromium'; label = 'Chromium' },
        @{ n = 'browser'; label = 'Яндекс Браузер' }
    ) }
    $t += @{ id = 'discord'; title = 'Кэш Discord'; hint = 'Кэш картинок и обновлений Discord. Вход в аккаунт и настройки сохраняются.'; optional = $true; paths = @(
        (Join-Path $appdata 'discord\Cache'), (Join-Path $appdata 'discord\Code Cache'), (Join-Path $appdata 'discord\GPUCache'), (Join-Path $appdata 'discord\ShaderCache'), (Join-Path $appdata 'discord\GrShaderCache'), (Join-Path $appdata 'discord\DawnGraphiteCache'), (Join-Path $appdata 'discord\DawnWebGPUCache'), (Join-Path $appdata 'discord\Shared Dictionary'), (Join-Path $appdata 'discord\logs'),
        (Join-Path $appdata 'discordptb\Cache'), (Join-Path $appdata 'discordcanary\Cache')
    ); ageMin = 1440; files = $false; procs = @(
        @{ n = 'discord'; label = 'Discord' },
        @{ n = 'discordptb'; label = 'Discord PTB' },
        @{ n = 'discordcanary'; label = 'Discord Canary' }
    ) }
    $t += @{ id = 'steam'; title = 'Кэш Steam'; hint = 'Кэш интерфейса, логи и шейдеры Steam. Игры, сохранения и вход в аккаунт не трогаем.'; optional = $true; paths = @(
        (Join-Path $steam 'htmlcache'), (Join-Path $steam 'logs'), (Join-Path $steam 'appcache'), (Join-Path $steam 'steamapps\shadercache'), (Join-Path $steam 'steamapps\temp'), (Join-Path $steam 'config\htmlcache'),
        (Join-Path $local 'Steam\htmlcache'), (Join-Path $local 'Steam\logs')
    ); ageMin = 1440; files = $false; procs = @(
        @{ n = 'steam'; label = 'Steam' }
    ) }
    $t += @{ id = 'inetcache'; title = 'Кэш интернета (INetCache)'; hint = 'Временные файлы, которые программы сохраняют при работе в сети. Свежие файлы (моложе суток) не трогаю.'; paths = @((Join-Path $local 'Microsoft\Windows\INetCache')); ageMin = 1440; files = $false }
    $t += @{ id = 'dxcache'; title = 'Кэш DirectX и видеокарты'; hint = 'Шейдеры и кэш драйверов NVIDIA, AMD и Intel. Видеокарта создаст их заново при запуске игр.'; paths = @(
        (Join-Path $local 'D3DSCache'),
        (Join-Path $local 'NVIDIA\DXCache'), (Join-Path $local 'NVIDIA\GLCache'), (Join-Path $local 'NVIDIA Corporation\NV_Cache'), (Join-Path $pd 'NVIDIA Corporation\NV_Cache'),
        (Join-Path $local 'AMD\DxCache'), (Join-Path $local 'AMD\GLCache'), (Join-Path $local 'AMD\VkCache'),
        (Join-Path $local 'Intel\ShaderCache'), (Join-Path $local 'Intel\VkCache')
    ); ageMin = 1440; files = $false }
    $t += @{ id = 'wer'; title = 'Отчёты об ошибках'; hint = 'Архивы и очереди отчётов Windows и программ об ошибках.'; paths = @(
        (Join-Path $pd 'Microsoft\Windows\WER\ReportArchive'),
        (Join-Path $pd 'Microsoft\Windows\WER\ReportQueue'),
        (Join-Path $pd 'Microsoft\Windows\WER\Temp'),
        (Join-Path $local 'Microsoft\Windows\WER')
    ); ageMin = 1440; files = $false }
    $t += @{ id = 'crash'; title = 'Дампы BSOD и журналы сбоев'; hint = 'Аварийные дампы памяти (включая MEMORY.DMP) и старые системные журналы.'; paths = @(
        (Join-Path $local 'CrashDumps'),
        (Join-Path $win 'Minidump'),
        (Join-Path $win 'LiveKernelReports'),
        (Join-Path $win 'MEMORY.DMP'),
        (Join-Path $win 'Logs\CBS'),
        (Join-Path $win 'Logs\DISM'),
        (Join-Path $win 'Logs\WindowsUpdate'),
        (Join-Path $win 'Logs\NetSetup'),
        (Join-Path $win 'Logs\waasmedic'),
        (Join-Path $win 'Logs\MoSetup')
    ); ageMin = 1440; files = $false }
    $t += @{ id = 'thumbnails'; title = 'Эскизы и значки'; hint = 'Кэш миниатюр и значков Проводника. Проводник создаст их заново.'; paths = @(
        (Join-Path $local 'Microsoft\Windows\Explorer\thumbcache_*.db'),
        (Join-Path $local 'Microsoft\Windows\Explorer\iconcache_*.db'),
        (Join-Path $local 'Microsoft\Windows\Caches')
    ); age = $false; files = $true }
    $t += @{ id = 'store'; title = 'Кэши Microsoft Store и приложений'; hint = 'Кэш пакетов из Microsoft Store (LocalCache и TempState). Входы и данные приложений в LocalState не трогаем.'; optional = $true; paths = @(
        (Join-Path $local 'Packages\*\LocalCache'),
        (Join-Path $local 'Packages\*\TempState')
    ); ageMin = 1440; files = $false }
    $t += @{ id = 'appcache'; title = 'Кэши приложений'; hint = 'Кэш медиа, мессенджеров и журналы программ. Входы, переписка, документы и настройки остаются на месте.'; optional = $true; paths = @(
        (Join-Path $appdata 'YandexMusic\Cache'), (Join-Path $appdata 'YandexMusic\Code Cache'), (Join-Path $appdata 'YandexMusic\GPUCache'), (Join-Path $appdata 'YandexMusic\GrShaderCache'), (Join-Path $appdata 'YandexMusic\ShaderCache'), (Join-Path $appdata 'YandexMusic\DawnGraphiteCache'), (Join-Path $appdata 'YandexMusic\DawnWebGPUCache'), (Join-Path $appdata 'YandexMusic\logs'),
        (Join-Path $appdata 'Telegram Desktop\tdata\user_data\cache'), (Join-Path $appdata 'Telegram Desktop\tdata\user_data\media_cache'),
        (Join-Path $appdata 'Microsoft\Teams\Cache'), (Join-Path $appdata 'Microsoft\Teams\Code Cache'), (Join-Path $appdata 'Microsoft\Teams\GPUCache'), (Join-Path $appdata 'Microsoft\Teams\logs'),
        (Join-Path $appdata 'Slack\Cache'), (Join-Path $appdata 'Slack\Code Cache'), (Join-Path $appdata 'Slack\GPUCache'), (Join-Path $appdata 'Slack\logs'),
        (Join-Path $appdata 'Zoom\logs')
    ); ageMin = 1440; files = $false; procs = @(
        @{ n = 'yandexmusic'; label = 'Яндекс Музыка' },
        @{ n = 'telegram'; label = 'Telegram' },
        @{ n = 'ms-teams'; label = 'Microsoft Teams' },
        @{ n = 'teams'; label = 'Microsoft Teams' },
        @{ n = 'slack'; label = 'Slack' },
        @{ n = 'zoom'; label = 'Zoom' }
    ) }
    $t += @{ id = 'launchers'; title = 'Кэши игровых лаунчеров'; hint = 'Веб-кэш, журналы, временные файлы и кэш обновлений лаунчеров. Игры, загрузки, сохранения, входы и шейдеры не трогаем.'; optional = $true; paths = @(
        (Join-Path $local 'Overwolf\CefBrowserCache'), (Join-Path $local 'Overwolf\PackagesCache'), (Join-Path $local 'Overwolf\temp'), (Join-Path $local 'Overwolf\Log'),
        (Join-Path $pd 'Overwolf\Temp'), (Join-Path $pd 'Overwolf\Log'),
        (Join-Path $appdata 'CurseForge\Cache'), (Join-Path $appdata 'CurseForge\Code Cache'), (Join-Path $appdata 'CurseForge\GPUCache'), (Join-Path $appdata 'CurseForge\ShaderCache'), (Join-Path $appdata 'CurseForge\GrShaderCache'), (Join-Path $appdata 'CurseForge\DawnGraphiteCache'), (Join-Path $appdata 'CurseForge\DawnWebGPUCache'), (Join-Path $appdata 'CurseForge\logs'),
        (Join-Path $local 'EpicGamesLauncher\Saved\webcache'), (Join-Path $local 'EpicGamesLauncher\Saved\Logs'), (Join-Path $local 'EpicGamesLauncher\Saved\Crashes'),
        (Join-Path $local 'Battle.net\Cache'), (Join-Path $local 'Battle.net\Logs'), (Join-Path $appdata 'Battle.net\Logs'),
        (Join-Path $local 'Riot Games\Riot Client\Logs'), (Join-Path $local 'Riot Games\Riot Client\Cache'), (Join-Path $local 'Riot Games\Riot Client\CrashDumps'),
        (Join-Path $local 'Ubisoft Game Launcher\cache'), (Join-Path $local 'Ubisoft Game Launcher\logs'),
        (Join-Path $local 'Electronic Arts\EA Desktop\Logs'), (Join-Path $local 'EA\EA Desktop\Logs'),
        (Join-Path $local 'GOG.com\Galaxy\Logs'), (Join-Path $local 'GOG.com\Galaxy\webcache'),
        (Join-Path $local 'Rockstar Games\Launcher\Logs'), (Join-Path $local 'Rockstar Games\Launcher\Cache')
    ); ageMin = 1440; files = $false; procs = @(
        @{ n = 'overwolf'; label = 'Overwolf' },
        @{ n = 'overwolfbrowser'; label = 'Overwolf' },
        @{ n = 'overwolfhelper'; label = 'Overwolf' },
        @{ n = 'overwolfhelper64'; label = 'Overwolf' },
        @{ n = 'curseforge'; label = 'CurseForge' },
        @{ n = 'epicgameslauncher'; label = 'Epic Games Launcher' },
        @{ n = 'epicwebhelper'; label = 'Epic Games Launcher' },
        @{ n = 'battle.net'; label = 'Battle.net' },
        @{ n = 'battle.net launcher'; label = 'Battle.net' },
        @{ n = 'riotclientservices'; label = 'Riot Client' },
        @{ n = 'riotclientux'; label = 'Riot Client' },
        @{ n = 'riotclientuxrender'; label = 'Riot Client' },
        @{ n = 'ubisoftconnect'; label = 'Ubisoft Connect' },
        @{ n = 'upc'; label = 'Ubisoft Connect' },
        @{ n = 'ubisoftgamelauncher'; label = 'Ubisoft Connect' },
        @{ n = 'ubisoftgamelauncher64'; label = 'Ubisoft Connect' },
        @{ n = 'eadesktop'; label = 'EA app' },
        @{ n = 'eaapp'; label = 'EA app' },
        @{ n = 'origin'; label = 'EA app' },
        @{ n = 'galaxyclient'; label = 'GOG Galaxy' }
    ) }
    $t += @{ id = 'devtools'; title = 'Инструменты разработки'; hint = 'Восстанавливаемые кэши npm, pip, Gradle, NuGet, редакторов и движков. Проекты, настройки и расширения не трогаем.'; optional = $true; paths = @(
        (Join-Path $local 'npm-cache'), (Join-Path $appdata 'npm-cache'),
        (Join-Path $local 'Yarn\Cache'), (Join-Path $local 'pip\Cache'),
        (Join-Path $env:USERPROFILE '.gradle\caches'),
        (Join-Path $local 'NuGet\v3-cache'),
        (Join-Path $appdata 'Code\Cache'), (Join-Path $appdata 'Code\CachedData'), (Join-Path $appdata 'Code\GPUCache'), (Join-Path $appdata 'Code\Code Cache'), (Join-Path $appdata 'Code\logs'),
        (Join-Path $local 'JetBrains\*\caches'),
        (Join-Path $local 'UnrealEngine\Common\DerivedDataCache'),
        (Join-Path $local 'Unity\cache')
    ); ageMin = 1440; files = $false; procs = @(
        @{ n = 'code'; label = 'VS Code' },
        @{ n = 'devenv'; label = 'Visual Studio' },
        @{ n = 'node'; label = 'Node.js' },
        @{ n = 'java'; label = 'Java' },
        @{ n = 'dotnet'; label = '.NET' },
        @{ n = 'python'; label = 'Python' },
        @{ n = 'idea64'; label = 'JetBrains IDE' },
        @{ n = 'pycharm64'; label = 'JetBrains IDE' },
        @{ n = 'webstorm64'; label = 'JetBrains IDE' },
        @{ n = 'phpstorm64'; label = 'JetBrains IDE' },
        @{ n = 'clion64'; label = 'JetBrains IDE' },
        @{ n = 'rider64'; label = 'JetBrains IDE' },
        @{ n = 'goland64'; label = 'JetBrains IDE' },
        @{ n = 'datagrip64'; label = 'JetBrains IDE' },
        @{ n = 'rustrover64'; label = 'JetBrains IDE' },
        @{ n = 'studio64'; label = 'Android Studio' },
        @{ n = 'unrealeditor'; label = 'Unreal Engine' },
        @{ n = 'unity'; label = 'Unity' }
    ) }
    return $t
}

function Resolve-JunkPaths($c) {
    $out = @()
    foreach ($p in @($c.paths)) {
        if (-not $p) { continue }
        try {
            if ($c.files) {
                if ($p -match '[\*\?]') { foreach ($f in @(Get-ChildItem -Path $p -File -Force -ErrorAction SilentlyContinue)) { $out += $f.FullName } }
                elseif (Test-Path -LiteralPath $p) { $out += $p }
            } elseif ($p -match '[\*\?]') {
                foreach ($d in @(Get-ChildItem -Path $p -Directory -Force -ErrorAction SilentlyContinue)) { $out += $d.FullName }
            } elseif (Test-Path -LiteralPath $p) { $out += $p }
        } catch { }
    }
    return @($out | Select-Object -Unique)
}

function Get-JunkActiveCategories {
    $out = @()
    foreach ($c in @(Get-JunkCategories)) {
        if ($c.optional) {
            $paths = @(Resolve-JunkPaths $c)
            if ($paths.Count -eq 0) { continue }
        }
        $out += $c
    }
    return $out
}

function Get-JunkCatBytes($c) {
    if ($c.special -eq 'recycle') { return [long](Get-RecycleInfo).size }
    $sum = [long]0
    $am = Get-CatAgeMin $c
    foreach ($p in @(Resolve-JunkPaths $c)) {
        try {
            if ([System.IO.File]::Exists($p)) {
                if (-not (Test-OldEnough $p $am)) { continue }
                $sum += (New-Object System.IO.FileInfo $p).Length
            } else {
                $sum += [Math]::Max(0, (Measure-Dir $p $am))
            }
        } catch { }
    }
    return $sum
}

function Do-JunkScan {
    $cats = @(Get-JunkActiveCategories)
    $count = @($cats).Count
    $total = [long]0; $idx = 0; $list = @()
    foreach ($c in $cats) {
        $idx++
        $bytes = [long](Get-JunkCatBytes $c)
        if ($bytes -lt 0) { $bytes = 0 }
        $total += $bytes
        $open = @(Get-JunkRunning $c)
        $list += @{ id = $c.id; title = $c.title; hint = $c.hint; bytes = $bytes; open = $open }
        Emit @{ t = 'junk-cat'; id = $c.id; title = $c.title; hint = $c.hint; bytes = $bytes; open = $open; index = $idx; count = $count; total = $total }
    }
    Emit @{ t = 'result'; ok = $true; total = $total; categories = $list; admin = (Test-Admin) }
}

function Do-JunkClean {
    $cats = @(Get-JunkActiveCategories)
    $count = @($cats).Count
    $totalFreed = [long]0; $idx = 0; $skipped = 0
    foreach ($c in $cats) {
        $idx++
        Emit @{ t = 'junk-start'; id = $c.id; title = $c.title; index = $idx; count = $count }
        Start-Sleep -Milliseconds 320
        $open = @(Get-JunkRunning $c)
        if ($open.Count -gt 0) {
            $skipped++
            $was = [long]0
            try { $was = [long](Get-JunkCatBytes $c) } catch { }
            $text = "пропущено: приложение открыто — $($open -join ', ')"
            Emit @{ t = 'junk-done'; id = $c.id; title = $c.title; freed = [long]0; before = $was; removed = 0; ok = $true; skip = $true; open = $open; text = $text; index = $idx; count = $count; totalFreed = $totalFreed }
            Start-Sleep -Milliseconds 140
            continue
        }
        $before = [long]0
        $res = @{ freed = [long]0; removed = 0; ok = $true; text = '' }
        try {
            if ($c.special -eq 'recycle') {
                $before = [long](Get-RecycleInfo).size
                $sumRemoved = 0
                foreach ($p in @(Get-RecyclePaths)) {
                    $r = Clear-JunkSafe $p 0
                    $sumRemoved += [int]$r.removed
                }
                $after = [long](Get-RecycleInfo).size
                $res.freed = [Math]::Max(0, $before - $after)
                $res.removed = $sumRemoved
                if ($before -le 0) { $res.text = 'Корзина уже пуста' }
                elseif ($res.freed -gt 0) { $res.text = "Корзина очищена: освобождено $(Format-Size $res.freed)" }
                else { $res.ok = $false; $res.text = 'не удалось очистить корзину' }
            } else {
                $am = Get-CatAgeMin $c
                $before = [long](Get-JunkCatBytes $c)
                $sumFreed = [long]0; $sumRemoved = 0
                foreach ($p in @(Resolve-JunkPaths $c)) {
                    if ([System.IO.File]::Exists($p)) {
                        try {
                            if (-not (Test-OldEnough $p $am)) { continue }
                            $len = (New-Object System.IO.FileInfo $p).Length
                            [System.IO.File]::Delete($p)
                            $sumFreed += $len; $sumRemoved++
                        } catch { }
                    } else {
                        $r = Clear-JunkSafe $p $am
                        $sumFreed += [long]$r.freed; $sumRemoved += [int]$r.removed
                    }
                }
                $res.freed = $sumFreed; $res.removed = $sumRemoved
                if ($sumFreed -gt 0) { $res.text = "очищено: $($c.title) — освобождено $(Format-Size $sumFreed)" }
                else { $res.text = "нечего чистить: $($c.title)" }
            }
        } catch {
            $res.ok = $false
            $res.text = "ошибка: $($c.title) — $($_.Exception.Message)"
        }
        $totalFreed += [long]$res.freed
        Emit @{ t = 'junk-done'; id = $c.id; title = $c.title; freed = [long]$res.freed; before = $before; removed = [int]$res.removed; ok = [bool]$res.ok; text = $res.text; index = $idx; count = $count; totalFreed = $totalFreed }
        Start-Sleep -Milliseconds 180
    }
    $script:JunkSize = $null
    $msg = "Очистка завершена: освобождено $(Format-Size $totalFreed)"
    if ($skipped -gt 0) { $msg += ". Пропущено категорий: $skipped — приложения были открыты" }
    Emit @{ t = 'result'; ok = $true; freed = $totalFreed; count = $count; skipped = $skipped; message = $msg }
}

$script:ReservedState = $null
function Get-ReservedState {
    if ($null -ne $script:ReservedState) { return $script:ReservedState }
    $st = 'unknown'
    try {
        $txt = (@(& dism.exe /English /Online /Get-ReservedStorageState 2>&1 | ForEach-Object { [string]$_ }) -join "`n")
        if ($txt -match 'Reserved storage is disabled') { $st = 'disabled' }
        elseif ($txt -match 'Reserved storage is enabled') { $st = 'enabled' }
    } catch { }
    $script:ReservedState = $st
    return $st
}

function Set-ReservedState([string]$state) {
    $txt = (@(& dism.exe /English /Online /Set-ReservedStorageState "/State:$state" 2>&1 | ForEach-Object { [string]$_ }) -join "`n")
    if ($LASTEXITCODE -ne 0) { throw "DISM не смог изменить хранилище (код $LASTEXITCODE)" }
    $script:ReservedState = $null
    return $txt
}

function Get-LastAccess {
    try {
        $txt = (@(& fsutil.exe behavior query disablelastaccess 2>&1 | ForEach-Object { [string]$_ }) -join "`n")
        if ($txt -match 'DisableLastAccess\s*=\s*(\d)') { return [int]$Matches[1] }
    } catch { }
    return -1
}

function Set-LastAccess([int]$v) {
    & fsutil.exe behavior set disablelastaccess $v 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "fsutil завершился с кодом $LASTEXITCODE" }
}

$script:TrimState = $null
function Get-TrimState {
    if ($null -ne $script:TrimState) { return $script:TrimState }
    $v = -1
    try {
        $txt = (@(& fsutil.exe behavior query DisableDeleteNotify 2>&1 | ForEach-Object { [string]$_ }) -join "`n")
        if ($txt -match '(?im)^\s*NTFS\s+DisableDeleteNotify\s*=\s*(\d)') { $v = [int]$Matches[1] }
    } catch { }
    $script:TrimState = $v
    return $v
}

function Get-PagingFiles {
    $r = @{ existed = $false; lines = @() }
    try {
        $k = [Microsoft.Win32.Registry]::LocalMachine.OpenSubKey('SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management', $false)
        if ($null -eq $k) { return $r }
        try {
            $v = $k.GetValue('PagingFiles', $null)
            if ($null -ne $v) {
                $r.existed = $true
                if ($v -is [string[]]) { $r.lines = @($v) }
                elseif ($v -is [array]) { $r.lines = @($v | ForEach-Object { [string]$_ }) }
                else { $r.lines = @([string]$v) }
            }
        } finally { $k.Close() }
    } catch { }
    return $r
}

function Set-PagingFiles($lines) {
    $k = [Microsoft.Win32.Registry]::LocalMachine.CreateSubKey('SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management')
    try { $k.SetValue('PagingFiles', [string[]]@($lines), [Microsoft.Win32.RegistryValueKind]::MultiString) } finally { $k.Close() }
}

function Remove-PagingFiles {
    $k = [Microsoft.Win32.Registry]::LocalMachine.OpenSubKey('SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management', $true)
    if ($null -eq $k) { return }
    try { $k.DeleteValue('PagingFiles', $false) } catch { } finally { $k.Close() }
}

function Get-RamGB {
    try { return [Math]::Round([double](Get-CimInstance Win32_ComputerSystem -ErrorAction Stop).TotalPhysicalMemory / 1GB, 1) } catch { return 0 }
}

function Detect-TextEncoding([byte[]]$bytes) {
    $len = $bytes.Length
    if ($len -ge 4) {
        $hit = 0; $tot = 0
        $lim = [Math]::Min($len - 1, 400)
        for ($i = 1; $i -lt $lim; $i += 2) {
            $tot++
            $h = $bytes[$i]
            if ($h -eq 0 -or $h -eq 4) { $hit++ }
        }
        if ($tot -gt 0 -and $hit -ge ($tot * 0.3)) { return [Text.Encoding]::Unicode }
    }
    $best = [Text.Encoding]::GetEncoding(1251)
    $bestScore = -999999
    foreach ($encName in @('utf-8', 'cp866', 'windows-1251')) {
        try {
            $enc = [Text.Encoding]::GetEncoding($encName)
            $s = $enc.GetString($bytes)
            $score = 0
            foreach ($ch in $s.ToCharArray()) {
                $c = [int]$ch
                if ($c -eq 32 -or $c -eq 9 -or $c -eq 13 -or $c -eq 10) { $score += 1 }
                elseif ($c -ge 0x0410 -and $c -le 0x044F) { $score += 3; if ('оеаинтсрвлкмдпуяыьгзбчйхжшюцщэфъё'.IndexOf($ch) -ge 0) { $score += 2 } }
                elseif ($c -ge 33 -and $c -le 126) { $score += 1 }
                elseif ($c -eq 0xFFFD) { $score -= 6 }
                else { $score -= 3 }
            }
            if ($score -gt $bestScore) { $bestScore = $score; $best = $enc }
        } catch { }
    }
    return $best
}

function Invoke-NativeStream([string]$exe, [string]$argLine, [scriptblock]$onLine) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $exe
    $psi.Arguments = $argLine
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $p = New-Object System.Diagnostics.Process
    $p.StartInfo = $psi
    [void]$p.Start()
    $se = $p.StandardError.ReadToEndAsync()
    $all = New-Object System.Text.StringBuilder
    $pending = ''
    $dec = $null
    try {
        $st = $p.StandardOutput.BaseStream
        $buf = New-Object byte[] 4096
        while (($n = $st.Read($buf, 0, $buf.Length)) -gt 0) {
            $chunk = New-Object byte[] $n
            [Array]::Copy($buf, $chunk, $n)
            if ($null -eq $dec) { $dec = (Detect-TextEncoding $chunk).GetDecoder() }
            $chars = New-Object char[] ($n + 4)
            $got = $dec.GetChars($chunk, 0, $n, $chars, 0, $false)
            if ($got -le 0) { continue }
            $pending += [string]::new($chars, 0, $got)
            $parts = [Regex]::Split($pending, "[\r\n]")
            for ($i = 0; $i -lt $parts.Length - 1; $i++) {
                $ln = $parts[$i].Trim()
                if ($ln.Length -eq 0) { continue }
                [void]$all.AppendLine($ln)
                if ($null -ne $onLine) { try { & $onLine $ln } catch { } }
            }
            $pending = $parts[$parts.Length - 1]
        }
    } catch { }
    if ($pending.Trim().Length -gt 0) {
        [void]$all.AppendLine($pending.Trim())
        if ($null -ne $onLine) { try { & $onLine $pending.Trim() } catch { } }
    }
    if (-not $p.WaitForExit(1800000)) { try { $p.Kill() } catch { } }
    $errTxt = ''
    try { $errTxt = [string]$se.Result } catch { }
    $code = -1
    try { $code = $p.ExitCode } catch { }
    $p.Dispose()
    return @{ code = $code; out = $all.ToString() + "`n" + $errTxt }
}

function Get-Native([string]$exe, [string]$argLine) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $exe
    $psi.Arguments = $argLine
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $p = New-Object System.Diagnostics.Process
    $p.StartInfo = $psi
    [void]$p.Start()
    $se = $p.StandardError.ReadToEndAsync()
    $raw = New-Object System.IO.MemoryStream
    try {
        $st = $p.StandardOutput.BaseStream
        $buf = New-Object byte[] 8192
        while (($n = $st.Read($buf, 0, $buf.Length)) -gt 0) { $raw.Write($buf, 0, $n) }
    } catch { }
    if (-not $p.WaitForExit(1800000)) { try { $p.Kill() } catch { } }
    $bytes = $raw.ToArray()
    $enc = Detect-TextEncoding $bytes
    $txt = $enc.GetString($bytes)
    try { $et = [string]$se.Result; if ($et.Trim().Length -gt 0) { $txt += "`n" + $et } } catch { }
    $code = -1
    try { $code = $p.ExitCode } catch { }
    $p.Dispose()
    return @{ code = $code; out = $txt }
}

function Get-TailLines([string]$txt, [int]$n) {
    $out = @()
    foreach ($ln in ($txt -split "`r?`n")) {
        $s = $ln.Trim()
        if ($s.Length -gt 0) { $out += $s }
    }
    if ($out.Count -le $n) { return @($out) }
    return @($out[($out.Count - $n)..($out.Count - 1)])
}

function Get-TcpIfKeys {
    $out = @()
    $base = 'SYSTEM\CurrentControlSet\Services\Tcpip\Parameters\Interfaces'
    try {
        $k = [Microsoft.Win32.Registry]::LocalMachine.OpenSubKey($base, $false)
        if ($null -ne $k) {
            foreach ($n in $k.GetSubKeyNames()) { $out += "$base\$n" }
            $k.Close()
        }
    } catch { }
    return $out
}

function Get-BootInfo {
    $o = @{ ok = $false; timeout = -1; bootux = '' }
    try {
        $t = (@(& bcdedit.exe /enum '{bootmgr}' 2>&1 | ForEach-Object { [string]$_ }) -join "`n")
        $timeout = -1
        if ($t -match '(?im)^[ \t]*timeout[ \t]+(\d+)') { $timeout = [int]$Matches[1] }
        $c = (@(& bcdedit.exe /enum '{current}' 2>&1 | ForEach-Object { [string]$_ }) -join "`n")
        $ux = ''
        if ($c -match '(?im)^[ \t]*bootux[ \t]+(\S+)') { $ux = $Matches[1] }
        if ($timeout -ge 0) { $o.ok = $true; $o.timeout = $timeout; $o.bootux = $ux }
    } catch { }
    return $o
}

$script:SysDiskInfo = $null
function Get-SysDiskInfo {
    if ($null -ne $script:SysDiskInfo) { return $script:SysDiskInfo }
    $o = @{ ok = $false; freePct = 100; freeGB = 0; totalGB = 0 }
    try {
        $d = New-Object System.IO.DriveInfo($env:SystemDrive)
        if ($d.IsReady) {
            $total = [double]$d.TotalSize
            $free = [double]$d.AvailableFreeSpace
            if ($total -gt 0) {
                $o.totalGB = [Math]::Round($total / 1GB, 1)
                $o.freeGB = [Math]::Round($free / 1GB, 1)
                $o.freePct = [int][Math]::Floor($free * 100 / $total)
                $o.ok = $true
            }
        }
    } catch { }
    $script:SysDiskInfo = $o
    return $o
}

function Get-LowDiskDesired {
    $i = Get-SysDiskInfo
    if (-not $i.ok) { return 1 }
    if ($i.freePct -lt 10 -and $i.freeGB -lt 20) { return 0 }
    return 1
}

function Get-CheckState($c) {
    if ($c.type -eq 'reg') {
        $r = Read-Reg $c.hive $c.path $c.name
        if (-not $r.found) { return 'on' }
        if ([string]$r.value -eq [string]$c.off) { return 'off' }
        return 'on'
    }
    if ($c.type -eq 'service') {
        $s = Get-Svc $c.name
        if ($null -eq $s) { return 'absent' }
        if ([string]$s.StartType -eq 'Disabled') { return 'off' }
        return 'on'
    }
    if ($c.type -eq 'task') {
        $t = Get-TaskCached $c.path
        if ($null -eq $t) { return 'absent' }
        if ([string]$t.State -eq 'Disabled') { return 'off' }
        return 'on'
    }
    if ($c.type -eq 'netpower') {
        $keys = Get-NetKeys
        if (@($keys).Count -eq 0) { return 'absent' }
        foreach ($nk in $keys) {
            $r = Read-Reg 'HKLM' $nk.path 'PnPCapabilities'
            if (-not ($r.found -and ([int]$r.value -eq 24))) { return 'on' }
        }
        return 'off'
    }
    if ($c.type -eq 'cleanup') {
        $sz = Get-JunkSize
        if ($sz -lt 0) { return 'absent' }
        $res = Read-CleanResidue
        $limit = [long](30MB)
        if ($res -ge 0) { $limit = [Math]::Max($limit, [long]($res * 1.25 + 20MB)) }
        if ($sz -gt $limit) { return 'on' }
        return 'off'
    }
    if ($c.type -eq 'msi_gpu') {
        $ad = Get-MsiAdapters
        if (@($ad).Count -eq 0) { return 'absent' }
        foreach ($a in $ad) {
            $path = "SYSTEM\CurrentControlSet\Enum\$($a.pnp)\Device Parameters\Interrupt Management\MessageSignaledInterruptProperties"
            $r = Read-Reg 'HKLM' $path 'MSISupported'
            if (-not ($r.found -and ([int]$r.value -eq 1))) { return 'on' }
        }
        return 'off'
    }
    if ($c.type -eq 'nvidia_gpu') {
        $keys = Get-GpuClassKeys 'nvidia'
        if (@($keys).Count -eq 0) { return 'absent' }
        foreach ($k in $keys) {
            $r = Read-Reg 'HKLM' $k.path 'DisableDynamicPstate'
            if (-not ($r.found -and ([int]$r.value -eq 1))) { return 'on' }
        }
        return 'off'
    }
    if ($c.type -eq 'amd_gpu') {
        $keys = Get-GpuClassKeys 'amd'
        if (@($keys).Count -eq 0) { return 'absent' }
        foreach ($k in $keys) {
            $vals = @(
                @{ name='EnableUlps'; off=0 },
                @{ name='PP_ThermalAutoThrottlingEnable'; off=0 },
                @{ name='DisablePowerGating'; off=1 },
                @{ name='DisableVCEPowerGating'; off=1 },
                @{ name='DisableUVDPowerGatingDynamic'; off=1 },
                @{ name='DisableDrmdmaPowerGating'; off=1 }
            )
            foreach ($v in $vals) {
                $r = Read-Reg 'HKLM' $k.path $v.name
                if (-not ($r.found -and ([int]$r.value -eq $v.off))) { return 'on' }
            }
            $r = Read-Reg 'HKLM' "$($k.path)\UMD" 'FlipQueueSize'
            if (-not ($r.found -and ([string]$r.value -eq '1'))) { return 'on' }
        }
        return 'off'
    }
    if ($c.type -eq 'winsxs') {
        $doneM = Join-Path $job.backupDir '_winsxs.done'
        $runM = Join-Path $job.backupDir '_winsxs.running'
        if ((Test-Path -LiteralPath $doneM) -or (Test-Path -LiteralPath $runM)) { return 'off' }
        return 'on'
    }
    if ($c.type -eq 'reserved') {
        $st = Get-ReservedState
        if ($st -eq 'disabled') { return 'off' }
        if ($st -eq 'enabled') { return 'on' }
        return 'absent'
    }
    if ($c.type -eq 'lastaccess') {
        $v = Get-LastAccess
        if ($v -lt 0) { return 'absent' }
        if ($v -eq 1) { return 'off' }
        return 'on'
    }
    if ($c.type -eq 'trim') {
        $v = Get-TrimState
        if ($v -lt 0) { return 'absent' }
        if ($v -eq 0) { return 'off' }
        return 'on'
    }
    if ($c.type -eq 'tcp_lowlat') {
        $ifs = @(Get-TcpIfKeys)
        if ($ifs.Count -eq 0) { return 'absent' }
        foreach ($p in $ifs) {
            foreach ($n in @('TcpAckFrequency', 'TCPNoDelay')) {
                $r = Read-Reg 'HKLM' $p $n
                if (-not ($r.found -and ([int]$r.value -eq 1))) { return 'on' }
            }
        }
        return 'off'
    }
    if ($c.type -eq 'boot') {
        $bi = Get-BootInfo
        if ($bi.ok -and $bi.timeout -eq 3 -and $bi.bootux -eq 'disabled') { return 'off' }
        return 'on'
    }
    if ($c.type -eq 'feature') {
        $st = Get-FeatureState $c.name
        if ($st -eq 'enabled') { return 'on' }
        if ($st -eq 'disabled') { return 'off' }
        return 'absent'
    }
    if ($c.type -eq 'taskmatch') {
        $ts = @(Get-MatchedTasks $c.match)
        if ($ts.Count -eq 0) { return 'absent' }
        foreach ($t in $ts) { if ([string]$t.State -ne 'Disabled') { return 'on' } }
        return 'off'
    }
    if ($c.type -eq 'dns') {
        $ifs = @(Get-NetAdapter -Physical -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Up' })
        if ($ifs.Count -eq 0) { return 'absent' }
        $want = '1.1.1.1'
        $srv = @($c.servers | Where-Object { $_ })
        if ($srv.Count -gt 0) { $want = [string]$srv[0] }
        foreach ($a in $ifs) {
            $d = @(Get-DnsClientServerAddress -InterfaceIndex $a.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | ForEach-Object { $_.ServerAddresses })
            if (-not ($d -contains $want)) { return 'on' }
        }
        return 'off'
    }
    if ($c.type -eq 'appx') {
        $set = Get-AppxInstalled
        if ($set.ContainsKey([string]$c.name)) { return 'on' }
        return 'off'
    }
    if ($c.type -eq 'lowdisk') {
        $r = Read-Reg 'HKLM' 'SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer' 'NoLowDiskSpaceChecks'
        $cur = 0
        if ($r.found) { $cur = [int]$r.value }
        if ($cur -eq (Get-LowDiskDesired)) { return 'off' }
        return 'on'
    }
    return 'absent'
}

function Get-AppxInstalled {
    if ($null -ne $script:AppxCache) { return $script:AppxCache }
    $set = @{}
    try {
        foreach ($p in @(Get-AppxPackage -ErrorAction SilentlyContinue)) {
            if ($p.Name) { $set[[string]$p.Name] = $true }
        }
    } catch { }
    $script:AppxCache = $set
    return $set
}

function Summarize($states) {
    $on = @($states | Where-Object { $_ -eq 'on' }).Count
    $off = @($states | Where-Object { $_ -eq 'off' }).Count
    $absent = @($states | Where-Object { $_ -eq 'absent' }).Count
    if ($on -gt 0) { return 'on' }
    if ($off -gt 0) { return 'off' }
    return 'absent'
}

$script:BakRegPath = 'SOFTWARE\TeleOff\Backups'
function Backup-File([string]$id) { Join-Path $job.backupDir "$id.json" }

function Read-BackupRaw([string]$id) {
    $f = Backup-File $id
    if (Test-Path -LiteralPath $f) {
        try { $t = Get-Content -LiteralPath $f -Raw -Encoding UTF8; if ($t) { return [string]$t } } catch { }
    }
    try {
        $k = [Microsoft.Win32.Registry]::LocalMachine.OpenSubKey($script:BakRegPath, $false)
        if ($null -ne $k) {
            try { $v = $k.GetValue([string]$id, $null); if ($null -ne $v) { return [string]$v } } finally { $k.Close() }
        }
    } catch { }
    return $null
}

function Remove-Backup([string]$id) {
    try { Remove-Item -LiteralPath (Backup-File $id) -Force -ErrorAction SilentlyContinue } catch { }
    try {
        $k = [Microsoft.Win32.Registry]::LocalMachine.OpenSubKey($script:BakRegPath, $true)
        if ($null -ne $k) { try { $k.DeleteValue([string]$id, $false) } finally { $k.Close() } }
    } catch { }
}

function Load-Backup([string]$id, $item) {
    $raw = Read-BackupRaw $id
    if ($raw) {
        try { return $raw | ConvertFrom-Json } catch { }
    }
    return [pscustomobject]@{ id = $id; title = $item.title; appliedAt = (Get-Date).ToString('o'); entries = @() }
}

function Save-Backup($bak) {
    if (-not (Test-Path -LiteralPath $job.backupDir)) { New-Item -ItemType Directory -Path $job.backupDir -Force | Out-Null }
    $bak.entries = @($bak.entries)
    $json = $bak | ConvertTo-Json -Depth 8
    Set-Content -LiteralPath (Backup-File $bak.id) -Encoding UTF8 -Value $json
    try {
        $k = [Microsoft.Win32.Registry]::LocalMachine.CreateSubKey($script:BakRegPath)
        if ($null -ne $k) {
            try { $k.SetValue([string]$bak.id, ($bak | ConvertTo-Json -Depth 8 -Compress), [Microsoft.Win32.RegistryValueKind]::String) } finally { $k.Close() }
        }
    } catch { }
}

function Has-Entry($bak, [string]$key) {
    foreach ($e in @($bak.entries)) { if ($e.key -eq $key) { return $true } }
    return $false
}

function Add-Entry($bak, $entry) {
    if (Has-Entry $bak $entry.key) { return }
    $bak.entries = @($bak.entries) + $entry
}

function Do-Scan {
    $total = 0; $items = @()
    $sw = [Diagnostics.Stopwatch]::StartNew()
    foreach ($item in @($job.items)) {
        $total++
        Emit @{ t = 'item-start'; id = $item.id; title = $item.title; index = $total; count = @($job.items).Count }
        $res = @(); $states = @()
        foreach ($c in @($item.checks)) {
            $st = Get-CheckState $c
            $states += $st
            $res += @{ label = (Check-Label $c); state = $st; type = $c.type }
            Emit @{ t = 'check'; id = $item.id; label = (Check-Label $c); state = $st }
        }
        $hasBackup = ($null -ne (Read-BackupRaw $item.id))
        Emit @{ t = 'item'; id = $item.id; state = (Summarize $states); checks = $res; backedUp = [bool]$hasBackup }
    }
    $sw.Stop()
    Emit @{ t = 'scan-done'; ms = $sw.ElapsedMilliseconds }
}

function Do-Apply {
    if (-not (Test-Admin)) { Emit @{ t = 'fatal'; code = 'noadmin'; message = 'Нужны права администратора' }; return }
    $changedItems = 0; $changedValues = 0
    $sw = [Diagnostics.Stopwatch]::StartNew()
    foreach ($item in @($job.items)) {
        Emit @{ t = 'item-start'; id = $item.id; title = $item.title }
        $bak = Load-Backup $item.id $item
        $changed = 0; $skipped = 0; $failed = 0
        foreach ($c in @($item.checks)) {
            $label = Check-Label $c
            try {
                if ($c.type -eq 'reg') {
                    $r = Read-Reg $c.hive $c.path $c.name
                    $key = "reg|$($c.hive)|$($c.path)|$($c.name)"
                    if ($r.found -and ([string]$r.value -eq [string]$c.off)) {
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже выключено: $label" }
                        $skipped++; continue
                    }
                    if (-not (Has-Entry $bak $key)) {
                        $kind = $c.kind
                        if (-not $kind) { $kind = if ($r.value -is [int] -or $r.value -is [long]) { 'dword' } else { 'sz' } }
                        Add-Entry $bak @{ key = $key; type = 'reg'; hive = $c.hive; path = $c.path; name = $c.name; existed = [bool]$r.found; value = $r.value; kind = $kind }
                    }
                    Write-Reg $c.hive $c.path $c.name $c.off $c.kind
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = "выключаю: $label" }
                    $changed++
                }
                elseif ($c.type -eq 'service') {
                    $s = Get-Svc $c.name
                    $key = "service|$($c.name)"
                    if ($null -eq $s) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    if ([string]$s.StartType -eq 'Disabled') {
                        if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'service'; name = $c.name; startType = [string]$s.StartType; running = ([string]$s.Status -eq 'Running') } }
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже выключено: $label" }
                        $skipped++; continue
                    }
                    if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'service'; name = $c.name; startType = [string]$s.StartType; running = ([string]$s.Status -eq 'Running') } }
                    Set-Service -Name $c.name -StartupType Disabled
                    if ([string]$s.Status -eq 'Running') { Stop-Service -Name $c.name -Force -ErrorAction SilentlyContinue }
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = "останавливаю и запрещаю запуск: $label" }
                    $changed++
                }
                elseif ($c.type -eq 'task') {
                    $t = Get-TaskCached $c.path
                    $key = "task|$($c.path)"
                    if ($null -eq $t) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    if ([string]$t.State -eq 'Disabled') {
                        if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'task'; path = $c.path; state = [string]$t.State } }
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже выключено: $label" }
                        $skipped++; continue
                    }
                    if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'task'; path = $c.path; state = [string]$t.State } }
                    $sp = Split-Task $c.path
                    Disable-ScheduledTask -TaskPath $sp.path -TaskName $sp.name -ErrorAction Stop | Out-Null
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = "выключаю: $label" }
                    $changed++
                }
                elseif ($c.type -eq 'taskmatch') {
                    $ts = @(Get-MatchedTasks $c.match)
                    if ($ts.Count -eq 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $left = 0
                    foreach ($t in $ts) {
                        try {
                            $full = $t.TaskPath + $t.TaskName
                            $key = "task|$full"
                            if ([string]$t.State -eq 'Disabled') {
                                if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'task'; path = $full; state = 'Disabled' } }
                                continue
                            }
                            if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'task'; path = $full; state = [string]$t.State } }
                            Disable-ScheduledTask -TaskPath $t.TaskPath -TaskName $t.TaskName -ErrorAction Stop | Out-Null
                            Emit @{ t = 'step'; id = $item.id; ok = $true; text = "выключаю задачу: $($t.TaskName)" }
                            $left++
                        } catch {
                            $failed++
                            Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка: $label — $($_.Exception.Message)" }
                        }
                    }
                    if ($left -gt 0) { $changed++ }
                    else { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже выключено: $label" }; $skipped++ }
                }
                elseif ($c.type -eq 'feature') {
                    $st = Get-FeatureState $c.name
                    if ($st -eq 'absent') { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $key = "feature|$($c.name)"
                    if ($st -eq 'disabled') {
                        if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'feature'; name = $c.name; state = $st } }
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже выключено: $label" }
                        $skipped++; continue
                    }
                    if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'feature'; name = $c.name; state = $st } }
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = "запускаю DISM для $($c.name) — может занять 1–3 минуты" }
                    Set-FeatureState $c.name 'disabled' | Out-Null
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = "отключаю компонент Windows: $($c.name)" }
                    $changed++
                }
                elseif ($c.type -eq 'netpower') {
                    $keys = Get-NetKeys
                    if (@($keys).Count -eq 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $left = 0
                    foreach ($nk in $keys) {
                        try {
                            $r = Read-Reg 'HKLM' $nk.path 'PnPCapabilities'
                            if ($r.found -and ([int]$r.value -eq 24)) { continue }
                            $key = "reg|HKLM|$($nk.path)|PnPCapabilities"
                            if (-not (Has-Entry $bak $key)) {
                                Add-Entry $bak @{ key = $key; type = 'reg'; hive = 'HKLM'; path = $nk.path; name = 'PnPCapabilities'; existed = [bool]$r.found; value = $r.value; kind = 'dword' }
                            }
                            Write-Reg 'HKLM' $nk.path 'PnPCapabilities' 24 'dword'
                            Emit @{ t = 'step'; id = $item.id; ok = $true; text = "выключаю энергосбережение: $($nk.desc)" }
                            $left++
                        } catch {
                            $failed++
                            Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка: $($nk.desc) — $($_.Exception.Message)" }
                        }
                    }
                    if ($left -gt 0) { $changed++ }
                    else { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже выключено: $label" }; $skipped++ }
                }
                elseif ($c.type -eq 'msi_gpu') {
                    $ad = Get-MsiAdapters
                    if (@($ad).Count -eq 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $left = 0
                    foreach ($a in $ad) {
                        try {
                            $path = "SYSTEM\CurrentControlSet\Enum\$($a.pnp)\Device Parameters\Interrupt Management\MessageSignaledInterruptProperties"
                            $r = Read-Reg 'HKLM' $path 'MSISupported'
                            if ($r.found -and ([int]$r.value -eq 1)) { continue }
                            $key = "reg|HKLM|$path|MSISupported"
                            if (-not (Has-Entry $bak $key)) {
                                Add-Entry $bak @{ key = $key; type = 'reg'; hive = 'HKLM'; path = $path; name = 'MSISupported'; existed = [bool]$r.found; value = $r.value; kind = 'dword' }
                            }
                            $k = (Get-Root 'HKLM').CreateSubKey($path)
                            try { $k.SetValue('MSISupported', 1, [Microsoft.Win32.RegistryValueKind]::DWord) } finally { $k.Close() }
                            Emit @{ t = 'step'; id = $item.id; ok = $true; text = "включаю MSI для видеокарты: $($a.name)" }
                            $left++
                        } catch {
                            $failed++
                            Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка: $($a.name) — $($_.Exception.Message)" }
                        }
                    }
                    if ($left -gt 0) { $changed++ }
                    else { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже включено: $label" }; $skipped++ }
                }
                elseif ($c.type -eq 'nvidia_gpu') {
                    $keys = Get-GpuClassKeys 'nvidia'
                    if (@($keys).Count -eq 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $left = 0
                    foreach ($k in $keys) {
                        foreach ($v in @(@{name='DisableDynamicPstate';val=1},@{name='DisableAsyncPstates';val=1},@{name='EnablePerformanceMode';val=1})) {
                            try {
                                $r = Read-Reg 'HKLM' $k.path $v.name
                                if ($r.found -and ([int]$r.value -eq $v.val)) { continue }
                                $key = "reg|HKLM|$($k.path)|$($v.name)"
                                if (-not (Has-Entry $bak $key)) {
                                    Add-Entry $bak @{ key = $key; type = 'reg'; hive = 'HKLM'; path = $k.path; name = $v.name; existed = [bool]$r.found; value = $r.value; kind = 'dword' }
                                }
                                Write-Reg 'HKLM' $k.path $v.name $v.val 'dword'
                                $left++
                            } catch {
                                $failed++
                                Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка: $($k.desc) — $($_.Exception.Message)" }
                            }
                        }
                    }
                    if ($left -gt 0) { $changed++ }
                    else { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже включено: $label" }; $skipped++ }
                }
                elseif ($c.type -eq 'amd_gpu') {
                    $keys = Get-GpuClassKeys 'amd'
                    if (@($keys).Count -eq 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $left = 0
                    foreach ($k in $keys) {
                        $vals = @(
                            @{ name='EnableUlps'; val=0 },
                            @{ name='PP_ThermalAutoThrottlingEnable'; val=0 },
                            @{ name='DisablePowerGating'; val=1 },
                            @{ name='DisableVCEPowerGating'; val=1 },
                            @{ name='DisableUVDPowerGatingDynamic'; val=1 },
                            @{ name='DisableDrmdmaPowerGating'; val=1 }
                        )
                        foreach ($v in $vals) {
                            try {
                                $r = Read-Reg 'HKLM' $k.path $v.name
                                if ($r.found -and ([int]$r.value -eq $v.val)) { continue }
                                $key = "reg|HKLM|$($k.path)|$($v.name)"
                                if (-not (Has-Entry $bak $key)) {
                                    Add-Entry $bak @{ key = $key; type = 'reg'; hive = 'HKLM'; path = $k.path; name = $v.name; existed = [bool]$r.found; value = $r.value; kind = 'dword' }
                                }
                                Write-Reg 'HKLM' $k.path $v.name $v.val 'dword'
                                $left++
                            } catch {
                                $failed++
                                Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка: $($k.desc) — $($_.Exception.Message)" }
                            }
                        }
                        try {
                            $umd = "$($k.path)\UMD"
                            $r = Read-Reg 'HKLM' $umd 'FlipQueueSize'
                            if (-not ($r.found -and ([string]$r.value -eq '1'))) {
                                $key = "reg|HKLM|$umd|FlipQueueSize"
                                if (-not (Has-Entry $bak $key)) {
                                    Add-Entry $bak @{ key = $key; type = 'reg'; hive = 'HKLM'; path = $umd; name = 'FlipQueueSize'; existed = [bool]$r.found; value = $r.value; kind = 'sz' }
                                }
                                Write-Reg 'HKLM' $umd 'FlipQueueSize' '1' 'sz'
                                $left++
                            }
                        } catch {
                            $failed++
                            Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка: $($k.desc) — $($_.Exception.Message)" }
                        }
                    }
                    if ($left -gt 0) { $changed++ }
                    else { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже включено: $label" }; $skipped++ }
                }
                elseif ($c.type -eq 'winsxs') {
                    $key = 'winsxs'
                    if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'winsxs' } }
                    $runM = Join-Path $job.backupDir '_winsxs.running'
                    $bgPs = Join-Path $job.backupDir '_winsxs_job.ps1'
                    try {
                        if (-not (Test-Path -LiteralPath $job.backupDir)) { New-Item -ItemType Directory -Path $job.backupDir -Force | Out-Null }
                        $dirLit = ([string]$job.backupDir).Replace("'", "''")
                        $bg = @'
$dir = '__DIR__'
$done = Join-Path $dir '_winsxs.done'
$run = Join-Path $dir '_winsxs.running'
$log = Join-Path $dir '_winsxs.log'
$code = 1
try {
    & dism.exe /Online /Cleanup-Image /StartComponentCleanup /Quiet | Out-Null
    $code = $LASTEXITCODE
} catch { $code = 1 }
try {
    if ($code -eq 0) {
        Set-Content -LiteralPath $done -Value (Get-Date).ToString('s') -Encoding UTF8
        Set-Content -LiteralPath $log -Value 'ok' -Encoding UTF8
    } else {
        Set-Content -LiteralPath $log -Value "не удалось, код $code" -Encoding UTF8
    }
} catch { }
Remove-Item -LiteralPath $run -Force -ErrorAction SilentlyContinue
'@
                        Set-Content -LiteralPath $bgPs -Value ($bg.Replace('__DIR__', $dirLit)) -Encoding UTF8
                        Set-Content -LiteralPath $runM -Value (Get-Date).ToString('s') -Encoding UTF8
                        Start-Process -FilePath 'powershell.exe' -ArgumentList ('-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $bgPs + '"') -WindowStyle Hidden | Out-Null
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'очистка WinSxS идёт в фоне — окно не ждёт её окончания' }
                        $changed++
                    } catch {
                        try { Remove-Item -LiteralPath $runM -Force -ErrorAction SilentlyContinue } catch { }
                        $failed++
                        Emit @{ t = 'step'; id = $item.id; ok = $false; text = "не удалось запустить очистку WinSxS — $($_.Exception.Message)" }
                    }
                }
                elseif ($c.type -eq 'reserved') {
                    $st = Get-ReservedState
                    if ($st -eq 'unknown') { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $key = 'reserved'
                    if ($st -eq 'disabled') {
                        if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'reserved'; state = $st } }
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже выключено: $label" }
                        $skipped++; continue
                    }
                    if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'reserved'; state = $st } }
                    Set-ReservedState 'Disabled' | Out-Null
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'освобождаю зарезервированное хранилище Windows' }
                    $changed++
                }
                elseif ($c.type -eq 'lastaccess') {
                    $v = Get-LastAccess
                    if ($v -lt 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $key = 'lastaccess'
                    if ($v -eq 1) {
                        if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'lastaccess'; value = $v } }
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже выключено: $label" }
                        $skipped++; continue
                    }
                    if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'lastaccess'; value = $v } }
                    Set-LastAccess 1
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'выключаю запись времени доступа к файлам (NTFS)' }
                    $changed++
                }
                elseif ($c.type -eq 'trim') {
                    $v = Get-TrimState
                    if ($v -lt 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $key = 'trim'
                    if ($v -eq 0) {
                        if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'trim'; value = $v } }
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже включено: $label" }
                        $skipped++; continue
                    }
                    if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'trim'; value = $v } }
                    & fsutil.exe behavior set DisableDeleteNotify 0 2>&1 | Out-Null
                    if ($LASTEXITCODE -ne 0) { throw "fsutil завершился с кодом $LASTEXITCODE" }
                    $script:TrimState = $null
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'включаю TRIM для SSD' }
                    $changed++
                }
                elseif ($c.type -eq 'tcp_lowlat') {
                    $ifs = @(Get-TcpIfKeys)
                    if ($ifs.Count -eq 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $left = 0
                    foreach ($p in $ifs) {
                        foreach ($n in @('TcpAckFrequency', 'TCPNoDelay')) {
                            try {
                                $r = Read-Reg 'HKLM' $p $n
                                if ($r.found -and ([int]$r.value -eq 1)) { continue }
                                $key = "reg|HKLM|$p|$n"
                                if (-not (Has-Entry $bak $key)) {
                                    Add-Entry $bak @{ key = $key; type = 'reg'; hive = 'HKLM'; path = $p; name = $n; existed = [bool]$r.found; value = $r.value; kind = 'dword' }
                                }
                                Write-Reg 'HKLM' $p $n 1 'dword'
                                $left++
                            } catch {
                                $failed++
                                Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка TCP — $($_.Exception.Message)" }
                            }
                        }
                    }
                    if ($left -gt 0) { $changed++; Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'включаю быструю отправку TCP на сетевых адаптерах' } }
                    else { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже выключено: $label" }; $skipped++ }
                }
                elseif ($c.type -eq 'boot') {
                    $bi = Get-BootInfo
                    if (-not $bi.ok) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $key = 'boot'
                    if ($bi.timeout -eq 3 -and $bi.bootux -eq 'disabled') {
                        if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'boot'; timeout = $bi.timeout; bootux = $bi.bootux } }
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже выключено: $label" }
                        $skipped++; continue
                    }
                    if (-not (Has-Entry $bak $key)) { Add-Entry $bak @{ key = $key; type = 'boot'; timeout = $bi.timeout; bootux = $bi.bootux } }
                    if ($bi.timeout -ne 3) {
                        & bcdedit.exe /timeout 3 2>&1 | Out-Null
                        if ($LASTEXITCODE -ne 0) { throw "bcdedit не смог задать таймаут (код $LASTEXITCODE)" }
                    }
                    if ($bi.bootux -ne 'disabled') {
                        & bcdedit.exe /set bootux disabled 2>&1 | Out-Null
                        if ($LASTEXITCODE -ne 0) { throw "bcdedit не смог выключить анимацию (код $LASTEXITCODE)" }
                    }
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'ставлю меню загрузки 3 секунды и убираю анимацию загрузки' }
                    $changed++
                }
                elseif ($c.type -eq 'lowdisk') {
                    $path = 'SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer'
                    $r = Read-Reg 'HKLM' $path 'NoLowDiskSpaceChecks'
                    $cur = 0; if ($r.found) { $cur = [int]$r.value }
                    $want = Get-LowDiskDesired
                    if ($cur -eq $want) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже настроено: $label" }; $skipped++; continue }
                    $key = "reg|HKLM|$path|NoLowDiskSpaceChecks"
                    if (-not (Has-Entry $bak $key)) {
                        Add-Entry $bak @{ key = $key; type = 'reg'; hive = 'HKLM'; path = $path; name = 'NoLowDiskSpaceChecks'; existed = [bool]$r.found; value = $r.value; kind = 'dword' }
                    }
                    Write-Reg 'HKLM' $path 'NoLowDiskSpaceChecks' $want 'dword'
                    $di = Get-SysDiskInfo
                    if ($want -eq 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "места мало (свободно $($di.freePct)%, $($di.freeGB) ГБ из $($di.totalGB) ГБ) — уведомление оставлено включённым" } }
                    else { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "места достаточно (свободно $($di.freePct)%, $($di.freeGB) ГБ) — уведомление выключено" } }
                    $changed++
                }
                elseif ($c.type -eq 'dns') {
                    $servers = @($c.servers | Where-Object { $_ })
                    if ($servers.Count -eq 0) { $servers = @('1.1.1.1', '1.0.0.1') }
                    $primary = [string]$servers[0]
                    $srvTxt = $servers -join ', '
                    $ifs = @(Get-NetAdapter -Physical -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Up' })
                    if ($ifs.Count -eq 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "нет в системе: $label" }; $skipped++; continue }
                    $left = 0
                    foreach ($a in $ifs) {
                        try {
                            $cur = @(Get-DnsClientServerAddress -InterfaceIndex $a.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | ForEach-Object { $_.ServerAddresses } | Where-Object { $_ })
                            if ($cur -contains $primary) { continue }
                            $key = "dns|$($a.ifIndex)"
                            if (-not (Has-Entry $bak $key)) {
                                Add-Entry $bak @{ key = $key; type = 'dns'; index = $a.ifIndex; name = $a.Name; servers = @($cur); dhcp = ($cur.Count -eq 0) }
                            }
                            Set-DnsClientServerAddress -InterfaceIndex $a.ifIndex -ServerAddresses $servers -ErrorAction Stop
                            if ($c.doh) {
                                foreach ($srv in $servers) {
                                    try {
                                        if (Get-Command Add-DnsClientDohServerAddress -ErrorAction SilentlyContinue) {
                                            try { Add-DnsClientDohServerAddress -ServerAddress $srv -DohTemplate ([string]$c.doh) -AllowFallbackToUdp $true -AutoUpgrade $true -ErrorAction Stop | Out-Null }
                                            catch {
                                                if (Get-Command Set-DnsClientDohServerAddress -ErrorAction SilentlyContinue) {
                                                    Set-DnsClientDohServerAddress -ServerAddress $srv -DohTemplate ([string]$c.doh) -AllowFallbackToUdp $true -AutoUpgrade $true -ErrorAction Stop | Out-Null
                                                }
                                            }
                                        }
                                    } catch { }
                                }
                            }
                            Emit @{ t = 'step'; id = $item.id; ok = $true; text = "ставлю DNS $($srvTxt): $($a.Name)" }
                            $left++
                        } catch {
                            $failed++
                            Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка DNS ($($a.Name)) — $($_.Exception.Message)" }
                        }
                    }
                    try { ipconfig.exe /flushdns | Out-Null } catch { }
                    if ($left -gt 0) { $changed++; Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'DNS-кэш очищен' } }
                    else { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже настроено: $label" }; $skipped++ }
                }
                elseif ($c.type -eq 'appx') {
                    $removed = 0; $failMsg = ''
                    foreach ($p in @(Get-AppxPackage -Name $c.name -ErrorAction SilentlyContinue)) {
                        try { Remove-AppxPackage -Package $p.PackageFullName -ErrorAction Stop; $removed++ }
                        catch {
                            try { Remove-AppxPackage -Package $p.PackageFullName -AllUsers -ErrorAction Stop; $removed++ }
                            catch { if (-not $failMsg) { $failMsg = $_.Exception.Message } }
                        }
                    }
                    foreach ($p in @(Get-AppxPackage -AllUsers -Name $c.name -ErrorAction SilentlyContinue)) {
                        $inst = $false
                        try { $inst = @($p.PackageUserInformation | Where-Object { [string]$_.InstallState -ne 'Staged' }).Count -gt 0 } catch { }
                        if (-not $inst) { continue }
                        try { Remove-AppxPackage -Package $p.PackageFullName -AllUsers -ErrorAction Stop; $removed++ }
                        catch { if (-not $failMsg) { $failMsg = $_.Exception.Message } }
                    }
                    try {
                        $prov = @(Get-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -eq $c.name -or $_.PackageName -like "$($c.name)*" })
                        foreach ($pd in $prov) {
                            try { Remove-AppxProvisionedPackage -Online -PackageName $pd.PackageName -ErrorAction Stop | Out-Null; $removed++ } catch { }
                        }
                    } catch { }
                    $script:AppxCache = $null
                    if ($removed -gt 0) {
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "удаляю приложение: $label" }
                        $changed++
                    } elseif ($failMsg) {
                        throw $failMsg
                    } else {
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "уже удалено: $label" }
                        $skipped++
                    }
                }
                elseif ($c.type -eq 'cleanup') {
                    $freed = [long]0
                    foreach ($t in (Get-JunkTargets)) {
                        $am = 0
                        if ($t.age) { $am = 10 }
                        $res = Clear-Junk $t.path $am
                        if ($res.removed -gt 0) {
                            Emit @{ t = 'step'; id = $item.id; ok = $true; text = "очищаю: $($t.label) — освобождено $(Format-Size $res.freed)" }
                        }
                        $freed += $res.freed
                    }
                    $logsCleared = 0
                    foreach ($lg in @('Application', 'System')) {
                        try {
                            & wevtutil.exe cl $lg 2>&1 | Out-Null
                            if ($LASTEXITCODE -eq 0) { $logsCleared++ }
                        } catch { }
                    }
                    if ($logsCleared -gt 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'очищаю журналы событий Windows (Application, System)' } }
                    $script:JunkSize = $null
                    if ($freed -gt 0) {
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "очистка завершена: освобождено $(Format-Size $freed)" }
                        $after = Get-JunkSize
                        if ($after -lt 0) { $after = 0 }
                        Save-CleanResidue $after
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "осталось занято программами: $(Format-Size $after)" }
                    }
                    elseif ($logsCleared -gt 0) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'журналы событий очищены' } }
                    else { Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'очищать нечего: временных файлов нет' }; $skipped++ }
                }
            } catch {
                $failed++
                Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка: $label — $($_.Exception.Message)" }
            }
        }
        $hasEntries = @($bak.entries).Count -gt 0
        if ($changed -gt 0) {
            if ($hasEntries) { Save-Backup $bak }
            $changedItems++; $changedValues += $changed
        }
        elseif ($hasEntries -and -not (Test-Path -LiteralPath (Backup-File $item.id))) { Save-Backup $bak }
        Emit @{ t = 'item-done'; id = $item.id; changed = $changed; skipped = $skipped; failed = $failed }
    }
    $sw.Stop()
    Emit @{ t = 'apply-done'; items = $changedItems; values = $changedValues; ms = $sw.ElapsedMilliseconds }
}

$script:SvcDefaults = @{
    'diagtrack' = 'Automatic'; 'dmwappushservice' = 'Manual'; 'wersvc' = 'Manual';
    'xboxgipsvc' = 'Manual'; 'xblauthmanager' = 'Manual'; 'xblgamesave' = 'Manual'; 'xboxnetapisvc' = 'Manual';
    'nvtelemetrycontainer' = 'Automatic'; 'sysmain' = 'Automatic'; 'fax' = 'Manual'; 'mapsbroker' = 'Automatic';
    'wpcmonSvc' = 'Manual'; 'semgrsvc' = 'Manual'; 'phonesvc' = 'Manual'; 'walletservice' = 'Manual';
    'diagnosticshub.standardcollector.service' = 'Manual'; 'trkwks' = 'Automatic'; 'scardsvr' = 'Manual';
    'scdeviceenum' = 'Manual'; 'scpolicysvc' = 'Manual'; 'lfsvc' = 'Manual'; 'wsearch' = 'Automatic';
    'wmpnetworksvc' = 'Manual'; 'pcasvc' = 'Automatic'; 'wisvc' = 'Manual'
}

function Restore-DefaultCheck($c, $item) {
    if ($c.type -eq 'reg') {
        if ($null -ne $c.on) { Write-Reg $c.hive $c.path $c.name $c.on $c.kind }
        else { Remove-Reg $c.hive $c.path $c.name }
        return $true
    }
    if ($c.type -eq 'service') {
        $s = Get-Service -Name $c.name -ErrorAction SilentlyContinue
        if ($null -eq $s) { return $false }
        $st = 'Manual'
        try { $k = ([string]$c.name).ToLower(); if ($script:SvcDefaults.ContainsKey($k)) { $st = [string]$script:SvcDefaults[$k] } } catch { }
        Set-Service -Name $c.name -StartupType $st
        if ([string]$s.Status -ne 'Running') { try { Start-Service -Name $c.name -ErrorAction SilentlyContinue } catch { } }
        return $true
    }
    if ($c.type -eq 'task') {
        $t = Get-Task $c.path
        if ($null -eq $t) { return $false }
        $sp = Split-Task $c.path
        Enable-ScheduledTask -TaskPath $sp.path -TaskName $sp.name -ErrorAction Stop | Out-Null
        return $true
    }
    if ($c.type -eq 'taskmatch') {
        $ts = @(Get-MatchedTasks $c.match)
        $n = 0
        foreach ($t in $ts) {
            try { Enable-ScheduledTask -TaskPath $t.TaskPath -TaskName $t.TaskName -ErrorAction Stop | Out-Null; $n++ } catch { }
        }
        return ($n -gt 0)
    }
    if ($c.type -eq 'feature') {
        $st = Get-FeatureState $c.name
        if ($st -eq 'absent') { return $false }
        if ($st -ne 'enabled') { Set-FeatureState $c.name 'enabled' | Out-Null }
        return $true
    }
    if ($c.type -eq 'netpower') {
        $keys = Get-NetKeys
        if (@($keys).Count -eq 0) { return $false }
        foreach ($nk in $keys) { Remove-Reg 'HKLM' $nk.path 'PnPCapabilities' }
        return $true
    }
    if ($c.type -eq 'msi_gpu') {
        $ad = Get-MsiAdapters
        if (@($ad).Count -eq 0) { return $false }
        foreach ($a in $ad) {
            $path = "SYSTEM\CurrentControlSet\Enum\$($a.pnp)\Device Parameters\Interrupt Management\MessageSignaledInterruptProperties"
            Remove-Reg 'HKLM' $path 'MSISupported'
        }
        return $true
    }
    if ($c.type -eq 'nvidia_gpu') {
        $keys = Get-GpuClassKeys 'nvidia'
        if (@($keys).Count -eq 0) { return $false }
        foreach ($k in $keys) { foreach ($n in @('DisableDynamicPstate', 'DisableAsyncPstates', 'EnablePerformanceMode')) { Remove-Reg 'HKLM' $k.path $n } }
        return $true
    }
    if ($c.type -eq 'amd_gpu') {
        $keys = Get-GpuClassKeys 'amd'
        if (@($keys).Count -eq 0) { return $false }
        foreach ($k in $keys) {
            foreach ($n in @('EnableUlps', 'PP_ThermalAutoThrottlingEnable', 'DisablePowerGating', 'DisableVCEPowerGating', 'DisableUVDPowerGatingDynamic', 'DisableDrmdmaPowerGating')) { Remove-Reg 'HKLM' $k.path $n }
            Remove-Reg 'HKLM' "$($k.path)\UMD" 'FlipQueueSize'
        }
        return $true
    }
    if ($c.type -eq 'reserved') {
        if ((Get-ReservedState) -eq 'unknown') { return $false }
        Set-ReservedState 'Enabled' | Out-Null
        return $true
    }
    if ($c.type -eq 'lastaccess') {
        if ((Get-LastAccess) -lt 0) { return $false }
        Set-LastAccess 0
        return $true
    }
    if ($c.type -eq 'trim') {
        if ((Get-TrimState) -lt 0) { return $false }
        & fsutil.exe behavior set DisableDeleteNotify 0 2>&1 | Out-Null
        $script:TrimState = $null
        return $true
    }
    if ($c.type -eq 'boot') {
        $bi = Get-BootInfo
        if (-not $bi.ok) { return $false }
        & bcdedit.exe /timeout 30 2>&1 | Out-Null
        & bcdedit.exe /deletevalue bootux 2>&1 | Out-Null
        return $true
    }
    if ($c.type -eq 'lowdisk') {
        Remove-Reg 'HKLM' 'SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer' 'NoLowDiskSpaceChecks'
        return $true
    }
    if ($c.type -eq 'dns') {
        $ifs = @(Get-NetAdapter -Physical -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Up' })
        if ($ifs.Count -eq 0) { return $false }
        foreach ($a in $ifs) { try { Set-DnsClientServerAddress -InterfaceIndex $a.ifIndex -ResetServerAddresses -ErrorAction Stop } catch { } }
        try { ipconfig.exe /flushdns | Out-Null } catch { }
        return $true
    }
    return $false
}

function Do-Revert {
    if (-not (Test-Admin)) { Emit @{ t = 'fatal'; code = 'noadmin'; message = 'Нужны права администратора' }; return }
    $revertedItems = 0
    foreach ($item in @($job.items)) {
        Emit @{ t = 'item-start'; id = $item.id; title = $item.title }
        $raw = Read-BackupRaw $item.id
        if (-not $raw) {
            $fc = 0; $ff = 0
            foreach ($c in @($item.checks)) {
                try {
                    if (Restore-DefaultCheck $c $item) { $fc++ }
                } catch {
                    $ff++
                    Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка возврата — $($_.Exception.Message)" }
                }
            }
            if ($fc -gt 0) {
                Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'возвращаю стандартные настройки Windows' }
                $revertedItems++
                Emit @{ t = 'item-done'; id = $item.id; changed = $fc; skipped = 0; failed = $ff }
            } else {
                Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'сохранённых значений нет — возвращать нечего' }
                Emit @{ t = 'item-done'; id = $item.id; changed = 0; skipped = 1; failed = $ff }
            }
            continue
        }
        $bak = $raw | ConvertFrom-Json
        $changed = 0; $failed = 0; $okItem = $true
        foreach ($e in @($bak.entries)) {
            try {
                if ($e.type -eq 'reg') {
                    if ([bool]$e.existed) {
                        $kind = $e.kind
                        if (-not $kind) { $kind = if ($e.value -is [int] -or $e.value -is [long]) { 'dword' } else { 'sz' } }
                        Write-Reg $e.hive $e.path $e.name $e.value $kind
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "возвращаю: $($e.hive)\$($e.path) → $($e.name)" }
                    } else {
                        Remove-Reg $e.hive $e.path $e.name
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = "убираю: $($e.hive)\$($e.path) → $($e.name)" }
                    }
                    $changed++
                }
                elseif ($e.type -eq 'service') {
                    $s = Get-Service -Name $e.name -ErrorAction SilentlyContinue
                    if ($null -eq $s) { Emit @{ t = 'step'; id = $item.id; ok = $true; text = "службы нет: $($e.name)" }; continue }
                    Set-Service -Name $e.name -StartupType $e.startType
                    if ([bool]$e.running -and [string]$e.startType -ne 'Disabled') { Start-Service -Name $e.name -ErrorAction SilentlyContinue }
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = "возвращаю службу: $($e.name) → $($e.startType)" }
                    $changed++
                }
                elseif ($e.type -eq 'task') {
                    $sp = Split-Task $e.path
                    if ([string]$e.state -eq 'Disabled') { Disable-ScheduledTask -TaskPath $sp.path -TaskName $sp.name -ErrorAction Stop | Out-Null }
                    else { Enable-ScheduledTask -TaskPath $sp.path -TaskName $sp.name -ErrorAction Stop | Out-Null }
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = "возвращаю задачу: $($sp.name)" }
                    $changed++
                }
                elseif ($e.type -eq 'feature') {
                    $st = 'enabled'
                    if ([string]$e.state -eq 'disabled') { $st = 'disabled' }
                    Set-FeatureState $e.name $st | Out-Null
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = "возвращаю компонент Windows: $($e.name) → $st" }
                    $changed++
                }
                elseif ($e.type -eq 'dns') {
                    $srv = @($e.servers | Where-Object { $_ })
                    if ([bool]$e.dhcp -or $srv.Count -eq 0) { Set-DnsClientServerAddress -InterfaceIndex ([int]$e.index) -ResetServerAddresses -ErrorAction Stop }
                    else { Set-DnsClientServerAddress -InterfaceIndex ([int]$e.index) -ServerAddresses $srv -ErrorAction Stop }
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = "возвращаю DNS: $($e.name)" }
                    $changed++
                }
                elseif ($e.type -eq 'reserved') {
                    if ([string]$e.state -eq 'disabled') { Set-ReservedState 'Disabled' | Out-Null }
                    else { Set-ReservedState 'Enabled' | Out-Null }
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = "возвращаю зарезервированное хранилище: $($e.state)" }
                    $changed++
                }
                elseif ($e.type -eq 'lastaccess') {
                    Set-LastAccess ([int]$e.value)
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'возвращаю запись времени доступа к файлам (NTFS)' }
                    $changed++
                }
                elseif ($e.type -eq 'trim') {
                    & fsutil.exe behavior set DisableDeleteNotify ([string][int]$e.value) 2>&1 | Out-Null
                    if ($LASTEXITCODE -ne 0) { throw "fsutil завершился с кодом $LASTEXITCODE" }
                    $script:TrimState = $null
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'возвращаю настройку TRIM' }
                    $changed++
                }
                elseif ($e.type -eq 'pagefile') {
                    $autoProp = $e.PSObject.Properties['automaticManaged']
                    $auto = if ($null -ne $autoProp) { [bool]$e.automaticManaged } else { @($e.value | Where-Object { [string]$_ -match '\s0\s+0\s*$' }).Count -gt 0 }
                    $system = Get-CimInstance Win32_ComputerSystem -ErrorAction Stop
                    $null = Set-CimInstance -InputObject $system -Property @{ AutomaticManagedPagefile = $auto } -ErrorAction Stop
                    if ([bool]$e.existed -and $null -ne $e.value) {
                        $arr = @($e.value | ForEach-Object { [string]$_ })
                        Set-PagingFiles $arr
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'возвращаю файл подкачки как было (заработает после перезагрузки)' }
                    } else {
                        Remove-PagingFiles
                        Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'убираю настройку файла подкачки (заработает после перезагрузки)' }
                    }
                    $changed++
                }
                elseif ($e.type -eq 'boot') {
                    if ([int]$e.timeout -ge 0) { & bcdedit.exe /timeout ([string][int]$e.timeout) 2>&1 | Out-Null }
                    if ([string]$e.bootux -eq 'disabled') { & bcdedit.exe /set bootux disabled 2>&1 | Out-Null }
                    else { & bcdedit.exe /deletevalue bootux 2>&1 | Out-Null }
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'возвращаю меню загрузки и анимацию загрузки' }
                    $changed++
                }
                elseif ($e.type -eq 'winsxs') {
                    foreach ($mf in @('_winsxs.done', '_winsxs.running', '_winsxs_job.ps1')) {
                        try { Remove-Item -LiteralPath (Join-Path $job.backupDir $mf) -Force -ErrorAction SilentlyContinue } catch { }
                    }
                    Emit @{ t = 'step'; id = $item.id; ok = $true; text = 'отметка очистки WinSxS сброшена (сама очистка необратима)' }
                    $changed++
                }
            } catch {
                $failed++; $okItem = $false
                Emit @{ t = 'step'; id = $item.id; ok = $false; text = "ошибка отката — $($_.Exception.Message)" }
            }
        }
        if ($okItem) { Remove-Backup $item.id; $revertedItems++ }
        Emit @{ t = 'item-done'; id = $item.id; changed = $changed; skipped = 0; failed = $failed }
    }
    Emit @{ t = 'revert-done'; items = $revertedItems }
}

function Do-MemInfo {
    $ram = Get-RamGB
    $curMB = 0
    try { foreach ($p in @(Get-CimInstance Win32_PageFileUsage -ErrorAction SilentlyContinue)) { $curMB += [int]$p.AllocatedBaseSize } } catch { }
    $paging = Get-PagingFiles
    $managed = $false
    try { $managed = [bool](Get-CimInstance Win32_ComputerSystem -ErrorAction Stop).AutomaticManagedPagefile } catch { }
    if (-not $managed) {
        foreach ($ln in @($paging.lines)) { if ([string]$ln -match '\s0\s+0\s*$') { $managed = $true; break } }
    }
    $staticMB = 0
    if (-not $managed) {
        foreach ($ln in @($paging.lines)) {
            if ([string]$ln -match '\s(\d+)\s+(\d+)\s*$') { $staticMB += [int]$Matches[2] }
        }
    }
    $diskTotal = [long]0; $diskFree = [long]0
    try { $d = New-Object System.IO.DriveInfo 'C'; if ($d.IsReady) { $diskTotal = $d.TotalSize; $diskFree = $d.TotalFreeSpace } } catch { }
    $pagefilePending = $false
    try {
        $bf = Backup-File 'pagefile'
        if (Test-Path -LiteralPath $bf) {
            $bak = Get-Content -LiteralPath $bf -Raw -Encoding UTF8 | ConvertFrom-Json
            $boot = (Get-CimInstance Win32_OperatingSystem -ErrorAction Stop).LastBootUpTime
            if ($bak.appliedAt -and $boot) { $pagefilePending = ([datetime]$bak.appliedAt -gt [datetime]$boot) }
        }
    } catch { }
    Emit @{ t = 'result'; ok = $true; ramGB = $ram; curMB = $curMB; managed = $managed; staticMB = $staticMB; pagefilePending = $pagefilePending; lines = @($paging.lines); trim = (Get-TrimState); diskTotal = $diskTotal; diskFree = $diskFree; admin = (Test-Admin) }
}

function Do-PagefileSet {
    if (-not (Test-Admin)) { Emit @{ t = 'result'; ok = $false; code = 'noadmin'; message = 'Нужны права администратора' }; return }
    $system = Get-CimInstance Win32_ComputerSystem -ErrorAction Stop
    if ([bool]$system.AutomaticManagedPagefile) {
        Emit @{ t = 'result'; ok = $true; changed = $false; managed = $true; message = 'Windows уже автоматически управляет размером файла подкачки.' }
        return
    }
    $cur = Get-PagingFiles
    $lines = @($cur.lines)
    $bakFile = Backup-File 'pagefile'
    $bak = $null
    if (Test-Path -LiteralPath $bakFile) { try { $bak = Get-Content -LiteralPath $bakFile -Raw -Encoding UTF8 | ConvertFrom-Json } catch { $bak = $null } }
    if ($null -eq $bak) { $bak = [pscustomobject]@{ id = 'pagefile'; title = 'Файл подкачки'; appliedAt = (Get-Date).ToString('o'); entries = @() } }
    if (-not (Has-Entry $bak 'pagefile')) {
        Add-Entry $bak @{ key = 'pagefile'; type = 'pagefile'; existed = [bool]$cur.existed; value = @($lines); automaticManaged = [bool]$system.AutomaticManagedPagefile }
    }
    $bak.appliedAt = (Get-Date).ToString('o')
    Emit @{ t = 'step'; ok = $true; text = 'Передаю Windows управление размером файла подкачки' }
    $null = Set-CimInstance -InputObject $system -Property @{ AutomaticManagedPagefile = $true } -ErrorAction Stop
    $verify = Get-CimInstance Win32_ComputerSystem -ErrorAction Stop
    if (-not [bool]$verify.AutomaticManagedPagefile) { throw 'Windows не подтвердила автоматическое управление файлом подкачки.' }
    Save-Backup $bak
    Emit @{ t = 'result'; ok = $true; changed = $true; managed = $true; rebootRequired = $true; message = 'Включено автоматическое управление размером файла подкачки Windows. Новый режим включится после перезагрузки.' }
}

function Invoke-ChkdskScan {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = 'chkdsk.exe'
    $psi.Arguments = 'C: /scan'
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $p = New-Object System.Diagnostics.Process
    $p.StartInfo = $psi
    [void]$p.Start()
    $se = $p.StandardError.ReadToEndAsync()
    $enc = [Text.Encoding]::GetEncoding(1251)
    $all = New-Object System.Text.StringBuilder
    $pending = ''
    $stage = ''
    $stageNo = 0
    $stagePct = 0
    $lastPct = -1
    try {
        $st = $p.StandardOutput.BaseStream
        $buf = New-Object byte[] 4096
        while (($n = $st.Read($buf, 0, $buf.Length)) -gt 0) {
            $pending += $enc.GetString($buf, 0, $n)
            $parts = [Regex]::Split($pending, "[\r\n]")
            for ($i = 0; $i -lt $parts.Length - 1; $i++) {
                $ln = $parts[$i].Trim()
                if ($ln.Length -eq 0) { continue }
                [void]$all.AppendLine($ln)
                if ($ln -match '^(?:Этап|Stage)\s+(\d+)\s*\.\s*(.+)$') {
                    $stageNo = [int]$Matches[1]
                    $stagePct = 0
                    $stage = 'Этап ' + $stageNo + '. ' + $Matches[2].Trim().TrimEnd('.')
                    if ($lastPct -lt 0) { $lastPct = 0 }
                    Emit @{ t = 'diag-progress'; tool = 'chkdsk'; stage = $stage; pct = $lastPct }
                }
                if ($ln -match 'стадия:\s*(\d+)\s*%\s*;\s*всего:') {
                    $sp = [Math]::Min(100, [int]$Matches[1])
                    if ($sp -gt $stagePct) {
                        $stagePct = $sp
                        $sn = [Math]::Max(1, $stageNo)
                        $total = 3
                        if ($sn -gt $total) { $total = $sn }
                        $ov = [Math]::Min(100, [Math]::Floor((($sn - 1) + ($stagePct / 100.0)) / $total * 100))
                        if ($ov -gt $lastPct) {
                            $lastPct = $ov
                            Emit @{ t = 'diag-progress'; tool = 'chkdsk'; stage = $stage; pct = $ov }
                        }
                    }
                }
            }
            $pending = $parts[$parts.Length - 1]
        }
    } catch { }
    if ($pending.Trim().Length -gt 0) { [void]$all.AppendLine($pending.Trim()) }
    if (-not $p.WaitForExit(1800000)) { try { $p.Kill() } catch { } }
    $errTxt = ''
    try { $errTxt = [string]$se.Result } catch { }
    $code = -1
    try { $code = $p.ExitCode } catch { }
    $p.Dispose()
    return @{ code = $code; out = $all.ToString() + "`n" + $errTxt }
}

function Do-Diag {
    $tool = [string]$job.tool
    if (-not (Test-Admin)) { Emit @{ t = 'result'; ok = $false; code = 'noadmin'; message = 'Нужны права администратора' }; return }
    if ($tool -eq 'sfc') {
        Emit @{ t = 'step'; ok = $true; text = 'Запускаю проверку системных файлов (sfc /scannow). Это может занять 5–15 минут…' }
        Emit @{ t = 'diag-progress'; tool = 'sfc'; stage = 'Проверка системных файлов'; pct = 0 }
        $state = @{ last = -1 }
        $r = Invoke-NativeStream 'sfc.exe' '/scannow' {
            param($ln)
            if ($ln -match '(?:Проверка|Verification)\D{0,32}(\d{1,3})\s*%') {
                $p = [Math]::Min(100, [int]$Matches[1])
                if ($p -gt $state.last) {
                    $state.last = $p
                    Emit @{ t = 'diag-progress'; tool = 'sfc'; stage = 'Проверка системных файлов'; pct = $p }
                }
            }
        }
        $t = [string]$r.out
        $clean = ($t -match '(не обнаружила нарушений|did not find any integrity violations)')
        $fixed = ($t -match '(успешно исправлены|successfully repaired)')
        $failed = ($t -match '(не удалось|unable to fix|could not perform)')
        $ok = $false; $msg = ''
        if ($r.code -eq 0 -or $clean) { $ok = $true; $msg = 'Системные файлы в порядке — повреждений не найдено.' }
        elseif ($fixed -and -not $failed) { $ok = $true; $msg = 'Найдены повреждённые файлы, Windows исправила их.' }
        else { $msg = "Не удалось проверить или исправить системные файлы (код $($r.code)). Запустите проверку образа (DISM), затем повторите SFC." }
        Emit @{ t = 'result'; ok = $ok; tool = 'sfc'; message = $msg; lines = @(Get-TailLines $t 8) }
        return
    }
    if ($tool -eq 'dism') {
        Emit @{ t = 'step'; ok = $true; text = 'Запускаю проверку и восстановление образа Windows (DISM). Это может занять 5–20 минут…' }
        Emit @{ t = 'diag-progress'; tool = 'dism'; stage = 'Восстановление образа Windows'; pct = 0 }
        $state = @{ last = -1 }
        $r = Invoke-NativeStream 'dism.exe' '/English /Online /Cleanup-Image /RestoreHealth' {
            param($ln)
            if ($ln -match '(?:\[=*\s*)?(\d+(?:[.,]\d+)?)\s*%') {
                $p = [int][Math]::Floor([double]($Matches[1].Replace(',', '.')))
                $p = [Math]::Min(100, [Math]::Max(0, $p))
                if ($p -gt $state.last) {
                    $state.last = $p
                    Emit @{ t = 'diag-progress'; tool = 'dism'; stage = 'Восстановление образа Windows'; pct = $p }
                }
            }
        }
        $t = [string]$r.out
        $ok = ($r.code -eq 0 -or $r.code -eq 3010)
        if ($ok) { $msg = 'Образ Windows проверен и восстановлен: повреждений нет или они исправлены.' }
        else { $msg = "DISM завершился с ошибкой (код $($r.code)). Проверьте подключение к интернету и место на диске." }
        Emit @{ t = 'result'; ok = $ok; tool = 'dism'; message = $msg; lines = @(Get-TailLines $t 8) }
        return
    }
    if ($tool -eq 'chkdsk') {
        Emit @{ t = 'step'; ok = $true; text = 'Проверяю диск C: (chkdsk /scan). Это может занять несколько минут…' }
        Emit @{ t = 'diag-progress'; tool = 'chkdsk'; stage = 'Проверка диска C:'; pct = 0 }
        $r = Invoke-ChkdskScan
        $t = [string]$r.out
        $ok = ($r.code -eq 0)
        if ($ok) { $msg = 'Ошибок файловой системы не найдено.' }
        else { $msg = "Проверка нашла проблемы или не смогла завершиться (код $($r.code)). Перезагрузите компьютер для полной проверки диска." }
        Emit @{ t = 'result'; ok = $ok; tool = 'chkdsk'; message = $msg; lines = @(Get-TailLines $t 10) }
        return
    }
    Emit @{ t = 'result'; ok = $false; tool = $tool; message = 'Неизвестная проверка' }
}

function Get-PointTime($p) {
    try {
        $t = $p.CreationTime
        if ($t -is [datetime]) { return $t }
        return [System.Management.ManagementDateTimeConverter]::ToDateTime([string]$t)
    } catch { return [datetime]::MinValue }
}

function Test-PointFresh($p) {
    $t = Get-PointTime $p
    if ($t -eq [datetime]::MinValue) { return $false }
    return (((Get-Date) - $t).TotalHours -lt 24)
}

function Format-Point($p) {
    $t = Get-PointTime $p
    if ($t -ne [datetime]::MinValue) { $s = $t.ToString('yyyy-MM-dd HH:mm') } else { $s = [string]$p.CreationTime }
    $shadow = ''
    try {
        foreach ($sh in @(Get-CimInstance Win32_ShadowCopy -ErrorAction SilentlyContinue)) {
            if ($t -eq [datetime]::MinValue) { continue }
            if ([Math]::Abs(($sh.InstallDate - $t).TotalMinutes) -lt 5) { $shadow = [string]$sh.ID; break }
        }
    } catch { }
    return @{ seq = $p.SequenceNumber; desc = $p.Description; time = $s; shadow = $shadow; protected = $false }
}

function Do-Checkpoint {
    if (-not (Test-Admin)) { Emit @{ t = 'result'; ok = $false; code = 'noadmin'; message = 'Нужны права администратора' }; return }
    try {
        foreach ($sn in @('VSS', 'swprv')) {
            $svc = Get-Service -Name $sn -ErrorAction SilentlyContinue
            if ($svc) {
                if ($svc.StartType -eq 'Disabled') { Set-Service -Name $sn -StartupType Manual -ErrorAction SilentlyContinue }
                if ($svc.Status -ne 'Running') { Start-Service -Name $sn -ErrorAction SilentlyContinue }
            }
        }
    } catch { }
    if ($job.enableProtection) {
        Emit @{ t = 'step'; text = 'включаю защиту системы на диске C:' }
        try { Enable-ComputerRestore -Drive "$env:SystemDrive\" -ErrorAction Stop } catch { Emit @{ t = 'note'; text = $_.Exception.Message } }
    }
    try {
        $srKey = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\SystemRestore'
        if (-not (Test-Path $srKey)) { New-Item -Path $srKey -Force | Out-Null }
        Set-ItemProperty -Path $srKey -Name 'SystemRestorePointCreationFrequency' -Value 0 -Type DWord -ErrorAction Stop
    } catch { }

    $force = ($null -ne $job.force) -and [bool]$job.force
    $latest = $null
    try { $latest = Get-ComputerRestorePoint | Sort-Object SequenceNumber -Descending | Select-Object -First 1 } catch { }
    if (-not $force -and $latest -and $latest.Description -match 'TeleOff' -and (Test-PointFresh $latest)) {
        Emit @{ t = 'result'; ok = $true; created = $false; reused = $true; message = 'Windows не создала новую точку: за последние 24 часа уже есть точка TeleOff. Используется она.'; point = (Format-Point $latest) }
        return
    }

    $baseline = 0
    if ($latest) { $baseline = [int]$latest.SequenceNumber }

    Emit @{ t = 'step'; text = 'запускаю создание точки восстановления «TeleOff»' }
    $desc = 'TeleOff — перед отключением телеметрии'
    $creator = Start-Job -ScriptBlock {
        param($d)
        try { Checkpoint-Computer -Description $d -RestorePointType 'MODIFY_SETTINGS' -ErrorAction Stop; 'OK' }
        catch { 'ERR ' + $_.Exception.Message }
    } -ArgumentList $desc

    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $found = $null
    $failMsg = $null
    try {
        while ($sw.Elapsed.TotalSeconds -lt 180) {
            Start-Sleep -Milliseconds 1000
            Emit @{ t = 'tick'; sec = [int]$sw.Elapsed.TotalSeconds }
            try {
                $new = @(Get-ComputerRestorePoint | Where-Object { $_.SequenceNumber -gt $baseline } | Sort-Object SequenceNumber -Descending | Select-Object -First 1)
            } catch { $new = @() }
            if ($new.Count -gt 0 -and $new[0]) { $found = $new[0]; break }
            if ($creator.State -eq 'Completed') {
                $out = @(Receive-Job $creator -Keep -ErrorAction SilentlyContinue)
                foreach ($line in $out) { if ($line -like 'ERR *') { $failMsg = $line.Substring(4) } }
                if ($failMsg) {
                    Start-Sleep -Milliseconds 800
                    try { $new = @(Get-ComputerRestorePoint | Where-Object { $_.SequenceNumber -gt $baseline } | Sort-Object SequenceNumber -Descending | Select-Object -First 1) } catch { $new = @() }
                    if ($new.Count -gt 0 -and $new[0]) { $found = $new[0] }
                    break
                }
            }
        }
    } finally {
        try { Stop-Job $creator -ErrorAction SilentlyContinue } catch { }
        try { Remove-Job $creator -Force -ErrorAction SilentlyContinue } catch { }
    }

    if ($found) {
        Emit @{ t = 'result'; ok = $true; created = $true; point = (Format-Point $found) }
        return
    }

    $latest2 = $null
    try { $latest2 = Get-ComputerRestorePoint | Sort-Object SequenceNumber -Descending | Select-Object -First 1 } catch { }
    if (-not $force -and $latest2 -and (Test-PointFresh $latest2)) {
        Emit @{ t = 'result'; ok = $true; created = $false; reused = $true; message = 'Свежая точка восстановления уже есть — Windows не даёт создать вторую за сутки.'; point = (Format-Point $latest2) }
        return
    }
    $msg = $failMsg
    if (-not $msg) { $msg = 'Windows не создала точку восстановления за 3 минуты.' }
    Emit @{ t = 'result'; ok = $false; code = 'failed'; message = $msg }
}

function Do-Points {
    $pts = @()
    try {
        $pts = @(Get-ComputerRestorePoint | Sort-Object SequenceNumber -Descending | Select-Object -First 8 | ForEach-Object { Format-Point $_ })
    } catch { }
    $prot = $false
    try {
        $cs = Get-CimInstance -Namespace root/default -ClassName SystemRestoreConfig -ErrorAction Stop
        if ($null -ne $cs) { $prot = $true }
    } catch { }
    Emit @{ t = 'result'; points = $pts; protection = $prot; admin = (Test-Admin) }
}

function Get-ShadowTime($sh) {
    try {
        if ($sh.InstallDate -is [datetime]) { return $sh.InstallDate }
        return [System.Management.ManagementDateTimeConverter]::ToDateTime([string]$sh.InstallDate)
    } catch { return [datetime]::MinValue }
}

function Do-DeletePoint {
    if (-not (Test-Admin)) { Emit @{ t = 'result'; ok = $false; code = 'noadmin'; message = 'Нужны права администратора' }; return }
    $seq = [int]$job.seq
    $point = $null
    try { $point = @(Get-ComputerRestorePoint | Where-Object { [int]$_.SequenceNumber -eq $seq } | Select-Object -First 1) } catch { $point = @() }
    if (@($point).Count -eq 0 -or -not $point[0]) {
        Emit @{ t = 'result'; ok = $false; code = 'notfound'; message = 'Точка восстановления не найдена.' }
        return
    }
    $p = $point[0]
    $t = Get-PointTime $p

    $shadow = ''
    $shadows = @(Get-CimInstance Win32_ShadowCopy -ErrorAction SilentlyContinue)
    if ($t -ne [datetime]::MinValue) {
        $best = $null; $bestDiff = 1e9
        foreach ($sh in $shadows) {
            $st = Get-ShadowTime $sh
            if ($st -eq [datetime]::MinValue) { continue }
            $diff = [Math]::Abs(($st - $t).TotalSeconds)
            if ($diff -lt $bestDiff) { $bestDiff = $diff; $best = [string]$sh.ID }
        }
        if ($best -and $bestDiff -lt 900) { $shadow = $best }
    }
    if (-not $shadow -and $shadows.Count -eq 1) { $shadow = [string]$shadows[0].ID }

    Emit @{ t = 'step'; text = "удаляю точку восстановления: $($p.Description)" }

    $deleted = $false
    $lastMsg = ''
    if ($shadow) {
        $out = ''; $code = 0
        try {
            $psi = New-Object System.Diagnostics.ProcessStartInfo
            $psi.FileName = 'vssadmin.exe'
            $psi.Arguments = "delete shadows /Shadow=$shadow /Quiet"
            $psi.RedirectStandardOutput = $true
            $psi.RedirectStandardError = $true
            $psi.UseShellExecute = $false
            $psi.CreateNoWindow = $true
            $proc = [System.Diagnostics.Process]::Start($psi)
            $out = $proc.StandardOutput.ReadToEnd() + $proc.StandardError.ReadToEnd()
            $proc.WaitForExit()
            $code = $proc.ExitCode
        } catch { $lastMsg = $_.Exception.Message }
        if ($code -eq 0) { $deleted = $true }
        else {
            $lastMsg = ($out | Out-String).Trim()
            if (-not $lastMsg) { $lastMsg = "vssadmin завершился с кодом $code" }
        }
    }

    $still = $false
    try { $still = @(Get-ComputerRestorePoint | Where-Object { [int]$_.SequenceNumber -eq $seq }).Count -gt 0 } catch { $still = $false }
    if ($still -and $shadow) {
        try {
            Get-CimInstance Win32_ShadowCopy -Filter "ID='$shadow'" -ErrorAction Stop | Remove-CimInstance -ErrorAction Stop
        } catch { $lastMsg = $_.Exception.Message }
        try { $still = @(Get-ComputerRestorePoint | Where-Object { [int]$_.SequenceNumber -eq $seq }).Count -gt 0 } catch { $still = $false }
    }

    if (-not $still) {
        Emit @{ t = 'result'; ok = $true; message = 'Точка восстановления удалена.' }
    } else {
        if (-not $lastMsg) { $lastMsg = 'Windows не удалила точку восстановления.' }
        Emit @{ t = 'result'; ok = $false; code = 'failed'; message = $lastMsg }
    }
}

function Do-DnsInfo {
    $list = @()
    try {
        foreach ($a in @(Get-NetAdapter -Physical -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Up' })) {
            $d = @(Get-DnsClientServerAddress -InterfaceIndex $a.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | ForEach-Object { $_.ServerAddresses } | Where-Object { $_ })
            $list += @{ name = [string]$a.Name; index = [int]$a.ifIndex; servers = @($d) }
        }
    } catch { }
    Emit @{ t = 'result'; ok = $true; adapters = @($list) }
}

$script:StartupLocs = @(
    @{ id = 'hklm_run'; hive = 'HKLM'; run = 'SOFTWARE\Microsoft\Windows\CurrentVersion\Run'; approved = 'SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run'; label = 'Реестр · все пользователи' },
    @{ id = 'hklm_run32'; hive = 'HKLM'; run = 'SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Run'; approved = 'SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run32'; label = 'Реестр · все пользователи (32 бит)' },
    @{ id = 'hkcu_run'; hive = 'HKCU'; run = 'Software\Microsoft\Windows\CurrentVersion\Run'; approved = 'Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run'; label = 'Реестр · текущий пользователь' },
    @{ id = 'hkcu_run32'; hive = 'HKCU'; run = 'Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run'; approved = 'Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run32'; label = 'Реестр · текущий пользователь (32 бит)' }
)

function Get-ApprovedState([string]$hive, [string]$path, [string]$name) {
    $en = $true
    try {
        $ak = (Get-Root $hive).OpenSubKey($path, $false)
        if ($null -ne $ak) {
            try {
                $v = $ak.GetValue($name)
                if ($v -is [byte[]] -and $v.Length -gt 0) { $en = (($v[0] -band 1) -eq 0) }
            } finally { $ak.Close() }
        }
    } catch { }
    return $en
}

function Get-StartupFile([string]$cmd) {
    if (-not $cmd) { return '' }
    $s = $cmd.Trim()
    $p = ''
    if ($s.StartsWith('"')) {
        $i = $s.IndexOf('"', 1)
        if ($i -gt 1) { $p = $s.Substring(1, $i - 1) }
    } else {
        $m = [regex]::Match($s, '^(.+?\.(exe|bat|cmd|com|vbs|js|lnk))(?=\s|$)', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
        if ($m.Success) { $p = $m.Groups[1].Value }
        else { $p = ($s -split '\s+')[0] }
    }
    try { $p = [Environment]::ExpandEnvironmentVariables($p) } catch { }
    return $p
}

function Do-StartupList {
    $out = @()
    foreach ($loc in $script:StartupLocs) {
        try {
            $k = (Get-Root $loc.hive).OpenSubKey($loc.run, $false)
            if ($null -eq $k) { continue }
            try {
                foreach ($n in @($k.GetValueNames())) {
                    if (-not $n) { continue }
                    $cmd = [string]$k.GetValue($n, '')
                    $en = Get-ApprovedState $loc.hive $loc.approved $n
                    $out += @{ id = "$($loc.id)|$n"; name = $n; command = $cmd; file = (Get-StartupFile $cmd); location = $loc.id; source = $loc.label; enabled = [bool]$en; kind = 'reg' }
                }
            } finally { $k.Close() }
        } catch { }
    }
    $folders = @(
        @{ folder = 'Startup'; hive = 'HKCU'; id = 'user_folder'; label = 'Папка автозагрузки пользователя'; approved = 'Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\StartupFolder' },
        @{ folder = 'CommonStartup'; hive = 'HKLM'; id = 'common_folder'; label = 'Общая папка автозагрузки'; approved = 'SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\StartupFolder' }
    )
    foreach ($f in $folders) {
        try {
            $dir = [Environment]::GetFolderPath($f.folder)
            if (-not $dir -or -not (Test-Path -LiteralPath $dir)) { continue }
            foreach ($file in @(Get-ChildItem -LiteralPath $dir -File -Force -ErrorAction SilentlyContinue)) {
                if ($file.Name -ieq 'desktop.ini') { continue }
                $en = Get-ApprovedState $f.hive $f.approved $file.Name
                $out += @{ id = "$($f.id)|$($file.Name)"; name = $file.Name; command = $file.FullName; file = $file.FullName; location = $f.id; source = $f.label; enabled = [bool]$en; kind = 'folder' }
            }
        } catch { }
    }
    Emit @{ t = 'result'; ok = $true; entries = @($out) }
}

function Do-StartupSet {
    $name = [string]$job.name
    $locId = [string]$job.location
    $disable = [bool]$job.disable
    if (-not $name) { Emit @{ t = 'result'; ok = $false; message = 'Не указана программа' }; return }
    $hive = ''
    $approved = ''
    foreach ($loc in $script:StartupLocs) { if ($loc.id -eq $locId) { $hive = $loc.hive; $approved = $loc.approved } }
    if ($locId -eq 'user_folder') { $hive = 'HKCU'; $approved = 'Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\StartupFolder' }
    if ($locId -eq 'common_folder') { $hive = 'HKLM'; $approved = 'SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\StartupFolder' }
    if (-not $approved) { Emit @{ t = 'result'; ok = $false; message = 'Неизвестный источник автозагрузки' }; return }
    if ($hive -eq 'HKLM' -and -not (Test-Admin)) { Emit @{ t = 'result'; ok = $false; code = 'noadmin'; message = 'Нужны права администратора' }; return }
    try {
        $bytes = New-Object byte[] 12
        if ($disable) { $bytes[0] = 3 } else { $bytes[0] = 2 }
        $k = (Get-Root $hive).CreateSubKey($approved)
        if ($null -eq $k) { throw 'не удалось открыть раздел автозагрузки' }
        try { $k.SetValue($name, $bytes, [Microsoft.Win32.RegistryValueKind]::Binary) } finally { $k.Close() }
    } catch {
        Emit @{ t = 'result'; ok = $false; message = $_.Exception.Message }
        return
    }
    if ($disable) { Emit @{ t = 'result'; ok = $true; message = "Автозагрузка выключена: $name" } }
    else { Emit @{ t = 'result'; ok = $true; message = "Автозагрузка включена: $name" } }
}

function Do-Hardware {
    $hw = @{}
    try {
        $os = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
        if ($null -ne $os) {
            $inst = ''
            try { if ($os.InstallDate) { $inst = ([datetime]$os.InstallDate).ToString('dd.MM.yyyy') } } catch { }
            $hw.os = @{ caption = [string]$os.Caption; version = [string]$os.Version; build = [string]$os.BuildNumber; arch = [string]$os.OSArchitecture; install = $inst }
        }
    } catch { }
    try {
        $cs = Get-CimInstance Win32_ComputerSystem -ErrorAction SilentlyContinue
        if ($null -ne $cs) {
            $hw.sys = @{ vendor = ([string]$cs.Manufacturer).Trim(); model = ([string]$cs.Model).Trim(); ramGB = [Math]::Round([double]$cs.TotalPhysicalMemory / 1GB, 1) }
        }
    } catch { }
    try {
        $cpu = @(Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue)
        if ($cpu.Count -gt 0 -and $cpu[0]) {
            $c = $cpu[0]
            $hw.cpu = @{ name = ([string]$c.Name).Trim(); cores = [int]$c.NumberOfCores; threads = [int]$c.NumberOfLogicalProcessors; mhz = [int]$c.MaxClockSpeed }
        }
    } catch { }
    try {
        $bb = Get-CimInstance Win32_BaseBoard -ErrorAction SilentlyContinue
        if ($null -ne $bb) { $hw.board = @{ vendor = ([string]$bb.Manufacturer).Trim(); model = ([string]$bb.Product).Trim() } }
    } catch { }
    try {
        $bios = Get-CimInstance Win32_BIOS -ErrorAction SilentlyContinue
        if ($null -ne $bios) {
            $bd = ''
            try { if ($bios.ReleaseDate) { $bd = ([datetime]$bios.ReleaseDate).ToString('dd.MM.yyyy') } } catch { }
            $hw.bios = @{ version = ([string]$bios.SMBIOSBIOSVersion).Trim(); date = $bd }
        }
    } catch { }
    try {
        $mods = @()
        foreach ($m in @(Get-CimInstance Win32_PhysicalMemory -ErrorAction SilentlyContinue)) {
            $mods += @{ capGB = [Math]::Round([double]$m.Capacity / 1GB, 1); speed = [int]$m.Speed; maker = ([string]$m.Manufacturer).Trim() }
        }
        $slots = 0
        try {
            foreach ($arr in @(Get-CimInstance Win32_PhysicalMemoryArray -ErrorAction SilentlyContinue)) { $slots += [int]$arr.MemoryDevices }
        } catch { }
        $hw.ram = @{ modules = @($mods); slots = $slots }
    } catch { }
    try {
        $gpus = @()
        foreach ($g in @(Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue)) {
            $gpus += @{ name = ([string]$g.Name).Trim(); driver = [string]$g.DriverVersion }
        }
        $hw.gpu = @($gpus)
    } catch { }
    try {
        $disks = @()
        foreach ($d in @(Get-CimInstance Win32_DiskDrive -ErrorAction SilentlyContinue)) {
            $disks += @{ model = ([string]$d.Model).Trim(); sizeGB = [Math]::Round([double]$d.Size / 1GB, 0); iface = [string]$d.InterfaceType }
        }
        $hw.disks = @($disks)
    } catch { }
    try {
        $drives = @()
        foreach ($v in @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' -ErrorAction SilentlyContinue)) {
            $drives += @{ letter = [string]$v.DeviceID; totalGB = [Math]::Round([double]$v.Size / 1GB, 1); freeGB = [Math]::Round([double]$v.FreeSpace / 1GB, 1) }
        }
        $hw.drives = @($drives)
    } catch { }
    Emit @{ t = 'result'; ok = $true; hw = $hw }
}

function Get-PowerSchemes {
    $schemes = @(); $active = ''
    try {
        $res = Get-Native 'powercfg.exe' '/list'
        foreach ($ln in ([string]$res.out -split "`r?`n")) {
            $m = [regex]::Match($ln, '([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})\s+\((.*?)\)')
            if (-not $m.Success) { continue }
            $g = $m.Groups[1].Value.ToLower()
            $isAct = $ln.Contains('*')
            if ($isAct) { $active = $g }
            $schemes += @{ guid = $g; name = $m.Groups[2].Value; active = [bool]$isAct }
        }
    } catch { }
    return @{ schemes = @($schemes); active = $active }
}

function Do-PowerInfo {
    $ps = Get-PowerSchemes
    Emit @{ t = 'result'; ok = $true; schemes = @($ps.schemes); active = [string]$ps.active; admin = (Test-Admin) }
}

function Do-PowerSet {
    if (-not (Test-Admin)) { Emit @{ t = 'result'; ok = $false; code = 'noadmin'; message = 'Нужны права администратора' }; return }
    $target = ([string]$job.target).ToLower()
    $map = @{
        'balanced' = '381b4222-f694-41f0-9685-ff5bb260df2e'
        'high' = '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'
        'saver' = 'a1841308-3541-4fab-bc81-f71556f20b4a'
    }
    $guid = ''
    if ($target -eq 'ultimate') {
        $res = Get-Native 'powercfg.exe' '-duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61'
        $m = [regex]::Match([string]$res.out, '([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})')
        if ($m.Success) { $guid = $m.Groups[1].Value.ToLower() }
        if (-not $guid) { Emit @{ t = 'result'; ok = $false; message = 'Windows не дала создать схему максимальной производительности' }; return }
    } else {
        $guid = [string]$map[$target]
    }
    if (-not $guid) { Emit @{ t = 'result'; ok = $false; message = 'Неизвестная схема электропитания' }; return }
    $res = Get-Native 'powercfg.exe' ("/setactive $guid")
    if ([int]$res.code -ne 0) {
        $msg = ([string]$res.out).Trim()
        if (-not $msg) { $msg = "powercfg завершился с кодом $($res.code)" }
        Emit @{ t = 'result'; ok = $false; message = $msg }
        return
    }
    $ps = Get-PowerSchemes
    $nm = ''
    foreach ($s in @($ps.schemes)) { if ($s.guid -eq $guid) { $nm = [string]$s.name } }
    Emit @{ t = 'result'; ok = $true; guid = $guid; name = $nm; message = ("Схема электропитания: " + $nm) }
}

try {
    switch ($job.mode) {
        'scan' { Do-Scan }
        'apply' { Do-Apply }
        'revert' { Do-Revert }
        'checkpoint' { Do-Checkpoint }
        'points' { Do-Points }
        'delete-point' { Do-DeletePoint }
        'junk-scan' { Do-JunkScan }
        'junk-clean' { Do-JunkClean }
        'mem-info' { Do-MemInfo }
        'pagefile-set' { Do-PagefileSet }
        'diag' { Do-Diag }
        'dns-info' { Do-DnsInfo }
        'startup-list' { Do-StartupList }
        'startup-set' { Do-StartupSet }
        'hardware' { Do-Hardware }
        'power-info' { Do-PowerInfo }
        'power-set' { Do-PowerSet }
        default { Emit @{ t = 'fatal'; message = "неизвестный режим: $($job.mode)" } }
    }
} catch {
    Emit @{ t = 'fatal'; message = $_.Exception.Message }
}
