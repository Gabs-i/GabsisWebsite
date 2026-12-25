// Landschaft nach österreichischem Vorbild (Fassung 4): Höhenstufen vom Auwald bis zum Gletscher, Bergbäche, Bergseen,
// heimische Bäume, Totholz und Bewuchs. Alles rein aus dem Seed, jeder Chunk unabhängig berechenbar.
import * as D from './daten.js';
import { Generator, Rauschen, hash, zufall, stufe, mix, tri, R, W, WALD, BERGE, SCHNEEGEBIET, SEE, MOOR, WEITE, HUEGEL, ALPEN, GLETSCHER, FICHTENWALD, SEICHT, BUCHENWALD, MISCHWALD, AUWALD, BERGWALD, ALM, FOEHRENWALD, STEPPE, STREUOBST } from './welt-gen.js';

const M = D.MEER, OBEN = 250;                       // Blöcke nie höher als OBEN
// Baumarten
const EICHE = 1, BUCHE = 2, BIRKE = 3, AHORN = 4, WEIDE = 5, ERLE = 6, FICHTE = 7, TANNE = 8, LAERCHE = 9, ZIRBE = 10, FOEHRE = 11, VOGELBEERE = 12, APFEL = 13, HASEL = 14, HOLUNDER = 15, WACHOLDER = 16, LATSCHE = 17;
// Große Bäume je Biom: [Anteil besetzter Felder, Einfluss der Dichte, Art, Gewicht, Art, Gewicht ...]; das Raster hat 8 Blöcke
const GROSS = {
  [WALD]: [0.66, 0.5, EICHE, 6, AHORN, 1.4, BUCHE, 1.2, BIRKE, 1], [BUCHENWALD]: [0.78, 0.35, BUCHE, 9, AHORN, 0.8, EICHE, 0.6], [MISCHWALD]: [0.74, 0.4, BUCHE, 4, TANNE, 3, FICHTE, 3, AHORN, 1], [FICHTENWALD]: [0.86, 0.3, FICHTE, 9, TANNE, 1.4],
  [AUWALD]: [0.62, 0.6, WEIDE, 4, ERLE, 5, AHORN, 1], [BERGWALD]: [0.56, 0.7, LAERCHE, 5, ZIRBE, 4, FICHTE, 1], [FOEHRENWALD]: [0.66, 0.6, FOEHRE, 9, BIRKE, 0.8], [SCHNEEGEBIET]: [0.42, 0.7, FICHTE, 5, TANNE, 2], [BERGE]: [0.34, 0.6, FOEHRE, 3, FICHTE, 3, LAERCHE, 1],
  [WEITE]: [0.012, 0.1, EICHE, 3, AHORN, 2, BIRKE, 1], [HUEGEL]: [0.045, 0.35, EICHE, 3, BUCHE, 2, AHORN, 2, BIRKE, 1], [ALM]: [0.035, 0.25, AHORN, 4, LAERCHE, 3, ZIRBE, 1.5], [MOOR]: [0.12, 0.5, BIRKE, 5, FOEHRE, 3, ERLE, 1], [SEE]: [0.3, 0.6, ERLE, 3, WEIDE, 3, BIRKE, 2, FICHTE, 1.5],
  [SEICHT]: [0.1, 0.3, WEIDE, 4, ERLE, 2], [STEPPE]: [0.006, 0.06, FOEHRE, 1, EICHE, 1], [STREUOBST]: [0.62, 0.2, APFEL, 9, EICHE, 0.3], [ALPEN]: [0, 0.12, LAERCHE, 1, ZIRBE, 2] };
const FERNBAUM = { [EICHE]: [D.EICHENLAUB, false, 13], [BUCHE]: [D.BUCHENLAUB, false, 18], [BIRKE]: [D.BIRKENLAUB, false, 14], [AHORN]: [D.AHORNLAUB, false, 14], [WEIDE]: [D.WEIDENLAUB, false, 10], [ERLE]: [D.ERLENLAUB, false, 14], [FICHTE]: [D.FICHTENNADELN, true, 21], [TANNE]: [D.TANNENNADELN, true, 22], [LAERCHE]: [D.LAERCHENNADELN, true, 17], [ZIRBE]: [D.ZIRBENNADELN, true, 14], [FOEHRE]: [D.FOEHRENNADELN, false, 16], [APFEL]: [D.APFELLAUB, false, 8] };
// Unterwuchs aus kleinen Bäumen und Sträuchern, Raster 5
const KLEIN = {
  [WALD]: [0.2, 0.5, HASEL, 5, HOLUNDER, 1.6, BIRKE, 1, VOGELBEERE, 1], [BUCHENWALD]: [0.05, 0.3, HASEL, 3, HOLUNDER, 0.6], [MISCHWALD]: [0.17, 0.5, HASEL, 2, FICHTE, 3, VOGELBEERE, 1.6, HOLUNDER, 0.6], [FICHTENWALD]: [0.36, 0.6, FICHTE, 8, VOGELBEERE, 0.8, TANNE, 1], [AUWALD]: [0.34, 0.6, HOLUNDER, 4, HASEL, 2, ERLE, 5, WEIDE, 1],
  [BERGWALD]: [0.32, 0.7, LATSCHE, 4, VOGELBEERE, 1, LAERCHE, 3, ZIRBE, 1.5], [FOEHRENWALD]: [0.2, 0.6, FOEHRE, 4, WACHOLDER, 4, BIRKE, 1.2], [SCHNEEGEBIET]: [0.16, 0.5, FICHTE, 5, VOGELBEERE, 0.5], [BERGE]: [0.18, 0.6, LATSCHE, 3, WACHOLDER, 2, FICHTE, 2, VOGELBEERE, 1],
  [WEITE]: [0.006, 0.12, HASEL, 3, HOLUNDER, 2], [HUEGEL]: [0.025, 0.3, HASEL, 4, HOLUNDER, 2, WACHOLDER, 1.5, VOGELBEERE, 1], [ALM]: [0.03, 0.4, LATSCHE, 3, WACHOLDER, 2, VOGELBEERE, 1], [ALPEN]: [0.12, 1.3, LATSCHE, 9], [MOOR]: [0.14, 0.5, BIRKE, 3, LATSCHE, 3, FOEHRE, 1], [SEE]: [0.16, 0.5, HASEL, 2, ERLE, 3, HOLUNDER, 1],
  [SEICHT]: [0.05, 0.3, WEIDE, 1, ERLE, 1], [STEPPE]: [0.02, 0.2, WACHOLDER, 4, HOLUNDER, 1], [STREUOBST]: [0.012, 0.1, HASEL, 2, HOLUNDER, 2] };
// Totholz, Findlinge, Ameisenhaufen: Anteil der 13er-Felder
const LIEGEND = { [WALD]: 0.3, [BUCHENWALD]: 0.34, [MISCHWALD]: 0.42, [FICHTENWALD]: 0.44, [AUWALD]: 0.5, [BERGWALD]: 0.34, [FOEHRENWALD]: 0.22, [SCHNEEGEBIET]: 0.12, [BERGE]: 0.2, [MOOR]: 0.24, [SEE]: 0.16, [HUEGEL]: 0.03, [ALM]: 0.05, [SEICHT]: 0.08 };
const FELSEN = { [WALD]: 0.1, [BUCHENWALD]: 0.12, [MISCHWALD]: 0.2, [FICHTENWALD]: 0.24, [BERGWALD]: 0.3, [BERGE]: 0.36, [ALM]: 0.16, [ALPEN]: 0.22, [HUEGEL]: 0.05, [MOOR]: 0.05, [SCHNEEGEBIET]: 0.1, [FOEHRENWALD]: 0.1 };

// Bewuchs je Biom: [Block, höchste Dichte, Schwelle des Fleckenrauschens (-1 = überall), Fleckengröße, Versatz]
const B = (...a) => a, GRAS = (d, s = 0.05, g = 17) => B(D.GRAS_NIEDRIG, d, s, g, 120);
const BEWUCHS = {
  [WEITE]: [GRAS(0.34), B(D.MARGERITE, 0.13, 0.16, 26, 1), B(D.KLATSCHMOHN, 0.11, 0.22, 31, 2), B(D.KORNBLUME, 0.11, 0.24, 24, 3), B(D.LOEWENZAHN, 0.13, 0.18, 22, 4), B(D.WIESENSALBEI, 0.1, 0.24, 28, 5), B(D.GLOCKENBLUME_RUND, 0.07, 0.2, 20, 6), B(D.SCHLUESSELBLUME, 0.05, 0.28, 18, 7), B(D.HERBSTZEITLOSE, 0.05, 0.32, 21, 8), B(D.KNABENKRAUT, 0.03, 0.34, 15, 9)],
  [HUEGEL]: [GRAS(0.3), B(D.MARGERITE, 0.12, 0.18, 26, 1), B(D.WIESENSALBEI, 0.1, 0.2, 28, 5), B(D.LOEWENZAHN, 0.1, 0.22, 22, 4), B(D.KLATSCHMOHN, 0.08, 0.28, 31, 2), B(D.GLOCKENBLUME_RUND, 0.08, 0.18, 20, 6), B(D.SCHLUESSELBLUME, 0.07, 0.24, 18, 7), B(D.KNABENKRAUT, 0.04, 0.3, 15, 9), B(D.BROMBEERE, 0.12, 0.38, 12, 10), B(D.STEINCHEN, 0.004, -1, 1, 0)],
  [STREUOBST]: [GRAS(0.36), B(D.LOEWENZAHN, 0.2, 0.08, 24, 4), B(D.SCHLUESSELBLUME, 0.12, 0.16, 19, 7), B(D.MARGERITE, 0.1, 0.2, 26, 1), B(D.HERBSTZEITLOSE, 0.07, 0.26, 21, 8), B(D.BRENNNESSEL, 0.2, 0.42, 11, 11), B(D.ZWEIGE, 0.006, -1, 1, 0)],
  [WALD]: [B(D.ADLERFARN, 0.34, 0.24, 21, 12), GRAS(0.12), B(D.BROMBEERE, 0.18, 0.28, 14, 10), B(D.HIMBEERE, 0.16, 0.34, 13, 13), B(D.LAUBDECKE, 0.18, -0.12, 14, 14), B(D.SCHNEEGLOECKCHEN, 0.14, 0.26, 19, 15), B(D.LEBERBLUEMCHEN, 0.12, 0.24, 17, 16), B(D.GLOCKENBLUME_PFIRSICH, 0.06, 0.26, 16, 17), B(D.MAERZENBECHER, 0.12, 0.32, 18, 18), B(D.FARN, 0.12, 0.16, 15, 19), B(D.ZWEIGE, 0.012, -1, 1, 0), B(D.PARASOL, 0.0035, -1, 1, 0), B(D.STEINPILZ, 0.0025, -1, 1, 0), B(D.JUNGBUCHE, 0.008, -1, 1, 0)],
  [BUCHENWALD]: [B(D.BAERLAUCH, 0.7, 0.2, 34, 20), B(D.BUSCHWINDROESCHEN, 0.36, 0.2, 25, 21), B(D.LAUBDECKE, 0.24, -0.3, 13, 14), B(D.LEBERBLUEMCHEN, 0.12, 0.2, 17, 16), B(D.SAUERKLEE, 0.24, 0.24, 16, 22), B(D.FARN, 0.14, 0.24, 14, 19), B(D.JUNGBUCHE, 0.1, 0.26, 15, 23), B(D.ALPENVEILCHEN, 0.06, 0.26, 13, 24), B(D.ZWEIGE, 0.013, -1, 1, 0), B(D.STEINPILZ, 0.0025, -1, 1, 0), B(D.STEINCHEN, 0.003, -1, 1, 0)],
  [MISCHWALD]: [B(D.FARN, 0.3, 0.14, 18, 19), B(D.HEIDELBEERE, 0.34, 0.2, 21, 25), B(D.SAUERKLEE, 0.3, 0.18, 16, 22), B(D.MOOSTEPPICH, 0.16, 0.02, 12, 26), B(D.LAUBDECKE, 0.16, 0, 13, 14), B(D.BROMBEERE, 0.16, 0.32, 14, 10), B(D.HIMBEERE, 0.2, 0.36, 13, 13), B(D.LEBERBLUEMCHEN, 0.08, 0.24, 17, 16), B(D.ALPENVEILCHEN, 0.05, 0.28, 13, 24), B(D.JUNGFICHTE, 0.012, -1, 1, 0), B(D.ZWEIGE, 0.015, -1, 1, 0), B(D.STEINPILZ, 0.003, -1, 1, 0), B(D.PARASOL, 0.002, -1, 1, 0), B(D.STEINCHEN, 0.005, -1, 1, 0)],
  [FICHTENWALD]: [B(D.HEIDELBEERE, 0.55, 0.12, 24, 25), B(D.FARN, 0.3, 0.2, 18, 19), B(D.MOOSTEPPICH, 0.26, 0, 12, 26), B(D.PREISELBEERE, 0.26, 0.28, 17, 27), B(D.SAUERKLEE, 0.24, 0.2, 16, 22), B(D.HIMBEERE, 0.18, 0.38, 13, 13), B(D.EIERSCHWAMMERL, 0.1, 0.36, 9, 28), B(D.JUNGFICHTE, 0.05, 0.12, 15, 29), B(D.FLIEGENPILZ, 0.004, -1, 1, 0), B(D.STEINPILZ, 0.0025, -1, 1, 0), B(D.ZWEIGE, 0.02, -1, 1, 0), B(D.STEINCHEN, 0.007, -1, 1, 0)],
  [AUWALD]: [B(D.BRENNNESSEL, 0.42, 0.14, 19, 11), B(D.BAERLAUCH, 0.5, 0.24, 26, 20), GRAS(0.24), B(D.PESTWURZ, 0.4, 0.22, 15, 30), B(D.SCHNEEGLOECKCHEN, 0.24, 0.24, 18, 15), B(D.MAERZENBECHER, 0.2, 0.26, 18, 18), B(D.SEGGE, 0.2, 0.1, 14, 31), B(D.FARN, 0.14, 0.18, 14, 19), B(D.LAUBDECKE, 0.1, 0, 13, 14), B(D.ZWEIGE, 0.018, -1, 1, 0)],
  [BERGWALD]: [B(D.ALMRAUSCH, 0.5, 0.1, 19, 32), GRAS(0.2), B(D.HEIDELBEERE, 0.36, 0.16, 20, 25), B(D.PREISELBEERE, 0.28, 0.2, 17, 27), B(D.ARNIKA, 0.05, 0.24, 18, 33), B(D.ENZIAN, 0.04, 0.24, 14, 34), B(D.JUNGFICHTE, 0.008, -1, 1, 0), B(D.STEINCHEN, 0.018, -1, 1, 0), B(D.ZWEIGE, 0.01, -1, 1, 0), B(D.EIERSCHWAMMERL, 0.05, 0.4, 9, 28)],
  [ALM]: [GRAS(0.3), B(D.ENZIAN, 0.12, 0.18, 17, 34), B(D.ARNIKA, 0.12, 0.2, 22, 33), B(D.TROLLBLUME, 0.13, 0.24, 20, 35), B(D.MARGERITE, 0.07, 0.2, 26, 1), B(D.ALMRAUSCH, 0.36, 0.32, 14, 32), B(D.SILBERDISTEL, 0.012, -1, 1, 0), B(D.EDELWEISS, 0.004, -1, 1, 0), B(D.STEINCHEN, 0.012, -1, 1, 0), B(D.KNABENKRAUT, 0.04, 0.3, 15, 9)],
  [ALPEN]: [GRAS(0.16), B(D.ENZIAN, 0.09, 0.16, 17, 34), B(D.EDELWEISS, 0.07, 0.2, 13, 36), B(D.SILBERDISTEL, 0.008, -1, 1, 0), B(D.STEINCHEN, 0.05, -1, 1, 0), B(D.ALMRAUSCH, 0.2, 0.3, 14, 32)],
  [FOEHRENWALD]: [B(D.HEIDEKRAUT, 0.5, 0.1, 22, 37), GRAS(0.14), B(D.PREISELBEERE, 0.26, 0.24, 17, 27), B(D.FEDERGRAS, 0.12, 0.26, 18, 38), B(D.EIERSCHWAMMERL, 0.08, 0.38, 9, 28), B(D.KUHSCHELLE, 0.03, 0.26, 16, 39), B(D.ZWEIGE, 0.018, -1, 1, 0), B(D.STEINCHEN, 0.006, -1, 1, 0)],
  [STEPPE]: [B(D.FEDERGRAS, 0.55, -0.02, 30, 38), GRAS(0.2, -0.1), B(D.WIESENSALBEI, 0.12, 0.18, 28, 5), B(D.KUHSCHELLE, 0.09, 0.22, 16, 39), B(D.KLATSCHMOHN, 0.08, 0.28, 31, 2), B(D.SILBERDISTEL, 0.006, -1, 1, 0)],
  [MOOR]: [B(D.WOLLGRAS, 0.4, 0.06, 22, 40), B(D.HEIDEKRAUT, 0.26, 0.2, 18, 37), B(D.SEGGE, 0.34, 0.02, 15, 31), GRAS(0.16), B(D.PREISELBEERE, 0.14, 0.26, 17, 27), B(D.HEIDELBEERE, 0.14, 0.3, 16, 25), B(D.MOOSTEPPICH, 0.05, -1, 1, 0)],
  [SEE]: [GRAS(0.24), B(D.SUMPFDOTTERBLUME, 0.12, 0.2, 16, 41), B(D.SEGGE, 0.2, 0.14, 14, 31), B(D.LOEWENZAHN, 0.06, 0.22, 22, 4), B(D.MARGERITE, 0.05, 0.24, 26, 1), B(D.PESTWURZ, 0.14, 0.3, 14, 30)],
  [SEICHT]: [B(D.SEGGE, 0.4, 0, 15, 31), GRAS(0.24), B(D.SUMPFDOTTERBLUME, 0.18, 0.16, 16, 41), B(D.TROLLBLUME, 0.08, 0.26, 18, 35), B(D.MAERZENBECHER, 0.06, 0.28, 18, 18)],
  [BERGE]: [GRAS(0.14), B(D.HEIDEKRAUT, 0.22, 0.18, 18, 37), B(D.FARN, 0.12, 0.24, 15, 19), B(D.GLOCKENBLUME_RUND, 0.05, 0.24, 18, 6), B(D.STEINCHEN, 0.03, -1, 1, 0), B(D.JUNGFICHTE, 0.01, -1, 1, 0)],
  [SCHNEEGEBIET]: [B(D.STEINCHEN, 0.006, -1, 1, 0), B(D.JUNGFICHTE, 0.014, -1, 1, 0)] };
const AUF_KAHL = new Set([D.STEINCHEN, D.ZWEIGE, D.MOOSTEPPICH, D.LAUBDECKE]);

export class Landschaft extends Generator {
  constructor(seed, fassung = 5) {
    super(seed, 4); this.wild = fassung >= 5; this.f = []; if (this.wild) for (let i = 0; i < 10; i++) this.f.push(new Rauschen(hash(this.seed, i, 211, 57))); this.schneegrenze = 138; this.hf = 0; this.auen = 0; this.kalk = false; this.steppe = 0; this.alm = 0; this.oben = OBEN; this.lagen = D.CH / 4 + 1;
    for (const n of ['g1', 'g2', 'g3', 'g4']) this[n] = new Float32Array(25 * this.lagen);
    this.ww = new Int16Array(W * W); this.h0 = new Int16Array(W * W); this.aa = new Uint8Array(W * W); this.fall = new Int16Array(W * W);
    this.quellen = new Map(); this.seen = new Map(); this.staemme = []; this.kk = new Uint8Array(W * W);
  }

  // Höhe (oberster fester Block) und Biom einer Spalte, ohne Bergbäche und Bergseen
  spalte(x, z) {
    const n = this.n, klein = n[2].z2(x / 21 + 40, z / 21), mittelR = n[2].z2(x / 62, z / 62);
    const vx = x + 70 * n[1].z2(x / 310, z / 310) + 15 * n[5].z2(x / 70 + 9, z / 70), vz = z + 70 * n[1].z2(x / 310 + 50, z / 310 + 50) + 15 * n[5].z2(x / 70 + 40, z / 70 + 7);
    const e = n[0].z2(vx / 2900, vz / 2900) + 0.25 * n[0].z2(vx / 1050 + 40, vz / 1050), alp = stufe(0.15, 0.32, e), berg = stufe(-0.06, 0.13, e), nieder = 1 - berg;
    const feucht = n[9].z2(vx / 1950, vz / 1950) + 0.14 * n[9].z2(vx / 480 + 5, vz / 480), klima = n[8].z2(vx / 2800, vz / 2800) + 0.12 * n[8].z2(vx / 640 + 9, vz / 640), art = n[22].z2(vx / 1700, vz / 1700);
    const huegel = stufe(-0.14, 0.16, n[17].z2(x / 1250, z / 1250)) * (1 - alp);
    let h = 53.4 + 2.6 * n[1].z2(x / 210, z / 210) + 1.7 * mittelR + 0.6 * klein;
    if (huegel > 0) h += huegel * (5 + 12 * Math.max(-0.3, n[17].z2(x / 124 + 30, z / 124)) + 4 * n[2].z2(x / 41 + 70, z / 41));
    if (berg > 0 && alp < 1) {                       // Mittelgebirge: bewaldete Kuppen und Rücken
      const a = 1 - Math.abs(n[3].z2(x / 270, z / 270)) * 1.7, b = 1 - Math.abs(n[4].z2(x / 104, z / 104)) * 1.7;
      h += berg * (7 + 46 * Math.max(0, a * a * 0.62 + a * b * 0.3 + 0.05 * n[2].z2(x / 17, z / 17)));
    }
    let gletscher = 0, grund = 0, alm = 0;
    if (alp > 0) {                                   // Alpen: Täler, Almböden, spitze Grate
      const a = Math.max(0, 1 - Math.abs(n[3].z2(x / 340, z / 340)) * 1.75), b = Math.max(0, 1 - Math.abs(n[4].z2(x / 132, z / 132)) * 1.7), c = Math.max(0, 1 - Math.abs(n[18].z2(x / 54, z / 54)) * 1.6);
      let g = 80 + 172 * Math.pow(a * (0.36 + 0.42 * b + 0.27 * b * c), 1.5) + 3 * n[2].z2(x / 17, z / 17);
      alm = stufe(0.06, 0.24, n[19].z2(x / 260 + 11, z / 260)) * stufe(98, 112, g) * (1 - stufe(134, 156, g)); if (alm > 0) g = mix(g, 121 + (g - 121) * 0.2 + 3 * mittelR, alm);
      h = mix(h, g, alp);
    }
    // Flüsse: im Gebirge breite Trogtäler, im Flachland Auen
    let kx = 26 * n[5].z2(x / 110, z / 110), kz = 26 * n[5].z2(x / 110 + 70, z / 110 + 30), fluss = 0, bett = 0, seite = 0; const weite = 0.05 + 0.1 * berg + 0.1 * alp, f = this.f;
    if (this.wild) {                                 // jeder Abschnitt anders: mal fast gerade, mal verschlungen, mal eng, mal breit
      const lust = stufe(-0.35, 0.4, f[0].z2(x / 460, z / 460)), a = 0.25 + 1.7 * lust, c = 3 + 17 * lust;
      kx = kx * a + c * f[1].z2(x / 43, z / 43) + 4 * f[2].z2(x / 16, z / 16); kz = kz * a + c * f[1].z2(x / 43 + 60, z / 43 + 20) + 4 * f[2].z2(x / 16 + 50, z / 16 + 50);
      const lauf = n[6].z2((x + kx) / 640, (z + kz) / 640), eng = f[3].z2(x / 290, z / 290); fluss = Math.abs(lauf) / (1 + 0.75 * f[3].z2(x / 380 + 50, z / 380));
      if (fluss < 0.3) {
        const schief = 0.55 * f[4].z2(x / 120, z / 120) * (lauf > 0 ? 1 : -1);   // ein Ufer steil, das andere flach
        const breit = Math.max(0.4, 0.95 + 0.95 * eng + 0.4 * f[3].z2(x / 71 + 9, z / 71)); bett = Math.abs(lauf) * (1 + schief) / breit + 0.0045 * f[2].z2(x / 9 + 90, z / 9);
        const ab = 0.075 * stufe(0.08, 0.5, f[5].z2(x / 230, z / 230)); if (ab > 0) seite = 1 - stufe(0.004, 0.013, Math.abs(lauf - ab) + 0.003 * f[2].z2(x / 11, z / 11));   // Seitenarm, der sich abzweigt und wieder einmündet
        if (bett < 0) bett = 0;
      } else bett = 1;
    } else bett = fluss = Math.abs(n[6].z2((x + kx) / 640, (z + kz) / 640));
    grund = h;
    if (alp > 0) {
      gletscher = stufe(0.14, 0.32, n[19].z2(x / 420, z / 420)) * stufe(0.75, 1, alp) * stufe(0.09, 0.17, fluss);
      if (gletscher > 0) h = Math.max(h, mix(90, 157 + 18 * n[19].z2(x / 180 + 50, z / 180) + 1.6 * n[2].z2(x / 26 + 5, z / 26), gletscher));
    }
    if (fluss < weite) { const t = stufe(0.24, 1, (fluss - 0.014) / (weite - 0.014)), b = 50.4 + 1.4 * mittelR + (this.wild ? 2.6 * f[6].z2(x / 47, z / 47) + 1.3 * klein : 0); h = mix(Math.min(h, b), h, t); grund = Math.min(grund, h); }
    const imTal = 1 - Math.max(berg * 0.6, alp) * stufe(weite * 0.5, weite * 0.85, fluss);
    let ux = x, uz = z; if (this.wild) { ux += 58 * f[9].z2(x / 118, z / 118) + 17 * f[1].z2(x / 37 + 30, z / 37); uz += 58 * f[9].z2(x / 118 + 40, z / 118 + 80) + 17 * f[1].z2(x / 37 + 90, z / 37 + 10); }   // Buchten und Landzungen statt glatter Ufer
    const see = stufe(0.46, 0.6, n[7].z2(ux / 310, uz / 310)) * imTal; if (see > 0) h = mix(h, 34.5 + 2 * n[2].z2(x / 30, z / 30), see);
    const gross = stufe(0.45, 0.6, n[12].z2(ux / 760, uz / 760) + 0.1 * n[12].z2(x / 85 + 60, z / 85)) * nieder * (1 - see);
    if (gross > 0) h = mix(h, 35.5 + 3 * n[2].z2(x / 34 + 80, z / 34) + 17 * stufe(0.4, 0.7, n[12].z2(x / 58 + 20, z / 58 + 20)), gross);
    const moor = stufe(0.24, 0.36, n[14].z2(ux / 480, uz / 480) + 0.08 * n[14].z2(x / 70 + 30, z / 70)) * nieder * (1 - gross) * (1 - see) * stufe(-0.4, -0.3, klima) * (1 - stufe(0.12, 0.2, klima));
    if (moor > 0) h = mix(h, 46.4 + 2.5 * n[14].z2(x / 15 + 9, z / 15) + 1.2 * n[2].z2(x / 48 + 11, z / 48), moor);
    const steppe = stufe(0.16, 0.24, klima) * (1 - stufe(0.0, 0.08, feucht)) * nieder * (1 - moor);
    if (steppe > 0) h += steppe * 6 * stufe(0.22, 0.5, n[23].z2(x / 76, z / 58));   // Binnendünen
    const schilf = stufe(steppe > 0.5 ? 0.16 : 0.37, steppe > 0.5 ? 0.3 : 0.49, n[20].z2(ux / 250, uz / 250) + 0.07 * n[20].z2(x / 24 + 9, z / 24)) * nieder * (1 - gross) * (1 - see) * (1 - moor) * stufe(0.05, 0.08, fluss);
    if (schilf > 0) h = mix(h, 45 + 1.3 * n[20].z2(x / 17 + 40, z / 17), Math.min(1, schilf * 1.9));
    // Auen: nasses Tiefland am Fluss mit Altarmen, Tümpeln und kleinen Inseln
    const auen = (1 - stufe(0.05, 0.1, fluss + 0.04 * n[13].z2(x / 95, z / 95))) * (1 - alp) * (1 - 0.7 * berg) * (1 - gross) * (1 - see) * (1 - moor) * (1 - steppe * 0.6) * stufe(-0.2, -0.02, n[22].z2(x / 760 + 33, z / 760));
    let arm = 9;
    if (auen > 0) { arm = Math.abs(n[21].z2((x + kx * 0.6) / 96, (z + kz * 0.6) / 96)); const t = 1 - stufe(0.03, 0.085, arm), w = stufe(0.3, 0.42, n[20].z2(x / 37 + 80, z / 37)); h = mix(h, 47.9 + 1.5 * mittelR + 0.9 * klein - 4.6 * Math.max(t, w * 0.8), Math.min(1, auen * 1.5)); }
    // Wiesenbäche im Flachland
    const bx = (x + kx * 0.8) / 190 + 60, bz = (z + kz * 0.8) / 190, b0 = n[21].z2(bx, bz); let bach = 99;
    if (nieder > 0 && Math.abs(b0) < 0.2) bach = Math.abs(b0) / Math.max(0.0032, Math.hypot(n[21].z2(bx + 0.03, bz) - b0, n[21].z2(bx, bz + 0.03) - b0) / 5.7);   // Abstand zur Bachmitte in Blöcken, damit Bäche überall schmal bleiben
    const schmal = this.wild ? 1.6 + 1.9 * f[7].z2(x / 58, z / 58) + 0.9 * f[2].z2(x / 13 + 30, z / 13) : 1.7;   // Bäche: Rinnsal, Gumpen, Tümpel
    const rinne = (1 - stufe(schmal, 9.5 + (schmal - 1.7) * 2, bach)) * (this.wild ? stufe(-0.3, -0.12, f[7].z2(x / 420 + 40, z / 420)) : 1) * nieder * (1 - gross) * (1 - see) * (1 - moor) * (1 - auen) * (1 - stufe(57, 66, h));
    if (rinne > 0 && h > 44) h = mix(h, this.wild ? 43.6 + 1.7 * f[6].z2(x / 23 + 70, z / 23) : 43.8, rinne);
    if (!this.wild) { if (fluss < 0.024) h = mix(Math.min(h, 40.5 + 1.2 * mittelR), h, stufe(0.009, 0.024, fluss)); }   // Flussbett
    else if (bett < 0.03 || seite > 0) {
      if (seite > 0) h = mix(h, Math.min(h, 43.9 + 1.6 * f[6].z2(x / 21, z / 21)), seite * (1 - gross));
      if (bett < 0.03) {                             // tiefe Gumpen, seichte Furten, Kiesbänke und Inseln
        let grundbett = 40.6 + 4.8 * f[6].z2(x / 36 + 20, z / 36) + 1.1 * mittelR; const bank = f[8].z2(x / 31, z / 31) + 0.35 * f[2].z2(x / 12 + 70, z / 12);
        const kies = stufe(0.2, 0.52, bank + 0.12 * alp) * stufe(0.0025, 0.0065, bett + 0.002 * f[8].z2(x / 150 + 30, z / 150)); if (kies > 0) grundbett = mix(Math.min(grundbett, 45.4), 47.3 + 1.3 * klein, kies);
        h = mix(Math.min(h, grundbett), h, stufe(0.011, 0.027, bett));
      }
    }
    h = h < 30 ? 30 : h > OBEN - 4 ? OBEN - 4 : h; this.hf = h; h = Math.round(h);
    this.h = h; this.temp = klima; this.berg = berg; this.fluss = bett; this.alp = alp; this.auen = auen; this.steppe = steppe; this.alm = alm; this.eis = Math.min(h, Math.round(grund)); this.kalk = n[13].z2(vx / 1100 + 20, vz / 1100) > -0.03;
    this.bach = h < M && (rinne > 0.8 || (auen > 0.4 && arm < 0.06));
    const grenze = 136 + 9 * n[2].z2(x / 90 + 60, z / 90), licht = n[24].z2(vx / 720 + 70, vz / 720);
    let b;
    if (moor > 0.5) b = MOOR;
    else if (gletscher > 0.3 && h - this.eis > 1) b = GLETSCHER;
    else if (gross > 0.3 || see > 0.35) b = SEE;
    else if (schilf > 0.5 && h < 50) b = SEICHT;
    else if (auen > 0.4 && h < 53) b = AUWALD;
    else if (alp > 0.45) b = h > grenze ? ALPEN : alm > 0.45 && h > 66 ? ALM : h > grenze - 26 + 8 * klein ? BERGWALD : h < 60 ? (feucht > -0.05 ? MISCHWALD : WEITE) : FICHTENWALD;
    else if (berg > 0.5) b = n[18].z2(x / 230 + 9, z / 230) > 0.36 && h > 64 ? BERGE : feucht < -0.2 || licht > 0.42 ? HUEGEL : (h > 74 || klima < -0.08 ? FICHTENWALD : MISCHWALD);
    else if (klima < -0.42) b = SCHNEEGEBIET;
    else if (steppe > 0.5) b = STEPPE;
    else if (klima > 0.08 && feucht < 0.16 && feucht > -0.12 && art < 0.12) b = FOEHRENWALD;
    else if (feucht > -0.06 && licht < 0.5) b = klima < -0.22 ? FICHTENWALD : art > 0.1 ? BUCHENWALD : art < -0.12 ? WALD : MISCHWALD;
    else b = huegel > 0.5 ? (art > 0.02 && klima > -0.2 ? STREUOBST : HUEGEL) : WEITE;
    this.biom = b; return h;
  }

  // Bergbäche: Quellen liegen in einem Raster, das Wasser folgt dem Gefälle bis ins Tal. Liste [x, z, Spiegel, x, z, Spiegel, ...]
  quelle(qx, qz) {
    const k = qx + ',' + qz; let l = this.quellen.get(k); if (l !== undefined) return l;
    if (this.quellen.size > 700) this.quellen.clear();
    const s = this.seed ^ 0x2b7e1516, Q = 120; l = null;
    if (zufall(s, qx, 1, qz) < 0.62) {
      let x = qx * Q + hash(s, qx, 2, qz) % Q, z = qz * Q + hash(s, qx, 3, qz) % Q, h = this.spalte(x, z);
      if (h > 74 && h < 178 && this.biom !== GLETSCHER && this.biom !== SEE) {
        let hf = this.hf, spiegel = h - 1, rx = 0, rz = 0; l = [x, z, spiegel];
        for (let i = 0; i < 150; i++) {
          let bx = 0, bz = 0, bh = 1e9;
          for (let w = 2; w <= 9 && bh > hf - 0.02; w += w < 4 ? 2 : 5) for (let k = 0; k < 8; k++) {
            const a = Math.round(Math.cos(k * 0.7854) * w), c = Math.round(Math.sin(k * 0.7854) * w); this.spalte(x + a, z + c); const q = this.hf - (a * rx + c * rz) / w * 0.25; if (q < bh) { bh = q; bx = a; bz = c; }
          }
          if (bh > hf + 0.3) break;
          const m = Math.max(Math.abs(bx), Math.abs(bz)); rx = bx / m; rz = bz / m; let ende = false;
          for (let j = 1; j <= m; j++) { const a = x + Math.round(bx * j / m), c = z + Math.round(bz * j / m), hh = this.spalte(a, c); if (hh <= M + 1) { spiegel = Math.min(spiegel, M); l.push(a, c, spiegel); ende = true; break; } spiegel = Math.min(spiegel, hh - 1); l.push(a, c, spiegel); }
          if (ende) { l.push(-1); break; }
          x += bx; z += bz; this.spalte(x, z); hf = this.hf;
        }
        if (l.length < 40) l = null;
      }
    }
    this.quellen.set(k, l); return l;
  }
  // Bergseen: klare Becken, deren Spiegel der tiefste Punkt des Ufers bestimmt. [x, z, Spiegel, Halbmesser] oder null
  bergsee(qx, qz) {
    const k = qx + ',' + qz; let l = this.seen.get(k); if (l !== undefined) return l;
    if (this.seen.size > 400) this.seen.clear();
    const s = this.seed ^ 0x51c3a7e9, Q = 210; l = null;
    if (zufall(s, qx, 1, qz) < 0.85) {
      const r = 10 + hash(s, qx, 4, qz) % 11, x = qx * Q + 30 + hash(s, qx, 2, qz) % 150, z = qz * Q + 30 + hash(s, qx, 3, qz) % 150, h = this.spalte(x, z);
      if (this.alp > 0.6 && h > 88 && h < 176 && this.biom !== GLETSCHER) { let min = 999, max = 0; for (let i = 0; i < 28; i++) { const w = i / 28 * 6.2832, q = this.spalte(Math.round(x + Math.cos(w) * (r + 3)), Math.round(z + Math.sin(w) * (r + 3))); if (q < min) min = q; if (q > max) max = q; } if (max - min < 30 && min > 80) l = [x, z, min, r]; }
    }
    this.seen.set(k, l); return l;
  }
  // Trägt Bäche und Seen in die Höhenkarte des Chunks ein; ww = Wasserspiegel, aa: 1 Bachbett, 2 Ufer
  gewaesser(cx, cz) {
    const ox = cx * 16 - R, oz = cz * 16 - R, hh = this.hh, ww = this.ww, aa = this.aa, S = 210, Q = 120; aa.fill(0); this.fall.fill(0);
    for (let sz = Math.floor((oz - 24) / S); sz <= Math.floor((oz + W + 24) / S); sz++) for (let sx = Math.floor((ox - 24) / S); sx <= Math.floor((ox + W + 24) / S); sx++) {
      const l = this.bergsee(sx, sz); if (l === null) continue;
      for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
        const dx = ox + x - l[0], dz = oz + z - l[1], d = Math.hypot(dx, dz); if (d > l[3] + 4) continue; const i = z * W + x, rr = l[3] * (0.86 + 0.16 * this.n[2].z2((ox + x) / 11 + 7, (oz + z) / 11));
        if (d < rr) { const t = d / rr; hh[i] = Math.min(hh[i], Math.round(l[2] - 1 - 7 * (1 - t * t))); ww[i] = l[2]; aa[i] = 3; } else { if (hh[i] < l[2]) hh[i] = l[2]; else if (d < rr + 4) hh[i] = Math.min(hh[i], Math.max(l[2], Math.round(l[2] + (d - rr) * 3.2))); aa[i] = 2; }
      }
    }
    for (let qz = Math.floor((oz - 420) / Q); qz <= Math.floor((oz + W + 420) / Q); qz++) for (let qx = Math.floor((ox - 420) / Q); qx <= Math.floor((ox + W + 420) / Q); qx++) {
      const l = this.quelle(qx, qz); if (l === null) continue;
      const teich = l.length % 3 === 0;             // endet im Gelände: dort sammelt sich ein Tümpel
      for (let p = 0, n = l.length - l.length % 3, vor = l[2]; p < n; p += 3) {
        const x = l[p] - ox, z = l[p + 1] - oz, sp = l[p + 2], letzter = teich && p === n - 3, r = letzter ? 4 : !this.wild ? (p > 120 ? 1.5 : 1.1) : Math.max(0.6, Math.min(3, (p > 120 ? 1.5 : 1.1) + 1.7 * this.f[9].z2(l[p] / 13, l[p + 1] / 13))), war = vor; vor = sp; if (x < -6 || z < -6 || x > W + 5 || z > W + 5) continue;
        const k = Math.ceil(r + 1.2);
        for (let dz = -k; dz <= k; dz++) for (let dx = -k; dx <= k; dx++) {
          const a = x + dx, c = z + dz; if (a < 0 || c < 0 || a >= W || c >= W) continue; const i = c * W + a, d = Math.hypot(dx, dz); if (aa[i] === 3 || (aa[i] === 0 && hh[i] < M)) continue;
          if (d <= r) { if (aa[i] !== 1 || sp < ww[i]) { if (aa[i] === 1) this.fall[i] = Math.max(this.fall[i], ww[i]); hh[i] = sp - (letzter && d < 2.5 ? 2 : 1); ww[i] = sp; aa[i] = 1; } if (war > sp) this.fall[i] = Math.max(this.fall[i], war); }
          else if (aa[i] !== 1) { if (hh[i] < sp) { if (sp - hh[i] < 5) { hh[i] = sp; aa[i] = 2; } } else if (d < r + 0.8) aa[i] = 2; }
        }
      }
    }
  }
  // Höhe, Biom und Hang einer Stelle, auch außerhalb des Chunkrands; Ergebnis in this.o4 = [h, biom, hang, Bach]
  ort(wx, wz, ox, oz) {
    const x = wx - ox + R, z = wz - oz + R, o = this.o4 || (this.o4 = [0, 0, 0, 0]);
    if (x > 0 && z > 0 && x < W - 1 && z < W - 1) { const i = z * W + x, h = this.h0; o[0] = this.hh[i]; o[1] = this.bb[i]; o[2] = Math.max(Math.abs(h[i - 1] - h[i + 1]), Math.abs(h[i - W] - h[i + W])); o[3] = this.aa[i]; return o; }
    const a = this.spalte(wx - 1, wz), b = this.spalte(wx + 1, wz), c = this.spalte(wx, wz - 1), d = this.spalte(wx, wz + 1); o[0] = this.spalte(wx, wz); o[1] = this.biom; o[2] = Math.max(Math.abs(a - b), Math.abs(c - d)); o[3] = 0; return o;
  }
  // Läuft an dieser Stelle ein Bergbach oder liegt ein Bergsee? Gilt überall gleich, auch jenseits des Chunkrands
  nassBei(wx, wz) {
    const S = 210, Q = 120, l = this.bergsee(Math.floor(wx / S), Math.floor(wz / S)); if (l !== null && Math.hypot(wx - l[0], wz - l[1]) < l[3] + 3) return true;
    for (const b of this.nahe) for (let p = 0; p < b.length - 2; p += 3) if (Math.abs(b[p] - wx) < 4 && Math.abs(b[p + 1] - wz) < 4) return true;
    return false;
  }

  chunk(cx, cz, out) {
    const ox = cx * 16, oz = cz * 16, n = this.n, s = this.seed, hh = this.hh, bb = this.bb, tt = this.tt, ww = this.ww, h0 = this.h0;
    out.fill(0);
    let hoechst = 0;
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
      const i = z * W + x, h = this.spalte(ox + x - R, oz + z - R);
      hh[i] = h0[i] = h; bb[i] = this.biom; this.ff[i] = (this.fluss < 0.03 ? 1 : 0) | (this.bach ? 2 : 0) | (this.steppe > 0.3 ? 4 : 0); tt[i] = this.temp; this.ee[i] = this.eis; this.kk[i] = this.kalk ? 1 : 0; ww[i] = M; if (h > hoechst) hoechst = h;
    }
    this.gewaesser(cx, cz);
    this.nahe = []; for (let qz = Math.floor((oz - 440) / 120); qz <= Math.floor((oz + 456) / 120); qz++) for (let qx = Math.floor((ox - 440) / 120); qx <= Math.floor((ox + 456) / 120); qx++) { const l = this.quelle(qx, qz); if (l) for (let p = 0; p < l.length - 2; p += 3) if (l[p] > ox - 14 && l[p] < ox + 30 && l[p + 1] > oz - 14 && l[p + 1] < oz + 30) { this.nahe.push(l); break; } }
    const lagen = Math.min(this.lagen, (hoechst >> 2) + 2);
    for (let gy = 0; gy < lagen; gy++) for (let gz = 0; gz < 5; gz++) for (let gx = 0; gx < 5; gx++) {
      const i = gy * 25 + gz * 5 + gx, x = ox + gx * 4, y = gy * 4, z = oz + gz * 4;
      this.g1[i] = n[10].z3(x / 46, y / 30, z / 46); this.g2[i] = n[11].z3(x / 46, y / 30, z / 46);
      this.g3[i] = y < 48 ? n[10].z3(x / 78 + 50, y / 34, z / 78 + 50) : 0;
      this.g4[i] = n[13].z3(x / 58, y / 34, z / 58) + 0.12 * n[13].z3(x / 17 + 40, y / 15, z / 17);
    }
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const i = (z + R) * W + x + R, h = hh[i], biom = bb[i], wx = ox + x, wz = oz + z, col = z << 4 | x, spiegel = ww[i];
      const hang = Math.max(Math.abs(h0[i - 1] - h0[i + 1]), Math.abs(h0[i - W] - h0[i + W]));
      let tief = h; for (let dz = -3; dz <= 3; dz += 3) for (let dx = -3; dx <= 3; dx += 3) { const q = hh[i + dz * W + dx]; if (q < tief) tief = q; }
      const fleck = n[2].z2(wx / 13 + 200, wz / 13), flur = n[4].z2(wx / 19 + 70, wz / 19), oeffnung = n[1].z2(wx / 44 + 300, wz / 44);
      this.nass = tief < M && !(this.ff[i] & 2); this.decke(biom, h, hang, fleck, flur, wx, wz, i, spiegel);
      const [oben, unten, dicke, fels, felsdicke] = this.o, schiefer = 16 + fleck * 7, eisgrund = biom === GLETSCHER ? this.ee[i] : 999, wasserNah = this.aa[i] !== 0;
      const fx = x >> 2, fz = z >> 2, tx = (x & 3) / 4, tz = (z & 3) / 4;
      for (let y = 0; y <= h; y++) {
        let b;
        if (y === 0 || (y < 3 && zufall(s, wx, y, wz) < 0.5)) b = D.KERNFELS;
        else {
          b = y === h ? oben : y > h - dicke ? unten : y > h - felsdicke ? fels : D.STEIN;
          if (y > eisgrund && y <= h - 2) b = (y * 7 + (fleck * 40 | 0)) % 9 < 2 ? D.EIS : D.PACKEIS;
          if (b === D.STEIN && y < 24 && y + zufall(s, wx, y + 200, wz) * 2 < schiefer) b = D.TIEFENSCHIEFER;
          const frei = eisgrund < 999 ? eisgrund - 3 : wasserNah ? h - 9 : oeffnung > 0.34 ? h : h - 6;
          if (y <= frei && (y > M + 1 ? true : y < tief - 4)) {
            const gi = (y >> 2) * 25 + fz * 5 + fx, ty = (y & 3) / 4, a = tri(this.g1, gi, tx, ty, tz), c = tri(this.g2, gi, tx, ty, tz), d = y < 40 ? tri(this.g3, gi, tx, ty, tz) : 0;
            if (a * a + c * c < 0.0075 || d > 0.52) b = D.LUFT;
            else if (y > 4 && y < h - 8) { const rand = Math.min(y - 4, h - 8 - y); if (tri(this.g4, gi, tx, ty, tz) > 0.34 + (rand < 8 ? (8 - rand) * 0.05 : 0)) b = D.LUFT; }
          }
        }
        out[y << 8 | col] = b;
      }
      if (eisgrund < 999 && h - eisgrund > 4) { const riss = Math.abs(n[23].z2(wx / 33, wz / 21)); if (riss < 0.035) for (let y = h, t = Math.max(eisgrund + 1, h - Math.round(11 * (1 - riss / 0.035)) - 1); y > t; y--) out[y << 8 | col] = D.LUFT; }
      for (let y = h + 1; y <= Math.max(spiegel, this.fall[i]); y++) out[y << 8 | col] = D.WASSER;   // Bäche, Seen, Wasserfälle
      if (h < M && biom === SCHNEEGEBIET) { if (flur > 0.12) for (let y = M; y > h && y > M - 3; y--) out[y << 8 | col] = D.PACKEIS; else out[M << 8 | col] = D.EIS; }
      if (oben === D.GRAS && out[h << 8 | col] === D.LUFT) { let y = h; while (y > M && out[y << 8 | col] === D.LUFT) y--; if (out[y << 8 | col] === D.ERDE) out[y << 8 | col] = D.GRAS; }
    }
    this.gestein(cx, cz, out);
    const mitte = bb[(8 + R) * W + 8 + R], hochland = mitte === ALPEN || mitte === GLETSCHER || mitte === BERGWALD || mitte === ALM;
    this.adern(cx, cz, out, D.KIES, 3, 26, 6, 70, 1); this.adern(cx, cz, out, D.KOHLEERZ, 15, 11, 5, 104, 2);
    if (hochland) { this.adern(cx, cz, out, D.KOHLEERZ, 40, 13, 60, 236, 7); this.adern(cx, cz, out, D.EISENERZ, 6, 7, 60, 150, 8); }
    this.adern(cx, cz, out, D.KUPFERERZ, 9, 8, 5, 76, 3); this.adern(cx, cz, out, D.EISENERZ, 10, 7, 4, 62, 4); this.adern(cx, cz, out, D.GOLDERZ, 4, 6, 3, 32, 5); this.adern(cx, cz, out, D.KRISTALLERZ, 3, 4, 3, 18, 6);
    this.felsen(ox, oz, out); this.baeume(ox, oz, out); this.totholz(ox, oz, out); this.fruechte(cx, cz, out); this.bewuchs(ox, oz, out);
  }

  // Oberfläche: this.o = [oben, unten, Dicke, Fels darunter, Tiefe bis zum gewöhnlichen Stein]
  decke(biom, h, hang, fleck, flur, wx, wz, i, spiegel) {
    const o = this.o, kalk = this.kk[i] === 1, fels = kalk ? D.KALKSTEIN : D.GNEIS, an = this.aa[i], berg = biom === ALPEN || biom === GLETSCHER || biom === BERGWALD || biom === ALM || biom === BERGE;
    o[0] = D.GRAS; o[1] = D.ERDE; o[2] = 4; o[3] = berg ? fels : D.STEIN; o[4] = berg ? 46 : 0;
    if (an === 1 || an === 3) { o[0] = o[1] = fleck > 0.2 ? D.KIES : fleck < -0.22 ? D.GEROELL : D.FLUSSKIESEL; o[2] = 3; return; }
    if (this.wild && h >= M && h <= M + 2 && this.ff[i] & 1 && biom !== MOOR && fleck > -0.28) { o[0] = o[1] = flur > 0.22 ? D.KIES : flur < -0.3 && !berg ? D.SAND : D.FLUSSKIESEL; o[2] = 3; return; }   // Kiesbänke
    if (an === 2 && h <= spiegel + 1) { o[0] = o[1] = flur > 0.05 ? D.FLUSSKIESEL : biom === ALM || biom === BERGWALD ? D.ALMRASEN : fleck > 0 ? D.GEROELL : D.MOOSBLOCK; if (o[1] === D.ALMRASEN || o[1] === D.MOOSBLOCK) o[1] = D.ERDE; o[2] = 3; if (flur > -0.1) return; }
    if (biom === GLETSCHER) { o[0] = fleck > -0.05 ? D.SCHNEE : flur > 0 ? D.PACKEIS : D.EIS; o[1] = D.PACKEIS; return; }
    if (h < M) {
      o[2] = 3; if (biom === MOOR) o[0] = o[1] = fleck > 0.12 ? D.TORF : D.SCHLAMM; else if (biom === AUWALD || biom === SEICHT) o[0] = o[1] = fleck > 0.16 ? D.SCHLAMM : flur > 0.2 ? D.LEHM : fleck < -0.2 ? D.FLUSSKIESEL : D.DUNKLER_SAND; else { o[0] = o[1] = this.grund(wx, wz, h, (this.ff[i] & 3) !== 0, fleck, flur); if (o[1] === D.ALGENSTEIN) o[1] = D.SAND; }
      return;
    }
    if (h <= M + 1 && this.nass && biom !== MOOR && biom !== SEICHT && biom !== AUWALD) { o[0] = o[1] = berg || biom === FICHTENWALD || biom === MISCHWALD || fleck < -0.1 ? (flur > 0 ? D.FLUSSKIESEL : D.KIES) : D.SAND; o[2] = 3; return; }
    switch (biom) {
      case ALPEN: {
        const schnee = 184 + fleck * 24 + flur * 9;
        if (h > schnee) { if (hang > 11) o[0] = o[1] = fels; else { o[0] = flur > 0.38 && hang < 5 ? D.EIS : D.SCHNEE; o[1] = hang > 6 ? fels : D.SCHNEE; o[2] = 3; } }
        else if (hang > 5 || h > schnee - 22) o[0] = o[1] = fleck > 0.3 && hang < 9 ? D.GEROELL : flur > 0.3 && hang < 12 ? D.FLECHTENFELS : fels;
        else o[0] = fleck > 0.4 ? D.GEROELL : flur < -0.4 ? D.GROBE_ERDE : D.ALMRASEN;
        return;
      }
      case ALM: o[0] = hang > 6 ? fels : fleck > 0.5 ? D.GEROELL : D.ALMRASEN; return;
      case BERGWALD: if (hang > 7) { o[0] = o[1] = flur > 0.25 ? D.FLECHTENFELS : fels; return; } o[0] = flur > 0.3 ? D.MOOSBLOCK : flur < -0.1 ? D.PODSOL : D.ALMRASEN; return;
      case BERGE: if (hang > 3 || fleck > 0.34) o[0] = o[1] = fleck > 0.42 ? D.GEROELL : flur > 0.28 ? D.FLECHTENFELS : fels; else o[0] = flur < -0.24 ? D.PODSOL : D.GRAS; return;
      case FICHTENWALD: if (hang > 7) { o[0] = o[1] = fels; return; } o[0] = hang > 3 ? (flur > 0.1 ? D.MOOSBLOCK : fleck < -0.34 ? D.PODSOL : D.GRAS) : flur > 0.2 ? D.MOOSBLOCK : flur < 0.02 ? D.PODSOL : D.GRAS; return;
      case MISCHWALD: if (hang > 8) { o[0] = o[1] = fels; return; } o[0] = flur > 0.26 ? D.MOOSBLOCK : flur < -0.2 ? D.PODSOL : fleck > -0.16 ? D.LAUBBODEN : D.GRAS; return;
      case BUCHENWALD: o[0] = flur > 0.36 ? D.MOOSBLOCK : fleck + flur * 0.4 < -0.3 ? D.GRAS : D.LAUBBODEN; return;
      case WALD: o[0] = flur > 0.34 ? D.MOOSBLOCK : fleck > 0.14 ? D.LAUBBODEN : D.GRAS; return;
      case AUWALD: o[0] = h === M && fleck > 0 ? D.SCHLAMM : flur > 0.3 ? D.LAUBBODEN : fleck < -0.4 ? D.MOOSBLOCK : D.GRAS; return;
      case FOEHRENWALD: o[0] = fleck > 0.34 ? D.SAND : flur < -0.05 ? D.PODSOL : flur > 0.2 ? D.TROCKENRASEN : D.GRAS; if (o[0] === D.SAND) o[1] = D.SAND; return;
      case STEPPE: { const duene = this.n[23].z2(wx / 76, wz / 58); if (duene > 0.34 + fleck * 0.1) { o[0] = o[1] = D.SAND; o[2] = 5; o[3] = D.SANDSTEIN; o[4] = 10; } else o[0] = D.TROCKENRASEN; return; }
      case MOOR: o[0] = fleck > 0.2 ? D.TORF : h === M && fleck < -0.1 ? D.SCHLAMM : flur > 0.06 ? D.TORFMOOS : D.GRAS; o[1] = fleck > 0 ? D.TORF : D.ERDE; return;
      case SCHNEEGEBIET: if (hang > 5) o[0] = o[1] = D.STEIN; else o[0] = D.SCHNEE; return;
      case HUEGEL: if (hang > 7) { o[0] = o[1] = fels; return; } o[0] = flur > 0.55 ? D.GROBE_ERDE : D.GRAS; return;
      default: if (this.ff[i] & 4 && fleck > -0.1) o[0] = D.TROCKENRASEN;
    }
  }

  // Für die Fernsicht: wie dicht der Wald steht und welche Bäume man dort sieht: [Laub, spitze Krone, Höhe]
  waldanteil(b, h) { const g = GROSS[b]; return !g || h < M + 1 ? 0 : b === ALPEN ? (h < 158 ? 0.05 : 0) : Math.min(0.95, g[0] + g[1] * 0.25); }
  fernbaum(b, w) { return FERNBAUM[this.wahl(GROSS[b], w)] || FERNBAUM[EICHE]; }
  // --- Bäume ---
  wahl(l, w) { let g = 0; for (let i = 3; i < l.length; i += 2) g += l[i]; w *= g; for (let i = 2; i < l.length; i += 2) { w -= l[i + 1]; if (w < 0) return l[i]; } return l[2]; }
  baeume(ox, oz, out) {
    const s = this.seed ^ 0x3c6ef372, n = this.n, Z = 8, l = this.staemme; l.length = 0;
    for (let zz = Math.floor((oz - 8) / Z); zz <= Math.floor((oz + 23) / Z); zz++) for (let zx = Math.floor((ox - 8) / Z); zx <= Math.floor((ox + 23) / Z); zx++) {
      const x = zx * Z + hash(s, zx, 1, zz) % 6, z = zz * Z + hash(s, zx, 2, zz) % 6; if (x < ox - 7 || x > ox + 22 || z < oz - 7 || z > oz + 22) continue;
      const o = this.ort(x, z, ox, oz), h = o[0], biom = o[1], t = GROSS[biom]; if (!t) continue;
      const w = zufall(s, zx, 3, zz); if (w > t[0] + t[1] * 0.75 || h < M + (biom === MOOR || biom === AUWALD || biom === SEICHT ? 0 : 2) || o[2] > (biom === FICHTENWALD || biom === BERGWALD ? 9 : 6)) continue;
      const dichte = n[5].z2(x / 62 + 90, z / 62) + 0.5 * n[24].z2(x / 23, z / 23); if (w > t[0] + dichte * t[1] || n[1].z2(x / 44 + 300, z / 44) > 0.31 || this.nassBei(x, z)) continue;   // Lichtungen und Dickicht
      const r = hash(s, zx, 4, zz), art = this.wahl(t, zufall(s, zx, 5, zz)); l.push(x, z, biom, 1); this.baum(out, x - ox, h + 1, z - oz, r, art, biom, 1);
      if (zufall(s, zx, 7, zz) < 0.066 && art !== LAERCHE && art !== ZIRBE) this.stock(out, x - ox, h + 4 + r % 2, z - oz, r);
    }
    const K = 5;
    for (let zz = Math.floor((oz - 4) / K); zz <= Math.floor((oz + 19) / K); zz++) for (let zx = Math.floor((ox - 4) / K); zx <= Math.floor((ox + 19) / K); zx++) {
      const x = zx * K + hash(s, zx, 11, zz) % 5, z = zz * K + hash(s, zx, 12, zz) % 5; if (x < ox - 3 || x > ox + 18 || z < oz - 3 || z > oz + 18) continue;
      const o = this.ort(x, z, ox, oz), h = o[0], biom = o[1], t = KLEIN[biom]; if (!t) continue; const w = zufall(s, zx, 13, zz);
      if (w > t[0] + t[1] * 0.8 || h < M + (biom === MOOR || biom === AUWALD || biom === SEICHT ? 0 : 2) || o[2] > 9 || (biom === ALPEN && h > 158)) continue;
      if (w > t[0] + (n[7].z2(x / 38 + 50, z / 38) + 0.4 * n[24].z2(x / 13 + 9, z / 13)) * t[1] || n[1].z2(x / 44 + 300, z / 44) > 0.31 || this.nassBei(x, z)) continue;
      let frei = true; for (let i = 0; i < l.length; i += 4) if (Math.abs(l[i] - x) < 3 && Math.abs(l[i + 1] - z) < 3) frei = false; if (!frei) continue;
      this.baum(out, x - ox, h + 1, z - oz, hash(s, zx, 14, zz), this.wahl(t, zufall(s, zx, 15, zz)), biom, 0);
    }
  }
  kugel(out, x, y, z, rx, ry, laub, r, loch = 0.72) {
    const a = Math.ceil(rx), b = Math.ceil(ry); if (x + a < 0 || z + a < 0 || x - a > 15 || z - a > 15) return;
    for (let dy = -b; dy <= b; dy++) for (let dz = -a; dz <= a; dz++) for (let dx = -a; dx <= a; dx++) { const d = (dx * dx + dz * dz) / (rx * rx) + dy * dy / (ry * ry); if (d <= 1.06 && !(d > loch && (hash(r, x + dx & 255, y + dy, z + dz & 255) & 3) === 0)) this.setze(out, x + dx, y + dy, z + dz, laub, false); }
  }
  ast(out, x, y, z, w, lang, steig, stamm) {          // liegende Aststücke in Wuchsrichtung; gibt das Ende zurück
    const c = Math.cos(w), s = Math.sin(w), b = Math.abs(c) > Math.abs(s) ? D.LIEGT_X[stamm] : D.LIEGT_Z[stamm]; let a = x, u = y, q = z;
    for (let t = 1; t <= lang; t++) { a = Math.round(x + c * t); u = Math.round(y + steig * t); q = Math.round(z + s * t); this.setze(out, a, u, q, b, true); } return [a, u, q];
  }
  // gross: 1 ausgewachsen, 0 Jungwuchs
  baum(out, x, y, z, r, art, biom, gross) {
    const S = (u, b) => this.setze(out, x, y + u, z, b, true), q = (r >> 9 & 255) / 255, stamm = (h, b) => { for (let i = 0; i < h; i++) S(i, b); };
    switch (art) {
      case BUCHE: {                                  // hoher glatter Stamm, gewölbte Krone
        const h = 11 + r % 6, B = D.BUCHESTAMM; stamm(h, B); this.kugel(out, x, y + h - 1, z, 3.5 + q * 0.8, 3.6, D.BUCHENLAUB, r); this.kugel(out, x, y + h + 2, z, 2.4, 2, D.BUCHENLAUB, r);
        for (let k = 0; k < 4; k++) { const e = this.ast(out, x, y + h - 5 + (k & 1), z, k * 1.57 + q * 1.5, 3, 0.4, B); this.kugel(out, e[0], e[1] + 1, e[2], 2, 1.5, D.BUCHENLAUB, r + k); } this.ranke(out, x, y, z, r, D.EFEU, biom === WALD ? 0.3 : 0.1, 7); return;
      }
      case EICHE: {
        if (!gross) { this.laubbaum(out, x, y, z, r, D.EICHENSTAMM, D.EICHENLAUB, 4 + r % 3, true, false); return; }
        const h = 7 + r % 4, B = D.EICHENSTAMM; stamm(h, B); this.kugel(out, x, y + h, z, 3.4, 2.5, D.EICHENLAUB, r);   // knorrig, ausladend
        for (let k = 0, m = 4 + (r >> 5) % 2; k < m; k++) { const e = this.ast(out, x, y + h - 3 + k % 2, z, (k + q) / m * 6.283, 3 + (hash(r, k, 1, 1) & 1), 0.45, B); this.kugel(out, e[0], e[1] + 1, e[2], 2.4 + (hash(r, k, 2, 1) & 3) * 0.15, 1.8, D.EICHENLAUB, r + k); }
        this.ranke(out, x, y, z, r, D.EFEU, biom === WALD || biom === AUWALD ? 0.35 : 0.06, 6); return;
      }
      case BIRKE: { const h = (gross ? 9 : 6) + r % 4; for (let k = 0; k < 4; k++) this.kugel(out, x, y + h + 1 - k * 2, z, k === 0 ? 1.1 : 1.5 + (k & 1) * 0.7, 1.5, D.BIRKENLAUB, r + k, 0.6); stamm(h, D.BIRKENSTAMM); return; }
      case AHORN: { const h = 7 + r % 4, B = D.AHORNSTAMM; stamm(h, B); this.kugel(out, x, y + h + 1, z, 3.6, 3.1, D.AHORNLAUB, r); for (let k = 0; k < 3; k++) { const e = this.ast(out, x, y + h - 3, z, k * 2.09 + q * 2, 3, 0.6, B); this.kugel(out, e[0], e[1], e[2], 2.3, 1.8, D.AHORNLAUB, r + k); } return; }
      case WEIDE: {                                  // kurzer Stamm, weite Krone mit hängenden Zweigen
        if (!gross) { this.kugel(out, x, y + 1, z, 1.7, 1.8, D.WEIDENLAUB, r); S(0, D.WEIDESTAMM); return; }
        const h = 5 + r % 3, w = 3.9 + q * 0.7; stamm(h, D.WEIDESTAMM); this.kugel(out, x, y + h + 1, z, w, 2.4, D.WEIDENLAUB, r); for (let k = 0; k < 4; k++) this.ast(out, x, y + h - 2, z, k * 1.57 + q, 2, 0.8, D.WEIDESTAMM);
        for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283, d = w - 0.5 - (k & 1), lx = Math.round(x + Math.cos(a) * d), lz = Math.round(z + Math.sin(a) * d), l = 2 + hash(r, k, 1, 2) % 4; for (let j = 0; j < l; j++) this.setze(out, lx, y + h - j, lz, D.WEIDENLAUB, false); } return;
      }
      case ERLE: { const h = (gross ? 9 : 5) + r % 4; for (let k = 0; k < (gross ? 4 : 2); k++) this.kugel(out, x, y + h - k * 2, z, 1.5 + (k ? 0.8 : 0), 1.7, D.ERLENLAUB, r + k, 0.66); stamm(h, D.ERLESTAMM); this.ranke(out, x, y, z, r, D.EFEU, gross ? 0.2 : 0, 6); this.ranken(out, x, y + h, z, r, biom === AUWALD && gross ? 0.35 : 0); return; }
      case FICHTE: gross ? this.nadelbaum(out, x, y, z, r, 15 + r % 9, 3 + (r >> 5) % 4, 3.1 + q * 0.9, D.FICHTENSTAMM, D.FICHTENNADELN, 0, biom) : this.nadelbaum(out, x, y, z, r, 4 + r % 5, 1, 1.9, D.FICHTENSTAMM, D.FICHTENNADELN, 0, biom); return;
      case TANNE: gross ? this.nadelbaum(out, x, y, z, r, 13 + r % 7, 3 + (r >> 5) % 3, 3.4 + q * 0.6, D.TANNENSTAMM, D.TANNENNADELN, 1, biom) : this.nadelbaum(out, x, y, z, r, 4 + r % 4, 1, 2, D.TANNENSTAMM, D.TANNENNADELN, 1, biom); return;
      case LAERCHE: this.nadelbaum(out, x, y, z, r, (gross ? 12 : 5) + r % 6, gross ? 3 + (r >> 5) % 3 : 1, gross ? 2.9 : 1.6, D.LAERCHESTAMM, D.LAERCHENNADELN, 2, biom); return;
      case ZIRBE: { const h = (gross ? 8 : 4) + r % 5; stamm(h, D.ZIRBESTAMM); for (let k = 0, m = Math.ceil(h / 2); k < m; k++) { const t = k / m; this.kugel(out, x + (hash(r, k, 1, 0) % 3 - 1) * (k > 0 ? 1 : 0), y + h - k * 1.8 + 0.5 | 0, z + (hash(r, k, 2, 0) % 3 - 1) * (k > 0 ? 1 : 0), 1.1 + t * 1.7, 1.3, D.ZIRBENNADELN, r + k, 0.62); } return; }
      case FOEHRE: {                                 // langer rötlicher Stamm, flache Schirmkrone
        const h = (gross ? 10 : 4) + r % 5, B = D.FOEHRESTAMM; stamm(h, B); this.kugel(out, x, y + h, z, gross ? 3 : 1.7, 1.5, D.FOEHRENNADELN, r, 0.6); if (!gross) return;
        for (let k = 0; k < 3; k++) { const e = this.ast(out, x, y + h - 2 - k, z, k * 2.2 + q * 3, 2 + (k & 1), 0.35, B); this.kugel(out, e[0], e[1] + 1, e[2], 1.9, 1, D.FOEHRENNADELN, r + k, 0.6); } if (r >> 7 & 1) this.ast(out, x, y + h - 6, z, q * 6, 2, 0, D.TOTHOLZ); return;
      }
      case VOGELBEERE: { const h = 4 + r % 2; this.kugel(out, x, y + h, z, 2.1, 1.9, D.VOGELBEERLAUB, r); stamm(h, D.ERLESTAMM); return; }
      case APFEL: { const h = 4 + r % 2; stamm(h, D.EICHENSTAMM); this.kugel(out, x, y + h, z, 2.7, 1.9, D.APFELLAUB, r); for (let k = 0; k < 3; k++) this.ast(out, x, y + h - 2, z, k * 2.09 + q * 2, 1, 1, D.EICHENSTAMM); return; }
      case HASEL: this.kugel(out, x, y + 1, z, 1.6 + q * 0.7, 1.7, D.HASELLAUB, r, 0.6); S(0, D.ERLESTAMM); return;
      case HOLUNDER: this.kugel(out, x, y + 1, z, 1.5 + q * 0.6, 1.5, D.HOLUNDERLAUB, r, 0.6); S(0, D.ERLESTAMM); return;
      case WACHOLDER: { const h = 2 + r % 2; for (let i = 0; i < h; i++) S(i, D.WACHOLDER); if (r >> 6 & 1) this.setze(out, x + 1, y, z, D.WACHOLDER, false); return; }
      case LATSCHE: { const w = 1.6 + q * 1.6; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const d = Math.hypot(dx * 0.8, dz); if (d > w || (d > w - 0.8 && hash(r, dx, 1, dz) & 1)) continue; for (let j = -2; j <= 1; j++) if (this.boden(out, x + dx, y + j - 1, z + dz)) { this.setze(out, x + dx, y + j, z + dz, D.LATSCHE, false); if (d < w - 1.2 && hash(r, dx, 2, dz) & 3) this.setze(out, x + dx, y + j + 1, z + dz, D.LATSCHE, false); break; } } }
    }
  }
  boden(out, x, y, z) { if (x < 0 || z < 0 || x > 15 || z > 15 || y < 1) return false; const i = y << 8 | z << 4 | x; return D.HALT[out[i]] === 1 && D.LAUB[out[i]] === 0 && D.FEST[out[i + 256]] === 0 && D.NASS[out[i + 256]] === 0; }
  // form 0 Fichte: spitzer Kegel; 1 Tanne: breiter, flacher Wipfel; 2 Lärche: licht und durchbrochen
  nadelbaum(out, x, y, z, r, h, kahl, breit, stamm, nadeln, form, biom) {
    const lang = h + 1 - kahl, moos = biom === BERGWALD || biom === MOOR ? 0.1 : biom === FICHTENWALD ? 0.012 : 0;
    if (x > -6 && z > -6 && x < 22 && z < 22) for (let i = h + (form === 1 ? 0 : 1); i >= kahl; i--) {
      const k = h + 1 - i, st = k % 3, b = (form === 1 ? 1.5 : 0.8) + k / lang * (breit - 0.7), w = k < 2 && form !== 1 ? 0 : k === 2 ? 1 : Math.max(1, b - (st === 0 ? 1.4 : st === 1 ? 0.6 : 0)), c = Math.ceil(w);
      for (let dz = -c; dz <= c; dz++) for (let dx = -c; dx <= c; dx++) {
        const q = dx * dx + dz * dz; if (q > w * w + 0.3 || (q > 3 && (hash(r, dx, i, dz) & 7) === 0) || (form === 2 && q > 0 && (hash(r, dx, i + 60, dz) & 15) < 5)) continue;
        this.setze(out, x + dx, y + i, z + dz, nadeln, false);
        if (moos && q > 1 && zufall(r, dx, i + 90, dz) < moos) this.setze(out, x + dx, y + i - 1, z + dz, D.BARTFLECHTE, false);
      }
    }
    for (let i = 0; i < h; i++) this.setze(out, x, y + i, z, stamm, true);
  }
  // Efeu klettert an einer oder zwei Seiten den Stamm hinauf
  ranke(out, x, y, z, r, was, chance, hoch) {
    if (zufall(r, 3, 77, 5) > chance) return false; const n = 1 + (r >> 11 & 1);
    for (let k = 0; k < n; k++) { const w = (r >> 14) + k & 3, a = x + [0, 1, 0, -1][w], c = z + [1, 0, -1, 0][w], l = 2 + hash(r, k, 78, 1) % hoch; for (let j = 0; j < l; j++) this.setze(out, a, y + j, c, D.WANDBYTE[was][w], false); }
    return true;
  }
  ranken(out, x, y, z, r, chance) {                 // Lianen (Waldrebe) hängen aus der Krone
    if (zufall(r, 4, 79, 5) > chance) return;
    for (let k = 0; k < 7; k++) { const w = hash(r, k, 80, 1) & 3, a = x + hash(r, k, 81, 1) % 5 - 2, c = z + hash(r, k, 82, 1) % 5 - 2, l = 2 + hash(r, k, 83, 1) % 4, nx = a + [0, -1, 0, 1][w], nz = c + [-1, 0, 1, 0][w]; if (a < 0 || c < 0 || a > 15 || c > 15 || nx < 0 || nz < 0 || nx > 15 || nz > 15) continue; for (let u = y + 1; u > y - 6; u--) { if (out[u << 8 | c << 4 | a] !== D.LUFT || !D.LAUB[out[u << 8 | nz << 4 | nx]]) continue; for (let j = 0; j < l && out[u - j << 8 | c << 4 | a] === D.LUFT; j++) out[u - j << 8 | c << 4 | a] = D.LIANE | w << 6; break; } }
  }

  // Umgestürzte Bäume mit Wurzelteller, stehendes Totholz, Baumstümpfe, Ameisenhaufen
  totholz(ox, oz, out) {
    const s = this.seed ^ 0x71d9f3b5, Z = 13;
    for (let zz = Math.floor((oz - 11) / Z); zz <= Math.floor((oz + 26) / Z); zz++) for (let zx = Math.floor((ox - 11) / Z); zx <= Math.floor((ox + 26) / Z); zx++) {
      const x = zx * Z + hash(s, zx, 1, zz) % 13, z = zz * Z + hash(s, zx, 2, zz) % 13; if (x < ox - 10 || x > ox + 25 || z < oz - 10 || z > oz + 25) continue;
      const w = zufall(s, zx, 3, zz); if (w > 0.5) continue; const o = this.ort(x, z, ox, oz), h = o[0], biom = o[1]; if (w > (LIEGEND[biom] || 0) || h < M + (biom === AUWALD || biom === MOOR ? 0 : 1) || o[2] > 5 || this.nassBei(x, z)) continue;
      const r = hash(s, zx, 4, zz), f = zufall(s, zx, 5, zz), lx = x - ox, lz = z - oz, nadel = biom === FICHTENWALD || biom === BERGWALD || biom === FOEHRENWALD || biom === SCHNEEGEBIET;
      if (biom === FICHTENWALD && f > 0.84) {       // Ameisenhaufen
        for (let j = 0; j < 2; j++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (j ? dx === 0 && dz === 0 : Math.abs(dx) + Math.abs(dz) < 2 || (hash(r, dx, 1, dz) & 1)) if (this.boden(out, lx + dx, h + j, lz + dz)) this.setze(out, lx + dx, h + 1 + j, lz + dz, D.AMEISENHAUFEN, false); continue;
      }
      if (f > 0.62) {                               // stehender toter Stamm mit Zunderschwämmen
        const hoch = 3 + r % 6; for (let j = 1; j <= hoch; j++) this.setze(out, lx, h + j, lz, D.TOTHOLZ, true); if (hoch > 5) this.ast(out, lx, h + hoch - 1, lz, r % 6, 2, 0.4, D.TOTHOLZ);
        for (let j = 0; j < 3; j++) { const q = hash(r, j, 1, 1) & 3; this.setze(out, lx + [0, 1, 0, -1][q], h + 2 + hash(r, j, 2, 1) % Math.max(1, hoch - 1), lz + [1, 0, -1, 0][q], D.WANDBYTE[D.BAUMPILZ][q], false); } continue;
      }
      if (f > 0.46) {                               // Baumstumpf, bemoost oder mit Pilzen
        if (!this.boden(out, lx, h, lz)) continue; const b = nadel ? D.FICHTENSTAMM : biom === BUCHENWALD ? D.BUCHESTAMM : r & 1 ? D.EICHENSTAMM : D.TOTHOLZ; this.setze(out, lx, h + 1, lz, b, true); this.setze(out, lx, h + 2, lz, r >> 3 & 1 ? D.MOOSTEPPICH : r >> 4 & 1 ? D.STEINPILZ : D.LUFT, false); const q = r >> 6 & 3; this.setze(out, lx + [0, 1, 0, -1][q], h + 1, lz + [1, 0, -1, 0][q], D.WANDBYTE[D.BAUMPILZ][q], false); continue;
      }
      const laengs = r & 1, lang = 5 + (r >> 2) % 5, art = r >> 5 & 3, b = art < 2 ? D.MOOSSTAMM : art === 2 ? D.TOTHOLZ : nadel ? D.FICHTENSTAMM : biom === AUWALD ? D.WEIDESTAMM : D.BUCHESTAMM, lb = laengs ? D.LIEGT_X[b] : D.LIEGT_Z[b];
      const ex = x + (laengs ? lang : 0), ez = z + (laengs ? 0 : lang), h2 = this.ort(ex, ez, ox, oz)[0]; if (Math.abs(h2 - h) > 2) continue; const y = Math.max(h, h2) + 1;
      for (let j = 0; j <= lang; j++) {
        const a = lx + (laengs ? j : 0), c = lz + (laengs ? 0 : j); if (a < 0 || c < 0 || a > 15 || c > 15) continue; const u = this.ort(ox + a, oz + c, ox, oz)[0]; if (u >= y) continue; this.setze(out, a, y, c, lb, true);
        const q = hash(r, j, 5, 1); if (q % 5 < 2) this.setze(out, a, y + 1, c, D.MOOSTEPPICH, false);
        if ((q >> 5) % 5 === 0) { const w = laengs ? (q >> 9 & 1) * 2 : 1 + (q >> 9 & 1) * 2; this.setze(out, a + [0, 1, 0, -1][w], y, c + [1, 0, -1, 0][w], D.WANDBYTE[D.BAUMPILZ][w], false); }
      }
      if (r >> 8 & 3) for (let v = -1; v <= 1; v++) for (let j = -1; j <= 2; j++) { if (Math.abs(v) === 1 && j === 2) continue; const a = lx - (laengs ? 1 : v), c = lz - (laengs ? v : 1); this.setze(out, a, y + j, c, D.WURZELWERK, true); }   // Wurzelteller
    }
  }
  // Findlinge und Felsblöcke, im Wald bemoost, oben mit Flechten
  felsen(ox, oz, out) {
    const s = this.seed ^ 0x7a31c5e9, Z = 17;
    for (let zz = Math.floor((oz - 5) / Z); zz <= Math.floor((oz + 20) / Z); zz++) for (let zx = Math.floor((ox - 5) / Z); zx <= Math.floor((ox + 20) / Z); zx++) {
      const w = zufall(s, zx, 3, zz); if (w > 0.4) continue; const x = zx * Z + hash(s, zx, 1, zz) % 17, z = zz * Z + hash(s, zx, 2, zz) % 17; if (x < ox - 4 || x > ox + 19 || z < oz - 4 || z > oz + 19) continue;
      const o = this.ort(x, z, ox, oz), h = o[0], biom = o[1]; if (w > (FELSEN[biom] || 0) || h < M || this.nassBei(x, z)) continue;
      const r = hash(s, zx, 4, zz), g = 1.1 + (r % 100) / 100 * (biom === BERGE || biom === ALPEN ? 2.4 : 1.6), kahl = biom === ALPEN || biom === ALM || biom === BERGWALD || biom === BERGE, fels = this.spalte(x, z) && this.kalk ? D.KALKSTEIN : D.GNEIS;
      for (let dy = -2; dy <= 3; dy++) for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
        const a = x + dx - ox, c = z + dz - oz; if (a < 0 || c < 0 || a > 15 || c > 15 || dx * dx * (0.8 + (r >> 8 & 3) * 0.2) + dz * dz + dy * dy * 1.7 > g * g - zufall(s, x + dx, dy, z + dz) * 0.9) continue;
        const i = h + 1 + dy << 8 | c << 4 | a, b = out[i]; if (b === D.LUFT || D.ERDIG[b] || b === D.SCHNEE) out[i] = kahl ? (zufall(s, x + dx, dy + 40, z + dz) < 0.35 ? D.FLECHTENFELS : fels) : zufall(s, x + dx, dy + 40, z + dz) < 0.62 ? D.MOOS_BRUCHSTEIN : fels;
      }
    }
  }
  fruechte(cx, cz, out) {
    const s = this.seed ^ 0x19c5d3a1; if (zufall(s, cx, 1, cz) > 0.08) return; const mx = 3 + hash(s, cx, 2, cz) % 10, mz = 3 + hash(s, cx, 3, cz) % 10, b = this.bb[(mz + R) * W + mx + R]; if (b !== STREUOBST && b !== HUEGEL && b !== STEPPE) return;
    const art = b === STEPPE ? D.MELONE : D.KUERBIS;
    for (let j = 0; j < 6; j++) { const x = mx - 3 + hash(s, cx, 10 + j, cz) % 7, z = mz - 3 + hash(s, cx, 30 + j, cz) % 7, i = this.hh[(z + R) * W + x + R] << 8 | z << 4 | x; if ((out[i] === D.GRAS || out[i] === D.TROCKENRASEN) && out[i + 256] === D.LUFT) out[i + 256] = art; }
  }

  // Bodenpflanzen: Flecken je Art, am Wasser Schilf und Rohrkolben, im Wasser Seegras, See- und Teichrosen
  bewuchs(ox, oz, out) {
    const s = this.seed ^ 0x35d8f07b, n = this.n;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const i = (z + R) * W + x + R, h = this.hh[i], biom = this.bb[i], wx = ox + x, wz = oz + z, col = z << 4 | x, da = h + 1 << 8 | col, b = out[h << 8 | col], w = zufall(s, wx, 1, wz), spiegel = this.ww[i];
      if (h < spiegel) {
        if (biom === SCHNEEGEBIET || !D.HALT[b] || out[da] !== D.WASSER) continue;
        const wiese = n[15].z2(wx / 14, wz / 14), tief = spiegel - h, auf = spiegel + 1 << 8 | col; if (this.aa[i] === 1) continue;
        const halm = n[15].z2(wx / 19 + 60, wz / 19), dicht = this.wild ? (biom === SEICHT ? 0.6 * stufe(0.02, 0.34, halm) : biom === SEE || biom === MOOR || biom === AUWALD ? 0.5 * stufe(0.16, 0.42, halm) : this.ff[i] & 1 ? 0 : 0.4 * stufe(0.22, 0.42, halm)) : biom === SEICHT ? 0.85 * stufe(-0.2, 0.05, halm) : biom === SEE || biom === MOOR || biom === AUWALD ? 0.8 * stufe(0.08, 0.26, halm) : this.ff[i] & 1 ? 0 : 0.5 * stufe(0.2, 0.36, halm);
        if (tief === 1 && spiegel === M && out[auf] === D.LUFT && zufall(s, wx, 7, wz) < dicht) { const a = n[24].z2(wx / 15 + 5, wz / 15) > 0.24 ? D.ROHRKOLBEN : D.SCHILF; out[auf] = a; out[auf + 256] = D.OBERTEIL[a]; continue; }
        if (b !== D.ALGENSTEIN && w < 0.05 + 0.4 * stufe(0.1, 0.45, wiese)) { if (tief >= 3 && zufall(s, wx, 2, wz) < 0.45) { out[da] = D.SEEGRAS_HOCH; out[da + 256] = D.SEEGRAS_HOCH | D.OBEN; } else if (tief >= 2 || w < 0.05) out[da] = D.SEEGRAS_NIEDRIG; }
        const ruhig = biom === MOOR || biom === AUWALD || biom === SEICHT || (biom === SEE && tief < 5); if (!ruhig || this.ff[i] & 1 || tief > 5 || out[auf] !== D.LUFT) continue;
        const blatt = n[15].z2(wx / 11 + 90, wz / 11); if (biom === AUWALD && blatt > 0.3 && zufall(s, wx, 8, wz) < 0.6) out[auf] = D.WASSERLINSEN; else if (zufall(s, wx, 3, wz) < 0.3 * stufe(0.12, 0.42, blatt)) out[auf] = n[24].z2(wx / 40, wz / 40) > 0 ? D.TEICHROSE : D.SEEROSE;
        continue;
      }
      if (out[da] !== D.LUFT || !D.HALT[b] || D.LAUB[b]) continue;
      if (h === M && spiegel === M && b !== D.SAND && D.ERDIG[b] && (biom === SEICHT || biom === SEE || biom === AUWALD || biom === MOOR) && zufall(s, wx, 7, wz) < (this.wild ? 0.36 : 0.6) * stufe(this.wild ? 0.12 : 0.05, this.wild ? 0.4 : 0.25, n[15].z2(wx / 19 + 60, wz / 19)) && out[da + 256] === D.LUFT) { const a = n[24].z2(wx / 15 + 5, wz / 15) > 0.24 ? D.ROHRKOLBEN : D.SCHILF; out[da] = a; out[da + 256] = D.OBERTEIL[a]; continue; }
      if (biom === ALPEN && b !== D.SCHNEE && b !== D.EIS && h > 150 && n[2].z2(wx / 13 + 200, wz / 13) * 24 + h + n[24].z2(wx / 9, wz / 9) * 16 > 176) { out[da] = D.SCHNEEDECKE; continue; }
      const erdig = D.ERDIG[b] === 1, l = BEWUCHS[biom]; if (!l || (!erdig && b !== D.GEROELL && b !== D.SCHNEE && b !== D.KALKSTEIN && b !== D.GNEIS && b !== D.FLECHTENFELS && b !== D.SAND && b !== D.FLUSSKIESEL)) continue;
      if (b === D.TORF || b === D.GROBE_ERDE || b === D.WURZELWERK) { if (w > 0.12) continue; }
      if (this.aa[i] === 2 && biom !== ALPEN && erdig && zufall(s, wx, 9, wz) < 0.2) { out[da] = biom === ALM || biom === BERGWALD ? D.TROLLBLUME : zufall(s, wx, 10, wz) < 0.5 ? D.PESTWURZ : D.SUMPFDOTTERBLUME; continue; }
      let rest = w;
      for (let k = 0; k < l.length; k++) {
        const e = l[k]; let d = e[1]; if (e[2] > -1) { d *= stufe(e[2], e[2] + 0.22, n[k & 1 ? 25 : 15].z2(wx / e[3] + e[4] * 7.3, wz / e[3] + e[4] * 3.1)); if (d <= 0) continue; }
        if (rest >= d) { rest -= d; continue; }
        const a = e[0]; if (!erdig && a !== D.STEINCHEN && !(a === D.EDELWEISS && b !== D.SCHNEE && b !== D.SAND) && !(a === D.FEDERGRAS && b === D.SAND && w < 0.05)) break; if (b === D.SAND && a !== D.FEDERGRAS) break;
        if (a === D.GRAS_NIEDRIG && biom !== ALPEN && biom !== ALM && zufall(s, wx, 2, wz) < 0.26 && out[da + 256] === D.LUFT) { out[da] = D.GRAS_HOCH; out[da + 256] = D.OBERTEIL[D.GRAS_HOCH]; }
        else if (D.HOCH[a]) { if (out[da + 256] === D.LUFT) { out[da] = a; out[da + 256] = D.OBERTEIL[a]; } } else if (!(D.FORM[a] === D.F_KREUZ && !D.ERDIG[b])) out[da] = a;
        break;
      }
    }
  }

  // Startpunkt: trockene, flache Stelle in freundlicher Gegend
  start() {
    for (let r = 0; r < 260; r++) for (let k = 0; k < Math.max(1, r * 6); k++) {
      const w = k / Math.max(1, r * 6) * 6.2832, x = Math.round(Math.cos(w) * r * 14), z = Math.round(Math.sin(w) * r * 14), h = this.spalte(x, z), b = this.biom;
      if (h > M + 2 && h < 76 && (b === WEITE || b === HUEGEL || b === STREUOBST || b === WALD || b === BUCHENWALD) && Math.abs(this.spalte(x + 3, z) - h) < 2 && Math.abs(this.spalte(x, z + 3) - h) < 2) return { x, y: h + 1, z };
    }
    return { x: 0, y: this.spalte(0, 0) + 1, z: 0 };
  }
}
// Welten behalten den Generator, mit dem sie entstanden sind
export const neuerGenerator = (seed, fassung) => fassung >= 4 ? new Landschaft(seed, fassung) : new Generator(seed, fassung);
