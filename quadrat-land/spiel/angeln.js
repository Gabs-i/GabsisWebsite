// Angeln: Schwimmer auswerfen, auf den Biss warten, im richtigen Moment einholen.
import * as D from './daten.js';
import { Netz, eins, schiebe, skaliere, drehY, drehZ } from './raum.js';
import { ARTEN } from './kreaturen.js';
import { BERGE, ALPEN, GLETSCHER, BERGWALD, FICHTENWALD, SCHNEEGEBIET, SEE, SEICHT, MOOR, AUWALD } from './welt-gen.js';

const REICHT = 26, zufall = (a, b) => a + Math.random() * (b - a);
export const RUHT = 0, FLIEGT = 1, SCHWIMMT = 2;
// Gewichte für Forelle, Lachs, Hecht und Karpfen je Lebensraum
const FANG = { [BERGE]: [8, 3, 0, 0], [ALPEN]: [9, 1, 0, 0], [GLETSCHER]: [9, 1, 0, 0], [BERGWALD]: [7, 3, 0, 0], [FICHTENWALD]: [6, 3, 1, 1], [SCHNEEGEBIET]: [5, 5, 1, 0], [SEE]: [2, 3, 4, 4], [SEICHT]: [1, 2, 4, 5], [MOOR]: [0, 0, 4, 6], [AUWALD]: [2, 2, 4, 4] }, SONST = [3, 3, 2, 3];
function lose(g) { let r = Math.random() * g.reduce((a, b) => a + b, 0); for (let i = 0; i < g.length; i++) if ((r -= g[i]) < 0) return i; return 0; }
// Beifang: Unrat und selten ein kleiner Schatz
const UNRAT = [[D.STOCK, 4], [D.ZWEIGE, 3], [D.SEEGRAS_NIEDRIG, 3], [D.WASSERLINSEN, 2], [D.EIMER, 1], [D.WOLLE, 1], [D.FLUSSKIESEL, 2]], SCHATZ = [[D.KRISTALLERZ, 2], [D.GOLDBARREN, 3], [D.EISENBARREN, 4], [D.KUPFERBARREN, 4]];

export class Angel {
  constructor(grafik, splitter, klang) {
    this.grafik = grafik; this.splitter = splitter; this.klang = klang; this.ist = RUHT; this.x = this.y = this.z = this.vx = this.vy = this.vz = 0; this.warte = 0; this.biss = 0; this.zuck = 0; this.uhr = 0; this.fisch = null; this.spitze = [0, 0, 0]; this.m = new Float32Array(160);
    const K = D.KACHEL, n = new Netz(); n.quader(-0.5, -0.15, -0.5, 1, 0.55, 1, 0, () => [K.weiss, 0.5, 0.3]).quader(-0.5, 0.4, -0.5, 1, 0.5, 1, 0, () => [K.rot, 0.5, 0.3]).quader(-0.13, 0.9, -0.13, 0.26, 0.5, 0.26, 0, () => [K.rot, 0.2, 0.2]); this.schwimmer = n.fertig(grafik);
    this.faden = new Netz().quader(-0.5, -0.5, 0, 1, 1, 1, 0, () => [K.weiss, 0.1, 0.1]).fertig(grafik);
  }
  weg() { this.ist = RUHT; this.biss = 0; this.fisch = null; }
  wirf(x, y, z, fx, fy, fz) { this.ist = FLIEGT; this.x = x + fx * 0.6; this.y = y + fy * 0.6 + 0.1; this.z = z + fz * 0.6; this.vx = fx * 12.5; this.vy = fy * 11 + 4.2; this.vz = fz * 12.5; this.biss = 0; this.uhr = 0; this.fisch = null; this.klang.spiele('wurf', 0.6, 0.95 + Math.random() * 0.1); }
  neuWarten(regen) { this.warte = zufall(5, 19) * (regen ? 0.6 : 1); this.biss = 0; this.zuck = zufall(0.8, 3); this.fisch = null; }
  schritt(dt, welt, sp, regen, kreaturen) {
    if (this.ist === RUHT) return; this.uhr += dt; const w = welt, ix = Math.floor(this.x), iz = Math.floor(this.z);
    if (Math.hypot(sp.x - this.x, sp.y - this.y, sp.z - this.z) > REICHT || !w.bereit(ix, iz) || this.y < 1) { this.weg(); return; }
    const licht = () => w.lichtBei(ix, Math.min(D.CH - 1, Math.floor(this.y + 0.5)), iz);
    if (this.ist === FLIEGT) {
      this.vy -= 15 * dt; const nx = this.x + this.vx * dt, ny = this.y + this.vy * dt, nz = this.z + this.vz * dt, b = w.roh(Math.floor(nx), Math.floor(ny), Math.floor(nz));
      if (D.NASS[b]) { this.x = nx; this.y = ny; this.z = nz; this.ist = SCHWIMMT; this.vx = this.vz = 0; this.vy *= 0.3; this.splitter.platsch(nx, Math.floor(ny) + 0.9, nz, licht(), 0.3); this.klang.bei('platsch', nx, ny, nz, 0.35, 'sonst', 1.7); this.neuWarten(regen); return; }
      if (D.FEST[b]) { if (D.FEST[w.roh(Math.floor(nx), Math.floor(this.y), iz)] || D.FEST[w.roh(ix, Math.floor(this.y), Math.floor(nz))]) this.vx = this.vz = 0; if (D.FEST[w.roh(ix, Math.floor(ny), iz)]) { this.vx = this.vy = this.vz = 0; } return; }
      this.x = nx; this.y = ny; this.z = nz; return;
    }
    let o = Math.floor(this.y); if (!D.NASS[w.roh(ix, o, iz)] && !D.NASS[w.roh(ix, o - 1, iz)]) { this.ist = FLIEGT; this.vy = 0; return; }
    while (D.NASS[w.roh(ix, o + 1, iz)]) o++; if (!D.NASS[w.roh(ix, o, iz)]) o--; const spiegel = o + 0.9 + Math.sin(this.uhr * 2.1) * 0.025;
    this.vy += ((spiegel - 0.06 - (this.biss > 0 ? 0.28 : 0) - this.y) * 26 - this.vy * 5) * dt; this.y += this.vy * dt;
    if (this.biss > 0) { this.biss -= dt; if (Math.random() < dt * 14) this.splitter.platsch(this.x, spiegel, this.z, licht(), 0.12); if (this.biss <= 0) { this.neuWarten(regen); this.klang.bei('platsch', this.x, this.y, this.z, 0.2, 'sonst', 1.9); } return; }
    this.warte -= dt;
    if (this.warte < 2.2 && this.fisch === null) this.fisch = Math.random() * 6.28;   // eine Spur aus Bläschen kommt auf den Schwimmer zu
    if (this.warte < 2.2 && Math.random() < dt * 22) { const r = Math.max(0, this.warte) * 1.5, a = this.fisch + Math.sin(this.warte * 3) * 0.25, x = this.x + Math.cos(a) * r, z = this.z + Math.sin(a) * r; if (D.NASS[w.roh(Math.floor(x), o, Math.floor(z))]) this.splitter.schaum(x, spiegel, z, licht()); }
    this.zuck -= dt; if (this.zuck <= 0 && this.warte > 2.5) { this.zuck = zufall(1.5, 5); this.vy -= 0.5; if (Math.random() < 0.5) this.splitter.schaum(this.x, spiegel, this.z, licht()); }   // zaghaftes Zupfen
    if (this.warte <= 0) { this.biss = 1.25; this.vy = -2.6; this.splitter.platsch(this.x, spiegel, this.z, licht(), 0.45); this.klang.bei('biss', this.x, this.y, this.z, 0.9, 'sonst', 1); }
  }
  // Einholen: liefert { id, n, fisch } oder null, wenn nichts dran war
  hole(gen, welt, kreaturen) {
    const dran = this.ist === SCHWIMMT && this.biss > 0; this.ist = RUHT; this.klang.spiele('kurbel', 0.5, 1); if (!dran) return null; this.biss = 0;
    const r = Math.random(); if (r < 0.1) return { id: UNRAT[lose(UNRAT.map(u => u[1]))][0], n: 1, fisch: -1 }; if (r < 0.14) return { id: SCHATZ[lose(SCHATZ.map(u => u[1]))][0], n: 1, fisch: -2 };
    let q = 150, da = null; for (const w of kreaturen.liste) if (w.da && !w.bleibt && w.tot <= 0 && w.klein <= 0 && ARTEN[w.art].fisch) { const e = (w.x - this.x) ** 2 + (w.y - this.y) ** 2 + (w.z - this.z) ** 2; if (e < q) { q = e; da = w; } }
    gen.spalte(Math.floor(this.x), Math.floor(this.z)); let i = lose(FANG[gen.biom] || SONST); if (da) { i = da.art - 14; da.da = false; }   // schwimmt ein Fisch in der Nähe, hat genau der gebissen
    return { id: D.FISCH_ROH + i, n: 1, fisch: i };
  }
  // (sx, sy, sz) = Rutenspitze in der Welt
  zeichne(welt, sx, sy, sz) {
    if (this.ist === RUHT) return; const g = this.grafik, m = this.m, l = welt.lichtBei(Math.floor(this.x), Math.min(D.CH - 1, Math.floor(this.y + 0.6)), Math.floor(this.z)), h = l >> 4, f = l & 15; g.dingBeginn();
    eins(m); schiebe(m, this.x - g.kx, this.y - g.ky, this.z - g.kz); drehY(m, this.uhr * 0.6); drehZ(m, this.ist === FLIEGT ? this.uhr * 9 : Math.sin(this.uhr * 1.7) * 0.14); skaliere(m, 0.13); g.ding(this.schwimmer, m, h, f, g.tBlock);
    const N = 10, ex = this.x, ey = this.y + 0.17, ez = this.z, d = Math.hypot(ex - sx, ey - sy, ez - sz), hang = this.biss > 0 ? 0 : Math.min(1.1, d * 0.07); let ax = sx, ay = sy, az = sz;
    for (let i = 1; i <= N; i++) {
      const t = i / N, bx = sx + (ex - sx) * t, by = sy + (ey - sy) * t - Math.sin(t * Math.PI) * hang, bz = sz + (ez - sz) * t, vx = bx - ax, vy = by - ay, vz = bz - az, r = Math.hypot(vx, vz) || 1, weit = Math.hypot((ax + bx) / 2 - g.kx, (ay + by) / 2 - g.ky, (az + bz) / 2 - g.kz), k = 0.0016 * Math.max(1, weit) + 0.0015, v = Math.hypot(vx, vy, vz) || 1;
      m[0] = vz / r * k; m[1] = 0; m[2] = -vx / r * k; m[3] = 0; m[4] = -vx * vy / (r * v) * k; m[5] = r / v * k; m[6] = -vz * vy / (r * v) * k; m[7] = 0; m[8] = vx; m[9] = vy; m[10] = vz; m[11] = 0; m[12] = ax - g.kx; m[13] = ay - g.ky; m[14] = az - g.kz; m[15] = 1;
      g.ding(this.faden, m, h, f, g.tBlock); ax = bx; ay = by; az = bz;
    }
    g.dingEnde();
  }
}
