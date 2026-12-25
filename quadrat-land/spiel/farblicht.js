// Farbiges Raumlicht: hinter buntem Glas nimmt das Licht dessen Farbe an und verliert sie mit der Entfernung wieder.
// Ein kleines Raster rund um die Kamera hält je Feld Farbe und Stärke; der Renderer tönt damit Himmels- und Fackellicht.
// Die Sonnenflecken entstehen getrennt davon in der Schattenkarte (grafik.js).
import * as D from './daten.js';
export const FX = 64, FY = 48, FZ = 64;
const SX = 1, SY = FX * FZ, SZ = FX, SCHRITT = [SX, -SX, SY, -SY, SZ, -SZ], RX = [1, -1, 0, 0, 0, 0], RY = [0, 0, 1, -1, 0, 0], RZ = [0, 0, 0, 0, 1, -1], HOECHST = 24000;
const STAERKE = [0.6, 0.58, 0.54, 0.48, 0.41, 0.34, 0.27, 0.21, 0.155, 0.11, 0.07, 0.04, 0.02];
// Durchlass je Glasfarbe, 0..1: reiner Farbton, dunkle Gläser schlucken mehr
export const DURCHLASS = D.FARBEN.map(([, , f]) => { const m = Math.max(...f), hell = Math.pow(m / 255, 0.6), satt = 0.94; return f.map(c => hell * (1 - satt + satt * Math.pow(c / m, 1.15))); });
const RAUM = DURCHLASS.map(f => { const m = Math.max(...f); return f.map(c => (0.22 + 0.78 * c / m) * (0.45 + 0.55 * m)); });   // gestreutes Licht ist blasser als der Sonnenfleck
const SONNE = new Float32Array(16), FACKEL = new Float32Array(16); for (let i = 1; i < 16; i++) { SONNE[i] = Math.pow(0.83, 15 - i); FACKEL[i] = Math.pow(0.84, 14 - i); }

// buntes Glas eines Chunks: Paare aus Stelle und Farbnummer, null = keines
export function bunteStellen(zusatz) {
  let l = null; if (zusatz !== null) for (const [i, s] of zusatz) { const f = (s & 63) - D.BUNTGLAS; if (f >= 0 && f < D.FARBMENGE) (l ||= []).push(i, f); }
  return l;
}

export class Farblicht {
  constructor(welt, grafik) {
    this.welt = welt; this.grafik = grafik; const n = FX * FY * FZ; this.werte = new Uint8Array(n * 4); this.summe = new Float32Array(n * 4); this.marke = new Uint32Array(n); this.stand = 0; this.merkHell = new Float32Array(n); this.merkMarke = new Uint32Array(n);
    this.jetzt = new Int32Array(HOECHST); this.dann = new Int32Array(HOECHST); this.alle = new Int32Array(HOECHST); this.uhr = 0; this.merk = ''; this.zeit = 0;
  }
  schritt(dt) {
    this.uhr -= dt; if (this.uhr > 0) return; this.uhr = 0.12;
    const g = this.grafik, w = this.welt, cx = Math.floor(g.kx) >> 4, cz = Math.floor(g.kz) >> 4; let da = false;
    for (let z = -2; z <= 2 && !da; z++) for (let x = -2; x <= 2; x++) { const c = w.chunkBei(cx + x, cz + z); if (c !== null && c.bunt !== null) { da = true; break; } }
    if (!da || g.voll) { g.farbDa = false; this.merk = ''; return; }
    const ox = (Math.floor(g.kx) >> 3 << 3) - FX / 2, oy = (Math.floor(g.ky) >> 3 << 3) - FY / 2, oz = (Math.floor(g.kz) >> 3 << 3) - FZ / 2, tag = Math.round((g.tag[0] * 0.3 + g.tag[1] * 0.6 + g.tag[2] * 0.1) * 14);
    const merk = ox + ',' + oy + ',' + oz + ',' + tag + ',' + w.lichtStand; if (merk === this.merk) return; this.merk = merk;
    const t = performance.now(); this.rechne(ox, oy, oz, tag / 14); this.zeit = performance.now() - t; this.uhr = 0.12 + this.zeit / 30;   // sehr viel Glas: seltener rechnen
  }
  hell(x, y, z, tag) { const l = this.welt.lichtBei(x, y, z); return tag * SONNE[l >> 4] + 0.9 * FACKEL[l & 15]; }
  rechne(ox, oy, oz, tag) {
    const w = this.welt, S = this.summe, M = this.marke, W = this.werte, alle = this.alle, st = ++this.stand; let jetzt = this.jetzt, dann = this.dann, n = 0, gesamt = 0; W.fill(0);
    const offen = (x, y, z) => { const b = w.roh(x, y, z); return D.DAEMPFUNG[b] !== 255 && !(b === D.BAU_OFFEN && D.istGlas(w.zusatz(x, y, z) & 63)); };
    const innen = (x, y, z) => x > 0 && y > 0 && z > 0 && x < FX - 1 && y < FY - 1 && z < FZ - 1;   // der Rand bleibt leer
    const gib = (i, f, m) => { const o = i * 4; if (M[i] !== st) { M[i] = st; S[o] = S[o + 1] = S[o + 2] = S[o + 3] = 0; dann[n++] = i; } S[o] += f[0] * m; S[o + 1] += f[1] * m; S[o + 2] += f[2] * m; S[o + 3] += m; };
    // Helligkeit eines Feldes, 9 = zu; jedes wird nur einmal nachgeschlagen
    const H = this.merkHell, HM = this.merkMarke, licht = (i, x, y, z) => { if (HM[i] !== st) { HM[i] = st; H[i] = offen(x + ox, y + oy, z + oz) ? this.hell(x + ox, y + oy, z + oz, tag) : 9; } return H[i]; };
    // Ausgang: die dunklere Seite jeder Scheibe
    for (let cz = oz >> 4; cz <= oz + FZ - 1 >> 4; cz++) for (let cx = ox >> 4; cx <= ox + FX - 1 >> 4; cx++) {
      const c = w.chunkBei(cx, cz); if (c === null || c.bunt === null) continue;
      for (let q = 0; q < c.bunt.length && n < HOECHST - 8; q += 2) {
        const i = c.bunt[q], x = cx * 16 + (i & 15), y = i >> 8, z = cz * 16 + (i >> 4 & 15), f = RAUM[c.bunt[q + 1]], o = ((y - oy) * SY + (z - oz) * SZ + x - ox) * 4;
        if (innen(x - ox, y - oy, z - oz)) { for (let k = 0; k < 3; k++) W[o + k] = f[k] * 90; W[o + 3] = 90; }   // in der Laibung halb so stark, dann springt die Farbe an der Fensterkante nicht
        for (let a = 0; a < 6; a += 2) {
          const h0 = this.hell(x + RX[a], y + RY[a], z + RZ[a], tag), h1 = this.hell(x - RX[a], y - RY[a], z - RZ[a], tag), d = h0 - h1; if (a === 2 ? d < -0.02 : Math.abs(d) < 0.02) continue;   // von oben zählt auch gleich helles Licht
          const s = d >= 0 ? -1 : 1, nx = x + RX[a] * s, ny = y + RY[a] * s, nz = z + RZ[a] * s; if (!innen(nx - ox, ny - oy, nz - oz) || !offen(nx, ny, nz)) continue;
          if (a === 2 && w.lichtBei(x, y + 1, z) < 16) continue; gib((ny - oy) * SY + (nz - oz) * SZ + nx - ox, f, 1);
        }
      }
    }
    for (let k = 0; k < STAERKE.length && n > 0; k++) {
      [jetzt, dann] = [dann, jetzt]; const m = n; n = 0; const e = STAERKE[k];
      for (let q = 0; q < m; q++) { const i = jetzt[q], o = i * 4, s = 1 / S[o + 3]; S[o] *= s; S[o + 1] *= s; S[o + 2] *= s; S[o + 3] = 1; for (let c = 0; c < 3; c++) W[o + c] = S[o + c] * e * 255; W[o + 3] = e * 255; if (gesamt < HOECHST) alle[gesamt++] = i; }
      if (k === STAERKE.length - 1 || gesamt >= HOECHST) break;
      for (let q = 0; q < m && n < HOECHST - 8; q++) {
        const i = jetzt[q], x = i % FX, z = (i / FX | 0) % FZ, y = i / SY | 0, h = licht(i, x, y, z), f = [S[i * 4], S[i * 4 + 1], S[i * 4 + 2]];
        for (let a = 0; a < 6; a++) {
          const j = i + SCHRITT[a]; if (M[j] === st && W[j * 4 + 3] > 0) continue; const nx = x + RX[a], ny = y + RY[a], nz = z + RZ[a]; if (!innen(nx, ny, nz)) continue;
          if (M[j] !== st) { const hn = licht(j, nx, ny, nz); if (a === 3 ? hn > h + 0.01 : hn > h - 0.004) continue; }   // Licht läuft nur ins Dunklere
          gib(j, f, a === 3 ? 1.5 : 1);
        }
      }
    }
    // Übergänge zwischen zwei Fensterfarben glätten
    for (let mal = 0; mal < 2; mal++) for (let q = 0; q < gesamt; q++) {
      const i = alle[q], o = i * 4; let r = W[o] * 2, g = W[o + 1] * 2, b = W[o + 2] * 2, a = W[o + 3] * 2, z = 2;
      for (let d = 0; d < 6; d++) { const p = (i + SCHRITT[d]) * 4; if (W[p + 3] === 0) continue; r += W[p]; g += W[p + 1]; b += W[p + 2]; a += W[p + 3]; z++; }
      W[o] = r / z; W[o + 1] = g / z; W[o + 2] = b / z; W[o + 3] = a / z;
    }
    this.felder = gesamt; if (gesamt > 0) this.grafik.farbraum(W, ox, oy, oz); else this.grafik.farbDa = false;
  }
}
