// Was sich in der Welt von selbst verändert: Felder und Setzlinge wachsen, Gras kehrt zurück, Laub ohne Stamm fällt, Sand und Kies rutschen nach, Wasser fließt.
// Es rechnet nur, solange gespielt wird, dafür auch in Gegenden, die gerade nicht geladen sind.
import * as D from './daten.js';
import { schluessel, ausSchluessel } from './welt.js';
import { eins, schiebe } from './raum.js';

const RUNDE = 10;                                   // Sekunden, in denen jede Stelle einmal an die Reihe kommt
const REIFE = 130, TROCKEN = 2.2, BAUMZEIT = 260, GRASZEIT = 110, HONIGZEIT = 420;   // mittlere Dauer je Stufe in Sekunden
const nr = (x, y, z) => ((x + 2097152) * 4194304 + (z + 2097152)) * 256 + y;
const GRASIG = b => b === D.GRAS || b === D.ALMRASEN || b === D.TROCKENRASEN || b === D.LAUBBODEN;
const NACHBARN = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const waechst = b => D.STUFE[b] >= 0 || D.BAUM[b] !== undefined || D.ART[b] === D.ACKER || b === D.ERDE;

export class Natur {
  // tu: { stuetze(x, y, z), wirf(id, n, x, y, z), klang(stoff, x, y, z), belegt(x, y, z), hoch() }
  constructor(welt, dinge, tu) {
    this.welt = welt; this.dinge = dinge; this.tu = tu; this.liste = []; this.wo = new Map(); this.an = 0; this.rest = 0; this.regen = false;
    this.wasser = []; this.wasserUhr = 0; this.stamm = []; this.stammUhr = 0; this.laub = []; this.laubUhr = 0; this.fest = new Set(); this.honig = new Map(); this.fall = [];
    welt.beiSetzen = (x, y, z, alt, neu) => this.geaendert(x, y, z, alt, neu);
  }
  // --- Laden und Speichern ---
  oeffne(daten) {
    this.liste.length = this.wasser.length = this.stamm.length = this.laub.length = this.fall.length = 0; this.wo.clear(); this.an = this.rest = 0; const d = daten || {};
    this.fest = new Set(d.laub || []); this.honig = new Map(d.honig || []); const alt = !d.laub;
    for (const [k, m] of this.welt.aenderungen) {
      const [cx, cz] = ausSchluessel(k);
      for (const [i, v] of m) {
        const b = v & 255;
        const x = cx * 16 + (i & 15), y = i >> 8, z = cz * 16 + (i >> 4 & 15);
        if (alt && D.LAUB[b]) this.fest.add(nr(x, y, z));   // in älteren Spielständen stammt geändertes Laub immer vom Spieler
        if (waechst(b)) this.merke(x, y, z); else if (b === D.LUFT && y > 44 && !m.has(i - 256)) this.merke(x, y - 1, z);
      }
    }
  }
  daten() { return { laub: [...this.fest], honig: [...this.honig] }; }
  merke(x, y, z) { const k = nr(x, y, z); if (!this.wo.has(k)) { this.wo.set(k, true); this.liste.push(x, y, z); } }

  // --- Lesen und Schreiben, auch außerhalb der geladenen Gegend (dort nur, was schon einmal geändert wurde) ---
  lies(x, y, z) { if (this.welt.bereit(x, z)) return this.welt.roh(x, y, z); const m = this.welt.aenderungen.get(schluessel(x >> 4, z >> 4)), b = m && m.get(y << 8 | (z & 15) << 4 | x & 15); return b === undefined ? -1 : b & 255; }
  schreibe(x, y, z, b) {
    if (this.welt.bereit(x, z)) { this.welt.setze(x, y, z, b); return; }
    const k = schluessel(x >> 4, z >> 4), m = this.welt.aenderungen.get(k); if (m) { m.set(y << 8 | (z & 15) << 4 | x & 15, b); this.welt.ungespeichert.add(k); }
  }

  // --- Jede Blockänderung kommt hier vorbei ---
  geaendert(x, y, z, alt, neu) {
    if (waechst(neu)) this.merke(x, y, z);
    if (!D.FEST[neu] && D.FEST[alt] && y > 40) this.merke(x, y - 1, z);
    if (D.HALT[neu] && neu !== D.GLAS && !D.LAUB[neu]) { const u = this.welt.roh(x, y - 1, z); if (GRASIG(u) || D.ART[u] === D.ACKER) this.welt.setze(x, y - 1, z, D.ERDE); }   // ohne Licht wird aus Gras und Acker wieder Erde
    if (D.LAUB[alt]) this.fest.delete(nr(x, y, z));
    if (D.STAMM[alt] && !D.STAMM[neu]) { this.stamm.push(x, y, z); this.stammUhr = 1.6; }
    if (D.FAELLT[neu]) this.rutsche(x, y, z);
    if (!D.FEST[neu]) { if (D.FAELLT[this.welt.roh(x, y + 1, z)]) this.rutsche(x, y + 1, z); if (neu === D.LUFT) this.wasser.push(x, y, z); }
  }
  vonHand(x, y, z) { this.fest.add(nr(x, y, z)); }

  // vergehende Zeit; Schlafen überspringt viele Sekunden auf einmal
  schritt(dt) {
    this.falle(dt); const n = this.liste.length / 3; this.rest += n * dt / RUNDE;
    for (let q = Math.min(400, Math.floor(this.rest)), i = 0; i < q; i++) this.eine(RUNDE); this.rest -= Math.floor(this.rest);
    if (this.honig.size) for (const [k, t] of this.honig) if (t > dt) this.honig.set(k, t - dt); else this.honig.delete(k);
    this.wasserUhr -= dt; if (this.wasser.length && this.wasserUhr <= 0) { this.wasserUhr = 0.22; this.fliesse(); }
    if (this.stamm.length && (this.stammUhr -= dt) <= 0) this.pruefeLaub();
    this.laubUhr -= dt; if (this.laub.length && this.laubUhr <= 0) { this.laubUhr = 0.7; this.laubFall(); }
  }
  vorspulen(sek) { const runden = Math.floor(sek / RUNDE); for (let r = 0; r < Math.min(runden, 90); r++) for (let i = 0, n = this.liste.length / 3; i < n && i < 3000; i++) this.eine(RUNDE); for (const [k, t] of this.honig) if (t > sek) this.honig.set(k, t - sek); else this.honig.delete(k); }
  eine(t) {
    const l = this.liste; if (!l.length) return; if (this.an >= l.length) this.an = 0; const o = this.an, x = l[o], y = l[o + 1], z = l[o + 2];
    if (this.stelle(x, y, z, t)) { this.an += 3; return; }
    this.wo.delete(nr(x, y, z)); const e = l.length - 3; l[o] = l[e]; l[o + 1] = l[e + 1]; l[o + 2] = l[e + 2]; l.length = e;   // hier wächst nichts mehr
  }
  hell(x, y, z) { if (!this.welt.bereit(x, z)) return true; const l = this.welt.lichtBei(x, y, z); return Math.max(l >> 4, l & 15) >= 9; }
  feucht(x, y, z) {
    if (this.regen && (!this.welt.bereit(x, z) || this.welt.lichtBei(x, y + 1, z) >> 4 >= 14)) return true;
    for (let r = 1; r <= 4; r++) for (let a = -r; a < r; a++) for (const [u, w] of [[a, -r], [r, a], [-a, r], [-r, -a]]) { const b = this.lies(x + u, y, z + w); if (b >= 0 && (D.NASS[b] || D.NASS[Math.max(0, this.lies(x + u, y + 1, z + w))])) return true; }
    return false;
  }
  // eine Stelle ist dran; false = streichen
  stelle(x, y, z, t) {
    const b = this.lies(x, y, z), da = this.welt.bereit(x, z); if (b < 0) return !da;
    if (D.ART[b] === D.ACKER) {
      if (da) { const f = this.feucht(x, y, z), o = this.lies(x, y + 1, z); if (f !== (b === D.ACKER_NASS) && (f || Math.random() < 0.5)) this.schreibe(x, y, z, f ? D.ACKER_NASS : D.ACKER); else if (!f && o === D.LUFT && Math.random() < t / 500) this.schreibe(x, y, z, D.ERDE); }
      return true;                                  // unbestellt und trocken wird der Acker mit der Zeit wieder zu Erde
    }
    const s = D.STUFE[b];
    if (s >= 0) {
      if (s > 2) return true; const nass = this.lies(x, y - 1, z) === D.ACKER_NASS;
      if (Math.random() < t / (nass ? REIFE : REIFE * TROCKEN) && this.hell(x, y, z)) this.schreibe(x, y, z, D.FRUECHTE[D.ART[b]][s + 1]); return true;
    }
    if (D.BAUM[b]) { if (da && Math.random() < t / BAUMZEIT && this.hell(x, y, z)) this.baum(x, y, z, b); return true; }
    if (b !== D.ERDE) return false;
    if (!da) return true; const o = this.welt.roh(x, y + 1, z); if (D.FEST[o] || D.NASS[o]) return false;
    if (Math.random() < t / GRASZEIT && this.welt.lichtBei(x, y + 1, z) >> 4 >= 9) for (let i = 0; i < 12; i++) { const [u, w] = NACHBARN[i & 3], g = this.lies(x + u, y + [0, 1, -1][i >> 2], z + w); if (g >= 0 && GRASIG(g)) { this.welt.setze(x, y, z, g); return false; } }
    return true;
  }

  // --- Aus dem Setzling wird ein Baum, wenn er genug Platz hat ---
  baum(x, y, z, b) {
    const [stamm, laub, nadel] = D.BAUM[b], w = this.welt, r = Math.random, hoehe = nadel ? 7 + Math.floor(r() * 6) : 5 + Math.floor(r() * 4), frei = q => q === D.LUFT || D.LAUB[q] === 1 || (!D.FEST[q] && !D.NASS[q]);
    if (y + hoehe + 3 >= D.CH || this.tu.belegt(x, y, z)) return false; for (let i = 1; i < hoehe + 2; i++) if (!frei(w.roh(x, y + i, z))) return false;
    for (const [a, c] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (!w.bereit(x + a, z + c)) return false;
    const blatt = (a, u, c) => { const q = w.roh(a, u, c); if (q === D.LUFT || D.WEICHT[q]) w.setze(a, u, c, laub); };
    if (nadel) {
      let ring = 0.9; for (let u = hoehe + 1; u >= 2; u--) { const rad = u > hoehe ? 0.3 : Math.min(3.1, ring); for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) if ((a || c || u >= hoehe) && a * a + c * c <= rad * rad + 0.4 && (a * a + c * c < rad * rad - 0.6 || r() < 0.86)) blatt(x + a, y + u, z + c); ring += u % 2 ? 0.95 : -0.35; }
    } else {
      const m = hoehe - 0.4, rb = 2.2 + r() * 0.7, rh = 2.1 + r() * 0.5;
      for (let u = -3; u <= 3; u++) for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) { const q = (a * a + c * c) / (rb * rb) + u * u / (rh * rh); if (q <= 1 && (q < 0.7 || r() < 0.75)) blatt(x + a, y + Math.round(m) + u, z + c); }
    }
    for (let u = 0; u < hoehe; u++) w.setze(x, y + u, z, stamm);
    const f = w.roh(x, y - 1, z); if (GRASIG(f)) w.setze(x, y - 1, z, D.ERDE); return true;
  }

  // --- Laub, das keinen Stamm mehr erreicht, fällt nach und nach ab ---
  pruefeLaub() {
    const s = this.stamm.splice(0), w = this.welt, R = 8, B = 2 * R + 1, H = 27; let x = 0, y = 0, z = 0; const n = s.length / 3; for (let i = 0; i < s.length; i += 3) { x += s[i]; y += s[i + 1]; z += s[i + 2]; } x = Math.round(x / n); y = Math.round(y / n); z = Math.round(z / n);
    const art = new Uint8Array(B * B * H), rand = [], an = (a, u, c) => (u * B + c) * B + a, y0 = y - 9;
    for (let u = 0; u < H; u++) for (let c = 0; c < B; c++) for (let a = 0; a < B; a++) { const b = w.roh(x + a - R, y0 + u, z + c - R), i = an(a, u, c); if (D.LAUB[b]) art[i] = 1; else if (D.STAMM[b] || D.STAMM[D.ART[b]]) { art[i] = 2; rand.push(a, u, c, 0); } }
    for (let i = 0; i < rand.length; i += 4) {     // vom Holz aus durch das Laub, höchstens sieben Schritte weit
      const t = rand[i + 3]; if (t >= 7) continue;
      for (let du = -1; du < 2; du++) for (let dc = -1; dc < 2; dc++) for (let da = -1; da < 2; da++) { const a = rand[i] + da, u = rand[i + 1] + du, c = rand[i + 2] + dc; if (a < 0 || u < 0 || c < 0 || a >= B || c >= B || u >= H) continue; const j = an(a, u, c); if (art[j] === 1) { art[j] = 3; rand.push(a, u, c, t + 1); } }
    }
    for (let u = 0; u < H; u++) for (let c = 2; c < B - 2; c++) for (let a = 2; a < B - 2; a++) if (art[an(a, u, c)] === 1) { const p = [x + a - R, y0 + u, z + c - R]; if (!this.fest.has(nr(...p))) this.laub.push(p); }
    for (let i = this.laub.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), q = this.laub[i]; this.laub[i] = this.laub[j]; this.laub[j] = q; }
  }
  laubFall() {
    for (let i = Math.max(4, Math.ceil(this.laub.length / 14)); i > 0 && this.laub.length; i--) {
      const [x, y, z] = this.laub.pop(), b = D.ART[this.welt.roh(x, y, z)]; if (!D.LAUB[b]) continue;
      this.welt.setze(x, y, z, D.LUFT); this.tu.stuetze(x, y, z); if (i === 1) this.tu.klang('laub', x + 0.5, y + 0.5, z + 0.5); for (const [id, n] of laubBeute(b, 1)) this.tu.wirf(id, n, x + 0.5, y + 0.3, z + 0.5);
    }
  }

  // --- Sand, Kies und Geröll fallen, wenn darunter nichts mehr ist ---
  rutsche(x, y, z) {
    if (y < 2 || this.fall.length > 80) return; const w = this.welt, u = w.roh(x, y - 1, z); if (D.FEST[u] || !w.bereit(x, z)) return;
    const b = w.roh(x, y, z), nass = D.NASS[w.roh(x, y + 1, z)] === 1 || NACHBARN.some(([a, c]) => D.NASS[w.roh(x + a, y, z + c)] === 1);
    this.fall.push({ x, y, z, vy: 0, b }); w.setze(x, y, z, nass ? D.WASSER : D.LUFT); this.tu.stuetze(x, y, z);
  }
  falle(dt) {
    for (let i = this.fall.length - 1; i >= 0; i--) {
      const f = this.fall[i], w = this.welt; if (!w.bereit(f.x, f.z)) continue;
      const nass = D.NASS[w.roh(f.x, Math.floor(f.y), f.z)] === 1; f.vy = Math.min(nass ? 4 : 26, f.vy + (nass ? 8 : 24) * dt); f.y -= f.vy * dt;
      const u = Math.floor(f.y); if (u > 0 && !D.FEST[w.roh(f.x, u, f.z)]) continue; this.lande(i);
    }
  }
  lande(i) {
    const f = this.fall[i], w = this.welt; this.fall.splice(i, 1); let y = Math.max(1, Math.floor(f.y)); while (y < D.CH - 1 && D.FEST[w.roh(f.x, y, f.z)]) y++;
    const da = w.roh(f.x, y, f.z), auf = w.roh(f.x, y - 1, f.z);
    if (!D.HALT[auf]) { this.tu.wirf(f.b, 1, f.x + 0.5, y + 0.3, f.z + 0.5); return; }   // auf Zaun oder Bett zerfällt es
    if (da !== D.LUFT && !D.NASS[da]) this.tu.raeume(f.x, y, f.z);
    w.setze(f.x, y, f.z, f.b); this.tu.stuetze(f.x, y, f.z); this.tu.klang(D.BLOECKE[f.b].klang, f.x + 0.5, y + 0.5, f.z + 0.5); this.tu.hoch();
  }
  setzeAb() { for (let i = this.fall.length - 1; i >= 0; i--) { const f = this.fall[i]; while (f.y > 1 && !D.FEST[this.welt.roh(f.x, Math.floor(f.y) - 1, f.z)]) f.y--; if (this.welt.bereit(f.x, f.z)) this.lande(i); } }   // vor dem Speichern

  // --- Wasser: fällt in Löcher und gleicht sich zwischen zwei nassen Nachbarn aus ---
  fliesse() {
    const s = this.wasser.splice(0, 90), w = this.welt;
    for (let i = 0; i < s.length; i += 3) {
      const x = s[i], y = s[i + 1], z = s[i + 2]; if (!w.bereit(x, z)) continue; const b = w.roh(x, y, z); if (D.FEST[b] || D.NASS[b]) continue;
      let n = 0; for (const [a, c] of NACHBARN) if (D.NASS[w.roh(x + a, y, z + c)]) n++; const u = w.roh(x, y - 1, z);
      if (!D.NASS[w.roh(x, y + 1, z)] && !(n > 1 && (D.FEST[u] || D.NASS[u]))) continue;
      if (b !== D.LUFT) this.tu.raeume(x, y, z); w.setze(x, y, z, D.WASSER); this.tu.stuetze(x, y, z); if (i === 0) this.tu.klang('wasser', x + 0.5, y + 0.5, z + 0.5);
      if (y > 1) this.wasser.push(x, y - 1, z); for (const [a, c] of NACHBARN) this.wasser.push(x + a, y, z + c);
    }
  }

  zeichne() {
    if (!this.fall.length) return; const g = this.dinge.grafik, m = this.dinge.knochen; g.dingBeginn();
    for (const f of this.fall) { const l = this.welt.lichtBei(f.x, Math.floor(f.y + 0.9), f.z); eins(m); schiebe(m, f.x + 0.5 - g.kx, f.y + 0.5 - g.ky, f.z + 0.5 - g.kz); this.dinge.zeichne(D.ART[f.b], l >> 4, l & 15); }
    g.dingEnde();
  }
}

// Was beim Abbauen oder Verwelken herauskommt: Liste aus [Gegenstand, Anzahl]
const zufall = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function laubBeute(b, mal) { const r = Math.random(), s = D.LAUBSETZLING[b]; if (s && r < 0.06 * mal) return [[s, 1]]; if (b === D.APFELLAUB && r < 0.12 * mal) return [[D.APFEL, 1]]; return r > 1 - 0.03 * mal ? [[D.STOCK, 1]] : []; }
export function beuteVon(roh, zusatz = -1) {        // zusatz: bei Bauteilen
  if (zusatz >= 0) return [[D.bauDing(zusatz), 1]];
  const b = D.ART[roh], s = D.STUFE[roh];
  if (s >= 0) return b === D.WEIZENPFLANZE ? s > 2 ? [[D.WEIZEN, 1], [D.WEIZENSAMEN, zufall(1, 3)]] : [[D.WEIZENSAMEN, 1]] : [[b === D.KAROTTENPFLANZE ? D.KAROTTE : D.ERDAPFEL, s > 2 ? zufall(2, 4) : 1]];
  if (D.BYTEDING[roh]) return [[D.BYTEDING[roh], 1]];
  const a = [[D.BLOECKE[b].beute, 1]], r = Math.random();
  if (D.LAUB[b]) a.push(...laubBeute(b, 1));
  else if (b === D.GRAS_NIEDRIG || b === D.GRAS_HOCH || b === D.FEDERGRAS) { if (r < 0.15) a.push([D.WEIZENSAMEN, 1]); else if (r < 0.18) a.push([D.KAROTTE, 1]); else if (r < 0.21) a.push([D.ERDAPFEL, 1]); }
  return a;
}
export { HONIGZEIT };
export const stockSchluessel = nr;
