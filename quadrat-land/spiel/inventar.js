// Fächer, Rezepte, Ofen. Reine Spiellogik ohne Oberfläche.
import * as D from './daten.js';

export class Faecher {
  constructor(n) { this.id = new Uint8Array(n); this.n = new Uint8Array(n); this.stand = 1; }
  get laenge() { return this.id.length; }
  setze(i, id, n) { this.id[i] = n > 0 ? id : 0; this.n[i] = n > 0 ? n : 0; this.stand++; }
  // legt hinein, gibt den nicht untergebrachten Rest zurück
  lege(id, n, ab = 0, bis = this.id.length) {
    const max = D.DINGE[id].stapel;
    if (max > 1) for (let i = ab; i < bis && n > 0; i++) if (this.id[i] === id && this.n[i] < max) { const k = Math.min(n, max - this.n[i]); this.setze(i, id, this.n[i] + k); n -= k; }
    for (let i = ab; i < bis && n > 0; i++) if (this.id[i] === 0) { const k = Math.min(n, max); this.setze(i, id, k); n -= k; }
    return n;
  }
  platzFuer(id, n) {
    const max = D.DINGE[id].stapel; let p = 0;
    for (let i = 0; i < this.id.length && p < n; i++) p += this.id[i] === 0 ? max : this.id[i] === id ? max - this.n[i] : 0;
    return p >= n;
  }
  zaehle(arten) { let s = 0; for (let i = 0; i < this.id.length; i++) if (this.id[i] && arten.includes(this.id[i])) s += this.n[i]; return s; }
  nimm(arten, n) { for (let i = this.id.length - 1; i >= 0 && n > 0; i--) if (this.id[i] && arten.includes(this.id[i])) { const k = Math.min(n, this.n[i]); this.setze(i, this.id[i], this.n[i] - k); n -= k; } }
  leer() { for (let i = 0; i < this.id.length; i++) if (this.id[i]) return false; return true; }
  kopie() { const a = []; for (let i = 0; i < this.id.length; i++) a.push(this.id[i], this.n[i]); return a; }
  lade(a) { for (let i = 0; i < this.id.length; i++) { const id = a[i * 2] || 0; this.setze(i, D.DINGE[id] ? id : 0, D.DINGE[id] ? a[i * 2 + 1] : 0); } }
}

export function machbar(inv, r) { for (const z of r.zutaten) if (inv.zaehle(z.was) < z.n) return false; return true; }
export function herstellen(inv, r) {
  if (!machbar(inv, r)) return false;
  const alt = inv.kopie();
  for (const z of r.zutaten) inv.nimm(z.was, z.n);
  if (inv.lege(r.id, r.anzahl) > 0) { inv.lade(alt); return false; }   // kein Platz: nichts verbrauchen
  return true;
}

export class Truhe {
  constructor(x, y, z) { this.art = D.TRUHE; this.x = x; this.y = y; this.z = z; this.f = new Faecher(27); }
  daten() { return { art: this.art, x: this.x, y: this.y, z: this.z, f: this.f.kopie() }; }
}
export class Ofen {                                 // Fach 0 Zutat, 1 Brennstoff, 2 Ergebnis
  constructor(x, y, z) { this.art = D.OFEN; this.x = x; this.y = y; this.z = z; this.f = new Faecher(3); this.brennt = 0; this.brennMax = 1; this.weit = 0; }
  daten() { return { art: this.art, x: this.x, y: this.y, z: this.z, f: this.f.kopie(), brennt: this.brennt, brennMax: this.brennMax, weit: this.weit }; }
  kannSchmelzen() {
    const f = this.f, erg = f.id[0] ? D.SCHMELZEN.get(f.id[0]) : 0;
    return erg && (f.id[2] === 0 || (f.id[2] === erg && f.n[2] < D.DINGE[erg].stapel)) ? erg : 0;
  }
  schritt(dt) {
    const f = this.f;
    while (dt > 0) {
      const erg = this.kannSchmelzen();
      if (this.brennt <= 0) {
        const b = f.id[1] ? D.BRENNSTOFF.get(f.id[1]) : 0;
        if (!erg || !b) { this.brennt = 0; this.weit = 0; return; }
        this.brennt = this.brennMax = b; f.setze(1, f.id[1], f.n[1] - 1);
      }
      const t = Math.min(dt, this.brennt, erg ? D.SCHMELZZEIT - this.weit : dt);
      this.brennt -= t; dt -= t;
      if (erg) { this.weit += t; if (this.weit >= D.SCHMELZZEIT - 1e-6) { this.weit = 0; f.setze(2, erg, f.n[2] + 1); f.setze(0, f.id[0], f.n[0] - 1); } } else this.weit = 0;
      if (t <= 0 && this.brennt > 0) return;
    }
  }
}
export function behaelterAus(d) {
  const b = d.art === D.OFEN ? new Ofen(d.x, d.y, d.z) : new Truhe(d.x, d.y, d.z);
  b.f.lade(d.f); if (d.art === D.OFEN) { b.brennt = d.brennt; b.brennMax = d.brennMax; b.weit = d.weit; }
  return b;
}
