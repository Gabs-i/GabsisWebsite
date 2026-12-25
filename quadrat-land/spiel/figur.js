// Spielfigur: Aussehen (Haut) als kleine Pixelbilder je Körperfläche, Modell, Bewegung und die Hand in der Ich-Ansicht.
import * as D from './daten.js';
import { T } from './texturen.js';
import { Netz, N, U, V, eins, kopiere, schiebe, skaliere, drehX, drehY, drehZ } from './raum.js';

// Körperteile in Pixeln: Breite, Höhe, Tiefe; Ort der kleinsten Ecke; Drehpunkt. Die Figur blickt nach -z, rechts ist +x.
export const TEILE = [
  { name: 'Kopf', b: 8, h: 8, t: 8, ort: [-4, 23, -4], achse: [0, 23, 0] },
  { name: 'Körper', b: 8, h: 11, t: 5, ort: [-4, 12, -2.5], achse: [0, 23, 0] },
  { name: 'Rechter Arm', b: 4, h: 11, t: 4, ort: [4, 12, -2], achse: [5, 21, 0] },
  { name: 'Linker Arm', b: 4, h: 11, t: 4, ort: [-8, 12, -2], achse: [-5, 21, 0] },
  { name: 'Rechtes Bein', b: 4, h: 12, t: 4, ort: [0, 0, -2], achse: [2, 12, 0] },
  { name: 'Linkes Bein', b: 4, h: 12, t: 4, ort: [-4, 0, -2], achse: [-2, 12, 0] }];
export const SEITEN = ['Rechts', 'Links', 'Oben', 'Unten', 'Hinten', 'Vorne'];   // Reihenfolge wie die Flächen in raum.js
export const masse = (teil, seite) => { const { b, h, t } = TEILE[teil]; return seite < 2 ? [t, h] : seite < 4 ? [b, t] : [b, h]; };
const ANFANG = []; let laenge = 0;
for (let p = 0; p < TEILE.length; p++) for (let s = 0; s < 6; s++) { const [b, h] = masse(p, s); ANFANG.push(laenge); laenge += b * h * 3; }
export const stelle = (teil, seite, x, y) => ANFANG[teil * 6 + seite] + (y * masse(teil, seite)[0] + x) * 3;

export function standardHaut() {
  const d = new Uint8Array(laenge); let z = 7;
  const r = () => { z = Math.imul(z, 1103515245) + 12345 & 0x7fffffff; return (z >> 8) / 8388608; };
  const px = (p, s, x, y, f, streu = 0.07) => { const i = stelle(p, s, x, y), k = 1 + (r() - 0.5) * 2 * streu; for (let a = 0; a < 3; a++) d[i + a] = Math.min(255, f[a] * k); };
  const alle = (p, farbe) => { for (let s = 0; s < 6; s++) { const [b, h] = masse(p, s); for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const f = farbe(s, x, y, b, h); if (f) px(p, s, x, y, f); } } };
  const HAUT = [226, 176, 138], SCHATTEN = [204, 150, 114], HAAR = [134, 62, 34], HAARHELL = [162, 82, 44], SCHAL = [224, 164, 60], JACKE = [38, 104, 112], JACKEHELL = [52, 126, 132], KNOPF = [236, 214, 160], GURT = [74, 48, 32], HOSE = [96, 74, 58], FLICKEN = [122, 96, 72], STIEFEL = [58, 42, 34], SOHLE = [36, 28, 24];
  alle(0, (s, x, y) => {                            // Kopf mit Wuschelhaar
    const haar = (x * 3 + y * 5) % 4 ? HAAR : HAARHELL;
    if (s === 2 || s === 4) return s === 4 && y === 7 && x > 1 && x < 6 ? HAUT : haar;
    if (s === 3) return SCHATTEN;
    if (s === 5) return y < 2 || (y === 2 && (x < 3 || x > 6)) || (y < 5 && (x === 0 || x === 7)) ? haar : y === 5 && (x === 1 || x === 6) ? [222, 148, 118] : HAUT;
    const vorn = s === 0 ? 7 - x : x;               // Abstand vom Gesicht: rechte Seite blickt zum rechten Bildrand
    return y < 3 || (vorn < 5 && y < 6) || (vorn < 3 && y < 7) ? haar : y === 4 && vorn === 5 ? SCHATTEN : HAUT;
  });
  for (const x of [1, 5]) { px(0, 5, x + (x === 5 ? 1 : 0), 4, [248, 246, 240], 0); px(0, 5, x + (x === 5 ? 0 : 1), 4, [58, 92, 52], 0); }
  px(0, 5, 3, 5, SCHATTEN); px(0, 5, 4, 5, SCHATTEN); for (const x of [3, 4]) px(0, 5, x, 6, [170, 88, 76]);
  alle(1, (s, x, y, b, h) => {                       // Jacke mit Schal, Knopfleiste und Gürtel
    if (s === 2) return SCHAL; if (s === 3) return HOSE;
    if (y < 2) return (x + y) % 3 ? SCHAL : [204, 140, 44]; if (s === 5 && x === 5 && y < 5) return SCHAL;
    if (y === h - 2) return s === 5 && (x === 3 || x === 4) ? KNOPF : GURT; if (y === h - 1) return JACKE;
    if (s === 5 && x === 3) return y % 3 === 0 ? KNOPF : [28, 82, 90]; return y === 2 ? JACKEHELL : JACKE;
  });
  for (const p of [2, 3]) alle(p, (s, x, y, b, h) => s === 2 ? JACKEHELL : s === 3 ? SCHATTEN : y >= h - 3 ? HAUT : y === h - 4 ? KNOPF : y === 0 ? JACKEHELL : JACKE);
  for (const p of [4, 5]) alle(p, (s, x, y, b, h) => s === 2 ? HOSE : s === 3 ? SOHLE : y === h - 1 ? SOHLE : y >= h - 4 ? STIEFEL : y === h - 5 ? [88, 66, 50] : p === 5 && s === 5 && y > 3 && y < 7 && x > 0 && x < 3 ? FLICKEN : HOSE);
  return d;
}
const ORT = 'quadrat-land-figur';
export function ladeHaut() { try { const t = atob(localStorage.getItem(ORT) || ''); if (t.length === laenge) return Uint8Array.from(t, c => c.charCodeAt(0)); } catch { /* dann gilt die Standardfigur */ } return standardHaut(); }
export function merkeHaut(d) { let t = ''; for (const v of d) t += String.fromCharCode(v); localStorage.setItem(ORT, btoa(t)); }

// Zweite Lage über einzelnen Pixelreihen, damit Haare, Schal, Ärmel und Stiefel abstehen. Sie nimmt die Farben der Haut darunter,
// eigene Figuren sehen also genauso aus, nur plastischer. [Teil, von Reihe, bis Reihe, Dicke, Deckel oben, Deckel unten]
const LAGEN = [[0, 0, 3, 0.45, true, false], [1, 0, 2, 0.7, true, true], [1, 8, 11, 0.3, false, true], [2, 0, 8, 0.28, true, true], [3, 0, 8, 0.28, true, true], [4, 8, 12, 0.35, true, true], [5, 8, 12, 0.35, true, true], [4, 0, 5, 0.12, false, true], [5, 0, 5, 0.12, false, true]];
function lagen(n, teil, ox, oy, oz, knochen, schicht) {
  const t = TEILE[teil], B = [t.b, t.h, t.t];
  for (const [p, r0, r1, d, oben, unten] of LAGEN) {
    if (p !== teil) continue; const lo = [ox - d, oy + t.h - r1 - (r1 === t.h ? d * 0.4 : 0), oz - d], hi = [ox + B[0] + d, oy + t.h - r0 + (r0 === 0 ? d : 0), oz + B[2] + d];
    for (let f = 0; f < 6; f++) {
      if ((f === 2 && !oben) || (f === 3 && !unten)) continue; const [b, h] = masse(teil, f), deckel = f === 2 || f === 3, m = lo.map((v, a) => (v + hi[a]) / 2), g = lo.map((v, a) => (hi[a] - v) / 2);
      // Deckel mitten am Körper nehmen die Farbe der Reihe darunter
      const innen = deckel && !((f === 2 && r0 === 0) || (f === 3 && r1 === t.h)), s = innen ? schicht + 5 : schicht + f, v0 = innen ? (f === 2 ? r0 : r1 - 1) + 0.1 : deckel ? 0 : r0, v1 = innen ? v0 + 0.8 : deckel ? h : r1, w = innen ? t.b : b;
      for (let e = 0; e < 4; e++) { const su = e === 1 || e === 2 ? 1 : -1, sv = e >= 2 ? 1 : -1; for (let a = 0; a < 3; a++) n.v.push(m[a] + (N[f][a] + U[f][a] * su + V[f][a] * sv) * g[a]); n.v.push((su + 1) / 2 * w / T, (sv > 0 ? v0 : v1) / T, s, knochen, f, 0); }
    }
  }
}
const MASS = 1.8 / 31, G2 = Math.PI / 2;

export class Figur {
  constructor(grafik, dinge) {
    this.grafik = grafik; this.dinge = dinge; this.knochen = new Float32Array(160); this.basis = new Float32Array(16);
    const n = new Netz();
    TEILE.forEach((t, p) => { const [ax, ay, az] = t.achse, [x, y, z] = t.ort; n.quader(x - ax, y - ay, z - az, t.b, t.h, t.t, p, f => { const [b, h] = masse(p, f); return [p * 6 + f, b / T, h / T]; }); lagen(n, p, x - ax, y - ay, z - az, p, p * 6); });
    n.quader(-0.9, 1.9, -4.75, 1.8, 1.3, 0.9, 0, () => [36, 1, 1]);   // Nase
    this.modell = n.fertig(grafik);
    const arm = new Netz(), a = TEILE[2]; arm.quader(-a.b / 2, -a.h, -a.t / 2, a.b, a.h, a.t, 0, f => { const [b, h] = masse(2, f); return [12 + f, b / T, h / T]; }); lagen(arm, 2, -a.b / 2, -a.h, -a.t / 2, 0, 12); this.arm = arm.fertig(grafik);
    this.tHaut = null; this.ziehe(ladeHaut());
    this.gier = 0; this.phase = 0; this.gang = 0; this.uhr = 0; this.nass = 0; this.kletter = 0; this.wand = 0; this.zug = 0; this.hieb = 1; this.dauer = 0.3; this.mahl = 0; this.kau = 0; this.rest = 1;   // hieb: 0..1 Fortschritt eines Schlages, 1 = Ruhe
  }
  ziehe(haut) {                                     // Haut anlegen: jede Fläche füllt die linke obere Ecke einer Texturschicht
    const d = new Uint8Array(37 * T * T * 4);
    for (let p = 0; p < 6; p++) for (let s = 0; s < 6; s++) { const [b, h] = masse(p, s); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const q = stelle(p, s, Math.min(x, b - 1), Math.min(y, h - 1)), o = ((p * 6 + s) * T * T + y * T + x) * 4; d[o] = haut[q]; d[o + 1] = haut[q + 1]; d[o + 2] = haut[q + 2]; d[o + 3] = 255; } }
    { const q = stelle(0, 5, 3, 5); for (let i = 0; i < T * T; i++) { const o = (36 * T * T + i) * 4; d[o] = haut[q]; d[o + 1] = haut[q + 1]; d[o + 2] = haut[q + 2]; d[o + 3] = 255; } }
    if (this.tHaut) this.grafik.gl.deleteTexture(this.tHaut);
    this.haut = haut; this.tHaut = this.grafik.array(d, 37);
  }
  schlag(dauer) { this.hieb = 0; this.dauer = dauer; }
  schritt(dt, sp) {
    this.uhr += dt; this.nass += ((sp.nass && !sp.fliegt && !sp.amBoden ? 1 : 0) - this.nass) * Math.min(1, dt * 5);
    if (this.hieb < 1) this.hieb = Math.min(1, this.hieb + dt / this.dauer);
    const v = Math.hypot(sp.vx, sp.vz); this.phase += Math.min(v, 9) * dt * 1.55; this.gang += ((sp.fliegt || (!sp.amBoden && !sp.nass) ? 0.15 : Math.min(1, v / 5)) - this.gang) * Math.min(1, dt * 9);
    const haengt = sp.leiter >= 0 && !sp.boot; this.kletter += ((haengt ? 1 : 0) - this.kletter) * Math.min(1, dt * 11); if (haengt) { this.wand = sp.leiter; this.zug = sp.sprosse * 5.2; }
    this.rudert = sp.boot !== null; if (this.rudert) { this.gier = sp.boot.gier; this.gang = 0; return; }
    if (haengt) { let q = this.wand * G2 - this.gier; q -= Math.round(q / 6.283185) * 6.283185; this.gier += q * Math.min(1, dt * 12); this.gang *= 1 - Math.min(1, dt * 12); return; }   // an der Leiter: Gesicht zur Wand
    // der Körper dreht sich dem Kopf und der Laufrichtung nach
    let ziel = sp.gier; if (v > 0.6) { const w = Math.atan2(-sp.vx, -sp.vz) - sp.gier, q = w - Math.round(w / 6.283185) * 6.283185; ziel = sp.gier + (Math.abs(q) > 1.9 ? q - Math.sign(q) * Math.PI : q) * 0.55; }
    let q = ziel - this.gier; q -= Math.round(q / 6.283185) * 6.283185; if (v > 0.6 || this.hieb < 1) this.gier += q * Math.min(1, dt * 9); else if (Math.abs(q) > 0.75) this.gier += q - Math.sign(q) * 0.75;
  }
  // ganze Figur von außen
  zeichne(sp, id, himmel, glut) {
    const g = this.grafik, m = this.knochen, B = this.basis; g.dingBeginn(); if (sp.rot > 0.5) g.dingTon(1, 0.25, 0.2, 0.5);
    // Leiter: der Körper rückt an die Sprossen heran; kl: wie sehr er gerade klettert, r0: Stelle im Bewegungsablauf
    const kl = sp.boot === null ? this.kletter : 0, r0 = this.zug, wx = [0, -1, 0, 1][this.wand], wz = [-1, 0, 1, 0][this.wand], ab = kl > 0.01 ? Math.max(0, (wx ? (wx < 0 ? sp.x - Math.floor(sp.x) : Math.ceil(sp.x) - sp.x) : wz < 0 ? sp.z - Math.floor(sp.z) : Math.ceil(sp.z) - sp.z) - 0.4) * kl : 0;
    eins(B); schiebe(B, sp.x + wx * ab - g.kx, sp.y - (sp.hub || 0) - g.ky, sp.z + wz * ab - g.kz); drehY(B, this.gier); skaliere(B, MASS);
    const sitzt = sp.boot !== null, s = sitzt ? 0 : sp.lage, tr = sitzt ? 0 : this.nass * (1 - s), t0 = this.uhr * 4.4;   // s: schwimmt in Bauchlage, tr: tritt auf der Stelle Wasser
    if (s > 0.01) { schiebe(B, 0, 21 * s, 0); drehX(B, -s * (G2 * 0.93 - (sp.kopfNass ? sp.nick : 0))); drehZ(B, Math.sin(sp.zug) * 0.16 * s); schiebe(B, 0, -21 * s, 0); }
    const a = Math.sin(this.phase) * 0.85 * this.gang, h = this.hieb < 1 ? Math.sin(this.hieb * Math.PI) : 0, e0 = this.mahl, isst = id && e0 > 0.02;
    if (kl > 0.01) { schiebe(B, 0, 12, 0); drehZ(B, Math.sin(r0) * 0.05 * kl); drehX(B, -0.07 * kl); schiebe(B, 0, -12, 0); }
    let kopf = sp.gier - this.gier; kopf -= Math.round(kopf / 6.283185) * 6.283185; if (kl > 0.01) kopf = Math.max(-1.3, Math.min(1.3, kopf)) * kl + kopf * (1 - kl);
    for (let p = 0; p < 6; p++) {
      const o = p * 16, t = TEILE[p].achse; kopiere(m, o, B, 0); schiebe(m, t[0], t[1], t[2], o);
      if (p === 0) { drehY(m, kopf * (1 - s) + Math.sin(sp.zug) * 0.22 * s, o); drehX(m, sp.nick * 0.9 * (1 - s) + e0 * (Math.sin(this.kau * 27) * 0.07 - 0.05) + s * (sp.kopfNass ? 0.45 : 1.15), o); }
      else if (isst && p === 2) { drehY(m, 0.62 * e0, o); drehX(m, (1.6 + sp.nick * 0.5 + Math.sin(this.kau * 27) * 0.07) * e0 + (1 - e0) * (sitzt ? 1 : 0.25), o); drehZ(m, 0.04, o); }   // die Hand geht zum Mund
      else if (sitzt && p > 1) { if (p > 3) { drehX(m, 1.38, o); drehZ(m, p === 4 ? 0.1 : -0.1, o); } else { const w = p === 2 ? sp.boot.rechts : sp.boot.links; drehX(m, 1 + Math.cos(w) * 0.42 + (p === 2 ? h * 0.6 : 0), o); drehZ(m, (p === 2 ? 1 : -1) * 0.12, o); } }   // im Boot: Beine ausgestreckt, Arme an den Rudern
      else if (s > 0.02 && p < 4 && p > 1) { const e = p === 2 ? 1 : -1, w = sp.zug + (p === 2 ? 0 : Math.PI); drehX(m, s * (Math.PI - w % 6.2832) + (p === 2 ? h * 1.2 : 0), o); drehZ(m, e * (0.06 + 0.24 * s * Math.max(0, Math.sin(w))), o); }   // Kraulzug: ein Arm nach dem anderen
      else if (s > 0.02 && p > 3) drehX(m, s * Math.sin(sp.zug * 3 + (p === 4 ? 0 : Math.PI)) * 0.34 + (1 - s) * (p === 4 ? -a : a), o);
      else if (kl > 0.02 && p < 4 && p > 1) {         // greift abwechselnd zur nächsten Sprosse; die Hand, die gerade zieht, sinkt
        const e = p === 2 ? 1 : -1, w = r0 + (p === 2 ? 0 : Math.PI), hin = Math.max(0, Math.cos(w)) * Math.min(1, Math.abs(sp.vy)); drehX(m, kl * (2.5 + Math.sin(w) * 0.46 - hin * 0.16) + (1 - kl) * e * a * 0.8 + (p === 2 ? h * -0.7 : 0), o); drehZ(m, e * kl * -0.1, o);
      }
      else if (kl > 0.02 && p > 3) { const w = r0 + (p === 4 ? Math.PI : 0); drehX(m, kl * (0.62 + Math.sin(w) * 0.5) + (1 - kl) * (p === 4 ? -a : a), o); drehZ(m, (p === 4 ? 1 : -1) * 0.07 * kl, o); }
      else if (tr > 0.02 && p < 4 && p > 1) { const e = p === 2 ? 1 : -1; drehX(m, tr * (0.5 + Math.sin(t0) * 0.25) + h * 1.5 * (p === 2 ? 1 : 0), o); drehZ(m, e * tr * (0.75 + Math.sin(t0 + 1) * 0.35), o); }
      else if (tr > 0.02 && p > 3) drehX(m, tr * (0.25 + Math.sin(t0 * 1.3 + (p === 4 ? 0 : Math.PI)) * 0.5), o);
      else if (p === 2) { drehX(m, a * 0.8 + (id ? 0.25 : 0) + h * 1.5, o); drehZ(m, 0.04 - h * 0.35, o); }
      else if (p === 3) { drehX(m, -a * 0.8, o); drehZ(m, -0.04, o); }
      else if (p > 3) drehX(m, p === 4 ? -a : a, o);
    }
    g.ding(this.modell, m, himmel, glut, this.tHaut);
    if (id && (!sitzt || isst)) {
      const d = this.dinge.knochen, n = this.dinge.hole(id), k = 1 - (1 - this.rest) * 0.8; kopiere(d, 0, m, 32); schiebe(d, 0, -8.5, -2);
      if (n.wuerfel) { schiebe(d, 0, -0.5, -2.2); drehY(d, 0.78); skaliere(d, 5.4); } else { schiebe(d, 0, 1, -4.4); drehY(d, G2); drehZ(d, -0.35 - e0 * 0.5); skaliere(d, 11 * k); }
      this.dinge.zeichne(id, himmel, glut);
    }
    if (sp.rot > 0.5) g.dingTon(0, 0, 0, 0); g.dingEnde();
  }
  // Ich-Ansicht: Arm oder Gegenstand unten rechts, in Kamerakoordinaten
  zeichneHand(id, himmel, glut) {
    const e = id ? this.mahl : 0; if (this.rudert && e < 0.03) return; const g = this.grafik, m = this.dinge.knochen, p = this.hieb, w = Math.sqrt(p), s = p < 1 ? Math.sin(p * Math.PI) : 0, q = p < 1 ? Math.sin(w * Math.PI) : 0, bob = Math.sin(this.phase) * 0.012 * this.gang + Math.sin(this.zug) * 0.03 * this.kletter;
    g.handBeginn(); eins(m); schiebe(m, -0.3 * q + bob, 0.16 * (p < 1 ? Math.sin(w * 6.283) : 0) - Math.abs(bob), -0.16 * s);
    if (!id) { schiebe(m, 0.62, -0.5, -0.78); drehY(m, 0.42 + q * 0.5); drehX(m, 1.95 - s * 0.35); drehZ(m, -0.18); schiebe(m, 0, 0.26, 0); skaliere(m, 0.044); g.ding(this.arm, m, himmel, glut, this.tHaut); }
    else {
      const n = this.dinge.hole(id);
      if (n.wuerfel) { schiebe(m, 0.56, -0.46, -0.92); drehX(m, -q * 0.9); drehY(m, 0.75 - s * 0.3); skaliere(m, 0.4); } else {   // beim Essen rückt der Gegenstand vor den Mund und wippt bei jedem Biss
        const k = Math.sin(this.kau * 27.3) * e; schiebe(m, 0.54 - 0.47 * e, -0.27 + 0.07 * e + k * 0.022, -0.84 + 0.2 * e + k * 0.012); drehY(m, q * 0.4); drehX(m, -q * 0.95 + e * 0.35 + k * 0.07); drehY(m, 2.4 + 0.5 * e); drehZ(m, -0.1 + e * 0.25); skaliere(m, 0.52 * (1 - 0.34 * e) * this.rest); }
      this.dinge.zeichne(id, himmel, glut);
    }
    g.dingEnde();
  }
}
