// Ruderboote: schwimmen auf dem Wasser, lassen sich rudern und wieder mitnehmen.
import * as D from './daten.js';
import { Netz, eins, schiebe, skaliere, drehX, drehY, drehZ, kopiere } from './raum.js';
import { bewege, strahlKasten, frei } from './physik.js';
import { nassBei, stroemung } from './wasser.js';
const strom = [0, 0];

const B = 0.62, H = 0.5, PI2 = Math.PI * 2, klemme = (v, a, b) => v < a ? a : v > b ? b : v;
export const SITZTIEFE = 0.39;                      // so weit liegen die Füße der Figur beim Sitzen unter dem Boot

export class Boote {
  constructor(grafik, splitter, klang) {
    this.grafik = grafik; this.splitter = splitter; this.klang = klang; this.liste = []; this.treffer = null; this.weit = 0; this.m = new Float32Array(160);
    // Maße in 1/16 Block, Bug nach -z. Der Rumpf verjüngt sich nach vorn und ein wenig nach hinten.
    const K = D.KACHEL, n = new Netz(), holz = () => [K.bootsholz, 1, 0.5], rand = () => [K.bootsrand, 1, 0.25], q = (f, x, y, z, b, h, t) => n.quader(x, y, z, b, h, t, 0, f);
    const spant = [[-15, 4.6], [-12, 7], [-8, 8.6], [-3, 9.2], [3, 9.2], [8, 8.4], [12, 7]];
    for (let i = 0; i < spant.length; i++) {
      const [z, w] = spant[i], t = (i < spant.length - 1 ? spant[i + 1][0] : 15) - z + 0.02, hoch = i === 0 ? 1.6 : i === 1 ? 0.7 : 0;
      q(holz, -w + 1.6, 0.8 + hoch * 0.6, z, w * 2 - 3.2, 2.6, t);                                                // Boden
      for (const s of [-1, 1]) { const x = s < 0 ? -w : w - 1.2; q(holz, x + s * -0.7, 1 + hoch * 0.6, z, 1.4, 3.4, t); q(holz, x, 3.6 + hoch * 0.6, z, 1.2, 3.4, t); q(rand, x - (s < 0 ? 0.5 : 0.1), 6.8 + hoch, z, 1.8, 0.9, t); }
    }
    for (let i = 0; i < spant.length - 1; i++) {     // Querstücke schließen den Absatz zwischen zwei verschieden breiten Spanten
      const [, a] = spant[i], [z, b] = spant[i + 1], g = Math.max(a, b), k = Math.min(a, b), h = i === 0 ? 0.42 : 0; if (g - k < 0.5) continue;
      for (const s of [-1, 1]) { const x = s < 0 ? -g + 0.05 : k - 1.2; q(holz, x, 1 + h, a < b ? z : z - 1.2, g - k + 1.15, 5.9, 1.2); q(rand, x, 6.85 + h, a < b ? z : z - 1.2, g - k + 1.15, 0.8, 1.2); }
    }
    q(holz, -4, 1, -17, 8, 6.6, 2.2); q(rand, -4.4, 7.6, -17.4, 8.8, 1.1, 2.6); q(rand, -0.8, 1.5, -18.2, 1.6, 7.8, 1.4);   // Bug
    q(holz, -6, 1, 14.4, 12, 6, 1.3); q(rand, -6.4, 6.8, 14.2, 12.8, 1, 1.8);                                     // Heck
    q(rand, -8, 4, -1.6, 16, 1, 4.6); q(rand, -7.4, 4, 9, 14.8, 1, 4); for (const s of [-1, 1]) q(rand, s * 9 - 0.6, 7.6, -4.6, 1.2, 1.5, 1.2);   // Bänke und Dollen
    this.rumpf = n.fertig(grafik);
    this.ruder = new Netz().quader(-0.45, -0.45, -8, 0.9, 0.9, 25, 0, () => [K.bootsrand, 1, 0.1]).quader(-1.7, -0.25, 13, 3.4, 0.5, 6, 0, () => [K.bootsholz, 0.4, 0.4]).fertig(grafik);
  }
  lade(daten) { this.liste = (daten || []).map(d => this.neu(d.x, d.y, d.z, d.gier)); this.treffer = null; }
  daten() { return this.liste.map(b => ({ x: b.x, y: b.y, z: b.z, gier: b.gier })); }
  neu(x, y, z, gier) { return { x, y, z, gier, vx: 0, vy: 0, vz: 0, b: B, h: H, amBoden: false, stoss: false, dreh: 0, links: 0, rechts: 0, ruht: 0, getroffen: 0, leben: 3, alt: gier, uhr: Math.random() * 6, nass: true, zugUhr: 0, zaunHoch: 2.6 }; }
  setze(welt, x, y, z, gier) {
    if (!frei(welt, x - B, y + 0.05, z - B, x + B, y + H, z + B) || this.liste.some(b => Math.abs(b.x - x) < 1.3 && Math.abs(b.z - z) < 1.3 && Math.abs(b.y - y) < 1)) return null;
    const b = this.neu(x, y, z, gier); this.liste.push(b); return b;
  }
  entferne(b) { this.liste.splice(this.liste.indexOf(b), 1); if (this.treffer === b) this.treffer = null; }
  ziele(ox, oy, oz, dx, dy, dz, weit, ohne) { this.treffer = null; this.weit = weit; for (const b of this.liste) { if (b === ohne) continue; const t = strahlKasten(ox, oy, oz, dx, dy, dz, b.x - 0.85, b.y, b.z - 0.85, b.x + 0.85, b.y + 0.55, b.z + 0.85); if (t >= 0 && t < this.weit) { this.weit = t; this.treffer = b; } } return this.treffer; }
  // steuer = { boot, vor, quer } für das Boot des Spielers
  schritt(dt, welt, steuer) {
    for (const b of this.liste) {
      if (!welt.bereit(Math.floor(b.x), Math.floor(b.z))) continue; b.uhr += dt; if (b.getroffen > 0) b.getroffen -= dt;
      const ix = Math.floor(b.x), iz = Math.floor(b.z), nass = y => nassBei(welt, b.x, y, b.z), zieht = stroemung(welt, ix, Math.floor(b.y - 0.05), iz, strom), meins = steuer.boot === b, warNass = b.nass; b.nass = nass(b.y + 0.05) || nass(b.y - 0.12);
      if (!meins && !b.stoss && !zieht && b.nass && Math.abs(b.vx) + Math.abs(b.vz) + Math.abs(b.vy) < 0.002 && b.ruht > 1) { b.ruht += dt; if (b.ruht < 3) continue; b.ruht = 1.5; } else b.ruht += dt;
      const s = Math.sin(b.gier), c = Math.cos(b.gier); let vor = meins ? steuer.vor : 0, quer = meins ? steuer.quer : 0;
      b.dreh += ((-quer * (b.nass ? 1.75 : 0.5) * (vor < 0 ? -1 : 1)) - b.dreh) * Math.min(1, dt * 3.2); b.gier = (b.gier + b.dreh * dt) % PI2;
      const entlang = -s * b.vx - c * b.vz, seit = c * b.vx - s * b.vz, zug = vor > 0 ? 0.55 + 0.9 * Math.max(0, Math.sin(b.links)) : 1;   // jeder Ruderschlag schiebt an
      const zielV = b.nass ? vor > 0 ? 6.6 * zug : vor < 0 ? -2.4 : quer ? 0.9 : 0 : vor * 0.7, v = entlang + (zielV - entlang) * Math.min(1, dt * (b.nass ? (vor ? 1.5 : 0.55) : 6)), u = seit * (1 - Math.min(1, dt * (b.nass ? 3 : 8)));
      b.vx = -s * v + c * u; b.vz = -c * v - s * u; if (zieht && b.nass) { b.vx += strom[0] * dt * 3; b.vz += strom[1] * dt * 3; }
      if (b.nass) { let o = Math.floor(b.y - 0.12); while (D.NASS[welt.roh(ix, o + 1, iz)] && o < D.CH) o++; const h = welt.flussstufe(ix, o, iz), soll = o + (h > 0 ? h * 0.109375 + 0.02 : 0.9) - 0.12 + Math.sin(b.uhr * 1.6) * 0.015; b.vy += ((soll - b.y) * 24 - b.vy * 6) * Math.min(dt, 0.05); b.vy = klemme(b.vy, -3, 3); } else b.vy = Math.max(-30, b.vy - 22 * dt);
      const vx0 = b.vx, vz0 = b.vz, tempo = Math.hypot(vx0, vz0); bewege(welt, b, dt);
      if (b.stoss && tempo > 2.6) this.klang.stoff('bruch', 'holz', b.x, b.y, b.z, Math.min(0.7, tempo * 0.09)); if (b.nass && !warNass && b.vy < -2) { this.splitter.platsch(b.x, b.y + 0.2, b.z, 230, 1); this.klang.bei('platsch', b.x, b.y, b.z, 0.6); }
      // Ruder: beide beim Vorwärtsfahren, eins beim Wenden
      const tl = vor ? 3.6 * vor : quer > 0 ? 3.2 : 0, tr = vor ? 3.6 * vor : quer < 0 ? 3.2 : 0, vl = Math.sin(b.links); b.links += tl * dt; b.rechts += (vor && !quer ? tl : tr) * dt; if (vor && !quer) b.rechts += Math.sin(b.links - b.rechts) * dt * 4;
      if (b.nass && (tl || tr) && vl <= 0.1 && Math.sin(b.links) > 0.1) this.schlag(b, -1, s, c); if (b.nass && tr && Math.sin(b.rechts) > 0.1 && Math.sin(b.rechts - tr * dt) <= 0.1) this.schlag(b, 1, s, c);
      if (b.nass && tempo > 1.5 && Math.random() < dt * tempo * 5) { const e = 0.95, w = (Math.random() - 0.5) * 0.7; this.splitter.schaum(b.x + s * e + c * w, b.y + 0.2, b.z + c * e - s * w, welt.lichtBei(ix, Math.floor(b.y + 0.8), iz)); }   // Kielwasser
    }
  }
  schlag(b, seite, s, c) { const x = b.x + c * seite * 1.25, z = b.z - s * seite * 1.25; this.splitter.platsch(x, b.y + 0.22, z, 230, 0.14); if (b.uhr - b.zugUhr > 0.35) { b.zugUhr = b.uhr; this.klang.bei('ruder', b.x, b.y, b.z, 0.55, 'sonst', 1); } }
  zeichne(welt, eigenes) {
    const g = this.grafik, m = this.m; let an = false;
    for (const b of this.liste) {
      const x = b.x - g.kx, y = b.y - g.ky, z = b.z - g.kz; if (x * x + z * z > 9000 || !g.imBild(x - 1.4, y - 0.2, z - 1.4, x + 1.4, y + 1.2, z + 1.4)) continue; if (!an) { an = true; g.dingBeginn(); }
      const l = welt.lichtBei(Math.floor(b.x), Math.floor(b.y + 0.7), Math.floor(b.z)), tempo = Math.hypot(b.vx, b.vz); if (b.getroffen > 0) g.dingTon(1, 0.25, 0.2, 0.4);
      eins(m); schiebe(m, x, y, z); drehY(m, b.gier); drehX(m, Math.sin(b.uhr * 1.3) * 0.018 + tempo * 0.008); drehZ(m, Math.sin(b.uhr * 1.1) * 0.022 + b.dreh * 0.05 + (b.getroffen > 0 ? Math.sin(b.getroffen * 40) * 0.08 : 0)); skaliere(m, 1 / 16);
      for (const s of [-1, 1]) {
        const o = s < 0 ? 16 : 32, w = s < 0 ? b.links : b.rechts, aktiv = eigenes === b ? 1 : 0; kopiere(m, o, m, 0); schiebe(m, s * 9, 9.2, -4, o);
        if (aktiv) { drehY(m, s * (G2 + 0.12 - Math.cos(w) * 0.5), o); drehX(m, 0.33 + Math.sin(w) * -0.22 * -1, o); } else { drehY(m, s * 0.1, o); drehX(m, 0.12, o); }
      }
      const h = l >> 4, f = l & 15, ein = m.slice(16, 48); g.ding(this.rumpf, m, h, f, g.tBlock); for (let i = 0; i < 2; i++) { for (let k = 0; k < 16; k++) m[k] = ein[i * 16 + k]; g.ding(this.ruder, m, h, f, g.tBlock); }
      if (b.getroffen > 0) g.dingTon(0, 0, 0, 0);
    }
    if (an) g.dingEnde();
  }
}
const G2 = Math.PI / 2;
