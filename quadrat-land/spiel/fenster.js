// Inventarfenster: Inventar mit Legefeld, Werkbank, Truhe, Ofen und Auswahl im Kreativmodus.
import * as D from './daten.js';
import { Faecher, machbar, findeRezept, legeplan, legeRezept, raeumeFeld } from './inventar.js';

const neu = (klasse, text) => { const e = document.createElement('div'); e.className = klasse; if (text !== undefined) e.textContent = text; return e; };

export class Fach {                                 // zeigt ein Fach an und fasst das DOM nur bei Änderungen an
  constructor(lage) { this.lage = lage; this.e = neu('fach'); this.s = neu('symbol'); this.z = neu('zahl'); this.e.append(this.s, this.z); this.id = 0; this.n = 0; this.blass = false; }
  zeige(id, n, blass = false) {
    if (id !== this.id) { this.id = id; this.s.style.backgroundPosition = id ? this.lage[id] : ''; this.s.style.visibility = id ? 'visible' : 'hidden'; }
    if (n !== this.n) { this.n = n; this.z.textContent = n > 1 ? n : ''; }
    if (blass !== this.blass) { this.blass = blass; this.e.classList.toggle('blass', blass); }
  }
}

export class Fenster {
  constructor(lage, klang) {
    this.lage = lage; this.klang = klang; this.e = document.getElementById('fenster'); this.offen = false;
    this.handId = 0; this.handN = 0; this.hand = new Fach(lage); this.hand.e.id = 'hand'; document.body.append(this.hand.e);
    this.tipp = neu(''); this.tipp.id = 'tipp'; document.body.append(this.tipp);
    this.faecher = []; this.rezepte = []; this.mx = this.my = 0; this.unter = null; this.zug = null; this.griff = null; this.zuletzt = null; this.nurMachbar = false; this.reiter = 0; this.sucht = '';
    this.feld = new Faecher(9); this.breite = 0; this.ergebnis = new Faecher(1); this.rezept = null; this.geist = null;   // Legefeld, erkanntes Rezept, blasse Vorschau
    this.beiHerstellung = () => {};                 // (Ding, Anzahl), für die Statistik
    this.beiRest = () => {};                        // (Ding, Anzahl), was beim Schließen nirgends mehr hineinpasst
    addEventListener('mousemove', e => {
      if (!this.offen) return;
      this.mx = e.clientX; this.my = e.clientY; const f = e.target.closest && e.target.closest('[data-f]'); this.unter = f ? this.faecher[f.dataset.f] : null;
      this.hand.e.style.transform = `translate(${e.clientX - 22}px,${e.clientY - 22}px)`; if (!e.buttons) this.zug = this.griff = null; this.ziehe(); this.tippZeigen(e.target);
    });
    // Neben das Fenster geklickt oder gezogen: wegwerfen, links alles, rechts eines
    this.beiWurf = () => {};                        // (Ding, Anzahl)
    const daneben = e => this.offen && !(e.target.closest && e.target.closest('#fenster')), wurf = n => { const k = Math.min(n, this.handN); this.beiWurf(this.handId, k); this.handN -= k; if (this.handN <= 0) this.handId = this.handN = 0; this.auffrischen(true); };
    addEventListener('mouseup', e => { if (this.griff && !this.zug && this.handId && daneben(e)) wurf(this.handN); this.zug = this.griff = null; });
    addEventListener('mousedown', e => { if (this.handId && daneben(e) && (e.button === 0 || e.button === 2)) { e.preventDefault(); wurf(e.button === 2 ? 1 : this.handN); } });
    this.e.addEventListener('mousedown', e => {
      if (e.target.classList.contains('suche')) return; e.preventDefault(); if (document.activeElement) document.activeElement.blur(); if (e.button === 1) return;
      const f = e.target.closest('[data-f]'), r = e.target.closest('[data-r]'), p = e.target.closest('[data-p]'), w = e.target.closest('[data-w]'), o = e.target.closest('[data-o]');
      if (f) this.klick(this.faecher[f.dataset.f], e.button, e.shiftKey, e.detail);
      else if (r) this.waehle(D.REZEPTE[r.dataset.r], e.shiftKey);
      else if (p) this.palette(+p.dataset.p, e.button, e.shiftKey);
      else if (w) { this.nurMachbar = w.dataset.w === '1'; this.klang.spiele('klick', 0.35, 1); }
      else if (o) { if (o.dataset.o === 'inv') this.inv.ordne(9, 36); else for (const t of this.b.teile || [this.b.f]) t.ordne(); this.klang.spiele('klick', 0.5, 1.1); }
      else return;
      this.auffrischen(true); this.tippZeigen(e.target);
    });
  }
  tippZeigen(ziel) {
    const f = this.handId ? null : ziel.closest && ziel.closest('[data-f],[data-p]');
    const id = !f ? 0 : f.dataset.p ? +f.dataset.p : (q => q.fach.id[q.i] || (q.f.blass ? q.f.id : 0))(this.faecher[f.dataset.f]);
    this.tipp.style.display = id ? 'block' : 'none';
    if (id) { this.tipp.textContent = D.DINGE[id].name; this.tipp.style.transform = `translate(${Math.min(this.mx + 14, innerWidth - 230)}px,${this.my - 34}px)`; }
  }
  oeffne(art, inv, behaelter, kreativ) {
    this.offen = true; this.art = art; this.inv = inv; this.b = behaelter; this.faecher = []; this.rezepte = []; this.stand = -1; this.unter = this.zug = this.griff = this.zuletzt = this.geist = null;
    const e = this.e; e.textContent = ''; e.className = art;
    const gitter = (fach, von, bis, klasse) => { const g = neu('gitter ' + (klasse || '')); for (let i = von; i < bis; i++) g.append(this.neuesFach(fach, i)); return g; };
    const palette = art === 'inventar' && kreativ, legen = art === 'werkbank' || (art === 'inventar' && !kreativ), rechts = neu('haupt');
    this.breite = legen ? art === 'werkbank' ? 3 : 2 : 0;
    if (legen) e.append(this.rezeptliste());
    e.append(rechts);
    const ordnen = (kopf, was) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ruhig ordnen'; b.textContent = 'Ordnen'; b.dataset.o = was; kopf.append(b); return kopf; };
    const kopf = neu('titel', palette ? 'Blöcke und Gegenstände' : { inventar: 'Herstellen', werkbank: 'Werkbank', truhe: behaelter && behaelter.teile ? 'Doppeltruhe' : 'Truhe', ofen: 'Ofen' }[art]); rechts.append(art === 'truhe' ? ordnen(kopf, 'truhe') : kopf);
    if (legen) {
      const w = neu('legen'), g = neu('gitter feld'), o = neu('spalte'); g.style.gridTemplateColumns = `repeat(${this.breite},48px)`;
      for (let i = 0; i < this.breite * this.breite; i++) g.append(this.neuesFach(this.feld, i));
      this.erg = this.neuesFach(this.ergebnis, 0); this.erg.classList.add('ergebnis'); this.ergName = neu('klein ergname'); o.append(this.erg); w.append(g, neu('zeiger'), o, this.ergName); rechts.append(w);
    } else if (art === 'truhe') for (const f of behaelter.teile || [behaelter.f]) rechts.append(gitter(f, 0, 27, 'kiste'));
    else if (art === 'ofen') {
      const o = neu('ofenfeld'), links = neu('spalte'); this.flamme = neu('fuell'); this.pfeil = neu('fuell');
      const fl = neu('flamme'), pf = neu('pfeil'); fl.append(this.flamme); pf.append(this.pfeil);
      const mit = (text, fach) => { const s = neu('spalte'); s.append(neu('klein', text), fach); return s; };
      links.append(mit('Zutat', this.neuesFach(behaelter.f, 0)), fl, mit('Brennstoff', this.neuesFach(behaelter.f, 1)));
      o.append(links, pf, mit('Ergebnis', this.neuesFach(behaelter.f, 2))); rechts.append(o);
    } else if (palette) {
      const g = neu('gitter palette'), t = neu('wahl eng reiter'), s = this.suchfeld('Suchen …'), alle = [];
      for (const d of D.REIHE) { const f = new Fach(this.lage); f.e.dataset.p = d.id; f.zeige(d.id, 1); g.append(f.e); alle.push([f.e, D.reiterVon(d.id), d.name.toLowerCase()]); }
      const filter = () => { const w = s.value.trim().toLowerCase(), r = w ? 0 : this.reiter; for (const [k, n, name] of alle) k.style.display = (!r || n === r) && (!w || name.includes(w)) ? '' : 'none'; [...t.children].forEach((b, i) => b.setAttribute('aria-pressed', i === r)); g.scrollTop = 0; };
      D.REITER.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { this.reiter = i; s.value = ''; filter(); this.klang.spiele('klick', 0.35, 1); }; t.append(b); });
      s.oninput = filter; rechts.append(t, s, g); filter();
    }
    rechts.append(ordnen(neu('titel zwei', 'Inventar'), 'inv'), gitter(inv, 9, 36), gitter(inv, 0, 9, 'leiste'));
    e.style.display = 'flex'; this.rechne(); this.auffrischen(true);
  }
  suchfeld(text) {
    const s = document.createElement('input'); s.type = 'text'; s.className = 'suche'; s.placeholder = text; s.maxLength = 30; s.autocomplete = 'off'; s.spellcheck = false; s.setAttribute('aria-label', 'Suchen');
    s.onkeydown = e => { if (e.code !== 'Escape') e.stopPropagation(); }; return s;
  }
  rezeptliste() {
    const l = neu('liste'), wahl = neu('wahl eng'), r = neu('rezepte');
    this.schalter = ['Alle', 'Machbar'].map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.w = i; wahl.append(b); return b; });
    D.GRUPPEN.forEach((name, g) => {
      const kopf = neu('gruppe', name), zeilen = [];
      r.append(kopf);
      D.REZEPTE.forEach((q, i) => {
        if (q.gruppe !== g || q.b > this.breite || q.h > this.breite) return;
        const k = neu('rezept'), f = new Fach(this.lage), t = neu('rtext'), z = neu('zutaten'); k.dataset.r = i; f.zeige(q.id, q.anzahl);
        t.append(neu('rname', D.DINGE[q.id].name), z);
        const zahlen = q.zutaten.map(w => { const zz = neu('zutat'), s = neu('symbol mini'), n = neu('anteil'); s.style.backgroundPosition = this.lage[w.was[0]]; zz.title = w.name; zz.append(s, n); z.append(zz); return n; });
        k.append(f.e, t); r.append(k); const e = { r: q, k, zahlen, kopf }; this.rezepte.push(e); zeilen.push(e); e.name = [D.DINGE[q.id].name, ...q.zutaten.flatMap(w => w.was.length > 12 ? [w.name] : w.was.map(d => D.DINGE[d].name))].join('|').toLowerCase();   // beim Färben zählt nur „Wolle“ oder „Glas“, sonst fände jede Farbe alle
      });
      if (!zeilen.length) kopf.remove();
    });
    this.leerText = neu('klein leer', 'Zutaten für kein Rezept vorhanden.'); r.append(this.leerText);
    const s = this.suchfeld('Rezept oder Zutat suchen …'); this.sucht = ''; s.oninput = () => { this.sucht = s.value.trim().toLowerCase(); r.scrollTop = 0; this.auffrischen(true); };
    l.append(neu('titel', 'Rezepte'), wahl, s, r); return l;
  }
  neuesFach(fach, i) { const f = new Fach(this.lage); f.e.dataset.f = this.faecher.length; this.faecher.push({ f, fach, i }); return f.e; }
  rechne() { this.rezept = this.breite ? findeRezept(this.feld, this.breite) : null; this.ergebnis.setze(0, this.rezept ? this.rezept.id : 0, this.rezept ? this.rezept.anzahl : 0); }
  auffrischen(immer) {
    const st = this.inv.stand + (this.b ? this.b.f.stand : 0) + this.feld.stand;
    if (immer || st !== this.stand) {
      this.stand = st; if (this.breite) this.rechne(); if (this.geist && !this.feld.leer()) this.geist = null;
      for (const q of this.faecher) {
        const g = this.geist, v = g && (q.fach === this.feld ? g.felder[q.i] : q.fach === this.ergebnis ? g.r.id : 0);
        if (v) q.f.zeige(v, 1, true); else { const id = q.fach.id[q.i]; q.f.zeige(id, q.fach.n[q.i], false); }
        const fremd = !!this.sucht && q.fach === this.inv && !(q.fach.id[q.i] && D.DINGE[q.fach.id[q.i]].name.toLowerCase().includes(this.sucht)); if (fremd !== !!q.fremd) { q.fremd = fremd; q.f.e.classList.toggle('fremd', fremd); }
      }
      if (this.breite) this.listeZeigen();
      this.hand.zeige(this.handId, this.handN); this.hand.e.style.display = this.handId ? 'block' : 'none';
    }
    if (this.art === 'ofen') { this.flamme.style.transform = `scaleY(${(Math.max(0, this.b.brennt) / this.b.brennMax).toFixed(3)})`; this.pfeil.style.transform = `scaleX(${(this.b.weit / D.SCHMELZZEIT).toFixed(3)})`; }
  }
  listeZeigen() {
    const koepfe = new Set(); let sichtbar = 0;
    for (const q of this.rezepte) {
      const geht = machbar(this.inv, this.feld, q.r), da = (geht || !this.nurMachbar) && (!this.sucht || q.name.includes(this.sucht)); q.k.classList.toggle('geht', geht); q.k.style.display = da ? '' : 'none'; if (da) { koepfe.add(q.kopf); sichtbar++; }
      q.r.zutaten.forEach((z, i) => { const n = this.inv.zaehle(z.was) + this.feld.zaehle(z.was), e = q.zahlen[i]; e.textContent = `${Math.min(n, 999)}/${z.n}`; e.classList.toggle('fehlt', n < z.n); });
      q.k.classList.toggle('liegt', q.r === this.rezept);
    }
    for (const q of this.rezepte) q.kopf.style.display = koepfe.has(q.kopf) ? '' : 'none';
    this.leerText.style.display = sichtbar ? 'none' : ''; this.leerText.textContent = this.sucht ? 'Kein Rezept gefunden.' : 'Zutaten für kein Rezept vorhanden.'; this.schalter.forEach((b, i) => b.setAttribute('aria-pressed', (i === 1) === this.nurMachbar));
    const id = this.rezept ? this.rezept.id : this.geist ? this.geist.r.id : 0; this.ergName.textContent = id ? D.DINGE[id].name : ''; this.ergName.classList.toggle('fehlt', !this.rezept && !!id);
  }
  passt(q, id) {                                    // Ofenfächer nehmen nur Passendes, das Ergebnisfach nichts
    if (q.fach === this.ergebnis) return false;
    if (this.art !== 'ofen' || q.fach !== this.b.f) return true;
    return q.i === 0 ? D.SCHMELZEN.has(id) : q.i === 1 ? D.BRENNSTOFF.has(id) : false;
  }
  klick(q, taste, umschalt, folge) {
    const { fach, i } = q, id = fach.id[i], n = fach.n[i], ton = () => this.klang.spiele('klick', 0.35, 1), zuletzt = this.zuletzt; this.zuletzt = null;
    if (fach === this.ergebnis) { this.hole(umschalt); return; }
    if (this.art === 'ofen' && fach === this.b.f && i === 2) {
      if (!id) return; this.handZurueck(); const rest = this.inv.lege(id, n); fach.setze(2, id, rest); if (n > rest) this.beiHerstellung(id, n - rest); ton(); return;
    }
    if (umschalt && id && !this.handId) {
      let r = n;
      if (fach !== this.inv) r = this.inv.lege(id, n);
      else if (this.art === 'truhe') r = this.b.f.lege(id, n);
      else if (this.art === 'ofen') { const z = D.BRENNSTOFF.has(id) ? 1 : D.SCHMELZEN.has(id) ? 0 : -1; if (z >= 0) r = this.b.f.lege(id, n, z, z + 1); }
      else { fach.setze(i, 0, 0); r = i < 9 ? fach.lege(id, n, 9, 36) : fach.lege(id, n, 0, 9); }
      fach.setze(i, id, r); ton(); return;
    }
    if (!this.handId) {
      if (!id) return;
      const k = taste === 2 ? Math.ceil(n / 2) : n; this.handId = id; this.handN = k; fach.setze(i, id, n - k); if (taste === 0) this.zuletzt = q; this.griff = { q, taste, seit: performance.now() };
    } else {
      if (folge === 2 && taste === 0 && zuletzt === q) { this.sammle(); ton(); return; }   // Doppelklick: gleiche Dinge einsammeln
      if (!this.passt(q, this.handId)) return;
      if (!id || id === this.handId) { this.zug = { taste, orte: [q], gelegt: [0] }; this.verteile(); } else { fach.setze(i, this.handId, this.handN); this.handId = id; this.handN = n; }
    }
    ton();
  }
  // Mit gedrückter Maustaste über Fächer ziehen: links gleichmäßig verteilen, rechts je eines
  // Auch in einem Zug: Stapel anpacken und bei gedrückter Taste gleich über die Fächer führen
  ziehe() {
    const g = this.griff, u = this.unter;
    if (g && !this.zug && this.handId && u && u !== g.q && performance.now() - g.seit > 110 && this.passt(u, this.handId) && (!u.fach.id[u.i] || u.fach.id[u.i] === this.handId)) { this.zug = { taste: g.taste, orte: [u], gelegt: [0] }; this.griff = this.zuletzt = null; this.verteile(); this.auffrischen(true); return; }
    const z = this.zug, q = this.unter; if (!z || !q || z.orte.includes(q)) return;
    const id = this.handId || z.id, da = this.handN + z.gelegt.reduce((a, b) => a + b, 0); if (!id || !this.passt(q, id) || (q.fach.id[q.i] && q.fach.id[q.i] !== id) || z.orte.length >= da) return;
    z.orte.push(q); z.gelegt.push(0); this.verteile(); this.auffrischen(true);
  }
  verteile() {
    const z = this.zug, id = this.handId || z.id; z.id = id; let da = this.handN;
    z.orte.forEach((q, i) => { da += z.gelegt[i]; q.fach.setze(q.i, id, q.fach.n[q.i] - z.gelegt[i]); });
    const je = z.taste === 2 ? 1 : Math.max(1, Math.floor(da / z.orte.length)), max = D.DINGE[id].stapel;
    z.orte.forEach((q, i) => { const k = Math.max(0, Math.min(je, da, max - q.fach.n[q.i])); z.gelegt[i] = k; da -= k; q.fach.setze(q.i, id, q.fach.n[q.i] + k); });
    this.handN = da; this.handId = da ? id : 0;
  }
  sammle() {
    const max = D.DINGE[this.handId].stapel, orte = this.faecher.filter(q => q.fach !== this.ergebnis && q.fach.id[q.i] === this.handId && !(this.art === 'ofen' && q.fach === this.b.f && q.i === 2)).sort((a, b) => a.fach.n[a.i] - b.fach.n[b.i]);
    for (const q of orte) { const k = Math.min(max - this.handN, q.fach.n[q.i]); if (k <= 0) break; this.handN += k; q.fach.setze(q.i, this.handId, q.fach.n[q.i] - k); }
  }
  // Taste über einem Fach: eines oder alles daraus wegwerfen
  werfe(alles) {
    const q = this.unter; if (this.handId || !q || q.f && q.f.blass) return; const id = q.fach.id[q.i], da = q.fach.n[q.i]; if (!id) return;
    if (q.fach === this.ergebnis) { const r = this.rezept; if (!r) return; this.beiWurf(r.id, r.anzahl); this.verbrauche(1); }
    else { const n = alles ? da : 1; q.fach.setze(q.i, id, da - n); if (this.art === 'ofen' && q.fach === this.b.f && q.i === 2) this.beiHerstellung(id, n); this.beiWurf(id, n); }
    this.auffrischen(true); this.tippZeigen(q.f ? q.f.e : this.e);
  }
  // Ziffer über einem Fach: mit dem Platz der Schnellleiste tauschen
  tausche(k) {
    const q = this.unter; if (!q || this.handId || (q.fach === this.inv && q.i === k)) return;
    const inv = this.inv, id = inv.id[k], n = inv.n[k];
    if (q.fach === this.ergebnis) { const r = this.rezept; if (!r || (id && id !== r.id) || (id ? n : 0) + r.anzahl > D.DINGE[r.id].stapel) return; inv.setze(k, r.id, (id ? n : 0) + r.anzahl); this.verbrauche(1); }
    else { if (id && !this.passt(q, id)) return; const a = q.fach.id[q.i], m = q.fach.n[q.i]; if (!id && !a) return; q.fach.setze(q.i, id, n); inv.setze(k, a, m); if (this.art === 'ofen' && q.fach === this.b.f && q.i === 2 && a) this.beiHerstellung(a, m); }
    this.klang.spiele('klick', 0.35, 1); this.auffrischen(true);
  }
  verbrauche(mal) { const r = this.rezept; for (let i = 0; i < this.breite * this.breite; i++) if (this.feld.id[i]) {
      const rest = D.DINGE[this.feld.id[i]].rest; this.feld.setze(i, this.feld.id[i], this.feld.n[i] - mal);
      if (rest) { const n = this.inv.lege(rest, mal); if (n) this.beiRest(rest, n); }   // der leere Eimer bleibt übrig
    }
    this.beiHerstellung(r.id, mal * r.anzahl); this.rechne(); }
  hole(alles) {                                     // Ergebnis nehmen: in die Hand, mit Umschalt so viele wie möglich ins Inventar
    const r = this.rezept; if (!r) return; const max = D.DINGE[r.id].stapel;
    if (alles) { let n = 0; while (this.rezept === r && this.inv.platzFuer(r.id, r.anzahl) && n++ < 99) { this.inv.lege(r.id, r.anzahl); this.verbrauche(1); } if (!n) return; }
    else { if (this.handId && (this.handId !== r.id || this.handN + r.anzahl > max)) return; this.handId = r.id; this.handN += r.anzahl; this.verbrauche(1); }
    this.klang.spiele('klick', 0.5, 1.25);
  }
  waehle(r, alles) {                                // Rezept angeklickt: Zutaten legen oder blass zeigen, wie es ginge
    this.handZurueck(); this.geist = null; this.klang.spiele('klick', 0.35, 1);
    if (legeRezept(this.inv, this.feld, this.breite, r, alles) || !raeumeFeld(this.inv, this.feld)) return;
    const felder = []; for (const { i, was } of legeplan(r, this.breite)) felder[i] = was[0]; this.geist = { r, felder };
  }
  palette(id, taste, umschalt) {
    this.klang.spiele('klick', 0.35, 1);
    if (this.handId && this.handId !== id) { this.handId = 0; this.handN = 0; return; }   // Zurücklegen in die Auswahl
    const max = D.DINGE[id].stapel;
    if (umschalt) { this.inv.lege(id, max); return; }
    if (taste === 2) { this.handN = Math.min(max, this.handId ? this.handN + 1 : 1); } else this.handN = max;
    this.handId = id;
  }
  // Was gerade am Mauszeiger hängt oder im Legefeld liegt, für das Speichern bei offenem Fenster
  loses() { const a = this.handId ? [[this.handId, this.handN]] : []; for (let i = 0; i < 9; i++) if (this.feld.id[i]) a.push([this.feld.id[i], this.feld.n[i]]); return a; }
  handZurueck() {
    this.zug = this.griff = null; if (!this.handId) return;
    // zuerst in ein freies Fach der Schnellleiste, damit ein geteilter Stapel geteilt bleibt; ist keines frei, wohin er passt
    let r = this.handN; const max = D.DINGE[this.handId].stapel; for (let i = 0; i < 9 && r > 0; i++) if (!this.inv.id[i]) { const k = Math.min(r, max); this.inv.setze(i, this.handId, k); r -= k; }
    if (r) r = this.inv.lege(this.handId, r);
    if (r > 0 && this.art === 'truhe') r = this.b.f.lege(this.handId, r);
    this.handN = r; if (r === 0) this.handId = 0;
  }
  schliesse() {
    this.handZurueck(); raeumeFeld(this.inv, this.feld); for (const [id, n] of this.loses()) this.beiRest(id, n); for (let i = 0; i < 9; i++) this.feld.setze(i, 0, 0);
    this.handId = 0; this.handN = 0; this.hand.e.style.display = 'none'; this.tipp.style.display = 'none'; this.unter = this.geist = this.rezept = null; this.breite = 0; this.sucht = '';
    this.offen = false; this.e.style.display = 'none'; this.e.textContent = ''; this.faecher = []; this.rezepte = []; this.b = null;
  }
}
