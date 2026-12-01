$ErrorActionPreference = 'Stop'
$kanvasShell = Join-Path $PSScriptRoot 'kanvas_shell.ps1'
$kanvasProfileLine = ". '" + $kanvasShell.Replace("'", "''") + "'"
$kanvasProfileDir = Split-Path -Parent $PROFILE
New-Item -ItemType Directory -Force -Path $kanvasProfileDir | Out-Null
if (!(Test-Path -LiteralPath $PROFILE) -or
    !(Select-String -LiteralPath $PROFILE -SimpleMatch $kanvasProfileLine -Quiet)) {
    Add-Content -LiteralPath $PROFILE -Value ("`n" + $kanvasProfileLine) -Encoding utf8
}
. $kanvasShell
Write-Host 'Kanvas configurado. Puedes ejecutar kanvas serve en el proyecto.'
