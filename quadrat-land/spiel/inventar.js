// Fächer, Rezepte, Ofen. Reine Spiellogik ohne Oberfläche.
import * as D from './daten.js';

export class Faecher {
  constructor(n) { this.id = new Uint16Array(n); this.n = new Uint8Array(n); this.stand = 1; }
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
    for (let i = 0; i < this.id.length && p < n; i++) p += this.id[i] === 0 ? max : this.id[i] === id ? Math.max(0, max - this.n[i]) : 0;
    return p >= n;
  }
  zaehle(arten) { let s = 0; for (let i = 0; i < this.id.length; i++) if (this.id[i] && arten.includes(this.id[i])) s += this.n[i]; return s; }
  nimm(arten, n) { for (let i = this.id.length - 1; i >= 0 && n > 0; i--) if (this.id[i] && arten.includes(this.id[i])) { const k = Math.min(n, this.n[i]); this.setze(i, this.id[i], this.n[i] - k); n -= k; } }
  ordne(ab = 0, bis = this.id.length) {             // Stapel zusammenlegen und nach Art sortieren
    const zahl = new Map(); for (let i = ab; i < bis; i++) if (this.id[i]) zahl.set(this.id[i], (zahl.get(this.id[i]) || 0) + this.n[i]);
    for (let i = ab; i < bis; i++) this.setze(i, 0, 0);
    for (const id of [...zahl.keys()].sort(D.vergleiche)) this.lege(id, zahl.get(id), ab, bis);
  }
  leer() { for (let i = 0; i < this.id.length; i++) if (this.id[i]) return false; return true; }
  kopie() { const a = []; for (let i = 0; i < this.id.length; i++) a.push(this.id[i], this.n[i]); return a; }
  lade(a) { for (let i = 0; i < this.id.length; i++) { const id = a[i * 2] || 0; this.setze(i, D.DINGE[id] ? id : 0, D.DINGE[id] ? a[i * 2 + 1] : 0); } this.zerlege(); }
  // zu hohe Stapel aus älteren Spielständen (dort gingen 99) auf freie Fächer verteilen; was nicht passt, bleibt liegen
  zerlege() { for (let i = 0; i < this.id.length; i++) { const id = this.id[i], max = id ? D.DINGE[id].stapel : 0; if (!id || this.n[i] <= max) continue; const zu = this.n[i] - max; this.setze(i, id, max); const rest = this.lege(id, zu); if (rest) this.setze(i, id, max + rest); } }
}

// Zwei Truhen nebeneinander verhalten sich beim Einräumen wie eine
export class Verbund {
  constructor(a, b) { this.a = a; this.b = b; }
  get stand() { return this.a.stand + this.b.stand; }
  lege(id, n) {                                     // erst angefangene Stapel in beiden Hälften, dann freie Fächer
    const max = D.DINGE[id].stapel;
    for (const f of [this.a, this.b]) for (let i = 0; max > 1 && i < f.laenge && n > 0; i++) if (f.id[i] === id && f.n[i] < max) { const k = Math.min(n, max - f.n[i]); f.setze(i, id, f.n[i] + k); n -= k; }
    return this.b.lege(id, this.a.lege(id, n));
  }
}

// Legefeld mit b mal b Fächern: welches Rezept liegt darin?
export function findeRezept(f, b) {
  let x0 = 9, x1 = -1, y0 = 9, y1 = -1, zahl = 0;
  for (let i = 0; i < b * b; i++) if (f.id[i]) { const x = i % b, y = i / b | 0; zahl++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (!zahl) return null;
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  return D.REZEPTE.find(r => {
    if (r.formlos) {
      const offen = r.felder.filter(Boolean).slice(); if (offen.length !== zahl) return false;
      for (let i = 0; i < b * b; i++) if (f.id[i]) { const k = offen.findIndex(q => q.includes(f.id[i])); if (k < 0) return false; offen.splice(k, 1); }
      return true;
    }
    if (r.b !== w || r.h !== h) return false;
    aussen: for (const spiegel of [false, true]) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = r.felder[y * w + (spiegel ? w - 1 - x : x)], id = f.id[(y0 + y) * b + x0 + x]; if (q ? !q.includes(id) : id !== 0) continue aussen; }
      return true;
    }
    return false;
  }) || null;
}
// Fächernummern, auf die das Muster eines Rezepts gelegt wird
export function legeplan(r, b) {
  const x0 = b === 3 && r.b === 1 ? 1 : 0, plan = [];
  r.felder.forEach((was, i) => { if (was) plan.push({ i: (i / r.b | 0) * b + x0 + i % r.b, was }); });
  return plan;
}
export function machbar(inv, feld, r) { for (const z of r.zutaten) if (inv.zaehle(z.was) + feld.zaehle(z.was) < z.n) return false; return true; }
export function raeumeFeld(inv, feld) { let frei = true; for (let i = 0; i < feld.laenge; i++) if (feld.id[i]) { const id = feld.id[i], n = inv.lege(id, feld.n[i]); feld.setze(i, id, n); if (n) frei = false; } return frei; }
// Legt die Zutaten eines Rezepts ins Feld; alles = so oft wie möglich. Liegt das Rezept schon da, kommt eine Lage dazu
export function legeRezept(inv, feld, b, r, alles) {
  if (!machbar(inv, feld, r)) return false;
  if (findeRezept(feld, b) !== r && !raeumeFeld(inv, feld)) return false;
  const plan = findeRezept(feld, b) === r ? [...feld.id].map((id, i) => ({ i, was: [id] })).filter(q => q.was[0]) : legeplan(r, b);
  for (let lage = 0; lage < (alles ? D.STAPEL : 1); lage++) {
    const gelegt = [];
    for (const { i, was } of plan) {
      let id = feld.id[i];                          // im Fach liegt schon etwas: dieselbe Sorte nachlegen, sonst die häufigste
      if (!id) { let viel = 0; for (const w of was) { const n = inv.zaehle([w]); if (n > viel) { viel = n; id = w; } } }
      if (!id || !inv.zaehle([id]) || feld.n[i] >= D.DINGE[id].stapel) break;
      inv.nimm([id], 1); feld.setze(i, id, feld.n[i] + 1); gelegt.push([i, id]);
    }
    if (gelegt.length < plan.length) { for (const [i, id] of gelegt) { feld.setze(i, id, feld.n[i] - 1); inv.lege(id, 1); } return lage > 0; }
  }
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
