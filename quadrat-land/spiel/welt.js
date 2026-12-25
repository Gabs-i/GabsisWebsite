// Chunkverwaltung: Laden, Entladen, Meshing-Aufträge, Blockzugriff, Sichtbarkeitssuche.
import * as D from './daten.js';
import { AUFTRAG_BYTES, KOPF, LICHT, PAAR, TEILE, K_VERB, K_PFLANZ, K_LAUB } from './netz.js';
import { bunteStellen } from './farblicht.js';

const G = 128, GM = 127, SICHTMAX = 32;                             // Ringgitter, größer als der größte Ladebereich
export const schluessel = (cx, cz) => (cx + 1048576) * 2097152 + (cz + 1048576);
export const ausSchluessel = k => [Math.floor(k / 2097152) - 1048576, k % 2097152 - 1048576];

class Chunk {
  constructor() {
    this.cx = 0; this.cz = 0; this.bloecke = null; this.licht = new Uint8Array(LICHT); this.hatLicht = false;
    this.zusatz = null;                              // Bauteile: Stelle -> Zusatz
    this.erzeugt = false; this.schmutzig = false; this.eilig = false; this.laeuft = false; this.hatNetz = false;
    this.stoecke = null; this.bunt = null; this.vao = null; this.vbo = null; this.nOpak = 0; this.nKlar = 0; this.nPflanz = 0; this.nLaub = 0;
    this.kopf = new Int32Array(KOPF / 4);
    this.sichtStempel = 0; this.sMin = 0; this.sMax = 0;
    this.kennung = 0;
  }
}

export class Welt {
  constructor(grafik, arbeiterCode) {
    this.grafik = grafik; this.lichtStand = 0;         // zählt neue Netze, damit das farbige Licht nachzieht
    const n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - ((navigator.hardwareConcurrency || 4) > 5 ? 2 : 1)));
    const url = URL.createObjectURL(new Blob([arbeiterCode], { type: 'text/javascript' }));
    this.arbeiter = []; this.last = new Int32Array(n);
    for (let i = 0; i < n; i++) { const a = new Worker(url); a.onmessage = e => this.antwort(i, e.data); a.onerror = e => { throw new Error('Worker: ' + e.message); }; this.arbeiter.push(a); }
    this.gitter = new Array(G * G).fill(null);
    this.chunkVorrat = []; this.blockVorrat = []; this.auftragVorrat = [];
    this.wartend = [];                              // fertige Netze, die noch auf die GPU müssen
    this.gruppen = new Map(); this.gruppeNr = 0; this.eilt = false;
    this.kennung = 0; this.unterwegs = 0; this.geladen = 0; this.offen = false; this.sitzung = 0;
    this.mx = 0; this.mz = 0; this.beiSetzen = null; this.beiInstrument = null; this.beiStoff = null;
    // Ladereihenfolge: nach Abstand sortiert
    const p = []; const w = SICHTMAX + 3; for (let z = -w; z <= w; z++) for (let x = -w; x <= w; x++) p.push([x, z, Math.hypot(x, z)]);
    p.sort((a, b) => a[2] - b[2]);
    this.sx = Int8Array.from(p, q => q[0]); this.sz = Int8Array.from(p, q => q[1]); this.sd = Float32Array.from(p, q => q[2]);
    this.nNetz = 0; this.nGen = 0; this.sichtweite = 0;
    this.setzeSichtweite(10);
    this.aenderungen = new Map();                   // Chunkschlüssel -> Map(Index -> Block)
    this.ungespeichert = new Set();
    // Sichtbarkeitssuche
    this.sichtStempel = 1; this.sichtNeu = true; this.sichtOrt = -1;
    this.besucht = new Uint8Array(G * G * 16); this.sQ = new Int32Array(330000); this.sofort = true; this.sDauer = 0; this.sZuletzt = 0; this.raeumen = true;
  }
  setzeSichtweite(r) {
    this.sichtweite = r;
    let a = 0, b = 0;
    while (a < this.sd.length && this.sd[a] <= r + 0.5) a++;
    while (b < this.sd.length && this.sd[b] <= r + 2) b++;
    this.nNetz = a; this.nGen = b; this.offen = true; this.sichtNeu = true; this.raeumen = true;
  }
  oeffne(seed, aenderungen, fassung) {
    this.schliesse();
    this.aenderungen = aenderungen; this.sitzung++;
    for (const a of this.arbeiter) a.postMessage({ t: 'seed', seed, fassung });
    this.offen = true; this.mx = 1e9;
  }
  schliesse() {
    for (let i = 0; i < this.gitter.length; i++) if (this.gitter[i]) this.entlade(i);
    for (const w of this.wartend) this.auftragVorrat.push(w.buf);
    this.wartend.length = 0; this.gruppen.clear(); this.ungespeichert.clear(); this.sitzung++;
  }

  chunkBei(cx, cz) {
    const c = this.gitter[(cz & GM) << 7 | cx & GM];
    return c !== null && c.cx === cx && c.cz === cz ? c : null;
  }
  // Block mit Zusatzbits; außerhalb geladener Chunks fester Kernfels
  roh(x, y, z) {
    if (y < 0) return D.KERNFELS;
    if (y >= D.CH) return D.LUFT;
    const cx = x >> 4, cz = z >> 4, c = this.gitter[(cz & GM) << 7 | cx & GM];
    if (c === null || !c.erzeugt || c.cx !== cx || c.cz !== cz) return D.KERNFELS;
    return c.bloecke[y << 8 | (z & 15) << 4 | x & 15];
  }
  // Zusatz eines Bauteils, -1 = hier steht keines
  zusatz(x, y, z) {
    if (y < 0 || y >= D.CH) return -1; const c = this.chunkBei(x >> 4, z >> 4); if (c === null || c.zusatz === null) return -1;
    const s = c.zusatz.get(y << 8 | (z & 15) << 4 | x & 15); return s === undefined || (s & 63) >= D.BETTSTOFF ? -1 : s;
  }
  // fließendes Wasser: Stufe 1-7, 0 = fallend, -1 = keines
  flussstufe(x, y, z) {
    if (y < 0 || y >= D.CH) return -1; const c = this.chunkBei(x >> 4, z >> 4); if (c === null || c.zusatz === null) return -1;
    const s = c.zusatz.get(y << 8 | (z & 15) << 4 | x & 15); return s === undefined || (s & 63) !== D.WASSERSTOFF ? -1 : D.artVon(s);
  }
  // Farbe eines Bettes
  bettfarbe(x, y, z) { const c = y < 0 || y >= D.CH ? null : this.chunkBei(x >> 4, z >> 4), s = c === null || c.zusatz === null ? undefined : c.zusatz.get(y << 8 | (z & 15) << 4 | x & 15); return s !== undefined && (s & 63) === D.BETTSTOFF ? s >> 9 : D.TUERKIS; }
  // Blocknummer, bei Bauteilen die Nummer des Gegenstands (ab D.BAU_AB)
  block(x, y, z) { const b = this.roh(x, y, z); if (b >= D.BAU_OFFEN && b <= D.BAU_DICHT) { const s = this.zusatz(x, y, z); if (s >= 0) return D.bauDing(s); } return D.ART[b]; }
  lichtBei(x, y, z) {                               // Himmelslicht << 4 | Fackellicht
    if (y >= D.CH) return 240;
    if (y < 0) return 0;
    const c = this.chunkBei(x >> 4, z >> 4);
    return c !== null && c.hatLicht ? c.licht[y << 8 | (z & 15) << 4 | x & 15] : 240;
  }
  bereit(x, z) { const c = this.chunkBei(x >> 4, z >> 4); return c !== null && c.erzeugt; }

  // v: Byte, bei Bauteilen dazu der Zusatz ab Bit 8
  setze(x, y, z, v) {
    if (y < 0 || y >= D.CH) return;
    const cx = x >> 4, cz = z >> 4, c = this.chunkBei(cx, cz);
    if (c === null || !c.erzeugt) return;
    const i = y << 8 | (z & 15) << 4 | x & 15, alt = c.bloecke[i], b = v & 255;
    if (alt === b && (v > 255 ? c.zusatz !== null && c.zusatz.get(i) === v >> 8 : c.zusatz === null || !c.zusatz.has(i))) return;
    c.bloecke[i] = b; if (v > 255) (c.zusatz ||= new Map()).set(i, v >> 8); else if (c.zusatz !== null) c.zusatz.delete(i);
    const k = schluessel(cx, cz);
    let m = this.aenderungen.get(k);
    if (!m) this.aenderungen.set(k, m = new Map());
    m.set(i, v); this.ungespeichert.add(k); if (alt === D.BIENENSTOCK || b === D.BIENENSTOCK) this.stoeckeSuchen(c);
    // betroffene Netze: bei Lichtänderung alle in Lichtreichweite, sonst nur angrenzende
    const licht = D.DAEMPFUNG[alt] !== D.DAEMPFUNG[b] || alt === D.FACKEL || b === D.FACKEL, r = licht ? 14 : 1;
    const lx = x & 15, lz = z & 15;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const wx = dx < 0 ? lx + 1 : dx > 0 ? 16 - lx : 0, wz = dz < 0 ? lz + 1 : dz > 0 ? 16 - lz : 0;
      if (licht ? wx + wz > r : wx > 1 || wz > 1) continue;
      const n = this.chunkBei(cx + dx, cz + dz);
      if (n !== null && n.erzeugt) { n.schmutzig = true; if (n.hatNetz || n.laeuft) { n.eilig = true; this.eilt = true; } }
    }
    this.offen = true; if (this.beiSetzen !== null) this.beiSetzen(x, y, z, alt, b);
  }

  // Bienenstöcke eines Chunks merken: flache Liste x, y, z
  stoeckeSuchen(c) {
    let l = null; for (let i = c.bloecke.indexOf(D.BIENENSTOCK); i >= 0; i = c.bloecke.indexOf(D.BIENENSTOCK, i + 1)) (l || (l = [])).push(c.cx * 16 + (i & 15), i >> 8, c.cz * 16 + (i >> 4 & 15));
    c.stoecke = l;
  }
  // --- Aufträge ---
  waehleArbeiter() { let b = 0; for (let i = 1; i < this.last.length; i++) if (this.last[i] < this.last[b]) b = i; return b; }
  nachbarnDa(cx, cz) {
    for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) { const c = this.chunkBei(cx + x, cz + z); if (c === null || !c.erzeugt) return false; }
    return true;
  }
  vernetze(c, gruppe) {
    let buf = this.auftragVorrat.pop();
    if (!buf) buf = new ArrayBuffer(AUFTRAG_BYTES);
    const ziel = new Uint8Array(buf);
    for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) ziel.set(this.chunkBei(c.cx + x, c.cz + z).bloecke, ((z + 1) * 3 + x + 1) * D.VOLUMEN);
    let bau = null;
    for (let q = 0; q < 9; q++) { const n = this.chunkBei(c.cx + q % 3 - 1, c.cz + (q / 3 | 0) - 1).zusatz; if (n !== null && n.size) { bau ||= []; for (const [i, s] of n) bau.push(q << 16 | i, s); } }
    c.laeuft = true; c.schmutzig = false; c.eilig = false;
    const w = this.waehleArbeiter(); this.last[w]++; this.unterwegs++;
    this.arbeiter[w].postMessage({ t: 'netz', cx: c.cx, cz: c.cz, k: c.kennung, s: this.sitzung, g: gruppe, buf, bau, alt: null }, [buf]);
  }
  fernAuftrag(m) { const w = this.waehleArbeiter(); this.last[w]++; this.arbeiter[w].postMessage(m); }
  stoffAuftrag(w, m) { this.last[w]++; this.arbeiter[w].postMessage(m); }
  antwort(w, m) {
    if (m.t === 'instrument') { this.beiInstrument(m); return; }
    this.last[w]--; if (m.t === 'stoffe') { this.beiStoff(w, m); return; } if (m.t === 'fern') { this.fern(m); return; } this.unterwegs--;
    const c = this.chunkBei(m.cx, m.cz), gilt = m.s === this.sitzung && c !== null && c.kennung === m.k;
    if (m.t === 'gen') {
      const b = new Uint8Array(m.buf);
      if (!gilt) { this.blockVorrat.push(b); return; }
      const a = this.aenderungen.get(schluessel(c.cx, c.cz));
      if (a) for (const [i, v] of a) { b[i] = v; if (v > 255) (c.zusatz ||= new Map()).set(i, v >> 8); }
      c.bloecke = b; this.stoeckeSuchen(c); c.erzeugt = true; c.schmutzig = true; this.geladen++; this.offen = true;
      return;
    }
    if (m.alt) this.auftragVorrat.push(m.alt);
    if (!gilt) { if (!m.alt) this.auftragVorrat.push(m.buf); this.gruppeWeiter(m.g); return; }
    m.c = c; this.wartend.push(m);
    this.gruppeWeiter(m.g);
  }
  gruppeWeiter(g) { if (g) { const n = this.gruppen.get(g); if (n !== undefined) { if (n <= 1) this.gruppen.delete(g); else this.gruppen.set(g, n - 1); } } }
  hochladen(m) {
    const c = m.c;
    if (m.s === this.sitzung && c.kennung === m.k) {
      c.kopf.set(new Int32Array(m.buf, 0, KOPF / 4));
      c.licht.set(new Uint8Array(m.buf, KOPF, LICHT)); c.hatLicht = true;
      c.bunt = bunteStellen(c.zusatz); this.lichtStand++;
      this.grafik.netzLaden(c, m.buf, c.kopf[0], c.kopf[1], c.kopf[K_PFLANZ], c.kopf[K_LAUB]);
      c.laeuft = false; c.hatNetz = true; this.sichtNeu = true; if (m.g) this.sofort = true; this.grafik.deckt(c.cx, c.cz, true);
      if (c.schmutzig) this.offen = true;
    }
    if (!m.alt && this.auftragVorrat.length < 24) this.auftragVorrat.push(m.buf);
  }
  entlade(i) {
    const c = this.gitter[i];
    this.gitter[i] = null; this.grafik.netzFrei(c); this.grafik.deckt(c.cx, c.cz, false);
    if (c.erzeugt) this.geladen--;
    if (c.bloecke) { this.blockVorrat.push(c.bloecke); c.bloecke = null; }
    c.zusatz = null; c.bunt = null;
    c.erzeugt = c.schmutzig = c.eilig = c.laeuft = c.hatNetz = c.hatLicht = false; c.kennung = 0;
    this.chunkVorrat.push(c);
  }

  // je Bild einmal: Mittelpunkt nachführen, Aufträge vergeben, fertige Netze begrenzt hochladen
  aktualisiere(x, z, budget) {
    const mx = Math.floor(x) >> 4, mz = Math.floor(z) >> 4;
    if (mx !== this.mx || mz !== this.mz) {
      this.mx = mx; this.mz = mz; this.offen = true; this.sichtNeu = true; this.raeumen = true;
    }
    if (this.eilt) {                                // Blockänderungen zuerst, gemeinsam anzeigen
      this.eilt = false;
      let n = 0; const g = ++this.gruppeNr;
      for (let dz = -this.sichtweite - 1; dz <= this.sichtweite + 1; dz++) for (let dx = -this.sichtweite - 1; dx <= this.sichtweite + 1; dx++) {
        const c = this.chunkBei(mx + dx, mz + dz);
        if (c === null || !c.eilig) continue;
        if (c.laeuft || !this.nachbarnDa(c.cx, c.cz)) { this.eilt = true; continue; }
        this.vernetze(c, g); n++;
      }
      if (n > 1) this.gruppen.set(g, n);
    }
    if (this.offen) this.planen(mx, mz);
    // Hochladen: nächster Chunk zuerst
    let anzahl = 0; const t0 = performance.now();
    while (this.wartend.length) {
      let bi = -1, bd = 1e9;
      for (let i = 0; i < this.wartend.length; i++) {
        const m = this.wartend[i];
        if (m.g && this.gruppen.has(m.g)) continue;
        const d = m.g ? -1 : (m.cx - mx) * (m.cx - mx) + (m.cz - mz) * (m.cz - mz);
        if (d < bd) { bd = d; bi = i; }
      }
      if (bi < 0 || (bd >= 0 && (anzahl >= budget || performance.now() - t0 > 3))) break;
      const m = this.wartend[bi]; this.wartend[bi] = this.wartend[this.wartend.length - 1]; this.wartend.pop();
      this.hochladen(m); if (bd >= 0) anzahl++;
    }
  }
  planen(mx, mz) {
    const rand = this.sichtweite + 3.5;
    if (this.raeumen) for (let i = 0; i < this.gitter.length; i++) {
      const c = this.gitter[i];
      if (c !== null && Math.hypot(c.cx - mx, c.cz - mz) > rand) this.entlade(i);
    }
    if (this.raeumen) { this.raeumen = false; const frei = this.nGen >> 2; if (this.blockVorrat.length > frei + 60) this.blockVorrat.length = frei; if (this.chunkVorrat.length > frei + 60) this.chunkVorrat.length = frei; }   // nicht mehr Speicher aufheben als nötig
    let rest = Math.min(this.arbeiter.length * 3 - this.unterwegs, 40 - this.wartend.length), fertig = true;   // nicht schneller bauen, als die Grafikkarte abnimmt
    for (let i = 0; i < this.nGen; i++) {
      const cx = mx + this.sx[i], cz = mz + this.sz[i];
      let c = this.chunkBei(cx, cz);
      if (c === null) {
        fertig = false;
        if (rest <= 0) break;
        const platz = (cz & GM) << 7 | cx & GM;
        if (this.gitter[platz]) this.entlade(platz);
        c = this.chunkVorrat.pop() || new Chunk();
        c.cx = cx; c.cz = cz; c.kennung = ++this.kennung; this.gitter[platz] = c;
        const b = this.blockVorrat.pop(), buf = b ? b.buffer : new ArrayBuffer(D.VOLUMEN), w = this.waehleArbeiter();
        this.last[w]++; this.unterwegs++; rest--;
        this.arbeiter[w].postMessage({ t: 'gen', cx, cz, k: c.kennung, s: this.sitzung, buf }, [buf]);
      } else if (i < this.nNetz && c.schmutzig && !c.laeuft) {
        fertig = false;
        if (rest <= 0) break;
        if (this.nachbarnDa(cx, cz)) { this.vernetze(c, 0); rest--; }
      } else if (!c.erzeugt) fertig = false;
    }
    if (fertig) this.offen = false;
  }
  // Anteil der fertigen Netze im Umkreis r (Ladebildschirm)
  fortschritt(r) {
    let n = 0, f = 0;
    for (let i = 0; i < this.sd.length && this.sd[i] <= r; i++) { n++; const c = this.chunkBei(this.mx + this.sx[i], this.mz + this.sz[i]); if (c !== null && c.hatNetz) f++; }
    return f / n;
  }

  // Breitensuche über 16er-Abschnitte: gezeichnet wird nur, was durch offene Verbindungen erreichbar ist.
  // Sichtlinien laufen je Achse nur in eine Richtung, deshalb genügt Vorwärtsgehen; jede Eintrittsseite zählt einzeln.
  suche(kx, ky, kz) {
    const cx = Math.floor(kx) >> 4, cz = Math.floor(kz) >> 4, sy = Math.floor(ky) >> 4, ort = ((cx & 1023) << 15 | (cz & 1023) << 5) + sy;
    if (!this.sichtNeu && ort === this.sichtOrt) return; const t0 = performance.now();
    if (ort === this.sichtOrt && !this.sofort && t0 - this.sZuletzt < this.sDauer * 14) return;   // beim Laden weiter Umgebung nicht in jedem Bild neu suchen
    this.sofort = false;
    this.sichtNeu = false; this.sichtOrt = ort;
    const st = ++this.sichtStempel, q = this.sQ, bes = this.besucht, R = this.sichtweite + 1;
    bes.fill(0);
    let a = 0, e = 0;
    // Eintrag: dx+64 | dz+64 | s | Eintrittsseite (6 = Start)
    if (sy >= TEILE) { for (let i = 0; i < this.nNetz; i++) { const dx = this.sx[i], dz = this.sz[i]; bes[((cz + dz & GM) << 7 | cx + dx & GM) << 4 | TEILE - 1] = 4; q[e++] = dx + 64 | dz + 64 << 7 | TEILE - 1 << 14 | 2 << 18; } }
    else q[e++] = 64 | 64 << 7 | Math.max(0, sy) << 14 | 6 << 18;
    const sy0 = Math.max(0, sy);
    while (a < e) {
      const w = q[a++], dx = (w & 127) - 64, dz = (w >> 7 & 127) - 64, s = w >> 14 & 15, ein = w >> 18;
      const c = this.chunkBei(cx + dx, cz + dz);
      let verb = 0x7fff;
      if (c !== null && c.hatNetz) {
        verb = c.kopf[K_VERB + s];
        if (c.sichtStempel !== st) { c.sichtStempel = st; c.sMin = c.sMax = s; } else { if (s < c.sMin) c.sMin = s; if (s > c.sMax) c.sMax = s; }
      }
      for (let d = 0; d < 6; d++) {
        if (ein !== 6 && (d === ein || !(verb >> PAAR[ein * 6 + d] & 1))) continue;
        let nx = dx, nz = dz, ns = s;
        if (d === 0) { if (dx < 0) continue; nx++; } else if (d === 1) { if (dx > 0) continue; nx--; }
        else if (d === 2) { if (s < sy0 || sy >= TEILE) continue; ns++; } else if (d === 3) { if (s > sy0) continue; ns--; }
        else if (d === 4) { if (dz < 0) continue; nz++; } else { if (dz > 0) continue; nz--; }
        if (ns < 0 || ns >= TEILE || nx * nx + nz * nz > R * R) continue;
        const i = ((cz + nz & GM) << 7 | cx + nx & GM) << 4 | ns, seite = d ^ 1;
        if (bes[i] >> seite & 1) continue;
        bes[i] |= 1 << seite; q[e++] = nx + 64 | nz + 64 << 7 | ns << 14 | seite << 18;
      }
    }
    this.sZuletzt = performance.now(); this.sDauer = this.sZuletzt - t0;
  }
}
