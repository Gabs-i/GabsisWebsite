// Splitter: Bröckchen beim Abbauen, Spritzer und Luftblasen im Wasser, Spritzer beim Aufschlag von Regentropfen.
import * as D from './daten.js';
import { SPLITTERZAHL as MAX } from './grafik.js';

const F = 14;                                       // x y z vx vy vz Leben Größe u v Schicht Himmelslicht Fackellicht Art
const TROPFEN = 1, BLASE = 2, SCHAUM = 3, HERZ = 4;            // Arten, 0 = Bröckchen
export class Splitter {
  constructor(grafik) { this.grafik = grafik; this.d = new Float32Array(MAX * F); this.n = 0; this.aus = new Float32Array(MAX * 10); }
  leeren() { this.n = 0; }
  neu(x, y, z, vx, vy, vz, leben, gross, schicht, licht, art = 0) {
    const d = this.d; let o = this.n * F; if (this.n >= MAX) o = Math.floor(Math.random() * MAX) * F; else this.n++;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = leben; d[o + 7] = gross;
    d[o + 8] = Math.floor(Math.random() * 14) / 16; d[o + 9] = Math.floor(Math.random() * 14) / 16; d[o + 10] = schicht; d[o + 11] = licht >> 4; d[o + 12] = licht & 15; d[o + 13] = art;
  }
  kachel(b) { const k = D.BLOECKE[b].k; return k.length > 3 ? k[2] : k[Math.random() < 0.7 ? 2 : 1]; }
  // Block zerspringt; k = sein Kasten [x, y, z, Breite, Höhe, Tiefe] im Feld
  bruch(x, y, z, b, k, licht) {
    const n = k[3] * k[4] * k[5] > 0.7 ? 46 : 22;
    for (let i = 0; i < n; i++) {
      const a = Math.random(), c = Math.random(), e = Math.random();
      this.neu(x + k[0] + a * k[3], y + k[1] + c * k[4], z + k[2] + e * k[5], (a - 0.5) * 3.4 + (Math.random() - 0.5), c * 2.6 + Math.random() * 1.4, (e - 0.5) * 3.4 + (Math.random() - 0.5), 0.45 + Math.random() * 0.75, 0.07 + Math.random() * 0.07, this.kachel(b), licht);
    }
  }
  // einzelne Bröckchen an der getroffenen Seite
  schlag(x, y, z, nx, ny, nz, b, k, licht) {
    for (let i = 0; i < 3; i++) {
      const p = q => 0.12 + Math.random() * 0.76, a = nx ? (nx > 0 ? 1.04 : -0.04) : p(), c = ny ? (ny > 0 ? 1.04 : -0.04) : p(), e = nz ? (nz > 0 ? 1.04 : -0.04) : p();
      this.neu(x + k[0] + a * k[3], y + k[1] + c * k[4], z + k[2] + e * k[5], nx * (0.6 + Math.random()) + (Math.random() - 0.5) * 1.2, 0.7 + Math.random() * 1.4, nz * (0.6 + Math.random()) + (Math.random() - 0.5) * 1.2, 0.35 + Math.random() * 0.45, 0.05 + Math.random() * 0.06, this.kachel(b), licht);
    }
  }
  spritzer(x, y, z, licht) { this.neu(x, y + 0.04, z, (Math.random() - 0.5) * 1.1, 1 + Math.random() * 0.8, (Math.random() - 0.5) * 1.1, 0.16 + Math.random() * 0.12, 0.045, D.KACHEL.wasser, licht); }
  // Wasser spritzt auf: wucht 0.2 (Schwimmzug) bis 2 (Sprung aus großer Höhe)
  platsch(x, y, z, licht, wucht) {
    for (let i = 0, n = Math.round(8 + wucht * 26); i < n; i++) {
      const a = Math.random() * 6.283, r = 0.15 + Math.random() * 0.35, v = (0.6 + Math.random() * 1.7) * (0.5 + wucht * 0.6), weiss = Math.random() < 0.45;
      this.neu(x + Math.cos(a) * r, y + 0.04, z + Math.sin(a) * r, Math.cos(a) * v, (1.6 + Math.random() * 3) * (0.45 + wucht * 0.55), Math.sin(a) * v, 0.5 + Math.random() * 0.6, 0.035 + Math.random() * 0.05, weiss ? D.KACHEL.schnee : D.KACHEL.wasser, licht, TROPFEN);
    }
  }
  blase(x, y, z, licht, vx = 0, vy = 0, vz = 0) { this.neu(x, y, z, vx + (Math.random() - 0.5) * 0.7, vy + 0.4, vz + (Math.random() - 0.5) * 0.7, 1.2 + Math.random() * 1.6, 0.025 + Math.random() * 0.045, D.KACHEL.schnee, licht, BLASE); }
  herz(x, y, z, licht) { this.neu(x, y, z, (Math.random() - 0.5) * 0.3, 0.9, (Math.random() - 0.5) * 0.3, 1.1 + Math.random() * 0.5, 0.24, D.KACHEL.herz, licht, HERZ); }
  schaum(x, y, z, licht) { this.neu(x, y, z, (Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5, 0.5 + Math.random() * 0.9, 0.04 + Math.random() * 0.05, D.KACHEL.schnee, licht, SCHAUM); }
  schritt(dt, welt) {
    const d = this.d; let ziel = 0;
    for (let i = 0; i < this.n; i++) {
      const o = i * F; if ((d[o + 6] -= dt) <= 0) continue;
      const art = d[o + 13];
      if (art) {
        const nass = D.NASS[welt.roh(Math.floor(d[o]), Math.floor(d[o + 1]), Math.floor(d[o + 2]))] === 1;
        if (art === BLASE) { if (!nass) continue; d[o + 4] += (1.7 - d[o + 4]) * Math.min(1, dt * 4) + 16 * dt; d[o + 3] += Math.sin(d[o + 6] * 9 + i) * dt * 1.2; d[o + 3] *= 1 - dt * 1.5; d[o + 5] *= 1 - dt * 1.5; }
        else if (art === SCHAUM) { d[o + 4] = 16 * dt; d[o + 3] *= 1 - dt * 2; d[o + 5] *= 1 - dt * 2; }
        else if (art === HERZ) d[o + 4] = Math.max(0.35, d[o + 4] - dt * 0.5) + 16 * dt;
        else if (nass && d[o + 4] < 0) continue;
      }
      d[o + 4] -= 16 * dt; const x = d[o] + d[o + 3] * dt, y = d[o + 1] + d[o + 4] * dt, z = d[o + 2] + d[o + 5] * dt, fest = (a, b, c) => D.FEST[welt.roh(Math.floor(a), Math.floor(b), Math.floor(c))] === 1, drin = fest(d[o], d[o + 1], d[o + 2]);
      if (drin || !fest(x, d[o + 1], d[o + 2])) d[o] = x; else d[o + 3] *= -0.2;
      if (drin || !fest(d[o], y, d[o + 2])) d[o + 1] = y; else { d[o + 4] = 0; d[o + 3] *= 0.6; d[o + 5] *= 0.6; }
      if (drin || !fest(d[o], d[o + 1], z)) d[o + 2] = z; else d[o + 5] *= -0.2;
      if (ziel !== i) d.copyWithin(ziel * F, o, o + F); ziel++;
    }
    this.n = ziel;
  }
  zeichne() {
    const d = this.d, a = this.aus, g = this.grafik;
    for (let i = 0; i < this.n; i++) { const o = i * F, p = i * 10; a[p] = d[o] - g.kx; a[p + 1] = d[o + 1] - g.ky; a[p + 2] = d[o + 2] - g.kz; a[p + 3] = d[o + 7] * Math.min(1, Math.max(0, Math.hypot(a[p], a[p + 1], a[p + 2]) * 1.3 - 0.45)); const herz = d[o + 13] === HERZ; a[p + 4] = herz ? 0 : d[o + 8]; a[p + 5] = herz ? 0 : d[o + 9]; a[p + 6] = d[o + 10]; a[p + 7] = herz ? 1 : 0.125; a[p + 8] = d[o + 11]; a[p + 9] = d[o + 12]; }
    g.splitter(a, this.n);
  }
}
