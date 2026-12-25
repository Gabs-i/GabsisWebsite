// Weltgenerierung: rein aus dem Seed, jede Spalte unabhängig berechenbar.
import * as D from './daten.js';

export const WIESE = 0, WALD = 1, BERGE = 2, WUESTE = 3, SCHNEEGEBIET = 4, SEE = 5, MOOR = 6, WEITE = 7, HUEGEL = 8, ALPEN = 9, GLETSCHER = 10, FICHTENWALD = 11, SEICHT = 12;
// Fassung 1: bis Dezember 2026. Fassung 2: Seen als Biom, große Höhlen. Fassung 3: Moor, Pflanzen, Gewässergrund. Fassung 4: Alpen, Gletscher, weite Wiesen, Hügelland, Fichtenwald, Bäche, seichte Gewässer, Blumen, große Bäume. Welten behalten ihre Fassung, damit Bauwerke nicht überflutet werden.
export const FASSUNG = 4;

export function seedZahl(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}

function hash(s, x, y, z) {
  let h = s ^ Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(z, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
const zufall = (s, x, y, z) => hash(s, x, y, z) / 4294967296;

const stufe = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

class Rauschen {
  constructor(seed) {
    const p = new Uint8Array(512);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = hash(seed, i, 7, 13) % (i + 1); const t = p[i]; p[i] = p[j]; p[j] = t; }
    for (let i = 0; i < 256; i++) p[256 + i] = p[i];
    this.p = p;
  }
  z2(x, y) {
    const p = this.p, xf = Math.floor(x), yf = Math.floor(y), X = xf & 255, Y = yf & 255;
    x -= xf; y -= yf;
    const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10);
    const A = p[X] + Y, B = p[X + 1] + Y;
    return mix(mix(g2(p[A], x, y), g2(p[B], x - 1, y), u), mix(g2(p[A + 1], x, y - 1), g2(p[B + 1], x - 1, y - 1), u), v);
  }
  z3(x, y, z) {
    const p = this.p, xf = Math.floor(x), yf = Math.floor(y), zf = Math.floor(z), X = xf & 255, Y = yf & 255, Z = zf & 255;
    x -= xf; y -= yf; z -= zf;
    const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
    const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
    return mix(
      mix(mix(g3(p[AA], x, y, z), g3(p[BA], x - 1, y, z), u), mix(g3(p[AB], x, y - 1, z), g3(p[BB], x - 1, y - 1, z), u), v),
      mix(mix(g3(p[AA + 1], x, y, z - 1), g3(p[BA + 1], x - 1, y, z - 1), u), mix(g3(p[AB + 1], x, y - 1, z - 1), g3(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  }
}
const GX = new Float64Array(16), GY = new Float64Array(16);
for (let i = 0; i < 16; i++) { GX[i] = Math.cos(i * Math.PI / 8) * 1.5; GY[i] = Math.sin(i * Math.PI / 8) * 1.5; }
function g2(h, x, y) { h &= 15; return GX[h] * x + GY[h] * y; }
function g3(h, x, y, z) {
  h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
}

// Gesteinsnester: Block, tiefste und höchste Mitte, Häufigkeit je Chunk (jeder Eintrag höchstens einmal)
const NESTER = [D.GRANIT, 14, 58, 0.9, D.GRANIT, 40, 108, 0.7, D.DIORIT, 14, 58, 0.9, D.DIORIT, 40, 108, 0.7, D.ANDESIT, 14, 58, 0.9, D.ANDESIT, 40, 108, 0.7,
  D.TUFFSTEIN, 4, 20, 0.9, D.BASALT, 6, 44, 0.45, D.BASALT, 50, 104, 0.2];
const R = 4;               // Rand um den Chunk, für Hang, Höhlenschutz und Bäume
const W = 16 + 2 * R;

export class Generator {
  constructor(seed, fassung = FASSUNG) {
    this.seed = seed >>> 0; this.neu = fassung >= 2; this.bunt = fassung >= 3; this.weit = fassung >= 4;
    this.n = [];
    for (let i = 0; i < 28; i++) this.n.push(new Rauschen(hash(this.seed, i, 101, 57)));
    this.h = 0; this.biom = 0; this.temp = 0; this.berg = 0; this.fluss = 1; this.bach = false; this.alp = 0; this.eis = 0;       // Ergebnis von spalte()
    this.hh = new Int16Array(W * W);
    this.bb = new Uint8Array(W * W); this.ff = new Uint8Array(W * W);   // Biom; 1 = Flussbett
    this.pilze = new Int32Array(9 * 5); this.pilzZahl = 0;          // x, Boden, z, Stielhöhe, Block
    this.tt = new Float32Array(W * W); this.ee = new Int16Array(W * W);   // Temperatur; Felsgrund unter dem Gletscher
    this.grosse = []; this.o = [0, 0, 0]; this.nass = false; this.oben = this.weit ? 188 : 126; this.lagen = this.weit ? D.CH / 4 + 1 : 33;
    this.g1 = new Float32Array(25 * this.lagen); this.g2 = new Float32Array(25 * this.lagen); this.g3 = new Float32Array(25 * this.lagen); this.g4 = new Float32Array(25 * this.lagen);
  }

  // Höhe (oberster fester Block) und Biom einer Spalte
  spalte(x, z) {
    if (this.weit) return this.spalte4(x, z);
    const n = this.n;
    const berg = stufe(0.12, 0.5, n[0].z2(x / 620, z / 620) + 0.12 * n[1].z2(x / 150, z / 150));
    let h = 54 + 5 * n[1].z2(x / 170, z / 170) + 3.2 * n[2].z2(x / 62, z / 62) + 1.1 * n[2].z2(x / 21 + 40, z / 21);
    if (berg > 0) {
      const a = 1 - Math.abs(n[3].z2(x / 190, z / 190)) * 1.7;
      const b = 1 - Math.abs(n[4].z2(x / 74, z / 74)) * 1.7;
      const grat = a * a * 0.72 + b * a * 0.34 + 0.06 * n[2].z2(x / 17, z / 17);
      h += berg * (8 + 52 * Math.max(0, grat));
    }
    // Flüsse: schmale Bänder um die Nulllinie, in den Bergen als Tal
    const wx = 26 * n[5].z2(x / 110, z / 110), wz = 26 * n[5].z2(x / 110 + 70, z / 110 + 30);
    const fluss = Math.abs(n[6].z2((x + wx) / 480, (z + wz) / 480));
    const tal = 0.09 + 0.13 * berg;
    if (fluss < tal) h = mix(Math.min(h, 41.5), h, stufe(0.012, tal, fluss));
    // Seen
    const see = stufe(0.36, 0.56, n[7].z2(x / 230, z / 230)) * (1 - berg);
    if (see > 0) h = mix(h, 36 + 2 * n[2].z2(x / 30, z / 30), see);
    let gross = 0;
    if (this.neu) {                                  // Seenlandschaft: weite Becken mit einzelnen Inseln
      gross = stufe(0.31, 0.5, n[12].z2(x / 430, z / 430) + 0.1 * n[12].z2(x / 85 + 60, z / 85)) * (1 - berg);
      if (gross > 0) h = mix(h, 35.5 + 3 * n[2].z2(x / 34 + 80, z / 34) + 17 * stufe(0.42, 0.72, n[12].z2(x / 52 + 20, z / 52 + 20)), gross);
    }
    let moor = 0;
    if (this.bunt) {                                 // Moor: flaches, nasses Land mit vielen kleinen Tümpeln
      const t = n[8].z2(x / 760, z / 760) + 0.1 * n[8].z2(x / 170 + 9, z / 170);
      moor = stufe(0.24, 0.38, n[14].z2(x / 340, z / 340) + 0.08 * n[14].z2(x / 70 + 30, z / 70)) * (1 - berg) * (1 - gross) * stufe(-0.24, -0.16, t) * (1 - stufe(0.14, 0.22, t));
      if (moor > 0) h = mix(h, 46.3 + 2.6 * n[14].z2(x / 15 + 9, z / 15) + 1.2 * n[2].z2(x / 48 + 11, z / 48), moor);
    }
    h = Math.round(h);
    h = h < 30 ? 30 : h > 118 ? 118 : h;

    const streu = 0.02 * n[2].z2(x / 9, z / 9);
    const temp = n[8].z2(x / 760, z / 760) + 0.1 * n[8].z2(x / 170 + 9, z / 170) + streu - Math.max(0, h - 68) * 0.0125;
    const feucht = n[9].z2(x / 420, z / 420) + 0.22 * n[9].z2(x / 100 + 5, z / 100) + streu;
    this.h = h; this.temp = temp; this.berg = berg; this.fluss = fluss;
    this.biom = moor > 0.5 ? MOOR : temp < -0.27 ? SCHNEEGEBIET : gross > 0.3 || (this.neu && see > 0.35) ? SEE : berg > 0.3 && h > 62 ? BERGE : temp > 0.17 && feucht < 0.12 ? WUESTE : feucht > 0.02 ? WALD : WIESE;
    return h;
  }

  // Fassung 4: weite offene Landschaften, dazwischen Wälder, Berge und Alpen
  spalte4(x, z) {
    const n = this.n, streu = 0.02 * n[2].z2(x / 9, z / 9);
    const klima = n[8].z2(x / 900, z / 900) + 0.1 * n[8].z2(x / 170 + 9, z / 170) + streu, feucht = n[9].z2(x / 520, z / 520) + 0.2 * n[9].z2(x / 110 + 5, z / 110) + streu;
    const alp = stufe(0.23, 0.41, n[16].z2(x / 950, z / 950) + 0.09 * n[16].z2(x / 190 + 7, z / 190));
    const berg = stufe(0.16, 0.5, n[0].z2(x / 620, z / 620) + 0.12 * n[1].z2(x / 150, z / 150)) * (1 - alp);
    const wald = stufe(0.0, 0.1, feucht), huegel = stufe(-0.05, 0.16, n[17].z2(x / 640, z / 640)), sanft = huegel * (1 - wald);
    let h = 53.6 + 3 * n[1].z2(x / 210, z / 210) + (1 + 2.4 * wald) * n[2].z2(x / 62, z / 62) + (0.4 + 0.7 * wald) * n[2].z2(x / 21 + 40, z / 21), grund = 0;
    if (sanft > 0) h += sanft * (6 + 13 * n[17].z2(x / 92 + 30, z / 92) + 4.5 * n[2].z2(x / 41 + 70, z / 41));
    if (berg > 0) {
      const a = 1 - Math.abs(n[3].z2(x / 190, z / 190)) * 1.7, b = 1 - Math.abs(n[4].z2(x / 74, z / 74)) * 1.7;
      h += berg * (7 + 50 * Math.max(0, a * a * 0.72 + b * a * 0.34 + 0.06 * n[2].z2(x / 17, z / 17)));
    }
    let gletscher = 0;
    if (alp > 0) {                                   // Alpen: spitze Grate, dazwischen tiefe Täler
      const a = Math.max(0, 1 - Math.abs(n[3].z2(x / 250, z / 250)) * 1.75), b = Math.max(0, 1 - Math.abs(n[4].z2(x / 98, z / 98)) * 1.7), c = Math.max(0, 1 - Math.abs(n[18].z2(x / 43, z / 43)) * 1.6);
      h = mix(h, 68 + 122 * Math.pow(a * (0.36 + 0.42 * b + 0.26 * b * c), 1.55) + 3 * n[2].z2(x / 17, z / 17), alp);
      grund = h; gletscher = stufe(0.02, 0.2, n[19].z2(x / 330, z / 330)) * stufe(0.7, 0.98, alp);
      if (gletscher > 0) h = Math.max(h, mix(64, 101 + 17 * n[19].z2(x / 170 + 50, z / 170) + 1.6 * n[2].z2(x / 26 + 5, z / 26), gletscher));   // Eis füllt die Täler auf
    }
    const wx = 26 * n[5].z2(x / 110, z / 110), wz = 26 * n[5].z2(x / 110 + 70, z / 110 + 30), hoch = Math.max(berg, alp), nieder = 1 - hoch;
    const fluss = Math.abs(n[6].z2((x + wx) / 480, (z + wz) / 480)), tal = 0.09 + 0.13 * hoch;
    if (fluss < tal) { const t = stufe(0.012, tal, fluss); h = mix(Math.min(h, 41.5), h, t); grund = mix(Math.min(grund, 41.5), grund, t); }
    const see = stufe(0.4, 0.58, n[7].z2(x / 230, z / 230)) * nieder;
    if (see > 0) h = mix(h, 36 + 2 * n[2].z2(x / 30, z / 30), see);
    const gross = stufe(0.35, 0.52, n[12].z2(x / 430, z / 430) + 0.1 * n[12].z2(x / 85 + 60, z / 85)) * nieder;
    if (gross > 0) h = mix(h, 35.5 + 3 * n[2].z2(x / 34 + 80, z / 34) + 17 * stufe(0.42, 0.72, n[12].z2(x / 52 + 20, z / 52 + 20)), gross);
    const moor = stufe(0.26, 0.4, n[14].z2(x / 340, z / 340) + 0.08 * n[14].z2(x / 70 + 30, z / 70)) * nieder * (1 - gross) * stufe(-0.24, -0.16, klima) * (1 - stufe(0.14, 0.22, klima));
    if (moor > 0) h = mix(h, 46.3 + 2.6 * n[14].z2(x / 15 + 9, z / 15) + 1.2 * n[2].z2(x / 48 + 11, z / 48), moor);
    // Seichte Gewässer: ein bis zwei Blöcke tief, mit flachen Ufern
    const seicht = stufe(0.3, 0.42, n[20].z2(x / 130, z / 130) + 0.06 * n[20].z2(x / 24 + 9, z / 24)) * nieder * (1 - gross) * (1 - see) * (1 - moor) * stufe(0.03, 0.06, fluss);
    if (seicht > 0) h = mix(h, 44.9 + 1.2 * n[20].z2(x / 17 + 40, z / 17), seicht);
    // Bäche: schmale Rinnen, enden dort, wo das Land ansteigt
    const bach = Math.abs(n[21].z2((x + wx * 0.8) / 175, (z + wz * 0.8) / 175)), rinne = (1 - stufe(0.013, 0.085, bach)) * nieder * (1 - gross) * (1 - see) * (1 - moor) * (1 - stufe(58, 66, h));
    if (rinne > 0 && h > 44) h = mix(h, 43.8, rinne);
    h = Math.round(h); h = h < 30 ? 30 : h > 186 ? 186 : h;
    const temp = klima - (alp > 0 ? 0 : Math.max(0, h - 68) * 0.0125);
    this.h = h; this.temp = temp; this.berg = berg; this.fluss = fluss; this.alp = alp; this.eis = Math.min(h, Math.round(grund)); this.bach = rinne > 0.8 && h < D.MEER;
    this.biom = moor > 0.5 ? MOOR : alp > 0.5 ? (gletscher > 0.3 && h - this.eis > 1 ? GLETSCHER : ALPEN) : temp < -0.36 ? SCHNEEGEBIET : gross > 0.3 || see > 0.35 ? SEE : seicht > 0.5 ? SEICHT : berg > 0.3 && h > 62 ? BERGE : temp > 0.27 && feucht < 0.1 ? WUESTE
      : alp > 0.02 || (feucht > 0.04 && n[22].z2(x / 460, z / 460) - klima * 0.6 > 0.03) ? FICHTENWALD : feucht > 0.04 ? WALD : huegel > 0.5 ? HUEGEL : WEITE;
    return h;
  }
  // Oberfläche der Biome ab Fassung 4; schreibt this.o = [oben, unten, Dicke]
  decke4(biom, h, hang, fleck, flur, wx, wz, bach) {
    const o = this.o;
    o[1] = D.ERDE; o[2] = 4;
    if (biom === GLETSCHER) { o[0] = fleck > -0.05 ? D.SCHNEE : flur > 0 ? D.PACKEIS : D.EIS; o[1] = D.PACKEIS; return; }
    if (h < D.MEER) { o[0] = o[1] = this.grund(wx, wz, h, bach, fleck, flur); o[2] = 3; return; }
    if (h <= MEERRAND && biom !== SEICHT && !bach && this.nass) { o[0] = o[1] = D.SAND; o[2] = 3; return; }
    if (biom === ALPEN) {
      const schnee = 116 + fleck * 22 + flur * 8;
      if (h > schnee) { if (hang > 9) o[0] = o[1] = D.STEIN; else { o[0] = flur > 0.36 && hang < 5 ? D.EIS : D.SCHNEE; o[1] = hang > 5 ? D.STEIN : D.SCHNEE; o[2] = 3; } }
      else if (hang > 4 || h > schnee - 14) { o[0] = o[1] = fleck > 0.34 && hang < 8 ? D.KIES : D.STEIN; }
      else o[0] = flur < -0.36 ? D.GROBE_ERDE : D.GRAS;
      return;
    }
    if (biom === FICHTENWALD) { o[0] = hang > 5 ? D.STEIN : flur > 0.24 ? D.MOOSBLOCK : flur < -0.02 ? D.PODSOL : D.GRAS; return; }
    if (biom === HUEGEL && hang > 5) { o[0] = o[1] = D.STEIN; return; }
    o[0] = biom === HUEGEL && flur > 0.5 ? D.GROBE_ERDE : D.GRAS;
  }

  chunk(cx, cz, out) {
    const ox = cx * 16, oz = cz * 16, n = this.n, s = this.seed, hh = this.hh, bb = this.bb, tt = this.tt;
    out.fill(0);
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
      const i = z * W + x;
      hh[i] = this.spalte(ox + x - R, oz + z - R); bb[i] = this.biom; this.ff[i] = this.fluss < 0.045 ? 1 : 0; tt[i] = this.temp; this.ee[i] = this.eis; if (this.weit && this.bach) this.ff[i] |= 2;
    }
    if (this.weit) this.grosseSuchen(cx, cz);
    // Höhlenrauschen im groben Gitter
    for (let gy = 0; gy < this.lagen; gy++) for (let gz = 0; gz < 5; gz++) for (let gx = 0; gx < 5; gx++) {
      const i = gy * 25 + gz * 5 + gx, x = ox + gx * 4, y = gy * 4, z = oz + gz * 4;
      this.g1[i] = n[10].z3(x / 46, y / 30, z / 46);
      this.g2[i] = n[11].z3(x / 46, y / 30, z / 46);
      this.g3[i] = n[10].z3(x / 78 + 50, y / 34, z / 78 + 50);
      if (this.neu) this.g4[i] = n[13].z3(x / 58, y / 34, z / 58) + 0.12 * n[13].z3(x / 17 + 40, y / 15, z / 17);
    }
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const i = (z + R) * W + x + R, h = hh[i], biom = bb[i], wx = ox + x, wz = oz + z, col = z << 4 | x;
      const hang = Math.max(Math.abs(hh[i - 1] - hh[i + 1]), Math.abs(hh[i - W] - hh[i + W]));
      let tief = h;
      for (let dz = -3; dz <= 3; dz += 3) for (let dx = -3; dx <= 3; dx += 3) { const q = hh[i + dz * W + dx]; if (q < tief) tief = q; }
      const fleck = n[2].z2(wx / 13 + 200, wz / 13), oeffnung = n[1].z2(wx / 44 + 300, wz / 44);
      // Oberfläche
      const flur = n[4].z2(wx / 19 + 70, wz / 19), temp = tt[i];
      let oben, unten, dicke = 4, sockel = 0;
      const eigen = this.weit && (biom >= WEITE || (this.ff[i] & 2 && biom !== MOOR && biom !== WUESTE && biom !== SCHNEEGEBIET)), eisgrund = biom === GLETSCHER ? this.ee[i] : 999;
      if (eigen) { this.nass = tief < D.MEER && !(this.ff[i] & 2); this.decke4(biom, h, hang, fleck, flur, wx, wz, (this.ff[i] & 2) !== 0); oben = this.o[0]; unten = this.o[1]; dicke = this.o[2]; }
      else if (biom === MOOR) {
        if (h < D.MEER) { oben = unten = fleck > 0.12 ? D.TORF : D.SCHLAMM; dicke = 3; }
        else { oben = fleck > 0.2 ? D.TORF : h === D.MEER && fleck < -0.1 ? D.SCHLAMM : flur > 0.26 ? D.MOOSBLOCK : D.GRAS; unten = fleck > 0 ? D.TORF : D.ERDE; }
      } else if (biom === WALD && h >= D.MEER - 2 && h <= MEERRAND && n[9].z2(wx / 70 + 33, wz / 70) > 0.08) { oben = unten = D.SCHLAMM; dicke = 3; }
      else if (h <= MEERRAND) {
        oben = unten = h < MEERRAND - 1 ? (fleck > 0.28 ? D.LEHM : fleck < -0.3 ? D.KIES : D.SAND) : (biom === SCHNEEGEBIET ? D.KIES : D.SAND);
        dicke = 3;
        if (this.bunt && h < MEERRAND - 1 && biom !== SCHNEEGEBIET) oben = this.grund(wx, wz, h, (this.ff[i] & 1) === 1, fleck, flur);
      } else if (biom === WUESTE) { oben = unten = D.SAND; dicke = 5; sockel = 5; }
      else if (biom === SCHNEEGEBIET) {
        if (hang > 4) { oben = unten = D.STEIN; } else { oben = D.SCHNEE; unten = h > 80 ? D.STEIN : D.ERDE; }
      } else if (biom === BERGE && (hang > 3 || h > 80 + fleck * 16)) { oben = unten = fleck > 0.42 ? D.KIES : D.STEIN; }
      else {
        unten = D.ERDE;
        oben = biom === WALD && flur > 0.3 ? D.MOOSBLOCK
          : flur < -0.22 && (biom === BERGE || (biom === WALD && temp < 0.02)) ? D.PODSOL
            : (biom === WIESE && flur > (temp > 0.1 ? 0.2 : 0.46)) || (biom === BERGE && flur > 0.36) ? D.GROBE_ERDE : D.GRAS;
      }
      const schiefer = 16 + fleck * 7;

      const fx = x >> 2, fz = z >> 2, tx = (x & 3) / 4, tz = (z & 3) / 4;
      for (let y = 0; y <= h; y++) {
        let b;
        if (y === 0 || (y < 3 && zufall(s, wx, y, wz) < 0.5)) b = D.KERNFELS;
        else {
          b = y === h ? oben : y > h - dicke ? unten : y > h - dicke - sockel ? D.SANDSTEIN : D.STEIN;
          if (y > eisgrund && y <= h - 2) b = (y * 7 + (fleck * 40 | 0)) % 9 < 2 ? D.EIS : D.PACKEIS;
          if (b === D.STEIN && y < 24 && y + zufall(s, wx, y + 200, wz) * 2 < schiefer) b = D.TIEFENSCHIEFER;
          // Höhlen: Abstand zu Gewässern halten, an die Oberfläche nur an Öffnungen
          const frei = eisgrund < 999 ? eisgrund - 3 : oeffnung > 0.34 ? h : h - 6;
          if (y <= frei && (y > D.MEER + 1 ? true : y < tief - 4)) {
            const gi = (y >> 2) * 25 + fz * 5 + fx, ty = (y & 3) / 4;
            const a = tri(this.g1, gi, tx, ty, tz), c = tri(this.g2, gi, tx, ty, tz);
            const d = y < 40 ? tri(this.g3, gi, tx, ty, tz) : 0;
            if (a * a + c * c < 0.0075 || d > 0.52) b = D.LUFT;
            // große Hallen: nach unten und zur Oberfläche hin enger
            else if (this.neu && y > 4 && y < h - 8) { const rand = Math.min(y - 4, h - 8 - y); if (tri(this.g4, gi, tx, ty, tz) > 0.34 + (rand < 8 ? (8 - rand) * 0.05 : 0)) b = D.LUFT; }
          }
        }
        out[y << 8 | col] = b;
      }
      if (eisgrund < 999 && h - eisgrund > 4) {      // Gletscherspalten
        const riss = Math.abs(n[23].z2(wx / 33, wz / 21)); if (riss < 0.035) for (let y = h, t = Math.max(eisgrund + 1, h - Math.round(11 * (1 - riss / 0.035)) - 1); y > t; y--) out[y << 8 | col] = D.LUFT;
      }
      for (let y = h + 1; y <= D.MEER; y++) out[y << 8 | col] = D.WASSER;
      if (h < D.MEER && biom === SCHNEEGEBIET) {
        if (flur > 0.12) for (let y = D.MEER; y > h && y > D.MEER - 3; y--) out[y << 8 | col] = D.PACKEIS;
        else out[D.MEER << 8 | col] = D.EIS;
      }
      // freigelegte Erde unter offenem Himmel begrünen
      if (oben === D.GRAS && out[h << 8 | col] === D.LUFT) {
        let y = h; while (y > D.MEER && out[y << 8 | col] === D.LUFT) y--;
        if (out[y << 8 | col] === D.ERDE) out[y << 8 | col] = D.GRAS;
      }
    }
    this.gestein(cx, cz, out);
    // Erzadern und Kieslinsen
    this.adern(cx, cz, out, D.KIES, 3, 26, 6, 70, 1);
    this.adern(cx, cz, out, D.KOHLEERZ, 15, 11, 5, 104, 2);
    if (this.weit && this.bb[(8 + R) * W + 8 + R] >= ALPEN && this.bb[(8 + R) * W + 8 + R] <= GLETSCHER) { this.adern(cx, cz, out, D.KOHLEERZ, 34, 13, 50, 184, 7); this.adern(cx, cz, out, D.EISENERZ, 6, 7, 60, 120, 8); }   // Alpen: viel Kohle bis in die Gipfel
    this.adern(cx, cz, out, D.KUPFERERZ, 9, 8, 5, 76, 3);
    this.adern(cx, cz, out, D.EISENERZ, 10, 7, 4, 62, 4);
    this.adern(cx, cz, out, D.GOLDERZ, 4, 6, 3, 32, 5);
    this.adern(cx, cz, out, D.KRISTALLERZ, 3, 4, 3, 18, 6);
    this.pilzeSuchen(cx, cz);
    this.baeume(ox, oz, out);
    for (let i = 0; i < this.pilzZahl; i++) this.riesenpilz(out, ox, oz, i * 5);
    this.fruechte(cx, cz, out);
    if (this.bunt) { this.moosfels(cx, cz, out); this.pflanzen(ox, oz, out); }
  }

  // Seltene große Bäume: höchstens einer je 34x34 Blöcke, mit Ästen und mehreren Kronen
  grosseSuchen(cx, cz) {
    const Z = 34, s = this.seed ^ 0x5d2e81b3, ox = cx * 16, oz = cz * 16, l = this.grosse; l.length = 0;
    for (let zz = Math.floor((oz - 10) / Z); zz <= Math.floor((oz + 25) / Z); zz++) for (let zx = Math.floor((ox - 10) / Z); zx <= Math.floor((ox + 25) / Z); zx++) {
      if (zufall(s, zx, 1, zz) > 0.62) continue;
      const x = zx * Z + 9 + hash(s, zx, 2, zz) % 16, z = zz * Z + 9 + hash(s, zx, 3, zz) % 16;
      if (x < ox - 9 || x > ox + 24 || z < oz - 9 || z > oz + 24) continue;
      const h = this.spalte4(x, z), biom = this.biom; if (h <= MEERRAND + 1 || h > 96 || (biom !== WALD && biom !== FICHTENWALD && biom !== WEITE && biom !== HUEGEL)) continue;
      if ((biom === WEITE || biom === HUEGEL) && zufall(s, zx, 4, zz) > 0.35) continue;
      if (this.n[1].z2(x / 44 + 300, z / 44) > 0.3) continue;
      let flach = true; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (Math.abs(this.spalte4(x + a, z + b) - h) > 2) flach = false;
      if (flach) l.push({ x, z, h, biom, r: hash(s, zx, 5, zz) });
    }
  }
  grosserBaum(out, ox, oz, g) {
    const x = g.x - ox, z = g.z - oz, y = g.h, r = g.r, S = (a, b, c, was) => this.setze(out, a, b, c, was, true);
    for (let i = 0; i < 4; i++) for (let j = -2; j <= 0; j++) { const a = x + (i & 1), b = z + (i >> 1); if (a >= 0 && b >= 0 && a < 16 && b < 16 && !D.FEST[out[y + j << 8 | b << 4 | a]] && j > -2) out[y + j << 8 | b << 4 | a] = g.biom === FICHTENWALD ? D.FICHTENSTAMM : D.EICHENSTAMM; }
    if (g.biom === FICHTENWALD) {                   // alte Fichte: dicker Stamm, weit ausladende Etagen
      const hoehe = 21 + r % 6;
      for (let i = hoehe + 2; i >= 7; i--) {
        const k = hoehe + 2 - i, w = k < 2 ? 0.8 : Math.min(6.2, 1 + k * 0.3) * (k % 3 === 2 ? 0.62 : 1);
        for (let dz = -7; dz <= 7; dz++) for (let dx = -7; dx <= 7; dx++) { const d = Math.hypot(dx - 0.5, dz - 0.5); if (d > w + 0.2 || (d > w - 0.9 && (hash(r, dx, i, dz) & 3) === 0)) continue; this.setze(out, x + dx, y + i - (d > 3.4 ? 1 : 0), z + dz, D.FICHTENNADELN, false); }
      }
      for (let i = 1; i < hoehe; i++) for (let q = 0; q < (i > hoehe - 5 ? 1 : 4); q++) S(x + (q & 1), y + i, z + (q >> 1), D.FICHTENSTAMM);
      return;
    }
    const stamm = 7 + r % 3, aeste = 5 + (r >> 4) % 3, laub = D.EICHENLAUB, kugel = (mx, my, mz, rr) => {
      for (let dy = -3; dy <= 3; dy++) for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) { const d = (dx * dx + dz * dz) / (rr * rr) + dy * dy / (rr * rr * 0.5); if (d <= 1.05 && !(d > 0.72 && (hash(r, mx - x + dx, my + dy, mz - z + dz) & 3) === 0)) this.setze(out, mx + dx, my + dy, mz + dz, laub, false); }
    };
    kugel(x, y + stamm + 4, z, 3.9);
    for (let i = 0; i < 4; i++) { const a = [[-1, 0], [2, 1], [0, 2], [1, -1]][i]; if (hash(r, i, 3, 1) & 1) S(x + a[0], y + 1, z + a[1], D.EICHENSTAMM); }   // Wurzelansätze
    for (let k = 0; k < aeste; k++) {
      const w = (k + (hash(r, k, 1, 0) % 100) / 160) / aeste * 6.283, lang = 4 + hash(r, k, 2, 0) % 2, ab = y + stamm - 3 + hash(r, k, 3, 0) % 4, steig = 0.5 + (hash(r, k, 4, 0) % 50) / 100;
      for (let t = 0; t <= lang; t += 0.5) S(Math.round(x + 0.5 + Math.cos(w) * t), Math.round(ab + t * steig), Math.round(z + 0.5 + Math.sin(w) * t), D.EICHENSTAMM);
      kugel(Math.round(x + 0.5 + Math.cos(w) * lang), Math.round(ab + lang * steig) + 1, Math.round(z + 0.5 + Math.sin(w) * lang), 2.7 + (hash(r, k, 5, 0) % 8) / 10);
    }
    for (let i = 1; i <= stamm + 3; i++) for (let q = 0; q < (i > stamm ? 1 : 4); q++) S(x + (q & 1), y + i, z + (q >> 1), D.EICHENSTAMM);
    if (zufall(r, 1, 9, 1) < 0.04) S(x - 1, y + 4, z, D.BIENENSTOCK);
  }

  // Grund von Flüssen und Seen: Flecken verschiedener Böden, dazwischen einzelne Algensteine
  grund(x, z, h, fluss, fleck, flur) {
    const s = this.seed ^ 0x4b1d09a7, w = zufall(s, x, 1, z);
    if (w < 0.012 + 0.05 * stufe(0.15, 0.4, flur)) return D.ALGENSTEIN;
    if (fluss) return fleck > 0.2 ? (flur > 0 ? D.LEHM : D.KIES) : fleck > -0.24 ? D.FLUSSKIESEL : w < 0.5 ? D.KIES : D.SAND;
    if (h < 41 && fleck > -0.1) return flur > 0.24 ? D.SCHLAMM : D.DUNKLER_SAND;
    return fleck > 0.3 ? D.LEHM : fleck < -0.36 ? D.FLUSSKIESEL : flur < -0.24 ? D.DUNKLER_SAND : D.SAND;
  }

  // Bemooste Felsbrocken in Wald und Moor
  moosfels(cx, cz, out) {
    const s = this.seed ^ 0x7a31c5e9; if (zufall(s, cx, 1, cz) > 0.07) return;
    const mx = 3 + hash(s, cx, 2, cz) % 10, mz = 3 + hash(s, cx, 3, cz) % 10, i = (mz + R) * W + mx + R, biom = this.bb[i], h = this.hh[i];
    if ((biom !== WALD && biom !== MOOR && biom !== FICHTENWALD) || h < D.MEER || h > 84 || !D.ERDIG[out[h << 8 | mz << 4 | mx]]) return;
    const r = 1.2 + zufall(s, cx, 4, cz) * 1.1;
    for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) {
      if (x * x + z * z + y * y * 1.5 > r * r - zufall(s, cx * 16 + x, y, cz * 16 + z) * 0.9) continue;
      const idx = h + 1 + y << 8 | mz + z << 4 | mx + x, b = out[idx];
      if (b === D.LUFT || D.ERDIG[b]) out[idx] = zufall(s, cx * 16 + x, y + 40, cz * 16 + z) < 0.75 ? D.MOOS_BRUCHSTEIN : D.BRUCHSTEIN;
    }
  }

  // Gräser, Seegras, Seerosen und Moosteppiche; jede Spalte entscheidet für sich
  pflanzen(ox, oz, out) {
    const s = this.seed ^ 0x35d8f07b, n = this.n;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const i = (z + R) * W + x + R, h = this.hh[i], biom = this.bb[i], wx = ox + x, wz = oz + z, col = z << 4 | x, da = h + 1 << 8 | col, b = out[h << 8 | col], w = zufall(s, wx, 1, wz);
      if (h < D.MEER) {
        if (biom === SCHNEEGEBIET || !D.HALT[b] || out[da] !== D.WASSER) continue;
        const wiese = n[15].z2(wx / 14, wz / 14), tief = D.MEER - h;
        if (b !== D.ALGENSTEIN && w < 0.05 + 0.4 * stufe(0.1, 0.45, wiese)) {
          if (tief >= 3 && zufall(s, wx, 2, wz) < 0.45) { out[da] = D.SEEGRAS_HOCH; out[da + 256] = D.SEEGRAS_HOCH | D.OBEN; } else if (tief >= 2 || w < 0.05) out[da] = D.SEEGRAS_NIEDRIG;
        }
        if (biom === MOOR && zufall(s, wx, 3, wz) < 0.03 + 0.4 * stufe(0.05, 0.4, n[15].z2(wx / 9 + 60, wz / 9))) { const auf = D.MEER + 1 << 8 | col; if (out[auf] === D.LUFT) out[auf] = D.SEEROSE; }
        continue;
      }
      if (out[da] !== D.LUFT || !D.ERDIG[b]) continue;
      if ((b === D.MOOSBLOCK || b === D.PODSOL || b === D.TORF) && zufall(s, wx, 4, wz) < 0.07) { out[da] = D.MOOSTEPPICH; continue; }
      if (b !== D.GRAS && b !== D.MOOSBLOCK) continue;
      if (this.weit && this.blume(out, da, biom, h, wx, wz)) continue;
      const offen = biom === WEITE || biom === HUEGEL, dichte = offen ? 0.05 + 0.24 * stufe(0.05, 0.42, n[15].z2(wx / 17 + 120, wz / 17)) : (biom === WIESE ? 0.03 : 0.02) + (biom === MOOR ? 0.2 : biom === WIESE || biom === SEE ? 0.17 : 0.09) * stufe(0.12, 0.42, n[15].z2(wx / 17 + 120, wz / 17));
      if (biom === ALPEN && h > 104) continue;
      if (w < dichte) { if (h < 124 && zufall(s, wx, 2, wz) < 0.24 && out[da + 256] === D.LUFT) { out[da] = D.GRAS_HOCH; out[da + 256] = D.GRAS_HOCH | D.OBEN; } else out[da] = D.GRAS_NIEDRIG; }
    }
  }

  // Blumen in Gruppen derselben Art; Edelweiß und Enzian nur in den Alpen
  blume(out, da, biom, h, x, z) {
    const n = this.n, s = this.seed ^ 0x1e7ac5d9, arten = biom === WEITE || biom === HUEGEL ? WIESENBLUMEN : biom === WALD ? WALDBLUMEN : biom === ALPEN ? ALPENBLUMEN : biom === FICHTENWALD ? FICHTENBLUMEN : biom === MOOR || biom === SEICHT ? FEUCHTBLUMEN : null;
    if (!arten) return false;
    const dicht = stufe(0.12, 0.5, n[24].z2(x / 23, z / 23)) * (biom === ALPEN ? 0.2 : biom === FICHTENWALD ? 0.07 : 0.13) + (biom === ALPEN ? 0.012 : 0.003);
    if (zufall(s, x, 1, z) > dicht) return false;
    let k = Math.floor((n[25].z2(x / 46, z / 46) * 0.8 + 0.5) * arten.length); if (zufall(s, x, 2, z) < 0.25) k = hash(s, x, 3, z) % arten.length;
    out[da] = arten[Math.max(0, Math.min(arten.length - 1, k))]; return true;
  }

  // Gesteinsnester, nahtlos über Chunkgrenzen; Basalt umschließt einen Kern aus Kalzit
  gestein(cx, cz, out) {
    const s = this.seed ^ 0x2f6b1d35;
    for (let nz = cz - 1; nz <= cz + 1; nz++) for (let nx = cx - 1; nx <= cx + 1; nx++) for (let i = 0; i < NESTER.length; i += 4) {
      if (zufall(s, nx, i, nz) > NESTER[i + 3]) continue;
      const mx = (nx - cx) * 16 + hash(s, nx, i + 1, nz) % 16, mz = (nz - cz) * 16 + hash(s, nx, i + 2, nz) % 16;
      const my = NESTER[i + 1] + hash(s, nx, i + 3, nz) % (NESTER[i + 2] - NESTER[i + 1]), r = 3 + zufall(s, nx, i + 100, nz) * 2.6, art = NESTER[i];
      const x0 = Math.max(0, Math.ceil(mx - r)), x1 = Math.min(15, Math.floor(mx + r)), z0 = Math.max(0, Math.ceil(mz - r)), z1 = Math.min(15, Math.floor(mz + r));
      if (x0 > x1 || z0 > z1) continue;
      const y0 = Math.max(1, Math.ceil(my - r)), y1 = Math.floor(my + r), rr = r * r;
      for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const idx = y << 8 | z << 4 | x, b = out[idx];
        if (b !== D.STEIN && b !== D.TIEFENSCHIEFER) continue;
        const dx = x - mx, dy = y - my, dz = z - mz, d = (dx * dx + dy * dy * 1.3 + dz * dz) / rr + zufall(s, cx * 16 + x, y, cz * 16 + z) * 0.22;
        if (d < 1) out[idx] = art === D.BASALT && d < 0.42 ? D.KALZIT : art;
      }
    }
  }

  // Riesenpilze: höchstens einer je 16x16 Blöcke, nur in feuchtem Wald
  pilzeSuchen(cx, cz) {
    const s = this.seed ^ 0x6e2a90c7, p = this.pilze, n = this.n;
    this.pilzZahl = 0;
    for (let nz = cz - 1; nz <= cz + 1; nz++) for (let nx = cx - 1; nx <= cx + 1; nx++) {
      if (zufall(s, nx, 1, nz) > 0.2) continue;
      const x = nx * 16 + hash(s, nx, 2, nz) % 16, z = nz * 16 + hash(s, nx, 3, nz) % 16;
      if (n[1].z2(x / 44 + 300, z / 44) > 0.3) continue;
      const h = this.spalte(x, z);
      if ((this.biom !== WALD && this.biom !== FICHTENWALD) || h <= MEERRAND || h > 80 || n[9].z2(x / 420, z / 420) < 0.12) continue;
      const i = this.pilzZahl++ * 5;
      p[i] = x; p[i + 1] = h + 1; p[i + 2] = z; p[i + 3] = 5 + hash(s, nx, 4, nz) % 2; p[i + 4] = hash(s, nx, 5, nz) & 1 ? D.PILZ_ROT : D.PILZ_BRAUN;
    }
  }
  riesenpilz(out, ox, oz, i) {
    const p = this.pilze, x = p[i] - ox, y = p[i + 1], z = p[i + 2] - oz, hoehe = p[i + 3], art = p[i + 4];
    if (x < -3 || x > 18 || z < -3 || z > 18) return;
    for (let j = 0; j < hoehe; j++) this.setze(out, x, y + j, z, art | D.STIEL, true);
    const o = y + hoehe;
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
      const a = Math.abs(dx), b = Math.abs(dz), m = Math.max(a, b);
      if (art === D.PILZ_BRAUN) { if (a + b < 6) this.setze(out, x + dx, o, z + dz, art, true); }       // flacher Hut
      else if (m < 2) this.setze(out, x + dx, o, z + dz, art, true);                                     // gewölbter Hut
      else if (m === 2 && a + b < 4) for (let j = 1; j < 4; j++) this.setze(out, x + dx, o - j, z + dz, art, true);
    }
  }

  // Kürbisse auf Wiesen und im Wald, Melonen dort, wo es warm ist
  fruechte(cx, cz, out) {
    const s = this.seed ^ 0x19c5d3a1;
    if (zufall(s, cx, 1, cz) > 0.11) return;
    const mx = 3 + hash(s, cx, 2, cz) % 10, mz = 3 + hash(s, cx, 3, cz) % 10, i = (mz + R) * W + mx + R;
    if (this.bb[i] !== WIESE && this.bb[i] !== WALD && this.bb[i] !== WEITE && this.bb[i] !== HUEGEL) return;
    const art = this.tt[i] > 0.02 && hash(s, cx, 4, cz) % 3 ? D.MELONE : D.KUERBIS;
    for (let j = 0; j < 7; j++) {
      const x = mx - 3 + hash(s, cx, 10 + j, cz) % 7, z = mz - 3 + hash(s, cx, 30 + j, cz) % 7, h = this.hh[(z + R) * W + x + R], idx = h << 8 | z << 4 | x;
      if (h > MEERRAND && (out[idx] === D.GRAS || out[idx] === D.MOOSBLOCK || out[idx] === D.GROBE_ERDE) && out[idx + 256] === D.LUFT) out[idx + 256] = art;
    }
  }

  adern(cx, cz, out, art, anzahl, groesse, y0, y1, kanal) {
    const s = this.seed ^ Math.imul(kanal, 0x51ed270b);
    for (let i = 0; i < anzahl; i++) {
      let x = 2 + hash(s, cx, i * 4, cz) % 12, z = 2 + hash(s, cx, i * 4 + 1, cz) % 12, y = y0 + hash(s, cx, i * 4 + 2, cz) % (y1 - y0);
      let r = hash(s, cx, i * 4 + 3, cz);
      const m = groesse - (r % (groesse >> 1));
      for (let j = 0; j < m; j++) {
        const idx = y << 8 | z << 4 | x;
        if (D.GESTEIN[out[idx]]) out[idx] = art;
        r = Math.imul(r ^ (r >>> 13), 0x5bd1e995) >>> 0;
        const d = (r >>> 8) % 6;
        if (d === 0 && x < 15) x++; else if (d === 1 && x > 0) x--; else if (d === 2 && z < 15) z++;
        else if (d === 3 && z > 0) z--; else if (d === 4 && y < this.oben - 6) y++; else if (d === 5 && y > 3) y--;
      }
    }
  }

  baeume(ox, oz, out) {
    const Z = 5, s = this.seed ^ 0x3c6ef372, n = this.n;
    for (const g of this.grosse) this.grosserBaum(out, ox, oz, g);
    const zx0 = Math.floor((ox - 3) / Z), zx1 = Math.floor((ox + 18) / Z), zz0 = Math.floor((oz - 3) / Z), zz1 = Math.floor((oz + 18) / Z);
    for (let zz = zz0; zz <= zz1; zz++) for (let zx = zx0; zx <= zx1; zx++) {
      const x = zx * Z + hash(s, zx, 1, zz) % 4, z = zz * Z + hash(s, zx, 2, zz) % 4;
      const lx = x - ox, lz = z - oz;
      if (lx < -3 || lx > 18 || lz < -3 || lz > 18) continue;
      const i = (lz + R) * W + lx + R, h = this.hh[i], biom = this.bb[i], temp = this.tt[i];
      if ((biom === MOOR ? h < D.MEER : h <= MEERRAND) || h > (biom === ALPEN ? 108 : biom === FICHTENWALD ? 100 : 84) || biom === WUESTE || biom === GLETSCHER) continue;
      const hang = Math.max(Math.abs(this.hh[i - 1] - this.hh[i + 1]), Math.abs(this.hh[i - W] - this.hh[i + W]));
      if (hang > 3 || n[1].z2(x / 44 + 300, z / 44) > 0.3) continue;
      let frei = true;
      for (let p = 0; p < this.pilzZahl; p++) if (Math.abs(this.pilze[p * 5] - x) < 6 && Math.abs(this.pilze[p * 5 + 2] - z) < 6) frei = false;
      for (const g of this.grosse) if (Math.abs(g.x - x) < (g.biom === FICHTENWALD ? 5 : 7) && Math.abs(g.z - z) < (g.biom === FICHTENWALD ? 5 : 7)) frei = false;
      if (!frei) continue;
      const dichte = n[5].z2(x / 60 + 90, z / 60);
      const chance = biom === FICHTENWALD ? 0.74 + dichte * 0.5 : biom === WEITE ? 0.008 + Math.max(0, dichte - 0.42) * 0.3 : biom === HUEGEL ? 0.02 + Math.max(0, dichte - 0.32) * 0.5 : biom === ALPEN ? (h > 92 ? 0.05 : 0.2) + dichte * 0.3 : biom === SEICHT ? 0.1 : biom === WALD ? 0.62 + dichte * 0.5 : biom === WIESE ? 0.025 + Math.max(0, dichte - 0.3) * 0.4 : biom === BERGE ? 0.22 + dichte * 0.4 : biom === SEE || biom === MOOR ? 0.12 + dichte * 0.4 : 0.16 + dichte * 0.45;
      if (zufall(s, zx, 3, zz) > chance) continue;
      const r = hash(s, zx, 4, zz);
      const art = zufall(s, zx, 5, zz), ranken = this.bunt && zufall(s, zx, 6, zz) < (biom === MOOR ? 0.3 : biom === WALD ? 0.05 : 0);
      if (this.weit && zufall(s, zx, 7, zz) < 0.04) this.stock(out, lx, h + 2 + r % 2, lz, r);   // etwa jeder 25. Baum trägt einen Bienenstock
      if (biom === FICHTENWALD || biom === ALPEN) this.fichte(out, lx, h + 1, lz, r);
      else if (biom === SCHNEEGEBIET || biom === BERGE || (biom === WALD && temp + art * 0.12 < 0)) this.tanne(out, lx, h + 1, lz, r);
      else if (n[7].z2(x / 90 + 400, z / 90) + art * 0.5 > 0.32) this.laubbaum(out, lx, h + 1, lz, r, D.BIRKENSTAMM, D.BIRKENLAUB, 5 + r % 3, false);
      else this.laubbaum(out, lx, h + 1, lz, r, D.EICHENSTAMM, D.EICHENLAUB, 4 + r % 3, true, ranken);
    }
  }
  setze(out, x, y, z, b, stamm) {
    if (x < 0 || z < 0 || x > 15 || z > 15 || y > this.oben) return;
    const i = y << 8 | z << 4 | x, alt = out[i];
    if (alt === D.LUFT || (stamm && D.LAUB[alt])) out[i] = b;
  }
  laubbaum(out, x, y, z, r, stamm, laub, hoehe, breit, ranken) {
    const m = y + hoehe - 1;                     // Mitte der Krone
    const rx = breit ? 2.75 : 2.2, ry = breit ? 2.1 : 2.7;
    for (let dy = -2; dy <= 3; dy++) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
      if (kroneDa(r, dx, dy, dz, rx, ry)) this.setze(out, x + dx, m + dy, z + dz, laub, false);
    }
    if (ranken) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) for (let w = 0; w < 4; w++) {   // Lianen hängen außen an der Krone
      if ((hash(r, dx + 20, w, dz + 20) & 7) > 2) continue;
      const nx = dx + (w === 1 ? -1 : w === 3 ? 1 : 0), nz = dz + (w === 0 ? -1 : w === 2 ? 1 : 0);
      let y0 = -9; for (let dy = 1; dy >= -2; dy--) if (!kroneDa(r, dx, dy, dz, rx, ry) && kroneDa(r, nx, dy, nz, rx, ry)) { y0 = dy; break; }
      if (y0 === -9 || (dx === 0 && dz === 0)) continue;
      for (let j = 0, l = 2 + (hash(r, dx, w + 9, dz) & 3); j < l; j++) {
        if (y0 - j < 1 && kroneDa(r, dx, y0 - j, dz, rx, ry)) break;
        const lx = x + dx, ly = m + y0 - j, lz = z + dz; if (lx < 0 || lz < 0 || lx > 15 || lz > 15) break;
        if (out[ly << 8 | lz << 4 | lx] !== D.LUFT) break;
        out[ly << 8 | lz << 4 | lx] = D.LIANE | w << 6;
      }
    }
    for (let i = 0; i < hoehe; i++) this.setze(out, x, y + i, z, stamm, true);
  }
  tanne(out, x, y, z, r) {
    const hoehe = 7 + r % 5;
    let weite = 0;
    for (let i = hoehe + 1; i >= 2; i--) {       // von der Spitze nach unten, Etagen
      const k = hoehe + 1 - i;
      weite = k === 0 ? 0 : k < 3 ? 1 : k % 2 === 1 ? (k > 6 ? 3 : 2) : (k > 6 ? 2 : 1);
      for (let dz = -weite; dz <= weite; dz++) for (let dx = -weite; dx <= weite; dx++) {
        if (weite > 0 && dx * dx + dz * dz > weite * weite + (weite > 1 ? 1 : 0)) continue;
        this.setze(out, x + dx, y + i, z + dz, D.TANNENNADELN, false);
      }
    }
    for (let i = 0; i < hoehe; i++) this.setze(out, x, y + i, z, D.TANNENSTAMM, true);
  }

  fichte(out, x, y, z, r) {                         // schlanker Kegel aus Astetagen, unten ein Stück kahler Stamm
    const hoehe = 12 + r % 8, kahl = 3 + (r >> 5) % 3, lang = hoehe + 1 - kahl;
    for (let i = hoehe + 1; i >= kahl; i--) {
      const k = hoehe + 1 - i, stufe = k % 3, breit = 0.9 + k / lang * 2.7, weite = k < 2 ? 0 : k === 2 ? 1 : Math.max(1, breit - (stufe === 0 ? 1.3 : stufe === 1 ? 0.6 : 0)), w = Math.ceil(weite);
      for (let dz = -w; dz <= w; dz++) for (let dx = -w; dx <= w; dx++) {
        const q = dx * dx + dz * dz; if (q > weite * weite + 0.3 || (q > 4 && (hash(r, dx, i, dz) & 7) === 0)) continue;
        this.setze(out, x + dx, y + i, z + dz, D.FICHTENNADELN, false);
      }
    }
    for (let i = 0; i < hoehe; i++) this.setze(out, x, y + i, z, D.FICHTENSTAMM, true);
  }
  stock(out, x, y, z, r) { const d = r >> 3 & 3; this.setze(out, x + [1, -1, 0, 0][d], y, z + [0, 0, 1, -1][d], D.BIENENSTOCK, true); }

  // Startpunkt: nächste trockene, flache Stelle in Wiese oder Wald
  start() {
    for (let r = 0; r < 160; r++) for (let k = 0; k < Math.max(1, r * 8); k++) {
      const w = k / Math.max(1, r * 8) * Math.PI * 2, x = Math.round(Math.cos(w) * r * 12), z = Math.round(Math.sin(w) * r * 12);
      const h = this.spalte(x, z);
      if (h > D.MEER + 3 && h < 62 && (this.biom === WIESE || this.biom === WALD || this.biom === WEITE || this.biom === HUEGEL)) return { x, y: h + 1, z };
    }
    return { x: 0, y: this.spalte(0, 0) + 1, z: 0 };
  }
}
const MEERRAND = D.MEER + 1;
const WIESENBLUMEN = [D.MARGERITE, D.KLATSCHMOHN, D.KORNBLUME, D.GLOCKENBLUME_RUND], WALDBLUMEN = [D.SCHNEEGLOECKCHEN, D.LEBERBLUEMCHEN, D.GLOCKENBLUME_PFIRSICH, D.MAERZENBECHER],
  ALPENBLUMEN = [D.EDELWEISS, D.ENZIAN], FICHTENBLUMEN = [D.LEBERBLUEMCHEN, D.GLOCKENBLUME_PFIRSICH], FEUCHTBLUMEN = [D.MAERZENBECHER];
// Steht an dieser Stelle der Laubkrone ein Blatt? (dx, dy, dz) vom Mittelpunkt aus
function kroneDa(r, dx, dy, dz, rx, ry) { const d = (dx * dx + dz * dz) / (rx * rx) + dy * dy / (ry * ry); return d <= 1.12 && !(d > 0.72 && (hash(r, dx, dy, dz) & 3) === 0); }
function tri(g, i, tx, ty, tz) {
  const a = g[i] + (g[i + 1] - g[i]) * tx, b = g[i + 5] + (g[i + 6] - g[i + 5]) * tx;
  const c = g[i + 25] + (g[i + 26] - g[i + 25]) * tx, d = g[i + 30] + (g[i + 31] - g[i + 30]) * tx;
  const e = a + (b - a) * tz, f = c + (d - c) * tz;
  return e + (f - e) * ty;
}
