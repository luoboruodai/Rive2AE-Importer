[CmdletBinding()]
param(
    [string]$Destination = (Join-Path $env:APPDATA 'Adobe\CEP\extensions\com.moonshot.rive-ae-importer'),
    [switch]$EnableDebug,
    [switch]$NoPrompt,
    [ValidateSet('11', '12')][string]$CsxsVersion = '12'
)
$ErrorActionPreference = 'Stop'
$source = Join-Path $PSScriptRoot 'extension\com.moonshot.rive-ae-importer'
if (!(Test-Path (Join-Path $source 'CSXS\manifest.xml')) -or !(Test-Path (Join-Path $source 'vendor\rive.wasm'))) {
    throw 'Extract the complete ZIP before running this installer.'
}
foreach ($line in Get-Content -LiteralPath (Join-Path $PSScriptRoot 'PAYLOAD-SHA256SUMS') -Encoding ASCII) {
    if ($line -notmatch '^([0-9a-f]{64})  (extension/[^\\]+)$' -or $Matches[2].Contains('..')) {
        throw 'Invalid extension checksum manifest.'
    }
    $expectedHash = $Matches[1]
    $payloadPath = Join-Path $PSScriptRoot $Matches[2]
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
        $stream = [System.IO.File]::OpenRead($payloadPath)
        try { $hash = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '').ToLowerInvariant() }
        finally { $stream.Dispose() }
    } finally { $sha.Dispose() }
    if ($hash -ne $expectedHash) {
        throw 'Extension checksum verification failed. Download and extract the package again.'
    }
}
if ((Split-Path -Leaf $Destination) -ne 'com.moonshot.rive-ae-importer') {
    throw 'Destination must end with com.moonshot.rive-ae-importer.'
}
$destinationParent = Split-Path -Parent $Destination
if ([string]::IsNullOrWhiteSpace($destinationParent)) { throw 'Destination must include a parent directory.' }
$backupRoot = Join-Path $env:APPDATA 'Rive2AE Importer\backups'
if ($PSBoundParameters.ContainsKey('Destination')) {
    $backupRoot = Join-Path $destinationParent 'Rive2AE-backups'
}
if (!$NoPrompt -and !$EnableDebug) {
    Write-Host 'This release is an unsigned Adobe CEP extension.'
    Write-Host "Enable unsigned CEP extensions for your user (CSXS $CsxsVersion)?"
    $answer = Read-Host 'This preference also permits other unsigned CEP extensions. [y/N]'
    $EnableDebug = $answer -match '^(y|yes)$'
}
New-Item -ItemType Directory -Path $destinationParent -Force | Out-Null
$stage = Join-Path $destinationParent ('.rive2ae-stage.' + [Guid]::NewGuid().ToString('N'))
$backup = $null
try {
    New-Item -ItemType Directory -Path $stage | Out-Null
    Get-ChildItem -LiteralPath $source -Force | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Destination $stage -Recurse -Force
    }
} catch {
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
    throw
}
try {
    if (Test-Path -LiteralPath $Destination) {
        New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
        $backup = Join-Path $backupRoot ('extension-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N'))
        Move-Item -LiteralPath $Destination -Destination $backup
    }
    try {
        Move-Item -LiteralPath $stage -Destination $Destination
    } catch {
        if ($backup) { Move-Item -LiteralPath $backup -Destination $Destination }
        throw
    }
} finally {
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
}
if ($EnableDebug) {
    New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
    $registry = "HKCU:\Software\Adobe\CSXS.$CsxsVersion"
    $preferenceBackup = Join-Path $backupRoot ('CSXS-' + $CsxsVersion + '-' + [Guid]::NewGuid().ToString('N') + '.reg')
    if (Test-Path $registry) {
        & reg.exe export "HKCU\Software\Adobe\CSXS.$CsxsVersion" $preferenceBackup /y | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'Could not back up CEP preferences.' }
        Write-Host "CEP preference backup: $preferenceBackup"
    }
    New-Item -Path $registry -Force | Out-Null
    New-ItemProperty -Path $registry -Name PlayerDebugMode -PropertyType String -Value '1' -Force | Out-Null
}
Write-Host "Installed Rive2AE Importer to $Destination"
if ($backup) { Write-Host "Previous extension backup: $backup" }
if (!$EnableDebug) { Write-Host 'Unsigned CEP loading is unchanged. See INSTALL.en.md or INSTALL.zh-CN.md to enable it.' }
Write-Host 'Restart After Effects, then open Window > Extensions > Rive Importer.'
if (!$NoPrompt) { Read-Host 'Press Return to close' | Out-Null }
