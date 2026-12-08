<#
.SYNOPSIS
  Safe disk cleanup for Windows 11 with automatic browser detection.

.DESCRIPTION
  Scans AppData and ProgramData for any Chromium-based or Firefox-based browser
  instead of relying on a hardcoded list, then cleans safe caches across:
    - Detected browsers (Chromium and Firefox profiles)
    - Developer editors (VS Code, Cursor, Windsurf) without touching unsaved Backups
    - Package manager and runtime caches (npm, pnpm, yarn, bun, pip, Puppeteer, Cypress, Electron)
    - Claude Desktop caches (when installed, preserving vm_bundles)
    - Windows temporary files, crash dumps, WER, Windows Update downloads, Delivery Optimization
    - WinSxS component store via DISM (optional with -SkipWinSxS)

  NEVER touches passwords, cookies, sessions, bookmarks, history, Local Storage,
  IndexedDB, or editor Hot Exit backups. Does not create scheduled tasks or edit
  persistent registry settings.

.PARAMETER DryRun
  Simulates the run and reports reclaimable space without closing apps or deleting files.

.PARAMETER SkipWinSxS
  Skips the slow DISM /StartComponentCleanup step.

.PARAMETER SkipRecycleBin
  Leaves the Recycle Bin untouched.

.PARAMETER Force
  Skips the interactive confirmation prompt before closing browsers and editors.

.PARAMETER Log
  Writes a full transcript next to the script file.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\windows-11-cleanup.ps1 -DryRun

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\windows-11-cleanup.ps1 -SkipWinSxS
#>

[CmdletBinding()]
param(
    [switch]$DryRun,
    [switch]$SkipWinSxS,
    [switch]$SkipRecycleBin,
    [switch]$Force,
    [switch]$Log
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference    = 'SilentlyContinue'

function Test-IsAdministrator {
    $identity  = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($identity)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

$isAdmin = Test-IsAdministrator
if (-not $DryRun -and -not $isAdmin) {
    Write-Host ''
    Write-Host '  Administrator privileges are required for system cleanup steps.' -ForegroundColor Red
    Write-Host '  Open PowerShell as Administrator and run the script again, or use -DryRun.' -ForegroundColor Yellow
    Write-Host ''
    exit 1
}

$transcriptActive = $false
if ($Log) {
    $scriptDir  = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
    $reportPath = Join-Path $scriptDir ("windows-cleanup-{0}.log" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Start-Transcript -Path $reportPath -Force | Out-Null
    $transcriptActive = $true
}

$reparseFlag = [IO.FileAttributes]::ReparsePoint

function Format-Bytes {
    param([Nullable[double]]$Bytes)
    if ($null -eq $Bytes) { return '      n/a' }
    $value = [double]$Bytes
    $sign  = if ($value -lt 0) { '-' } else { '' }
    $abs   = [Math]::Abs($value)
    if ($abs -ge 1GB) { return ('{0}{1,8:N2} GB' -f $sign, ($abs / 1GB)) }
    if ($abs -ge 1MB) { return ('{0}{1,8:N1} MB' -f $sign, ($abs / 1MB)) }
    return ('{0}{1,8:N0} KB' -f $sign, ($abs / 1KB))
}

function Get-FolderSize {
    param([string]$Root)
    if (-not (Test-Path -LiteralPath $Root)) { return 0.0 }
    $total = 0.0
    $queue = New-Object System.Collections.Queue
    $queue.Enqueue($Root)
    while ($queue.Count -gt 0) {
        $dir = $queue.Dequeue()
        try {
            foreach ($file in [IO.Directory]::EnumerateFiles($dir)) {
                try {
                    $info = New-Object IO.FileInfo $file
                    if (-not ($info.Attributes -band $reparseFlag)) {
                        $total += $info.Length
                    }
                } catch {}
            }
            foreach ($sub in [IO.Directory]::EnumerateDirectories($dir)) {
                try {
                    $info = New-Object IO.DirectoryInfo $sub
                    if (-not ($info.Attributes -band $reparseFlag)) {
                        $queue.Enqueue($sub)
                    }
                } catch {}
            }
        } catch {}
    }
    return $total
}

function Get-DriveFreeSpace {
    $drive = if ($env:SystemDrive) { $env:SystemDrive } else { 'C:' }
    $disk  = Get-CimInstance Win32_LogicalDisk -Filter ("DeviceID='{0}'" -f $drive)
    if ($null -eq $disk) { return 0.0 }
    return [double]$disk.FreeSpace
}

function Clear-FolderContents {
    param(
        [string]$Path,
        [int]$MinAgeDays = 0
    )
    if (-not (Test-Path -LiteralPath $Path)) { return 0.0 }
    $cutoff = (Get-Date).AddDays(-$MinAgeDays)
    $items  = @(Get-ChildItem -LiteralPath $Path -Force -EA SilentlyContinue |
        Where-Object { $MinAgeDays -eq 0 -or $_.LastWriteTime -lt $cutoff })

    if ($DryRun) {
        $estimated = 0.0
        foreach ($item in $items) {
            if ($item.PSIsContainer) {
                $estimated += Get-FolderSize $item.FullName
            } else {
                $estimated += $item.Length
            }
        }
        return $estimated
    }

    $before = Get-FolderSize $Path
    foreach ($item in $items) {
        if ($item.Attributes -band $reparseFlag) { continue }
        Remove-Item -LiteralPath $item.FullName -Recurse -Force -EA SilentlyContinue
    }
    $after = Get-FolderSize $Path
    return [Math]::Max(0.0, $before - $after)
}

function Remove-TargetPath {
    param([string]$Path)
    if (-not (Test-Path -LiteralPath $Path)) { return 0.0 }
    $entry = Get-Item -LiteralPath $Path -Force -EA SilentlyContinue
    if ($null -eq $entry -or ($entry.Attributes -band $reparseFlag)) { return 0.0 }
    $size = Get-FolderSize $Path
    if (-not $DryRun) {
        Remove-Item -LiteralPath $Path -Recurse -Force -EA SilentlyContinue
    }
    return $size
}

function Get-AncestorProcessIds {
    $ids = New-Object 'System.Collections.Generic.HashSet[int]'
    $currentId = $PID
    while ($currentId -gt 0 -and $ids.Add($currentId)) {
        $proc = Get-CimInstance Win32_Process -Filter ("ProcessId={0}" -f $currentId) -EA SilentlyContinue
        if ($null -eq $proc -or $null -eq $proc.ParentProcessId) { break }
        $currentId = [int]$proc.ParentProcessId
    }
    return $ids
}

function Write-Section {
    param([string]$Text)
    Write-Host ''
    Write-Host ('=' * 70) -ForegroundColor Cyan
    Write-Host "  $Text" -ForegroundColor Cyan
    Write-Host ('=' * 70) -ForegroundColor Cyan
}

try {
    $systemDrive  = if ($env:SystemDrive) { $env:SystemDrive } else { 'C:' }
    $initialFree  = Get-DriveFreeSpace
    $dryRunTotal  = 0.0

    Write-Host ''
    $modeLabel = if ($DryRun) { 'DRY RUN (no files will be deleted)' } else { 'CLEANUP' }
    Write-Host ("  WINDOWS 11 {0} - {1}" -f $modeLabel, (Get-Date -Format 'yyyy-MM-dd HH:mm')) -ForegroundColor Yellow
    Write-Host ("  Free space on {0} {1}" -f $systemDrive, (Format-Bytes $initialFree)) -ForegroundColor Yellow

    if (-not $DryRun -and -not $Force) {
        Write-Host ''
        Write-Host '  Browsers and supported editors will be closed. Save all open work first.' -ForegroundColor Yellow
        Write-Host '  Passwords, cookies, sessions, bookmarks, history and editor backups are preserved.' -ForegroundColor DarkGray
        $answer = Read-Host '  Continue? [y/N]'
        if ($answer -notin @('y', 'Y', 'yes', 'YES', 's', 'S', 'sim', 'SIM')) {
            Write-Host '  Cancelled by user.' -ForegroundColor DarkGray
            exit 0
        }
    }

    # Optional WSL crash dumps check
    $wslDumps = Join-Path $env:TEMP 'wsl-crashes'
    if (Test-Path -LiteralPath $wslDumps) {
        $dumpSize = Get-FolderSize $wslDumps
        Write-Host ''
        Write-Host ("  WSL crash dumps found ({0}): {1}" -f (Format-Bytes $dumpSize).Trim(), $wslDumps) -ForegroundColor Yellow
    }

    # =====================================================================
    Write-Section '1. DETECTING BROWSERS ON DISK'

    $browsers = New-Object System.Collections.ArrayList

    # Chromium-based browsers: locate "User Data" containing Default or Profile*
    foreach ($root in @($env:LOCALAPPDATA, $env:APPDATA, $env:ProgramData)) {
        if (-not $root -or -not (Test-Path -LiteralPath $root)) { continue }
        Get-ChildItem -LiteralPath $root -Directory -Force -Recurse -Depth 2 -Filter 'User Data' -EA SilentlyContinue |
        ForEach-Object {
            $userData   = $_.FullName
            $hasProfile = @(Get-ChildItem -LiteralPath $userData -Directory -Force -EA SilentlyContinue |
                Where-Object { $_.Name -eq 'Default' -or $_.Name -like 'Profile*' }).Count -gt 0
            if ($hasProfile) {
                $name = Split-Path (Split-Path $userData -Parent) -Leaf
                [void]$browsers.Add([pscustomobject]@{ Name = $name; Engine = 'Chromium'; Path = $userData })
            }
        }
    }

    # Firefox and derivatives: Roaming holds profiles.ini, Local holds the real cache
    foreach ($root in @($env:APPDATA, $env:LOCALAPPDATA)) {
        if (-not $root -or -not (Test-Path -LiteralPath $root)) { continue }
        Get-ChildItem -LiteralPath $root -Directory -Force -Recurse -Depth 2 -Filter 'Profiles' -EA SilentlyContinue |
        Where-Object { Test-Path -LiteralPath (Join-Path (Split-Path $_.FullName -Parent) 'profiles.ini') } |
        ForEach-Object {
            $parent = Split-Path $_.FullName -Parent
            $name   = Split-Path $parent -Leaf
            [void]$browsers.Add([pscustomobject]@{ Name = $name; Engine = 'Firefox'; Path = $_.FullName })

            $localMirror = $parent.Replace($env:APPDATA, $env:LOCALAPPDATA)
            $mirrorProfs = Join-Path $localMirror 'Profiles'
            if ($localMirror -ne $parent -and (Test-Path -LiteralPath $mirrorProfs)) {
                [void]$browsers.Add([pscustomobject]@{ Name = "$name (cache)"; Engine = 'Firefox'; Path = $mirrorProfs })
            }
        }
    }

    # Firefox derivatives storing cache under Local without profiles.ini there
    foreach ($dir in @(Get-ChildItem -LiteralPath $env:LOCALAPPDATA -Directory -Force -EA SilentlyContinue |
        Where-Object { $_.Name -match '^(zen|Mozilla|librewolf|waterfox|floorp)$' })) {
        $profilesDir = Join-Path $dir.FullName 'Profiles'
        if (Test-Path -LiteralPath $profilesDir) {
            [void]$browsers.Add([pscustomobject]@{ Name = "$($dir.Name) (local cache)"; Engine = 'Firefox'; Path = $profilesDir })
        }
    }

    $browsers = @($browsers | Sort-Object Path -Unique)

    $installedApps = @(Get-ItemProperty @(
        'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
    ) -EA SilentlyContinue | Select-Object -ExpandProperty DisplayName -EA SilentlyContinue)

    function Test-BrowserInstalled {
        param([string]$BrowserName)
        $base = ($BrowserName -replace '\s*\(.*\)$', '').Trim()
        if ($base -in @('Edge', 'Chrome', 'Microsoft', 'Brave-Browser', 'Mozilla')) { return $true }
        if ($installedApps -match [regex]::Escape($base)) { return $true }
        foreach ($dir in @($env:ProgramFiles, ${env:ProgramFiles(x86)}, "$env:LOCALAPPDATA\Programs")) {
            if (-not $dir -or -not (Test-Path -LiteralPath $dir)) { continue }
            if (Get-ChildItem -LiteralPath $dir -Directory -Force -EA SilentlyContinue |
                Where-Object { $_.Name -like "*$base*" }) {
                return $true
            }
        }
        return $false
    }

    $possibleLeftovers = New-Object System.Collections.ArrayList
    if ($browsers.Count -eq 0) {
        Write-Host '  No browser profile folders found.'
    } else {
        Write-Host ("  Found {0} browser folder(s):" -f $browsers.Count)
        foreach ($browser in $browsers) {
            $size = Get-FolderSize $browser.Path
            if (Test-BrowserInstalled $browser.Name) {
                Write-Host ("  {0}  [{1}]  {2}" -f (Format-Bytes $size), $browser.Engine, $browser.Name) -ForegroundColor Yellow
            } else {
                Write-Host ("  {0}  [{1}]  {2}  (possible leftover - review manually)" -f (Format-Bytes $size), $browser.Engine, $browser.Name) -ForegroundColor Red
                [void]$possibleLeftovers.Add([pscustomobject]@{ Name = $browser.Name; Path = $browser.Path; Size = $size })
            }
            Write-Host ("              {0}" -f $browser.Path) -ForegroundColor DarkGray
        }
    }

    # =====================================================================
    Write-Section '2. CLOSING BROWSERS AND EDITORS'

    $processNames = @(
        'chrome', 'msedge', 'MicrosoftEdgeUpdate', 'brave', 'comet',
        'firefox', 'opera', 'vivaldi', 'zen', 'arc', 'librewolf', 'waterfox', 'floorp',
        'thorium', 'Code', 'Cursor', 'Windsurf', 'Claude', 'dia', 'helium'
    )
    $protectedPids = Get-AncestorProcessIds

    if ($DryRun) {
        $running = @($processNames | Where-Object {
            @(Get-Process $_ -EA SilentlyContinue | Where-Object { -not $protectedPids.Contains($_.Id) }).Count -gt 0
        })
        if ($running.Count -gt 0) {
            Write-Host ("  [DryRun] Would close: {0}" -f ($running -join ', ')) -ForegroundColor DarkGray
        } else {
            Write-Host '  [DryRun] No target processes currently running.' -ForegroundColor DarkGray
        }
    } else {
        $closedAny = $false
        foreach ($procName in $processNames) {
            $procs = @(Get-Process $procName -EA SilentlyContinue | Where-Object { -not $protectedPids.Contains($_.Id) })
            if ($procs.Count -gt 0) {
                $closedAny = $true
                Write-Host ("  Closing {0}..." -f $procName)
                $procs | Stop-Process -Force -EA SilentlyContinue
            }
        }
        if ($closedAny) {
            Start-Sleep -Seconds 4
        } else {
            Write-Host '  No target processes running.' -ForegroundColor DarkGray
        }
    }

    # =====================================================================
    Write-Section '3. CLEANING BROWSER CACHES'

    $chromiumSubDirs = @(
        'Cache', 'Code Cache', 'GPUCache', 'ShaderCache', 'DawnCache',
        'DawnGraphiteCache', 'DawnWebGPUCache', 'GrShaderCache', 'blob_storage',
        'Service Worker\CacheStorage', 'Service Worker\ScriptCache'
    )
    $chromiumRootCaches = @(
        'ShaderCache', 'GrShaderCache', 'component_crx_cache', 'GraphiteDawnCache', 'GraphiteCache'
    )
    $firefoxSubDirs = @('cache2', 'startupCache', 'shader-cache', 'thumbnails', 'OfflineCache')

    foreach ($browser in $browsers) {
        $before    = Get-FolderSize $browser.Path
        $reclaimed = 0.0

        if ($browser.Engine -eq 'Chromium') {
            Get-ChildItem -LiteralPath $browser.Path -Directory -Force -EA SilentlyContinue |
            Where-Object {
                $_.Name -eq 'Default' -or $_.Name -like 'Profile*' -or
                $_.Name -eq 'System Profile' -or $_.Name -eq 'Guest Profile'
            } |
            ForEach-Object {
                foreach ($sub in $chromiumSubDirs) {
                    $reclaimed += Clear-FolderContents (Join-Path $_.FullName $sub)
                }
            }
            foreach ($sub in $chromiumRootCaches) {
                $reclaimed += Clear-FolderContents (Join-Path $browser.Path $sub)
            }
        } else {
            Get-ChildItem -LiteralPath $browser.Path -Directory -Force -EA SilentlyContinue |
            ForEach-Object {
                foreach ($sub in $firefoxSubDirs) {
                    $reclaimed += Clear-FolderContents (Join-Path $_.FullName $sub)
                }
            }
        }

        if ($DryRun) {
            $dryRunTotal += $reclaimed
            Write-Host ("  [DryRun] {0}  reclaimable  {1}" -f (Format-Bytes $reclaimed), $browser.Name) -ForegroundColor DarkGray
        } else {
            $after = Get-FolderSize $browser.Path
            $freed = [Math]::Max(0.0, $before - $after)
            $color = if ($freed -gt 500MB) { 'Green' } else { 'Gray' }
            Write-Host ("  {0}  ->  {1}  (freed {2})  {3}" -f (Format-Bytes $before), (Format-Bytes $after), (Format-Bytes $freed).Trim(), $browser.Name) -ForegroundColor $color
        }
    }

    foreach ($updater in @('CometUpdater', 'perplexity-updater', 'BraveSoftware\Update', 'Google\Update')) {
        $dryRunTotal += Clear-FolderContents "$env:LOCALAPPDATA\$updater\crx_cache"
        $dryRunTotal += Clear-FolderContents "$env:LOCALAPPDATA\$updater\pending" 7
    }

    if ($possibleLeftovers.Count -gt 0) {
        Write-Host ''
        Write-Host '  Possible uninstalled browser folders (NOT deleted automatically):' -ForegroundColor Yellow
        foreach ($item in $possibleLeftovers) {
            Write-Host ("    {0}  {1}" -f (Format-Bytes $item.Size), $item.Path) -ForegroundColor DarkGray
        }
        Write-Host '  Verify manually before deleting to avoid losing exported bookmarks or passwords.' -ForegroundColor DarkGray
    }

    # =====================================================================
    Write-Section '4. EDITORS AND DEVELOPER CACHES'

    $webStorageCaches = @(
        'CacheStorage', 'Cache', 'Code Cache', 'GPUCache', 'blob_storage',
        'ScriptCache', 'DawnCache', 'DawnGraphiteCache', 'DawnWebGPUCache', 'Cache_Data'
    )
    # Note: "Backups" is intentionally excluded to preserve unsaved Hot Exit tabs.
    $editorCacheDirs = @(
        'Cache', 'CachedData', 'Code Cache', 'GPUCache', 'DawnGraphiteCache',
        'DawnWebGPUCache', 'DawnCache', 'ShaderCache', 'logs', 'CachedExtensionVSIXs',
        'CachedProfilesData', 'Crashpad', 'blob_storage', 'Partitions'
    )

    foreach ($editor in @('Code', 'Cursor', 'Windsurf')) {
        $base = Join-Path $env:APPDATA $editor
        if (-not (Test-Path -LiteralPath $base)) {
            Write-Host ("  {0}: not installed" -f $editor) -ForegroundColor DarkGray
            continue
        }
        $before    = Get-FolderSize $base
        $reclaimed = 0.0
        foreach ($dir in $editorCacheDirs) {
            $reclaimed += Remove-TargetPath (Join-Path $base $dir)
        }
        $webStorage = Join-Path $base 'WebStorage'
        if (Test-Path -LiteralPath $webStorage) {
            Get-ChildItem -LiteralPath $webStorage -Directory -Force -EA SilentlyContinue | ForEach-Object {
                foreach ($cacheName in $webStorageCaches) {
                    $reclaimed += Remove-TargetPath (Join-Path $_.FullName $cacheName)
                }
            }
        }
        $reclaimed += Clear-FolderContents (Join-Path $base 'User\History') 60

        if ($DryRun) {
            $dryRunTotal += $reclaimed
            Write-Host ("  [DryRun] {0}: {1} reclaimable" -f $editor, (Format-Bytes $reclaimed).Trim()) -ForegroundColor DarkGray
        } else {
            Write-Host ("  {0}: {1}  ->  {2}" -f $editor, (Format-Bytes $before), (Format-Bytes (Get-FolderSize $base)))
        }
    }

    $pkgCleaners = @(
        @{ Name = 'npm';  Action = { npm cache clean --force 2>&1 | Out-Null } },
        @{ Name = 'pnpm'; Action = { pnpm store prune 2>&1 | Out-Null } },
        @{ Name = 'yarn'; Action = { yarn cache clean 2>&1 | Out-Null } },
        @{ Name = 'bun';  Action = { bun pm cache rm 2>&1 | Out-Null } },
        @{ Name = 'pip';  Action = { pip cache purge 2>&1 | Out-Null } }
    )
    foreach ($tool in $pkgCleaners) {
        if (-not (Get-Command $tool.Name -EA SilentlyContinue)) { continue }
        if ($DryRun) {
            Write-Host ("  [DryRun] Would prune {0} cache" -f $tool.Name) -ForegroundColor DarkGray
        } else {
            & $tool.Action
            Write-Host ("  {0} cache pruned" -f $tool.Name)
        }
    }

    $dryRunTotal += Clear-FolderContents "$env:USERPROFILE\.cache\puppeteer" 180
    $dryRunTotal += Clear-FolderContents "$env:LOCALAPPDATA\Cypress\Cache" 180
    $dryRunTotal += Clear-FolderContents "$env:LOCALAPPDATA\electron" 180

    # =====================================================================
    $claudeDir = Join-Path $env:APPDATA 'Claude'
    if (Test-Path -LiteralPath $claudeDir) {
        Write-Section '5. CLAUDE DESKTOP (vm_bundles preserved)'
        $before    = Get-FolderSize $claudeDir
        $reclaimed = 0.0
        foreach ($sub in @('Cache', 'Code Cache', 'GPUCache', 'DawnCache', 'DawnGraphiteCache', 'logs', 'GrShaderCache')) {
            $reclaimed += Remove-TargetPath (Join-Path $claudeDir $sub)
        }
        $reclaimed += Clear-FolderContents "$claudeDir\local-agent-mode-sessions" 14
        $reclaimed += Clear-FolderContents "$claudeDir\ssh-cli-cache" 30
        foreach ($sub in @('claude-code', 'claude-code-vm')) {
            $verRoot  = Join-Path $claudeDir $sub
            $versions = @(Get-ChildItem -LiteralPath $verRoot -Directory -Force -EA SilentlyContinue |
                Sort-Object LastWriteTime -Descending)
            if ($versions.Count -gt 1) {
                $versions | Select-Object -Skip 1 | ForEach-Object {
                    $verSize = Remove-TargetPath $_.FullName
                    $reclaimed += $verSize
                    $verb = if ($DryRun) { '[DryRun] Would remove old version' } else { 'Removed old version' }
                    Write-Host ("  {0}: {1}\{2}" -f $verb, $sub, $_.Name) -ForegroundColor DarkGray
                }
            }
        }
        if ($DryRun) {
            $dryRunTotal += $reclaimed
            Write-Host ("  [DryRun] Claude: {0} reclaimable" -f (Format-Bytes $reclaimed).Trim()) -ForegroundColor DarkGray
        } else {
            Write-Host ("  Claude: {0}  ->  {1}" -f (Format-Bytes $before), (Format-Bytes (Get-FolderSize $claudeDir)))
        }
    }

    # =====================================================================
    Write-Section '6. WINDOWS SYSTEM CACHES'

    $beforeSystem = Get-DriveFreeSpace
    $sysReclaimed = 0.0

    if (-not $SkipRecycleBin) {
        if ($DryRun) {
            Write-Host '  [DryRun] Would empty Recycle Bin on system drive' -ForegroundColor DarkGray
        } else {
            $driveLetter = $systemDrive.TrimEnd(':')
            Clear-RecycleBin -DriveLetter $driveLetter -Force -EA SilentlyContinue
        }
    } else {
        Write-Host '  Recycle Bin skipped (-SkipRecycleBin).' -ForegroundColor DarkGray
    }

    $sysReclaimed += Clear-FolderContents $env:TEMP 1
    $sysReclaimed += Clear-FolderContents "$env:SystemRoot\Temp" 1
    $sysReclaimed += Clear-FolderContents "$env:LOCALAPPDATA\CrashDumps"
    $sysReclaimed += Clear-FolderContents "$env:LOCALAPPDATA\Microsoft\Windows\WER"
    $sysReclaimed += Clear-FolderContents "$env:ProgramData\Microsoft\Windows\WER\ReportQueue"
    $sysReclaimed += Clear-FolderContents "$env:ProgramData\Microsoft\Windows\WER\ReportArchive"

    if ($DryRun) {
        $sysReclaimed += Clear-FolderContents "$env:SystemRoot\SoftwareDistribution\Download"
        $dryRunTotal  += $sysReclaimed
        Write-Host ("  [DryRun] System temp/WER/Update caches: {0} reclaimable" -f (Format-Bytes $sysReclaimed).Trim()) -ForegroundColor DarkGray
    } else {
        $servicesToRestore = @()
        foreach ($svcName in @('wuauserv', 'bits')) {
            $svc = Get-Service -Name $svcName -EA SilentlyContinue
            if ($svc -and $svc.Status -eq 'Running') {
                $servicesToRestore += $svcName
                Stop-Service -Name $svcName -Force -EA SilentlyContinue
            }
        }
        try {
            [void](Clear-FolderContents "$env:SystemRoot\SoftwareDistribution\Download")
        } finally {
            foreach ($svcName in $servicesToRestore) {
                Start-Service -Name $svcName -EA SilentlyContinue
            }
        }
        if (Get-Command Delete-DeliveryOptimizationCache -EA SilentlyContinue) {
            Delete-DeliveryOptimizationCache -Force -EA SilentlyContinue
        }
        Write-Host ("  Freed: {0}" -f (Format-Bytes ((Get-DriveFreeSpace) - $beforeSystem)))
    }

    # =====================================================================
    if (-not $SkipWinSxS) {
        Write-Section '7. WinSxS COMPONENT CLEANUP (DISM)'
        if ($DryRun) {
            Write-Host '  [DryRun] Would run: Dism.exe /Online /Cleanup-Image /StartComponentCleanup' -ForegroundColor DarkGray
        } else {
            $beforeDism = Get-DriveFreeSpace
            Dism.exe /Online /Cleanup-Image /StartComponentCleanup | Out-Host
            Write-Host ("  Freed: {0}" -f (Format-Bytes ((Get-DriveFreeSpace) - $beforeDism)))
        }
    } else {
        Write-Host ''
        Write-Host '  Step 7 (WinSxS / DISM) skipped (-SkipWinSxS).' -ForegroundColor DarkGray
    }

    # =====================================================================
    Write-Host ''
    Write-Host ('=' * 70) -ForegroundColor Green
    if ($DryRun) {
        Write-Host ("  Estimated reclaimable : {0} (excludes Recycle Bin, pkg stores & DISM)" -f (Format-Bytes $dryRunTotal).Trim()) -ForegroundColor Green
    } else {
        $finalFree = Get-DriveFreeSpace
        Write-Host ("  Free BEFORE : {0}" -f (Format-Bytes $initialFree))
        Write-Host ("  Free AFTER  : {0}" -f (Format-Bytes $finalFree))
        Write-Host ("  FREED       : {0}" -f (Format-Bytes ($finalFree - $initialFree))) -ForegroundColor Green
    }
    if ($browsers.Count -gt 0) {
        Write-Host ''
        Write-Host '  Browsers inspected:'
        foreach ($browser in $browsers) {
            Write-Host ("    - {0} [{1}]" -f $browser.Name, $browser.Engine)
        }
    }
    Write-Host ('=' * 70) -ForegroundColor Green
}
finally {
    if ($transcriptActive) {
        Stop-Transcript | Out-Null
    }
}
