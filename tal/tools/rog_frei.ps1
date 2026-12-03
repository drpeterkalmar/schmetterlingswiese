# Prüft vor einer Messung, ob auf dem rog ein anderer Headless-Chromium läuft (Playwright, headless_shell).
# Ausgabe: FREI oder BELEGT mit den Prozessen. Peters normales Chrome (ohne --headless) zählt nicht.
$p = Get-CimInstance Win32_Process | Where-Object { ($_.Name -like '*chrom*' -or $_.Name -like '*headless*') -and ($_.CommandLine -match 'headless|ms-playwright') }
if ($p) {
  Write-Output ("BELEGT " + @($p).Count)
  $p | Select-Object -First 5 ProcessId, Name, CreationDate | Format-Table -AutoSize | Out-String | Write-Output
} else {
  Write-Output 'FREI'
}
