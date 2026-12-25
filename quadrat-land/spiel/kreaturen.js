// Tiere und Gegner: Modelle aus Quadern, Verhalten, Erscheinen und Verschwinden.
import * as D from './daten.js';
import { FELL } from './texturen.js';
import { bewege, strahlKasten, frei } from './physik.js';
import { WIESE, WALD, BERGE, WUESTE, SCHNEEGEBIET, SEE, MOOR } from './welt-gen.js';

// Maße in 1/16 Block, Blickrichtung -z. Knochen: 0 Rumpf, 1 Kopf, 2-5 Beine, 6 Schwanz, 7/8 Flügel
class Bau {
  constructor() { this.q = []; this.achsen = new Float32Array(30); }
  achse(k, x, y, z) { this.achsen[k * 3] = x; this.achsen[k * 3 + 1] = y; this.achsen[k * 3 + 2] = z; return this; }
  q1(k, fell, x, y, z, b, h, t) { this.q.push([k, FELL[fell], x, y, z, b, h, t]); return this; }
  q2(k, fell, x, y, z, b, h, t) { return this.q1(k, fell, x, y, z, b, h, t).q1(k, fell, -x - b, y, z, b, h, t); }  // spiegelbildliches Paar
  beine(fell, x, zv, zh, dicke, hoehe, huf) {
    let k = 2;
    for (const z of [zv, zh]) for (const s of [-1, 1]) {
      const x0 = s < 0 ? -x - dicke / 2 : x - dicke / 2;
      this.achse(k, s * x, hoehe, z);
      this.q1(k, fell, x0, huf ? 1.4 : 0, z - dicke / 2, dicke, hoehe + 1 - (huf ? 1.4 : 0), dicke);
      if (huf) this.q1(k, huf, x0 - 0.1, 0, z - dicke / 2 - 0.1, dicke + 0.2, 1.5, dicke + 0.2);
      k++;
    }
    return this;
  }
  ecken() {
    const v = new Float32Array(this.q.length * 24 * 9); let o = 0;
    const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const U = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [1, 0, 0], [1, 0, 0], [-1, 0, 0]], V = [[0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [0, 1, 0], [0, 1, 0]];
    this.q.forEach(([k, s, x, y, z, b, h, t], i) => {
      const m = [x + b / 2, y + h / 2, z + t / 2], g = [b / 2, h / 2, t / 2];
      for (let f = 0; f < 6; f++) {
        const lu = Math.abs(U[f][0]) * b + Math.abs(U[f][2]) * t, lv = Math.abs(V[f][1]) * h + Math.abs(V[f][2]) * t;
        for (let e = 0; e < 4; e++) {
          const su = e === 1 || e === 2 ? 1 : -1, sv = e >= 2 ? 1 : -1;
          for (let a = 0; a < 3; a++) v[o++] = m[a] + (N[f][a] + U[f][a] * su + V[f][a] * sv) * g[a];
          v[o++] = i * 0.13 + (su + 1) / 2 * lu / 16; v[o++] = i * 0.19 - (sv + 1) / 2 * lv / 16;
          v[o++] = s; v[o++] = k; v[o++] = f; v[o++] = 0;
        }
      }
    });
    return v;
  }
}

function modelle() {
  const m = [];
  const b = () => new Bau();
  m.push(b().achse(1, 0, 26, -9).beine('hirsch', 2.4, -6, 6.6, 2, 12, 'huf')                                                    // Hirsch
    .q1(0, 'hirsch', -3.5, 12, -8, 7, 8, 17).q1(0, 'hirsch_hell', -3, 11.6, -7, 6, 1, 15).q1(0, 'hirsch_hell', -1.5, 15, 8.6, 3, 4, 1.2).q1(0, 'hirsch', -2, 17, -11, 4, 10, 4.6)
    .q1(1, 'hirsch', -2.2, 24.5, -14.6, 4.4, 4.8, 7).q1(1, 'hirsch_hell', -1.5, 24.6, -17.6, 3, 3, 3.2).q1(1, 'dunkel', -1.1, 26.4, -18, 2.2, 1.3, 1).q2(1, 'auge', 1.9, 27, -12.8, 0.5, 1.2, 1.2)
    .q2(1, 'hirsch', 2, 28, -9.4, 3, 1.6, 1).q2(1, 'horn', 1.2, 29, -10.4, 1, 4, 1).q2(1, 'horn', 2, 32.4, -10.4, 1, 3.6, 1).q2(1, 'horn', 2.9, 35.4, -10.4, 1, 4, 1).q2(1, 'horn', 1.3, 30.6, -13, 0.9, 0.9, 3).q2(1, 'horn', 2.9, 35.2, -13, 0.9, 0.9, 3));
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
    .q1(1, 'kuh_weiss', -3, 14, -15.5, 6, 7, 7).q1(1, 'ruessel', -2.5, 13.6, -17.2, 5, 3.6, 2.4).q2(1, 'dunkel', 0.7, 15, -17.4, 0.9, 0.8, 0.4).q2(1, 'auge', 2.7, 18, -13.6, 0.5, 1.2, 1.2).q2(1, 'horn', 2.8, 20, -11.6, 1.9, 1.1, 1.1).q2(1, 'horn', 4, 20.4, -11.6, 1, 2.3, 1.1).q2(1, 'kuh', 3, 17.6, -10.6, 3, 1.6, 1)
    .q1(6, 'kuh', -0.5, 9, 9.8, 1, 9.6, 1).q1(6, 'kuh_weiss', -0.9, 7, 9.5, 1.8, 2.6, 1.6));
  m.push(b().achse(1, 0, 8, -2.4).achse(2, -1.3, 3.6, 0).achse(3, 1.3, 3.6, 0).achse(7, -2.5, 7.4, 0).achse(8, 2.5, 7.4, 0)          // Huhn
    .q1(0, 'huhn', -2.5, 3.4, -3, 5, 4.8, 6.5).q1(0, 'huhn_dunkel', -1.4, 6.6, 3, 2.8, 4.2, 2)
    .q1(1, 'huhn', -1.4, 7.2, -4.5, 2.8, 4.4, 2.9).q1(1, 'schnabel', -0.6, 9.4, -5.8, 1.2, 1, 1.5).q1(1, 'kamm', -0.4, 11.4, -4.6, 0.8, 1.5, 2.6).q1(1, 'kamm', -0.5, 8, -5, 1, 1.4, 0.7).q2(1, 'auge', 1.1, 10, -4, 0.5, 0.8, 0.8)
    .q1(7, 'huhn', -3.2, 4.2, -2, 0.8, 3.3, 5).q1(8, 'huhn', 2.4, 4.2, -2, 0.8, 3.3, 5)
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
    .q1(7, 'ente', -2.8, 2.9, -2.4, 0.8, 2.6, 6).q1(8, 'ente', 2, 2.9, -2.4, 0.8, 2.6, 6)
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
    .q1(7, fluegel, -1.8 * g, 2 * g, -1.4 * g, 0.5 * g, 1.7 * g, 3.8 * g).q1(8, fluegel, 1.3 * g, 2 * g, -1.4 * g, 0.5 * g, 1.7 * g, 3.8 * g)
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
  return m;
}

const art = (name, leben, tempo, b, h, fleisch, biome, mehr) => Object.assign({ name, leben, tempo, b, h, fleisch, biome, boese: false, schaden: 0, aeser: false, rudel: 1 }, mehr);
export const ARTEN = [
  art('Hirsch', 10, 1.7, 0.42, 1.8, 2, [WALD, BERGE, SCHNEEGEBIET, SEE, MOOR], { aeser: true, rudel: 3 }),
  art('Hase', 4, 2.2, 0.18, 0.5, 1, [WIESE, WALD, SCHNEEGEBIET, WUESTE, SEE], { huepft: true, rudel: 3 }),
  art('Wildschwein', 12, 1.5, 0.4, 0.95, 3, [WALD, MOOR], { aeser: true, rudel: 3 }),
  art('Schaf', 8, 1.2, 0.42, 1.15, 2, [WIESE, BERGE, SCHNEEGEBIET], { aeser: true, rudel: 4, wolle: 1 }),
  art('Kuh', 12, 1.1, 0.45, 1.35, 3, [WIESE, SEE], { aeser: true, rudel: 3 }),
  art('Huhn', 4, 1.3, 0.2, 0.75, 1, [WIESE], { aeser: true, fluegel: true, rudel: 4 }),
  art('Fuchs', 6, 2.1, 0.25, 0.75, 1, [WALD, WIESE, SCHNEEGEBIET, WUESTE, SEE, MOOR], {}),
  art('Dachs', 7, 1.2, 0.28, 0.55, 1, [WALD, BERGE], {}),
  art('Ente', 4, 1.1, 0.2, 0.6, 1, [], { schwimmt: true, fluegel: true, rudel: 4 }),
  art('Wolf', 14, 5, 0.36, 1.1, 0, [WIESE, WALD, BERGE, WUESTE, SCHNEEGEBIET, SEE, MOOR], { boese: true, schaden: 3, reichweite: 1.5, takt: 0.9 }),
  art('Bär', 30, 3.7, 0.5, 1.45, 0, [WIESE, WALD, BERGE, SCHNEEGEBIET, SEE, MOOR], { boese: true, schaden: 6, reichweite: 1.9, takt: 1.5 }),
  art('Specht', 3, 5, 0.14, 0.45, 0, [WALD, MOOR], { vogel: true }),
  art('Spatz', 2, 5.5, 0.12, 0.36, 0, [WIESE, WALD, SEE], { vogel: true, rudel: 4 }),
  art('Meise', 2, 5.5, 0.12, 0.36, 0, [WALD, WIESE, SEE, MOOR, SCHNEEGEBIET], { vogel: true, rudel: 3 }),
  art('Forelle', 3, 1.6, 0.16, 0.2, 1, [], { fisch: true, rudel: 4 }),
  art('Lachs', 4, 1.8, 0.2, 0.26, 1, [], { fisch: true, rudel: 3 }),
  art('Hecht', 6, 1.3, 0.2, 0.2, 1, [], { fisch: true }),
  art('Karpfen', 5, 0.9, 0.2, 0.34, 1, [], { fisch: true, rudel: 2 }),
];
export const ENTE = 8, WOLF = 9, BAER = 10;
// Vier Gruppen mit eigenen Höchstzahlen: Landtiere und Enten, Gegner, Vögel, Fische
const LAND = 0, GEGNER = 1, VOGEL = 2, FISCH = 3, ZAHL = [26, 10, 8, 12];
for (const d of ARTEN) d.gruppe = d.boese ? GEGNER : d.vogel ? VOGEL : d.fisch ? FISCH : LAND;
const VOEGEL = [], FISCHE = []; ARTEN.forEach((d, i) => { if (d.vogel) VOEGEL.push(i); else if (d.fisch) FISCHE.push(i); });
// Wilde Tiere und Gegner entstehen und verschwinden von selbst; dazu kommen Plätze für Tiere aus Spawn-Eiern
const MAX = ZAHL[0] + ZAHL[1] + ZAHL[2] + ZAHL[3] + 60, FERN = 92;
const STAMM = b => b === D.EICHENSTAMM || b === D.BIRKENSTAMM || b === D.TANNENSTAMM;
const RX = [1, -1, 0, 0], RZ = [0, 0, 1, -1];

class Wesen {
  constructor() {
    this.da = false; this.art = 0; this.x = this.y = this.z = 0; this.vx = this.vy = this.vz = 0; this.b = 0.3; this.h = 1; this.amBoden = false; this.stoss = false;
    this.gier = 0; this.ziel = 0; this.leben = 1; this.uhr = 0; this.geht = 0; this.flucht = 0; this.phase = 0; this.schwung = 0; this.getroffen = 0; this.tot = 0; this.angriff = 0; this.ruf = 0; this.kopf = 0; this.kopfZiel = 0; this.hell = 240; this.blass = 0; this.bleibt = false;
    this.fliegt = false; this.haengt = false; this.zx = this.zy = this.zz = 0; this.stamm = -1; this.klopft = 0; this.steigt = 0;
  }
}

export class Kreaturen {
  constructor(grafik, klang) {
    this.grafik = grafik; this.klang = klang;
    this.modelle = modelle().map(m => { const g = grafik.modell(m.ecken(), m.q.length * 6); g.achsen = m.achsen; return g; });
    this.liste = []; for (let i = 0; i < MAX; i++) this.liste.push(new Wesen());
    this.knochen = new Float32Array(160);
    this.uhr = 0; this.erstes = 0; this.gegner = 6; this.staerke = 1;
    this.schlaf = [];                               // Tiere aus Spawn-Eiern, die gerade zu weit weg sind
    this.treffer = null; this.trefferWeit = 0;
  }
  leeren() { for (const w of this.liste) { if (w.da && w.bleibt) this.lege(w); w.da = false; } this.uhr = 0; this.erstes = 160; }
  lade(tiere) { for (const w of this.liste) w.da = false; this.schlaf = (tiere || []).filter(t => ARTEN[t.art]); this.leeren(); }
  lege(w) { if (w.tot <= 0) this.schlaf.push({ art: w.art, x: w.x, y: w.y, z: w.z, leben: w.leben }); }
  bewahrte() { const a = this.schlaf.slice(); for (const w of this.liste) if (w.da && w.bleibt && w.tot <= 0) a.push({ art: w.art, x: w.x, y: w.y, z: w.z, leben: w.leben }); return a; }
  zaehle(gruppe) { let n = 0; for (let i = 0; i < MAX; i++) { const w = this.liste[i]; if (w.da && !w.bleibt && ARTEN[w.art].gruppe === gruppe) n++; } return n; }
  platz() { for (let i = 0; i < MAX; i++) if (!this.liste[i].da) return this.liste[i]; return null; }
  setze(w, k, x, y, z, bleibt) {
    const d = ARTEN[k];
    w.da = true; w.art = k; w.x = x; w.y = y; w.z = z; w.vx = w.vy = w.vz = 0; w.b = d.b; w.h = d.h; w.leben = d.leben; w.bleibt = bleibt;
    w.gier = w.ziel = Math.random() * 6.28; w.uhr = Math.random() * 4; w.geht = 0; w.flucht = 0; w.phase = Math.random() * 6; w.schwung = 0; w.getroffen = 0; w.tot = 0; w.angriff = 0.5; w.ruf = 4 + Math.random() * 40; w.kopf = w.kopfZiel = 0; w.blass = 0; w.fliegt = w.haengt = false; w.stamm = -1; w.klopft = 0; w.steigt = 0;
  }
  // Passt eine Kreatur dieser Art an die Stelle? x, z = Mitte, y = Füße
  passt(welt, k, x, y, z) { const d = ARTEN[k]; return (!d.fisch || D.NASS[welt.roh(Math.floor(x), Math.floor(y + d.h / 2), Math.floor(z))] === 1) && frei(welt, x - d.b, y + 0.01, z - d.b, x + d.b, y + d.h, z + d.b); }
  ausEi(welt, k, x, y, z) {
    const w = this.platz(); if (w === null || !this.passt(welt, k, x, y, z)) return false;
    this.setze(w, k, x, y, z, true); this.klang.ruf(k, x, y, z, false); return true;
  }
  wecke(welt, sp) {
    for (let i = this.schlaf.length - 1; i >= 0; i--) {
      const t = this.schlaf[i]; if (Math.hypot(t.x - sp.x, t.z - sp.z) > FERN - 12 || !welt.bereit(Math.floor(t.x), Math.floor(t.z)) || (ARTEN[t.art].boese && this.gegner === 0)) continue;
      const w = this.platz(); if (w === null) return;
      this.setze(w, t.art, t.x, t.y, t.z, true); w.leben = t.leben; this.schlaf.splice(i, 1);
    }
  }

  // Boden für eine Kreatur in Spalte x,z suchen: Rückgabe Fußhöhe oder -1; wasser = Oberfläche muss Wasser sein
  boden(welt, x, z, wasser) {
    if (!welt.bereit(x, z)) return -1;
    for (let y = D.CH - 2; y > 30; y--) {
      const b = welt.block(x, y, z);
      if (b === D.LUFT || (!D.FEST[b] && !D.NASS[b])) continue;   // Pflanzen stehen nicht im Weg
      if (wasser) return D.NASS[b] ? y + 0.6 : -1;
      return D.BODEN[b] ? y + 1 : -1;
    }
    return -1;
  }
  // höchster fester Block einer Spalte (auch Laub) als Landeplatz für Vögel; -1 = Wasser oder nicht geladen
  gipfel(welt, x, z) { if (!welt.bereit(x, z)) return -1; for (let y = D.CH - 2; y > 30; y--) { const b = welt.roh(x, y, z); if (D.NASS[b]) return -1; if (D.FEST[b]) return y + 1; } return -1; }
  // Vögel (auf Bäumen oder am Boden) und Fische (in tiefem Wasser)
  erscheineKlein(welt, gen, sp, gruppe, nah, fern, frisch) {
    const a = Math.random() * 6.283, r = nah + Math.random() * (fern - nah), mx = Math.floor(sp.x + Math.cos(a) * r), mz = Math.floor(sp.z + Math.sin(a) * r), g = this.grafik;
    gen.spalte(mx, mz); const biom = gen.biom; let k = -1, n = 0;
    if (gruppe === FISCH) { if (gen.h > D.MEER - 3 || biom === SCHNEEGEBIET) return; k = FISCHE[Math.random() * FISCHE.length | 0]; }
    else for (const i of VOEGEL) if (ARTEN[i].biome.includes(biom) && Math.random() * ++n < 1) k = i;
    if (k < 0) return;
    for (let i = 1 + Math.floor(Math.random() * ARTEN[k].rudel); i > 0; i--) {
      const x = mx + Math.floor(Math.random() * 7) - 3, z = mz + Math.floor(Math.random() * 7) - 3; let y;
      if (gruppe === FISCH) { if (!welt.bereit(x, z)) continue; let u = D.MEER; while (u > 30 && D.NASS[welt.roh(x, u, z)]) u--; if (D.MEER - u < 2) continue; y = u + 1.1 + Math.random() * (D.MEER - u - 1.4); }
      else { y = this.gipfel(welt, x, z); if (y < 0) continue; }
      if (!this.passt(welt, k, x + 0.5, y, z + 0.5)) continue;
      if (!frisch && Math.hypot(x - sp.x, z - sp.z) < 36 && g.imBild(x - 1 - g.kx, y - g.ky, z - 1 - g.kz, x + 2 - g.kx, y + 2 - g.ky, z + 2 - g.kz)) continue;
      const w = this.platz(); if (w === null) return; this.setze(w, k, x + 0.5, y, z + 0.5, false);
    }
  }
  erscheine(welt, gen, sp, boese, nah, fern, frisch) {
    const r = nah + Math.random() * (fern - nah), eilt = Math.hypot(sp.vx, sp.vz) > 7;
    // wer schnell unterwegs ist, trifft vor sich auf neue Tiere
    const a = eilt ? Math.atan2(sp.vz, sp.vx) + (Math.random() - 0.5) * 2.4 : Math.random() * Math.PI * 2, mx = Math.floor(sp.x + Math.cos(a) * r), mz = Math.floor(sp.z + Math.sin(a) * r);
    gen.spalte(mx, mz); const biom = gen.biom, see = gen.h < D.MEER - 1 && biom !== SCHNEEGEBIET;
    let k = -1;
    if (boese) k = biom === WUESTE || see || Math.random() < 0.65 ? WOLF : BAER;
    else if (see) k = ENTE;
    else { let n = 0; for (let i = 0; i < ENTE; i++) if (ARTEN[i].biome.includes(biom) && Math.random() * ++n < 1) k = i; }
    if (k < 0 || (boese && see)) return;
    if (k === ENTE) { let n = 0; for (const w of this.liste) if (w.da && w.art === ENTE) n++; if (n > 5) return; }   // Seen sollen nicht voller Enten sein
    const g = this.grafik, zahl = 1 + Math.floor(Math.random() * ARTEN[k].rudel);
    for (let i = 0; i < zahl; i++) {                // Rudel und Herden stehen beieinander
      const x = mx + (i ? Math.floor(Math.random() * 11) - 5 : 0), z = mz + (i ? Math.floor(Math.random() * 11) - 5 : 0), y = this.boden(welt, x, z, k === ENTE);
      if (y < 0 || Math.abs(y - sp.y) > 75 || !this.passt(welt, k, x + 0.5, y, z + 0.5)) continue;
      // nicht plötzlich im Blickfeld auftauchen
      if (!frisch && Math.hypot(x - sp.x, z - sp.z) < 50 && g.imBild(x - 1 - g.kx, y - g.ky, z - 1 - g.kz, x + 2 - g.kx, y + 2 - g.ky, z + 2 - g.kz)) continue;
      const w = this.platz(); if (w === null) return;
      this.setze(w, k, x + 0.5, y, z + 0.5, false);
    }
  }

  aktualisiere(dt, welt, gen, sp, nacht, jagd) {
    this.uhr -= dt;
    if (this.uhr <= 0) {
      this.uhr = 0.5; this.wecke(welt, sp);
      const n = this.zaehle(LAND), v = this.zaehle(VOGEL), f = this.zaehle(FISCH);
      if (this.erstes > 0) {
        this.erstes--; this.uhr = 0;
        if (n < ZAHL[LAND] - 4) this.erscheine(welt, gen, sp, false, 10, 62, true);
        if (v < ZAHL[VOGEL] - 3) this.erscheineKlein(welt, gen, sp, VOGEL, 8, 50, true);
        if (f < ZAHL[FISCH] - 3) this.erscheineKlein(welt, gen, sp, FISCH, 4, 40, true);
      } else {
        if (n < ZAHL[LAND] - 3) this.erscheine(welt, gen, sp, false, 24, 66, false);
        if (v < ZAHL[VOGEL] - 3) this.erscheineKlein(welt, gen, sp, VOGEL, 18, 52, false);
        if (f < ZAHL[FISCH] - 3) for (let i = 0; i < 3; i++) this.erscheineKlein(welt, gen, sp, FISCH, 9, 42, false);
        if (nacht && this.zaehle(GEGNER) < this.gegner && Math.random() < 0.037 * this.gegner) this.erscheine(welt, gen, sp, true, 22, 46, false);
      }
    }
    for (let i = 0; i < MAX; i++) { const w = this.liste[i]; if (w.da) this.schritt(w, dt, welt, sp, nacht, jagd); }
  }
  schritt(w, dt, welt, sp, nacht, jagd) {
    const d = ARTEN[w.art], dx = sp.x - w.x, dz = sp.z - w.z, weit = Math.hypot(dx, dz);
    if (weit > (d.fisch && !w.bleibt ? 56 : FERN) || !welt.bereit(Math.floor(w.x), Math.floor(w.z)) || w.y < -5 || (d.boese && this.gegner === 0)) { if (w.bleibt && w.y >= -5) this.lege(w); w.da = false; return; }
    if (w.getroffen > 0) w.getroffen -= dt;
    if (w.tot > 0) { w.tot += dt; if (w.tot > 0.9) w.da = false; w.vx *= 0.9; w.vz *= 0.9; w.vy -= 24 * dt; bewege(welt, w, dt); return; }
    if (d.boese && !nacht && !w.bleibt) { w.blass += dt; if (w.blass > 1.2) { w.da = false; return; } } else w.blass = 0;   // Gegner gibt es nur nachts, außer aus Spawn-Eiern

    const ix = Math.floor(w.x), iz = Math.floor(w.z);
    w.hell = welt.lichtBei(ix, Math.floor(w.y + w.h * 0.7), iz);
    if (d.vogel) { this.vogelSchritt(w, d, dt, welt, sp, weit); return; }
    if (d.fisch) { this.fischSchritt(w, d, dt, welt, sp, weit); return; }
    const nass = D.NASS[welt.roh(ix, Math.floor(w.y + Math.min(0.35, w.h * 0.4)), iz)];
    let tempo = 0;
    w.uhr -= dt;
    const jagt = d.boese && jagd && weit < 26 && Math.abs(sp.y - w.y) < 12;
    if (jagt) {
      w.ziel = Math.atan2(-dx, -dz); tempo = weit > d.b + 0.75 ? d.tempo : 0; w.kopfZiel = 0;
      w.angriff -= dt;
      if (weit < d.reichweite && Math.abs(sp.y - w.y) < 1.8 && w.angriff <= 0) { w.angriff = d.takt; w.kopf = -0.7; sp.verletze(d.schaden * this.staerke, dx / (weit || 1), dz / (weit || 1)); this.klang.ruf(w.art, w.x, w.y, w.z, true); }
    } else if (w.flucht > 0) { w.flucht -= dt; tempo = d.tempo * 2.4; w.kopfZiel = 0; }
    else {
      if (w.uhr <= 0) {
        w.geht = w.geht ? 0 : 1; w.uhr = w.geht ? 2 + Math.random() * 5 : 1 + Math.random() * 5; w.ziel = w.gier + (Math.random() - 0.5) * 3.4;
        w.kopfZiel = !w.geht && d.aeser && Math.random() < 0.6 ? 1 : 0;
      }
      tempo = w.geht ? Math.min(d.tempo, 2) : 0;
    }
    let dreh = w.ziel - w.gier; dreh -= Math.round(dreh / 6.283185) * 6.283185;
    w.gier += Math.max(-1, Math.min(1, dreh * 2)) * Math.min(1, dt * 6) * Math.min(1, Math.abs(dreh));
    const vx = -Math.sin(w.gier), vz = -Math.cos(w.gier);
    if (tempo > 0) {
      // vorausschauen: Stufe hochspringen, tiefe Kanten und (außer Enten) Wasser meiden
      const vorX = Math.floor(w.x + vx * (w.b + 0.55)), vorZ = Math.floor(w.z + vz * (w.b + 0.55)), fy = Math.floor(w.y + 0.01);
      if (!jagt) {
        let tief = 0; while (tief < 4 && !D.FEST[welt.roh(vorX, fy - 1 - tief, vorZ)] && !D.NASS[welt.roh(vorX, fy - 1 - tief, vorZ)]) tief++;
        const wasser = D.NASS[welt.roh(vorX, fy - 1 - tief, vorZ)] || D.NASS[welt.roh(vorX, fy, vorZ)];
        if (!nass && (tief >= 4 || (wasser && !d.schwimmt))) { tempo = 0; w.ziel = w.gier + 2 + Math.random() * 2; w.uhr = Math.max(w.uhr, 1); }
      }
      if (w.stoss && (w.amBoden || nass)) {
        if (!D.FEST[welt.roh(vorX, fy + 1, vorZ)]) w.vy = nass ? 5.5 : 8.2; else if (!jagt) w.ziel = w.gier + 1.6 + Math.random() * 2;
      }
    }
    if (d.huepft && tempo > 0 && w.amBoden) w.vy = 3.6;
    const zug = Math.min(1, dt * (w.amBoden || nass ? 9 : 2.5));
    if (nass) tempo *= d.schwimmt ? 0.9 : 0.55;
    w.vx += (vx * tempo - w.vx) * zug; w.vz += (vz * tempo - w.vz) * zug;
    if (nass) { const auf = d.schwimmt ? 0.9 : 2.2; w.vy += ((D.NASS[welt.roh(ix, Math.floor(w.y + (d.schwimmt ? 0.35 : w.h * 0.62)), iz)] ? auf : -0.6) - w.vy) * Math.min(1, dt * 6); }
    else { w.vy -= 26 * dt; if (d.fluegel && w.vy < -2.5) w.vy = -2.5; if (w.vy < -40) w.vy = -40; }
    bewege(welt, w, dt);
    // Kreaturen schieben sich auseinander und stehen nicht im Spieler
    for (let i = 0; i < MAX; i++) { const a = this.liste[i]; if (a === w || !a.da) continue; const ax = w.x - a.x, az = w.z - a.z, q = ax * ax + az * az, r = w.b + a.b; if (q < r * r && q > 1e-6 && Math.abs(w.y - a.y) < 1) { const l = Math.sqrt(q); w.vx += ax / l * 6 * dt; w.vz += az / l * 6 * dt; } }
    const v = Math.hypot(w.vx, w.vz);
    w.phase += v * dt * (d.b < 0.3 ? 7.5 : 4.6); w.schwung += (Math.min(1, v / 2.2) - w.schwung) * Math.min(1, dt * 8);
    w.kopf += (w.kopfZiel - w.kopf) * Math.min(1, dt * 4);
    w.ruf -= dt; if (w.ruf <= 0) { w.ruf = 28 + Math.random() * 55; if (weit < 30) this.klang.ruf(w.art, w.x, w.y, w.z, false); }
  }

  // Ziel eines Fluges: ein Baumstamm (Specht), sonst eine Baumkrone oder der Boden
  suchePlatz(w, welt, weg) {
    for (let i = 0; i < 24; i++) {
      const a = weg === null ? Math.random() * 6.283 : weg + (Math.random() - 0.5) * 2, r = 5 + Math.random() * 14, x = Math.floor(w.x + Math.cos(a) * r), z = Math.floor(w.z + Math.sin(a) * r), y = this.gipfel(welt, x, z);
      if (y < 0 || Math.abs(y - w.y) > 16) continue;
      if (w.art === VOEGEL[0] && i < 20) {
        for (let q = y - 1; q > y - 12; q--) if (STAMM(welt.block(x, q, z))) { const s = Math.random() * 4 | 0; if (welt.roh(x + RX[s], q, z + RZ[s]) !== D.LUFT || D.FEST[welt.roh(x + RX[s], q + 1, z + RZ[s])]) continue; w.stamm = s; w.zx = x + 0.5 + RX[s] * (0.52 + w.b); w.zy = q + 0.2; w.zz = z + 0.5 + RZ[s] * (0.52 + w.b); return true; }
        continue;
      }
      w.stamm = -1; w.zx = x + 0.3 + Math.random() * 0.4; w.zy = y; w.zz = z + 0.3 + Math.random() * 0.4; return true;
    }
    return false;
  }
  vogelSchritt(w, d, dt, welt, sp, weit) {
    w.uhr -= dt; w.phase += dt * (w.fliegt ? 26 : 5);
    const scheu = weit < 4 && Math.abs(sp.y - w.y) < 4, dx = w.zx - w.x, dy = w.zy - w.y, dz = w.zz - w.z, h = Math.hypot(dx, dz);
    if (!w.fliegt && (w.uhr <= 0 || scheu || w.flucht > 0)) {
      if ((scheu || w.flucht > 0 || Math.random() < 0.45) && this.suchePlatz(w, welt, scheu || w.flucht > 0 ? Math.atan2(w.z - sp.z, w.x - sp.x) : null)) { w.fliegt = true; w.haengt = false; w.flucht = 0; w.uhr = 9; w.vy = 3; w.kopfZiel = 0; w.klopft = 0; }
      else { w.uhr = 1.5 + Math.random() * 4; w.kopfZiel = !w.haengt && Math.random() < 0.6 ? 1 : 0; if (w.haengt && Math.random() < 0.6) { w.klopft = 0.62; if (weit < 34) this.klang.bei('klopfen', w.x, w.y, w.z, 0.55, 'tiere'); } else if (w.amBoden) { w.vy = 2.6; w.ziel = w.gier = Math.random() * 6.283; w.vx = -Math.sin(w.gier) * 1.6; w.vz = -Math.cos(w.gier) * 1.6; } }
    }
    if (w.klopft > 0) w.klopft -= dt;
    if (w.fliegt) {
      const bogen = Math.min(3.2, h * 0.45), l = Math.hypot(dx, dy + bogen, dz) || 1, v = d.tempo * Math.min(1, 0.35 + h * 0.4), z = Math.min(1, dt * 5);
      w.vx += (dx / l * v - w.vx) * z; w.vy += ((dy + bogen) / l * v - w.vy) * z; w.vz += (dz / l * v - w.vz) * z;
      if (w.stoss) { w.vy = 4; if (h < 0.7) w.uhr -= 1; }
      if (h > 0.2) w.gier = Math.atan2(-w.vx, -w.vz);
      bewege(welt, w, dt);
      if (h < 0.3 && Math.abs(dy) < 0.45) {
        w.fliegt = false; w.uhr = 2 + Math.random() * 7; w.vx = w.vy = w.vz = 0;
        if (w.stamm >= 0) { w.haengt = true; w.x = w.zx; w.y = w.zy; w.z = w.zz; w.gier = Math.atan2(RX[w.stamm], RZ[w.stamm]); }
      } else if (w.uhr <= 0) { w.fliegt = false; w.uhr = 1; }
    } else if (w.haengt) {
      w.vx = w.vy = w.vz = 0;
      if (!STAMM(welt.block(Math.floor(w.x - RX[w.stamm] * 0.7), Math.floor(w.y), Math.floor(w.z - RZ[w.stamm] * 0.7)))) { w.haengt = false; w.uhr = 0; }
    } else {
      const nass = D.NASS[welt.roh(Math.floor(w.x), Math.floor(w.y + 0.1), Math.floor(w.z))]; if (nass) { w.vy = 3; w.uhr = Math.min(w.uhr, 0.2); w.flucht = 1; } else w.vy = Math.max(-3, w.vy - 14 * dt);
      const z = Math.min(1, dt * (w.amBoden ? 10 : 1)); w.vx -= w.vx * z; w.vz -= w.vz * z; bewege(welt, w, dt);
    }
    w.kopf += (w.kopfZiel * (0.5 + 0.5 * Math.sin(w.phase * 1.6)) - w.kopf) * Math.min(1, dt * 12);
    w.ruf -= dt; if (w.ruf <= 0) { w.ruf = 22 + Math.random() * 40; if (weit < 30) this.klang.ruf(w.art, w.x, w.y, w.z, false); }
  }
  fischSchritt(w, d, dt, welt, sp, weit) {
    const drin = (x, y, z) => D.NASS[welt.roh(Math.floor(x), Math.floor(y + d.h / 2), Math.floor(z))] === 1;
    if (!drin(w.x, w.y, w.z)) {                     // an Land: zappelt und stirbt bald
      w.phase += dt * 30; w.leben -= dt * 0.7; if (w.leben <= 0) { w.tot = 0.001; return; }
      if (w.amBoden && Math.random() < dt * 4) { w.vy = 3.4; w.vx = (Math.random() - 0.5) * 3; w.vz = (Math.random() - 0.5) * 3; }
      w.vy -= 20 * dt; if (w.amBoden) { w.vx *= 0.8; w.vz *= 0.8; } bewege(welt, w, dt); return;
    }
    w.uhr -= dt; if (w.flucht > 0) w.flucht -= dt;
    if (w.uhr <= 0) { w.uhr = 1.5 + Math.random() * 4; w.geht = Math.random() < 0.8 ? 1 : 0; w.ziel = w.gier + (Math.random() - 0.5) * 2.4; w.steigt = (Math.random() - 0.5) * 0.8; }
    if (weit < 2.6 && Math.abs(sp.y - w.y) < 3 && w.flucht <= 0) { w.flucht = 1.3; w.ziel = Math.atan2(sp.x - w.x, sp.z - w.z) + (Math.random() - 0.5); }
    let vx = -Math.sin(w.gier), vz = -Math.cos(w.gier); const vor = d.b + 0.55;
    if (!drin(w.x + vx * vor, w.y, w.z + vz * vor)) { w.ziel = w.gier + (drin(w.x + vz * vor, w.y, w.z - vx * vor) ? 1.3 : drin(w.x - vz * vor, w.y, w.z + vx * vor) ? -1.3 : 3); w.geht = 1; w.uhr = Math.max(w.uhr, 0.8); }
    if (!drin(w.x, w.y + d.h / 2 + 0.3, w.z)) w.steigt = -0.35; else if (!drin(w.x, w.y - d.h / 2 - 0.2, w.z)) w.steigt = 0.35;
    let dreh = w.ziel - w.gier; dreh -= Math.round(dreh / 6.283185) * 6.283185; w.gier += dreh * Math.min(1, dt * 4);
    vx = -Math.sin(w.gier); vz = -Math.cos(w.gier);
    const v = d.tempo * (w.flucht > 0 ? 2.6 : w.geht ? 0.7 : 0.08), z = Math.min(1, dt * 3), x0 = w.x, y0 = w.y, z0 = w.z;
    w.vx += (vx * v - w.vx) * z; w.vz += (vz * v - w.vz) * z; w.vy += (w.steigt * (0.3 + v * 0.4) - w.vy) * z;
    bewege(welt, w, dt);
    if (!drin(w.x, w.y, w.z)) { w.x = x0; w.y = y0; w.z = z0; w.vx = w.vy = w.vz = 0; w.ziel = w.gier + 2.5; w.steigt = -0.2; }
    w.phase += dt * (3 + v * 7);
  }

  // anvisierte Kreatur suchen
  ziele(ox, oy, oz, dx, dy, dz, reichweite) {
    this.treffer = null; this.trefferWeit = reichweite;
    for (let i = 0; i < MAX; i++) {
      const w = this.liste[i]; if (!w.da || w.tot > 0) continue;
      const b = w.b + 0.12, t = strahlKasten(ox, oy, oz, dx, dy, dz, w.x - b, w.y, w.z - b, w.x + b, w.y + w.h + 0.1, w.z + b);
      if (t >= 0 && t < this.trefferWeit) { this.treffer = w; this.trefferWeit = t; }
    }
    return this.treffer;
  }
  schlage(w, schaden, dx, dz) {                     // true = erlegt
    if (w.tot > 0 || w.getroffen > 0.12) return false;
    w.leben -= schaden; w.getroffen = 0.28; w.vx += dx * 6; w.vz += dz * 6; w.vy = Math.max(w.vy, 4);
    this.klang.ruf(w.art, w.x, w.y, w.z, true);
    if (w.leben <= 0) { w.tot = 0.001; return true; }
    if (!ARTEN[w.art].boese) { w.flucht = 5; w.ziel = Math.atan2(-dx, -dz) + (Math.random() - 0.5); }
    return false;
  }
  imWeg(x, y, z) { for (let i = 0; i < MAX; i++) { const w = this.liste[i]; if (w.da && w.x + w.b > x && w.x - w.b < x + 1 && w.z + w.b > z && w.z - w.b < z + 1 && w.y + w.h > y && w.y < y + 1) return true; } return false; }

  zeichne() {
    const g = this.grafik, k = this.knochen; let an = false;
    for (let i = 0; i < MAX; i++) {
      const w = this.liste[i]; if (!w.da) continue;
      const x = w.x - g.kx, y = w.y - g.ky, z = w.z - g.kz, r = 1.4;
      if (!g.imBild(x - r, y - 0.2, z - r, x + r, y + 2.6, z + r)) continue;
      if (!an) { an = true; g.wesenBeginn(); }
      const m = this.modelle[w.art], a = m.achsen, s = Math.max(0.01, 1 - Math.max(0, w.blass - 0.2)) / 16, kipp = w.tot > 0 ? Math.min(1, w.tot * 3) * 1.5 : 0;
      const hang = w.haengt ? 1.25 : 0, cp = Math.cos(hang), sp = Math.sin(hang), cg = Math.cos(w.gier), sg = Math.sin(w.gier), ck = Math.cos(kipp), sk = Math.sin(kipp), d = ARTEN[w.art];
      for (let b = 0; b < 10; b++) {
        let rx = 0, rz = 0, ry = 0;
        if (d.fisch) ry = Math.sin(w.phase - (b === 6 ? 0.9 : 0)) * (b === 6 ? 0.5 : 0.09);
        else if (d.vogel) {
          if (b === 1) rx = w.klopft > 0 ? Math.sin(w.klopft * 57) * 0.5 : -w.kopf * 1.1;
          else if (b === 2 || b === 3) rx = w.fliegt ? 1.1 : 0;
          else if (b >= 7 && w.fliegt) rz = (b === 7 ? -1 : 1) * (1.45 + Math.sin(w.phase) * 0.85);
        } else if (b === 1) rx = -w.kopf * 0.9 + Math.sin(w.phase * 0.5) * 0.04 * w.schwung;
        else if (b >= 2 && b <= 5) rx = d.huepft ? (w.amBoden ? 0 : b < 4 ? 0.8 : -0.8) : Math.sin(w.phase + (d.fluegel ? (b === 2 ? 0 : Math.PI) : b === 2 || b === 5 ? 0 : Math.PI)) * 0.75 * w.schwung;
        else if (b === 6) rx = -0.25 + Math.sin(w.phase * 0.7) * 0.15 * w.schwung;
        else if (b >= 7) rz = (b === 7 ? -1 : 1) * (!w.amBoden && d.fluegel && w.vy < -1 ? 0.7 + Math.sin(w.phase * 3 + w.y * 14) * 0.6 : 0);
        const c = Math.cos(rx), n = Math.sin(rx), cz = Math.cos(rz), nz = Math.sin(rz), px = a[b * 3], py = a[b * 3 + 1], pz = a[b * 3 + 2], o = b * 16;
        // lokal: L = Rx(rx) * Rz(rz), dann Kippen um z, dann Gieren um y
        let l00 = cz, l01 = -nz, l02 = 0, l10 = c * nz, l11 = c * cz, l12 = -n, l20 = n * nz, l21 = n * cz, l22 = c;
        if (ry !== 0) { const cy = Math.cos(ry), ny = Math.sin(ry); l00 = cy; l01 = 0; l02 = ny; l10 = 0; l11 = 1; l12 = 0; l20 = -ny; l21 = 0; l22 = cy; }
        const tx = px - (l00 * px + l01 * py + l02 * pz), ty = py - (l10 * px + l11 * py + l12 * pz), tz = pz - (l20 * px + l21 * py + l22 * pz);
        for (let q = 0; q < 4; q++) {
          let vx = q === 0 ? l00 : q === 1 ? l01 : q === 2 ? l02 : tx, vy = q === 0 ? l10 : q === 1 ? l11 : q === 2 ? l12 : ty, vz = q === 0 ? l20 : q === 1 ? l21 : q === 2 ? l22 : tz;
          if (hang !== 0) { const t = vy * cp - vz * sp; vz = vy * sp + vz * cp - (q === 3 ? 1.6 : 0); vy = t; }   // am Stamm: Kopf nach oben
          const wx = vx * ck - vy * sk, wy = vx * sk + vy * ck;
          k[o + q * 4] = (wx * cg + vz * sg) * s; k[o + q * 4 + 1] = wy * s; k[o + q * 4 + 2] = (-wx * sg + vz * cg) * s; k[o + q * 4 + 3] = 0;
        }
        k[o + 12] += x; k[o + 13] += y; k[o + 14] += z; k[o + 15] = 1;
      }
      g.wesen(m, k, w.hell >> 4, w.hell & 15, w.getroffen > 0);
    }
  }
}
