// Inventarfenster: Inventar, Werkbank, Truhe, Ofen und Blockauswahl im Kreativmodus.
import * as D from './daten.js';
import { machbar, herstellen } from './inventar.js';

const neu = (klasse, text) => { const e = document.createElement('div'); e.className = klasse; if (text !== undefined) e.textContent = text; return e; };

export class Fach {                                 // zeigt ein Fach an und fasst das DOM nur bei Änderungen an
  constructor(lage) { this.lage = lage; this.e = neu('fach'); this.s = neu('symbol'); this.z = neu('zahl'); this.e.append(this.s, this.z); this.id = 0; this.n = 0; }
  zeige(id, n) {
    if (id !== this.id) { this.id = id; this.s.style.backgroundPosition = id ? this.lage[id] : ''; this.s.style.visibility = id ? 'visible' : 'hidden'; }
    if (n !== this.n) { this.n = n; this.z.textContent = n > 1 ? n : ''; }
  }
}

export class Fenster {
  constructor(lage, klang) {
    this.lage = lage; this.klang = klang; this.e = document.getElementById('fenster'); this.offen = false;
    this.handId = 0; this.handN = 0; this.hand = new Fach(lage); this.hand.e.id = 'hand'; document.body.append(this.hand.e);
    this.tipp = neu(''); this.tipp.id = 'tipp'; document.body.append(this.tipp);
    this.faecher = []; this.rezepte = []; this.mx = this.my = 0;
    this.beiHerstellung = () => {};                 // (Ding, Anzahl), für die Statistik
    this.beiRest = () => {};                        // (Ding, Anzahl), was beim Schließen nirgends mehr hineinpasst
    addEventListener('mousemove', e => {
      if (!this.offen) return;
      this.mx = e.clientX; this.my = e.clientY;
      this.hand.e.style.transform = `translate(${e.clientX - 22}px,${e.clientY - 22}px)`; this.tippZeigen(e.target);
    });
    this.e.addEventListener('mousedown', e => {
      e.preventDefault();
      const f = e.target.closest('[data-f]'), r = e.target.closest('[data-r]'), p = e.target.closest('[data-p]');
      if (f) this.klick(this.faecher[f.dataset.f], e.button, e.shiftKey);
      else if (r) this.baue(D.REZEPTE[r.dataset.r], e.shiftKey);
      else if (p) this.palette(+p.dataset.p, e.button, e.shiftKey);
      else return;
      this.auffrischen(true); this.tippZeigen(e.target);
    });
  }
  tippZeigen(ziel) {
    const f = this.handId ? null : ziel.closest && ziel.closest('[data-f],[data-p]');
    const id = !f ? 0 : f.dataset.p ? +f.dataset.p : (q => q.fach.id[q.i])(this.faecher[f.dataset.f]);
    this.tipp.style.display = id ? 'block' : 'none';
    if (id) { this.tipp.textContent = D.DINGE[id].name; this.tipp.style.transform = `translate(${Math.min(this.mx + 14, innerWidth - 190)}px,${this.my - 34}px)`; }
  }
  oeffne(art, inv, behaelter, kreativ) {
    this.offen = true; this.art = art; this.inv = inv; this.b = behaelter; this.faecher = []; this.rezepte = []; this.stand = -1;
    const e = this.e; e.textContent = ''; e.className = art;
    const gitter = (fach, von, bis, klasse) => { const g = neu('gitter ' + (klasse || '')); for (let i = von; i < bis; i++) g.append(this.neuesFach(fach, i)); return g; };
    const palette = art === 'inventar' && kreativ;
    e.append(neu('titel', { inventar: palette ? 'Blöcke und Gegenstände' : 'Herstellen', werkbank: 'Werkbank', truhe: 'Truhe', ofen: 'Ofen' }[art]));
    if (art === 'truhe') e.append(gitter(behaelter.f, 0, 27));
    else if (art === 'ofen') {
      const o = neu('ofenfeld'), links = neu('spalte'); this.flamme = neu('fuell'); this.pfeil = neu('fuell');
      const fl = neu('flamme'), pf = neu('pfeil'); fl.append(this.flamme); pf.append(this.pfeil);
      const mit = (text, fach) => { const s = neu('spalte'); s.append(neu('klein', text), fach); return s; };
      links.append(mit('Zutat', this.neuesFach(behaelter.f, 0)), fl, mit('Brennstoff', this.neuesFach(behaelter.f, 1)));
      o.append(links, pf, mit('Ergebnis', this.neuesFach(behaelter.f, 2))); e.append(o);
    } else if (palette) {
      const g = neu('gitter palette');
      for (const d of D.REIHE) { const f = new Fach(this.lage); f.e.dataset.p = d.id; f.zeige(d.id, 1); g.append(f.e); }
      e.append(g);
    } else {
      const l = neu('rezepte');
      D.REZEPTE.forEach((r, i) => {
        if (r.bank && art !== 'werkbank') return;
        const k = neu('rezept'), f = new Fach(this.lage), t = neu('rtext'), z = neu('zutaten'); k.dataset.r = i; f.zeige(r.id, r.anzahl);
        t.append(neu('rname', D.DINGE[r.id].name), z);
        const zahlen = r.zutaten.map(q => { const zz = neu('zutat'), s = neu('symbol mini'), n = neu('anteil'); s.style.backgroundPosition = this.lage[q.was[0]]; zz.append(s, neu('', q.n + ' ' + q.name), n); z.append(zz); return n; });
        k.append(f.e, t); l.append(k); this.rezepte.push({ r, k, zahlen });
      });
      e.append(l);
    }
    e.append(neu('titel zwei', 'Inventar'), gitter(inv, 9, 36), gitter(inv, 0, 9, 'leiste'));
    e.style.display = 'flex'; this.auffrischen(true);
  }
  neuesFach(fach, i) { const f = new Fach(this.lage); f.e.dataset.f = this.faecher.length; this.faecher.push({ f, fach, i }); return f.e; }
  auffrischen(immer) {
    const st = this.inv.stand + (this.b ? this.b.f.stand : 0);
    if (immer || st !== this.stand) {
      this.stand = st;
      for (const q of this.faecher) q.f.zeige(q.fach.id[q.i], q.fach.n[q.i]);
      for (const q of this.rezepte) { q.k.classList.toggle('geht', machbar(this.inv, q.r)); q.r.zutaten.forEach((z, i) => { q.zahlen[i].textContent = `(${this.inv.zaehle(z.was)})`; }); }
      this.hand.zeige(this.handId, this.handN); this.hand.e.style.display = this.handId ? 'block' : 'none';
    }
    if (this.art === 'ofen') { this.flamme.style.transform = `scaleY(${(Math.max(0, this.b.brennt) / this.b.brennMax).toFixed(3)})`; this.pfeil.style.transform = `scaleX(${(this.b.weit / D.SCHMELZZEIT).toFixed(3)})`; }
  }
  passt(q, id) {                                    // Ofenfächer nehmen nur Passendes
    if (this.art !== 'ofen' || q.fach !== this.b.f) return true;
    return q.i === 0 ? D.SCHMELZEN.has(id) : q.i === 1 ? D.BRENNSTOFF.has(id) : false;
  }
  klick(q, taste, umschalt) {
    const { fach, i } = q, id = fach.id[i], n = fach.n[i];
    if (this.art === 'ofen' && fach === this.b.f && i === 2) {
      if (!id) return; this.handZurueck(); const rest = this.inv.lege(id, n); fach.setze(2, id, rest); if (n > rest) this.beiHerstellung(id, n - rest); this.klang.spiele('klick', 0.35, 1); return;
    }
    if (umschalt && id) {
      this.handZurueck();
      const rest = fach.n[i], art = fach.id[i]; let r = rest;
      if (fach !== this.inv) r = this.inv.lege(art, rest);
      else if (this.art === 'truhe') r = this.b.f.lege(art, rest);
      else if (this.art === 'ofen') { const z = D.BRENNSTOFF.has(art) ? 1 : D.SCHMELZEN.has(art) ? 0 : -1; if (z >= 0) r = this.b.f.lege(art, rest, z, z + 1); }
      else if (this.art === 'inventar' || this.art === 'werkbank') { fach.setze(i, 0, 0); r = i < 9 ? fach.lege(art, rest, 9, 36) : fach.lege(art, rest, 0, 9); }
      fach.setze(i, art, r); this.klang.spiele('klick', 0.35, 1); return;
    }
    if (!this.handId) {
      if (!id) return;
      const k = taste === 2 ? Math.ceil(n / 2) : n; this.handId = id; this.handN = k; fach.setze(i, id, n - k);
    } else {
      if (!this.passt(q, this.handId)) return;
      const max = D.DINGE[this.handId].stapel;
      if (!id || id === this.handId) {
        const k = Math.min(taste === 2 ? 1 : this.handN, max - (id ? n : 0)); if (k <= 0) return;
        fach.setze(i, this.handId, (id ? n : 0) + k); this.handN -= k; if (!this.handN) this.handId = 0;
      } else { fach.setze(i, this.handId, this.handN); this.handId = id; this.handN = n; }
    }
    this.klang.spiele('klick', 0.35, 1);
  }
  palette(id, taste, umschalt) {
    this.klang.spiele('klick', 0.35, 1);
    if (this.handId && this.handId !== id) { this.handId = 0; this.handN = 0; return; }   // Zurücklegen in die Auswahl
    const max = D.DINGE[id].stapel;
    if (umschalt) { this.inv.lege(id, max); return; }
    if (taste === 2) { this.handN = Math.min(max, this.handId ? this.handN + 1 : 1); } else this.handN = max;
    this.handId = id;
  }
  baue(r, viele) {
    this.handZurueck();
    let n = 0; while (herstellen(this.inv, r)) { n++; if (!viele || n >= 99) break; }
    if (n) { this.klang.spiele('klick', 0.5, 1.25); this.beiHerstellung(r.id, n * r.anzahl); }
  }
  handZurueck() {
    if (!this.handId) return;
    let r = this.inv.lege(this.handId, this.handN);
    if (r > 0 && this.art === 'truhe') r = this.b.f.lege(this.handId, r);
    this.handN = r; if (r === 0) this.handId = 0;
  }
  schliesse() {
    this.handZurueck(); if (this.handId) this.beiRest(this.handId, this.handN); this.handId = 0; this.handN = 0; this.hand.e.style.display = 'none'; this.tipp.style.display = 'none';
    this.offen = false; this.e.style.display = 'none'; this.e.textContent = ''; this.faecher = []; this.rezepte = []; this.b = null;
  }
}
