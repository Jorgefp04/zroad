# Load from the PowerShell profile to use the project's Kanvas CLI.
function global:kanvas {
    $kanvasFolder = (Get-Location).Path
    while ($kanvasFolder) {
        $kanvasCli = Join-Path $kanvasFolder '.agents\skills\kanvas\kanvas.py'
        if (Test-Path -LiteralPath $kanvasCli) {
            python $kanvasCli @args
            return
        }
        $kanvasParent = Split-Path -Parent $kanvasFolder
        if ($kanvasParent -eq $kanvasFolder) { break }
        $kanvasFolder = $kanvasParent
    }
    & (Get-Command kanvas.exe -CommandType Application).Source @args
}
