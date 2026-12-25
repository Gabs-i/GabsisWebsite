// Licht und Greedy Meshing. Läuft im Worker, zustandslos: Eingabe sind 3x3 Chunks, Ausgabe das Netz des mittleren.
import * as D from './daten.js';
import { bildquader, griff } from './bauteile.js';

const B = 48, SY = B * B, HY = D.CH + 2;           // Region mit je einer Randschicht unten und oben
const reg = new Uint8Array(SY * HY), himmel = new Uint8Array(SY * HY), glut = new Uint8Array(SY * HY);
const QM = (1 << 19) - 1, schlange = new Int32Array(QM + 1);
const hoch = new Int16Array(SY), tief = new Int16Array(SY);
const NACHBAR = [1, -1, SY, -SY, B, -B];           // +x -x +y -y +z -z

// Kopf des Ergebnisses (Int32): 0 Quads deckend, 1 Quads durchsichtig, ab 2 Quadanfang je Abschnitt (einer mehr als Abschnitte), dann Sichtverbindungen je Abschnitt, dann Pflanzenquads und Laubbüschel (stehen in dieser Folge am Ende)
export const TEILE = D.CH / 16, K_ENDE = 2 + TEILE, K_VERB = K_ENDE + 1, K_PFLANZ = K_VERB + TEILE, K_LAUB = K_PFLANZ + 1;
export const KOPF = 256, LICHT = D.VOLUMEN, NETZ_AB = KOPF + LICHT, QUAD = 32;
export const AUFTRAG_BYTES = 9 * D.VOLUMEN;

let opak = new Uint32Array(8 * 4096), klar = new Uint32Array(8 * 1024), pflanz = new Uint32Array(8 * 1024), busch = new Uint32Array(8 * 4096), nOpak = 0, nKlar = 0, nPflanz = 0, nBusch = 0;

function lichtFluten(feld, q0, q1) {
  while (q0 !== q1) {
    const i = schlange[q0]; q0 = q0 + 1 & QM;
    const l = feld[i] - 1;
    if (l <= 0) continue;
    for (let k = 0; k < 6; k++) {
      const j = i + NACHBAR[k], d = D.DAEMPFUNG[reg[j]];
      if (d === 255) continue;
      const nl = l - d;
      if (nl > feld[j]) { feld[j] = nl; schlange[q1] = j; q1 = q1 + 1 & QM; }
    }
  }
}

function licht(max) {
  const ende = SY * (max + 3 < HY ? max + 3 : HY);
  himmel.fill(0, 0, ende); glut.fill(0, 0, ende);
  himmel.fill(15, SY * (max + 2), ende);
  // senkrechtes Himmelslicht
  for (let z = 1; z < B - 1; z++) for (let x = 1; x < B - 1; x++) {
    const c = z * B + x;
    let l = 15, y = max + 1, i = c + y * SY;
    while (reg[i] === 0) { himmel[i] = 15; y--; i -= SY; }
    hoch[c] = y;
    for (;;) {
      const d = D.DAEMPFUNG[reg[i]];
      l = d === 255 ? 0 : l - d;
      if (l <= 0) break;
      himmel[i] = l; y--; i -= SY;
    }
    tief[c] = y + 1;
  }
  let q1 = 0;
  for (let z = 1; z < B - 1; z++) for (let x = 1; x < B - 1; x++) {
    const c = z * B + x;
    let bis = 0;
    if (x > 1 && hoch[c - 1] > bis) bis = hoch[c - 1];
    if (x < B - 2 && hoch[c + 1] > bis) bis = hoch[c + 1];
    if (z > 1 && hoch[c - B] > bis) bis = hoch[c - B];
    if (z < B - 2 && hoch[c + B] > bis) bis = hoch[c + B];
    for (let y = tief[c], i = c + y * SY; y <= bis; y++, i += SY) {
      const l = himmel[i] - 1;
      if (l > himmel[i + 1] + D.DAEMPFUNG[reg[i + 1]] || l > himmel[i - 1] + D.DAEMPFUNG[reg[i - 1]] ||
          l > himmel[i + B] + D.DAEMPFUNG[reg[i + B]] || l > himmel[i - B] + D.DAEMPFUNG[reg[i - B]]) { schlange[q1] = i; q1 = q1 + 1 & QM; }
    }
  }
  lichtFluten(himmel, 0, q1);
}

// je Richtung: Achse, u-Achse, v-Achse als Schrittweiten; Ecken gegen den Uhrzeigersinn von außen gesehen
//               +x            -x             +y             -y             +z            -z
const DU = [-B, B, 1, 1, 1, -1], DV = [SY, SY, -B, B, SY, SY];
// Eckvorzeichen: 0 (-u,-v) 1 (+u,-v) 2 (+u,+v) 3 (-u,+v)
const EU = [-1, 1, 1, -1], EV = [-1, -1, 1, 1];

// Masken: je Richtung 16 Scheiben zu 16x16
const maske = new Uint32Array(6 * 16 * 256), belegt = new Uint16Array(6 * 16);
// Bauteile dieses Auftrags: Stelle in der Region -> Zusatz
const bau = new Map(), bettfarben = new Map(); let bauHier = 0;
const nachbarBau = (dx, dz, dy = 0) => { const j = bauHier + dx + dz * B + dy * SY, n = bau.get(j); return n !== undefined ? n : D.FORM[reg[j]] >= D.F_ZAUN ? -3 : D.HALT[reg[j]] ? -2 : -1; };
const bauBei = j => { const n = bau.get(j); return n === undefined ? -1 : n; };
// Dichte Bauteile sind für das Licht zu, ihre offene Hälfte braucht aber welches: das hellste der Nachbarfelder, an die sie offen grenzt
function bauLicht() {
  for (const [i, z] of bau) {
    if (reg[i] !== D.BAU_DICHT) continue; const zu = D.lageVon(z) & 4 ? 2 : 3; let h = 0, g = 0;
    for (let d = 0; d < 6; d++) { const j = i + NACHBAR[d]; if (d === zu || D.DAEMPFUNG[reg[j]] === 255) continue; if (himmel[j] > h) h = himmel[j]; if (glut[j] > g) g = glut[j]; }
    himmel[i] = h; glut[i] = g;
  }
}

const eH = new Uint8Array(4), eG = new Uint8Array(4), eA = new Uint8Array(4);

const ecken = (i, dir) => eckenBei(i + NACHBAR[dir], dir);
function eckenBei(f, dir) {                        // glattes Licht und Umgebungsverdeckung je Ecke im Feld f vor der Fläche; true = alle gleich
  const du = DU[dir], dv = DV[dir];
  const h0 = himmel[f], g0 = glut[f];
  const u0 = f - du, u1 = f + du, v0 = f - dv, v1 = f + dv;
  const du0 = D.DECKEND[reg[u0]], du1 = D.DECKEND[reg[u1]], dv0 = D.DECKEND[reg[v0]], dv1 = D.DECKEND[reg[v1]];
  for (let k = 0; k < 4; k++) {
    const ru = k === 1 || k === 2, rv = k >= 2, a = ru ? u1 : u0, b = rv ? v1 : v0;
    const da = ru ? du1 : du0, db = rv ? dv1 : dv0, c = a + (rv ? dv : -dv), dc = D.DECKEND[reg[c]];
    let h = h0, g = g0, n = 1;
    if (!da && reg[a] !== D.BAU_DICHT) { h += himmel[a]; g += glut[a]; n++; }
    if (!db && reg[b] !== D.BAU_DICHT) { h += himmel[b]; g += glut[b]; n++; }
    if (!dc && !(da && db) && reg[c] !== D.BAU_DICHT) { h += himmel[c]; g += glut[c]; n++; }
    eH[k] = (h / n + 0.5) | 0; eG[k] = (g / n + 0.5) | 0;
    eA[k] = da && db ? 0 : 3 - da - db - dc;
  }
  return eH[0] === eH[1] && eH[1] === eH[2] && eH[2] === eH[3] && eG[0] === eG[1] && eG[1] === eG[2] && eG[2] === eG[3] &&
    eA[0] === eA[1] && eA[1] === eA[2] && eA[2] === eA[3];
}

// Kachelwort im Netz: Bits 0-7 und 25-26 Nummer, 27 Laub (wiegt im Wind), 28 nimmt den Grünton der Gegend an, 29 Muster quer (liegende Stämme)
const QUER = 1024, GRUEN = new Uint8Array(D.KACHELN.length);
D.KACHELN.forEach((n, i) => { GRUEN[i] = /^(gras_|almrasen|farn|adlerfarn|segge|moos$|trockenrasen)/.test(n) ? 2 : /_laub|_nadeln|^wacholder|^latsche/.test(n) ? 3 : 0; });
const wort = k => { const n = k & 1023; return n & 255 | (n >> 8) << 25 | GRUEN[n] << 27 | (k >> 10 & 1) << 29; };

function platz(transparent) {
  if (transparent) {
    if ((nKlar + 1) * 8 > klar.length) { const n = new Uint32Array(klar.length * 2); n.set(klar); klar = n; }
    return nKlar++ * 8;
  }
  if ((nOpak + 1) * 8 > opak.length) { const n = new Uint32Array(opak.length * 2); n.set(opak); opak = n; }
  return nOpak++ * 8;
}

// Rechteck ausgeben. x,y,z = kleinste Zelle, w/h = Ausdehnung auf den Maskenachsen (s. unten)
function rechteck(dir, x, y, z, w, h, kachel, transparent, spiegel) {
  let o = platz(transparent);
  const feld = transparent ? klar : opak;           // erst nach platz() lesen, das Feld kann neu angelegt sein
  const dreh = eA[0] + eA[2] + (eH[0] + eH[2] + eG[0] + eG[2]) * 0.02 < eA[1] + eA[3] + (eH[1] + eH[3] + eG[1] + eG[3]) * 0.02 ? 1 : 0;
  for (let n = 0; n < 4; n++) {
    const k = n + dreh & 3, pu = k === 1 || k === 2, pv = k >= 2;
    let px = x, py = y, pz = z;
    switch (dir) {
      case 0: px = x + 1; pz = pu ? z : z + w; py = pv ? y + h : y; break;
      case 1: pz = pu ? z + w : z; py = pv ? y + h : y; break;
      case 2: py = y + 1; px = pu ? x + w : x; pz = pv ? z : z + h; break;
      case 3: px = pu ? x + w : x; pz = pv ? z + h : z; break;
      case 4: pz = z + 1; px = pu ? x + w : x; py = pv ? y + h : y; break;
      case 5: px = pu ? x : x + w; py = pv ? y + h : y; break;
    }
    let oy = 0;
    if (spiegel && (dir === 2 || (dir !== 3 && pv))) { py -= 1; oy = spiegel; }  // niedrigere Oberseite in 1/16: Wasserspiegel 14, Bett 9
    feld[o++] = px | pz << 5 | py << 10 | dir << 18 | eA[k] << 21 | eH[k] << 23 | eG[k] << 27;
    feld[o++] = wort(kachel) | oy << 12 | k << 20 | (transparent && kachel === D.KACHEL.wasser ? 1 << 22 : 0);
  }
}

// Fließendes Wasser und Quellen daneben: schräge Oberseite, jede Ecke rechnet ihre Höhe aus den vier Zellen darum
const fluesse = new Map(), RUND = [-B - 1, -B, -B + 1, -1, 0, 1, B - 1, B, B + 1];
function flussNah(i) { for (const d of RUND) if (fluesse.has(i + d)) return true; return false; }
const flusshoch = j => { const s = fluesse.get(j); return s === undefined || s === 0 ? 14 : s * 1.75; };
function eckhoehe(i) {                              // i: Zelle bei +x, +z der Ecke
  let da = false, voll = false, h = 0, n = 0;
  for (const j of [i, i - 1, i - B, i - B - 1]) {
    const b = reg[j]; if (fluesse.has(j)) da = true;
    if (D.NASS[b]) { if (D.NASS[reg[j + SY]]) voll = true; const g = fluesse.has(j) ? 1 : 10; h += flusshoch(j) * g; n += g; } else if (!D.FEST[b] && !D.DECKEND[b]) n++;
  }
  return !da ? 14 : voll ? 16 : Math.max(1, Math.round(h / n));
}
const EHOCH = new Int32Array(4);
function flusszelle(x, y, z, i) {
  EHOCH[0] = eckhoehe(i); EHOCH[1] = eckhoehe(i + 1); EHOCH[2] = eckhoehe(i + B); EHOCH[3] = eckhoehe(i + B + 1);   // -x-z, +x-z, -x+z, +x+z
  let gx = 0, gz = 0; const s = fluesse.get(i), h = s === undefined || s === 0 ? 8 : s;
  for (const [d, a, c] of [[1, 1, 0], [-1, -1, 0], [B, 0, 1], [-B, 0, -1]]) { const j = i + d, q = fluesse.get(j); let w = 0; if (q !== undefined) w = h - (q || 8); else if (D.NASS[reg[j]]) w = h - 8; else if (!D.FEST[reg[j]] && fluesse.has(j - SY)) w = h; gx += a * w; gz += c * w; }
  const richtung = gx || gz ? Math.round(Math.atan2(gz, gx) / Math.PI * 8) & 15 : 0, zieht = gx || gz ? 1 : 0;
  for (let dir = 0; dir < 6; dir++) {
    const nb = reg[i + NACHBAR[dir]]; if (D.NASS[nb] || (dir !== 2 && D.DECKEND[nb])) continue; ecken(dir === 2 && D.DECKEND[nb] ? i - SY : i, dir);
    let o = platz(true); const fluss = dir === 2 ? richtung << 8 | zieht << 16 : dir === 3 ? 0 : 1 << 16;
    for (let k = 0; k < 4; k++) {
      const pu = k === 1 || k === 2, pv = k >= 2; let px, pz, oben = pv;
      switch (dir) { case 0: px = 1; pz = pu ? 0 : 1; break; case 1: px = 0; pz = pu ? 1 : 0; break; case 2: px = pu ? 1 : 0; pz = pv ? 0 : 1; oben = true; break; case 3: px = pu ? 1 : 0; pz = pv ? 1 : 0; oben = false; break; case 4: pz = 1; px = pu ? 1 : 0; break; default: pz = 0; px = pu ? 0 : 1; }
      const q = oben ? EHOCH[pz * 2 + px] : 0;
      klar[o++] = x + px | z + pz << 5 | y + (q >> 4) << 10 | dir << 18 | eA[k] << 21 | eH[k] << 23 | eG[k] << 27;
      klar[o++] = wort(D.KACHEL.wasser) | (q & 15) << 12 | k << 20 | 1 << 22 | fluss;
    }
  }
}

// Pflanzen: einzelne Flächen mit durchsichtigen Stellen, von beiden Seiten sichtbar. Ecken in 1/16, je [x, z, y]
const EX = new Int32Array(4), EZ = new Int32Array(4), EY = new Int32Array(4);
function pflanzflaeche(x, y, z, i, kachel, dreh) {
  if ((nPflanz + 1) * 8 > pflanz.length) { const n = new Uint32Array(pflanz.length * 2); n.set(pflanz); pflanz = n; }
  let o = nPflanz++ * 8;
  for (let k = 0; k < 4; k++) {
    const a = EX[k], b = EZ[k], c = EY[k];
    pflanz[o++] = x + (a >> 4) | z + (b >> 4) << 5 | y + (c >> 4) << 10 | 2 << 18 | 3 << 21 | himmel[i] << 23 | glut[i] << 27;
    pflanz[o++] = wort(kachel) & ~(1 << 27) | (a & 15) << 8 | (b & 15) << 16 | (c & 15) << 12 | (k + dreh & 3) << 20 | 1 << 24;
  }
}
function pflanze(x, y, z, i, b) {
  const form = D.FORM[b], art = D.ART[b], k = D.BLOECKE[art].k, wuerfeln = Math.imul(x * 7 + z * 13 + 5, 0x9e3779b1) >>> 24;
  if (form === D.F_KREUZ) {
    const vx = (wuerfeln & 3) - 1, vz = (wuerfeln >> 2 & 3) - 1, kachel = D.BYTEKACHEL[b] || (D.IST_OBEN[b] ? k[0] : k[2]);
    for (let q = 0; q < 2; q++) {
      for (let e = 0; e < 4; e++) { const s = e === 1 || e === 2; EX[e] = (s ? 14 : 2) + vx; EZ[e] = (s === (q === 0) ? 14 : 2) + vz; EY[e] = e >= 2 ? 16 : 0; }
      pflanzflaeche(x, y, z, i, kachel, 0);
      // Schilf und Rohrkolben über Wasser: die Halme reichen bis auf den Grund
      if (b === D.SCHILF || b === D.ROHRKOLBEN) for (let t = 1; t < 5 && y >= t && reg[i - t * SY] === D.WASSER; t++) pflanzflaeche(x, y - t, z, i - t * SY, kachel, 0);
    }
  } else if (form === D.F_FELD) {                   // Feldfrucht: zwei Reihen längs, zwei quer
    for (let q = 0; q < 4; q++) { const c = q & 1 ? 12 : 4; for (let e = 0; e < 4; e++) { const s = e === 1 || e === 2 ? 16 : 0; EX[e] = q < 2 ? c : s; EZ[e] = q < 2 ? s : c; EY[e] = e >= 2 ? 16 : 0; } pflanzflaeche(x, y, z, i, D.BYTEKACHEL[b], 0); }
  } else if (form === D.F_HAENGT) {
    for (let q = 0; q < 2; q++) { for (let e = 0; e < 4; e++) { const s = e === 1 || e === 2; EX[e] = s ? 14 : 2; EZ[e] = s === (q === 0) ? 14 : 2; EY[e] = e >= 2 ? 16 : 0; } pflanzflaeche(x, y, z, i, k[2], 0); }
  } else if (form === D.F_LIANE) {                  // Richtung: Wand bei -z, -x, +z, +x
    const w = D.WANDSEITE[b];
    for (let e = 0; e < 4; e++) { const s = e === 1 || e === 2 ? 16 : 0; EX[e] = w === 1 ? 1 : w === 3 ? 15 : s; EZ[e] = w === 0 ? 1 : w === 2 ? 15 : s; EY[e] = e >= 2 ? 16 : 0; }
    pflanzflaeche(x, y, z, i, k[2], 0);
  } else {                                          // Seerose: liegt knapp über dem Wasserspiegel der Zelle darunter
    for (let e = 0; e < 4; e++) { EX[e] = e === 1 || e === 2 ? 16 : 0; EZ[e] = e >= 2 ? 0 : 16; EY[e] = 15; }
    pflanzflaeche(x, y - 1, z, i, k[2], wuerfeln & 3);
  }
}

// Laubbüschel: zwei schräge Flächen, die aus einem freiliegenden Laubblock herausstehen; Lage und Größe rechnet der Schattierer
const BUESCHELTAB = new Uint16Array(256); for (let b = 1; b < 256; b++) if (D.LAUB[b]) BUESCHELTAB[b] = D.KACHEL[D.KACHELN[D.BLOECKE[D.ART[b]].k[2]] + '_b'];
const HINAUS = [1, -1, 3, -3, 9, -9];              // wie NACHBAR, als Dreierzahl x + 3y + 9z
function bueschel(x, y, z, i, b) {
  let h = himmel[i], g = glut[i], frei = 0, hin = 13;   // hin: wohin der Büschel aus dem Laub ragt, je Achse -1, 0, 1
  for (let d = 0; d < 6; d++) { const j = i + NACHBAR[d], n = reg[j]; if (D.DECKEND[n]) continue; frei++; hin += HINAUS[d]; if (himmel[j] > h) h = himmel[j]; if (glut[j] > g) g = glut[j]; }
  if (frei === 0) return;
  if ((nBusch + 2) * 8 > busch.length) { const n = new Uint32Array(busch.length * 2); n.set(busch); busch = n; }
  const w = Math.imul(x * 31 + y * 17 + z * 7 + 3, 0x9e3779b1) >>> 20 & 255, k = wort(BUESCHELTAB[b]);
  let o = nBusch * 8; nBusch += 2;
  for (let q = 0; q < 2; q++) for (let e = 0; e < 4; e++) { busch[o++] = x | z << 5 | y << 10 | hin << 18 | h << 23 | g << 27; busch[o++] = k | w << 8 | q << 16 | e << 20 | 1 << 24; }
}

// Kleine Quader in 1/16: Pilze, lose Steine, Zweige, Zunderschwämme. Je Block Listen [x0, y0, z0, x1, y1, z1, Kachel]
const Q = (...a) => { a[6] = D.KACHEL[a[6]]; return a; };
const STUECKE = {
  [D.FLIEGENPILZ]: [[Q(7, 0, 7, 9, 6, 9, 'pilz_stiel_hell'), Q(4, 6, 4, 12, 8, 12, 'fliegenpilz'), Q(5, 8, 5, 11, 10, 11, 'fliegenpilz')], [Q(4, 0, 5, 6, 7, 7, 'pilz_stiel_hell'), Q(1, 7, 2, 9, 9, 10, 'fliegenpilz'), Q(2, 9, 3, 8, 11, 9, 'fliegenpilz'), Q(11, 0, 11, 12, 3, 12, 'pilz_stiel_hell'), Q(10, 3, 10, 13, 5, 13, 'fliegenpilz')]],
  [D.STEINPILZ]: [[Q(6, 0, 6, 10, 5, 10, 'pilz_stiel_hell'), Q(4, 5, 4, 12, 8, 12, 'steinpilz'), Q(5, 8, 5, 11, 9, 11, 'steinpilz')], [Q(4, 0, 4, 7, 4, 7, 'pilz_stiel_hell'), Q(2, 4, 2, 9, 7, 9, 'steinpilz'), Q(3, 7, 3, 8, 8, 8, 'steinpilz'), Q(11, 0, 10, 13, 3, 12, 'pilz_stiel_hell'), Q(10, 3, 9, 14, 5, 13, 'steinpilz')]],
  [D.PARASOL]: [[Q(7, 0, 7, 9, 12, 9, 'pilz_stiel_hell'), Q(6, 8, 6, 10, 9, 10, 'parasol'), Q(2, 12, 2, 14, 13, 14, 'parasol'), Q(4, 13, 4, 12, 14, 12, 'parasol'), Q(7, 14, 7, 9, 15, 9, 'steinpilz')]],
  [D.STEINCHEN]: [[Q(3, 0, 4, 9, 4, 10, 'geroell'), Q(10, 0, 9, 14, 2, 13, 'geroell'), Q(9, 0, 3, 12, 1, 6, 'geroell')], [Q(5, 0, 5, 12, 5, 11, 'flechtenfels'), Q(2, 0, 9, 5, 2, 13, 'geroell')], [Q(2, 0, 2, 6, 2, 6, 'geroell'), Q(8, 0, 5, 13, 3, 9, 'geroell'), Q(4, 0, 10, 9, 2, 14, 'geroell'), Q(12, 0, 12, 14, 1, 15, 'geroell')]],
  [D.ZWEIGE]: [[Q(1, 0, 6, 15, 1, 7, 'moos_rinde'), Q(4, 0, 2, 5, 1, 6, 'totholz_rinde'), Q(9, 0, 7, 10, 1, 13, 'totholz_rinde'), Q(11, 1, 3, 12, 2, 7, 'totholz_rinde')], [Q(3, 0, 1, 4, 1, 14, 'totholz_rinde'), Q(4, 0, 8, 10, 1, 9, 'totholz_rinde'), Q(9, 0, 9, 10, 1, 14, 'moos_rinde')]],
  [D.BAUMPILZ]: [[Q(3, 9, 0, 13, 11, 5, 'baumpilz'), Q(5, 11, 0, 11, 12, 3, 'baumpilz'), Q(6, 3, 0, 12, 5, 4, 'baumpilz'), Q(2, 6, 0, 6, 7, 3, 'baumpilz')]],
};
function quader(x, y, z, i, b) {
  const art = D.ART[b], l = STUECKE[art], w = Math.imul(x * 7 + z * 13 + y * 5 + 5, 0x9e3779b1) >>> 24, dreh = art === D.BAUMPILZ ? D.WANDSEITE[b] : w & 3, h = himmel[i], g = glut[i];
  for (const q of l[(w >> 2) % l.length]) {
    let x0 = q[0], z0 = q[2], x1 = q[3], z1 = q[5]; const y0 = q[1], y1 = q[4];
    for (let d = 0; d < dreh; d++) { const a = x0, c = x1; x0 = z0; x1 = z1; z0 = 16 - c; z1 = 16 - a; }     // -z -> -x -> +z -> +x
    kiste(x, y, z, h, g, x0, y0, z0, x1, y1, z1, q[6]);
  }
}
function kiste(x, y, z, h, g, x0, y0, z0, x1, y1, z1, kachel) {
  for (let dir = 0; dir < 6; dir++) {
    if (dir === 3 && y0 === 0) continue;
    let o = platz(false);
    for (let k = 0; k < 4; k++) {
      const pu = k === 1 || k === 2, pv = k >= 2; let px, py, pz;
      switch (dir) {
        case 0: px = x1; pz = pu ? z0 : z1; py = pv ? y1 : y0; break;
        case 1: px = x0; pz = pu ? z1 : z0; py = pv ? y1 : y0; break;
        case 2: py = y1; px = pu ? x1 : x0; pz = pv ? z0 : z1; break;
        case 3: py = y0; px = pu ? x1 : x0; pz = pv ? z1 : z0; break;
        case 4: pz = z1; px = pu ? x1 : x0; py = pv ? y1 : y0; break;
        default: pz = z0; px = pu ? x0 : x1; py = pv ? y1 : y0;
      }
      opak[o++] = x + (px >> 4) | z + (pz >> 4) << 5 | y + (py >> 4) << 10 | dir << 18 | 3 << 21 | h << 23 | g << 27;
      opak[o++] = wort(kachel) | (px & 15) << 8 | (py & 15) << 12 | (pz & 15) << 16 | k << 20;
    }
  }
}

// Bauteil: seine Quader mit weichem Licht. Flächen am Feldrand nehmen das Licht des Nachbarfeldes, innere das vor ihnen liegende
const FU = new Float32Array(4);                     // Gewichte der vier Ecken für einen Punkt der Fläche
function bauteil(x, y, z, i) {
  const zus = bau.get(i); if (zus === undefined) return; bauHier = i;
  const art = D.artVon(zus), lage = D.lageVon(zus), stoff = D.stoffVon(zus), k = art === D.TUER ? null : D.BLOECKE[D.bauDing(zus)].k, tuer = art === D.TUER ? D.KACHEL[`tuer_${D.HOELZER[stoff]}_${lage & 4 ? 'oben' : 'unten'}`] : 0;
  for (const q of bildquader(zus, nachbarBau)) bauquader(x, y, z, i, q, k, tuer, zus);
  if (art === D.TUER) { const g = griff(lage); if (g) kiste(x, y, z, himmel[i], glut[i], ...g, D.KACHEL.eisenblock); }
}
function bauquader(x, y, z, i, [x0, y0, z0, x1, y1, z1, innen = 0], k, tuer, zus) {
  const art = D.artVon(zus), glas = D.istGlas(D.stoffVon(zus)), duenn = art === D.SCHEIBE;
  for (let dir = 0; dir < 6; dir++) {
    if (innen >> dir & 1) continue;
    if (duenn && (dir === 1 && x1 - x0 === 2 || dir === 5 && z1 - z0 === 2)) continue;   // von einer Scheibe genügt eine Seite, man sieht sie von beiden
    const rand = dir === 0 ? x1 === 16 : dir === 1 ? x0 === 0 : dir === 2 ? y1 === 16 : dir === 3 ? y0 === 0 : dir === 4 ? z1 === 16 : z0 === 0, j = i + NACHBAR[dir], zu = D.DECKEND[reg[j]];
    if (rand) {
      if (zu) continue; const n = bau.get(j);
      if (n !== undefined && D.artVon(n) === D.STUFE_ && D.artVon(zus) === D.STUFE_ && dir !== 2 && dir !== 3 && (D.lageVon(n) & 4) === (D.lageVon(zus) & 4)) continue;   // Stufe an Stufe: Fuge verdeckt
      if (glas && (duenn ? n !== undefined ? D.istGlas(D.stoffVon(n)) || (dir !== 2 && dir !== 3 && D.artVon(n) === D.MAUER) : reg[j] === D.GLAS : n !== undefined && (n & 511) === (zus & 511))) continue;   // Glas an Glas
    }
    eckenBei(zu || reg[j] === D.BAU_DICHT ? i : j, dir); let o = platz(glas); const feld = glas ? klar : opak, kachel = wort(k ? dir === 2 ? k[0] : dir === 3 ? k[1] : duenn && (dir < 2 ? x1 - x0 > 2 || z1 - z0 === 2 : z1 - z0 > 2 || x1 - x0 === 2) ? k[0] : k[2] : tuer);
    for (let e = 0; e < 4; e++) {
      const pu = e === 1 || e === 2, pv = e >= 2; let px, py, pz;
      switch (dir) {
        case 0: px = x1; pz = pu ? z0 : z1; py = pv ? y1 : y0; break;
        case 1: px = x0; pz = pu ? z1 : z0; py = pv ? y1 : y0; break;
        case 2: py = y1; px = pu ? x1 : x0; pz = pv ? z0 : z1; break;
        case 3: py = y0; px = pu ? x1 : x0; pz = pv ? z1 : z0; break;
        case 4: pz = z1; px = pu ? x1 : x0; py = pv ? y1 : y0; break;
        default: pz = z0; px = pu ? x0 : x1; py = pv ? y1 : y0;
      }
      // Lage der Ecke in der ganzen Fläche, 0..1 entlang u und v
      const u = (dir === 0 ? 16 - pz : dir === 1 ? pz : dir === 5 ? 16 - px : px) / 16, v = (dir === 2 ? 16 - pz : dir === 3 ? pz : py) / 16;
      FU[0] = (1 - u) * (1 - v); FU[1] = u * (1 - v); FU[2] = u * v; FU[3] = (1 - u) * v;
      const mitte = w => w[0] * FU[0] + w[1] * FU[1] + w[2] * FU[2] + w[3] * FU[3] + 0.5 | 0;
      feld[o++] = x + (px >> 4) | z + (pz >> 4) << 5 | y + (py >> 4) << 10 | dir << 18 | mitte(eA) << 21 | mitte(eH) << 23 | mitte(eG) << 27;
      feld[o++] = kachel | (px & 15) << 8 | (py & 15) << 12 | (pz & 15) << 16 | e << 20;
    }
  }
}

// Zaun: Pfosten, dazu Latten zu jedem Nachbarn, der Halt gibt. Tor: zwei Pfosten und zwei Flügel, offen nach hinten geschwenkt
function zaun(x, y, z, i) {
  const h = himmel[i], g = glut[i], k = D.KACHEL.zaunholz; kiste(x, y, z, h, g, 6, 0, 6, 10, 16, 10, k);
  const an = r => { const j = i + STUETZE[r]; return D.zaunAn(reg[j], bauBei(j), r); }, xp = an(3), xm = an(1), zp = an(2), zm = an(0);
  for (const u of [5, 11]) {
    if (xp) kiste(x, y, z, h, g, 10, u, 7, 16, u + 3, 9, k); if (xm) kiste(x, y, z, h, g, 0, u, 7, 6, u + 3, 9, k);
    if (zp) kiste(x, y, z, h, g, 7, u, 10, 9, u + 3, 16, k); if (zm) kiste(x, y, z, h, g, 7, u, 0, 9, u + 3, 6, k);
  }
}
const TOR_ZU = [[0, 3, 7, 2, 16, 9], [14, 3, 7, 16, 16, 9], [2, 5, 7, 14, 8, 9], [2, 11, 7, 14, 14, 9], [6, 8, 7, 10, 11, 9]], TOR_AUF = [[0, 3, 7, 2, 16, 9], [14, 3, 7, 16, 16, 9], ...[0, 14].flatMap(a => [[a, 5, 9, a + 2, 8, 15], [a, 11, 9, a + 2, 14, 15], [a, 5, 13, a + 2, 14, 15]])];
function tor(x, y, z, i, b) {
  const h = himmel[i], g = glut[i], k = D.KACHEL.zaunholz, quer = b === D.TOR_Z || b === D.TOR_Z_OFFEN;
  for (const [a, c, d, e, f, q] of D.FEST[b] ? TOR_ZU : TOR_AUF) if (quer) kiste(x, y, z, h, g, d, c, a, q, f, e, k); else kiste(x, y, z, h, g, a, c, d, e, f, q, k);
}

// Fackel: schmaler Quader, steht auf dem Boden oder lehnt an der ersten festen Wand
// traegt(r): Halt in Richtung r wie beim Bett, -1 = Boden. Lage 0 steht, 1-4 hängt an -x, +x, -z, +z
export function fackelLage(traegt) { return traegt(-1) ? 0 : traegt(1) ? 1 : traegt(3) ? 2 : traegt(0) ? 3 : traegt(2) ? 4 : -1; }
const STUETZE = [-B, -1, B, 1]; let fackelHier = 0; const fackelHalt = r => { const j = r < 0 ? fackelHier - SY : fackelHier + STUETZE[r]; return D.traegt(reg[j], bauBei(j), r); };
function fackel(x, y, z, i) {
  fackelHier = i; const lage = fackelLage(fackelHalt);
  const h = himmel[i], g = 15, wand = lage > 0;
  const y0 = wand ? 3 : 0, y1 = y0 + 10;
  // Mittelpunkt unten und oben in 1/16
  let bx = 8, bz = 8, tx = 8, tz = 8;
  if (lage === 1) { bx = 1; tx = 4; } else if (lage === 2) { bx = 15; tx = 12; } else if (lage === 3) { bz = 1; tz = 4; } else if (lage === 4) { bz = 15; tz = 12; }
  for (let dir = 0; dir < 6; dir++) {
    if (dir === 3) continue;
    let o = platz(false);
    for (let k = 0; k < 4; k++) {
      const pu = k === 1 || k === 2, pv = k >= 2;
      let sx, sz, oben;
      switch (dir) {
        case 0: sx = 1; sz = pu ? -1 : 1; oben = pv; break;
        case 1: sx = -1; sz = pu ? 1 : -1; oben = pv; break;
        case 2: sx = pu ? 1 : -1; sz = pv ? -1 : 1; oben = true; break;
        case 4: sz = 1; sx = pu ? 1 : -1; oben = pv; break;
        default: sz = -1; sx = pu ? -1 : 1; oben = pv;
      }
      let qx = (oben ? tx : bx) + sx, qz = (oben ? tz : bz) + sz;
      const qy = oben ? y1 : y0, vx = x + (qx >> 4), vz = z + (qz >> 4); qx &= 15; qz &= 15;
      opak[o++] = vx | vz << 5 | y << 10 | dir << 18 | 3 << 21 | h << 23 | g << 27;
      opak[o++] = D.KACHEL.fackel | qx << 8 | qy << 12 | qz << 16 | k << 20 | 1 << 23;
    }
  }
}

// Bett: Richtungsbits 0..3 = Kopfende nach -z, -x, +z, +x; hier als Flächenrichtung
const KOPFENDE = [5, 1, 4, 0], BETTKACHELN = D.BETTTEILE.map(n => D.KACHEL[n]);
function bett(x, y, z, i, b) {
  const kopf = KOPFENDE[b >> 6], innen = D.ART[b] === D.BETT ? kopf : kopf ^ 1;
  eH.fill(himmel[i]); eG.fill(glut[i]); eA.fill(3);
  const f = bettfarben.get(i);
  for (let dir = 0; dir < 6; dir++) if (dir !== innen && (dir === 2 || !D.DECKEND[reg[i + NACHBAR[dir]]])) { const k = KACHELTAB[b * 6 + dir], q = f === undefined ? -1 : BETTKACHELN.indexOf(k); rechteck(dir, x, y, z, 1, 1, q < 0 ? k : D.KACHEL['bett_fuss0_' + D.FARBEN[f][1]] + q, false, 9); }
}

function teppich(x, y, z, i, b) {
  eH.fill(himmel[i]); eG.fill(glut[i]); eA.fill(3);
  for (let dir = 0; dir < 6; dir++) if (dir !== 3 && (dir === 2 || !D.DECKEND[reg[i + NACHBAR[dir]]])) rechteck(dir, x, y, z, 1, 1, KACHELTAB[b * 6 + dir], false, D.DICKE[b]);
}

function kachelFuer(b, dir) {
  if (D.istBett(b) && dir !== 3) {
    const r = b >> 6, fuss = D.ART[b] === D.BETT;
    return dir === 2 ? D.KACHEL[(fuss ? 'bett_fuss' : 'bett_kopf') + r] : dir >> 1 === KOPFENDE[r] >> 1 ? D.KACHEL.bett_ende : D.KACHEL[fuss ? 'bett_seite_fuss' : 'bett_seite_kopf'];
  }
  if (b === D.ACKER_NASS && dir === 2) return D.KACHEL.acker_nass;
  const art = D.ART[b], def = D.BLOECKE[art].k, teil = D.truhenteil(b);
  if (teil) {                                       // Doppeltruhe: die Naht liegt bei der linken Hälfte rechts und umgekehrt
    const r = b & 3, vorn = [4, 1, 5, 0][r], naht = [0, 4, 1, 5][teil === 1 ? r : r + 2 & 3];
    if (dir === 2 || dir === 3) return D.KACHEL['truhe_halb' + (dir === 2 ? [0, 2, -1, -1, 3, 1] : [0, 2, -1, -1, 1, 3])[naht]];
    if (dir >> 1 !== vorn >> 1) return def[2];
    return D.KACHEL[(dir === vorn ? 'truhe_vorn_' : 'truhe_wand_') + ((teil === 1) === (dir === vorn) ? 'l' : 'r')];
  }
  if (D.ACHSE[b]) { const laengs = D.ACHSE[b] === 1 ? dir < 2 : dir > 3; return laengs ? def[0] : def[2] | (D.ACHSE[b] === 1 || dir < 2 ? QUER : 0); }
  if (art === D.BIENENSTOCK) return dir === 2 || dir === 3 ? def[0] : dir === 4 ? def[3] : def[2];
  if ((art === D.PILZ_BRAUN || art === D.PILZ_ROT) && b & D.STIEL) return dir === 2 || dir === 3 ? D.KACHEL.pilz_unten : D.KACHEL.pilz_stiel;
  if (dir === 2) return def[0];
  if (dir === 3) return def[1];
  if (def.length > 3) { const f = b >> 6, vorn = f === 0 ? 4 : f === 1 ? 1 : f === 2 ? 5 : 0; if (dir === vorn) return def[3]; }
  return def[2];
}
// Vorberechnet, damit das Meshing keine Objekte anfasst
const KACHELTAB = new Uint16Array(256 * 6);
for (let b = 1; b < 256; b++) if (D.BLOECKE[D.ART[b]]) for (let d = 0; d < 6; d++) KACHELTAB[b * 6 + d] = kachelFuer(b, d);

// Hänge: eine Stufe, vor der es gleich darunter bewachsen weitergeht, bleibt auch an der Seite grün
const BEWACHSEN = new Uint8Array(256); for (const b of [D.GRAS, D.ALMRASEN, D.TROCKENRASEN, D.PODSOL, D.LAUBBODEN, D.MOOSBLOCK]) BEWACHSEN[b] = 1;
function seite(b, i, dir) {
  if (BEWACHSEN[b]) { const j = i + NACHBAR[dir] - SY; if (BEWACHSEN[reg[j]] || (reg[j] === 0 && BEWACHSEN[reg[j - SY]])) return KACHELTAB[b * 6 + 2]; }
  else if (b === D.ERDE) { const u = reg[i + SY]; if (BEWACHSEN[u] && BEWACHSEN[reg[i + NACHBAR[dir] - SY]]) return KACHELTAB[u * 6 + 2]; }
  return KACHELTAB[b * 6 + dir];
}
const besucht = new Uint8Array(4096), stapel = new Int16Array(4096);
export const PAAR = new Uint8Array(36);             // Bitnummer je Flächenpaar
{ let n = 0; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) PAAR[a * 6 + b] = PAAR[b * 6 + a] = n++; }

function verbindungen(s, festZahl) {               // welche Abschnittsseiten sind durch Luft verbunden?
  if (festZahl === 4096) return 0;
  if (festZahl < 256) return 0x7fff;
  besucht.fill(0);
  let erg = 0;
  const y0 = s * 16 + 1;
  for (let start = 0; start < 4096; start++) {
    if (besucht[start]) continue;
    const x0 = start & 15, z0 = start >> 4 & 15, yy = start >> 8;
    // nur Randzellen als Start nötig
    if (x0 > 0 && x0 < 15 && z0 > 0 && z0 < 15 && yy > 0 && yy < 15) continue;
    if (D.DECKEND[reg[(yy + y0) * SY + (z0 + 16) * B + x0 + 16]]) { besucht[start] = 1; continue; }
    let n = 0, seiten = 0;
    stapel[n++] = start; besucht[start] = 1;
    while (n) {
      const c = stapel[--n], x = c & 15, z = c >> 4 & 15, y = c >> 8, i = (y + y0) * SY + (z + 16) * B + x + 16;
      if (x === 15) seiten |= 1; else if (!besucht[c + 1]) { besucht[c + 1] = 1; if (!D.DECKEND[reg[i + 1]]) stapel[n++] = c + 1; }
      if (x === 0) seiten |= 2; else if (!besucht[c - 1]) { besucht[c - 1] = 1; if (!D.DECKEND[reg[i - 1]]) stapel[n++] = c - 1; }
      if (y === 15) seiten |= 4; else if (!besucht[c + 256]) { besucht[c + 256] = 1; if (!D.DECKEND[reg[i + SY]]) stapel[n++] = c + 256; }
      if (y === 0) seiten |= 8; else if (!besucht[c - 256]) { besucht[c - 256] = 1; if (!D.DECKEND[reg[i - SY]]) stapel[n++] = c - 256; }
      if (z === 15) seiten |= 16; else if (!besucht[c + 16]) { besucht[c + 16] = 1; if (!D.DECKEND[reg[i + B]]) stapel[n++] = c + 16; }
      if (z === 0) seiten |= 32; else if (!besucht[c - 16]) { besucht[c - 16] = 1; if (!D.DECKEND[reg[i - B]]) stapel[n++] = c - 16; }
    }
    for (let a = 0; a < 6; a++) if (seiten >> a & 1) for (let b = a + 1; b < 6; b++) if (seiten >> b & 1) erg |= 1 << PAAR[a * 6 + b];
    if (erg === 0x7fff) break;
  }
  return erg;
}

const GLEICH = 0x80000000;

function abschnitt(s) {
  const y0 = s * 16 + 1;
  let voll = 0;
  belegt.fill(0);
  for (let y = 0; y < 16; y++) for (let z = 0; z < 16; z++) {
    let i = (y + y0) * SY + (z + 16) * B + 16;
    for (let x = 0; x < 16; x++, i++) {
      let b = reg[i];
      if (b === 0) continue;
      const form = D.FORM[b];
      if (form !== 0) {
        if (form === D.F_FACKEL) { fackel(x, s * 16 + y, z, i); continue; }
        if (form === D.F_BETT) { bett(x, s * 16 + y, z, i, b); continue; }
        if (form === D.F_QUADER) { quader(x, s * 16 + y, z, i, b); continue; }
        if (form === D.F_TEPPICH) { teppich(x, s * 16 + y, z, i, b); continue; }
        if (form === D.F_BAU) { bauteil(x, s * 16 + y, z, i); continue; }
        if (form === D.F_ZAUN) { zaun(x, s * 16 + y, z, i); continue; }
        if (form === D.F_TOR) { tor(x, s * 16 + y, z, i, b); continue; }
        pflanze(x, s * 16 + y, z, i, b);
        if (D.NASS[b] === 0) continue;
        b = D.WASSER;                               // Seegras steht im Wasser
      }
      const nass = b === D.WASSER; if (nass && fluesse.size && flussNah(i)) { flusszelle(x, s * 16 + y, z, i); continue; } if (D.LAUB[b]) bueschel(x, s * 16 + y, z, i, b);
      const deckt = D.DECKEND[b];
      voll += deckt;
      for (let dir = 0; dir < 6; dir++) {
        const nb = reg[i + NACHBAR[dir]];
        if (D.DECKEND[nb]) continue;
        let spiegel = 0;
        if (!deckt) {
          if (nass ? D.NASS[nb] === 1 : nb === b) continue;
          if (nass && D.NASS[reg[i + SY]] === 0 && reg[i + SY] !== D.EIS) spiegel = 1;
        }
        const kachel = b === D.BAU_VOLL ? D.vollkachel(bau.get(i) || 0) : dir === 3 || dir === 2 ? KACHELTAB[b * 6 + dir] : seite(b, i, dir), gleich = ecken(i, dir);
        if (!gleich || spiegel)   // die Wasseroberfläche bleibt in einzelnen Feldern: An ungleich großen Flächen rissen die Wellen sonst Spalten auf
          { rechteck(dir, x, s * 16 + y, z, 1, 1, kachel, !deckt, spiegel * 14); continue; }
        // Maskenachsen: x-Seiten (z,y), y-Seiten (x,z), z-Seiten (x,y)
        let sch, u, v;
        if (dir < 2) { sch = x; u = z; v = y; } else if (dir < 4) { sch = y; u = x; v = z; } else { sch = z; u = x; v = y; }
        const m = dir * 16 + sch;
        maske[m * 256 + v * 16 + u] = (GLEICH | kachel & 255 | (kachel >> 8) << 20 | eH[0] << 8 | eG[0] << 12 | eA[0] << 16 | (deckt ? 0 : 1 << 18) | spiegel << 19) >>> 0;
        belegt[m]++;
      }
    }
  }
  for (let m = 0; m < 96; m++) {
    let rest = belegt[m];
    if (!rest) continue;
    const dir = m >> 4, sch = m & 15, ab = m * 256;
    for (let v = 0; v < 16 && rest; v++) for (let u = 0; u < 16; u++) {
      const w0 = maske[ab + v * 16 + u];
      if (w0 === 0) continue;
      let w = 1, h = 1;
      while (u + w < 16 && maske[ab + v * 16 + u + w] === w0) w++;
      if (!(w0 >> 19 & 1 && dir !== 2 && dir !== 3)) {          // Wasserspiegel-Seiten nicht senkrecht verschmelzen
        aussen: while (v + h < 16) {
          for (let k = 0; k < w; k++) if (maske[ab + (v + h) * 16 + u + k] !== w0) break aussen;
          h++;
        }
      }
      for (let q = 0; q < h; q++) maske.fill(0, ab + (v + q) * 16 + u, ab + (v + q) * 16 + u + w);
      rest -= w * h;
      eH.fill(w0 >> 8 & 15); eG.fill(w0 >> 12 & 15); eA.fill(w0 >> 16 & 3);
      let x, y, z;
      if (dir < 2) { x = sch; z = u; y = v; } else if (dir < 4) { y = sch; x = u; z = v; } else { z = sch; x = u; y = v; }
      rechteck(dir, x, s * 16 + y, z, w, h, w0 & 255 | (w0 >> 20 & 7) << 8, (w0 >> 18 & 1) === 1, (w0 >> 19 & 1) * 14);
      u += w - 1;
    }
  }
  return voll;
}

const kopf = new Int32Array(KOPF / 4);

// ein: Uint8Array mit 9 Chunks (Reihenfolge z*3+x). Rückgabe: ArrayBuffer mit Kopf, Licht und Vertexdaten
export function vernetzen(puffer, bauteile = null) {
  const ein = new Uint8Array(puffer, 0, AUFTRAG_BYTES);
  // höchste belegte Schicht suchen, darüber ist alles leer
  const wort = new Uint32Array(puffer, 0, AUFTRAG_BYTES / 4);
  let max = 0;
  for (let c = 0; c < 9; c++) {
    for (let y = D.CH - 1; y > max; y--) {
      let voll = false;
      for (let i = c * (D.VOLUMEN >> 2) + y * 64, e = i + 64; i < e; i++) if (wort[i] !== 0) { voll = true; break; }
      if (voll) { max = y; break; }
    }
  }
  reg.fill(D.KERNFELS, 0, SY);
  for (let y = 0; y <= max; y++) for (let z = 0; z < B; z++) for (let c = 0; c < 3; c++) {
    let q = ((z >> 4) * 3 + c) * D.VOLUMEN + (y << 8 | (z & 15) << 4), r = (y + 1) * SY + z * B + c * 16;
    for (let x = 0; x < 16; x++) reg[r++] = ein[q++];
  }
  reg.fill(0, (max + 2) * SY);
  // Rand der Region schließen: dort wird nicht gerechnet
  for (let y = 1; y < HY; y++) {
    const a = y * SY;
    reg.fill(D.KERNFELS, a, a + B); reg.fill(D.KERNFELS, a + SY - B, a + SY);
    for (let z = 1; z < B - 1; z++) { reg[a + z * B] = D.KERNFELS; reg[a + z * B + B - 1] = D.KERNFELS; }
  }
  bau.clear(); bettfarben.clear(); fluesse.clear();                                      // Bauteile: Paare aus (Chunk << 16 | Stelle) und Zusatz
  if (bauteile) for (let n = 0; n < bauteile.length; n += 2) {
    const w = bauteile[n], c = w >> 16, x = (c % 3) * 16 + (w & 15), z = (c / 3 | 0) * 16 + (w >> 4 & 15);
    if (x > 0 && z > 0 && x < B - 1 && z < B - 1) { const i = ((w >> 8 & 255) + 1) * SY + z * B + x, s = bauteile[n + 1]; if ((s & 63) === D.WASSERSTOFF) fluesse.set(i, D.artVon(s)); else if ((s & 63) !== D.BETTSTOFF) bau.set(i, s); else if (s >> 9 !== D.TUERKIS) bettfarben.set(i, s >> 9); }
  }
  const oben = Math.min(max, D.CH - 1);
  licht(oben);
  // Fackeln
  let q1 = 0;
  for (let i = SY, e = (oben + 2) * SY; i < e; i++) if (reg[i] === D.FACKEL) { glut[i] = D.FACKEL_LICHT; schlange[q1] = i; q1 = q1 + 1 & QM; }
  if (q1) lichtFluten(glut, 0, q1);
  if (bau.size) bauLicht();

  nOpak = nKlar = nPflanz = nBusch = 0;
  kopf.fill(0);
  for (let s = 0; s < TEILE; s++) {
    kopf[2 + s] = nOpak;
    if (s * 16 > oben) { kopf[K_VERB + s] = 0x7fff; continue; }
    kopf[K_VERB + s] = verbindungen(s, abschnitt(s));
  }
  kopf[0] = nOpak; kopf[1] = nKlar; kopf[K_ENDE] = nOpak; kopf[K_PFLANZ] = nPflanz; kopf[K_LAUB] = nBusch;

  const bytes = NETZ_AB + (nOpak + nKlar + nPflanz + nBusch) * QUAD;
  const aus = bytes <= puffer.byteLength ? puffer : new ArrayBuffer(bytes);
  new Int32Array(aus, 0, KOPF / 4).set(kopf);
  const l = new Uint8Array(aus, KOPF, LICHT);
  let n = 0;
  for (let y = 0; y < D.CH; y++) {
    if (y > oben) { l.fill(240, n); break; }
    for (let z = 0; z < 16; z++) for (let x = 0, i = (y + 1) * SY + (z + 16) * B + 16; x < 16; x++, i++) l[n++] = himmel[i] << 4 | glut[i];
  }
  const v = new Uint32Array(aus, NETZ_AB, (nOpak + nKlar + nPflanz + nBusch) * 8);
  for (let i = 0, e = nOpak * 8; i < e; i++) v[i] = opak[i];
  for (let i = 0, e = nKlar * 8, o = nOpak * 8; i < e; i++) v[o + i] = klar[i];
  for (let i = 0, e = nPflanz * 8, o = (nOpak + nKlar) * 8; i < e; i++) v[o + i] = pflanz[i];
  for (let i = 0, e = nBusch * 8, o = (nOpak + nKlar + nPflanz) * 8; i < e; i++) v[o + i] = busch[i];
  return aus;
}
