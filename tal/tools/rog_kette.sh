#!/bin/bash
# Führt Mess-/Fotoläufe der Tal-Probe auf dem rog nacheinander aus, jeden über die GPU-Sperre (rog-gpu: ein
# Grafik-Lauf zur selben Zeit, 45 s Pause danach), und holt die Ergebnisse nach tal/out/<teil>/ zurück.
# Aufruf (Arbeitsbaum, nach git push):  tal/tools/rog_kette.sh fotos tempo_D tempo_H hebel1 hebel2 diag
# Bricht ab, sobald der rog nicht erreichbar ist (keine Warteschleifen).
cd "$(dirname "$0")/../.." || exit 1
# GESPERRT seit 03.12.2026 ~20:48: der rog ist dreimal ausgefallen (17:37, 20:37, 20:48), jeweils während oder kurz nach
# Grafik-Läufen (TAL_BERICHT.md 2.8). Nur nach ausdrücklicher Freigabe durch den Auftraggeber: ROG_FREIGABE=1 setzen.
[ "$ROG_FREIGABE" = 1 ] || { echo "rog gesperrt (TAL_BERICHT.md 2.8) - Lauf nicht gestartet"; exit 4; }
SPERRE=/home/hermes/.hermes/profiles/fable/rogwait/rog-gpu
befehl() {
  case "$1" in
    fotos|tempo_D|tempo_H|tempo_D2|tempo_H2|hebel1|hebel2|gebacken|haenger) echo "python tal\\tools\\probe.py tal\\tools\\jobs_$1.json tal\\out\\$1" ;;
    diag) echo "python tal\\tools\\shot_url.py tal\\tools\\jobs_diag_pv.json tal\\out\\diag" ;;
    backen) echo "python tal\\tools\\backen.py handy_1530 'q=handy&stunde=15.5'" ;;
    *) return 1 ;;
  esac
}
for teil in "$@"; do
  cmd=$(befehl "$teil") || { echo "unbekannter Teil $teil"; exit 2; }
  mkdir -p "tal/out/$teil"
  echo "=== $teil $(date +%H:%M:%S) warte auf Sperre"
  t0=$(date +%s)
  "$SPERRE" timeout 420 ssh -o BatchMode=yes -o ConnectTimeout=15 rog \
    "cd \$env:USERPROFILE\\dev\\schmetterlingswiese-tal; git pull -q; Remove-Item -Recurse -Force tal\\out\\$teil -ErrorAction SilentlyContinue; $cmd" \
    > "tal/out/$teil/lauf.log" 2>&1
  rc=$?
  echo "=== $teil rc=$rc nach $(( $(date +%s) - t0 )) s (inkl. Sperre + 45 s Pause)"
  if [ $rc -eq 255 ] || ! timeout 20 ssh -o BatchMode=yes -o ConnectTimeout=10 rog 'hostname' >/dev/null 2>&1; then
    echo "rog nicht erreichbar - Kette abgebrochen"; tail -5 "tal/out/$teil/lauf.log"; exit 3
  fi
  if [ "$teil" = backen ]; then
    scp -q -r 'rog:dev/schmetterlingswiese-tal/tal/assets/himmel/handy_1530' tal/out/backen/ 2>&1 | tail -2
  else
    scp -q -r "rog:dev/schmetterlingswiese-tal/tal/out/$teil/*" "tal/out/$teil/" 2>&1 | tail -2
  fi
  tail -4 "tal/out/$teil/lauf.log" | cut -c1-400
done
echo "=== Kette fertig $(date +%H:%M:%S)"
