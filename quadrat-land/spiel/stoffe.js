// Modernes Texturpaket: 128 Bildpunkte je Block mit Oberflächenrelief. Läuft in den Workern.
// Die Farben kommen aus den kleinen Kacheln (texturen.js), Aufbau und Struktur entstehen hier neu:
// Halme, Blätter, Steine, Fugen, Rinde, Maserung. Dazu je Kachel ein Relief: Neigung in x und y, Vertiefung, Glanz.
import { KACHELN } from './daten.js';
import { maleKachel, maleFell, helligkeit } from './texturen.js';

export const S = 128;
const SS = S * S, M = S - 1, T = 32, PI = Math.PI;
const klemm = (v, a, b) => v < a ? a : v > b ? b : v, glatt = (a, b, v) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, misch = (a, b, t) => a + (b - a) * t;
function zufall(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6d2b79f5 >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Nahtlose Rauschfelder, einmal gerechnet und mit wechselndem Versatz benutzt. zx, zy: Zellen je Kachel
const felder = new Map();
function feld(zx, zy, okt) {
  const nr = zx + ',' + zy + ',' + okt; let f = felder.get(nr); if (f) return f; f = new Float32Array(SS); const r = zufall(zx * 7919 + zy * 104729 + okt * 31);
  let kraft = 1, summe = 0;
  for (let o = 0; o < okt; o++, kraft *= 0.5) {
    const a = Math.min(64, zx << o), b = Math.min(64, zy << o), g = new Float32Array(a * b); for (let i = 0; i < g.length; i++) g[i] = r(); summe += kraft;
    for (let y = 0; y < S; y++) { const v = y / S * b, y0 = v | 0, y1 = (y0 + 1) % b, w = v - y0, wy = w * w * (3 - 2 * w); for (let x = 0; x < S; x++) { const u = x / S * a, x0 = u | 0, x1 = (x0 + 1) % a, q = u - x0, wx = q * q * (3 - 2 * q); f[y * S + x] += kraft * ((g[y0 * a + x0] * (1 - wx) + g[y0 * a + x1] * wx) * (1 - wy) + (g[y1 * a + x0] * (1 - wx) + g[y1 * a + x1] * wx) * wy); } }
  }
  let lo = 1e9, hi = -1e9; for (let i = 0; i < SS; i++) { f[i] /= summe; if (f[i] < lo) lo = f[i]; if (f[i] > hi) hi = f[i]; } for (let i = 0; i < SS; i++) f[i] = (f[i] - lo) / (hi - lo);
  felder.set(nr, f); return f;
}

// Zeichenfläche einer Kachel: Farbe 0..255, Deckung, Höhe in Bildpunkten, Glanz 0..1
class Stoff {
  constructor(seed) { this.f = new Float32Array(SS * 3); this.a = new Float32Array(SS).fill(1); this.h = new Float32Array(SS); this.g = new Float32Array(SS); this.r = zufall(seed); this.tiefe = 1; this.angleichen = true; this.naht = true; }   // naht: was unten hinausragt, kommt oben wieder herein
  // Rauschen mit eigenem Versatz: (x, y) -> 0..1
  n(zx, zy = zx, okt = 3) { const f = feld(zx, zy, okt), a = this.r() * S | 0, b = this.r() * S | 0; return (x, y) => f[((y + b & M) << 7) + (x + a & M)]; }
  alle(m) { for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) m(x, y, i); return this; }
  farbe(i, c, k = 1) { const f = this.f; i *= 3; f[i] = c[0] * k; f[i + 1] = c[1] * k; f[i + 2] = c[2] * k; }
  zu(i, c, t) { const f = this.f; i *= 3; f[i] += (c[0] - f[i]) * t; f[i + 1] += (c[1] - f[i + 1]) * t; f[i + 2] += (c[2] - f[i + 2]) * t; }
  mal(i, k) { const f = this.f; i *= 3; f[i] *= k; f[i + 1] *= k; f[i + 2] *= k; }
  // Halm oder Nadel: schmaler Strich, der sich verjüngt; liegt nur dort, wo er höher ist als das Vorhandene
  strich(x, y, w, lang, breit, c, h0, h1, biegung = 0, decke = false) {
    const n = Math.ceil(lang * 1.3); let px = x, py = y;
    for (let j = 0; j <= n; j++) {
      const t = j / n, b = breit * (1 - t * t * 0.85) / 2, nx = -Math.sin(w), ny = Math.cos(w), h = misch(h0, h1, t), hell = 0.8 + 0.36 * t;
      for (let q = -Math.ceil(b); q <= Math.ceil(b); q++) { if (Math.abs(q) > b + 0.3 || (!this.naht && (py + ny * q < 0 || py + ny * q >= S))) continue; const i = ((py + ny * q & M) << 7) + (px + nx * q & M), hh = h - q * q * 0.25; if (hh <= this.h[i]) continue; this.h[i] = hh; this.farbe(i, c, hell * (q > 0 ? 0.92 : 1.04)); if (decke) this.a[i] = 1; }
      px += Math.cos(w) * lang / n; py += Math.sin(w) * lang / n; w += biegung / n;
    }
  }
  // Blatt: spitz zulaufend, mit Mittelrippe, leicht gewölbt; zacken > 0 gibt einen gebuchteten Rand
  blatt(x, y, w, lang, breit, c, h0, zacken = 0, decke = false, kipp = 0) {
    const co = Math.cos(w), si = Math.sin(w), R = Math.ceil(lang / 2 + 1);
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
      const u = (a * co + b * si) / lang + 0.5, v = (b * co - a * si) / breit; if (u < 0 || u > 1 || (!this.naht && (y + b < 0 || y + b >= S))) continue;
      let rand = Math.sin(PI * Math.pow(u, 0.8)) * 0.5; if (zacken) rand *= 0.78 + 0.22 * Math.cos(u * zacken * 2 * PI); const q = Math.abs(v) / Math.max(rand, 0.001); if (q > 1) continue;
      const i = ((y + b & M) << 7) + (x + a & M), h = h0 + 1.6 * (1 - q * q) + (u - 0.5) * kipp + v * 2; if (h <= this.h[i]) continue; this.h[i] = h;
      const rippe = Math.abs(v) < 0.7 / breit + 0.02 ? 1.16 : 1, ader = Math.abs((u * 6 + Math.abs(v) * 2.2) % 1 - 0.5) < 0.1 ? 0.93 : 1; this.farbe(i, c, rippe * ader * (v > 0 ? 0.9 : 1.05) * (0.86 + 0.2 * u) * (q > 0.86 ? 0.88 : 1)); if (decke) this.a[i] = 1;
    }
  }
  scheibe(x, y, r, c, h0, wolb = 2, decke = false, matt = false) {
    const R = Math.ceil(r); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const d = Math.hypot(a, b) / r; if (d > 1 || (!this.naht && (y + b < 0 || y + b >= S))) continue; const i = ((y + b & M) << 7) + (x + a & M), h = h0 + wolb * Math.sqrt(1 - d * d); if (h <= this.h[i]) continue; this.h[i] = h; const l = 1 - (a + b) / r * 0.16; this.farbe(i, c, matt ? 0.96 + (l - 1) * 0.5 : l * (d > 0.86 ? 0.86 : 1)); if (!matt && a + b < -r * 0.5 && d < 0.72 && d > 0.4) this.zu(i, [255, 255, 255], 0.28); if (decke) this.a[i] = 1; }
  }
}

// Farbverlauf der alten Kachel, dunkel nach hell: so bleiben Farben und Stimmung erhalten
function verlauf(d, wahl = null) {
  const l = []; for (let i = 0; i < T * T; i++) { const q = i * 4; if (d[q + 3] < 100 || (wahl && !wahl(i % T, i / T | 0, d, q))) continue; l.push([d[q] * 0.3 + d[q + 1] * 0.59 + d[q + 2] * 0.11, d[q], d[q + 1], d[q + 2]]); }
  if (!l.length) return () => [128, 128, 128]; l.sort((a, b) => a[0] - b[0]); const N = 24, st = [];
  for (let k = 0; k < N; k++) { const a = k * l.length / N | 0, b = Math.max(a + 1, (k + 1) * l.length / N | 0), s = [0, 0, 0]; for (let j = a; j < b; j++) for (let c = 0; c < 3; c++) s[c] += l[j][c + 1] / (b - a); st.push(s); }
  return v => { const u = klemm(v, 0, 1) * (N - 1), i = Math.min(N - 2, u | 0), t = u - i, a = st[i], b = st[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
}
const flach = new Map();
const alt = name => { let d = flach.get(name); if (!d) flach.set(name, d = maleKachel(KACHELN.indexOf(name))); return d; };
const ton = name => verlauf(alt(name));

// Zellmuster nahtlos: Abstand zur nächsten und übernächsten Mitte, Nummer der Zelle. sx, sy strecken die Zellen
function zellen(k, zahl, unruhe = 0.9, zahlY = zahl) {
  const b = S / zahl, c = S / zahlY, p = []; for (let j = 0; j < zahlY; j++) for (let i = 0; i < zahl; i++) p.push([(i + 0.5 + (k.r() - 0.5) * unruhe) * b, (j + 0.5 + (k.r() - 0.5) * unruhe) * c, k.r()]);
  return (x, y, o) => {
    const ci = x / b | 0, cj = y / c | 0; o.a = o.b = 1e9;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = p[((cj + j + zahlY) % zahlY) * zahl + (ci + i + zahl) % zahl]; let dx = (x - q[0]) / b, dy = (y - q[1]) / c; dx -= Math.round(dx / zahl) * zahl; dy -= Math.round(dy / zahlY) * zahlY; const d = Math.sqrt(dx * dx + dy * dy); if (d < o.a) { o.b = o.a; o.a = d; o.n = q[2]; o.dx = dx; o.dy = dy; } else if (d < o.b) o.b = d; }
  };
}

// ---------- Böden ----------
function rasen(k, farbe, zahl, lang, breit, dunkel = 0.5) {
  const n = k.n(5), m = k.n(9); k.alle((x, y, i) => { k.farbe(i, farbe(0.1 + n(x, y) * 0.3), dunkel); k.h[i] = n(x, y) * 2; });
  for (let i = 0; i < zahl; i++) { const x = k.r() * S, y = k.r() * S, t = i / zahl, v = klemm(t * 0.6 + m(x | 0, y | 0) * 0.35 + (k.r() - 0.4) * 0.35, 0, 1); k.strich(x, y, k.r() * 2 * PI, lang * (0.6 + k.r() * 0.8), breit * (0.7 + k.r() * 0.6), farbe(v), 2 + t * 6, 4 + t * 9 + k.r() * 2, (k.r() - 0.5) * 1.6); }
  k.tiefe = 0.5;
}
function erdboden(k, farbe, { grob = 0.5, steine = 0, steinfarbe = null, krumen = 90 } = {}) {
  const n = k.n(4, 4, 4), m = k.n(16, 16, 2), f = k.n(40, 40, 1);
  k.alle((x, y, i) => { const v = n(x, y) * 0.55 + m(x, y) * 0.3 + f(x, y) * 0.15; k.farbe(i, farbe(klemm((v - 0.2) * 1.5, 0, 1)), 0.93 + f(x, y) * 0.14); k.h[i] = v * 9 * grob + f(x, y) * 1.2; });
  for (let i = 0; i < krumen; i++) { const r = 1.4 + k.r() * k.r() * 4; k.scheibe(k.r() * S, k.r() * S, r, farbe(0.3 + k.r() * 0.5), 5 * grob + k.r() * 1.2, 1 + r * 0.25, false, true); }
  for (let i = 0; i < steine; i++) { const x = k.r() * S, y = k.r() * S, r = 2 + k.r() * 4.5, c = steinfarbe(k.r()); k.scheibe(x, y, r, c, 5 * grob, 2.4, false, true); k.scheibe(x + r * 0.7, y + r * 0.2, r * 0.7, c, 4.6 * grob, 2, false, true); }
  k.tiefe = 0.7;
}
function kiesel(k, farbe, zahl, unruhe, fuge, rund = 1) {
  const z = zellen(k, zahl, unruhe), n = k.n(12, 12, 3), w = k.n(6), o = {}, z2 = zellen(k, zahl * 2, 0.9), p = {};
  k.alle((x, y, i) => {
    z(x + (w(x, y) - 0.5) * 5 & M, y + (w(y, x) - 0.5) * 5 & M, o); const e = o.b - o.a, d = glatt(0.03, 0.42 / rund, e);
    if (d < 0.12) { z2(x, y, p); const q = glatt(0.05, 0.5, p.b - p.a); k.farbe(i, farbe(p.n * 0.7), 0.6 + 0.3 * q); k.h[i] = q * 2.4; return; }
    k.farbe(i, farbe(klemm(o.n * 0.85 + (n(x, y) - 0.5) * 0.35 + 0.08, 0, 1)), 0.82 + 0.2 * d - (o.dx + o.dy) * 0.1); k.h[i] = 2.4 + d * fuge * 0.62 + n(x, y) * 2;
  });
}
function sandboden(k, farbe, wellen) {
  const n = k.n(3, 3, 3), f = k.n(64, 64, 1), g = k.n(43, 43, 1), m = k.n(7);
  k.alle((x, y, i) => { const w = Math.sin((y / S * wellen + (n(x, y) - 0.5) * 1.6) * 2 * PI), v = 0.5 + w * 0.16 + (m(x, y) - 0.5) * 0.35 + (f(x, y) - 0.5) * 0.45; k.farbe(i, farbe(v), 0.96 + g(x, y) * 0.08); k.h[i] = w * 1.5 + m(x, y) * 3 + f(x, y) * 1.1; if (g(x, y) > 0.965) { k.mal(i, 1.12); k.g[i] = 0.6; } });
  k.tiefe = 0.55;
}
// Seite eines Bodens: Erde, oben hängt der Bewuchs in Fransen herunter
function kante(k, oben, tief, halme) {
  erdboden(k, ton('erde'), { steine: 7, steinfarbe: ton('kies'), krumen: 60 }); const n = k.n(6, 6, 3), m = k.n(20, 20, 2);
  k.alle((x, y, i) => { const r = tief * (0.62 + n(x, 5) * 0.8); if (y < r) { k.farbe(i, oben(klemm(m(x, y) * 0.7 + (r - y) / r * 0.2, 0, 1)), 0.72 + 0.2 * (1 - y / r)); k.h[i] = 9; } else if (y < r + 7) k.mal(i, 0.55 + (y - r) / 7 * 0.4); });
  for (let i = 0; i < halme; i++) { const x = k.r() * S, r = tief * (0.62 + n(x | 0, 5) * 0.8), y = k.r() * r * 0.8; k.strich(x, y, PI / 2 + (k.r() - 0.5) * 0.7, Math.min(tief * 0.8, S - y) * (0.5 + k.r() * 0.6), 2.6, oben(0.25 + k.r() * 0.7), 10 + i / halme * 2, 11 + i / halme * 3, (k.r() - 0.5) * 0.5); }
  // oben darf nichts von unten hereinragen
}

// ---------- Gestein ----------
function fels(k, farbe, { flecken = 4, schicht = 0, risse = 3, koerner = null, poren = 0, rau = 1, glanz = 0 } = {}) {
  const n = k.n(flecken, flecken, 4), w = k.n(3, 3, 3), f = k.n(32, 32, 2), g = k.n(58, 58, 1), z = zellen(k, Math.max(2, risse), 1), o = {};
  k.alle((x, y, i) => {
    const s = schicht ? Math.sin((y / S * schicht + (w(x, y) - 0.5) * 2.4) * 2 * PI) : 0, v = n(x, y) * (0.62 - Math.abs(schicht ? 0.2 : 0)) + f(x, y) * 0.26 + 0.1 + s * 0.17;
    let h = n(x, y) * 11 * rau + f(x, y) * 2.4 + g(x, y) + s * 2.2, hell = 0.95 + g(x, y) * 0.1;
    if (risse) { z(x + (w(x, y) - 0.5) * 38 & M, y + (w(y, x) - 0.5) * 38 & M, o); const e = o.b - o.a, r = 1 - glatt(0, 0.03, e - Math.max(0, f(x, y) - 0.62) * 0.4); h += (o.n - 0.5) * 3 + (o.dx * (o.n - 0.5) + o.dy * 0.4) * 3 - r * 2.6 * glatt(0.35, 0.6, n(y, x)); hell *= 1 - r * 0.24 * glatt(0.35, 0.6, n(y, x)); }
    k.farbe(i, farbe(klemm((v - 0.16) * 1.45, 0, 1)), hell); k.h[i] = h; k.g[i] = glanz * f(x, y);
  });
  if (koerner) for (let i = 0; i < koerner.zahl; i++) { const x = k.r() * S, y = k.r() * S, c = koerner.farben[k.r() * koerner.farben.length | 0], r = koerner.gross * (0.5 + k.r()), e = k.r() * PI, q = 0.45 + k.r() * 0.55, R = Math.ceil(r); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const u = a * Math.cos(e) + b * Math.sin(e), v = (b * Math.cos(e) - a * Math.sin(e)) / q; if (Math.abs(u) + Math.abs(v) * 0.9 > r) continue; const p = ((y + b & M) << 7) + (x + a & M); k.zu(p, c, 0.82); k.h[p] += 0.7; k.g[p] = Math.max(k.g[p], koerner.glanz || 0.2); } }
  for (let i = 0; i < poren; i++) { const x = k.r() * S, y = k.r() * S, r = 1 + k.r() * k.r() * 4, R = Math.ceil(r); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const d = Math.hypot(a, b) / r; if (d > 1) continue; const p = ((y + b & M) << 7) + (x + a & M); k.h[p] -= 3.5 * (1 - d * d); k.mal(p, 0.62 + 0.3 * d); } }
  k.tiefe = 0.8;
}
function bewuchs(k, farbe, schwelle, zahl = 5) { const n = k.n(zahl, zahl, 4), m = k.n(30, 30, 2); k.alle((x, y, i) => { const v = n(x, y) + (m(x, y) - 0.5) * 0.22; if (v < schwelle) { if (v > schwelle - 0.06) k.mal(i, 0.74); return; } k.farbe(i, farbe(klemm(0.12 + m(x, y) * 0.5 + (v - schwelle) * 0.8, 0, 0.72)), 0.74 + m(x, y) * 0.2); k.h[i] += 1.6 + m(x, y) * 2.2; k.g[i] = 0; }); }
function mauer(k, farbe, zeilen, breit, { fuge = 4, fugenton = 0.56, rau = 1, versatz = 0.5, farbwechsel = 0.5 } = {}) {   // Quader oder Ziegel im Verband
  const n = k.n(7, 7, 4), f = k.n(36, 36, 2), g = k.n(20, 20, 2), hoch = S / zeilen, b = S / breit;
  const jede = []; for (let i = 0; i < zeilen * breit; i++) jede.push(k.r());
  k.alle((x, y, i) => {
    const r = y / hoch | 0, v = r % 2 ? versatz * b : 0, xx = (x + v) % S, s = xx / b | 0, u = xx - s * b, w = y - r * hoch, wackel = (g(x, y) - 0.5) * 2.4, e = Math.min(u, b - u, w, hoch - w) + wackel, q = jede[r * breit + s], d = glatt(fuge * 0.4, fuge * 0.4 + 3.4, e);
    if (d < 0.05) { k.farbe(i, farbe(0.2 + f(x, y) * 0.3), fugenton + f(x, y) * 0.22); k.h[i] = f(x, y) * 1.4; return; }
    k.farbe(i, farbe(klemm(0.5 + (q - 0.5) * farbwechsel + (n(x, y) - 0.5) * 0.7 + (f(x, y) - 0.5) * 0.3, 0, 1)), (0.7 + 0.3 * d) * (0.96 + f(x, y) * 0.08)); k.h[i] = 1 + d * 5 + n(x, y) * 3.4 * rau + f(x, y) * 1.3 * rau + (q - 0.5) * 1.5;
  });
}

// ---------- Holz ----------
function brettfeld(k, farbe, bretter = 4, { quer = false, fuge = true, stoss = true } = {}) {
  const lang = k.n(2, 24, 3), fein = k.n(3, 64, 1), biege = k.n(3, 3, 2), hoch = S / bretter, jede = []; for (let i = 0; i < bretter; i++) { const aeste = []; if (k.r() < 0.62) aeste.push([k.r() * S, hoch * (0.3 + k.r() * 0.4), 2.5 + k.r() * 3]); jede.push({ t: k.r(), dy: k.r() * S | 0, stoss: (i * 53 + 21) % S, aeste }); }
  k.alle((x0, y0, i) => {
    const x = quer ? y0 : x0, y = quer ? x0 : y0, r = y / hoch | 0, q = jede[r], w = y - r * hoch; let biegung = (biege(x, y + q.dy & M) - 0.5) * 9, ast = 0;
    for (const [ax, ay, ar] of q.aeste) { let dx = x - ax; dx -= Math.round(dx / S) * S; const dy = w - ay, d = Math.hypot(dx * 0.55, dy); biegung += Math.sign(dy || 1) * 5 * Math.exp(-d * d / (ar * ar * 5)); if (d < ar) ast = 1 - glatt(ar * 0.55, ar, d) * 0.6; }
    const yy = y + q.dy + biegung & M, ringe = Math.sin((w + biegung + q.t * 20) * 0.62) * 0.5 + 0.5, v = lang(x, yy) * 0.55 + ringe * 0.22 + fein(x, yy) * 0.23;
    let hell = 0.93 + q.t * 0.12, h = 4 + v * 2.2; k.farbe(i, farbe(klemm(v * 1.2 - 0.1, 0, 1)), hell); if (ast) { k.mal(i, 1 - ast * 0.48); h -= ast; }
    if (fuge) { const e = Math.min(w + 0.5, hoch - w - 0.5); if (e < 1.2) { k.mal(i, 0.42); h -= 4; } else if (e < 3) { k.mal(i, 0.86); h -= 1.2; } }
    if (stoss) { let dx = Math.abs(x - q.stoss); dx = Math.min(dx, S - dx); if (dx < 1) { k.mal(i, 0.45); h -= 3.5; } else if (dx > 5 && dx < 8.2 && Math.abs(w - hoch / 2) < 1.6) { k.farbe(i, [70, 66, 64], 0.8 + (w - hoch / 2) * -0.1); k.g[i] = 0.7; h += 0.6; } }
    k.h[i] = h; k.g[i] = Math.max(k.g[i], 0.1);
  });
  k.tiefe = 0.7;
}
function borke(k, farbe, { rippen = 9, tief = 1, platten = 0, quer = 0 } = {}) {
  const n = k.n(rippen, 2, 4), w = k.n(4, 3, 3), f = k.n(48, 24, 2), z = platten ? zellen(k, platten, 0.9, Math.max(2, platten >> 1)) : null, o = {}, qn = k.n(3, 20, 3);
  k.alle((x, y, i) => {
    const xx = x + (w(x, y) - 0.5) * 22 & M; let v = Math.abs(n(xx, y) - 0.5) * 2, h; v = Math.pow(v, 0.72);          // Grate zwischen tiefen Furchen
    if (z) { z(xx, y + (w(y, x) - 0.5) * 12 & M, o); const d = glatt(0.02, 0.22, o.b - o.a); v = v * 0.4 + d * 0.45 + o.n * 0.15; h = d * 7 + v * 5; } else h = v * 11;
    if (quer) { const q = qn(x, y); if (q > 0.62) { v *= 1 - quer * 0.6; h -= quer * 3; } }
    v = klemm(v * 0.85 + f(x, y) * 0.24, 0, 1); k.farbe(i, farbe(v), 0.62 + 0.46 * v); k.h[i] = (h + f(x, y) * 1.8) * tief;
  });
  k.tiefe = 0.9;
}
function birkenrinde(k, farbe) {
  const n = k.n(3, 5, 3), f = k.n(4, 48, 2); k.alle((x, y, i) => { k.farbe(i, farbe(0.55 + n(x, y) * 0.25 + f(x, y) * 0.2), 0.95 + f(x, y) * 0.07); k.h[i] = f(x, y) * 1.6 + n(x, y) * 2; });
  for (let i = 0; i < 30; i++) { const x = k.r() * S, y = k.r() * S, l = 8 + k.r() * 30, b = 0.7 + k.r() * 1.9; for (let q = -4; q <= 4; q++) for (let j = 0; j < l; j++) { const t = j / l, r = b * Math.sin(PI * t) * (0.8 + 0.4 * n(x + j & M, y | 0)); if (Math.abs(q) > r + 0.4) continue; const p = ((y + q & M) << 7) + (x + j & M); k.zu(p, [48, 44, 42], 0.86); k.h[p] = -1.5; } }
  for (let i = 0; i < 3; i++) { const x = k.r() * S, y = k.r() * S; k.alle((a, b, p) => { let dx = a - x, dy = b - y; dx -= Math.round(dx / S) * S; dy -= Math.round(dy / S) * S; const d = Math.abs(dx) * 0.55 - dy * 0.4 + dy * dy * 0.09; if (d < 5 && Math.abs(dy) < 9 && Math.abs(dx) < 13) { k.zu(p, [52, 47, 44], 0.8 * (1 - glatt(2, 5, d))); k.h[p] -= 2 * (1 - glatt(2, 5, d)); } }); }
}
function hirnholz(k, name) {                        // Jahresringe, außen die Rinde
  const d = alt(name), innen = verlauf(d, (x, y) => Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5)) < 13), aussen = verlauf(d, (x, y) => Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5)) > 14), n = k.n(4, 4, 3), f = k.n(40, 40, 2), wi = k.r() * 6;
  k.alle((x, y, i) => {
    const dx = x - 63.5 + 3, dy = y - 63.5 - 2, q = Math.max(Math.abs(x - 63.5), Math.abs(y - 63.5)), a = Math.atan2(dy, dx), r = Math.hypot(dx, dy) * 0.6 + q * 0.4 + (n(x, y) - 0.5) * 7;
    if (q > 55 + (n(y, x) - 0.5) * 4) { k.farbe(i, aussen(0.2 + f(x, y) * 0.7), 0.7 + f(x, y) * 0.4); k.h[i] = 3 + f(x, y) * 5; return; }
    const ring = Math.pow(Math.sin(r * 0.66) * 0.5 + 0.5, 1.7), sprung = Math.abs(((a + wi) * 5 / (2 * PI) % 1 + 1) % 1 - 0.5) < 0.012 * Math.min(1, 30 / (r + 4)) + 0.004 && r > 8 && n(x, y) > 0.35;
    k.farbe(i, innen(klemm(0.9 - ring * 0.75 + (f(x, y) - 0.5) * 0.25, 0, 1)), sprung ? 0.55 : 0.97 + f(x, y) * 0.06); k.h[i] = 5 - ring * 1.2 - (sprung ? 2.5 : 0) + f(x, y) * 0.6; k.g[i] = 0.06;
  });
}

// ---------- Laub ----------
// art: Länge, Breite, Buchtung, Anzahl; lose = ausgestanztes Büschel
const LAUB = { eiche: [21, 11, 3.4, 330], birke: [13, 9.5, 0, 520], buche: [17, 10.5, 0, 430], weide: [27, 5, 0, 480], erle: [15, 12.5, 0, 400], ahorn: [21, 18, 2.4, 250], vogelbeere: [13, 4.8, 0, 760], hasel: [19, 15, 0, 300], holunder: [19, 8, 0, 420], apfel: [15, 9.5, 0, 440] };
function kronenmaske(k) { const n = k.n(9, 9, 2); return (x, y) => { const dx = x - 63.5, dy = y - 63.5, w = Math.atan2(dy, dx); return Math.hypot(dx, dy) / (51 + 7 * Math.sin(w * 5 + 1) + 5 * Math.sin(w * 9 + 2) + (n(x & M, y & M) - 0.5) * 14); }; }
function blaetter(k, name, farbe, lose) {
  const art = name.split('_')[0], [l, b, z, zahl] = LAUB[art] || LAUB.buche, n = k.n(5), rand = kronenmaske(k);
  k.alle((x, y, i) => { k.farbe(i, farbe(0.05 + n(x, y) * 0.15), lose ? 0.85 : 0.6 + n(x, y) * 0.25); k.h[i] = 0; if (lose) k.a[i] = 0; });
  const menge = lose ? zahl * 0.62 : zahl; if (lose) for (let i = 0; i < 9; i++) { const w = i * 0.7 + k.r(); k.strich(63.5, 66, w, 44, 3, [96, 76, 54], 1, 1.5, k.r() - 0.5, true); }
  for (let i = 0; i < menge; i++) {
    let x, y; if (lose) { const w = k.r() * 2 * PI, r = Math.sqrt(k.r()) * 60; x = 63.5 + Math.cos(w) * r; y = 63.5 + Math.sin(w) * r; if (rand(x | 0, y | 0) > 0.93 || x < 11 || y < 11 || x > 117 || y > 117) continue; } else { x = k.r() * S; y = k.r() * S; }
    const t = i / menge, licht = lose ? 0.12 * (1 - y / S) : 0; k.blatt(x, y, art === 'weide' ? PI / 2 + (k.r() - 0.5) * 0.9 : k.r() * 2 * PI, l * (0.75 + k.r() * 0.45), b * (0.75 + k.r() * 0.45), farbe(klemm(0.12 + t * 0.6 + (k.r() - 0.4) * 0.42 + licht, 0, 1)), 1 + t * 12, z, lose, (k.r() - 0.5) * 4);
  }
  const frucht = { vogelbeere: [[214, 60, 32], 3, 26, 5], apfel: [[206, 58, 42], 9, 4, 1], holunder: [[246, 243, 226], 2, 90, 15] }[art];
  if (frucht) { const [c, r, zahlF, traube] = frucht; for (let i = 0; i < zahlF; i += traube) { const x = 24 + k.r() * 80, y = 24 + k.r() * 80; for (let j = 0; j < traube; j++) k.scheibe(x + (j ? (k.r() - 0.5) * traube * 2.4 : 0), y + (j ? (k.r() - 0.5) * traube * 1.8 : 0), r * (0.9 + k.r() * 0.3), c, 15, r, lose); } }
  k.tiefe = 0.45;
}
const NADELN = { tanne: [150, 9, 1.5], fichte: [165, 7.5, 1.4], laerche: [150, 7, 1.2], zirbe: [130, 14, 1.4], foehre: [125, 15, 1.4], wacholder: [220, 5.5, 1.5], latsche: [150, 11, 1.6] };
function nadelwerk(k, name, farbe, lose) {          // Zweige, an beiden Seiten dicht mit Nadeln besetzt
  const art = name.split('_')[0], [zahl, l, b] = NADELN[art] || NADELN.fichte, n = k.n(5), rand = kronenmaske(k);
  k.alle((x, y, i) => { k.farbe(i, farbe(0.1 + n(x, y) * 0.3), lose ? 0.85 : 0.6 + n(x, y) * 0.35); k.h[i] = 0; if (lose) k.a[i] = 0; });
  const zweige = lose ? 54 : zahl * 0.62 | 0;
  for (let i = 0; i < zweige; i++) {
    let x = k.r() * S, y = k.r() * S, w = k.r() * 2 * PI; const t = i / zweige; if (lose) { w = i * 2.4 + k.r() * 0.5; const r = i > 38 ? k.r() * 8 : 2 + k.r() * 28; x = 63.5 + Math.cos(w) * r; y = 63.5 + Math.sin(w) * r; }
    const lang = 20 + k.r() * 16; k.strich(x, y, w, lang, 2, [104, 80, 58], 1 + t * 9, 2 + t * 10, 0, lose);
    for (let j = 0; j < lang; j += 1.25) { const px = x + Math.cos(w) * j, py = y + Math.sin(w) * j, e = j / lang; if (lose && (rand(px | 0, py | 0) > 0.9 || px < 14 || py < 14 || px > 114 || py > 114)) break; for (const s of [-1, 1]) k.strich(px, py, w + s * (0.95 - e * 0.45) + (k.r() - 0.5) * 0.3, l * (1.05 - e * 0.4), b, farbe(klemm(0.12 + t * 0.5 + e * 0.22 + (k.r() - 0.5) * 0.25, 0, 1)), 1.5 + t * 10, 2.5 + t * 11 + k.r(), 0, lose); }
  }
  if (art === 'latsche' || art === 'foehre' || art === 'laerche') for (let i = 0; i < 4; i++) k.scheibe(28 + k.r() * 72, 28 + k.r() * 72, 4.2, [132, 98, 64], 13, 4, lose);
  k.tiefe = 0.45;
}

// ---------- Zeichenfläche für Pflanzen (Halme, Blüten, Punkte in vierfacher Auflösung) ----------
class Fein {
  constructor() { this.c = new Float32Array(SS * 4); this.z = new Int32Array(SS); this.zg = new Int32Array(T * T); this.uhr = 1; }
  grob(i) { this.zg[i] = this.uhr++; }
  setze(x, y, c, h) { if (x < 0 || y < 0 || x >= S || y >= S) return; const i = (y | 0) * S + (x | 0), q = i * 4, f = this.c; f[q] = c[0] * h; f[q + 1] = c[1] * h; f[q + 2] = c[2] * h; f[q + 3] = 1; this.z[i] = this.uhr; }
  halm(x, unten, hoch, neigung, farben, breit) {
    this.uhr++; const n = Math.ceil(hoch * 4), x0 = x * 4 + breit * 2, y0 = unten * 4 + 4, durch = unten - hoch < -0.5;
    for (let j = 0; j < n; j++) {
      const t = j / n, xx = x0 + neigung * 4 * t * t, y = y0 - j; if (y < 0) break; const u = t * (farben.length - 1), i = Math.min(farben.length - 1, u | 0), c0 = farben[i], c1 = farben[Math.min(farben.length - 1, i + 1)], v = u - i, c = [misch(c0[0], c1[0], v), misch(c0[1], c1[1], v), misch(c0[2], c1[2], v)];
      const b = breit * 1.9 * (durch ? 1 : Math.pow(1 - t, 0.55)) + 0.45; for (let q = -Math.ceil(b); q <= Math.ceil(b); q++) if (Math.abs(q) <= b) this.setze(xx + q, y, c, q > b * 0.35 ? 0.82 : q < -b * 0.35 ? 1.08 : 1);
    }
  }
  bluete(mx, my, r, farben, mitte, blaetter) {
    this.uhr++; const X = mx * 4 + 2, Y = my * 4 + 2, R = r * 4.3; for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) { const d = Math.hypot(x, y), w = Math.atan2(y, x), p = Math.cos(w * blaetter); if (d > R * (0.76 + 0.3 * p)) continue; const innen = d < R * 0.32, s = innen ? 1 - (x + y) * 0.03 : (0.78 + 0.3 * d / R) * (0.92 + 0.1 * p) * (Math.abs(Math.sin(w * blaetter * 3)) < 0.16 ? 0.93 : 1) * (y > R * 0.3 ? 0.92 : 1); this.setze(X + x, Y + y, innen ? mitte : farben[p > -0.3 ? 0 : 1], s); }
  }
  glocke(x, y, b, h, farbe, spitze) {
    this.uhr++; const X = x * 4 + 2, H = h * 4; for (let j = 0; j < H; j++) { const t = j / H, w = (b * 4 + 2) * (0.35 + 0.65 * Math.pow(Math.sin(Math.min(1, t * 1.25) * PI / 2), 0.7)) + (t > 0.8 ? (t - 0.8) * 14 : 0); for (let i = -Math.ceil(w); i <= w; i++) { const zipfel = t > 0.86 && Math.abs(Math.sin(i / w * PI * 1.5)) < (t - 0.86) * 4.5; if (Math.abs(i) <= w && !zipfel) this.setze(X + i, y * 4 + j, t > 0.84 ? spitze : farbe, 1.05 - Math.abs(i) / w * 0.2 - (i > 0 ? 0.05 : 0)); } }
  }
}
// Kleine Kachel weich auf vierfache Größe: Umrisse werden rund, Farben gehen ineinander über
function weich(d, q, x, y) {                        // q nimmt Farbe und Deckung auf, x und y in kleinen Bildpunkten
  const x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0 - 0.5, v = y - y0 - 0.5; q[0] = q[1] = q[2] = q[3] = 0;   // quadratischer B-Spline über 3x3
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = (klemm(y0 + b, 0, 31) * T + klemm(x0 + a, 0, 31)) * 4, w = (a ? 0.5 * (0.5 + a * u) ** 2 : 0.75 - u * u) * (b ? 0.5 * (0.5 + b * v) ** 2 : 0.75 - v * v) * d[p + 3] / 255; q[0] += d[p] * w; q[1] += d[p + 1] * w; q[2] += d[p + 2] * w; q[3] += w; }
  if (q[3] > 0.001) { q[0] /= q[3]; q[1] /= q[3]; q[2] /= q[3]; }
}
function pflanze(k, nr) {
  const fein = new Fein(), d = maleKachel(nr, fein), q = [0, 0, 0, 0], g = helligkeit(KACHELN[nr]), n = k.n(40, 14, 2), m = k.n(10); k.angleichen = false; let sr = 0, sg = 0, sb = 0, sn = 0;
  const hell = c => g === 1 ? c : 255 * (klemm(c, 0, 255) / 255) ** g;
  k.alle((x, y, i) => {
    weich(d, q, (x + 0.5) / 4, (y + 0.5) / 4); const p = i * 4, da = fein.c[p + 3] > 0, zg = fein.zg[(y >> 2) * T + (x >> 2)], grob = q[3] > 0.4 && (!da || zg > fein.z[i]);
    if (grob) k.farbe(i, q); else if (da) { k.f[i * 3] = hell(fein.c[p]); k.f[i * 3 + 1] = hell(fein.c[p + 1]); k.f[i * 3 + 2] = hell(fein.c[p + 2]); } else { k.a[i] = 0; return; }
    k.mal(i, 0.93 + n(x, y) * 0.12 + (m(x, y) - 0.5) * 0.08); sr += k.f[i * 3]; sg += k.f[i * 3 + 1]; sb += k.f[i * 3 + 2]; sn++;
  });
  if (sn) { const c = [sr / sn, sg / sn, sb / sn]; for (let i = 0; i < SS; i++) if (k.a[i] === 0) k.farbe(i, c); }   // Grund in Blattfarbe, sonst dunkle Säume von weitem
}
// Gebautes (Türen, Truhen, Betten, Öfen ...): klare Kanten, dazu feine Struktur des Werkstoffs
function gebaut(k, name, art) {
  const d = alt(name), g = new Float32Array(T * T * 4);                       // Bildpunktrauschen glätten, Kanten behalten
  const nah = art === 'tuch' ? 30 : art === 'frucht' ? 44 : 27; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const p = (y * T + x) * 4; let s = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { if (x + a < 0 || y + b < 0 || x + a > 31 || y + b > 31) continue; const o = ((y + b) * T + x + a) * 4, e = Math.abs(d[o] - d[p]) + Math.abs(d[o + 1] - d[p + 1]) + Math.abs(d[o + 2] - d[p + 2]) + Math.abs(d[o + 3] - d[p + 3]); if (e > nah) continue; const w = 1 - e / nah * 0.7; s += w; for (let c = 0; c < 4; c++) g[p + c] += d[o + c] * w; } for (let c = 0; c < 4; c++) g[p + c] /= s; }
  const holz = art === 'holz', tuch = art === 'tuch', quer = /^tuer_|^klappe_/.test(name), n = holz ? (quer ? k.n(56, 3, 2) : k.n(3, 56, 2)) : art === 'metall' ? k.n(2, 64, 2) : k.n(26, 26, 3), m = k.n(5), f = k.n(60, 60, 1), sch = v => klemm((v - 0.5) * (art === 'frucht' || art === 'metall' ? 1.1 : 3.4) + 0.5, 0, 1), lum = p => (g[p] * 0.3 + g[p + 1] * 0.59 + g[p + 2] * 0.11) / 255;
  k.alle((x, y, i) => {
    const fx = (x + 0.5) / 4 - 0.5, fy = (y + 0.5) / 4 - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), u = sch(fx - x0), v = sch(fy - y0); let r = 0, gr = 0, b = 0, a = 0, l = 0;
    for (let j = 0; j < 2; j++) for (let e = 0; e < 2; e++) { const p = (klemm(y0 + j, 0, 31) * T + klemm(x0 + e, 0, 31)) * 4, w = (e ? u : 1 - u) * (j ? v : 1 - v); r += g[p] * w; gr += g[p + 1] * w; b += g[p + 2] * w; a += g[p + 3] * w; l += lum(p) * w; }
    let s = 1, h = l * 9; if (holz) { s = 0.9 + n(x, y) * 0.2; h += n(x, y) * 1.8; } else if (tuch) { const web = ((x >> 1) + (y >> 1) & 1); s = 0.95 + web * 0.05 + (m(x, y) - 0.5) * 0.12; h = m(x, y) * 7 + web * 1.1 + l * 2; } else if (art === 'metall') { s = 0.93 + n(x, y) * 0.14; h += n(x, y) * 0.5; k.g[i] = 0.75; } else if (art === 'stein') { s = 0.86 + n(x, y) * 0.28; h += n(x, y) * 4; } else if (art === 'frucht') { s = 0.94 + n(x, y) * 0.12; h += n(x, y) * 1.3; k.g[i] = 0.25; } else s = 0.98 + f(x, y) * 0.04;
    k.f[i * 3] = r * s; k.f[i * 3 + 1] = gr * s; k.f[i * 3 + 2] = b * s; k.a[i] = a / 255; k.h[i] = h;
  });
  k.angleichen = art !== 'glas'; k.tiefe = art === 'glas' ? 0 : 0.8;
}

// Erze: im Stein sitzen kantige Kristalle
const ERZE = { __proto__: null, kohleerz: [[[30, 29, 33], [52, 51, 57], [84, 83, 92]], 0.5], kupfererz: [[[150, 82, 50], [214, 128, 80], [248, 178, 130], [92, 150, 124]], 0.7], eisenerz: [[[160, 120, 96], [214, 176, 146], [244, 218, 196]], 0.5], golderz: [[[186, 132, 32], [246, 200, 70], [255, 236, 148]], 1], kristallerz: [[[112, 64, 178], [186, 130, 240], [244, 216, 255]], 1] };
function erz(k, name) {
  fels(k, ton('stein')); const [farben, glanz] = ERZE[name], z = zellen(k, 15, 1), o = {}, w = k.n(6), orte = [[28, 32], [88, 24], [60, 66], [24, 94], [100, 82], [68, 110], [112, 50]].map(([x, y]) => [x + (k.r() - 0.5) * 10, y + (k.r() - 0.5) * 10, 9 + k.r() * 7, k.r() * 6]);
  k.alle((x, y, i) => {
    let tief = -9; for (const [ox, oy, r, p] of orte) { let dx = x - ox, dy = y - oy; dx -= Math.round(dx / S) * S; dy -= Math.round(dy / S) * S; const a = Math.atan2(dy, dx); tief = Math.max(tief, r * (1 + 0.24 * Math.cos(a * 3 + p) + 0.14 * Math.cos(a * 5 - p)) + (w(x, y) - 0.5) * 8 - Math.hypot(dx, dy)); }
    if (tief < -3) return; if (tief < 0) { k.mal(i, 0.55 + (-tief) / 3 * 0.4); k.h[i] -= 3; return; }
    z(x, y, o); const e = o.b - o.a, kante = glatt(0, 0.16, e), licht = klemm(0.5 - (o.dx * Math.cos(o.n * 6) + o.dy * Math.sin(o.n * 6)) * 0.8 + (o.n - 0.5) * 0.5, 0, 1), q = licht * (farben.length - 1.01), j = q | 0, t = q - j, c = [0, 1, 2].map(b => misch(farben[j][b], farben[j + 1][b], t)); k.farbe(i, c, 0.62 + 0.42 * kante); k.h[i] = 13 + kante * 3 + (o.dx * Math.cos(o.n * 6) + o.dy * Math.sin(o.n * 6)) * -5 + o.n * 3; k.g[i] = glanz * (0.5 + 0.5 * kante);
  });
}
function eis(k, farbe, risse) {
  const n = k.n(3, 3, 4), f = k.n(12, 12, 3), z = zellen(k, risse, 1), o = {}, w = k.n(4);
  k.alle((x, y, i) => { z(x + (w(x, y) - 0.5) * 24 & M, y + (w(y, x) - 0.5) * 24 & M, o); const e = 1 - glatt(0, 0.05, o.b - o.a), sch = 1 - glatt(0, 0.3, o.b - o.a); k.farbe(i, farbe(klemm(n(x, y) * 0.7 + f(x, y) * 0.2 + sch * 0.18, 0, 1))); k.zu(i, [238, 248, 255], e * 0.6 + sch * 0.1); k.h[i] = n(x, y) * 3 - e * 1.4 + (o.n - 0.5) * 1.6; k.g[i] = 0.9 - e * 0.4; });
  k.tiefe = 0.4;
}
function wolle(k, farbe) {                          // gestrickt: Reihen aus V-Maschen
  const n = k.n(6), f = k.n(64, 64, 1), B = 16, H = 10.6667;
  k.alle((x, y, i) => { const s = x % B, l = s < B / 2 ? s : B - s, u = l / (B / 2), yy = (y + u * 6) / H, t = yy - Math.floor(yy), wulst = Math.sin(PI * u) * Math.pow(Math.sin(PI * t), 0.6); k.farbe(i, farbe(0.5 + (n(x, y) - 0.5) * 0.4), 0.62 + 0.42 * wulst + f(x, y) * 0.08); k.h[i] = wulst * 6 + f(x, y); });
}

const BODEN = {
  gras_oben: k => rasen(k, ton('gras_oben'), 2700, 15, 2.4), almrasen: k => rasen(k, ton('almrasen'), 2700, 12, 2.2), trockenrasen: k => rasen(k, ton('trockenrasen'), 2300, 19, 1.9),
  gras_seite: k => kante(k, ton('gras_oben'), 30, 420), almrasen_seite: k => kante(k, ton('almrasen'), 26, 420), trockenrasen_seite: k => kante(k, ton('trockenrasen'), 26, 420), podsol_seite: k => kante(k, ton('podsol_oben'), 20, 200), laubboden_seite: k => kante(k, ton('laubboden'), 20, 160),
  moos: k => { const c = ton('moos'), n = k.n(5, 5, 3); rasen(k, c, 3300, 7, 1.9, 0.55); k.alle((x, y, i) => { k.mal(i, 0.82 + n(x, y) * 0.36); k.h[i] += n(x, y) * 16; }); },
  torfmoos: k => { const c = ton('torfmoos'), n = k.n(4, 4, 3); rasen(k, c, 1500, 8, 2, 0.55); for (let i = 0; i < 230; i++) { const x = k.r() * S, y = k.r() * S, f = c(k.r()); for (let a = 0; a < 7; a++) k.strich(x, y, a * 0.9 + k.r() * 0.4, 5.5, 2.2, f, 15, 13, 0); } k.alle((x, y, i) => { k.mal(i, 0.85 + n(x, y) * 0.3); k.h[i] += n(x, y) * 12; }); },
  erde: k => erdboden(k, ton('erde'), { steine: 9, steinfarbe: ton('kies') }), grobe_erde: k => erdboden(k, ton('grobe_erde'), { steine: 46, steinfarbe: ton('kies'), krumen: 150, grob: 0.7 }), torf: k => { erdboden(k, ton('torf'), { krumen: 60 }); const c = ton('torf'); for (let i = 0; i < 240; i++) k.strich(k.r() * S, k.r() * S, k.r() * 2 * PI, 8 + k.r() * 18, 1.6, c(0.4 + k.r() * 0.6), 6, 7, k.r() - 0.5); },
  schlamm: k => { erdboden(k, ton('schlamm'), { krumen: 25, grob: 0.4 }); const n = k.n(4, 4, 3); k.alle((x, y, i) => { k.g[i] = 0.5 + 0.4 * n(x, y); }); }, lehm: k => { sandboden(k, ton('lehm'), 0); k.alle((x, y, i) => { k.g[i] = 0.12; k.h[i] *= 0.6; }); },
  acker: k => furchen(k, 'acker', 0), acker_nass: k => furchen(k, 'acker_nass', 0.45), acker_seite: k => { erdboden(k, ton('acker_seite'), { steine: 7, steinfarbe: ton('kies') }); k.alle((x, y, i) => { if (y < 12) k.mal(i, 0.82 + y / 12 * 0.18); }); },
  sand: k => sandboden(k, ton('sand'), 4), dunkler_sand: k => sandboden(k, ton('dunkler_sand'), 5), kies: k => kiesel(k, ton('kies'), 11, 0.95, 6), flusskiesel: k => kiesel(k, ton('flusskiesel'), 8, 0.9, 9, 1.3), geroell: k => kiesel(k, ton('geroell'), 5, 1, 11, 0.8),
  schnee: k => { const c = ton('schnee'), n = k.n(3, 3, 4), f = k.n(64, 64, 1), g = k.n(50, 50, 1); k.alle((x, y, i) => { k.farbe(i, c(klemm(n(x, y) * 0.7 + f(x, y) * 0.3, 0, 1))); k.h[i] = n(x, y) * 7 + f(x, y) * 0.9; k.g[i] = g(x, y) > 0.93 ? 1 : 0.05; }); k.tiefe = 0.5; },
  eis: k => eis(k, ton('eis'), 4), packeis: k => eis(k, ton('packeis'), 5),
  podsol_oben: k => { const c = ton('podsol_oben'); erdboden(k, c, { krumen: 40 }); for (let i = 0; i < 1300; i++) { const t = i / 1300; k.strich(k.r() * S, k.r() * S, k.r() * 2 * PI, 9 + k.r() * 7, 1.5, c(klemm(0.25 + t * 0.5 + k.r() * 0.35, 0, 1)), 5 + t * 4, 5.5 + t * 4, k.r() * 0.6 - 0.3); } },
  laubboden: k => { const c = ton('laubboden'); erdboden(k, c, { krumen: 20 }); for (let i = 0; i < 300; i++) { const t = i / 300; k.blatt(k.r() * S, k.r() * S, k.r() * 2 * PI, 14 + k.r() * 12, 8 + k.r() * 6, c(klemm(0.3 + k.r() * 0.7, 0, 1)), 5 + t * 6, k.r() < 0.4 ? 3 : 0, false, (k.r() - 0.5) * 5); } },
  wurzelwerk: k => { erdboden(k, ton('grobe_erde')); const c = ton('wurzelwerk'); for (let i = 0; i < 26; i++) { let x = k.r() * S, y = k.r() * S, w = k.r() * 6.3; const b = i < 9 ? 7 : 3.4; for (let j = 0; j < 8; j++) { k.strich(x, y, w, 15, b * (1 - j / 10), c(0.6 + k.r() * 0.35), 9 + i * 0.1, 9 + i * 0.1); x += Math.cos(w) * 11; y += Math.sin(w) * 11; w += (k.r() - 0.5) * 1.1; } } },
  ameisenhaufen: k => { const c = ton('ameisenhaufen'); erdboden(k, c); for (let i = 0; i < 1500; i++) { const t = i / 1500; k.strich(k.r() * S, k.r() * S, k.r() * 6.3, 7 + k.r() * 8, 2, c(klemm(0.2 + t * 0.5 + k.r() * 0.4, 0, 1)), 5 + t * 5, 6 + t * 5); } for (let i = 0; i < 16; i++) { const x = k.r() * S, y = k.r() * S, w = k.r() * 6; for (let j = 0; j < 3; j++) k.scheibe(x + Math.cos(w) * j * 2.6, y + Math.sin(w) * j * 2.6, 1.7, [38, 24, 20], 13, 1); } },
  stein: k => fels(k, ton('stein')), andesit: k => fels(k, ton('andesit'), { flecken: 5, koerner: { zahl: 200, gross: 2.4, farben: [[150, 153, 147], [92, 95, 92]] } }), granit: k => fels(k, ton('granit'), { flecken: 9, risse: 0, rau: 0.5, koerner: { zahl: 620, gross: 4, glanz: 0.35, farben: [[196, 160, 144], [106, 72, 64], [212, 184, 170], [160, 104, 84]] } }), diorit: k => fels(k, ton('diorit'), { flecken: 9, risse: 0, rau: 0.5, koerner: { zahl: 560, gross: 3.8, glanz: 0.3, farben: [[112, 113, 116], [140, 141, 143], [238, 238, 237]] } }),
  tiefenschiefer: k => fels(k, ton('tiefenschiefer'), { schicht: 9, risse: 2, flecken: 3 }), tuffstein: k => fels(k, ton('tuffstein'), { poren: 170, risse: 0, flecken: 6 }), kalzit: k => { fels(k, ton('kalzit'), { risse: 3, rau: 0.5, glanz: 0.3 }); }, kalkstein: k => fels(k, ton('kalkstein'), { schicht: 4, risse: 2, rau: 0.6 }), gneis: k => fels(k, ton('gneis'), { schicht: 7, risse: 2, rau: 0.7, koerner: { zahl: 130, gross: 3, glanz: 0.4, farben: [[202, 198, 190], [186, 164, 146]] } }),
  flechtenfels: k => { fels(k, ton('stein')); bewuchs(k, verlauf(alt('flechtenfels'), (x, y, d, q) => d[q + 1] > d[q + 2] * 1.25), 0.62, 6); bewuchs(k, verlauf(alt('flechtenfels'), (x, y, d, q) => d[q] > 150 && d[q + 1] < d[q + 2] * 1.2), 0.74, 9); }, algenstein: k => { fels(k, ton('stein')); bewuchs(k, verlauf(alt('algenstein'), (x, y, d, q) => d[q + 1] > d[q] * 1.15), 0.42); },
  kernfels: k => { kiesel(k, ton('kernfels'), 5, 1, 12, 0.7); }, basalt_oben: k => kiesel(k, ton('basalt_oben'), 4, 0.55, 7, 1.6), basalt_seite: k => { const c = ton('basalt_seite'), n = k.n(3, 6, 4), f = k.n(32, 32, 2), b = [23, 21, 27, 25, 32]; k.alle((x, y, i) => { let s = 0, x0 = 0; while (x >= x0 + b[s]) x0 += b[s++]; const u = (x - x0 + 0.5) / b[s], e = Math.min(u, 1 - u) * b[s], d = glatt(0.4, 4.5, e), q = Math.abs((y - s * 37 + 200) % 64 - (n(x, y) - 0.5) * 7) < 1.3; k.farbe(i, c(klemm(0.35 + (s * 0.37 % 1 - 0.5) * 0.3 + n(x, y) * 0.35 + f(x, y) * 0.2, 0, 1)), (0.5 + 0.5 * d) * (q ? 0.66 : 1)); k.h[i] = d * 8 + n(x, y) * 2.5 + f(x, y) - (q ? 2.5 : 0); }); },
  bruchstein: k => kiesel(k, ton('bruchstein'), 4, 0.85, 9, 1.25), moos_bruchstein: k => { kiesel(k, ton('bruchstein'), 4, 0.85, 9, 1.25); bewuchs(k, ton('moos'), 0.56); },
  steinziegel: k => mauer(k, ton('steinziegel'), 4, 2, { fuge: 5, farbwechsel: 0.6 }), lehmziegel: k => { const c = verlauf(alt('lehmziegel'), (x, y, d, q) => d[q] > d[q + 2] * 1.5), f = verlauf(alt('lehmziegel'), (x, y, d, q) => d[q] < d[q + 2] * 1.45); mauer(k, c, 4, 2, { fuge: 6, rau: 0.8, farbwechsel: 0.9 }); k.alle((x, y, i) => { if (k.h[i] < 1.5) k.farbe(i, f(0.5), 0.66 + k.h[i] * 0.14); }); },
  sandstein: k => { const c = ton('sandstein'), n = k.n(3, 3, 3), f = k.n(48, 48, 2); k.alle((x, y, i) => { const lage = Math.sin((y / S * 9 + (n(x, y) - 0.5) * 1.5) * 2 * PI), rand = y < 30 || y > 118, fug = Math.abs(y - 30) < 2 || Math.abs(y - 86) < 1.6 || y > 125; k.farbe(i, c(klemm(0.5 + lage * (rand ? 0.06 : 0.2) + (n(x, y) - 0.5) * 0.4 + (f(x, y) - 0.5) * 0.4, 0, 1)), fug ? 0.76 : 1); k.h[i] = (rand ? 5 : 3) + lage * 1.2 + f(x, y) * 1.6 - (fug ? 3 : 0); }); }, sandstein_oben: k => { const c = ton('sandstein_oben'), n = k.n(4, 4, 3), f = k.n(48, 48, 2); k.alle((x, y, i) => { const e = Math.min(x, y, S - 1 - x, S - 1 - y), d = glatt(0, 5, e); k.farbe(i, c(klemm(n(x, y) * 0.6 + f(x, y) * 0.4, 0, 1)), 0.8 + 0.2 * d); k.h[i] = d * 3 + f(x, y) * 1.6 + n(x, y) * 2; }); },
  birke_rinde: k => birkenrinde(k, ton('birke_rinde')), buche_rinde: k => { const c = ton('buche_rinde'), n = k.n(4, 4, 4), q = k.n(4, 26, 3); k.alle((x, y, i) => { k.farbe(i, c(klemm(n(x, y) * 0.75 + q(x, y) * 0.3, 0, 1)), 0.96 + q(x, y) * 0.06); k.h[i] = n(x, y) * 4 + q(x, y) * 2.4; }); k.tiefe = 0.6; }, moos_rinde: k => { borke(k, ton('eiche_rinde')); bewuchs(k, ton('moos'), 0.4, 4); },
  foehre_rinde: k => borke(k, ton('foehre_rinde'), { platten: 6 }), ahorn_rinde: k => borke(k, ton('ahorn_rinde'), { platten: 7, tief: 0.8 }), fichte_rinde: k => borke(k, ton('fichte_rinde'), { platten: 9, tief: 0.8 }), laerche_rinde: k => borke(k, ton('laerche_rinde'), { rippen: 7, tief: 1.15 }), erle_rinde: k => borke(k, ton('erle_rinde'), { rippen: 11, tief: 0.6, quer: 0.5 }), totholz_rinde: k => borke(k, ton('totholz_rinde'), { rippen: 14, tief: 0.6 }),
  zaunholz: k => brettfeld(k, ton('zaunholz'), 4, { stoss: false }),
  wasser: k => { const d = alt('wasser'), q = [0, 0, 0, 0], n = k.n(4, 4, 3), m = k.n(9, 9, 3); k.alle((x, y, i) => { weich(d, q, 16, 16); const v = n(x, y) * 0.6 + m(x, y) * 0.4, w = 1 - glatt(0, 0.05, Math.abs(v - 0.5)); k.f[i * 3] = 40 + v * 26 + w * 22; k.f[i * 3 + 1] = 98 + v * 32 + w * 22; k.f[i * 3 + 2] = 140 + v * 34 + w * 22; k.a[i] = 172 / 255; k.h[i] = v * 4; k.g[i] = 1; }); k.tiefe = 0.2; },
};
function furchen(k, name, glanz) { const c = ton(name), n = k.n(4, 4, 3); erdboden(k, c, { krumen: 150 }); k.alle((x, y, i) => { const q = Math.sin(((y + (n(x, y) - 0.5) * 7) / 32) * 2 * PI) * 0.5 + 0.5; k.mal(i, 0.62 + q * 0.5); k.h[i] += q * 13; k.g[i] = glanz * (1 - q); }); }

// Feldfrüchte und Schilf: eigene feine Zeichnungen, alle unten angewurzelt
const leer = (k, c) => { k.naht = false; k.alle((x, y, i) => { k.farbe(i, c(0.5)); k.a[i] = 0; k.h[i] = 0; }); };
const HALM = -PI / 2;
function stengel(k, x, hoch, neig, breit, c) { let w = HALM; const n = Math.ceil(hoch / 4); let px = x, py = 128; for (let j = 0; j < n; j++) { k.strich(px, py, w, 5.2, Math.max(1.4, breit * (1 - j / n * 0.45)), c, 2, 3, 0, true); px += Math.cos(w) * 4; py += Math.sin(w) * 4; w += neig / n; } return [px, py, w]; }
function getreide(k, c, stufe) {
  leer(k, c); const gruen = [[92, 142, 52], [120, 164, 66], [146, 178, 82]], gelb = [[178, 132, 52], [212, 168, 76], [236, 202, 112]], reif = stufe === 3, hoch = [26, 52, 88, 100][stufe], zahl = [22, 22, 18, 18][stufe];
  for (let i = 0; i < zahl; i++) {
    const x = (i + 0.5) / zahl * 122 + 3 + (k.r() - 0.5) * 5, h = hoch * (0.82 + k.r() * 0.26), f = (reif ? gelb : gruen)[k.r() * 3 | 0], [px, py, w] = stengel(k, x, h - (stufe > 1 ? 18 : 0), (k.r() - 0.5) * 0.45, 3, f);
    if (stufe < 2 || k.r() < 0.6) k.blatt(x + (k.r() - 0.5) * 6, 128 - h * (0.25 + k.r() * 0.3), HALM + (k.r() < 0.5 ? -1 : 1) * (0.4 + k.r() * 0.5), stufe < 2 ? h * 0.6 : 26, 3.4, (reif ? gelb : gruen)[k.r() * 3 | 0], 3, 0, true, 3);
    if (stufe > 1) for (let j = 0; j < 7; j++) { const t = j * 3.1, ax = px + Math.cos(w) * t, ay = py + Math.sin(w) * t, g = (reif ? gelb : [[134, 162, 70], [160, 182, 88], [184, 200, 110]])[j + i & 1 ? 1 : 2]; for (const s of [-1, 1]) { k.blatt(ax + s * 2, ay, w + s * 0.42, 8, 4.4, g, 5 + j, 0, true, 0); if (j > 1) k.strich(ax + s * 2, ay, w + s * 0.24, 14, 1, reif ? [244, 220, 146] : [186, 204, 124], 4, 4, 0, true); } }
  }
}
function karotten(k, c, stufe) {
  leer(k, c); const h = [18, 34, 54, 66][stufe]; for (let r = 0; r < 4; r++) {
    const x = 16 + r * 32, g = [[58, 116, 40], [80, 144, 52], [108, 172, 70]]; if (stufe > 1) { const b = stufe > 2 ? 7 : 5; for (let j = 0; j < 14; j++) k.strich(x - b, 127 - j, 0, b * 2, 1.6, j % 5 === 1 ? [206, 98, 26] : [238, 130, 40], 6, 6, 0, true); }
    for (let i = 0; i < 9 + stufe * 2; i++) { const w = HALM + (i / (8 + stufe * 2) - 0.5) * 1.9 + (k.r() - 0.5) * 0.15, l = h * (0.75 + k.r() * 0.3), y0 = stufe > 1 ? 115 : 128; k.strich(x, y0, w, l, 1.8, g[0], 2, 3, 0, true); for (let t = 0.3; t < 1; t += 5 / l) for (const s of [-1, 1]) k.blatt(x + Math.cos(w) * l * t, y0 + Math.sin(w) * l * t, w + s * 0.8, (stufe > 0 ? 10 : 7) * (1.25 - t), 2.8, g[(k.r() * 3) | 0], 4 + t * 3, 0, true, 0); }
  }
}
function erdaepfel(k, c, stufe) {
  leer(k, c); const h = [16, 36, 62, 70][stufe], g = [[52, 100, 42], [70, 124, 52], [94, 150, 66]]; for (let r = 0; r < 4; r++) {
    const x = 16 + r * 32; for (let i = 0; i < 5; i++) { const w = HALM + (i - 2) * 0.27, l = h * (0.95 - Math.abs(i - 2) * 0.1); k.strich(x, 128, w, l, 2.4, g[0], 1, 2, 0, true); for (let t = 0.25; t <= 1.01; t += 9 / l) for (const s of [-1, 1]) k.blatt(x + Math.cos(w) * l * t, 128 + Math.sin(w) * l * t, w + s * (1 - t * 0.5), 14 - t * 3, 8.5, g[klemm(t * 2 + k.r(), 0, 2.9) | 0], 3 + t * 6 + k.r(), 0, true, 1); }
    if (stufe === 2) for (let i = 0; i < 3; i++) { const bx = x + (i - 1) * 9, by = 128 - h - 2 - (i === 1 ? 6 : 0); for (let b = 0; b < 5; b++) k.blatt(bx, by, b * 1.257, 6, 4, [240, 236, 246], 20, 0, true, 0); k.scheibe(bx, by, 1.8, [238, 190, 60], 22, 2, true); }
    if (stufe === 3) for (let i = 0; i < 3; i++) k.scheibe(x + (i - 1) * 8, 124 - (i === 1 ? 3 : 0), 5, [[196, 156, 98], [212, 174, 116]][i & 1], 20, 5, true);
  }
}
function schilfwedel(k, c) {
  leer(k, c); const g = [[120, 134, 66], [146, 156, 82], [168, 174, 100]], b = [[112, 80, 70], [140, 104, 90], [168, 132, 112]]; for (let i = 0; i < 7; i++) {
    const x = 12 + i * 17 + (k.r() - 0.5) * 6, h = 66 + k.r() * 26, seit = k.r() < 0.5 ? -1 : 1, [px, py] = stengel(k, x, h, seit * 0.3, 3.4, g[i % 3]); k.blatt(x, 128 - h * 0.45, HALM + seit * 0.5, 40, 4.6, g[(i + 1) % 3], 3, 0, true, seit * 7); if (i % 2) k.blatt(x, 128 - h * 0.2, HALM - seit * 0.55, 34, 4.2, g[i % 3], 3, 0, true, -seit * 6);
    for (let j = 0; j < 46; j++) { const t = k.r(), w = HALM + seit * 0.35 + (k.r() - 0.5) * 1.5 * (1 - t * 0.6); k.strich(px + seit * t * 5, py + 9 - t * 26, w, 9 - t * 3, 1.5, b[k.r() * 3 | 0], 6 + t * 5, 6 + t * 5, 0, true); }
  }
}
// Farnwedel: gebogene Rippe, an beiden Seiten Fiedern, die zur Spitze hin kürzer werden
function wedel(k, x, y, w, lang, bogen, breit, g, h0) {
  const n = Math.ceil(lang / 3.4); for (let j = 0; j < n; j++) {
    const t = j / n, f = g[klemm(0.4 + t * 1.6 + k.r() * 0.9, 0, 2.9) | 0]; k.strich(x, y, w, 4.4, 2.2 * (1 - t * 0.6), g[0], h0 + 3, h0 + 3, 0, true);
    for (const s of [-1, 1]) k.blatt(x + Math.cos(w + s * 1.1) * breit * (1 - t) * 0.42, y + Math.sin(w + s * 1.1) * breit * (1 - t) * 0.42, w + s * 1.1, breit * (1.06 - t) + 3, 4.8 - t * 1.6, f, h0 + t * 2, 3, true, 1);
    x += Math.cos(w) * 3.4; y += Math.sin(w) * 3.4; w += bogen / n;
  }
}
const FARNGRUEN = [[62, 92, 36], [84, 122, 46], [112, 152, 62]];
function farn(k, c) { leer(k, c); [[-1.25, 62, -0.75, 15], [1.25, 62, 0.75, 15], [-0.8, 66, -0.9, 17], [0.82, 66, 0.9, 17], [-0.34, 66, -0.6, 17], [0.36, 68, 0.65, 17]].forEach(([w, l, b, q], i) => wedel(k, 64, 126, HALM + w, l, b, q, FARNGRUEN, 2 + i * 6)); }
function adlerfarn(k, c, oben) {
  leer(k, c); k.naht = !oben; if (!oben) { for (let j = 0; j < 130; j += 4) k.strich(64, 130 - j, HALM, 6, 5, [104, 116, 50], 30, 30, 0, true); wedel(k, 64, 74, HALM - 1.15, 58, -0.35, 24, FARNGRUEN, 4); wedel(k, 64, 50, HALM + 1.1, 58, 0.4, 24, FARNGRUEN, 10); wedel(k, 64, 108, HALM - 1.2, 40, -0.2, 17, FARNGRUEN, 2); return; }
  stengel(k, 64, 70, 0, 4.4, [104, 116, 50]); wedel(k, 64, 104, HALM - 1.2, 60, -0.4, 24, FARNGRUEN, 4); wedel(k, 64, 94, HALM + 1.15, 60, 0.4, 24, FARNGRUEN, 8); wedel(k, 64, 74, HALM - 0.75, 52, -0.5, 22, FARNGRUEN, 14); wedel(k, 64, 72, HALM + 0.6, 52, 0.6, 22, FARNGRUEN, 18);
}
// Kletterpflanzen und Bartflechte füllen die ganze Kachel und laufen oben und unten nahtlos weiter
function ranke(k, c, efeu) {
  leer(k, c); k.naht = true; const g = efeu ? [[34, 74, 34], [48, 94, 42], [70, 120, 56]] : [[70, 106, 40], [92, 134, 52], [122, 162, 70]], holz = efeu ? [98, 70, 48] : [92, 88, 48];
  for (let i = 0; i < (efeu ? 5 : 4); i++) { const x = 14 + i * (efeu ? 25 : 32), p = k.r() * 6; for (let y = 0; y < S; y += 2) { const xx = x + Math.sin(y / S * 2 * PI + p) * 7 + Math.sin(y / S * 4 * PI + p * 2) * 3; k.strich(xx, y, PI / 2, 3.5, 3.4, holz, 3, 3, 0, true); if (y % (efeu ? 6 : 12) === 0) { const s = k.r() < 0.5 ? -1 : 1, l = (efeu ? 15 : 13) * (0.7 + k.r() * 0.6); k.blatt(xx + s * l * 0.45, y + 3, PI / 2 - s * (0.5 + k.r() * 0.7), l, efeu ? l * 1.05 : l * 0.62, g[k.r() * 3 | 0], 5 + k.r() * 6, efeu ? 3 : 0, true, 1); } } }
}
// Glasscheibe: schmaler Rahmen mit heller Kante, im Feld zwei weiche Spiegelstreifen
function scheibenglas(k, name) {
  const d = alt(name), p = (9 * T + 27) * 4, r0 = T * 4 * 16, feld = [d[p], d[p + 1], d[p + 2]], dicht = d[p + 3] / 255, rahmen = [d[r0], d[r0 + 1], d[r0 + 2]], rd = Math.max(0.8, d[r0 + 3] / 255), spiegel = feld.map(v => misch(v, 255, 0.72)); k.angleichen = false; k.tiefe = 0;
  const streif = (u, m, b) => klemm((b - Math.abs(u - m)) / 3 + 0.5, 0, 1);
  k.alle((x, y, i) => {
    const e = 63.5 - Math.max(Math.abs(x - 63.5), Math.abs(y - 63.5)), innen = klemm((e - 5.5) / 1.6, 0, 1), ende = klemm((e - 13) / 9, 0, 1), u = x + y * 0.86, s = Math.max(streif(u, 84, 11), streif(u, 108, 3.5) * 0.8, streif(u, 172, 6) * 0.55) * ende;
    k.farbe(i, rahmen, (x < 5 || y < 5 ? 1.06 : 0.94) * (e > 4 ? 0.86 : 1)); k.a[i] = rd; if (innen > 0) { k.zu(i, s > 0 ? feld.map((v, c) => misch(v, spiegel[c], s)) : feld, innen); k.a[i] = misch(rd, klemm(dicht + s * 0.34, 0, 1), innen); }
  });
}
function flechte(k, c) { leer(k, c); for (let i = 0; i < 95; i++) { let x = k.r() * S, w = PI / 2; const l = 26 + Math.pow(k.r(), 1.4) * 96, t = k.r(); for (let y = 0; y < Math.min(l, 124); y += 3) { k.strich(x, y, w, 4, 2.3 * (1 - y / l * 0.6), c(0.2 + t * 0.7), 2 + t * 5, 2 + t * 5, 0, true); x += Math.cos(w) * 3; w = PI / 2 + Math.sin(y * 0.11 + i) * 0.35; } } }
const FELDER = { __proto__: null, farn, adlerfarn_oben: (k, c) => adlerfarn(k, c, true), adlerfarn_unten: (k, c) => adlerfarn(k, c, false), liane: (k, c) => ranke(k, c, false), efeu: (k, c) => ranke(k, c, true), bartflechte: flechte, schilf_oben: schilfwedel }; for (let i = 0; i < 4; i++) { FELDER['weizen' + i] = (k, c) => getreide(k, c, i); FELDER['karotte' + i] = (k, c) => karotten(k, c, i); FELDER['erdapfel' + i] = (k, c) => erdaepfel(k, c, i); }

const GEBAUT = [[/^tuer_|^klappe_|^truhe|^werkbank|^bienenstock/, 'holz'], [/^bett_ende/, 'holz'], [/^bett_/, 'tuch'], [/^ofen_/, 'stein'], [/block$/, 'metall'], [/^kuerbis|^melone|^pilz_|^fliegenpilz|^steinpilz|^parasol|^baumpilz/, 'frucht'], [/^glas/, 'glas'], [/^weiss$|^rot$|^bootsrand$/, 'holz'], [/^fackel$|^riss/, 'glas']];
export function istPflanze(name) { return !BODEN[name] && !/_rinde$|_schnitt$|_bretter$|_laub(_b)?$|_nadeln(_b)?$|^wacholder|^latsche|^ziegel_|.+erz$|^wolle_|^bootsholz/.test(name) && !GEBAUT.some(([m]) => m.test(name)); }
function male(k, name, nr) {
  if (BODEN[name]) return BODEN[name](k);
  if (ERZE[name]) return erz(k, name);
  if (/_bretter$|^bootsholz/.test(name)) return brettfeld(k, ton(name));
  if (/_schnitt$/.test(name)) return hirnholz(k, name);
  if (/_rinde$/.test(name)) return borke(k, ton(name));
  if (/^wolle_/.test(name)) return wolle(k, ton(name));
  if (/^ziegel_/.test(name)) return mauer(k, ton(name), 4, 2, { fuge: 5, farbwechsel: 0.5, rau: name === 'ziegel_kalzit' ? 0.5 : 1 });
  const grund = name.replace(/_b$/, ''), lose = grund !== name;
  if (/_laub$/.test(grund)) return blaetter(k, grund, ton(grund), lose);
  if (/_nadeln$|^wacholder$|^latsche$/.test(grund)) return nadelwerk(k, grund, ton(grund), lose);
  if (/^glas(_|$)/.test(name)) return scheibenglas(k, name);
  for (const [m, art] of GEBAUT) if (m.test(name)) return gebaut(k, name, art);
  if (FELDER[name]) return FELDER[name](k, ton(name));
  pflanze(k, nr);
}

const byte = v => v < 0 ? 0 : v > 255 ? 255 : v + 0.5 | 0;
function weichzeichnen(h, r) {                      // nahtlos, waagrecht und senkrecht
  const a = new Float32Array(SS), b = new Float32Array(SS), n = 2 * r + 1;
  for (let y = 0; y < S; y++) { let s = 0; for (let j = -r; j <= r; j++) s += h[(y << 7) + (j & M)]; for (let x = 0; x < S; x++) { a[(y << 7) + x] = s / n; s += h[(y << 7) + (x + r + 1 & M)] - h[(y << 7) + (x - r & M)]; } }
  for (let x = 0; x < S; x++) { let s = 0; for (let j = -r; j <= r; j++) s += a[((j & M) << 7) + x]; for (let y = 0; y < S; y++) { b[(y << 7) + x] = s / n; s += a[((y + r + 1 & M) << 7) + x] - a[((y - r & M) << 7) + x]; } }
  return b;
}
// Kachel nr: Farbe und Relief als Bytes in die beiden Zielfelder ab Stelle o
export function baueStoff(nr, farbe, relief, o) {
  const name = KACHELN[nr], k = new Stoff(9000 + (ERZE[name] ? 3 : nr) * 37); male(k, name, nr);
  const d = alt(ERZE[name] ? 'stein' : name), fest = !istPflanze(name) && !/_b$/.test(name) && !/^glas|^fackel|^riss|^wasser/.test(name), h = k.h, w1 = weichzeichnen(h, 3), w2 = weichzeichnen(h, 9);
  const senke = new Float32Array(SS); for (let i = 0; i < SS; i++) senke[i] = klemm(1 + ((h[i] - w1[i]) * 0.06 + (h[i] - w2[i]) * 0.035) * k.tiefe * 1.6, 0.42, 1.18);
  let gleich = [1, 1, 1]; if (k.angleichen) { const a = [0, 0, 0], b = [0, 0, 0]; let na = 0, nb = 0; for (let i = 0; i < T * T; i++) if (d[i * 4 + 3] > 100) { na++; for (let c = 0; c < 3; c++) a[c] += d[i * 4 + c]; } for (let i = 0; i < SS; i++) if (k.a[i] > 0.4 && !(ERZE[name] && k.g[i] > 0)) { nb++; for (let c = 0; c < 3; c++) b[c] += k.f[i * 3 + c] * (fest ? misch(1, senke[i], 0.7) : 1); } if (na && nb) gleich = a.map((v, c) => klemm(v / na / (b[c] / nb), 0.78, 1.32)); }
  const st = k.tiefe * 0.34;
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const p = o + i * 4, s = fest ? misch(1, senke[i], 0.7) : 1; for (let c = 0; c < 3; c++) farbe[p + c] = byte(k.f[i * 3 + c] * gleich[c] * s); farbe[p + 3] = byte(k.a[i] * 255);
    if (!fest) { relief[p] = relief[p + 1] = 128; relief[p + 2] = 255; relief[p + 3] = 0; continue; }
    const nx = (h[(y << 7) + (x - 1 & M)] - h[(y << 7) + (x + 1 & M)]) * st, ny = (h[((y - 1 & M) << 7) + x] - h[((y + 1 & M) << 7) + x]) * st, l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    relief[p] = byte(127.5 + nx * l * 127.5); relief[p + 1] = byte(127.5 + ny * l * 127.5); relief[p + 2] = byte(senke[i] / 1.18 * 255); relief[p + 3] = byte(k.g[i] * 255);
  }
  if (flach.size > 90) flach.clear();
}
// Felle und Federn: Muster weich vergrößert, darüber feine Haare
export function baueFellfein(nr, aus, o) {
  const d = maleFell(nr), k = new Stoff(700 + nr * 13), q = [0, 0, 0, 0], n = k.n(56, 9, 2), m = k.n(30, 5, 3), v = new Uint8ClampedArray(T * T * 4);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) for (let c = 0; c < 4; c++) { let s = 0, w = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const e = a || b ? 0.5 : 1; w += e; s += d[((y + b & 31) * T + (x + a & 31)) * 4 + c] * e; } v[(y * T + x) * 4 + c] = s / w; }
  k.alle((x, y, i) => { weich(v, q, (x + 0.5) / 4, (y + 0.5) / 4); const s = 0.84 + n(x, y) * 0.2 + m(x, y) * 0.12, p = o + i * 4; for (let c = 0; c < 3; c++) aus[p + c] = byte(q[c] * s); aus[p + 3] = byte(q[3] * 255); });
}

// Natürliche Böden und Gesteine: hier darf der Ausschnitt springen, Bauteile mit festem Muster nicht
export const FREI = KACHELN.map((n, i) => [n, i]).filter(([n]) => /^(gras_oben|almrasen|trockenrasen(_oben)?|podsol_oben|laubboden(_oben)?|moos|torfmoos|torf|schlamm|lehm|erde|grobe_erde|wurzelwerk|ameisenhaufen|sand|dunkler_sand|kies|flusskiesel|geroell|schnee|eis|packeis|stein|andesit|granit|diorit|tuffstein|flechtenfels|kernfels|kalzit|gneis|kalkstein|tiefenschiefer|schiefer|algenstein)$/.test(n)).map(q => q[1]);
// Kacheln für die Symbole auf 64 Bildpunkte verkleinern und dabei das Relief von links oben beleuchten
export function verkleinere(f, r, zahl, aus, ab) {
  for (let k = 0; k < zahl; k++) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const o = ((ab + k) * 4096 + y * 64 + x) * 4; let a = 0, c0 = 0, c1 = 0, c2 = 0; for (let q = 0; q < 4; q++) { const p = (k * SS + (y * 2 + (q >> 1)) * S + x * 2 + (q & 1)) * 4, g = f[p + 3], l = g * klemm(1 - (r[p] - 127.5) / 127.5 * 0.42 - (r[p + 1] - 127.5) / 127.5 * 0.5, 0.45, 1.5); a += g; c0 += f[p] * l; c1 += f[p + 1] * l; c2 += f[p + 2] * l; }
    if (a) { aus[o] = Math.min(255, c0 / a); aus[o + 1] = Math.min(255, c1 / a); aus[o + 2] = Math.min(255, c2 / a); } aus[o + 3] = a / 4;
  }
}
