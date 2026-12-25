// Spielfigur: Aussehen (Haut) als kleine Pixelbilder je Körperfläche, Modell, Bewegung und die Hand in der Ich-Ansicht.
import * as D from './daten.js';
import { T } from './texturen.js';
import { Netz, eins, kopiere, schiebe, skaliere, drehX, drehY, drehZ } from './raum.js';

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

const MASS = 1.8 / 31, G2 = Math.PI / 2;

export class Figur {
  constructor(grafik, dinge) {
    this.grafik = grafik; this.dinge = dinge; this.knochen = new Float32Array(160); this.basis = new Float32Array(16);
    const n = new Netz();
    TEILE.forEach((t, p) => { const [ax, ay, az] = t.achse, [x, y, z] = t.ort; n.quader(x - ax, y - ay, z - az, t.b, t.h, t.t, p, f => { const [b, h] = masse(p, f); return [p * 6 + f, b / T, h / T]; }); });
    this.modell = n.fertig(grafik);
    const arm = new Netz(), a = TEILE[2]; arm.quader(-a.b / 2, -a.h, -a.t / 2, a.b, a.h, a.t, 0, f => { const [b, h] = masse(2, f); return [12 + f, b / T, h / T]; }); this.arm = arm.fertig(grafik);
    this.tHaut = null; this.ziehe(ladeHaut());
    this.gier = 0; this.phase = 0; this.gang = 0; this.hieb = 1; this.dauer = 0.3;   // hieb: 0..1 Fortschritt eines Schlages, 1 = Ruhe
  }
  ziehe(haut) {                                     // Haut anlegen: jede Fläche füllt die linke obere Ecke einer Texturschicht
    const d = new Uint8Array(36 * T * T * 4);
    for (let p = 0; p < 6; p++) for (let s = 0; s < 6; s++) { const [b, h] = masse(p, s); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const q = stelle(p, s, Math.min(x, b - 1), Math.min(y, h - 1)), o = ((p * 6 + s) * T * T + y * T + x) * 4; d[o] = haut[q]; d[o + 1] = haut[q + 1]; d[o + 2] = haut[q + 2]; d[o + 3] = 255; } }
    if (this.tHaut) this.grafik.gl.deleteTexture(this.tHaut);
    this.haut = haut; this.tHaut = this.grafik.array(d, 36);
  }
  schlag(dauer) { this.hieb = 0; this.dauer = dauer; }
  schritt(dt, sp) {
    if (this.hieb < 1) this.hieb = Math.min(1, this.hieb + dt / this.dauer);
    const v = Math.hypot(sp.vx, sp.vz); this.phase += Math.min(v, 9) * dt * 1.55; this.gang += ((sp.fliegt || (!sp.amBoden && !sp.nass) ? 0.15 : Math.min(1, v / 5)) - this.gang) * Math.min(1, dt * 9);
    // der Körper dreht sich dem Kopf und der Laufrichtung nach
    let ziel = sp.gier; if (v > 0.6) { const w = Math.atan2(-sp.vx, -sp.vz) - sp.gier, q = w - Math.round(w / 6.283185) * 6.283185; ziel = sp.gier + (Math.abs(q) > 1.9 ? q - Math.sign(q) * Math.PI : q) * 0.55; }
    let q = ziel - this.gier; q -= Math.round(q / 6.283185) * 6.283185; if (v > 0.6 || this.hieb < 1) this.gier += q * Math.min(1, dt * 9); else if (Math.abs(q) > 0.75) this.gier += q - Math.sign(q) * 0.75;
  }
  // ganze Figur von außen
  zeichne(sp, id, himmel, glut) {
    const g = this.grafik, m = this.knochen, B = this.basis; g.dingBeginn(); if (sp.rot > 0.5) g.dingTon(1, 0.25, 0.2, 0.5);
    eins(B); schiebe(B, sp.x - g.kx, sp.y - g.ky, sp.z - g.kz); drehY(B, this.gier); skaliere(B, MASS);
    const a = Math.sin(this.phase) * 0.85 * this.gang, h = this.hieb < 1 ? Math.sin(this.hieb * Math.PI) : 0;
    let kopf = sp.gier - this.gier; kopf -= Math.round(kopf / 6.283185) * 6.283185;
    for (let p = 0; p < 6; p++) {
      const o = p * 16, t = TEILE[p].achse; kopiere(m, o, B, 0); schiebe(m, t[0], t[1], t[2], o);
      if (p === 0) { drehY(m, kopf, o); drehX(m, sp.nick * 0.9, o); }
      else if (p === 2) { drehX(m, a * 0.8 + (id ? 0.25 : 0) + h * 1.5, o); drehZ(m, 0.04 - h * 0.35, o); }
      else if (p === 3) { drehX(m, -a * 0.8, o); drehZ(m, -0.04, o); }
      else if (p > 3) drehX(m, p === 4 ? -a : a, o);
    }
    g.ding(this.modell, m, himmel, glut, this.tHaut);
    if (id) {
      const d = this.dinge.knochen, n = this.dinge.hole(id); kopiere(d, 0, m, 32); schiebe(d, 0, -8.5, -2);
      if (n.wuerfel) { schiebe(d, 0, -0.5, -2.2); drehY(d, 0.78); skaliere(d, 5.4); } else { schiebe(d, 0, 1, -4.4); drehY(d, G2); drehZ(d, -0.35); skaliere(d, 11); }
      this.dinge.zeichne(id, himmel, glut);
    }
    if (sp.rot > 0.5) g.dingTon(0, 0, 0, 0); g.dingEnde();
  }
  // Ich-Ansicht: Arm oder Gegenstand unten rechts, in Kamerakoordinaten
  zeichneHand(id, himmel, glut) {
    const g = this.grafik, m = this.dinge.knochen, p = this.hieb, w = Math.sqrt(p), s = p < 1 ? Math.sin(p * Math.PI) : 0, q = p < 1 ? Math.sin(w * Math.PI) : 0, bob = Math.sin(this.phase) * 0.012 * this.gang;
    g.handBeginn(); eins(m); schiebe(m, -0.3 * q + bob, 0.16 * (p < 1 ? Math.sin(w * 6.283) : 0) - Math.abs(bob), -0.16 * s);
    if (!id) { schiebe(m, 0.62, -0.5, -0.78); drehY(m, 0.42 + q * 0.5); drehX(m, 1.95 - s * 0.35); drehZ(m, -0.18); schiebe(m, 0, 0.26, 0); skaliere(m, 0.044); g.ding(this.arm, m, himmel, glut, this.tHaut); }
    else {
      const n = this.dinge.hole(id);
      if (n.wuerfel) { schiebe(m, 0.56, -0.46, -0.92); drehX(m, -q * 0.9); drehY(m, 0.75 - s * 0.3); skaliere(m, 0.4); } else { schiebe(m, 0.54, -0.27, -0.84); drehY(m, q * 0.4); drehX(m, -q * 0.95); drehY(m, 2.4); drehZ(m, -0.1); skaliere(m, 0.52); }
      this.dinge.zeichne(id, himmel, glut);
    }
    g.dingEnde();
  }
}
