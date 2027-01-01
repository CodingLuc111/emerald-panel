Add-Type -AssemblyName System.Speech
$dir = "C:\Users\ihasd\Documents\Standardprojekt\Standardprojekt\.storage\promo"
$lines = @{
  "v1.wav" = "Ein Klick. Sein ganzer PC!"
  "v2.wav" = "Cookies, Passwoerter, Karten, Wallets, Discord Tokens."
  "v3.wav" = "Voller Zugriff. Live Screen, Shell, Dateien."
  "v4.wav" = "Hol dir deinen Emerald. Jetzt auf mrcodingguy punkt de."
}
foreach ($k in $lines.Keys) {
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $s.SelectVoice("Microsoft Hedda Desktop")
  $s.Rate = 1
  $s.SetOutputToWaveFile("$dir\$k")
  $s.Speak($lines[$k])
  $s.Dispose()
  Write-Output "$k done"
}
