<#
.SYNOPSIS
    Sortiert Karten-Dumps aus Browser-Exporten aus.

.DESCRIPTION
    Liest einen Ordner (oder eine einzelne Datei) mit Karten-Dumps, entdoppelt,
    prueft Luhn + Ablaufdatum, reichert BINs mit Land/Bank/Kartentyp an und
    bewertet jede Karte. Ergebnis: fertige Listen, CSV/JSON und ein Bericht.

.PARAMETER Path
    Quellordner. Wird rekursiv gelesen. Pflicht.

.PARAMETER Out
    Zielordner. Standard: <Path>\_cardkit_<Zeitstempel>

.PARAMETER Top
    Wieviele Karten in top.txt. Standard 50.

.PARAMETER MinMonthsLeft
    Mindest-Restlaufzeit in Monaten. Standard 1 (diese Monatskarte zaehlt noch).

.PARAMETER NoBin
    Keine BIN-Abfrage, nur lokaler Cache.

.PARAMETER MaxBinLookups
    Obergrenze fuer neue BIN-Abfragen. Standard 0 = unbegrenzt.

.PARAMETER IncludePrepaid
    Prepaid-Karten mit in die Listen.

.PARAMETER IncludeNoCvc
    Karten ohne CVC mit in die Listen.

.PARAMETER IncludeExpired
    Abgelaufene Karten mit in die Listen.

.EXAMPLE
    .\cardkit.ps1 -Path .\dump

.EXAMPLE
    .\cardkit.ps1 -Path .\dump -NoBin -Top 20
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$Path,

    [string]$Out,
    [int]$Top = 50,
    [int]$MinMonthsLeft = 1,
    [switch]$NoBin,
    [int]$MaxBinLookups = 0,
    [switch]$IncludePrepaid,
    [switch]$IncludeNoCvc,
    [switch]$IncludeExpired
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$script:ToolRoot = $PSScriptRoot
$script:CacheFile = Join-Path $ToolRoot 'cache\bins.json'
$script:CacheMaxAgeDays = 60
$script:BinLookups = 0

$Tier1 = @('US','GB','DE','FR','CA','AU','NL','CH','SE','NO','DK','AT','BE','IE','IT','ES','FI','NZ','LU')
$Brands = @('VISA','MASTERCARD','AMEX','DISCOVER','DINERS','JCB','UNIONPAY','MAESTRO','UNBEKANNT')

# ---------------------------------------------------------------- Hilfsfunktionen

function Write-Step([string]$Text) { Write-Host "  $Text" -ForegroundColor DarkGray }
function Write-Head([string]$Text) { Write-Host ''; Write-Host $Text -ForegroundColor Cyan }

function Get-Digits([string]$s) { ($s -replace '[^0-9]', '') }

function Test-Luhn([string]$n) {
    if ($n.Length -lt 12) { return $false }
    $sum = 0; $alt = $false
    for ($i = $n.Length - 1; $i -ge 0; $i--) {
        $d = [int]::Parse($n[$i])
        if ($alt) { $d *= 2; if ($d -gt 9) { $d -= 9 } }
        $sum += $d
        $alt = -not $alt
    }
    return ($sum % 10 -eq 0)
}

function Get-Brand([string]$n) {
    if ($n -match '^4') { return 'VISA' }
    if ($n -match '^(5[1-5]|2[2-7])') { return 'MASTERCARD' }
    if ($n -match '^3[47]') { return 'AMEX' }
    if ($n -match '^(6011|65|64[4-9])') { return 'DISCOVER' }
    if ($n -match '^3(0[0-5]|[68]|9)') { return 'DINERS' }
    if ($n -match '^35') { return 'JCB' }
    if ($n -match '^62') { return 'UNIONPAY' }
    if ($n -match '^(50|5[6-9]|6[0-9])') { return 'MAESTRO' }
    return 'UNBEKANNT'
}

function Get-Expiry([string]$month, [string]$year) {
    $mm = 0; $yy = 0
    if (-not [int]::TryParse((Get-Digits $month), [ref]$mm)) { return $null }
    if (-not [int]::TryParse((Get-Digits $year), [ref]$yy)) { return $null }
    if ($yy -lt 100) { $yy += 2000 }
    if ($mm -lt 1 -or $mm -gt 12) { return $null }
    if ($yy -lt 1990 -or $yy -gt 2100) { return $null }
    return [datetime]::new($yy, $mm, 1).AddMonths(1).AddDays(-1)
}

function Get-NameFromJson($obj) {
    foreach ($key in 'name', 'cardholder', 'holder', 'card_holder') {
        if ($obj.PSObject.Properties[$key] -and $obj.$key) { return ([string]$obj.$key) }
    }
    return ''
}

function Get-NormalizedName([string]$s) {
    if (-not $s) { return '' }
    $clean = ($s -replace '[\r\n\t]+', ' ') -replace '\s{2,}', ' '
    $clean = $clean.Trim(' ', '"', "'", '|', ';', ',', ':')
    if ($clean -match '^[0-9\s]+$') { return '' }
    if ($clean.Length -gt 60) { $clean = $clean.Substring(0, 60) }
    return $clean
}

function Test-NamePlausible([string]$name) {
    if (-not $name) { return $false }
    if ($name -match '[0-9]') { return $false }
    if (($name -replace '[^\p{L}]', '').Length -lt 4) { return $false }
    return $true
}

function Get-NameScore([string]$name) {
    if (-not (Test-NamePlausible $name)) { if ($name) { return 4 } else { return 0 } }
    if ($name.Trim() -match '\S+\s+\S+') { return 20 }
    return 8
}

# ---------------------------------------------------------------- Parser

function New-Record {
    param($Number, $Month, $Year, $Cvc, $Name, $Source, $Machine, $Format)
    [pscustomobject]@{
        Raw = $Number; Number = ''; Month = $Month; Year = $Year; Cvc = $Cvc
        Name = (Get-NormalizedName $Name); Source = $Source; Machine = $Machine
        Format = $Format; Redacted = $false; ParseNote = ''
    }
}

function ConvertFrom-JsonCards([string]$raw, [string]$file, [string]$machine) {
    $data = $null
    try { $data = $raw | ConvertFrom-Json } catch { return @() }
    $items = @()
    if ($data -is [array]) { $items = $data } elseif ($data) { $items = @($data) }
    $out = @()
    foreach ($o in $items) {
        if (-not $o) { continue }
        $num = $null
        foreach ($key in 'number', 'card_number', 'cardnumber', 'pan', 'karte') {
            if ($o.PSObject.Properties[$key] -and $o.$key) { $num = [string]$o.$key; break }
        }
        if (-not $num) { continue }
        $mm = $null; $yy = $null; $cvv = ''
        foreach ($key in 'month', 'mm', 'exp_month', 'expiry_month') {
            if ($o.PSObject.Properties[$key] -and $null -ne $o.$key) { $mm = [string]$o.$key; break }
        }
        foreach ($key in 'year', 'yy', 'yyyy', 'exp_year', 'expiry_year') {
            if ($o.PSObject.Properties[$key] -and $null -ne $o.$key) { $yy = [string]$o.$key; break }
        }
        foreach ($key in 'cvc', 'cvv', 'cvv2', 'cvc2') {
            if ($o.PSObject.Properties[$key] -and $o.$key) { $cvv = (Get-Digits ([string]$o.$key)); break }
        }
        $out += New-Record $num $mm $yy $cvv (Get-NameFromJson $o) $file $machine 'json'
    }
    return $out
}

function ConvertFrom-LineCards([string]$raw, [string]$file, [string]$machine) {
    $out = @()
    $lineNo = 0
    foreach ($line in ($raw -split "`r?`n")) {
        $lineNo++
        if (-not $line.Trim()) { continue }
        if ($line.Trim() -match '^[\[\]\{\},]?$') { continue }

        $m = [regex]::Match($line, '(?<![0-9])([0-9][0-9 \-]{11,25}[0-9])(?![0-9])')
        $masked = $false
        if (-not $m.Success) {
            $m = [regex]::Match($line, '(?<![0-9])([0-9][0-9 \-*xX\.]{9,30}[0-9])(?![0-9])')
            $masked = $true
        }
        if (-not $m.Success) { continue }
        $num = Get-Digits $m.Groups[1].Value
        if ($masked) { if ($num.Length -lt 8) { continue } }
        elseif ($num.Length -lt 13 -or $num.Length -gt 19) { continue }

        $rest = $line.Remove($m.Index, $m.Length)
        $mm = $null; $yy = $null; $cvv = ''
        $dm = [regex]::Match($rest, '(?<!\d)(0?[1-9]|1[0-2])\s*[/\-\.\|;:]\s*((?:19|20)?\d{2})(?!\d)')
        if ($dm.Success) {
            $mm = $dm.Groups[1].Value
            $yy = $dm.Groups[2].Value
            $rest = $rest.Remove($dm.Index, $dm.Length)
        } else {
            $dm2 = [regex]::Match($rest, '(?<!\d)(0[1-9]|1[0-2])[\/\-\.\|;:]?((?:19|20)?\d{2})(?!\d)')
            if ($dm2.Success) {
                $mm = $dm2.Groups[1].Value
                $yy = $dm2.Groups[2].Value
                $rest = $rest.Remove($dm2.Index, $dm2.Length)
            }
        }
        $cm = [regex]::Match($rest, '(?<![\d])(\d{3,4})(?![\d])')
        if ($cm.Success) {
            $cvv = $cm.Groups[1].Value
            $rest = $rest.Remove($cm.Index, $cm.Length)
        }
        $rec = New-Record $num $mm $yy $cvv $rest $file $machine 'line'
        if ($rec.Number -eq '') { $rec.ParseNote = "Zeile $lineNo" }
        $out += $rec
    }
    return $out
}

function Read-CardFile([string]$file) {
    $raw = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)
    if (-not $raw -or $raw.Trim().Length -lt 2) { return @() }
    $machine = Split-Path (Split-Path (Split-Path $file -Parent) -Parent) -Leaf
    if ($raw.TrimStart().StartsWith('[') -or $raw.TrimStart().StartsWith('{')) {
        $recs = @(ConvertFrom-JsonCards $raw $file $machine)
        if ($recs.Count -gt 0) { return $recs }
    }
    return @(ConvertFrom-LineCards $raw $file $machine)
}

function Add-Record([hashtable]$Map, $rec) {
    $digits = Get-Digits $rec.Raw
    $rec.Redacted = ($digits.Length -lt 13)
    $rec.Number = $digits
    if ($rec.Redacted) { $key = 'R:' + $digits } else { $key = $digits }
    if ($Map.ContainsKey($key)) {
        $existing = $Map[$key]
        [void]$existing.Machines.Add($rec.Machine)
        if (-not $existing.Cvc -and $rec.Cvc) { $existing.Cvc = $rec.Cvc }
        if (-not $existing.Name -and $rec.Name) { $existing.Name = $rec.Name }
        $expNew = Get-Expiry $rec.Month $rec.Year
        if ($expNew -and (-not $existing.Exp -or $expNew -gt $existing.Exp)) {
            $existing.Exp = $expNew
            $existing.Month = $rec.Month
            $existing.Year = $rec.Year
        }
        return
    }
    $Map[$key] = [pscustomobject]@{
        Number = $rec.Number; Raw = $rec.Raw; Redacted = $rec.Redacted
        Month = $rec.Month; Year = $rec.Year; Cvc = $rec.Cvc; Name = $rec.Name
        Exp = (Get-Expiry $rec.Month $rec.Year)
        Brand = (Get-Brand $digits)
        Source = $rec.Source; Format = $rec.Format
        Machines = (New-Object 'System.Collections.Generic.HashSet[string]')
        Luhn = $(if ($rec.Redacted) { $false } else { Test-Luhn $rec.Number })
        Country = ''; Bank = ''; Level = ''; Type = ''
        Score = 0; Reasons = @(); Keep = $false; Reject = ''
        BinLookedUp = $false
    }
    [void]$Map[$key].Machines.Add($rec.Machine)
}

# ---------------------------------------------------------------- BIN

function Get-BinCache {
    if (-not (Test-Path -LiteralPath $script:CacheFile)) { return @{} }
    try {
        $json = Get-Content -LiteralPath $script:CacheFile -Raw -Encoding UTF8 | ConvertFrom-Json
    } catch { return @{} }
    $h = @{}
    foreach ($p in $json.PSObject.Properties) { $h[$p.Name] = $p.Value }
    return $h
}

function Save-BinCache([hashtable]$Cache) {
    $dir = Split-Path $script:CacheFile -Parent
    if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    $ordered = [ordered]@{}
    foreach ($k in ($Cache.Keys | Sort-Object)) { $ordered[$k] = $Cache[$k] }
    $ordered | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $script:CacheFile -Encoding UTF8
}

function Get-BinInfo([string]$Number, [hashtable]$Cache) {
    if ($NoBin -and -not $Cache.ContainsKey($Number.Substring(0, 8))) { return $null }
    $key = $Number.Substring(0, [Math]::Min(8, $Number.Length))
    if ($Cache.ContainsKey($key)) {
        $entry = $Cache[$key]
        $age = ((Get-Date) - [datetime]$entry.ts).TotalDays
        if ($age -lt $script:CacheMaxAgeDays -or $NoBin) { return $entry.data }
    }
    if ($NoBin) { return $null }
    if ($MaxBinLookups -gt 0 -and $script:BinLookups -ge $MaxBinLookups) { return $null }

    $bins = @($key)
    if ($Number.Length -ge 6 -and $key.Length -gt 6) { $bins += $Number.Substring(0, 6) }
    foreach ($bin in $bins) {
        for ($try = 0; $try -lt 3; $try++) {
            try {
                $r = Invoke-RestMethod -Uri "https://bins.antipublic.cc/bins/$bin" -TimeoutSec 12
                $script:BinLookups++
                $data = [pscustomobject]@{
                    country = [string]$r.country; bank = [string]$r.bank
                    level = [string]$r.level; type = [string]$r.type
                }
                $Cache[$key] = [pscustomobject]@{ ts = (Get-Date).ToString('o'); data = $data }
                Start-Sleep -Milliseconds 120
                return $data
            } catch {
                if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -ne 404) {
                    Start-Sleep -Milliseconds 450
                } else { break }
            }
        }
    }
    $Cache[$key] = [pscustomobject]@{ ts = (Get-Date).ToString('o'); data = $null }
    return $null
}

# ---------------------------------------------------------------- Bewertung

function Set-Score($c) {
    $s = 0
    $why = @()

    switch ($c.Type) {
        'CREDIT' { $s += 40; $why += 'credit' }
        'DEBIT' { $s += 25; $why += 'debit' }
        '' { $s += 5; $why += 'typ?' }
        default { $s += 5; $why += 'typ:' + $c.Type.ToLower() }
    }

    if ($c.Country -in $Tier1) { $s += 25; $why += 'tier1' }
    elseif ($c.Country) { $s += 10; $why += 'land' }
    else { $why += 'land?' }

    $ns = Get-NameScore $c.Name
    $s += $ns
    if ($ns -ge 20) { $why += 'name' } elseif ($ns -eq 0) { $why += 'name?' }

    $months = Get-MonthsLeft $c.Exp
    if ($months -gt 0) {
        $bonus = [Math]::Min(20, [int]($months / 6))
        $s += $bonus
        if ($bonus -gt 0) { $why += "laufzeit+$bonus" }
    }

    $extra = $c.Machines.Count - 1
    if ($extra -gt 0) { $s += $extra * 10; $why += "rechner+$($extra * 10)" }

    if ($c.Brand -in 'AMEX', 'JCB', 'DISCOVER') { $s += 8; $why += 'marke+' }

    $c.Score = $s
    $c.Reasons = $why
}

function Get-MonthsLeft($exp) {
    if (-not $exp) { return -999 }
    $now = Get-Date
    return (($exp.Year - $now.Year) * 12 + ($exp.Month - $now.Month))
}

function Test-Keep($c) {
    if ($c.Redacted) { $c.Reject = 'redacted'; return }
    if (-not $c.Luhn) { $c.Reject = 'luhn'; return }
    if ($null -eq $c.Exp) { $c.Reject = 'kein datum'; return }
    $m = Get-MonthsLeft $c.Exp
    if ($m -lt $MinMonthsLeft) {
        if (-not $IncludeExpired -and $m -lt 0) { $c.Reject = 'abgelaufen'; return }
        if ($m -lt $MinMonthsLeft -and $m -ge 0) { $c.Reject = "nur $m monate"; return }
    }
    if (-not $c.Cvc -and -not $IncludeNoCvc) { $c.Reject = 'kein cvc'; return }
    if (-not $IncludePrepaid -and $c.Type -eq 'PREPAID') { $c.Reject = 'prepaid'; return }
    $c.Keep = $true
}

# ---------------------------------------------------------------- Ausgabe

function Write-Lines([string]$File, [object[]]$Lines) {
    $enc = New-Object System.Text.UTF8Encoding($true)
    if (-not $Lines -or $Lines.Count -eq 0) { [System.IO.File]::WriteAllText($File, '', $enc) }
    else { [System.IO.File]::WriteAllLines($File, [string[]]$Lines, $enc) }
}

function Format-Card($c) {
    $mm = if ($c.Exp) { $c.Exp.Month.ToString('00') } else { '??' }
    $yy = if ($c.Exp) { $c.Exp.Year } else { '????' }
    "{0}|{1}|{2}|{3}|{4}|{5}|{6}" -f $c.Number, $mm, $yy, $c.Cvc, $c.Name, $c.Country, ($c.Bank -replace '\|', '/')
}

function Write-Report($All, $Kept, [string]$File) {
    $lines = New-Object System.Collections.Generic.List[string]
    $lines.Add('# Karten-Auswertung')
    $lines.Add('')
    $lines.Add("Quelle: ``$Path``")
    $lines.Add("Erstellt: $(Get-Date -Format 'yyyy-MM-dd HH:mm')")
    $lines.Add('')
    $lines.Add('## Filter')
    $lines.Add("- Mindest-Restlaufzeit: $MinMonthsLeft Monat(e)")
    $lines.Add("- Prepaid: $(if ($IncludePrepaid) { 'ja' } else { 'nein' })")
    $lines.Add("- Ohne CVC: $(if ($IncludeNoCvc) { 'ja' } else { 'nein' })")
    $lines.Add("- Abgelaufen: $(if ($IncludeExpired) { 'ja' } else { 'nein' })")
    $lines.Add('')
    $lines.Add('## Zahlen')
    $lines.Add('| | |')
    $lines.Add('|---|---|')
    $lines.Add("| unique Karten | $($All.Count) |")
    $lines.Add("| verwendet | $($Kept.Count) |")
    foreach ($g in ($All | Group-Object Reject | Sort-Object Count -Descending)) {
        $lines.Add("| aussortiert: $($g.Name) | $($g.Count) |")
    }
    $lines.Add('')
    $lines.Add('## Marken (verwendet)')
    foreach ($g in ($Kept | Group-Object Brand | Sort-Object Count -Descending)) { $lines.Add("- $($g.Name): $($g.Count)") }
    $lines.Add('')
    $lines.Add('## Typ (verwendet)')
    foreach ($g in ($Kept | Group-Object Type | Sort-Object Count -Descending)) { $lines.Add("- $(if ($g.Name) { $g.Name } else { 'unbekannt' }): $($g.Count)") }
    $lines.Add('')
    $lines.Add('## Land (verwendet, Top 25)')
    foreach ($g in ($Kept | Group-Object Country | Sort-Object Count -Descending | Select-Object -First 25)) {
        $lines.Add("- $(if ($g.Name) { $g.Name } else { 'unbekannt' }): $($g.Count)")
    }
    $lines.Add('')
    $lines.Add('## Hinweis')
    $lines.Add('Ablaufdatum ist kein Lebendnachweis. Karten erst per 0-$-Auth oder Testbestellung pruefen.')
    if ($ibanLines.Count -gt 0) {
        $lines.Add('')
        $lines.Add('## IBANs')
        $lines.Add("$($ibanLines.Count) IBAN(s) in ``ibans.txt`` gefunden (Platzhalter wie ``IBAN_xxxx`` werden nicht erkannt).")
    }
    $lines | Set-Content -LiteralPath $File -Encoding UTF8
}

# ---------------------------------------------------------------- Main

$resolved = Resolve-Path -LiteralPath $Path
$root = if ((Get-Item -LiteralPath $resolved).PSIsContainer) { $resolved.Path } else { Split-Path $resolved.Path -Parent }
if (-not $Out) { $Out = Join-Path $root ('_cardkit_' + (Get-Date -Format 'yyyyMMdd-HHmmss')) }
New-Item -ItemType Directory -Force -Path $Out | Out-Null

Write-Head 'cardkit'
Write-Step "Quelle : $root"
Write-Step "Ziel   : $Out"

$files = @(Get-ChildItem -LiteralPath $root -Recurse -File -Include *.txt, *.json, *.csv -ErrorAction SilentlyContinue |
    Where-Object { $_.Directory.Name -notlike '_cardkit_*' })
$ibanFiles = @($files | Where-Object { $_.Directory.Name -eq 'IBANs' })
$cardFiles = @($files | Where-Object { $_.Directory.Name -ne 'IBANs' })
if ($cardFiles.Count -eq 0) {
    Write-Host '  Keine Kartendateien gefunden - leere Listen werden geschrieben.' -ForegroundColor Yellow
}
Write-Step "Dateien: $($cardFiles.Count) (plus $($ibanFiles.Count) IBAN-Dateien)"

$map = @{}
$readErrors = 0
foreach ($f in $cardFiles) {
    try { foreach ($r in (Read-CardFile $f.FullName)) { Add-Record $map $r } }
    catch { $readErrors++ }
}
$all = @($map.Values)
Write-Step "Rohkarten: $((@($all | ForEach-Object { $_.Machines.Count }) | Measure-Object -Sum).Sum)"

Write-Head 'BIN-Anreicherung'
$cache = Get-BinCache
$binCandidates = @($all | Where-Object { -not $_.Redacted -and $_.Number.Length -ge 8 })
$i = 0
foreach ($c in $binCandidates) {
    $i++
    $info = Get-BinInfo $c.Number $cache
    if ($info) {
        $c.Country = $info.country; $c.Bank = $info.bank; $c.Level = $info.level
        $c.Type = ($info.type).ToUpper()
    }
    $c.BinLookedUp = $true
    if ($i % 100 -eq 0) { Write-Step "$i / $($binCandidates.Count)" }
}
Save-BinCache $cache
Write-Step "Neue Abfragen: $script:BinLookups"

Write-Head 'Bewertung'
foreach ($c in $all) { Set-Score $c; Test-Keep $c }
$kept = @($all | Where-Object Keep | Sort-Object Score -Descending)
$rejected = @($all | Where-Object { -not $_.Keep })

if ($kept.Count -eq 0) {
    Write-Host 'Keine Karte hat die Filter bestanden.' -ForegroundColor Yellow
    Write-Host 'Versuche -IncludePrepaid, -IncludeNoCvc oder -IncludeExpired.' -ForegroundColor Yellow
}

$datePart = Get-Date -Format 'yyyyMMdd-HHmmss'
$topFile = Join-Path $Out 'top.txt'
$validFile = Join-Path $Out 'verwendet.txt'
$rejFile = Join-Path $Out 'aussortiert.txt'
$csvFile = Join-Path $Out 'karten.csv'
$jsonFile = Join-Path $Out 'karten.json'
$repFile = Join-Path $Out 'bericht.md'
$ibanFile = Join-Path $Out 'ibans.txt'

$topLines = @($kept | Select-Object -First $Top | ForEach-Object { Format-Card $_ })
$validLines = @($kept | ForEach-Object { Format-Card $_ })
$rejLines = @($rejected | Sort-Object Reject, Score -Descending |
    ForEach-Object { "{0}|{1}|{2}" -f $_.Raw, $_.Reject, $_.Name })

$ibanLines = @()
foreach ($f in $ibanFiles) {
    $machine = Split-Path (Split-Path (Split-Path $f.FullName -Parent) -Parent) -Leaf
    $raw = ''
    try { $raw = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8) } catch { continue }
    foreach ($m in [regex]::Matches($raw, '[A-Z]{2}\d{2}[A-Z0-9]{10,30}')) {
        $nick = ''
        $nm = [regex]::Match($raw, '"nickname"\s*:\s*"([^"]*)"')
        if ($nm.Success) { $nick = $nm.Groups[1].Value }
        $ibanLines += "{0}|{1}|{2}" -f $m.Value, $nick, $machine
    }
}
$ibanLines = @($ibanLines | Sort-Object -Unique)

Write-Lines $topFile $topLines
Write-Lines $validFile $validLines
Write-Lines $rejFile $rejLines
Write-Lines $ibanFile $ibanLines

$csvRows = @($kept | Select-Object Number, Brand, @{n = 'Ablauf'; e = { if ($_.Exp) { $_.Exp.ToString('MM/yyyy') } else { '' } } },
        Cvc, Name, Country, Bank, Level, Type, Score, @{n = 'Rechner'; e = { $_.Machines.Count } },
        @{n = 'Gruende'; e = { $_.Reasons -join ',' } }, Source)
if ($csvRows.Count -eq 0) {
    [System.IO.File]::WriteAllText($csvFile, "Number;Brand;Ablauf;Cvc;Name;Country;Bank;Level;Type;Score;Rechner;Gruende;Source`r`n", (New-Object System.Text.UTF8Encoding($true)))
} else {
    $csvRows | Export-Csv -LiteralPath $csvFile -NoTypeInformation -Encoding UTF8 -Delimiter ';'
}

$jsonRows = @($kept | Select-Object Number, Brand, Month, Year, Cvc, Name, Country, Bank, Type, Score,
        @{n = 'Machines'; e = { $_.Machines.Count } }, Source)
if ($jsonRows.Count -eq 0) { [System.IO.File]::WriteAllText($jsonFile, '[]') }
else { $jsonRows | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $jsonFile -Encoding UTF8 }

    Write-Report $all $kept $repFile

Write-Head 'Ergebnis'
Write-Host ("  unique    : {0}" -f $all.Count)
Write-Host ("  verwendet : {0}" -f $kept.Count) -ForegroundColor Green
foreach ($g in ($rejected | Group-Object Reject | Sort-Object Count -Descending)) {
    Write-Host ("  aussortiert ({0}): {1}" -f $g.Name, $g.Count) -ForegroundColor DarkGray
}
Write-Host ("  IBANs     : {0}" -f $ibanLines.Count) -ForegroundColor DarkGray
if ($readErrors) { Write-Host "  Lesefehler: $readErrors" -ForegroundColor DarkYellow }

if ($kept.Count -gt 0) {
    Write-Head "Top $([Math]::Min($Top, $kept.Count))"
    $kept | Select-Object -First ([Math]::Min($Top, 10)) | ForEach-Object {
        Write-Host ('  {0}  {1,-10} {2}  {3}' -f $_.Number, $_.Brand, $_.Exp.ToString('MM/yyyy'), $_.Name) -ForegroundColor Gray
    }
}

Write-Head 'Dateien'
Write-Host "  $topFile"
Write-Host "  $validFile"
Write-Host "  $csvFile"
Write-Host "  $jsonFile"
Write-Host "  $ibanFile"
Write-Host "  $repFile"
Write-Host ''
