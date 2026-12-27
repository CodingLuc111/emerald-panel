[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$tool = Join-Path (Split-Path $here -Parent) 'cardkit.ps1'
$fixtures = Join-Path $here 'fixtures'
$work = Join-Path $here ('_run_' + (Get-Date -Format 'HHmmss'))
New-Item -ItemType Directory -Force -Path $work | Out-Null

$script:fails = 0
function Check([string]$Name, $Actual, $Expected) {
    if ("$Actual" -eq "$Expected") {
        Write-Host ("  OK   {0}" -f $Name) -ForegroundColor Green
    } else {
        Write-Host ("  FAIL {0}: erwartet '{1}', war '{2}'" -f $Name, $Expected, $Actual) -ForegroundColor Red
        $script:fails++
    }
}

function RunTool([string[]]$Extra) {
    $out = Join-Path $work ('out' + [guid]::NewGuid().ToString('N').Substring(0, 6))
    $args = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $tool, '-Path', $fixtures, '-Out', $out, '-NoBin') + $Extra
    $null = & powershell @args 2>&1
    return $out
}

function Read-Out($dir, $name) {
    $f = Join-Path $dir $name
    if (-not (Test-Path -LiteralPath $f)) { return @() }
    return @(Get-Content -LiteralPath $f)
}

Write-Host 'Selftest cardkit' -ForegroundColor Cyan

# --- Lauf 1: Standardfilter -------------------------------------------------
$o1 = RunTool @()
$kept = Read-Out $o1 'verwendet.txt'
$rej = Read-Out $o1 'aussortiert.txt'
$top = Read-Out $o1 'top.txt'
$csv = Read-Out $o1 'karten.csv'

Check 'verwendet = 5' $kept.Count 5
Check 'aussortiert = 4' $rej.Count 4
Check 'davon luhn' (@($rej | Where-Object { $_ -like '*|luhn|*' }).Count) 1
Check 'davon abgelaufen' (@($rej | Where-Object { $_ -like '*|abgelaufen|*' }).Count) 1
Check 'davon kein cvc' (@($rej | Where-Object { $_ -like '*|kein cvc|*' }).Count) 1
Check 'davon redacted' (@($rej | Where-Object { $_ -like '*|redacted|*' }).Count) 1
Check 'keine redacted Nummer in verwendeter Liste' (@($kept | Where-Object { $_ -like '41111111|*' }).Count) 0
Check 'Top = 5' $top.Count 5
Check 'Top beginnt mit Multi-Rechner-Karte' ($top[0].Split('|')[0]) '4111111111111111'
Check 'Dublette zusammengefuehrt (3 Rechner)' (@($csv | Where-Object { $_ -like '*4111111111111111*' -and $_ -match ';"3";' }).Count) 1
Check 'CSV Kopf mit Semikolon' (($csv[0] -split ';').Count -ge 10) $true
Check 'CSV Zeilen = 6' $csv.Count 6

# --- Namens- und Formatpruefung --------------------------------------------
Check 'Pipe-Format Name' (@($kept | Where-Object { $_ -like '5299998888777665|*|Second Person|*' }).Count) 1
Check 'Doppelpunkt-Format Name' (@($kept | Where-Object { $_ -like '4532013952807115|*|BETTINA MUSTER|*' }).Count) 1
Check 'JSON Name unveraendert' (@($kept | Where-Object { $_ -like '4111111111111111|*|JOHN DOE|*' }).Count) 1
Check 'Amex 15-stellig erkannt' (@($kept | Where-Object { $_ -like '378282246310005|*|1234|*' }).Count) 1

# --- Lauf 2: Filter aufgeweicht --------------------------------------------
$o2 = RunTool @('-IncludeNoCvc', '-IncludeExpired', '-IncludePrepaid')
Check 'weiche Filter: verwendet = 7' (Read-Out $o2 'verwendet.txt').Count 7
Check 'weiche Filter: aussortiert = 2' (Read-Out $o2 'aussortiert.txt').Count 2

# --- Lauf 3: Top-Begrenzung ------------------------------------------------
$o3 = RunTool @('-Top', '2')
Check 'Top 2 -> 2 Zeilen' (Read-Out $o3 'top.txt').Count 2
Check 'verwendet bleibt vollstaendig' (Read-Out $o3 'verwendet.txt').Count 5

# --- Lauf 4: leeres Verzeichnis --------------------------------------------
$leer = Join-Path $work 'leer'
New-Item -ItemType Directory -Force -Path $leer | Out-Null
$outLeer = Join-Path $work 'outleer'
$null = & powershell -NoProfile -ExecutionPolicy Bypass -File $tool -Path $leer -Out $outLeer -NoBin 2>&1
Check 'leerer Ordner: verwendete Datei existiert' (Test-Path -LiteralPath (Join-Path $outLeer 'verwendet.txt')) $true

# --- Bericht und JSON ------------------------------------------------------
Check 'bericht.md vorhanden' (Test-Path -LiteralPath (Join-Path $o1 'bericht.md')) $true
Check 'karten.json vorhanden' (Test-Path -LiteralPath (Join-Path $o1 'karten.json')) $true
$json = (Get-Content -LiteralPath (Join-Path $o1 'karten.json') -Raw | ConvertFrom-Json)
Check 'JSON parsebar' ($json.Count) 5

# --- IBANs -----------------------------------------------------------------
$ibans = Read-Out $o1 'ibans.txt'
Check 'IBAN erkannt' $ibans.Count 1
Check 'IBAN Inhalt' ($ibans[0] -match '^[A-Z]{2}\d{2}[A-Z0-9]{10,30}\|Hauptkonto\|m7$') $true
Check 'Platzhalter-IBAN ignoriert' (@($ibans | Where-Object { $_ -like '*abc123*' }).Count) 0

Write-Host ''
if ($script:fails -eq 0) {
    Write-Host 'Alle Tests bestanden.' -ForegroundColor Green
    Remove-Item -LiteralPath $work -Recurse -Force
    exit 0
}
Write-Host "$($script:fails) Test(s) fehlgeschlagen. Lauf bleibt: $work" -ForegroundColor Red
exit 1


