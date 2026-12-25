// Wetter: wechselt zwischen trocken und Niederschlag. In kalten und hohen Lagen fällt Schnee, sonst Regen, in der Wüste nichts.
import * as D from './daten.js';
import { WUESTE, STEPPE, SCHNEEGEBIET, ALPEN, GLETSCHER } from './welt-gen.js';

const R = 10;
export const SCHNEEGRENZE = 82;                     // in älteren Welten; neue Landschaften geben ihre eigene vor
export const niederschlag = (biom, y, grenze = SCHNEEGRENZE) => biom === WUESTE || biom === STEPPE ? 0 : biom === SCHNEEGEBIET || biom === ALPEN || biom === GLETSCHER || y >= grenze ? 2 : 1;   // 0 nichts, 1 Regen, 2 Schnee

export class Wetter {
  constructor(grafik) {
    this.grafik = grafik; this.nass = false; this.rest = 600; this.staerke = 0; this.hier = 0; this.zeit = 0; this.heftig = 0.5; this.dicht = 1;   // heftig: 0.3 Niesel bis 1 kräftiger Regen, dicht: eigene Einstellung
    this.n = 0; this.ort = new Float64Array(600 * 6); this.aus = new Float32Array(600 * 7); this.uhr = 0; this.lx = this.lz = 1e9; this.biom = new Uint8Array(64);
  }
  lade(d) { this.nass = !!(d && d.nass); this.rest = d && d.rest > 0 ? d.rest : 420 + Math.random() * 600; this.heftig = d && d.heftig >= 0.3 && d.heftig <= 1 ? d.heftig : 0.5; this.staerke = this.nass ? 1 : 0; this.uhr = 0; this.n = 0; this.lx = 1e9; }
  daten() { return { nass: this.nass, rest: this.rest, heftig: this.heftig }; }
  aufklaren() { this.nass = false; this.rest = 360 + Math.random() * 900; this.staerke = 0; }
  schritt(dt) {
    this.zeit = (this.zeit + dt) % 500; this.rest -= dt;
    if (this.rest <= 0) { this.nass = !this.nass; if (this.nass) this.heftig = 0.3 + 0.7 * Math.random() ** 2; this.rest = this.nass ? 100 + Math.random() * 200 : 540 + Math.random() * 1000; }   // meist leicht, selten kräftig
    this.staerke += Math.max(-dt / 10, Math.min(dt / 10, (this.nass ? 1 : 0) - this.staerke));
  }
  // Spalten rund um den Spieler: Untergrund und Art des Niederschlags
  spalten(welt, gen, x, y, z, dt) {
    this.uhr -= dt; const mx = Math.floor(x), mz = Math.floor(z);
    if (this.uhr > 0 && Math.abs(mx - this.lx) < 2 && Math.abs(mz - this.lz) < 2) return;
    this.uhr = 0.35; this.lx = mx; this.lz = mz; this.n = 0; const o = this.ort, bx = mx - R - 2 & ~3, bz = mz - R - 2 & ~3;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { gen.spalte(bx + i * 4 + 2, bz + j * 4 + 2); this.biom[j * 8 + i] = gen.biom; }
    this.hier = niederschlag(this.biom[(mz - bz >> 2) * 8 + (mx - bx >> 2)], y, gen.schneegrenze);
    if (this.staerke <= 0) return;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dz * dz > R * R + 4 || this.n >= 600) continue;
      const a = mx + dx, c = mz + dz; if (!welt.bereit(a, c)) continue;
      const art = niederschlag(this.biom[(c - bz >> 2) * 8 + (a - bx >> 2)], y, gen.schneegrenze); if (!art) continue;
      let u = D.CH - 1; while (u > 0) { const b = welt.roh(a, u, c); if (D.FEST[b] || D.NASS[b] || D.LAUB[b]) break; u--; }
      const boden = u + 1; if (boden > y + 14) continue;
      const q = this.n++ * 6; o[q] = a + 0.5; o[q + 1] = c + 0.5; o[q + 2] = Math.max(boden, y - 14); o[q + 3] = y + 15; o[q + 4] = art === 2 ? 1 : 0; o[q + 5] = ((a * 73 + c * 151) % 97 + 97) % 97 / 97;
    }
  }
  spritzer(welt, splitter) {                         // Regentropfen schlagen auf
    if (this.hier !== 1 || this.n === 0 || this.staerke < 0.4 || Math.random() > 1.2 * this.heftig * this.dicht) return;
    { const q = (Math.random() * this.n | 0) * 6, o = this.ort; if (o[q + 4] === 0) splitter.spritzer(o[q] + Math.random() - 0.5, o[q + 2], o[q + 1] + Math.random() - 0.5, 240); }
  }
  zeichne() {
    if (this.staerke <= 0 || this.n === 0 || this.dicht <= 0) return; const g = this.grafik, o = this.ort, a = this.aus;
    for (let i = 0; i < this.n; i++) { const q = i * 6, p = i * 7; a[p] = o[q] - g.kx; a[p + 1] = o[q + 1] - g.kz; a[p + 2] = o[q + 2] - g.ky; a[p + 3] = o[q + 3] - g.ky; a[p + 4] = o[q + 4]; a[p + 5] = o[q + 5]; a[p + 6] = 1; }
    g.wetter(a, this.n, this.staerke, this.zeit, this.heftig * this.dicht);
  }
}
