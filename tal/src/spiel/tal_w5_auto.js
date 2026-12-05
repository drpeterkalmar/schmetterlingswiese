// W5 (3): Automatik für schwächere Handys – reine Logik, ohne DOM und ohne three (Node-Test tests/node/test_tal_w5.mjs).
// Bleibt die Bildrate IM FLUG über ein ganzes Fenster von 5 s im Mittel unter 24 Bildern je Sekunde, sinkt die
// Pixeldichte um eine Stufe (1,5 → 1,25 → 1,0). Nie wieder hoch in derselben Sitzung (kein Hin und Her); der tiefste
// Wert wird vom Aufrufer fürs Gerät gemerkt (renderer_tal.js, localStorage wiese_tal_auto_dpr).
// Nicht gezählt wird (Fenster beginnt danach neu): außerhalb des Flugs (Menü, Pause, Ergebnis), Ladephasen (Tal im Bau,
// Vorwärmen), die ersten 3 s nach einem Weltwechsel oder einer Größenänderung (Shader, Hochladen), ein Tab im
// Hintergrund (nicht sichtbar) und jedes einzelne Bild ab 1 s (Tab-Wechsel, Pause des Browsers); nach dem Senken 2 s Ruhe.
export const AUTO_STUFEN = [1.5, 1.25, 1.0];
export const AUTO = { fenster: 5000, grenzeFps: 24, ruheNachWechsel: 3000, ruheNachSenken: 2000, langesBild: 1000 };

/** nächst tiefere Stufe unter d (oder null, wenn d schon auf der untersten liegt) */
export function tiefer(d) {
  for (const s of AUTO_STUFEN) if (s < d - 1e-6) return s;
  return null;
}

/**
 * @param o.start Pixeldichte beim Start (min aus Gerät, Stufe und gemerktem Wert)
 * @param o.an false = Automatik aus (Adresse auto=0 oder dpr=…)
 * @param o.opt Grenzen (Tests)
 */
export function neueAutomatik({ start = 1.5, an = true, grund = '', opt = {} } = {}) {
  const o = { ...AUTO, ...opt };
  const z = { an: !!an, grund: an ? '' : grund, start, dpr: start, fensterMs: 0, bilder: 0, ruheBis: -Infinity, fenster: 0, log: [] };
  const neu = () => { z.fensterMs = 0; z.bilder = 0; };
  z.log.push({ t: 0, was: an ? 'start' : 'aus', dpr: start, grund: z.grund || undefined });
  return {
    z,
    /**
     * Ein Bild. dtMs = Zeit seit dem letzten Bild, lage = { flug, sichtbar, laden, seitWechselMs }, jetzt = Uhr in ms.
     * Rückgabe: neue Pixeldichte, wenn jetzt gesenkt werden soll, sonst null.
     */
    bild(dtMs, lage, jetzt) {
      if (!z.an || tiefer(z.dpr) === null) return null;
      if (!lage || !lage.flug || !lage.sichtbar || lage.laden || lage.seitWechselMs < o.ruheNachWechsel || jetzt < z.ruheBis || !(dtMs > 0) || dtMs >= o.langesBild) { neu(); return null; }
      z.fensterMs += dtMs; z.bilder++;
      if (z.fensterMs < o.fenster) return null;
      const fps = Math.round((z.bilder * 10000) / z.fensterMs) / 10; // auf 0,1 gerundet (genau 24 bleibt 24, nicht 23,99999)
      z.fenster++;
      neu();
      if (!(fps < o.grenzeFps)) return null;
      const von = z.dpr, nach = tiefer(von);
      z.dpr = nach; z.ruheBis = jetzt + o.ruheNachSenken;
      z.log.push({ t: Math.round(jetzt), was: 'senke', fps, von, nach });
      return nach;
    },
  };
}
