// Fließendes Wasser. Eine Quelle ist ein Wasserblock ohne Zusatz, fließendes trägt seinen Stand im Zusatz: 1-7, 0 = fallend.
// Jede Zelle fragt ihre Nachbarn, wie hoch das Wasser bei ihr stehen soll; ohne Zufluss versiegt es wieder.
import * as D from './daten.js';

const TAKT = 0.24, JE_TAKT = 500, NX = [1, -1, 0, 0], NZ = [0, 0, 1, -1], GEGEN = [1, 0, 3, 2];
export const QUELLE = 8, FALL = 9;
const nr = (x, y, z) => ((x + 2097152) * 4194304 + (z + 2097152)) * 256 + y;

// Wasserstand einer Zelle: 0 = trocken, 1-7 fließend, 8 = Quelle, 9 = fallend
export function stand(welt, x, y, z) { if (!D.NASS[welt.roh(x, y, z)]) return 0; const s = welt.flussstufe(x, y, z); return s < 0 ? QUELLE : s === 0 ? FALL : s; }
// Höhe des Spiegels in der Zelle, 0..1
export function hoehe(welt, x, y, z) { const s = stand(welt, x, y, z); return s === 0 ? 0 : s === FALL || D.NASS[welt.roh(x, y + 1, z)] ? 1 : s * 0.109375; }
// Liegt der Punkt im Wasser? Quellen gelten als randvoll
export function nassBei(welt, x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); if (!D.NASS[welt.roh(ix, iy, iz)]) return false;
  const s = welt.flussstufe(ix, iy, iz); return s <= 0 || y - iy < s * 0.109375 || D.NASS[welt.roh(ix, iy + 1, iz)] === 1;
}
const dicht = b => D.FEST[b] === 1 || D.FORM[b] === D.F_TOR;
// Strömung an einer Zelle, Länge 0..1; schreibt x und z in aus
export function stroemung(welt, x, y, z, aus) {
  aus[0] = aus[1] = 0; const s = stand(welt, x, y, z); if (s === 0) return false; const h = Math.min(s, QUELLE); let fliesst = s < QUELLE;
  for (let r = 0; r < 4; r++) {
    const a = x + NX[r], c = z + NZ[r], n = stand(welt, a, y, c); let d = 0;
    if (n) { d = h - Math.min(n, QUELLE); if (n < QUELLE) fliesst = true; } else if (!dicht(welt.roh(a, y, c)) && s !== FALL) { const u = stand(welt, a, y - 1, c); if (u && u !== QUELLE) { d = h; fliesst = true; } }
    aus[0] += NX[r] * d; aus[1] += NZ[r] * d;
  }
  if (!fliesst) { aus[0] = aus[1] = 0; return false; } const l = Math.hypot(aus[0], aus[1]); if (l < 0.01) { aus[0] = aus[1] = 0; return false; } aus[0] /= l; aus[1] /= l; return true;
}
// Entsteht hier eine neue Quelle? Zwischen zwei Quellen auf festem Grund oder ruhigem Wasser
export function quelltHier(welt, x, y, z) {
  let n = 0; for (let r = 0; r < 4; r++) if (stand(welt, x + NX[r], y, z + NZ[r]) === QUELLE) n++; if (n < 2) return false;
  return dicht(welt.roh(x, y - 1, z)) || stand(welt, x, y - 1, z) === QUELLE;
}

export class Wasser {
  constructor(welt, tu) { this.welt = welt; this.tu = tu; this.offen = new Map(); this.ruht = new Map(); this.uhr = 0; this.warte = 0; this.wege = new Map(); this.faelle = new Map(); this.laut = 0; }
  leere() { this.offen.clear(); this.ruht.clear(); this.faelle.clear(); this.uhr = this.warte = 0; }
  weckeSpaeter(x, y, z) { this.ruht.set(nr(x, y, z), [x, y, z]); }
  merke(x, y, z) { const k = nr(x, y, z); if (!this.offen.has(k)) this.offen.set(k, [x, y, z]); }

  // nach jeder Blockänderung: alles, was davon abhängt, neu fragen
  geaendert(x, y, z, alt, neu) {
    const w = this.welt; let da = D.NASS[alt] || D.NASS[neu]; const um = (a, u, c) => {
      if (!D.NASS[w.roh(a, u, c)]) return; da = 1; if (w.flussstufe(a, u, c) >= 0) this.merke(a, u, c);
      if (u > 1) this.merke(a, u - 1, c); for (let r = 0; r < 4; r++) this.merke(a + NX[r], u, c + NZ[r]);
    };
    um(x, y, z); um(x, y + 1, z); um(x, y - 1, z); for (let r = 0; r < 4; r++) um(x + NX[r], y, z + NZ[r]);
    if (da) { this.merke(x, y, z); if (y > 1) this.merke(x, y - 1, z); for (let r = 0; r < 4; r++) this.merke(x + NX[r], y, z + NZ[r]); }
  }

  schritt(dt) {
    this.warte += dt; if (this.warte > 3) { this.warte = 0; for (const [k, p] of this.ruht) if (this.welt.bereit(p[0], p[2])) { this.ruht.delete(k); this.offen.set(k, p); } }
    if (this.offen.size === 0) { this.uhr = 0; return; } this.uhr -= dt; if (this.uhr > 0) return; this.uhr = TAKT; this.wege.clear();
    const l = []; for (const [k, p] of this.offen) { this.offen.delete(k); l.push(p); if (l.length >= JE_TAKT) break; }
    let neu = null; for (const [x, y, z] of l) if (this.rechne(x, y, z)) neu = [x, y, z]; if (neu) this.tu.klang('wasser', neu[0] + 0.5, neu[1] + 0.5, neu[2] + 0.5);
  }
  rechne(x, y, z) {
    const w = this.welt; if (y < 1 || y >= D.CH - 1) return false; if (!w.bereit(x, z)) { this.weckeSpaeter(x, y, z); return false; }
    const b = w.roh(x, y, z), k = nr(x, y, z); if (dicht(b)) { this.faelle.delete(k); return false; } const ist = stand(w, x, y, z); if (ist === QUELLE) { this.faelle.delete(k); return false; }
    let soll = 0;
    if (quelltHier(w, x, y, z)) soll = QUELLE;
    else if (D.NASS[w.roh(x, y + 1, z)]) soll = FALL;
    else for (let r = 0; r < 4; r++) {
      const a = x + NX[r], c = z + NZ[r]; if (!w.bereit(a, c)) { if (ist) { this.weckeSpaeter(x, y, z); return false; } continue; }
      const n = Math.min(QUELLE, stand(w, a, y, c)); if (n - 1 <= soll) continue; const u = w.roh(a, y - 1, c);
      if (!(dicht(u) || (D.NASS[u] && stand(w, a, y, c) === QUELLE))) continue;   // über einem Loch fällt es nur
      if (this.weg(a, y, c) >> GEGEN[r] & 1) soll = n - 1;
    }
    const faellt = soll === FALL && w.flussstufe(x, y - 1, z) !== 0; if (faellt) this.faelle.set(k, [x, y, z]); else this.faelle.delete(k);
    if (soll === ist) return false;
    if (b !== D.LUFT && !D.NASS[b]) this.tu.raeume(x, y, z);
    w.setze(x, y, z, soll === 0 ? D.LUFT : soll === QUELLE ? D.WASSER : D.fliessend(soll === FALL ? 0 : soll)); this.tu.stuetze(x, y, z); return soll > ist;
  }
  // Wohin eine Zelle abfließt: in die Richtungen mit dem kürzesten Weg zu einer Kante, sonst überallhin
  weg(x, y, z) {
    const k = nr(x, y, z), da = this.wege.get(k); if (da !== undefined) return da; let best = 9, bits = 0;
    for (let r = 0; r < 4; r++) { const a = x + NX[r], c = z + NZ[r]; if (!this.offenFuer(a, y, c)) continue; const d = this.kante(a, y, c, 1, r); if (d < best) { best = d; bits = 0; } if (d === best) bits |= 1 << r; }
    this.wege.set(k, bits); return bits;
  }
  offenFuer(x, y, z) { return !dicht(this.welt.roh(x, y, z)) && stand(this.welt, x, y, z) !== QUELLE; }
  kante(x, y, z, tief, her) {
    if (!dicht(this.welt.roh(x, y - 1, z))) return tief; if (tief >= 4) return 9; let d = 9;
    for (let r = 0; r < 4; r++) if (r !== GEGEN[her] && this.offenFuer(x + NX[r], y, z + NZ[r])) d = Math.min(d, this.kante(x + NX[r], y, z + NZ[r], tief + 1, r)); return d;
  }

  // Gischt und Rauschen, wo Wasser aufschlägt
  gischt(dt, ort, splitter, klang) {
    this.laut -= dt; let nah = 1e9, best = null;
    for (const p of this.faelle.values()) {
      const d = (p[0] - ort.x) ** 2 + (p[1] - ort.y) ** 2 + (p[2] - ort.z) ** 2; if (d < nah) { nah = d; best = p; } if (d > 900 || Math.random() > dt * 9) continue;
      splitter.schaum(p[0] + Math.random(), p[1] + 0.15 + Math.random() * 0.3, p[2] + Math.random(), this.welt.lichtBei(p[0], p[1], p[2]));
    }
    if (best && nah < 400 && this.laut <= 0) { this.laut = 0.7; klang('wasser', best[0] + 0.5, best[1] + 0.5, best[2] + 0.5); }
  }
}
