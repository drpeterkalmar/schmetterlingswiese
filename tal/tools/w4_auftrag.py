#!/usr/bin/env python3
"""W4 – Foto-Aufträge für den Mac mini (werkbank/mac_foto.py): feste Motive je Welt, A/B in EINER Sitzung
(Schalter __talKern.w4(an), eingefroren), Kosten je Bild (__talKern.proBild) und Weltwechsel (__talKern.weltBau) im Ergebnis.

  python3 tal/tools/w4_auftrag.py <variante> <ausgabe.json> [zusatz-parameter]

Varianten:
  abend_ab   Mission 5-1: Startblick an/aus, Bank mit Laterne an/aus, Figur 13 m vor dem Glühwürmchen an/aus
  teich_ab   Mission 3-1: Startblick aus (w4 aus, Start), an (w4 an, Neustart: Spiel-Teich kleiner → Start näher am See);
             Seerosen nah an/aus; Startblick Sonnenblumenfeld 2-1 an/aus
  welt_ab    <welt>: Startblick an/aus und zweites Motiv an/aus für sonne (2-1), kirsch (4-1), wiese (1-1): zusatz welt=…
  bogen      Kontaktbogen: Startblick aller fünf Welten (w4 an) + Morgen aus, dpr 1,5
Zusatz-Parameter (z. B. "nachtMond=1.2") werden an die Adresse gehängt.

Kamera und Einfrieren wie W3 (tal/tools/w3_auftrag.py): Spiel eingefroren, darst.bereit = false, Hinweis-/Toast-Zeilen aus.
Kosten je Bild: vor jedem Schritt wird __talKern.proBild (Zeichenaufrufe, Dreiecke des zuletzt gezeichneten Bildes =
Bild des vorigen Schritts) ins Protokoll geschrieben, am Ende das des letzten Bildes.
"""
import json
import sys

BASIS = "https://drpeterkalmar.github.io/spiele-probe/wiese-talspiel/"

HELFER = r"""(()=>{document.head.insertAdjacentHTML('beforeend','<style>#hint,#toast,.mtoast{display:none!important}</style>');
__app.progress.cur||(__app.progress.create('Testkind'),__app.setLookFromProfile());
window.W4h={log:[],
stopp(){__game.freeze(true);__app.darst.bereit=false;const c=__app.camera;W4h.cam={p:c.position.clone(),q:c.quaternion.clone(),f:c.fov};return true},
weiter(){__game.freeze(false);window.__ts=0;window.__w3a=null;return 1},
proj(v){const q=v.clone().project(__app.camera);return [Math.round((q.x+1)/2*innerWidth),Math.round((1-q.y)/2*innerHeight)]},
vor(d,h){const g=__app.game,pl=__app.player,p=g.guideTarget();if(!p)return 'kein Ziel';const dx=p.x-pl.pos.x,dz=p.z-pl.pos.z,L=Math.hypot(dx,dz)||1;const v=pl.pos.clone().set(p.x-dx/L*d,p.y+h,p.z-dz/L*d);pl.reset(v,Math.atan2(dx,dz));window.__t0=__app.t;return 1},
merk(n){const K=__talKern,c=__app.camera,m=K.U4.uTalMond.value,v=c.position.clone();v.x+=m.x*800;v.y+=m.y*800;v.z+=m.z*800;
const t=__app.game.guideTarget&&__app.game.guideTarget(),b=__app.world.benchPos,dir=c.getWorldDirection(c.position.clone());
W4h.log.push([n,K.proBild.calls,K.proBild.tris,K.w4an?1:0,K.U4.uTalNacht.value?W4h.proj(v):0,t?W4h.proj(t):0,b?W4h.proj(b):0,[dir.x,dir.z].map(x=>+x.toFixed(2))]);return 1}};
return 1})()"""


def helfer(extra):
    """HELFER, danach extra (JavaScript-Anweisungen) im selben Aufruf"""
    assert HELFER.endswith("return 1})()")
    return HELFER[:-len("return 1})()")] + extra + ";return 1})()"


def start_bed(level, s=1.5):
    return (f"__game.state().level==='{level}'&&__game.state().game==='play'&&"
            f"(window.__ts=window.__ts||__app.t)&&__app.t>window.__ts+{s}&&W4h.stopp()")


def ziel_bed(level, d, h):
    return (f"__game.state().level==='{level}'&&__game.state().game==='play'&&"
            f"(window.__w3a||(window.__w3a=W4h.vor({d},{h})))&&__app.t>__t0+0.5&&W4h.stopp()")


def start(level, an=True, merk=None):
    m = f"W4h.merk('{merk}')," if merk else ""
    return f"({m}__talKern.w4({'true' if an else 'false'}),W4h.weiter(),__game.start('{level}','leicht'),1)"


AN = "(W4h.merk('{}'),__talKern.w4(true),1)"
AUS = "(W4h.merk('{}'),__talKern.w4(false),1)"

# Bank mit Laterne: Kamera 7 m vor der Bank (Seite zur Wiesenmitte), 2,4 m hoch, Blick auf die Laterne
BANK = r"""(()=>{W4h.merk('{prev}');__talKern.w4(true);const b=__app.world.benchPos;if(!b)return 'keine Bank';const c=__app.camera;
const L=Math.hypot(b.x,b.z)||1,dx=-b.x/L,dz=-b.z/L;c.position.set(b.x+dx*7-dz*2,b.y+2.4,b.z+dz*7+dx*2);c.lookAt(b.x,b.y+1.0,b.z);c.fov=55;c.updateProjectionMatrix();return 1})()"""

# Seerosen nah: Kamera 6 m über dem Wasser am Rand des Spiel-Teichs, Blick schräg hinunter zur Teichmitte
SEEROSEN = r"""(()=>{W4h.merk('{prev}');const P=__app.world.pond&&__app.world.pond.userData.pads;const c=__app.camera;if(!P||!P.length)return 'keine Seerosen';
let a=P[0];for(const p of P)if(Math.hypot(p.x,p.z)>Math.hypot(a.x,a.z))a=p;const L=Math.hypot(a.x,a.z)||1;
c.position.set(a.x+a.x/L*7,4.2,a.z+a.z/L*7);c.lookAt(a.x*0.4,0,a.z*0.4);c.fov=55;c.updateProjectionMatrix();return 1})()"""


def auftrag(variante, zusatz=""):
    q = "?welt=tal&q=handy&nosw&bild&tonlos"
    welt, mix_welten = None, None
    for t in zusatz.split("&"):
        if t.startswith("welt="):
            welt = t.split("=", 1)[1]
        if t.startswith("welten="):
            mix_welten = t.split("=", 1)[1].split(",")
    z = "&".join(t for t in zusatz.split("&") if t and not t.startswith("welt=") and not t.startswith("welten="))
    if z:
        q += "&" + z
    bereit = "window.__talKern&&__talKern.fertig===true&&window.__game&&window.__app&&__app.frames>2"
    dpr = 1
    if variante == "abend_ab":
        schritte = [
            {"name": "abend_start_an", "vor": helfer("__game.start('5-1','leicht')"), "bedingung": start_bed("5-1"), "warte_s": 20},
            {"name": "abend_start_aus", "vor": AUS.format("abend_start_an")},
            {"name": "abend_bank_an", "vor": BANK.replace("{prev}", "abend_start_aus")},
            {"name": "abend_bank_aus", "vor": AUS.format("abend_bank_an")},
            {"name": "abend_ziel_an", "vor": "(W4h.merk('abend_bank_aus'),__talKern.w4(true),W4h.weiter(),1)", "bedingung": ziel_bed("5-1", 13, 0.3), "warte_s": 12},
            {"name": "abend_ziel_aus", "vor": AUS.format("abend_ziel_an")},
        ]
    elif variante == "abend_ab2":
        # nach r1: Nacht dunkler/blauer, Sterne seltener, Wolken weicher, Glühwürmchen dichter; dazu eine hellere Variante
        hell = "{nachtMond:0.7,nachtHimmel:0.85,heben:0.8}"
        std = "{nachtMond:0.5,nachtHimmel:0.65,heben:0.5}"
        schritte = [
            {"name": "abend_start_an", "vor": helfer("__game.start('5-1','leicht')"), "bedingung": start_bed("5-1"), "warte_s": 20},
            {"name": "abend_start_hell", "vor": f"(W4h.merk('abend_start_an'),__talKern.w4fein({hell}),1)"},
            {"name": "abend_start_aus", "vor": f"(W4h.merk('abend_start_hell'),__talKern.w4fein({std}),__talKern.w4(false),1)"},
            {"name": "abend_bank_an", "vor": BANK.replace("{prev}", "abend_start_aus")},
            {"name": "abend_ziel_an", "vor": "(W4h.merk('abend_bank_an'),__talKern.w4(true),W4h.weiter(),1)", "bedingung": ziel_bed("5-1", 13, 0.3), "warte_s": 12},
            {"name": "abend_ziel_aus", "vor": AUS.format("abend_ziel_an")},
        ]
    elif variante == "mix":
        # Startblick je Welt an/aus (eingefroren, Schalter zur Laufzeit), Welten aus zusatz welten=abend,kirsch,sonne
        lv = {"sonne": "2-1", "kirsch": "4-1", "wiese": "1-1", "abend": "5-1", "teich": "3-1"}
        schritte, prev = [], None
        for w in (mix_welten or ["abend", "kirsch", "sonne"]):
            vor = helfer(f"__game.start('{lv[w]}','leicht')") if prev is None else start(lv[w], True, prev)
            schritte.append({"name": f"{w}_start_an", "vor": vor, "bedingung": start_bed(lv[w]), "warte_s": 20 if prev is None else 12})
            schritte.append({"name": f"{w}_start_aus", "vor": AUS.format(f"{w}_start_an")})
            prev = f"{w}_start_aus"
    elif variante == "r4":
        # Abend (v4) an/aus, Teich aus (w4 aus, Start) / an (w4 an, Neustart), Sonnenblumenfeld an/aus (Kulisse schaltbar)
        schritte = [
            {"name": "abend_start_an", "vor": helfer("__game.start('5-1','leicht')"), "bedingung": start_bed("5-1"), "warte_s": 20},
            {"name": "abend_start_aus", "vor": AUS.format("abend_start_an")},
            {"name": "teich_start_aus", "vor": start("3-1", False, "abend_start_aus"), "bedingung": start_bed("3-1"), "warte_s": 12},
            {"name": "teich_start_an", "vor": start("3-1", True, "teich_start_aus"), "bedingung": start_bed("3-1"), "warte_s": 12},
            {"name": "sonne_start_an", "vor": start("2-1", True, "teich_start_an"), "bedingung": start_bed("2-1"), "warte_s": 12},
            {"name": "sonne_start_aus", "vor": AUS.format("sonne_start_an")},
        ]
    elif variante == "r5":
        # Abend an/aus; Teich aus (w4 aus) / an (w4 an, Welt neu gebaut: world.def = null → Spiel-Teich r 34, Seerosen);
        # Morgen (Welt 1) an/aus
        neu_bauen = "(W4h.merk('teich_start_aus'),__talKern.w4(true),W4h.weiter(),__app.world.def=null,__game.start('3-1','leicht'),1)"
        schritte = [
            {"name": "abend_start_an", "vor": helfer("__game.start('5-1','leicht')"), "bedingung": start_bed("5-1"), "warte_s": 20},
            {"name": "abend_start_aus", "vor": AUS.format("abend_start_an")},
            {"name": "teich_start_aus", "vor": start("3-1", False, "abend_start_aus"), "bedingung": start_bed("3-1"), "warte_s": 12},
            {"name": "teich_start_an", "vor": neu_bauen, "bedingung": start_bed("3-1"), "warte_s": 12},
            {"name": "wiese_start_an", "vor": start("1-1", True, "teich_start_an"), "bedingung": start_bed("1-1"), "warte_s": 12},
            {"name": "wiese_start_aus", "vor": AUS.format("wiese_start_an")},
        ]
    elif variante == "r7":
        # Teich aus (W3, erster Bau) / an (Welt neu gebaut), Sonnenblumenfeld an/aus, Morgen an/aus
        neu_bauen = "(W4h.merk('teich_start_aus'),__talKern.w4(true),W4h.weiter(),__app.world.def=null,__game.start('3-1','leicht'),1)"
        schritte = [
            {"name": "teich_start_aus", "vor": helfer("__talKern.w4(false),__game.start('3-1','leicht')"), "bedingung": start_bed("3-1"), "warte_s": 20},
            {"name": "teich_start_an", "vor": neu_bauen, "bedingung": start_bed("3-1"), "warte_s": 12},
            {"name": "sonne_start_an", "vor": start("2-1", True, "teich_start_an"), "bedingung": start_bed("2-1"), "warte_s": 12},
            {"name": "sonne_start_aus", "vor": AUS.format("sonne_start_an")},
            {"name": "wiese_start_an", "vor": start("1-1", True, "sonne_start_aus"), "bedingung": start_bed("1-1"), "warte_s": 12},
            {"name": "wiese_start_aus", "vor": AUS.format("wiese_start_an")},
        ]
    elif variante == "r8":
        # Sonnenblumen an/aus (Köpfe zum Startblick, ohne Tusche), Morgen an/aus (Sonne gedreht), Kirsch an, Abend an
        schritte = [
            {"name": "sonne_start_an", "vor": helfer("__game.start('2-1','leicht')"), "bedingung": start_bed("2-1"), "warte_s": 20},
            {"name": "sonne_start_aus", "vor": AUS.format("sonne_start_an")},
            {"name": "wiese_start_an", "vor": start("1-1", True, "sonne_start_aus"), "bedingung": start_bed("1-1"), "warte_s": 12},
            {"name": "wiese_start_aus", "vor": AUS.format("wiese_start_an")},
            {"name": "kirsch_start_an", "vor": start("4-1", True, "wiese_start_aus"), "bedingung": start_bed("4-1"), "warte_s": 12},
            {"name": "abend_start_an", "vor": start("5-1", True, "kirsch_start_an"), "bedingung": start_bed("5-1"), "warte_s": 12},
        ]
    elif variante == "teich_ab":
        schritte = [
            {"name": "teich_start_aus", "vor": helfer("__talKern.w4(false);__game.start('3-1','leicht')"), "bedingung": start_bed("3-1"), "warte_s": 20},
            {"name": "teich_start_an", "vor": start("3-1", True, "teich_start_aus"), "bedingung": start_bed("3-1"), "warte_s": 12},
            {"name": "teich_seerosen_an", "vor": SEEROSEN.replace("{prev}", "teich_start_an")},
            {"name": "teich_seerosen_aus", "vor": AUS.format("teich_seerosen_an")},
            {"name": "sonne_start_an", "vor": start("2-1", True, "teich_seerosen_aus"), "bedingung": start_bed("2-1"), "warte_s": 12},
            {"name": "sonne_start_aus", "vor": AUS.format("sonne_start_an")},
        ]
    elif variante == "welt_ab":
        lv = {"sonne": "2-1", "kirsch": "4-1", "wiese": "1-1", "abend": "5-1", "teich": "3-1"}[welt]
        schritte = [
            {"name": f"{welt}_start_an", "vor": helfer(f"__game.start('{lv}','leicht')"), "bedingung": start_bed(lv), "warte_s": 20},
            {"name": f"{welt}_start_aus", "vor": AUS.format(f"{welt}_start_an")},
            {"name": f"{welt}_flug_an", "vor": f"(W4h.merk('{welt}_start_aus'),__talKern.w4(true),W4h.weiter(),1)", "bedingung": ziel_bed(lv, 16, 2.6), "warte_s": 12},
            {"name": f"{welt}_flug_aus", "vor": AUS.format(f"{welt}_flug_an")},
        ]
    elif variante == "bogen":
        dpr = 1.5
        schritte = [{"name": "wiese_start", "vor": helfer("__game.start('1-1','leicht')"), "bedingung": start_bed("1-1"), "warte_s": 20},
                    {"name": "wiese_start_aus", "vor": AUS.format("wiese_start")}]
        prev = "wiese_start_aus"
        for w, lv in (("sonne", "2-1"), ("teich", "3-1"), ("kirsch", "4-1"), ("abend", "5-1")):
            schritte.append({"name": f"{w}_start", "vor": start(lv, True, prev), "bedingung": start_bed(lv), "warte_s": 12})
            prev = f"{w}_start"
    else:
        raise SystemExit("unbekannte Variante " + variante)
    for s in schritte:
        for k in ("vor", "bedingung"):
            if k in s:
                assert len(s[k]) <= 2000, (s["name"], k, len(s[k]))
    letzter = schritte[-1]["name"]
    return {
        "id": "w4-" + variante + ("-" + welt if welt else "") + ("-" + "-".join(mix_welten) if mix_welten else ""),
        "url": BASIS + q,
        "bedingung": bereit,
        "warte_s": 60,
        "abstand_ms": 1200,
        "breite": 844,
        "hoehe": 390,
        "dpr": dpr,
        "handy": True,
        "qualitaet": 0.9,
        "quelle": "canvas",
        "schritte": schritte,
        "info": f"(window.W4h&&W4h.merk('{letzter}'),{{log:(window.W4h&&W4h.log)||null,fehler:(window.__errors||[]).slice(0,5).map(String),"
                "kern:window.__talKern?{bereit:(__talKern.timings||{}).bereitMs,bau:__talKern.weltBau.map(w=>w.welt[0]+w.ms+'/'+w.stundeMs).join(' '),bauZahl:__talKern.bauZahl,"
                "fehler:(__talKern.fehler||[]).slice(0,2).map(x=>String(x).slice(0,160))}:null,zustand:__game.state().screen})",
    }


if __name__ == "__main__":
    v, aus = sys.argv[1], sys.argv[2]
    a = auftrag(v, sys.argv[3] if len(sys.argv) > 3 else "")
    with open(aus, "w") as f:
        json.dump(a, f, ensure_ascii=False, indent=1)
    print(aus, len(json.dumps(a)), "Zeichen")
