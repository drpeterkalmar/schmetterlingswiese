#!/usr/bin/env python3
"""W3 – Foto-Aufträge für den Mac mini (werkbank/mac_foto.py), immer dieselben Motive (Vorher/Nachher vergleichbar).

  python3 tal/tools/w3_auftrag.py <variante> <ausgabe.json> [zusatz-parameter]

Varianten:
  tal      – Spiel im Tal (?welt=tal&q=handy&nosw&bild), 5 Motive: wiese_ziel, figur_nah, tier_nah, abend_ziel, werkstatt
  alt      – dasselbe ohne welt=tal (heutige Welt, Vergleich der Figuren)
  tal_ab   – Tal, A/B in EINER Sitzung (Schalter __talKern.w3(an)): wiese_ziel an/aus, figur_nah aus/an, abend_ziel an/aus
  tal_ab2  – Tal, A/B: tier_nah an/aus, werkstatt aus/an, teich an/aus (Mission 3-1)
  tal_ab3  – wie tal_ab, statt Abend Tiefflug 1 m (Schatten an der Figur) an/aus
  tal_end  – Schlusslauf: Tiefflug an/aus, Figur nah aus/an, Tier nah, Werkstatt (Tal, W3 an)
  tal_guide – Tal, ganze Seite (Zielanzeige): Stern an/aus, Randpfeil aus/an (Figur 1,9 rad weggedreht), Abend-Stern an/aus
Zusatz-Parameter (z. B. "w3=0") werden an die Adresse gehängt.

Motive (alle eingefroren, Kamera über __app.camera, darst.bereit = false, damit die Darstellung die Kamera nicht
zurücksetzt; Hinweis-/Toast-Zeilen per CSS aus):
  wiese_ziel  Mission 1-2 (Besuchen + Tropfen), Figur 16 m vor dem nächsten Ziel (Tier), 2,6 m über dessen Boden, Blick
              aufs Ziel, 0,5 s Spielzeit für die Spielkamera, dann eingefroren
  figur_nah   gleiche Szene, Kamera 2,4 m schräg vorn (Gierwinkel + 2,3 rad), 0,55 m über der Figur, Sichtwinkel 50°
  tier_nah    nächstes Tier, Kamera schräg vorn auf 1 m + 2,6 × Größe, 0,8 × Größe + 0,3 m hoch
  abend_ziel  Mission 5-1 (Glühwürmchen, 20:20), Figur 13 m vor dem nächsten Glühwürmchen, 0,3 m darüber
  werkstatt   Werkstatt (Vorschau der Figur im Querformat)
"""
import json
import sys

BASIS = "https://drpeterkalmar.github.io/spiele-probe/wiese-talspiel/"

HELFER = r"""(()=>{document.head.insertAdjacentHTML('beforeend','<style>#hint,#toast,.mtoast{display:none!important}</style>');
__app.progress.cur||(__app.progress.create('Testkind'),__app.setLookFromProfile());
window.W3={
vor(d,h){const g=__app.game,pl=__app.player,p=g.guideTarget();if(!p)return 'kein Ziel';const dx=p.x-pl.pos.x,dz=p.z-pl.pos.z,L=Math.hypot(dx,dz)||1;const v=pl.pos.clone().set(p.x-dx/L*d,p.y+h,p.z-dz/L*d);pl.reset(v,Math.atan2(dx,dz));window.__t0=__app.t;return [p.x,p.y,p.z,v.x,v.y,v.z].map(n=>+n.toFixed(1))},
stopp(){__game.freeze(true);__app.darst.bereit=false;const c=__app.camera;W3.cam={p:c.position.clone(),q:c.quaternion.clone(),f:c.fov};return true},
zurueck(){const c=__app.camera,k=W3.cam;if(k){c.position.copy(k.p);c.quaternion.copy(k.q);c.fov=k.f;c.updateProjectionMatrix()}return 1},
weiter(){__game.freeze(false);window.__w3a=null;return 1},
proj(v){const q=v.clone().project(__app.camera);return [Math.round((q.x+1)/2*innerWidth),Math.round((1-q.y)/2*innerHeight)]},
merk(n){const p=__app.player.pos,t=__app.game.guideTarget&&__app.game.guideTarget();W3.log.push({n,figur:W3.proj(p),ziel:t?W3.proj(t):null,pos:[p.x,p.y,p.z].map(x=>+x.toFixed(2)),k:window.__talKern?{st:__talKern.stunde,w3:__talKern.w3an}:null});return 1},
log:[]};
__game.start('1-2','leicht');return 1})()"""

NAH = r"""(()=>{W3.merk('wiese_ziel');const pl=__app.player,c=__app.camera,p=pl.pos;const a=pl.yaw+2.3,d=2.4;
c.position.set(p.x+Math.sin(a)*d,p.y+0.55,p.z+Math.cos(a)*d);c.lookAt(p.x,p.y-0.05,p.z);c.fov=50;c.updateProjectionMatrix();return W3.proj(p)})()"""

TIER = r"""(()=>{const L=(__app.game.animals&&__app.game.animals.list)||[],pl=__app.player;if(!L.length)return 'keine Tiere';
let a=L[0];for(const b of L)if(b.pos.distanceTo(pl.pos)<a.pos.distanceTo(pl.pos))a=b;
const c=__app.camera,p=a.pos,s=a.scale||1,y=(a.yaw||0)+0.9,d=2.6*s+1;
c.position.set(p.x+Math.sin(y)*d,p.y+0.8*s+0.3,p.z+Math.cos(y)*d);c.lookAt(p.x,p.y+0.35*s,p.z);c.fov=50;c.updateProjectionMatrix();
W3.log.push({n:'tier_nah',art:a.kind,tier:W3.proj(p),pos:[p.x,p.y,p.z].map(x=>+x.toFixed(2)),s:+s.toFixed(2)});return a.kind})()"""

ABEND = r"""(W3.weiter(),__game.start('5-1','leicht'),1)"""
WERK = r"""(W3.merk('abend_ziel'),W3.weiter(),__app.toShowcase('wardrobe'),__game.show('wardrobe'),window.__t1=__app.t,1)"""


def ziel_bed(level, d, h):
    return (f"__game.state().level==='{level}'&&__game.state().game==='play'&&"
            f"(window.__w3a||(window.__w3a=W3.vor({d},{h})))&&__app.t>__t0+0.5&&W3.stopp()")


def auftrag(variante, zusatz=""):
    tal = variante.startswith("tal")
    # tonlos (Test-Hebel in tal_kern.js): Klänge nur 0,25 s vorgerendert – spart Speicher am Mac (Läufe 1–3 brachen wegen
    # Speicherdruck ab); ändert nichts am Bild
    q = "?welt=tal&q=handy&nosw&bild&tonlos" if tal else "?nosw&bild"
    if zusatz:
        q += "&" + zusatz
    bereit = ("window.__talKern&&__talKern.fertig===true&&window.__game&&window.__app&&__app.frames>2" if tal
              else "window.__game&&window.__app&&__app.frames>60")
    schritte = [
        {"name": "wiese_ziel", "vor": HELFER, "bedingung": ziel_bed("1-2", 16, 2.6), "warte_s": 20},
        {"name": "figur_nah", "vor": NAH},
        {"name": "tier_nah", "vor": TIER},
        {"name": "abend_ziel", "vor": ABEND, "bedingung": ziel_bed("5-1", 13, 0.3), "warte_s": 15},
        {"name": "werkstatt", "vor": WERK, "bedingung": "__app.ui.current==='wardrobe'&&__app.t>__t1+1.2", "warte_s": 6},
    ]
    if variante == "tal_ab":
        aus = "(__talKern.w3(false),1)"
        an = "(__talKern.w3(true),1)"
        # Reihenfolge nach Wichtigkeit (Läufe am Mac brechen bei Speicherdruck oft nach 35–45 s ab): erst die Bilder „an“
        schritte = [
            {"name": "wiese_ziel_an", "vor": HELFER, "bedingung": ziel_bed("1-2", 16, 2.6), "warte_s": 20},
            {"name": "figur_nah_an", "vor": NAH},
            {"name": "figur_nah_aus", "vor": aus},
            {"name": "wiese_ziel_aus", "vor": "(W3.zurueck(),1)"},
            {"name": "abend_ziel_an", "vor": "(__talKern.w3(true)," + ABEND[1:], "bedingung": ziel_bed("5-1", 13, 0.3), "warte_s": 15},
            {"name": "abend_ziel_aus", "vor": aus},
        ]
    if variante == "tal_ab3":
        # wie tal_ab (r6), statt Abend ein Tiefflug (1 m über dem Boden am Tier): zeigt den Kontaktschatten an der Figur
        schritte = auftrag("tal_ab")["schritte"][:4] + [
            {"name": "tief_an", "vor": "(__talKern.w3(true),W3.weiter(),1)",
             "bedingung": "(window.__w3a||(window.__w3a=W3.vor(9,1.0)))&&__app.t>__t0+0.5&&W3.stopp()", "warte_s": 10},
            {"name": "tief_aus", "vor": "(__talKern.w3(false),1)"},
        ]
    if variante == "tal_end":
        # Schlusslauf (Stand 1fb9a65): Tiefflug 1,2 m (Schatten neben der Figur im Spielbild) an/aus, Nahaufnahme an derselben
        # Stelle aus/an, Tier nah und Werkstatt mit den Werten nach r8
        aus = "(__talKern.w3(false),1)"
        schritte = [
            {"name": "tief_an", "vor": HELFER, "bedingung": ziel_bed("1-2", 9, 1.2), "warte_s": 20},
            {"name": "tief_aus", "vor": aus},
            {"name": "figur_nah_aus", "vor": NAH},
            {"name": "figur_nah_an", "vor": "(__talKern.w3(true),1)"},
            {"name": "tier_nah_an", "vor": "(" + TIER + ",1)"},
            {"name": "werkstatt_an", "vor": "(W3.merk('tier'),W3.weiter(),__app.toShowcase('wardrobe'),__game.show('wardrobe'),window.__t1=__app.t,1)",
             "bedingung": "__app.ui.current==='wardrobe'&&__app.t>__t1+1.2&&W3.stopp()", "warte_s": 8},
        ]
    if variante == "tal_end2":
        # Schlusslauf 2 (nach r9: weicherer Schatten, Lichthof-Mindestgröße 0,09): Tiefflug, Wiese mit Ziel, Tier – je an/aus
        aus = "(__talKern.w3(false),1)"
        schritte = [
            {"name": "tief_an", "vor": HELFER, "bedingung": ziel_bed("1-2", 9, 1.2), "warte_s": 20},
            {"name": "tief_aus", "vor": aus},
            {"name": "wiese_ziel_an", "vor": "(__talKern.w3(true),W3.weiter(),1)", "bedingung": ziel_bed("1-2", 16, 2.6), "warte_s": 10},
            {"name": "wiese_ziel_aus", "vor": aus},
            {"name": "tier_nah_an", "vor": "(__talKern.w3(true)," + TIER + ",1)"},
            {"name": "tier_nah_aus", "vor": aus},
        ]
    if variante == "tal_ab2":
        aus = "(__talKern.w3(false),1)"
        schritte = [
            {"name": "tier_nah_an", "vor": HELFER, "bedingung": "(" + ziel_bed("1-2", 16, 2.6) + ")&&(" + TIER + ",true)", "warte_s": 20},
            {"name": "tier_nah_aus", "vor": aus},
            {"name": "werkstatt_an", "vor": "(__talKern.w3(true),W3.weiter(),__app.toShowcase('wardrobe'),__game.show('wardrobe'),window.__t1=__app.t,1)",
             "bedingung": "__app.ui.current==='wardrobe'&&__app.t>__t1+1.2&&W3.stopp()", "warte_s": 8},
            {"name": "werkstatt_aus", "vor": "(__talKern.w3(false),__game.freeze(false),window.__t1=__app.t,1)",
             "bedingung": "__app.t>__t1+0.3&&W3.stopp()", "warte_s": 5},
            {"name": "teich_an", "vor": "(W3.merk('werkstatt'),__talKern.w3(true),W3.weiter(),__game.start('3-1','leicht'),1)", "bedingung": ziel_bed("3-1", 14, 0.4), "warte_s": 15},
            {"name": "teich_aus", "vor": "(W3.merk('teich'),__talKern.w3(false),1)"},
        ]
    if variante == "tal_guide":
        aus = "(__talKern.w3(false),1)"
        an = "(__talKern.w3(true),1)"
        dreh = "(W3.weiter(),__app.player.yaw+=1.9,window.__t1=__app.t,1)"
        schritte = [
            {"name": "stern_an", "vor": HELFER, "bedingung": ziel_bed("1-2", 16, 2.6), "warte_s": 20},
            {"name": "stern_aus", "vor": aus},
            {"name": "pfeil_aus", "vor": dreh, "bedingung": "__app.t>__t1+1.2&&W3.stopp()", "warte_s": 8},
            {"name": "pfeil_an", "vor": an},
            {"name": "abend_stern_an", "vor": ABEND, "bedingung": ziel_bed("5-1", 13, 0.3), "warte_s": 15},
            {"name": "abend_stern_aus", "vor": aus},
        ]
    for s in schritte:
        for k in ("vor", "bedingung"):
            if k in s:
                assert len(s[k]) <= 2000, (s["name"], k, len(s[k]))
    return {
        "id": "w3-" + variante,
        "url": BASIS + q,
        "bedingung": bereit,
        "warte_s": 60,
        "abstand_ms": 1200,
        "breite": 844,
        "hoehe": 390,
        "dpr": 1,
        "handy": True,
        "qualitaet": 0.9,
        "quelle": "seite" if variante == "tal_guide" else "canvas",
        "schritte": schritte,
        "info": "({log:(window.W3&&W3.log)||null,fehler:(window.__errors||[]).slice(0,5).map(String),"
                "kern:window.__talKern?{stunde:__talKern.stunde,welt:__talKern.welt,bereitMs:(__talKern.timings||{}).bereitMs,"
                "fehler:(__talKern.fehler||[]).slice(0,3),w3:__talKern.w3an}:null,frames:__app.frames,"
                "zustand:__game.state().screen})",
    }


if __name__ == "__main__":
    v, aus = sys.argv[1], sys.argv[2]
    a = auftrag(v, sys.argv[3] if len(sys.argv) > 3 else "")
    with open(aus, "w") as f:
        json.dump(a, f, ensure_ascii=False, indent=1)
    print(aus, len(json.dumps(a)), "Zeichen")
