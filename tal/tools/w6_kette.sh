#!/usr/bin/env bash
# W6: Testbrowser-Läufe nacheinander (eine Sperre für den ganzen Rechner): w6_pruef frisch+umstieg, smoke.py (alte Wiese),
# spiel_rauch (Tal ohne Schalter + alte Wiese). Rückgabe 75 von browser_lauf.sh = nicht gestartet → bis zu 20× nach 60 s neu.
# Aufruf (Hintergrund): bash tal/tools/w6_kette.sh [schritte…]   Standard: pruef smoke rauch
cd "$(dirname "$0")/../.." || exit 1
B=~/.hermes/profiles/fable/rogwait/browser_lauf.sh
PY=~/standby/skript-venv/bin/python
mkdir -p tal/out
timeout 10000 nice -n 19 python3 tal/tools/serve_tal.py 8792 & SRV=$!
lauf() { # name sekunden befehl…
  local name=$1 sek=$2; shift 2
  for i in $(seq 1 20); do
    "$B" "$sek" "$@" > "tal/out/w6_$name.out" 2>&1; rc=$?
    [ $rc -ne 75 ] && break
    echo "$(date +%T) $name: nicht gestartet (75), Versuch $i" >> tal/out/w6_kette.log; sleep 60
  done
  echo "$(date +%T) $name: rc=$rc" >> tal/out/w6_kette.log
}
for s in ${@:-pruef smoke rauch}; do
  case $s in
    pruef) lauf pruef2 3600 "$PY" tal/tools/w6_pruef.py absturz frisch umstieg ;;
    smoke) BASE=http://127.0.0.1:8792/ lauf smoke 1200 "$PY" tests/smoke.py ;;
    rauch) LOG=tal/out/w6_rauch.log FOTOS=tal/fotos/w6/rauch lauf rauch 6600 "$PY" tal/tools/spiel_rauch.py titel profil welten werkstatt ohne ;;
    absturz) LOG=tal/out/w6_pruef_absturz.log lauf absturz 900 "$PY" tal/tools/w6_pruef.py absturz ;;
    titel) LOG=tal/out/w6_rauch_titel.log FOTOS=tal/fotos/w6/rauch_titel lauf titel 1200 "$PY" tal/tools/spiel_rauch.py titel ;;
  esac
done
kill $SRV 2>/dev/null
echo "$(date +%T) Kette fertig" >> tal/out/w6_kette.log
