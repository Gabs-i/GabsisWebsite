// Matrizen (spaltenweise, 16 Werte, ab Stelle o) und Netze für Gegenstände in der Hand und am Boden.
import * as D from './daten.js';
import { T } from './texturen.js';
import { quaderVon, MUSTERMAUER } from './bauteile.js';

export function eins(m, o = 0) { for (let i = 0; i < 16; i++) m[o + i] = i % 5 === 0 ? 1 : 0; }
export function kopiere(m, o, q, p) { for (let i = 0; i < 16; i++) m[o + i] = q[p + i]; }
export function schiebe(m, x, y, z, o = 0) { for (let i = 0; i < 3; i++) m[o + 12 + i] += m[o + i] * x + m[o + 4 + i] * y + m[o + 8 + i] * z; }
export function skaliere(m, s, o = 0) { for (let i = 0; i < 12; i++) m[o + i] *= s; }
function drehe(m, w, a, b, o) { const c = Math.cos(w), s = Math.sin(w); for (let i = 0; i < 3; i++) { const u = m[o + a + i], v = m[o + b + i]; m[o + a + i] = u * c + v * s; m[o + b + i] = v * c - u * s; } }
export const drehX = (m, w, o = 0) => drehe(m, w, 4, 8, o), drehY = (m, w, o = 0) => drehe(m, w, 8, 0, o), drehZ = (m, w, o = 0) => drehe(m, w, 0, 4, o);

// Flächen eines Quaders: Normale, u- und v-Richtung (von außen gesehen nach rechts und oben)
export const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const U = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [1, 0, 0], [1, 0, 0], [-1, 0, 0]], V = [[0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [0, 1, 0], [0, 1, 0]];

// Sammelt Flächen im Format von Grafik.modell: Ort, uv, Schicht, Knochen, Seite, 0
export class Netz {
  constructor() { this.v = []; }
  quader(x, y, z, b, h, t, knochen, bild) {        // bild(Fläche) -> [Schicht, u-Breite, v-Höhe]
    const m = [x + b / 2, y + h / 2, z + t / 2], g = [b / 2, h / 2, t / 2];
    for (let f = 0; f < 6; f++) {
      const [s, bu, bv] = bild(f);
      for (let e = 0; e < 4; e++) {
        const su = e === 1 || e === 2 ? 1 : -1, sv = e >= 2 ? 1 : -1;
        for (let a = 0; a < 3; a++) this.v.push(m[a] + (N[f][a] + U[f][a] * su + V[f][a] * sv) * g[a]);
        this.v.push((su + 1) / 2 * bu, (1 - sv) / 2 * bv, s, knochen, f, 0);
      }
    }
    return this;
  }
  fertig(grafik) { return grafik.modell(new Float32Array(this.v), this.v.length / 36 * 6); }
}

// Netze der Gegenstände: ganze Blöcke als Würfel, alles andere als Bild mit Dicke. Mitte im Ursprung, Kantenlänge 1.
export class Dinge {
  constructor(grafik, symbole) { this.grafik = grafik; this.symbole = symbole; this.netze = new Map(); this.knochen = new Float32Array(160); }
  hole(id) {
    let n = this.netze.get(id); if (n) return n;
    const teil = D.DINGE[id].bau;
    if (teil && teil.art !== D.TUER && teil.art !== D.SCHEIBE && teil.art !== D.LEITER) {              // Treppe, Stufe, Falltür, Ziegel: aus Quadern
      const k = D.BLOECKE[id].k, q = teil.art === D.MAUER ? MUSTERMAUER : quaderVon(D.zusatz(teil.stoff, teil.art, 2), () => -1), hoch = teil.art === D.STUFE_ ? 0.25 : teil.art === D.KLAPPE ? 0.4 : 0; n = new Netz();
      for (const [x0, y0, z0, x1, y1, z1] of q) { const b = (x1 - x0) / 16, h = (y1 - y0) / 16, t = (z1 - z0) / 16; n.quader(x0 / 16 - 0.5, y0 / 16 - 0.5 + hoch, z0 / 16 - 0.5, b, h, t, 0, f => f === 2 || f === 3 ? [k[f - 2], b, t] : [k[2], f < 2 ? t : b, h]); }
      n = n.fertig(this.grafik); n.wuerfel = true; this.netze.set(id, n); return n;
    }
    const b = teil || D.DINGE[id].ei !== undefined ? null : D.BLOECKE[id], form = b ? D.FORM[id] : -1, netz = new Netz();
    if (form === 0 || form === D.F_TEPPICH) { const h = form ? 1 / 16 : 1; netz.quader(-0.5, form ? -0.1 : -0.5, -0.5, 1, h, 1, 0, f => [f === 2 ? b.k[0] : f === 3 ? b.k[1] : f === 5 && b.k.length > 3 ? b.k[3] : b.k[2], 1, f === 2 || f === 3 ? 1 : h]); } else this.bild(netz, this.symbole.schicht[id]);
    n = netz.fertig(this.grafik); n.wuerfel = form === 0 || form === D.F_TEPPICH; this.netze.set(id, n); return n;
  }
  bild(netz, schicht) {
    const T = this.symbole.mass, d = this.symbole.bilder, da = (x, y) => x >= 0 && y >= 0 && x < T && y < T && d[(schicht * T * T + y * T + x) * 4 + 3] > 100, v = netz.v, r = 0.035;
    const flaeche = (ecken, f) => { for (const [x, y, z, a, b] of ecken) v.push(x, y, z, a, b, schicht, 0, f, 0); };
    flaeche([[-0.5, -0.5, r, 0, 1], [0.5, -0.5, r, 1, 1], [0.5, 0.5, r, 1, 0], [-0.5, 0.5, r, 0, 0]], 4);
    flaeche([[0.5, -0.5, -r, 1, 1], [-0.5, -0.5, -r, 0, 1], [-0.5, 0.5, -r, 0, 0], [0.5, 0.5, -r, 1, 0]], 5);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {   // Ränder schließen, damit das Bild Dicke bekommt
      if (!da(x, y)) continue;
      // Kanten nehmen die Farbe von weiter innen, sonst sähe man dort nur den dunklen Umriss
      const x0 = x / T - 0.5, x1 = x0 + 1 / T, y1 = 0.5 - y / T, y0 = y1 - 1 / T; let a = 0, b = 0;
      const innen = (dx, dy) => { let n = 3 * T / 32; while (n > 0 && !da(x + dx * n, y + dy * n)) n--; a = (x + dx * n + 0.5) / T; b = (y + dy * n + 0.5) / T; return true; };
      if (!da(x + 1, y) && innen(-1, 0)) flaeche([[x1, y0, r, a, b], [x1, y0, -r, a, b], [x1, y1, -r, a, b], [x1, y1, r, a, b]], 0);
      if (!da(x - 1, y) && innen(1, 0)) flaeche([[x0, y0, -r, a, b], [x0, y0, r, a, b], [x0, y1, r, a, b], [x0, y1, -r, a, b]], 1);
      if (!da(x, y - 1) && innen(0, 1)) flaeche([[x0, y1, r, a, b], [x1, y1, r, a, b], [x1, y1, -r, a, b], [x0, y1, -r, a, b]], 2);
      if (!da(x, y + 1) && innen(0, -1)) flaeche([[x0, y0, -r, a, b], [x1, y0, -r, a, b], [x1, y0, r, a, b], [x0, y0, r, a, b]], 3);
    }
  }
  // Symbole eines anderen Texturpakets übernehmen: Netze entstehen neu
  wechsle(symbole) { this.symbole = symbole; for (const n of this.netze.values()) this.grafik.modellWeg(n); this.netze.clear(); }
  // m: Lage als Matrix ab Stelle 0
  zeichne(id, himmel, glut) { const n = this.hole(id); this.grafik.ding(n, this.knochen, himmel, glut, n.wuerfel ? this.grafik.tBau : this.grafik.tDing); }
}
