// Gegenstände, die am Boden liegen: fallen, schwimmen, werden angezogen und aufgesammelt.
import * as D from './daten.js';
import { bewege, punktFest } from './physik.js';
import { eins, schiebe, skaliere, drehY } from './raum.js';
import { nassBei, stroemung } from './wasser.js';
const strom = [0, 0];

const MAX = 240, DAUER = 300, SOG = 1.9, NAH = 0.75;   // Dauer in Sekunden, bis Liegengebliebenes verschwindet

class Stueck {
  constructor() { this.da = false; this.id = this.n = 0; this.x = this.y = this.z = this.vx = this.vy = this.vz = 0; this.b = 0.12; this.h = 0.25; this.amBoden = this.stoss = false; this.alter = 0; this.warte = 0; this.dreh = 0; }
}

export class Beute {
  constructor(dinge) { this.dinge = dinge; this.liste = []; for (let i = 0; i < MAX; i++) this.liste.push(new Stueck()); this.uhr = 0; }
  leeren() { for (const s of this.liste) s.da = false; }
  lade(daten) { this.leeren(); for (const d of daten || []) if (D.DINGE[d.id] && d.n > 0) { const s = this.neu(d.id, d.n, d.x, d.y, d.z); s.vx = s.vy = s.vz = 0; s.alter = d.alter || 0; } }
  daten() { const a = []; for (const s of this.liste) if (s.da) a.push({ id: s.id, n: s.n, x: s.x, y: s.y, z: s.z, alter: s.alter }); return a; }
  neu(id, n, x, y, z) {
    let s = null; for (const q of this.liste) { if (!q.da) { s = q; break; } if (s === null || q.alter > s.alter) s = q; }
    s.da = true; s.id = id; s.n = n; s.x = x; s.y = y; s.z = z; s.vx = (Math.random() - 0.5) * 2; s.vz = (Math.random() - 0.5) * 2; s.vy = 2.6; s.alter = 0; s.warte = 0.45; s.flug = 0; s.dreh = Math.random() * 6; s.amBoden = false; return s;
  }
  // gleiche Stücke dicht beieinander werden zu einem Stapel
  sammeln() {
    for (let i = 0; i < MAX; i++) { const a = this.liste[i]; if (!a.da) continue; const max = D.DINGE[a.id].stapel;
      for (let j = i + 1; j < MAX; j++) { const b = this.liste[j]; if (!b.da || b.id !== a.id || a.n + b.n > max || Math.abs(a.x - b.x) > 0.8 || Math.abs(a.y - b.y) > 0.6 || Math.abs(a.z - b.z) > 0.8) continue; a.n += b.n; a.alter = Math.min(a.alter, b.alter); a.warte = Math.max(a.warte, b.warte); b.da = false; } }
  }
  // nimm(id, n) legt ins Inventar und gibt den Rest zurück; passt(id) = ist überhaupt Platz?
  schritt(dt, welt, sp, lebt, passt, nimm) {
    this.uhr -= dt; if (this.uhr <= 0) { this.uhr = 0.7; this.sammeln(); }
    for (let i = 0; i < MAX; i++) {
      const s = this.liste[i]; if (!s.da) continue;
      const ix = Math.floor(s.x), iz = Math.floor(s.z); if (!welt.bereit(ix, iz)) continue;
      s.alter += dt; s.dreh += dt * 1.6; if (s.warte > 0) s.warte -= dt;
      if (s.alter > DAUER || s.y < -5) { s.da = false; continue; }
      if (s.flug > 0) { s.flug -= dt; s.vy -= 20 * dt; bewege(welt, s, dt); continue; }   // vom Angelhaken in hohem Bogen zum Spieler
      const dx = sp.x - s.x, dy = sp.y + 0.7 - s.y, dz = sp.z - s.z, w = Math.hypot(dx, dy, dz);
      if (lebt && s.warte <= 0 && w < SOG && passt(s.id)) {   // fliegt dem Spieler zu
        if (w < NAH) { s.n = nimm(s.id, s.n); if (s.n <= 0) { s.da = false; continue; } s.warte = 1; }
        const v = 7.5 / Math.max(w, 0.2), z = Math.min(1, dt * 12); s.vx += (dx * v - s.vx) * z; s.vy += (dy * v - s.vy) * z; s.vz += (dz * v - s.vz) * z;
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; continue;
      }
      const drin = welt.roh(ix, Math.floor(s.y + 0.12), iz), nass = nassBei(welt, s.x, s.y + 0.12, s.z);
      if (D.FEST[drin] && s.y + 0.12 < Math.floor(s.y + 0.12) + D.HOEHE[drin] && (D.FORM[drin] !== D.F_BAU || punktFest(welt, s.x, s.y + 0.12, s.z))) { s.y += dt * 5; s.vx = s.vy = s.vz = 0; continue; }   // zugebaut: nach oben heraus
      if (nass) { const z = Math.min(1, dt * 4); stroemung(welt, ix, Math.floor(s.y + 0.12), iz, strom); s.vx += (strom[0] * 2.2 - s.vx) * z * 0.5; s.vz += (strom[1] * 2.2 - s.vz) * z * 0.5; s.vy += ((nassBei(welt, s.x, s.y + 0.4, s.z) ? 1.3 : -0.1) - s.vy) * z; } else {
        s.vy = Math.max(-30, s.vy - 20 * dt); const z = Math.min(1, dt * (s.amBoden ? 9 : 0.6)); s.vx -= s.vx * z; s.vz -= s.vz * z;
      }
      bewege(welt, s, dt);
    }
  }
  zeichne(welt) {
    const g = this.dinge.grafik, m = this.dinge.knochen; let an = false;
    for (let i = 0; i < MAX; i++) {
      const s = this.liste[i]; if (!s.da) continue;
      const x = s.x - g.kx, y = s.y - g.ky, z = s.z - g.kz; if (x * x + y * y + z * z > 3000 || !g.imBild(x - 0.4, y - 0.1, z - 0.4, x + 0.4, y + 0.8, z + 0.4)) continue;
      if (!an) { an = true; g.dingBeginn(); }
      const l = welt.lichtBei(Math.floor(s.x), Math.floor(s.y + 0.2), Math.floor(s.z)), n = this.dinge.hole(s.id), k = n.wuerfel ? 0.26 : 0.42;
      for (let q = 0, e = s.n > 32 ? 3 : s.n > 1 ? 2 : 1; q < e; q++) {   // Stapel zeigt man als zwei oder drei Stück
        eins(m); schiebe(m, x, y + k / 2 + 0.05 + Math.sin(s.dreh * 1.3) * 0.04, z); drehY(m, s.dreh); schiebe(m, q * 0.07, q * 0.05, q * 0.08); skaliere(m, k); this.dinge.zeichne(s.id, l >> 4, l & 15);
      }
    }
    if (an) g.dingEnde();
  }
}
