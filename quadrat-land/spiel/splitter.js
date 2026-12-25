// Splitter: Bröckchen beim Abbauen, Spritzer beim Aufschlag von Regentropfen.
import * as D from './daten.js';
import { SPLITTERZAHL as MAX } from './grafik.js';

const F = 13;                                       // x y z vx vy vz Leben Größe u v Schicht Himmelslicht Fackellicht
export class Splitter {
  constructor(grafik) { this.grafik = grafik; this.d = new Float32Array(MAX * F); this.n = 0; this.aus = new Float32Array(MAX * 10); }
  leeren() { this.n = 0; }
  neu(x, y, z, vx, vy, vz, leben, gross, schicht, licht) {
    const d = this.d; let o = this.n * F; if (this.n >= MAX) o = Math.floor(Math.random() * MAX) * F; else this.n++;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = leben; d[o + 7] = gross;
    d[o + 8] = Math.floor(Math.random() * 14) / 16; d[o + 9] = Math.floor(Math.random() * 14) / 16; d[o + 10] = schicht; d[o + 11] = licht >> 4; d[o + 12] = licht & 15;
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
  schritt(dt, welt) {
    const d = this.d; let ziel = 0;
    for (let i = 0; i < this.n; i++) {
      const o = i * F; if ((d[o + 6] -= dt) <= 0) continue;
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
    for (let i = 0; i < this.n; i++) { const o = i * F, p = i * 10; a[p] = d[o] - g.kx; a[p + 1] = d[o + 1] - g.ky; a[p + 2] = d[o + 2] - g.kz; a[p + 3] = d[o + 7]; a[p + 4] = d[o + 8]; a[p + 5] = d[o + 9]; a[p + 6] = d[o + 10]; a[p + 7] = 0.125; a[p + 8] = d[o + 11]; a[p + 9] = d[o + 12]; }
    g.splitter(a, this.n);
  }
}
