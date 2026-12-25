// Einstellungen für Grafik, Töne und Tastatur mit Werkseinstellungen. Gelten für alle Welten.
import { STILE } from './grafik.js';
const ORT = 'quadrat-land-einstellungen';
export const STANDARD = {
  grafik: { sicht: 12, fern: 3000, pflanzen: 8, schaerfe: 100, sichtfeld: 70, helligkeit: 30, regen: 70, texturen: 1, stil: 1, schatten: 64, weich: true, laub: true, wolken: true, fluessig: true, hell: false },
  toene: { gesamt: 70, tiere: 40, bloecke: 70, schritte: 50, sonst: 70, musik: 50, musikAn: true },
  tasten: {
    vor: 'KeyW', zurueck: 'KeyS', links: 'KeyA', rechts: 'KeyD', springen: 'Space', sinken: 'KeyC', sprinten: 'ShiftLeft', inventar: 'KeyE', werfen: 'KeyQ', chat: 'KeyT', ansicht: 'F5', foto: 'F2', leistung: 'F3',
    fach1: 'Digit1', fach2: 'Digit2', fach3: 'Digit3', fach4: 'Digit4', fach5: 'Digit5', fach6: 'Digit6', fach7: 'Digit7', fach8: 'Digit8', fach9: 'Digit9' },
  maus: { tempo: 100 },
};
// Regler: Gruppe, Name, Beschriftung, von, bis, Schritt, Einheit
const REGLER = {
  grafik: [['grafik', 'sicht', 'Detailgetreu bis', 4, 32, 1, ' Chunks'], ['grafik', 'fern', 'Grob weiter bis', 0, 6000, 250, ' Blöcke'], ['grafik', 'pflanzen', 'Gräser sichtbar bis', 2, 16, 1, ' Chunks'], ['grafik', 'schaerfe', 'Bildauflösung', 50, 100, 5, ' %'], ['grafik', 'sichtfeld', 'Sichtfeld', 55, 100, 1, '°'], ['grafik', 'helligkeit', 'Helligkeit', 0, 100, 5, ' %'], ['grafik', 'regen', 'Regen und Schnee', 0, 100, 10, ' %'], ['grafik', 'schatten', 'Sonnenschatten bis', 0, 96, 16, ' Blöcke']],
  toene: [['toene', 'gesamt', 'Gesamtlautstärke', 0, 100, 5, ' %'], ['toene', 'musik', 'Musik', 0, 100, 5, ' %'], ['toene', 'tiere', 'Tiere', 0, 100, 5, ' %'], ['toene', 'bloecke', 'Abbauen und Setzen', 0, 100, 5, ' %'], ['toene', 'schritte', 'Schritte', 0, 100, 5, ' %'], ['toene', 'sonst', 'Übriges', 0, 100, 5, ' %']],
  tastatur: [['maus', 'tempo', 'Mausempfindlichkeit', 10, 300, 5, ' %']],
};
// Auswahl: Gruppe, Name, Beschriftung, Möglichkeiten
const AUSWAHL = { grafik: [['grafik', 'texturen', 'Texturen', ['Klassisch', 'Modern']], ['grafik', 'stil', 'Licht', STILE.map(s => s.name)]], toene: [], tastatur: [] };
// Schalter: Gruppe, Name, Beschriftung
const SCHALTER = { grafik: [['grafik', 'weich', 'Weiches Licht (Schatten in Ecken)'], ['grafik', 'laub', 'Buschiges Laub'], ['grafik', 'wolken', 'Wolken'], ['grafik', 'fluessig', 'Auflösung bei wenig FPS automatisch senken'], ['grafik', 'hell', 'Full Bright (immer alles hell)']], toene: [['toene', 'musikAn', 'Musik passend zu Landschaft und Tageszeit']], tastatur: [] };
export const AKTIONEN = { vor: 'Vorwärts', zurueck: 'Rückwärts', links: 'Nach links', rechts: 'Nach rechts', springen: 'Springen, steigen', sinken: 'Sinken, tauchen', sprinten: 'Sprinten, im Flug sinken', inventar: 'Inventar', werfen: 'Wegwerfen (mit Strg alles)', chat: 'Chat', ansicht: 'Ansicht wechseln', foto: 'Screenshot', leistung: 'Koordinaten und Leistung' };
for (let i = 1; i < 10; i++) AKTIONEN['fach' + i] = 'Schnellleiste ' + i;

// Beide Umschalt- und Strg-Tasten gelten als dieselbe Taste
export const norm = code => code === 'ShiftRight' ? 'ShiftLeft' : code === 'ControlRight' ? 'ControlLeft' : code;
const NAMEN = { Space: 'Leertaste', ShiftLeft: 'Umschalt', ControlLeft: 'Strg', AltLeft: 'Alt', AltRight: 'Alt Gr', Tab: 'Tab', Enter: 'Eingabe', NumpadEnter: 'Eingabe (Ziffernblock)', Backspace: 'Rücktaste', CapsLock: 'Feststelltaste', ArrowUp: 'Pfeil hoch', ArrowDown: 'Pfeil runter', ArrowLeft: 'Pfeil links', ArrowRight: 'Pfeil rechts',
  Delete: 'Entf', Insert: 'Einfg', Home: 'Pos1', End: 'Ende', PageUp: 'Bild hoch', PageDown: 'Bild runter', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num ,' };
let belegung = null;                                // Beschriftung der angeschlossenen Tastatur (Y und Z sind je nach Land vertauscht)
export async function ladeBelegung() { try { belegung = await navigator.keyboard.getLayoutMap(); } catch { /* ohne Auskunft gelten die Kürzel */ } }
export function tastenname(code) {
  if (NAMEN[code]) return NAMEN[code]; if (/^F\d+$/.test(code)) return code; if (code.startsWith('Digit')) return code[5]; if (/^Numpad\d$/.test(code)) return 'Num ' + code[6];
  const b = belegung && belegung.get(code); return (b || code.replace(/^Key/, '')).toUpperCase();
}

const $ = id => document.getElementById(id);
const neu = (art, klasse, text) => { const e = document.createElement(art); if (klasse) e.className = klasse; if (text !== undefined) e.textContent = text; return e; };

export class Einstellungen {
  constructor() {
    this.w = structuredClone(STANDARD); this.beiAenderung = () => {}; this.beiRegler = () => {}; this.warte = null; this.teil = 'grafik'; this.frage = false;
    try {
      const d = JSON.parse(localStorage.getItem(ORT) || '{}'), alt = +localStorage.getItem('quadrat-land-sichtweite');
      if (!d.grafik && alt >= 4 && alt <= 16) this.w.grafik.sicht = Math.round(alt);
      for (const g in this.w) for (const n in this.w[g]) if (d[g] && typeof d[g][n] === typeof this.w[g][n]) this.w[g][n] = d[g][n];
      if (d.tasten && !d.tasten.werfen) { const t = this.w.tasten, frei = c => !Object.keys(t).some(a => a !== 'werfen' && t[a] === c); t.werfen = ['KeyQ', 'KeyG', 'KeyX', 'KeyR', 'KeyV', 'Backspace'].find(frei) || 'KeyQ'; }   // neue Aktion, ohne eine eigene Belegung zu verdrängen
      for (const t in REGLER) for (const [g, n, , von, bis] of REGLER[t]) if (!(this.w[g][n] >= von && this.w[g][n] <= bis)) this.w[g][n] = STANDARD[g][n];
    } catch { this.w = structuredClone(STANDARD); }
  }
  merke() { try { localStorage.setItem(ORT, JSON.stringify(this.w)); } catch { /* gilt dann bis zum Schließen */ } this.beiAenderung(); }
  setze(gruppe, name, wert) { this.w[gruppe][name] = wert; this.merke(); this.zeige(); }
  // Aktion zu einer gedrückten Taste
  aktion(code) { for (const a in this.w.tasten) if (this.w.tasten[a] === code) return a; return ''; }
  name(a) { return tastenname(this.w.tasten[a]); }

  baue() {
    for (const t of ['grafik', 'toene', 'tastatur']) {
      const e = $('e_' + t);
      for (const [g, n, text, von, bis, schritt, einheit] of REGLER[t]) {
        const l = neu('label', 'sicht'), s = neu('span'), z = neu('b'), i = neu('input'); s.append(text + ': ', z); i.type = 'range'; i.min = von; i.max = bis; i.step = schritt; i.dataset.regler = g + '.' + n; z.dataset.einheit = einheit;
        i.oninput = () => { this.w[g][n] = +i.value; this.merke(); this.zeige(); }; i.onchange = () => this.beiRegler(g, n); l.append(s, i); e.append(l);
      }
      for (const [g, n, text, was] of AUSWAHL[t]) { const z = neu('div', 'auswahl'), l = neu('div'); z.append(neu('span', '', text)); was.forEach((name, i) => { const b = neu('button', '', name); b.type = 'button'; b.dataset.wahl = g + '.' + n; b.dataset.wert = i; b.onclick = () => { this.w[g][n] = i; this.merke(); this.zeige(); }; l.append(b); }); z.append(l); e.prepend(z); }
      for (const [g, n, text] of SCHALTER[t]) { const z = neu('div', 'schalter'), b = neu('button'); b.type = 'button'; b.dataset.schalter = g + '.' + n; b.setAttribute('aria-label', text); b.onclick = () => { this.w[g][n] = !this.w[g][n]; this.merke(); this.zeige(); }; z.append(neu('span', '', text), b); e.append(z); }
      $('t_' + t).onclick = () => { this.teil = t; this.abbrechen(); this.zeige(); };
    }
    const g = neu('div', 'belegung'); for (const a in AKTIONEN) { const z = neu('div'), b = neu('button', 'ruhig'); b.dataset.taste = a; b.onclick = () => { this.warte = this.warte === a ? null : a; b.blur(); this.zeige(); }; z.append(neu('span', '', AKTIONEN[a]), b); g.append(z); } $('e_tastatur').append(g);
    $('eWerk').onclick = () => { if (!this.frage) { this.frage = true; this.zeige(); return; } this.w = structuredClone(STANDARD); this.abbrechen(); this.merke(); this.zeige(); };
    // Beim Belegen gehört der nächste Tastendruck dieser Seite
    addEventListener('keydown', e => {
      if (!this.warte) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
      const c = norm(e.code); if (c === 'Escape') { this.abbrechen(); this.zeige(); return; } if (!c || c.startsWith('Meta')) return;
      const t = this.w.tasten, war = this.aktion(c); if (war && war !== this.warte) t[war] = t[this.warte];   // schon vergeben: die beiden tauschen
      t[this.warte] = c; this.warte = null; this.merke(); this.zeige();
    }, true);
  }
  abbrechen() { this.warte = null; this.frage = false; }
  zeige() {
    for (const t of ['grafik', 'toene', 'tastatur']) { $('e_' + t).style.display = t === this.teil ? (t === 'grafik' ? 'grid' : 'flex') : 'none'; $('t_' + t).setAttribute('aria-pressed', t === this.teil); }
    for (const i of document.querySelectorAll('[data-regler]')) { const [g, n] = i.dataset.regler.split('.'), z = i.parentElement.querySelector('b'); i.value = this.w[g][n]; z.textContent = (n === 'schatten' || n === 'fern' || n === 'regen') && !this.w[g][n] ? 'aus' : i.dataset.regler === 'grafik.helligkeit' && this.w[g][n] % 50 === 0 ? ['Düster', 'Mittel', 'Hell'][this.w[g][n] / 50] : this.w[g][n] + z.dataset.einheit; }
    for (const b of document.querySelectorAll('[data-wahl]')) { const [g, n] = b.dataset.wahl.split('.'); b.setAttribute('aria-pressed', this.w[g][n] === +b.dataset.wert); }
    for (const b of document.querySelectorAll('[data-schalter]')) { const [g, n] = b.dataset.schalter.split('.'); b.textContent = this.w[g][n] ? 'An' : 'Aus'; b.setAttribute('aria-pressed', this.w[g][n]); }
    for (const b of document.querySelectorAll('[data-taste]')) { const an = this.warte === b.dataset.taste; b.textContent = an ? 'Taste drücken …' : this.name(b.dataset.taste); b.classList.toggle('wartet', an); }
    $('eWerk').textContent = this.frage ? 'Wirklich alles zurücksetzen?' : 'Werkseinstellungen'; $('eWerk').classList.toggle('rot', this.frage);
  }
}
