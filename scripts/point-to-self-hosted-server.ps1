<#
.SYNOPSIS
    Point an already-deployed Windows RustDesk install at a self-hosted
    rendezvous/relay server, without visiting the machine.

    Run this once on the remote PC over any session path that still works
    (a direct-IP session, LAN/VPN, or any other remote-access tool you
    already have on the box). New installs from the baked-in build do not
    need this script.

.EXAMPLE
    .\point-to-self-hosted-server.ps1 `
        -Server "hbbs.example.com:21116" `
        -Api    "http://hbbs.example.com:21114" `
        -Key    "<contents of id_ed25519.pub on the server>"

.EXAMPLE
    # Also re-apply this fork's hidden-host options at the same time:
    .\point-to-self-hosted-server.ps1 -Server "...:21116" -Api "http://...:21114" -Key "..." -HideUi
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Server,
    [Parameter(Mandatory = $true)][string]$Api,
    [Parameter(Mandatory = $true)][string]$Key,
    [switch]$HideUi,
    [switch]$EnableDirectIp
)

$ErrorActionPreference = 'Stop'

$options = [ordered]@{
    'custom-rendezvous-server' = $Server
    'api-server'               = $Api
    'key'                      = $Key
}
if ($HideUi) {
    $options['verification-method'] = 'use-permanent-password'
    $options['approve-mode']        = 'password'
    $options['allow-hide-cm']       = 'Y'
    $options['hide-tray']           = 'Y'
}
if ($EnableDirectIp) {
    # Rescue path that needs no rendezvous server at all: the host can
    # always be reached at <its IP>:21118 (LAN, VPN/Tailscale, or a
    # forwarded port), so a future server/account problem can never
    # strand the machine again.
    $options['direct-server'] = 'Y'
}

# The Windows service runs as SYSTEM, so its config lives under the system
# profile; the interactive user's config is the second candidate.
$candidates = @(
    "$env:SystemRoot\System32\config\systemprofile\AppData\Roaming\RustDesk\config\RustDesk2.toml"
    "$env:APPDATA\RustDesk\config\RustDesk2.toml"
) | Where-Object { $_ -and (Test-Path $_) }

if (-not $candidates) {
    throw "No RustDesk2.toml found in any of the usual locations."
}

# Stop the service first so it cannot overwrite the file on shutdown.
$service = Get-Service -Name RustDesk -ErrorAction SilentlyContinue
if ($service -and $service.Status -eq 'Running') {
    Stop-Service -Name RustDesk -Force
    Write-Host "Stopped RustDesk service."
}

foreach ($path in $candidates) {
    Copy-Item $path "$path.bak-$(Get-Date -Format yyyyMMddHHmmss)"
    $text = Get-Content $path -Raw

    if ($text -notmatch '(?m)^\[options\]') {
        $text += "`n[options]`n"
    }
    foreach ($entry in $options.GetEnumerator()) {
        $name = [regex]::Escape($entry.Key)
        $line = "$($entry.Key) = '$($entry.Value)'"
        if ($text -match "(?m)^$name\s*=.*$") {
            $text = $text -replace "(?m)^$name\s*=.*$", $line
        } else {
            $text = $text -replace '(?m)^\[options\]\s*$', "[options]`n$line"
        }
    }
    Set-Content -Path $path -Value $text -NoNewline
    Write-Host "Updated $path (backup saved alongside it)."
}

if ($service) {
    Start-Service -Name RustDesk
    Write-Host "Restarted RustDesk service. It will now register on $Server."
} else {
    Write-Warning "No RustDesk service found; restart the RustDesk app manually."
}
