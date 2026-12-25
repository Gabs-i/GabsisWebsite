// Tiere und Gegner: Modelle aus Quadern und Eigenschaften der Arten. Das Verhalten steht in kreaturen.js.
import { FELL } from './texturen.js';
import { WIESE, WALD, BERGE, WUESTE, SCHNEEGEBIET, SEE, MOOR, WEITE, HUEGEL, ALPEN, GLETSCHER, FICHTENWALD, SEICHT, BUCHENWALD, MISCHWALD, AUWALD, BERGWALD, ALM, FOEHRENWALD, STEPPE, STREUOBST } from './welt-gen.js';

// Maße in 1/16 Block, Blickrichtung -z. Knochen: 0 Rumpf, 1 Kopf, 2-5 Beine, 6 Schwanz, 7/8 Flügel, 9 Hörner (wie der Kopf, fehlen Jungtieren)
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
  return m;
}

// biome: [Biom, Gewicht] – je höher das Gewicht, desto häufiger wird die Art dort ausgewählt
const art = (name, leben, tempo, b, h, fleisch, biome, mehr) => Object.assign({ name, leben, tempo, b, h, fleisch, biome, boese: false, schaden: 0, rudel: 1, aktiv: TAG, scheu: 0, flucht: 0, frisst: 0, jung: 1, hoch: 1, senk: 0, neig: 0.9, kindTon: null }, mehr);
export const TAG = 0, NACHT = 1, DAEMMER = 2;       // wann ein Tier unterwegs ist
export const GRAST = 1, WUEHLT = 2, PICKT = 3;
// scheu: ab hier beobachtet es den Spieler, flucht: ab hier läuft es weg. jung: höchste Zahl der Jungen einer Gruppe. hoch: Sprunghöhe in Blöcken. senk/neig: wie der Kopf beim Fressen sinkt
export const ARTEN = [
  art('Hirsch', 10, 1.7, 0.42, 1.8, 2, [[WALD, 3], [FICHTENWALD, 4], [BERGE, 2], [SCHNEEGEBIET, 2], [SEE, 1], [MOOR, 1], [ALPEN, 0.6]], { frisst: GRAST, rudel: 4, aktiv: DAEMMER, scheu: 19, flucht: 9, neig: 1.95, senk: 2 }),
  art('Hase', 4, 2.2, 0.18, 0.5, 1, [[WIESE, 2], [WEITE, 1.4], [HUEGEL, 1.4], [WALD, 1.5], [FICHTENWALD, 1], [SCHNEEGEBIET, 2.5], [WUESTE, 2], [SEE, 1], [SEICHT, 1]], { huepft: true, frisst: GRAST, rudel: 3, aktiv: DAEMMER, scheu: 11, flucht: 5.5, jung: 3 }),
  art('Wildschwein', 12, 1.5, 0.4, 0.95, 3, [[WALD, 3], [MOOR, 2], [FICHTENWALD, 1.5]], { frisst: WUEHLT, rudel: 3, aktiv: DAEMMER, scheu: 11, flucht: 0, jung: 4, kindTon: [0.78, 0.52, 0.3, 0.45] }),
  art('Schaf', 8, 1.2, 0.42, 1.15, 2, [[WIESE, 3], [WEITE, 4], [HUEGEL, 5]], { frisst: GRAST, rudel: 5, wolle: 1, scheu: 5, jung: 2, senk: 7 }),
  art('Kuh', 12, 1.1, 0.45, 1.35, 3, [[WIESE, 3], [WEITE, 5], [HUEGEL, 3.5]], { frisst: GRAST, rudel: 4, scheu: 5, senk: 8 }),
  art('Huhn', 4, 1.3, 0.2, 0.75, 1, [[WIESE, 2], [WEITE, 2.5], [HUEGEL, 1.6]], { frisst: PICKT, fluegel: true, rudel: 4, scheu: 4, jung: 4, neig: 1.5, kindTon: [1, 0.86, 0.36, 0.75] }),
  art('Fuchs', 6, 2.1, 0.25, 0.75, 1, [[FICHTENWALD, 4.5], [WALD, 1.6], [WIESE, 0.8], [HUEGEL, 0.7], [SCHNEEGEBIET, 1], [WUESTE, 1], [MOOR, 1]], { frisst: WUEHLT, aktiv: DAEMMER, scheu: 14, flucht: 6.5, jung: 3, jaeger: true }),
  art('Dachs', 7, 1.2, 0.28, 0.55, 1, [[WALD, 1.6], [FICHTENWALD, 2.2], [BERGE, 1]], { frisst: WUEHLT, aktiv: NACHT, scheu: 9, flucht: 4.5, jung: 2 }),
  art('Ente', 4, 1.1, 0.2, 0.6, 1, [], { schwimmt: true, fluegel: true, rudel: 4, frisst: PICKT, scheu: 8, flucht: 3, jung: 5, neig: 1.6, kindTon: [1, 0.86, 0.36, 0.75] }),
  art('Wolf', 14, 5, 0.36, 1.1, 0, [], { boese: true, schaden: 3, reichweite: 1.5, takt: 0.9, aktiv: NACHT, rudel: 3, jung: 2, jaeger: true }),
  art('Bär', 30, 3.7, 0.5, 1.45, 0, [], { boese: true, schaden: 6, reichweite: 1.9, takt: 1.5, aktiv: NACHT, frisst: WUEHLT, jung: 2 }),
  art('Specht', 3, 5, 0.14, 0.45, 0, [[WALD, 1.6], [FICHTENWALD, 4.5], [MOOR, 0.8]], { vogel: true, scheu: 5, flucht: 4, jung: 1 }),
  art('Spatz', 2, 5.5, 0.12, 0.36, 0, [[WIESE, 2], [WEITE, 2], [HUEGEL, 2], [WALD, 1], [SEE, 1], [SEICHT, 1]], { vogel: true, rudel: 4, scheu: 5, flucht: 4, jung: 2 }),
  art('Meise', 2, 5.5, 0.12, 0.36, 0, [[WALD, 2], [FICHTENWALD, 2], [WIESE, 1], [WEITE, 1], [HUEGEL, 1], [SEE, 1], [MOOR, 1.5], [SCHNEEGEBIET, 1], [SEICHT, 1], [BERGE, 1], [ALPEN, 0.7]], { vogel: true, rudel: 3, scheu: 4.5, flucht: 3.5, jung: 2 }),
  art('Forelle', 3, 1.6, 0.16, 0.2, 1, [], { fisch: true, rudel: 4, jung: 2 }),
  art('Lachs', 4, 1.8, 0.2, 0.26, 1, [], { fisch: true, rudel: 3, jung: 2 }),
  art('Hecht', 6, 1.3, 0.2, 0.2, 1, [], { fisch: true }),
  art('Karpfen', 5, 0.9, 0.2, 0.34, 1, [], { fisch: true, rudel: 2, jung: 2 }),
  art('Gämse', 9, 1.9, 0.36, 1.3, 2, [[ALPEN, 4], [GLETSCHER, 2]], { frisst: GRAST, rudel: 5, scheu: 17, flucht: 8, hoch: 2, klettert: true, neig: 1.7, jung: 2 }),
  art('Murmeltier', 5, 1.6, 0.24, 0.5, 1, [[ALPEN, 4], [GLETSCHER, 0.6]], { frisst: GRAST, rudel: 4, scheu: 17, flucht: 8, maennchen: true, bau: true, jung: 3 }),
  art('Steinbock', 14, 1.4, 0.42, 1.4, 3, [[ALPEN, 2.6], [GLETSCHER, 2], [BERGE, 1]], { frisst: GRAST, rudel: 3, scheu: 12, flucht: 5, hoch: 2, klettert: true, neig: 1.7, stoesst: true }),
  art('Eichhörnchen', 3, 2.6, 0.14, 0.38, 0, [[WALD, 4], [FICHTENWALD, 3]], { baumtier: true, frisst: PICKT, scheu: 10, flucht: 5, maennchen: true, jung: 2, neig: 1.2 }),
  art('Reiher', 5, 1, 0.24, 1.45, 1, [], { vogel: true, watet: true, scheu: 15, flucht: 8, neig: 1.9 }),
  art('Biene', 2, 3, 0.09, 0.16, 0, [], { biene: true, jung: 1 }),
  art('Fischotter', 8, 1.9, 0.24, 0.42, 1, [], { schwimmt: true, otter: true, jaeger: true, scheu: 11, flucht: 5, maennchen: true, jung: 2 }),
];
export const HASE = 1, HUHN = 5, FUCHS = 6, ENTE = 8, WOLF = 9, BAER = 10, SPECHT = 11, SPATZ = 12, MEISE = 13, FORELLE = 14, HECHT = 16, GAEMSE = 18, MURMELTIER = 19, STEINBOCK = 20, HOERNCHEN = 21, REIHER = 22, BIENE = 23, OTTER = 24;
