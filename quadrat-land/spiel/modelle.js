// Tiere und Gegner: Modelle aus Quadern und Eigenschaften der Arten. Das Verhalten steht in kreaturen.js.
import { FELL } from './texturen.js';
import { WIESE, WALD, BERGE, WUESTE, SCHNEEGEBIET, SEE, MOOR, WEITE, HUEGEL, ALPEN, GLETSCHER, FICHTENWALD, SEICHT, BUCHENWALD, MISCHWALD, AUWALD, BERGWALD, ALM, FOEHRENWALD, STEPPE, STREUOBST } from './welt-gen.js';

// Maße in 1/16 Block, Blickrichtung -z. Knochen: 0 Rumpf, 1 Kopf, 2-5 Beine, 6 Schwanz, 7/8 Flügel, 9 Hörner (wie der Kopf, fehlen Jungtieren)
// Größere Quader werden abgerundet: mehrere ineinanderliegende Quader mit unterschiedlich weit eingezogenen Kanten
const RUND = [[0, 2, 2], [2, 0, 2], [2, 2, 0]], RUND_FEIN = [[0, 2, 2], [2, 0, 2], [2, 2, 0], [1, 1, 2], [1, 2, 1], [2, 1, 1]];
const wuerfeln = s => () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; };
class Bau {
  constructor() { this.q = []; this.achsen = new Float32Array(30); }
  achse(k, x, y, z) { this.achsen[k * 3] = x; this.achsen[k * 3 + 1] = y; this.achsen[k * 3 + 2] = z; return this; }
  eck(k, fell, x, y, z, b, h, t) { if (!(fell in FELL)) throw new Error('Fell fehlt: ' + fell); this.q.push([k, FELL[fell], x, y, z, b, h, t]); return this; }   // scharfkantig
  q1(k, fell, x, y, z, b, h, t) {
    const m = Math.min(b, h, t);
    if (fell === 'auge' && m < 1.3) {               // Auge mit Lidschatten und Lichtpunkt
      const s = x + b / 2 < 0 ? -1 : 1; this.eck(k, fell, x, y, z, b, h, t); if (b <= t) return this.eck(k, 'zahn', s < 0 ? x - 0.06 : x + b - 0.06, y + h * 0.55, z + t * 0.12, 0.12, h * 0.32, t * 0.32); return this.eck(k, 'zahn', x + b * 0.2, y + h * 0.55, z - 0.06, b * 0.3, h * 0.32, 0.12);
    }
    if (m < 1.5) return this.eck(k, fell, x, y, z, b, h, t);
    const fein = m >= 3.4, r2 = Math.min(1.7, m * (fein ? 0.21 : 0.15)), r1 = r2 * 0.36;
    for (const [i, j, l] of fein ? RUND_FEIN : RUND) { const e = [0, r1, r2], a = e[i], c = e[j], d = e[l]; this.eck(k, fell, x + a, y + c, z + d, b - 2 * a, h - 2 * c, t - 2 * d); }
    return this;
  }
  q2(k, fell, x, y, z, b, h, t) { return this.q1(k, fell, x, y, z, b, h, t).q1(k, fell, -x - b, y, z, b, h, t); }  // spiegelbildliches Paar
  // Beine mit kräftigem Oberschenkel, Gelenk und schmalem Lauf; huf: gespaltener Huf, sonst Pfoten
  beine(fell, x, zv, zh, dicke, hoehe, huf) {
    let k = 2; const d = dicke, h = hoehe, knie = h * 0.5;
    for (const z of [zv, zh]) for (const s of [-1, 1]) {
      const m = s * x, hinten = z === zh ? 1 : 0; this.achse(k, m, h, z);
      this.q1(k, fell, m - d * 0.58, knie, z - d * (hinten ? 0.7 : 0.62), d * 1.16, h - knie + d * 0.9, d * (hinten ? 1.55 : 1.3));
      this.eck(k, fell, m - d * 0.45, knie - d * 0.24, z - d * 0.46 + hinten * d * 0.12, d * 0.9, d * 0.5, d * 0.95);
      this.eck(k, fell, m - d * 0.37, huf ? 1.2 : 0.3, z - d * 0.37 + hinten * d * 0.16, d * 0.74, knie - (huf ? 1 : 0.2), d * 0.74);
      if (huf) { const b = d * 0.46; for (const e of [-1, 1]) this.eck(k, huf, m + (e < 0 ? -b - 0.06 : 0.06), 0, z - d * 0.62 + hinten * d * 0.14, b, 1.4, d * 1.12); }
      else { this.eck(k, fell, m - d * 0.5, 0, z - d * 0.92, d, Math.min(1.1, h * 0.34), d * 1.4); for (const e of [-0.34, 0, 0.34]) this.eck(k, 'dunkel', m + e * d - 0.12, 0, z - d * 1.02, 0.24, 0.35, 0.3); }
      k++;
    }
    return this;
  }
  // zerzaustes Fell: kleine Zotteln auf der Oberfläche eines Quaders. seiten: welche Flächen (0/1 +x/-x, 2 oben, 3 unten, 4/5 hinten/vorn)
  zotteln(k, fell, x, y, z, b, h, t, zahl, g, seiten = [0, 1, 2, 4]) {
    const r = wuerfeln(zahl * 77 + k);
    for (let i = 0; i < zahl; i++) { const f = seiten[i % seiten.length], w = g * (0.7 + r() * 0.6), p = [x + r() * (b - w), y + r() * (h - w), z + r() * (t - w)], a = f >> 1; p[a] = (f & 1) === (a === 0 || a === 1 ? 0 : 0) ? [x + b, y + h, z + t][a] - w * 0.45 : [x, y, z][a] - w * 0.55; this.eck(k, fell, p[0], p[1], p[2], w, w * 0.8, w); }
    return this;
  }
  // Flügel aus drei gestaffelten Federlagen; s = -1 links, 1 rechts
  schwinge(k, deck, feder, s, x, y, z, h, t) {
    const x0 = s < 0 ? -x : x, l = (a, b) => s < 0 ? x0 - a - b : x0 + a;
    this.eck(k, deck, l(0.3, 0.45), y + h * 0.42, z, 0.45, h * 0.58, t * 0.62); this.eck(k, deck, l(0.12, 0.45), y + h * 0.18, z + t * 0.12, 0.45, h * 0.6, t * 0.66);
    for (let i = 0; i < 3; i++) this.eck(k, feder, l(-0.05 + i * 0.03, 0.34), y + h * (0.02 + i * 0.17), z + t * (0.3 + i * 0.05), 0.34, h * 0.2, t * (0.7 - i * 0.12)); return this;
  }
  ecken() {
    const v = new Float32Array(this.q.length * 24 * 9); let o = 0, hoch = 1;
    const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const U = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [1, 0, 0], [1, 0, 0], [-1, 0, 0]], V = [[0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [0, 1, 0], [0, 1, 0]];
    for (const q of this.q) if (q[0] !== 9) hoch = Math.max(hoch, q[3] + q[6]);
    for (const [k, s, x, y, z, b, h, t] of this.q) {
      const m = [x + b / 2, y + h / 2, z + t / 2], g = [b / 2, h / 2, t / 2], p = [0, 0, 0];
      for (let f = 0; f < 6; f++) for (let e = 0; e < 4; e++) {
        const su = e === 1 || e === 2 ? 1 : -1, sv = e >= 2 ? 1 : -1;
        for (let a = 0; a < 3; a++) v[o++] = p[a] = m[a] + (N[f][a] + U[f][a] * su + V[f][a] * sv) * g[a];
        // Muster läuft über benachbarte Teile hinweg weiter; letzter Wert: Eigenschatten, unten dunkler
        v[o++] = 0.37 + (p[0] * U[f][0] + p[2] * U[f][2]) / 16; v[o++] = 0.61 - (p[1] * V[f][1] + p[2] * V[f][2]) / 16;
        v[o++] = s; v[o++] = k; v[o++] = f; v[o++] = 0.26 * (1 - Math.max(0, Math.min(1, p[1] / hoch))) + (f === 3 ? 0.08 : 0);
      }
    }
    return v;
  }
}

export function modelle() {
  const m = [];
  const b = () => new Bau();
  m.push(b().achse(1, 0, 18, -8.4).beine('hirsch', 2.4, -6, 6.6, 2, 12, 'huf')                                                    // Hirsch
    .q1(0, 'hirsch', -3.5, 12, -8, 7, 8, 17).q1(0, 'hirsch_hell', -3, 11.6, -7, 6, 1, 15).q1(0, 'hirsch_hell', -1.5, 15, 8.6, 3, 4, 1.2).q1(1, 'hirsch', -2, 16.4, -11, 4, 10.6, 4.6)
    .q1(1, 'hirsch', -2.2, 24.5, -14.6, 4.4, 4.8, 7).q1(1, 'hirsch_hell', -1.5, 24.6, -17.6, 3, 3, 3.2).q1(1, 'dunkel', -1.1, 26.4, -18, 2.2, 1.3, 1).q2(1, 'auge', 1.9, 27, -12.8, 0.5, 1.2, 1.2)
    .q2(1, 'hirsch', 2, 28, -9.4, 3, 1.6, 1).q2(9, 'horn', 1.2, 29, -10.4, 1, 4, 1).q2(9, 'horn', 2, 32.4, -10.4, 1, 3.6, 1).q2(9, 'horn', 2.9, 35.4, -10.4, 1, 4, 1).q2(9, 'horn', 1.3, 30.6, -13, 0.9, 0.9, 3).q2(9, 'horn', 2.9, 35.2, -13, 0.9, 0.9, 3));
  m.push(b().achse(1, 0, 5, -3).achse(2, -1.2, 2, -2).achse(3, 1.2, 2, -2).achse(4, -1.6, 2, 2).achse(5, 1.6, 2, 2)                // Hase
    .q1(0, 'hase', -2, 1.6, -3, 4, 4.4, 7).q1(0, 'hase_hell', -1.6, 1.3, -2.6, 3.2, 0.7, 6).q1(0, 'hase_hell', -1, 4, 3.6, 2, 2, 1.5)
    .q1(1, 'hase', -1.7, 4.6, -6.3, 3.4, 3.4, 3.7).q1(1, 'hase_hell', -1, 4.8, -6.9, 2, 1.6, 0.9).q1(1, 'ruessel', -0.4, 6, -7.1, 0.8, 0.6, 0.5).q2(1, 'auge', 1.4, 6.3, -5.4, 0.5, 0.9, 0.9).q2(1, 'hase', 0.3, 7.8, -4, 1.2, 4.4, 0.8).q2(1, 'dunkel', 0.35, 11.7, -4.05, 1.1, 0.8, 0.9)
    .q1(2, 'hase', -1.8, 0, -2.7, 1.2, 2.4, 1.3).q1(3, 'hase', 0.6, 0, -2.7, 1.2, 2.4, 1.3).q1(4, 'hase', -2.4, 0, 0.6, 1.5, 2.6, 3.2).q1(5, 'hase', 0.9, 0, 0.6, 1.5, 2.6, 3.2));
  m.push(b().achse(1, 0, 9.5, -7).beine('keiler_dunkel', 2.5, -4.6, 5.4, 2.3, 5.5, null)                                             // Wildschwein
    .q1(0, 'keiler', -4, 5, -7, 8, 8.6, 15).q1(0, 'keiler_dunkel', -1.2, 13.2, -7, 2.4, 1.5, 12).q1(0, 'keiler_dunkel', -0.4, 9, 8, 0.8, 3, 0.8)
    .q1(1, 'keiler', -3, 6, -12, 6, 6.6, 6).q1(1, 'keiler_dunkel', -1.8, 6.1, -15.6, 3.6, 3.7, 4).q1(1, 'ruessel', -1.9, 6, -16.1, 3.8, 3.9, 0.7).q2(1, 'zahn', 1.7, 7.2, -14.8, 0.7, 2, 0.7).q2(1, 'auge', 2.7, 10, -10.9, 0.5, 0.9, 0.9).q2(1, 'keiler_dunkel', 1.4, 12, -8.6, 1.9, 2.6, 1));
  m.push(b().achse(1, 0, 14, -7).beine('schafgesicht', 2.9, -4.6, 5, 2.3, 7, null)                                                   // Schaf
    .q1(0, 'wolle', -5, 6.5, -7, 10, 9.6, 15).q1(0, 'wolle', -1.4, 9, 7.6, 2.8, 4, 1.6)
    .q1(1, 'schafgesicht', -2.3, 11.4, -12.4, 4.6, 5.4, 6.4).q1(1, 'wolle', -2.8, 15.6, -10.8, 5.6, 2.4, 5).q2(1, 'auge', 2, 14, -11, 0.5, 1.1, 1.1).q2(1, 'schafgesicht', 2.1, 14.4, -9.6, 2.7, 1.2, 1.5));
  m.push(b().achse(1, 0, 18, -9).achse(6, 0, 18, 10).beine('kuh_weiss', 3.3, -6.4, 7.2, 3, 9, 'huf')                                 // Kuh
    .q1(0, 'kuh', -5, 9, -9, 10, 10, 19).q1(0, 'ruessel', -2, 7.8, 3.4, 4, 1.6, 4)
    .q1(1, 'kuh_weiss', -3, 14, -15.5, 6, 7, 7).q1(1, 'ruessel', -2.5, 13.6, -17.2, 5, 3.6, 2.4).q2(1, 'dunkel', 0.7, 15, -17.4, 0.9, 0.8, 0.4).q2(1, 'auge', 2.7, 18, -13.6, 0.5, 1.2, 1.2).q2(9, 'horn', 2.8, 20, -11.6, 1.9, 1.1, 1.1).q2(9, 'horn', 4, 20.4, -11.6, 1, 2.3, 1.1).q2(1, 'kuh', 3, 17.6, -10.6, 3, 1.6, 1)
    .q1(6, 'kuh', -0.5, 9, 9.8, 1, 9.6, 1).q1(6, 'kuh_weiss', -0.9, 7, 9.5, 1.8, 2.6, 1.6));
  m.push(b().achse(1, 0, 8, -2.4).achse(2, -1.3, 3.6, 0).achse(3, 1.3, 3.6, 0).achse(7, -2.5, 7.4, 0).achse(8, 2.5, 7.4, 0)          // Huhn
    .q1(0, 'huhn', -2.5, 3.4, -3, 5, 4.8, 6.5).q1(0, 'huhn_dunkel', -1.4, 6.6, 3, 2.8, 4.2, 2)
    .q1(1, 'huhn', -1.4, 7.2, -4.5, 2.8, 4.4, 2.9).q1(1, 'schnabel', -0.6, 9.4, -5.8, 1.2, 1, 1.5).q1(1, 'kamm', -0.4, 11.4, -4.6, 0.8, 1.5, 2.6).q1(1, 'kamm', -0.5, 8, -5, 1, 1.4, 0.7).q2(1, 'auge', 1.1, 10, -4, 0.5, 0.8, 0.8)
    .schwinge(7, 'huhn', 'huhn_dunkel', -1, 2.45, 4, -2.2, 3.7, 6).schwinge(8, 'huhn', 'huhn_dunkel', 1, 2.45, 4, -2.2, 3.7, 6)
    .q1(2, 'schnabel', -1.7, 0, -0.4, 0.8, 3.8, 0.8).q1(2, 'schnabel', -2.1, 0, -1.7, 1.6, 0.5, 2).q1(3, 'schnabel', 0.9, 0, -0.4, 0.8, 3.8, 0.8).q1(3, 'schnabel', 0.5, 0, -1.7, 1.6, 0.5, 2));
  m.push(b().achse(1, 0, 9, -5.5).achse(6, 0, 9, 5.5).beine('dunkel', 1.4, -4, 4, 1.5, 5, null)                                      // Fuchs
    .q1(0, 'fuchs', -2.2, 4.8, -5.5, 4.4, 4.8, 11).q1(0, 'fuchs_weiss', -1.7, 4.5, -5.8, 3.4, 2.8, 4)
    .q1(1, 'fuchs', -2.4, 7.4, -9.6, 4.8, 4.4, 4.7).q1(1, 'fuchs_weiss', -1.1, 7.3, -12.6, 2.2, 1.3, 3.4).q1(1, 'fuchs', -1, 8.5, -12.4, 2, 1, 3).q1(1, 'dunkel', -0.6, 8.7, -13, 1.2, 1, 0.8).q2(1, 'fuchs_weiss', 1.6, 7.3, -9.8, 1, 1.8, 2.6).q2(1, 'auge', 1.1, 9.7, -9.9, 1, 0.9, 0.5).q2(1, 'dunkel', 0.9, 11.7, -7.6, 1.5, 2.4, 0.9)
    .q1(6, 'fuchs', -1.5, 6.6, 5.2, 3, 3, 7.4).q1(6, 'fuchs_weiss', -1.2, 6.9, 12.4, 2.4, 2.4, 2.4));
  m.push(b().achse(1, 0, 6, -5.5).beine('dachs_schwarz', 2.1, -3.8, 4.2, 1.8, 3, null)                                               // Dachs
    .q1(0, 'dachs', -3.2, 3, -5.5, 6.4, 5.2, 11.6).q1(0, 'dachs_schwarz', -2.8, 2.6, -5.2, 5.6, 1, 10.8).q1(0, 'dachs_weiss', -0.9, 4.6, 6, 1.8, 1.8, 2.6)
    .q1(1, 'dachs_weiss', -2, 3.6, -9.6, 4, 3.8, 5).q1(1, 'dachs_weiss', -1.1, 3.6, -12, 2.2, 2.2, 2.6).q1(1, 'dachs_schwarz', -0.7, 4.7, -12.4, 1.4, 1.2, 0.8).q2(1, 'dachs_schwarz', 0.8, 4, -9.75, 0.95, 3.55, 5.2).q2(1, 'augeboese', 1, 5.9, -9.9, 0.5, 0.5, 0.3).q2(1, 'dachs_weiss', 1.6, 6.8, -6.2, 1, 1.2, 0.9));
  m.push(b().achse(1, 0, 6, -3).achse(2, -1.1, 2.2, 0.4).achse(3, 1.1, 2.2, 0.4).achse(7, -2.2, 5, 0).achse(8, 2.2, 5, 0)            // Ente
    .q1(0, 'ente', -2.2, 2, -3.4, 4.4, 3.6, 7.4).q1(0, 'ente_brust', -2, 2.1, -4.3, 4, 3.4, 1.4).q1(0, 'ente_hell', -1.5, 4, 3.8, 3, 1.6, 1.8)
    .q1(1, 'ente_hell', -1.3, 5.2, -4.9, 2.6, 0.7, 2.6).q1(1, 'ente_kopf', -1.2, 5.8, -5, 2.4, 3.4, 2.7).q1(1, 'schnabel', -0.9, 6.5, -7.2, 1.8, 0.8, 2.4).q2(1, 'auge', 0.9, 7.9, -4.4, 0.5, 0.7, 0.7)
    .schwinge(7, 'ente', 'ente_brust', -1, 2.1, 2.7, -2.6, 2.9, 6.8).schwinge(8, 'ente', 'ente_brust', 1, 2.1, 2.7, -2.6, 2.9, 6.8)
    .q1(2, 'schnabel', -1.4, 0, 0, 0.7, 2.4, 0.7).q1(2, 'schnabel', -1.8, 0, -1.4, 1.6, 0.4, 2).q1(3, 'schnabel', 0.7, 0, 0, 0.7, 2.4, 0.7).q1(3, 'schnabel', 0.2, 0, -1.4, 1.6, 0.4, 2));
  m.push(b().achse(1, 0, 13, -8).achse(6, 0, 13, 8).beine('wolf', 2, -5.8, 6, 2.1, 8, 'wolf_dunkel')                                  // Wolf
    .q1(0, 'wolf', -3, 8, -8, 6, 6.2, 16).q1(0, 'wolf', -3.5, 7.8, -8.7, 7, 7.6, 6.4).q1(0, 'wolf_dunkel', -1.6, 14, -2.4, 3.2, 0.7, 10).q1(0, 'wolf_hell', -2.4, 7.5, -7.6, 4.8, 1, 14)
    .q1(1, 'wolf', -2.6, 11.4, -13.4, 5.2, 5.2, 5.6).q1(1, 'wolf_hell', -1.4, 11.5, -17, 2.8, 1.4, 4).q1(1, 'wolf', -1.2, 12.8, -16.8, 2.4, 1.5, 3.8).q1(1, 'dunkel', -0.7, 13.2, -17.3, 1.4, 1.2, 0.8).q2(1, 'zahn', 0.7, 12.4, -17.05, 0.5, 0.9, 0.5).q2(1, 'augeboese', 0.9, 14.6, -13.6, 1.2, 0.8, 0.4).q2(1, 'wolf_dunkel', 1, 16.4, -11, 1.6, 2.6, 1).q2(1, 'wolf_hell', 2.2, 11.4, -12.6, 0.8, 2.6, 3)
    .q1(6, 'wolf', -1.3, 5.6, 7.6, 2.6, 7.6, 2.8).q1(6, 'wolf_dunkel', -1.1, 3.8, 7.8, 2.2, 2, 2.4));
  m.push(b().achse(1, 0, 17, -10).beine('baer', 4, -6.8, 7.6, 4.2, 8.5, 'dunkel')                                                    // Bär
    .q1(0, 'baer', -6, 8, -10, 12, 12, 21).q1(0, 'baer', -4.6, 19.6, -8.6, 9.2, 2, 8).q1(0, 'baer', -1.2, 15, 10.6, 2.4, 2.4, 1.4)
    .q1(1, 'baer', -3.9, 13, -17, 7.8, 7.6, 7.6).q1(1, 'baer_hell', -2.1, 13.2, -20.6, 4.2, 3.8, 4).q1(1, 'dunkel', -1, 15.6, -21, 2, 1.5, 0.9).q2(1, 'augeboese', 1.6, 17.6, -17.3, 1.1, 0.9, 0.5).q2(1, 'baer', 2.2, 20, -13.4, 2.4, 2.3, 1.2).q2(1, 'zahn', 1, 12.7, -20.4, 0.7, 1.1, 0.6));
  // Vögel: Knochen 7/8 Flügel, sonst wie Huhn und Ente
  const vogel = (rumpf, bauch, kopf, wange, kappe, schnabel, fluegel, g, sl) => b().achse(1, 0, 3.6 * g, -1.6 * g).achse(2, -0.6 * g, 1.2 * g, 0).achse(3, 0.6 * g, 1.2 * g, 0).achse(7, -1.4 * g, 3.4 * g, 0).achse(8, 1.4 * g, 3.4 * g, 0)
    .q1(0, rumpf, -1.4 * g, 1.8 * g, -2 * g, 2.8 * g, 2.2 * g, 4 * g).q1(0, bauch, -1.3 * g, 1.1 * g, -2.2 * g, 2.6 * g, 1.6 * g, 3.6 * g).q1(0, fluegel, -0.8 * g, 2.6 * g, 1.8 * g, 1.6 * g, 0.6 * g, 2.6 * g)
    .q1(1, kopf, -1.15 * g, 3.4 * g, -3.4 * g, 2.3 * g, 2.1 * g, 2.3 * g).q1(1, kappe, -1.2 * g, 4.9 * g, -3.45 * g, 2.4 * g, 0.75 * g, 2.4 * g).q2(1, wange, 0.7 * g, 3.6 * g, -3.2 * g, 0.55 * g, 1 * g, 1.7 * g).q1(1, schnabel, -0.3 * g, 4 * g, (-3.4 - sl) * g, 0.6 * g, 0.6 * g, sl * g).q2(1, 'auge', 0.95 * g, 4.5 * g, -3 * g, 0.35 * g, 0.55 * g, 0.55 * g)
    .schwinge(7, fluegel, kappe, -1, 1.3 * g, 1.8 * g, -1.5 * g, 1.9 * g, 4.4 * g).schwinge(8, fluegel, kappe, 1, 1.3 * g, 1.8 * g, -1.5 * g, 1.9 * g, 4.4 * g)
    .q1(2, 'schnabel_grau', -0.8 * g, 0, -0.5 * g, 0.4 * g, 1.3 * g, 0.4 * g).q1(3, 'schnabel_grau', 0.4 * g, 0, -0.5 * g, 0.4 * g, 1.3 * g, 0.4 * g);
  m.push(vogel('specht_schwarz', 'specht_weiss', 'specht_weiss', 'specht_weiss', 'specht_rot', 'schnabel_grau', 'specht_schwarz', 1.45, 1.7));
  m.push(vogel('spatz', 'spatz_hell', 'spatz_hell', 'spatz_kappe', 'spatz_kappe', 'schnabel_grau', 'spatz', 1.15, 0.8));
  m.push(vogel('meise_blau', 'meise_gelb', 'dunkel', 'meise_weiss', 'dunkel', 'schnabel_grau', 'meise_blau', 1.1, 0.7));
  // Fische: Knochen 6 Schwanz. l = Länge, b = Breite, h = Höhe
  const fisch = (fell, bauch, flosse, l, br, h, maul) => b().achse(6, 0, h / 2, l * 0.3)
    .q1(0, fell, -br / 2, h * 0.3, -l * 0.3, br, h * 0.7, l * 0.6).q1(0, bauch, -br * 0.42, 0, -l * 0.27, br * 0.84, h * 0.4, l * 0.52).q1(0, fell, -br * 0.38, h * 0.2, -l * 0.3 - maul, br * 0.76, h * 0.55, maul).q1(0, bauch, -br * 0.34, h * 0.12, -l * 0.29 - maul * 0.9, br * 0.68, h * 0.18, maul * 0.9)
    .q1(0, flosse, -0.15, h * 0.95, l * 0.02, 0.3, h * 0.38, l * 0.18).q2(0, flosse, br / 2, h * 0.12, -l * 0.16, br * 0.35, 0.25, l * 0.1).q2(0, 'auge', br * 0.36, h * 0.5, -l * 0.33, 0.35, 0.6, 0.6)
    .q1(6, fell, -br * 0.3, h * 0.22, l * 0.29, br * 0.6, h * 0.56, l * 0.14).q1(6, flosse, -0.15, h * 0.52, l * 0.42, 0.3, h * 0.5, l * 0.14).q1(6, flosse, -0.15, h * 0.02, l * 0.42, 0.3, h * 0.5, l * 0.14);
  m.push(fisch('forelle', 'forelle_bauch', 'forelle', 9, 1.9, 3, 1.4));
  m.push(fisch('lachs', 'lachs_bauch', 'lachs', 13, 2.6, 4, 2.2));
  m.push(fisch('hecht', 'hecht_bauch', 'karpfen_flosse', 16, 2.3, 3, 4));
  m.push(fisch('karpfen', 'lachs_bauch', 'karpfen_flosse', 11, 3.4, 5.4, 1.4));
  // Gämse und Steinbock: Hals am Kopfknochen, Hörner nach hinten gebogen
  m.push(b().achse(1, 0, 13, -6).beine('gaemse_dunkel', 2, -4.6, 5, 1.7, 8, 'huf')                                                   // Gämse
    .q1(0, 'gaemse', -2.8, 8, -6.2, 5.6, 6, 13).q1(0, 'gaemse_dunkel', -0.6, 13.6, -5.6, 1.2, 0.8, 11.6).q1(0, 'gaemse_hell', -1.8, 9.6, 6.6, 3.6, 3.6, 0.6).q1(0, 'gaemse_dunkel', -0.6, 10.4, 7, 1.2, 2.6, 0.9)
    .q1(1, 'gaemse', -1.6, 12, -8.4, 3.2, 7.6, 3.6).q1(1, 'gaemse_hell', -1.7, 17.4, -13, 3.4, 3.8, 5.8).q1(1, 'gaemse_hell', -1.1, 17.4, -15, 2.2, 2.4, 2.2).q1(1, 'dunkel', -0.7, 18.6, -15.3, 1.4, 1, 0.6)
    .q2(1, 'gaemse_dunkel', 1.4, 18.2, -13.4, 0.5, 1.4, 5.4).q2(1, 'auge', 1.6, 19.5, -10.6, 0.45, 0.9, 0.9).q2(1, 'gaemse', 1.6, 20.4, -8.6, 2.4, 1.2, 0.9).q2(9, 'dunkel', 0.4, 21, -9.6, 0.8, 4, 0.8).q2(9, 'dunkel', 0.4, 24.6, -9.4, 0.8, 0.8, 2).q2(9, 'dunkel', 0.4, 23.7, -7.7, 0.8, 1.2, 0.7));
  m.push(b().achse(1, 0, 6.6, -4).beine('murmel', 1.7, -2.6, 2.8, 1.5, 2, null)                                                      // Murmeltier
    .q1(0, 'murmel', -2.8, 1.6, -4, 5.6, 4.8, 9).q1(0, 'murmel_hell', -2.3, 1.3, -4.3, 4.6, 3.4, 3).q1(0, 'murmel_dunkel', -0.9, 2.4, 4.8, 1.8, 1.4, 3.6)
    .q1(1, 'murmel', -2.1, 4.2, -7.8, 4.2, 3.9, 4.2).q1(1, 'murmel_hell', -1.3, 4.3, -8.9, 2.6, 2.2, 1.4).q1(1, 'dunkel', -0.6, 5.8, -9.2, 1.2, 0.8, 0.5).q1(1, 'zahn', -0.5, 4, -9, 1, 0.8, 0.4).q1(1, 'murmel_dunkel', -1.8, 7.6, -7.4, 3.6, 0.8, 3.4).q2(1, 'auge', 1.7, 6.2, -6.9, 0.5, 0.8, 0.8).q2(1, 'murmel_dunkel', 1.5, 7.2, -5, 0.9, 1.1, 0.7));
  m.push(b().achse(1, 0, 13.4, -7).beine('steinbock_dunkel', 2.5, -5.2, 5.6, 2.2, 8, 'huf')                                           // Steinbock
    .q1(0, 'steinbock', -3.8, 7.6, -7.2, 7.6, 7.4, 15).q1(0, 'steinbock_hell', -3, 7.1, -6, 6, 0.8, 12.6).q1(0, 'steinbock_dunkel', -0.9, 11.4, 7.6, 1.8, 2.8, 1.2)
    .q1(1, 'steinbock', -2.1, 11.6, -9.6, 4.2, 7.2, 4.4).q1(1, 'steinbock', -2, 16.6, -14, 4, 4.4, 6).q1(1, 'steinbock_hell', -1.4, 16.6, -16.2, 2.8, 2.8, 2.6).q1(1, 'dunkel', -0.8, 18.2, -16.5, 1.6, 1, 0.5).q1(1, 'steinbock_dunkel', -0.8, 14.4, -14.6, 1.6, 2.4, 1.6)
    .q2(1, 'auge', 1.8, 19, -12, 0.5, 1, 1).q2(1, 'steinbock', 1.8, 19.4, -9.4, 2.6, 1.3, 1)
    .q2(9, 'horn', 0.5, 20.8, -11.6, 1.6, 4, 1.9).q2(9, 'horn', 0.9, 24, -10.6, 1.6, 2.6, 2.4).q2(9, 'horn', 1.3, 25.8, -9, 1.5, 1.9, 3.4).q2(9, 'horn', 1.7, 25, -6, 1.4, 1.7, 2.8).q2(9, 'horn', 2, 23, -3.8, 1.2, 2.6, 1.4));
  m.push(b().achse(1, 0, 3.6, -2).achse(2, -0.8, 1.6, -1.4).achse(3, 0.8, 1.6, -1.4).achse(4, -1.1, 1.4, 1.6).achse(5, 1.1, 1.4, 1.6).achse(6, 0, 2.6, 2.6)   // Eichhörnchen
    .q1(0, 'hoernchen', -1.4, 1.2, -2.2, 2.8, 2.6, 5).q1(0, 'hoernchen_hell', -1, 0.9, -2, 2, 0.6, 4)
    .q1(1, 'hoernchen', -1.2, 2.9, -4.4, 2.4, 2.4, 2.6).q1(1, 'hoernchen_hell', -0.7, 2.9, -5.1, 1.4, 1.2, 0.9).q1(1, 'dunkel', -0.3, 3.8, -5.3, 0.6, 0.5, 0.3).q2(1, 'auge', 1, 4, -3.9, 0.35, 0.7, 0.7).q2(1, 'hoernchen', 0.5, 5.1, -2.9, 0.7, 1.5, 0.6).q2(1, 'hoernchen_hell', 0.65, 6.4, -2.85, 0.4, 0.8, 0.5)
    .q1(2, 'hoernchen', -1.2, 0, -1.8, 0.8, 1.9, 0.8).q1(3, 'hoernchen', 0.4, 0, -1.8, 0.8, 1.9, 0.8).q1(4, 'hoernchen', -1.7, 0, 0.6, 1, 1.9, 1.9).q1(5, 'hoernchen', 0.7, 0, 0.6, 1, 1.9, 1.9)
    .q1(6, 'hoernchen', -0.9, 2, 2.4, 1.8, 1.8, 2).q1(6, 'hoernchen', -1.2, 2.8, 3.4, 2.4, 4.6, 2.2).q1(6, 'hoernchen', -1.1, 6.6, 4, 2.2, 1.8, 2.4));
  m.push(b().achse(1, 0, 16.5, -2.6).achse(2, -1.1, 11, 0.6).achse(3, 1.1, 11, 0.6).achse(7, -1.9, 15.6, 0).achse(8, 1.9, 15.6, 0)      // Reiher
    .q1(0, 'reiher', -1.9, 11, -3.4, 3.8, 5, 8).q1(0, 'reiher_weiss', -1.6, 10.7, -3.7, 3.2, 3.4, 3).q1(0, 'reiher', -1.2, 11.6, 4.4, 2.4, 1.8, 2.6)
    .q1(1, 'reiher_weiss', -0.8, 14.6, -4.8, 1.6, 4, 1.8).q1(1, 'reiher_weiss', -0.7, 17.8, -4.2, 1.4, 6.4, 1.5).q1(1, 'reiher_dunkel', -0.25, 15.4, -4.95, 0.5, 7, 0.3).q1(1, 'reiher_weiss', -0.95, 23.4, -5.6, 1.9, 1.9, 3.2).q2(1, 'reiher_dunkel', 0.7, 24.4, -5, 0.45, 0.8, 3).q1(1, 'reiher_dunkel', -0.3, 24.6, -2.6, 0.6, 0.5, 3.4).q1(1, 'schnabel', -0.45, 23.8, -10.4, 0.9, 0.9, 4.9).q2(1, 'auge', 0.85, 24.1, -5.1, 0.25, 0.6, 0.6)
    .q1(7, 'reiher', -2.4, 12.2, -3, 0.6, 3.8, 7).q1(7, 'reiher_dunkel', -2.45, 12, 2.6, 0.6, 2.4, 3.4).q1(8, 'reiher', 1.8, 12.2, -3, 0.6, 3.8, 7).q1(8, 'reiher_dunkel', 1.85, 12, 2.6, 0.6, 2.4, 3.4)
    .q1(2, 'reiher_bein', -1.35, 0, 0.35, 0.5, 11.4, 0.5).q1(2, 'reiher_bein', -1.75, 0, -1.7, 1.3, 0.35, 2.6).q1(3, 'reiher_bein', 0.85, 0, 0.35, 0.5, 11.4, 0.5).q1(3, 'reiher_bein', 0.45, 0, -1.7, 1.3, 0.35, 2.6));
  m.push(b().achse(1, 0, 1.4, -1.3).achse(7, -0.5, 2.6, -0.2).achse(8, 0.5, 2.6, -0.2)                                                // Biene
    .q1(0, 'biene', -1, 0.5, -1.4, 2, 2, 3.4).q1(0, 'dunkel', -0.25, 1.1, 2, 0.5, 0.5, 0.8).q1(1, 'dunkel', -0.8, 0.6, -2.4, 1.6, 1.6, 1.1).q2(1, 'auge', 0.6, 1.2, -2.2, 0.35, 0.7, 0.7).q2(1, 'dunkel', 0.2, 2.1, -3, 0.2, 0.2, 0.9)
    .q2(0, 'dunkel', 0.5, 0, -0.8, 0.25, 0.6, 0.25).q2(0, 'dunkel', 0.5, 0, 0.5, 0.25, 0.6, 0.25)
    .q1(7, 'fluegel', -2.7, 2.5, -0.9, 2.3, 0.2, 1.7).q1(8, 'fluegel', 0.4, 2.5, -0.9, 2.3, 0.2, 1.7));
  m.push(b().achse(1, 0, 4.4, -5.4).achse(6, 0, 3.6, 5.6).beine('otter', 1.6, -4, 4, 1.5, 2, null)                                    // Fischotter
    .q1(0, 'otter', -2.2, 1.7, -5.6, 4.4, 3.8, 11.6).q1(0, 'otter_hell', -1.8, 1.4, -5.8, 3.6, 2.4, 9.6)
    .q1(1, 'otter', -1.9, 3.2, -9.4, 3.8, 3.2, 4.4).q1(1, 'otter_hell', -1.5, 3, -10.4, 3, 1.8, 3.4).q1(1, 'otter', -1.2, 4.4, -10.2, 2.4, 1, 1).q1(1, 'dunkel', -0.7, 4.8, -10.6, 1.4, 0.7, 0.5).q2(1, 'auge', 1.3, 5.3, -9.3, 0.7, 0.7, 0.5).q2(1, 'otter', 1.5, 5.8, -6.8, 0.8, 0.9, 0.7).q2(1, 'zahn', 1.3, 3.8, -10.1, 1.5, 0.12, 0.12)
    .q1(6, 'otter', -1.2, 2.4, 5.4, 2.4, 2, 4).q1(6, 'otter', -0.7, 2.7, 9, 1.4, 1.3, 3.8));
  // Reh, Steinadler, Storch, Frosch, Igel, Uhu, Auerhahn, Schmetterling
  m.push(b().achse(1, 0, 13, -6).beine('reh', 1.8, -4.4, 4.8, 1.4, 8.6, 'huf')
    .q1(0, 'reh', -2.5, 8.6, -6, 5, 5.6, 12.4).q1(0, 'reh_hell', -2, 8.2, -5, 4, 0.8, 10.6).q1(0, 'zahn', -1.6, 9.8, 6.1, 3.2, 3.4, 0.6).q1(0, 'reh', -0.7, 12.4, 5.9, 1.4, 1.2, 1)
    .q1(1, 'reh', -1.4, 11.6, -8, 2.8, 7.6, 3.2).q1(1, 'reh', -1.6, 17.6, -10.8, 3.2, 3.4, 4.6).q1(1, 'reh_hell', -1.1, 17.7, -13, 2.2, 2.1, 2.6).q1(1, 'dunkel', -0.8, 18.9, -13.3, 1.6, 1, 0.7).q1(1, 'reh_hell', -0.8, 15.4, -8.6, 1.6, 2, 0.7).q2(1, 'auge', 1.35, 19.3, -9.8, 0.45, 1, 1)
    .q2(1, 'reh', 1.2, 20, -7.4, 1.3, 3.6, 0.8).q2(1, 'reh_hell', 1.45, 20.4, -7.6, 0.8, 2.6, 0.3).q2(9, 'horn', 0.5, 20.8, -8.6, 0.7, 3.2, 0.7).q2(9, 'horn', 0.7, 23.6, -8.6, 0.6, 2, 0.6).q2(9, 'horn', 0.6, 22.8, -9.8, 0.5, 0.6, 1.4));
  m.push(b().achse(1, 0, 7.6, -3).achse(2, -1.2, 2.6, 0.2).achse(3, 1.2, 2.6, 0.2).achse(7, -2, 7, -0.6).achse(8, 2, 7, -0.6)
    .q1(0, 'adler', -2.2, 3, -3.4, 4.4, 5, 7.4).q1(0, 'adler_hell', -1.7, 2.8, -3.6, 3.4, 3.6, 2.2).q1(0, 'adler_dunkel', -1.8, 3.4, 3.4, 3.6, 1.2, 4.6).q1(0, 'adler_dunkel', -1.3, 3.1, 7.4, 2.6, 0.8, 1.6)
    .q1(1, 'adler_gold', -1.5, 7, -5, 3, 3.6, 3.6).q1(1, 'adler', -1.6, 6.2, -4.4, 3.2, 1.8, 3.2).q1(1, 'schnabel', -0.5, 8, -6.6, 1, 1.3, 1.9).eck(1, 'schnabel_grau', -0.4, 7.3, -6.9, 0.8, 1.3, 0.7).q2(1, 'auge', 1.3, 8.9, -4.4, 0.4, 0.7, 0.7).eck(1, 'adler_dunkel', -1.6, 9.7, -4.7, 3.2, 0.35, 1.4)
    .q1(2, 'adler', -1.9, 1.2, -0.8, 1.4, 2.6, 1.6).eck(2, 'schnabel', -1.9, 0, -1.6, 1.4, 0.8, 2.2).q1(3, 'adler', 0.5, 1.2, -0.8, 1.4, 2.6, 1.6).eck(3, 'schnabel', 0.5, 0, -1.6, 1.4, 0.8, 2.2)
    .eck(7, 'adler', -2.7, 2.6, -3.2, 0.8, 5, 6).eck(7, 'adler_dunkel', -2.75, -1.6, -2.4, 0.7, 4.6, 5.8).eck(7, 'adler_dunkel', -2.7, -5.6, -1.6, 0.5, 4.2, 4.4).eck(7, 'adler_dunkel', -2.65, -8.4, -1.2, 0.4, 3, 0.9).eck(7, 'adler_dunkel', -2.65, -8, 0.2, 0.4, 2.6, 0.9).eck(7, 'adler_dunkel', -2.65, -7.4, 1.6, 0.4, 2, 0.9)
    .eck(8, 'adler', 1.9, 2.6, -3.2, 0.8, 5, 6).eck(8, 'adler_dunkel', 2.05, -1.6, -2.4, 0.7, 4.6, 5.8).eck(8, 'adler_dunkel', 2.2, -5.6, -1.6, 0.5, 4.2, 4.4).eck(8, 'adler_dunkel', 2.25, -8.4, -1.2, 0.4, 3, 0.9).eck(8, 'adler_dunkel', 2.25, -8, 0.2, 0.4, 2.6, 0.9).eck(8, 'adler_dunkel', 2.25, -7.4, 1.6, 0.4, 2, 0.9));
  m.push(b().achse(1, 0, 13.6, -2.8).achse(2, -1, 9.4, 0.5).achse(3, 1, 9.4, 0.5).achse(7, -1.9, 13, 0).achse(8, 1.9, 13, 0)
    .q1(0, 'reiher_weiss', -1.9, 9.2, -3.4, 3.8, 4.6, 7.2).q1(0, 'reiher_dunkel', -1.5, 9.8, 3, 3, 1.8, 3.6)
    .q1(1, 'reiher_weiss', -0.9, 12, -4.6, 1.8, 5, 1.9).q1(1, 'reiher_weiss', -0.8, 16.4, -4.6, 1.6, 2.8, 1.6).q1(1, 'reiher_weiss', -1.05, 18.6, -5.6, 2.1, 2.1, 3).q1(1, 'storch_rot', -0.45, 19, -11, 0.9, 1, 5.5).q2(1, 'dunkel', 0.95, 19.4, -5.4, 0.2, 0.9, 1.1).q2(1, 'auge', 1, 19.6, -5.2, 0.25, 0.6, 0.6)
    .schwinge(7, 'reiher_weiss', 'reiher_dunkel', -1, 1.75, 9.6, -3, 4.2, 9).schwinge(8, 'reiher_weiss', 'reiher_dunkel', 1, 1.75, 9.6, -3, 4.2, 9)
    .eck(2, 'storch_rot', -1.3, 0.3, 0.2, 0.55, 9.4, 0.55).eck(2, 'storch_rot', -1.4, 4.8, 0.05, 0.75, 0.9, 0.85).eck(2, 'storch_rot', -1.7, 0, -1.6, 1.3, 0.35, 2.4).eck(3, 'storch_rot', 0.75, 0.3, 0.2, 0.55, 9.4, 0.55).eck(3, 'storch_rot', 0.65, 4.8, 0.05, 0.75, 0.9, 0.85).eck(3, 'storch_rot', 0.4, 0, -1.6, 1.3, 0.35, 2.4));
  m.push(b().achse(1, 0, 1.6, -1).achse(2, -1.1, 1, -0.8).achse(3, 1.1, 1, -0.8).achse(4, -1.2, 1, 1).achse(5, 1.2, 1, 1)
    .q1(0, 'frosch', -1.3, 0.5, -1.4, 2.6, 1.7, 3.6).q1(0, 'frosch_bauch', -1.1, 0.35, -1.3, 2.2, 0.8, 3).eck(0, 'frosch_streif', -0.2, 2.12, -1.2, 0.4, 0.15, 3)
    .q1(1, 'frosch', -1.25, 0.9, -2.9, 2.5, 1.5, 2.1).eck(1, 'frosch_bauch', -1.1, 0.6, -2.8, 2.2, 0.6, 1.8).eck(1, 'dunkel', -1.1, 1.3, -2.96, 2.2, 0.12, 0.1).q2(1, 'frosch', 0.55, 2.1, -2.3, 0.9, 0.8, 0.9).q2(1, 'auge', 1.3, 2.25, -2.15, 0.2, 0.5, 0.55)
    .q1(2, 'frosch', -1.7, 0, -1.4, 0.7, 1.5, 0.7).eck(2, 'frosch', -1.9, 0, -2, 1.1, 0.25, 1.1).q1(3, 'frosch', 1, 0, -1.4, 0.7, 1.5, 0.7).eck(3, 'frosch', 0.8, 0, -2, 1.1, 0.25, 1.1)
    .q1(4, 'frosch', -2.1, 0.3, 0, 1, 1.4, 2.3).eck(4, 'frosch', -2.2, 0, -0.9, 1, 0.28, 2.4).q1(5, 'frosch', 1.1, 0.3, 0, 1, 1.4, 2.3).eck(5, 'frosch', 1.2, 0, -0.9, 1, 0.28, 2.4));
  m.push(b().achse(1, 0, 2.2, -2.2).achse(2, -1, 0.9, -1.4).achse(3, 1, 0.9, -1.4).achse(4, -1, 0.9, 1.4).achse(5, 1, 0.9, 1.4)
    .q1(0, 'igel', -1.9, 0.9, -2.2, 3.8, 3, 5).zotteln(0, 'igel', -1.9, 1.2, -2.2, 3.8, 2.7, 5, 70, 0.55, [0, 1, 2, 2, 4]).q1(0, 'igel_hell', -1.5, 0.6, -2, 3, 0.9, 4.4)
    .q1(1, 'igel_hell', -1.2, 0.9, -3.9, 2.4, 2, 2.2).q1(1, 'igel_hell', -0.6, 1, -5.1, 1.2, 1.1, 1.5).eck(1, 'dunkel', -0.35, 1.7, -5.4, 0.7, 0.55, 0.5).q2(1, 'auge', 0.95, 1.9, -3.8, 0.3, 0.5, 0.5).q2(1, 'igel_hell', 0.8, 2.6, -2.6, 0.7, 0.7, 0.4)
    .eck(2, 'igel_hell', -1.4, 0, -1.9, 0.8, 1, 1).eck(3, 'igel_hell', 0.6, 0, -1.9, 0.8, 1, 1).eck(4, 'igel_hell', -1.4, 0, 1, 0.8, 1, 1.2).eck(5, 'igel_hell', 0.6, 0, 1, 0.8, 1, 1.2));
  m.push(b().achse(1, 0, 7.4, -0.4).achse(2, -1.1, 1.6, 0).achse(3, 1.1, 1.6, 0).achse(7, -2.2, 7, 0).achse(8, 2.2, 7, 0)
    .q1(0, 'uhu', -2.4, 1.2, -2.1, 4.8, 6.6, 4.6).q1(0, 'uhu_hell', -1.9, 1.4, -2.4, 3.8, 5.2, 1.6).q1(0, 'uhu_dunkel', -1.4, 0.4, 2, 2.8, 3, 1.4)
    .q1(1, 'uhu', -2.3, 7, -2.4, 4.6, 4.2, 4.4).q2(1, 'uhu_hell', 0.15, 7.6, -2.7, 1.9, 2.7, 0.6).q2(1, 'uhu_auge', 0.45, 8.5, -2.85, 1.2, 1.2, 0.3).q2(1, 'dunkel', 0.8, 8.8, -2.95, 0.6, 0.6, 0.2).eck(1, 'schnabel_grau', -0.35, 7.7, -3.3, 0.7, 1.1, 0.9).q2(1, 'uhu_dunkel', 1.1, 10.8, -1.8, 1, 2, 0.8)
    .schwinge(7, 'uhu', 'uhu_dunkel', -1, 2.2, 1.6, -1.8, 5.6, 5).schwinge(8, 'uhu', 'uhu_dunkel', 1, 2.2, 1.6, -1.8, 5.6, 5)
    .q1(2, 'uhu_hell', -1.8, 0, -1.2, 1.5, 1.8, 1.7).q1(3, 'uhu_hell', 0.3, 0, -1.2, 1.5, 1.8, 1.7));
  m.push(b().achse(1, 0, 8.6, -3).achse(2, -1.3, 3.4, 0).achse(3, 1.3, 3.4, 0).achse(6, 0, 6, 3.6).achse(7, -2.6, 8, 0).achse(8, 2.6, 8, 0)
    .q1(0, 'auerhahn', -2.7, 3.2, -3.4, 5.4, 5.4, 7.4).q1(0, 'auer_gruen', -2.2, 4, -3.9, 4.4, 3.6, 1.6)
    .q1(1, 'auerhahn', -1.3, 7.4, -5.2, 2.6, 5.6, 2.8).q1(1, 'auerhahn', -1.5, 11.6, -6, 3, 2.7, 3.4).q2(1, 'kamm', 1.05, 13, -5.4, 0.55, 0.8, 1.5).q2(1, 'auge', 1.35, 12.5, -5, 0.3, 0.6, 0.6).q1(1, 'uhu_hell', -0.6, 12, -7.6, 1.2, 1.1, 1.9).zotteln(1, 'auerhahn', -0.9, 10.6, -6, 1.8, 1.6, 1.4, 8, 0.6, [5, 3])
    .schwinge(7, 'auer_braun', 'auerhahn', -1, 2.6, 4, -2.4, 4.2, 7).schwinge(8, 'auer_braun', 'auerhahn', 1, 2.6, 4, -2.4, 4.2, 7)
    .eck(6, 'auerhahn', -1.2, 5, 3.4, 2.4, 1, 6.6).eck(6, 'auerhahn', -2.6, 5.3, 3.8, 1.5, 0.8, 5.8).eck(6, 'auerhahn', 1.1, 5.3, 3.8, 1.5, 0.8, 5.8).eck(6, 'auerhahn', -3.6, 5.6, 4, 1.1, 0.7, 4.8).eck(6, 'auerhahn', 2.5, 5.6, 4, 1.1, 0.7, 4.8)
    .q1(2, 'uhu_dunkel', -1.9, 1, -0.7, 1.2, 2.8, 1.3).eck(2, 'schnabel_grau', -2.1, 0, -1.8, 1.6, 0.5, 2.4).q1(3, 'uhu_dunkel', 0.7, 1, -0.7, 1.2, 2.8, 1.3).eck(3, 'schnabel_grau', 0.5, 0, -1.8, 1.6, 0.5, 2.4));
  m.push(b().achse(1, 0, 1, -1).achse(7, -0.1, 1, 0).achse(8, 0.1, 1, 0)
    .eck(0, 'dunkel', -0.18, 0.8, -1.2, 0.36, 0.36, 2.4).eck(1, 'dunkel', -0.22, 0.8, -1.6, 0.44, 0.44, 0.5).q2(1, 'dunkel', 0.1, 1.2, -2.6, 0.08, 0.08, 1.2)
    .eck(7, 'falter', -2.9, 0.95, -1.7, 2.8, 0.08, 1.9).eck(7, 'falter', -2.2, 0.95, 0.1, 2.1, 0.08, 1.7).eck(7, 'dunkel', -3, 0.94, -1.8, 0.5, 0.1, 1.5).eck(8, 'falter', 0.1, 0.95, -1.7, 2.8, 0.08, 1.9).eck(8, 'falter', 0.1, 0.95, 0.1, 2.1, 0.08, 1.7).eck(8, 'dunkel', 2.5, 0.94, -1.8, 0.5, 0.1, 1.5));
  // Feinheiten der Arten von oben: Ohren innen, Nüstern, Mähnen, Euter, Geweihsprossen, Schnurrhaare
  const mehr = (nr, tu) => tu(m[nr]);
  mehr(0, t => t.q2(1, 'hirsch_hell', 2.4, 28.3, -9.6, 2.2, 0.9, 0.3).q2(1, 'dunkel', 0.5, 27, -18.15, 0.5, 0.5, 0.3).zotteln(1, 'hirsch_dunkel', -2.1, 15.8, -11.2, 4.2, 6.4, 4.8, 34, 1, [0, 1, 5, 3]).q1(0, 'hirsch_dunkel', -0.8, 19.8, -7, 1.6, 0.5, 14).q2(9, 'horn', 3.4, 38.6, -9.6, 0.8, 2.4, 0.8).q2(9, 'horn', 2.4, 38.8, -11, 0.8, 1.8, 0.8).q2(9, 'horn', 2.2, 32.6, -12.4, 0.8, 0.8, 2.2).q1(0, 'hirsch', -0.8, 17, 8.8, 1.6, 2.4, 1.3));
  mehr(1, t => t.q2(1, 'ohr', 0.55, 8.4, -4.12, 0.7, 3, 0.2).q2(1, 'zahn', 1.1, 5.3, -6.8, 1.6, 0.08, 0.08).eck(1, 'zahn', -0.3, 4.6, -7, 0.6, 0.6, 0.2).q1(0, 'hase', -1.7, 3.6, 0.4, 3.4, 3, 3.2));
  mehr(2, t => t.zotteln(0, 'keiler_dunkel', -3.8, 9, -7, 7.6, 5, 14, 46, 0.9, [0, 1, 2, 2]).zotteln(1, 'keiler_dunkel', -2.8, 9, -11.6, 5.6, 4, 5.4, 18, 0.8, [0, 1, 2]).q2(1, 'dunkel', 0.5, 7.3, -16.25, 0.7, 0.9, 0.3).q2(1, 'ohr', 1.75, 12.3, -8.75, 1.2, 1.8, 0.25));
  mehr(3, t => t.zotteln(0, 'wolle', -5, 7, -7, 10, 9, 15, 120, 2, [0, 1, 2, 4, 5]).zotteln(1, 'wolle', -2.8, 16, -10.8, 5.6, 2, 5, 16, 1.4, [0, 1, 2, 5]).q2(1, 'ohr', 2.6, 14.7, -9.72, 1.9, 0.7, 0.25).eck(1, 'dunkel', -0.9, 12.4, -12.55, 1.8, 0.3, 0.2).q2(1, 'dunkel', 0.4, 13, -12.55, 0.5, 0.4, 0.2));
  mehr(4, t => t.q2(1, 'ohr', 3.4, 17.9, -10.75, 2.2, 1, 0.25).q2(0, 'ruessel', 0.5, 6.8, 4.2, 0.8, 1.4, 0.8).q2(0, 'ruessel', 0.5, 6.8, 6, 0.8, 1.4, 0.8).zotteln(1, 'kuh', -2, 20.4, -15, 4, 1, 3.4, 12, 1, [2, 5]).q1(0, 'kuh', -1.2, 13, -10.2, 2.4, 5, 1.6).eck(1, 'gold_glocke', -1.1, 11.4, -11.4, 2.2, 2.2, 2).eck(1, 'dunkel', -0.4, 11, -10.8, 0.8, 0.8, 0.8).q2(1, 'horn', 2.75, 13.6, -9.9, 0.4, 1, 1.2).q1(6, 'kuh_weiss', -1.1, 5.6, 9.3, 2.2, 2.2, 2));
  mehr(5, t => t.eck(1, 'kamm', -0.4, 12.6, -4.2, 0.8, 0.9, 0.7).eck(1, 'kamm', -0.4, 12.4, -3, 0.8, 0.9, 0.7).q2(0, 'huhn_dunkel', 0.2, 9.4, 4.2, 0.7, 2.6, 1.4).zotteln(1, 'huhn', -1.5, 7, -4.2, 3, 2, 2.8, 14, 0.7, [0, 1, 5]).q1(0, 'huhn', -1.8, 7.4, -2.6, 3.6, 1.4, 5));
  mehr(6, t => t.q2(1, 'ohr', 1.15, 11.8, -7.8, 0.9, 1.7, 0.25).zotteln(6, 'fuchs', -1.5, 6.6, 6, 3, 3, 6, 30, 0.9, [0, 1, 2, 3]).zotteln(0, 'fuchs_weiss', -1.6, 4.8, -6, 3.2, 3.2, 2, 14, 0.8, [5, 5, 3]).q2(1, 'dunkel', 0.7, 8, -12.2, 1.2, 0.07, 0.07));
  mehr(7, t => t.zotteln(0, 'dachs', -3.2, 3.6, -5, 6.4, 4.6, 11, 50, 0.8, [0, 1, 2, 4]).q2(1, 'dachs_weiss', 1.7, 7.4, -6.3, 0.8, 0.4, 0.5));
  mehr(8, t => t.eck(1, 'zahn', -1.3, 5.75, -5.05, 2.6, 0.35, 2.75).eck(1, 'dunkel', -0.5, 7.2, -7.25, 1, 0.15, 0.1).q1(0, 'ente_kopf', -0.5, 5.6, 4.6, 1, 0.8, 1.2).q2(1, 'dunkel', 0.3, 7.32, -6.4, 0.25, 0.1, 0.5));
  mehr(9, t => t.zotteln(0, 'wolf', -3.5, 9, -8.7, 7, 6.6, 7, 46, 1.1, [0, 1, 2, 5]).zotteln(6, 'wolf', -1.3, 5.6, 7.8, 2.6, 6, 2.6, 18, 0.9, [0, 1, 4]).q2(1, 'ohr', 1.3, 16.6, -11.2, 1, 1.8, 0.25).zotteln(1, 'wolf_hell', -2.6, 11.2, -12.4, 5.2, 2.6, 3, 12, 0.8, [0, 1]));
  mehr(10, t => t.zotteln(0, 'baer', -6, 9.4, -9.6, 12, 11, 20, 90, 1.4, [0, 1, 2, 4]).zotteln(1, 'baer', -3.9, 13.6, -16, 7.8, 6, 6.6, 26, 1.1, [0, 1, 2]).q2(1, 'ohr', 2.7, 20.4, -13.6, 1.4, 1.4, 0.25));
  mehr(18, t => t.zotteln(0, 'gaemse_dunkel', -0.9, 13, -5.6, 1.8, 1, 11.4, 18, 0.7, [2, 0, 1]).q2(1, 'ohr', 2, 20.6, -8.72, 1.8, 0.7, 0.2));
  mehr(19, t => t.zotteln(0, 'murmel', -2.8, 2, -3.6, 5.6, 4.4, 8.4, 44, 0.8, [0, 1, 2, 4]).q2(1, 'zahn', 1, 5, -8.6, 1.6, 0.08, 0.08));
  mehr(20, t => { for (let i = 0; i < 6; i++) t.q2(9, 'steinbock_dunkel', 0.45 + i * 0.18, 21.6 + i * 0.86, -11.8 + i * 0.34, 1.7, 0.45, 2.4); t.q2(1, 'ohr', 2.2, 19.6, -9.52, 1.9, 0.8, 0.2); });
  mehr(21, t => t.zotteln(6, 'hoernchen', -1.2, 2.6, 2.9, 2.4, 5.6, 3, 40, 0.75, [0, 1, 2, 4]).q2(1, 'zahn', 0.5, 3.4, -4.9, 1, 0.06, 0.06));
  mehr(24, t => t.zotteln(0, 'otter', -2.2, 2.6, -5, 4.4, 2.9, 10.6, 26, 0.6, [0, 1, 2]).q2(1, 'zahn', 1.3, 4.2, -10.1, 1.7, 0.1, 0.1));
  return m;
}

// biome: [Biom, Gewicht] – je höher das Gewicht, desto häufiger wird die Art dort ausgewählt
const art = (name, leben, tempo, b, h, fleisch, biome, mehr) => Object.assign({ name, leben, tempo, b, h, fleisch, biome, boese: false, schaden: 0, rudel: 1, aktiv: TAG, scheu: 0, flucht: 0, frisst: 0, jung: 1, hoch: 1, senk: 0, neig: 0.9, kindTon: null }, mehr);
export const TAG = 0, NACHT = 1, DAEMMER = 2;       // wann ein Tier unterwegs ist
export const GRAST = 1, WUEHLT = 2, PICKT = 3;
// scheu: ab hier beobachtet es den Spieler, flucht: ab hier läuft es weg. jung: höchste Zahl der Jungen einer Gruppe. hoch: Sprunghöhe in Blöcken. senk/neig: wie der Kopf beim Fressen sinkt
export const ARTEN = [
  art('Hirsch', 10, 1.7, 0.42, 1.8, 2, [[WALD, 2.5], [BUCHENWALD, 1.6], [MISCHWALD, 3], [FICHTENWALD, 3.4], [BERGE, 1.6], [BERGWALD, 2], [SCHNEEGEBIET, 2], [AUWALD, 1.4], [ALM, 0.5], [ALPEN, 0.3]], { frisst: GRAST, rudel: 4, aktiv: DAEMMER, scheu: 21, flucht: 10, neig: 1.95, senk: 2, deckung: true, balz: true }),
  art('Hase', 4, 2.2, 0.18, 0.5, 1, [[WIESE, 2], [WEITE, 2], [HUEGEL, 1.6], [STREUOBST, 1.8], [WALD, 0.7], [SCHNEEGEBIET, 2.5], [WUESTE, 2], [STEPPE, 3.4], [FOEHRENWALD, 2], [SEE, 1], [ALM, 0.6]], { huepft: true, frisst: GRAST, rudel: 3, aktiv: DAEMMER, scheu: 11, flucht: 5.5, jung: 3, deckung: true }),
  art('Wildschwein', 12, 1.5, 0.4, 0.95, 3, [[WALD, 3], [BUCHENWALD, 3], [MOOR, 1.6], [MISCHWALD, 1.6], [AUWALD, 2.4], [FOEHRENWALD, 1.2]], { frisst: WUEHLT, rudel: 3, aktiv: DAEMMER, scheu: 12, flucht: 4, jung: 4, kindTon: [0.78, 0.52, 0.3, 0.45], deckung: true, suhlt: true }),
  art('Schaf', 8, 1.2, 0.42, 1.15, 2, [[WIESE, 3], [WEITE, 3], [HUEGEL, 4.4], [STREUOBST, 3], [STEPPE, 1.6], [ALM, 1]], { frisst: GRAST, rudel: 6, wolle: 1, scheu: 5, jung: 2, senk: 7, schatten: true }),
  art('Kuh', 12, 1.1, 0.45, 1.35, 3, [[WIESE, 3], [WEITE, 4.4], [HUEGEL, 3], [STREUOBST, 1.6], [ALM, 5]], { frisst: GRAST, rudel: 5, scheu: 5, senk: 8, schatten: true }),
  art('Huhn', 4, 1.3, 0.2, 0.75, 1, [[WIESE, 2], [WEITE, 1.2], [HUEGEL, 1], [STREUOBST, 3.4]], { frisst: PICKT, fluegel: true, rudel: 4, scheu: 4, jung: 4, neig: 1.5, kindTon: [1, 0.86, 0.36, 0.75], scharrt: true }),
  art('Fuchs', 6, 2.1, 0.25, 0.75, 1, [[FICHTENWALD, 3.6], [MISCHWALD, 1.8], [WALD, 1.6], [BUCHENWALD, 1.2], [WIESE, 0.8], [HUEGEL, 0.9], [WEITE, 0.5], [STREUOBST, 0.8], [SCHNEEGEBIET, 1.4], [WUESTE, 1], [STEPPE, 0.8], [FOEHRENWALD, 1.4], [MOOR, 0.6], [BERGE, 1]], { frisst: WUEHLT, aktiv: DAEMMER, scheu: 14, flucht: 6.5, jung: 3, jaeger: true, einzeln: true }),
  art('Dachs', 7, 1.2, 0.28, 0.55, 1, [[WALD, 1.4], [BUCHENWALD, 2], [MISCHWALD, 1.6], [FICHTENWALD, 1.4], [BERGE, 1]], { frisst: WUEHLT, aktiv: NACHT, scheu: 9, flucht: 4.5, jung: 2, einzeln: true }),
  art('Ente', 4, 1.1, 0.2, 0.6, 1, [], { schwimmt: true, fluegel: true, rudel: 4, frisst: PICKT, scheu: 8, flucht: 3, jung: 5, neig: 1.6, kindTon: [1, 0.86, 0.36, 0.75] }),
  art('Wolf', 14, 5, 0.36, 1.1, 0, [], { boese: true, schaden: 3, reichweite: 1.5, takt: 0.9, aktiv: NACHT, rudel: 3, jung: 2, jaeger: true }),
  art('Bär', 30, 3.7, 0.5, 1.45, 0, [], { boese: true, schaden: 6, reichweite: 1.9, takt: 1.5, aktiv: NACHT, frisst: WUEHLT, jung: 2 }),
  art('Specht', 3, 5, 0.14, 0.45, 0, [[WALD, 1.6], [BUCHENWALD, 2], [MISCHWALD, 2.4], [FICHTENWALD, 4.5], [AUWALD, 1.4], [FOEHRENWALD, 1.6], [BERGWALD, 1], [STREUOBST, 1], [MOOR, 0.6]], { vogel: true, scheu: 5, flucht: 4, jung: 1, einzeln: true }),
  art('Spatz', 2, 5.5, 0.12, 0.36, 0, [[WIESE, 2], [WEITE, 2], [HUEGEL, 2], [STREUOBST, 3], [STEPPE, 2], [SEE, 0.8], [SEICHT, 1]], { vogel: true, rudel: 4, scheu: 5, flucht: 4, jung: 2 }),
  art('Meise', 2, 5.5, 0.12, 0.36, 0, [[WALD, 2.4], [BUCHENWALD, 2.4], [MISCHWALD, 2], [FICHTENWALD, 2], [AUWALD, 2.4], [FOEHRENWALD, 1.6], [BERGWALD, 2], [STREUOBST, 1.2], [WIESE, 1], [HUEGEL, 1], [SEE, 1], [MOOR, 1.5], [SCHNEEGEBIET, 1], [SEICHT, 1], [BERGE, 1], [ALM, 0.8], [ALPEN, 0.4]], { vogel: true, rudel: 3, scheu: 4.5, flucht: 3.5, jung: 2 }),
  art('Forelle', 3, 1.6, 0.16, 0.2, 1, [], { fisch: true, rudel: 4, jung: 2 }),
  art('Lachs', 4, 1.8, 0.2, 0.26, 1, [], { fisch: true, rudel: 3, jung: 2 }),
  art('Hecht', 6, 1.3, 0.2, 0.2, 1, [], { fisch: true }),
  art('Karpfen', 5, 0.9, 0.2, 0.34, 1, [], { fisch: true, rudel: 2, jung: 2 }),
  art('Gämse', 9, 1.9, 0.36, 1.3, 2, [[ALPEN, 4], [GLETSCHER, 1.6], [BERGWALD, 0.8], [BERGE, 0.6]], { frisst: GRAST, rudel: 5, scheu: 17, flucht: 8, hoch: 2, klettert: true, neig: 1.7, jung: 2 }),
  art('Murmeltier', 5, 1.6, 0.24, 0.5, 1, [[ALPEN, 3.4], [ALM, 3.4]], { frisst: GRAST, rudel: 4, scheu: 17, flucht: 8, maennchen: true, bau: true, jung: 3 }),
  art('Steinbock', 14, 1.4, 0.42, 1.4, 3, [[ALPEN, 2.6], [GLETSCHER, 1]], { frisst: GRAST, rudel: 3, scheu: 12, flucht: 5, hoch: 2, klettert: true, neig: 1.7, stoesst: true }),
  art('Eichhörnchen', 3, 2.6, 0.14, 0.38, 0, [[WALD, 2.4], [BUCHENWALD, 2.4], [MISCHWALD, 2.4], [FICHTENWALD, 2], [BERGWALD, 0.8]], { baumtier: true, frisst: PICKT, scheu: 10, flucht: 5, maennchen: true, jung: 2, neig: 1.2 }),
  art('Reiher', 5, 1, 0.24, 1.45, 1, [], { vogel: true, watet: true, scheu: 15, flucht: 8, neig: 1.9 }),
  art('Biene', 2, 3, 0.09, 0.16, 0, [], { biene: true, jung: 1 }),
  art('Fischotter', 8, 1.9, 0.24, 0.42, 1, [], { schwimmt: true, otter: true, jaeger: true, scheu: 11, flucht: 5, maennchen: true, jung: 2 }),
  art('Reh', 7, 1.9, 0.32, 1.3, 2, [[WALD, 2.4], [BUCHENWALD, 2.6], [MISCHWALD, 2.4], [FICHTENWALD, 1.4], [FOEHRENWALD, 1.8], [AUWALD, 2], [HUEGEL, 1.4], [WEITE, 0.8], [STREUOBST, 1], [MOOR, 1.2], [SEE, 1.4], [STEPPE, 0.8]], { frisst: GRAST, rudel: 2, aktiv: DAEMMER, scheu: 19, flucht: 9, neig: 1.9, senk: 1, jung: 2, deckung: true, huepfig: true, kindTon: [0.98, 0.84, 0.6, 0.28] }),
  art('Steinadler', 7, 7, 0.24, 0.65, 1, [[ALPEN, 1.2], [BERGE, 0.6], [ALM, 0.5], [GLETSCHER, 0.5]], { vogel: true, adler: true, scheu: 18, flucht: 11, jung: 1, einzeln: true, neig: 0.7 }),
  art('Storch', 5, 1, 0.24, 1.25, 1, [], { vogel: true, watet: true, scheu: 12, flucht: 6, neig: 2, rudel: 2, jung: 2 }),
  art('Frosch', 2, 1.5, 0.12, 0.16, 0, [], { schwimmt: true, frosch: true, huepft: true, rudel: 4, scheu: 5, flucht: 2.6, jung: 1, neig: 0.3, aktiv: DAEMMER }),
  art('Igel', 4, 0.7, 0.14, 0.28, 0, [[WALD, 1.2], [BUCHENWALD, 1], [STREUOBST, 1.6], [HUEGEL, 0.9], [AUWALD, 1], [WEITE, 0.4]], { frisst: WUEHLT, aktiv: NACHT, scheu: 0, flucht: 3, jung: 3, kugel: true, einzeln: true, neig: 0.6 }),
  art('Uhu', 6, 5, 0.2, 0.75, 0, [[FICHTENWALD, 1.2], [MISCHWALD, 1.2], [BERGE, 1.2], [BUCHENWALD, 0.7], [BERGWALD, 0.8]], { vogel: true, eule: true, aktiv: NACHT, scheu: 9, flucht: 5, jung: 1, einzeln: true, neig: 0.5 }),
  art('Auerhahn', 6, 1.2, 0.24, 0.85, 1, [[BERGWALD, 2.4], [FICHTENWALD, 1.2], [SCHNEEGEBIET, 0.8], [MOOR, 0.6]], { frisst: PICKT, fluegel: true, rudel: 2, scheu: 11, flucht: 5, jung: 4, neig: 1.5, balz: true, faecher: true, kindTon: [0.86, 0.7, 0.46, 0.7] }),
  art('Schmetterling', 1, 1.6, 0.08, 0.12, 0, [], { biene: true, falter: true, jung: 0 }),
];
export const HIRSCH = 0, HASE = 1, WILDSCHWEIN = 2, SCHAF = 3, KUH = 4, HUHN = 5, FUCHS = 6, DACHS = 7, ENTE = 8, WOLF = 9, BAER = 10, SPECHT = 11, SPATZ = 12, MEISE = 13, FORELLE = 14, HECHT = 16, GAEMSE = 18, MURMELTIER = 19, STEINBOCK = 20, HOERNCHEN = 21, REIHER = 22, BIENE = 23, OTTER = 24, REH = 25, ADLER = 26, STORCH = 27, FROSCH = 28, IGEL = 29, UHU = 30, AUERHAHN = 31, FALTER = 32;
