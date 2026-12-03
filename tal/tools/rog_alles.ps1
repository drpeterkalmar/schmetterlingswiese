# Alle W1-Läufe der Tal-Probe auf dem rog nacheinander (Fotos, Wiese heute, Painted-Valley-Diagnose, Tempo, Himmel
# backen, Hebel). Aufruf aus dem Arbeitsbaum:  powershell -NoProfile -ExecutionPolicy Bypass -File tal\tools\rog_alles.ps1 [-Nur fotos,tempo]
# Ergebnisse: tal\out\<teil>\bericht*.json + PNG. Jeder Teil prüft vorher, ob ein fremder Headless-Chromium läuft.
param([string]$Nur = '')
$ErrorActionPreference = 'Continue'
Set-Location (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))
git pull -q
$teile = [ordered]@{
  fotos    = { python tal\tools\probe.py tal\tools\jobs_fotos.json tal\out\fotos }
  heute    = { python tal\tools\probe.py tal\tools\jobs_heute.json tal\out\heute }
  diag     = { python tal\tools\shot_url.py tal\tools\jobs_diag_pv.json tal\out\diag }
  tempo1   = { python tal\tools\probe.py tal\tools\jobs_tempo.json tal\out\tempo --teil 1/2 }
  tempo2   = { python tal\tools\probe.py tal\tools\jobs_tempo.json tal\out\tempo --teil 2/2 }
  backen   = { python tal\tools\backen.py handy_1530 "q=handy&stunde=15.5" }
  gebacken = { python tal\tools\probe.py tal\tools\jobs_gebacken.json tal\out\gebacken }
  hebel1   = { python tal\tools\probe.py tal\tools\jobs_hebel.json tal\out\hebel --teil 1/2 }
  hebel2   = { python tal\tools\probe.py tal\tools\jobs_hebel.json tal\out\hebel --teil 2/2 }
}
foreach ($k in $teile.Keys) {
  if ($Nur -and -not ($Nur.Split(',') -contains $k)) { continue }
  $t0 = Get-Date
  Write-Output "=== $k"
  & $teile[$k] 2>&1 | ForEach-Object { "$_" }
  Write-Output ("=== $k fertig in {0:n0} s" -f ((Get-Date) - $t0).TotalSeconds)
}
