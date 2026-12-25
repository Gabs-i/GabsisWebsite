// Symbole für Inventar und Schnellleiste: Blöcke als kleine Würfel, Gegenstände als gezeichnete Pixelbilder.
import * as D from './daten.js';
import { T } from './texturen.js';
import { quaderVon, MUSTERMAUER } from './bauteile.js';

const G = 64, B = 32, SPALTEN = 10;
// Grundfarbe und Flecken je Tier, Reihenfolge wie D.TIERNAMEN
const EIFARBEN = [[[142, 92, 54], [222, 200, 166]], [[186, 160, 126], [240, 230, 214]], [[84, 70, 58], [160, 120, 106]], [[238, 232, 220], [92, 80, 72]], [[240, 233, 222], [146, 82, 44]], [[196, 118, 60], [206, 48, 40]],
  [[210, 108, 44], [246, 240, 230]], [[120, 118, 116], [36, 34, 36]], [[34, 106, 72], [228, 164, 58]], [[120, 118, 118], [244, 196, 62]], [[92, 62, 42], [158, 118, 84]],
  [[36, 34, 38], [206, 48, 40]], [[142, 100, 66], [196, 190, 180]], [[232, 206, 72], [52, 78, 116]], [[142, 132, 92], [196, 82, 62]], [[176, 186, 196], [226, 138, 110]], [[92, 112, 62], [206, 206, 142]], [[174, 128, 62], [236, 204, 134]],
  [[156, 112, 68], [234, 218, 188]], [[158, 124, 82], [84, 70, 58]], [[142, 122, 100], [82, 66, 54]], [[184, 88, 40], [246, 236, 218]], [[142, 154, 168], [48, 54, 66]], [[236, 176, 52], [58, 40, 28]], [[112, 78, 54], [206, 184, 156]],
  [[172, 104, 56], [240, 226, 204]], [[92, 66, 44], [196, 148, 82]], [[238, 238, 234], [214, 72, 44]], [[98, 134, 58], [186, 202, 96]], [[112, 90, 66], [206, 188, 156]], [[146, 106, 66], [244, 148, 34]], [[46, 46, 52], [196, 44, 38]], [[242, 240, 232], [226, 150, 52]]];
// Zeichenbrett für Gegenstände: 32x32 Bildpunkte aus einfachen Formen. Licht kommt von links oben und fällt in Stufen ab,
// der Umriss ist eine dunkle Tönung der Farbe daneben.
let F = 1;                                          // Feinheit: Bildpunkte je Einheit, im modernen Texturpaket 4
class Brett {
  constructor() { this.L = B * F; this.c = new Float32Array(this.L * this.L * 3); this.a = new Uint8Array(this.L * this.L); }
  setze(ix, iy, f, l) { const L = this.L; if (ix < 0 || iy < 0 || ix >= L || iy >= L) return; const i = iy * L + ix; this.a[i] = 1; for (let k = 0; k < 3; k++) this.c[i * 3 + k] = f[k] * l; }
  punkt(x, y, f, l = 1) { if (F > 1) return this.kugel(x, y, 0.8, 0.8, f.map(v => Math.min(255, v * l)), 0, 0.2); this.setze(Math.round(x), Math.round(y), f, l); return this; }
  hat(x, y) { const i = Math.round((x + 0.5) * F - 0.5), j = Math.round((y + 0.5) * F - 0.5), L = this.L; return i >= 0 && j >= 0 && i < L && j < L && this.a[j * L + i] > 0; }
  // jeden Bildpunkt eines Ausschnitts besuchen: tu(x, y, ix, iy), x und y in Einheiten
  jeder(x0, y0, x1, y1, tu) { const L = this.L, u = v => Math.max(0, Math.floor((v + 0.5) * F - 0.5)), o = v => Math.min(L - 1, Math.ceil((v + 0.5) * F - 0.5)); for (let j = u(y0), je = o(y1); j <= je; j++) for (let i = u(x0), ie = o(x1); i <= ie; i++) tu((i + 0.5) / F - 0.5, (j + 0.5) / F - 0.5, i, j); }
  stufe(x, y, l) { return F > 1 ? l : Math.round((l + ((x * 7 + y * 13) % 5 - 2) * 0.012) * 9) / 9; }
  // Ellipse; w dreht sie, flach dämpft die Wölbung
  kugel(cx, cy, rx, ry, f, w = 0, flach = 1) {
    const c = Math.cos(w), s = Math.sin(w), m = Math.ceil(Math.max(rx, ry)) + 1;
    this.jeder(cx - m, cy - m, cx + m, cy + m, (x, y, i, j) => {
      const u = ((x - cx) * c + (y - cy) * s) / rx, v = ((y - cy) * c - (x - cx) * s) / ry, d = u * u + v * v; if (d > 1) return;
      const nx = (u * c - v * s) * flach, ny = (u * s + v * c) * flach; this.setze(i, j, f, this.stufe(x, y, 0.98 - nx * 0.24 - ny * 0.3 + (1 - d) * 0.06));
    });
    return this;
  }
  // Stab von a nach b, Halbmesser von r0 nach r1
  stab(x0, y0, x1, y1, r0, r1, f) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, m = Math.max(r0, r1) + 1;
    this.jeder(Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m, (x, y, i, j) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / l2)), qx = x - x0 - dx * t, qy = y - y0 - dy * t, r = r0 + (r1 - r0) * t; if (qx * qx + qy * qy > r * r) return;
      this.setze(i, j, f, this.stufe(x, y, 1 - (qx * 0.7 + qy * 0.7) / r * 0.28));
    });
    return this;
  }
  bogen(punkte, r, f) { for (let i = 1; i < punkte.length; i++) this.stab(...punkte[i - 1], ...punkte[i], r, r, f); return this; }
  // Vieleck mit heller Kante links oben und dunkler rechts unten
  flaeche(p, f, kante = 0.22, l0 = 1) {
    const n = p.length;
    this.jeder(0, 0, B, B, (x, y, ix, iy) => {
      let in_ = false, d = 99, l = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const [ax, ay] = p[j], [bx, by] = p[i], ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))), qx = ax + ex * t - x, qy = ay + ey * t - y, q = Math.hypot(qx, qy);
        if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) in_ = !in_; if (q < d) { d = q; l = q > 0.01 ? -(qx + qy) / q * 0.7 : 0; }
      }
      if (in_ || d < 0.45) this.setze(ix, iy, f, this.stufe(x, y, l0 + (F > 1 ? Math.max(0, 1 - d / 1.7) * 1.2 * (in_ ? l : 0) * kante : d < 1.4 ? (in_ ? l : 0) * kante : 0)));
    });
    return this;
  }
  // Einfärben, was schon da ist: Muster auf der vorhandenen Form
  misch(tu) {
    const c = this.c, L = this.L; if (F === 1) { for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) { const i = y * B + x; if (!this.a[i]) continue; const f = tu(x, y); if (f) for (let k = 0; k < 3; k++) c[i * 3 + k] = typeof f === 'number' ? c[i * 3 + k] * f : c[i * 3 + k] + (f[k] - c[i * 3 + k]) * (f[3] ?? 1); } return this; }
    const muster = []; for (let y = 0; y <= B; y++) for (let x = 0; x <= B; x++) muster.push(tu(x, y));   // fein: Muster zwischen den vier Nachbarn überblenden
    this.jeder(0, 0, B, B, (x, y, ix, iy) => {
      const i = iy * L + ix; if (!this.a[i]) return; const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y)), u = Math.max(0, x - x0), v = Math.max(0, y - y0), alt = [c[i * 3], c[i * 3 + 1], c[i * 3 + 2]], n = [0, 0, 0];
      for (let q = 0; q < 4; q++) { const f = muster[(y0 + (q >> 1)) * (B + 1) + x0 + (q & 1)], g = (q & 1 ? u : 1 - u) * (q >> 1 ? v : 1 - v); for (let k = 0; k < 3; k++) n[k] += g * (!f ? alt[k] : typeof f === 'number' ? alt[k] * f : alt[k] + (f[k] - alt[k]) * (f[3] ?? 1)); }
      for (let k = 0; k < 3; k++) c[i * 3 + k] = n[k];
    });
    return this;
  }
  zeichne(g) {
    const L = this.L, da = (x, y) => x >= 0 && y >= 0 && x < L && y < L && this.a[y * L + x];
    if (F > 1) {                                    // feine Umrisslinie, außen weich
      const b = new ImageData(L, L), d = b.data, um = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const q = Math.hypot(x, y); if (q > 0 && q < 3.2) um.push([x, y, q]); } um.sort((p, q) => p[2] - q[2]);
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        let i = y * L + x, l = 1, a = 255; const o = i * 4; if (!this.a[i]) { const n = um.find(q => da(x + q[0], y + q[1])); if (!n) continue; i = (y + n[1]) * L + x + n[0]; l = 0.4; a = n[2] > 2.3 ? 120 : 255; }
        for (let k = 0; k < 3; k++) d[o + k] = Math.max(0, Math.min(255, this.c[i * 3 + k] * l)); d[o + 3] = a;
      }
      g.putImageData(b, 0, 0); return;
    }
    for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
      let i = y * B + x, l = 1;
      if (!this.a[i]) { const n = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].find(q => da(...q)); if (!n) continue; i = n[1] * B + n[0]; l = 0.36; }
      g.fillStyle = `rgb(${[0, 1, 2].map(k => Math.max(0, Math.min(255, this.c[i * 3 + k] * l)) | 0)})`; g.fillRect(x * 2, y * 2, 2, 2);
    }
  }
}
const fleck = (x, y, s) => { let h = Math.imul(x + s * 31, 374761393) + Math.imul(y + s * 17, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const HOLZ = [142, 100, 60], STOFF = [null, [176, 132, 82], [142, 144, 147], [212, 217, 224], [182, 122, 240]];
const stiel = b => b.stab(5, 27, 22, 10, 1.5, 1.4, HOLZ).misch((x, y) => (x + y * 3) % 11 === 0 ? 0.84 : 0);
const maserung = (b, stufe, vorher) => b.misch((x, y) => { if (vorher.has(y * 64 + x)) return 0; const f = STOFF[stufe]; if (stufe === 1) return (x + y) % 5 === 0 ? 0.86 : 0; if (stufe === 2) return fleck(x, y, 3) < 0.18 ? 0.84 : fleck(x, y, 5) < 0.12 ? 1.12 : 0; if (stufe === 3) return (x - y + 40) % 9 === 0 ? 1.12 : 0; return (x * 2 + y) % 9 < 2 ? 1.2 : (x + y * 2) % 11 < 2 ? 0.84 : 0; });
const WERKZEUGE = [
  (b, f) => b.flaeche([[6.5, 8], [12, 4], [19, 3.6], [25, 7], [28.4, 13], [28, 23], [25.4, 16], [21, 10.6], [15, 7.4]], f),
  (b, f) => b.flaeche([[15.6, 3.6], [9, 4.6], [5, 9.6], [5.6, 15], [10.6, 19.6], [14, 14.4], [18.4, 15.4], [22.6, 11], [21, 7.6], [16.4, 9]], f),
  (b, f) => b.flaeche([[18.5, 9.5], [20.5, 5], [25, 2.8], [29, 3.4], [29.2, 7.4], [27, 11.8], [22.4, 13.6]], f),
  (b, f) => { b.flaeche([[28.6, 2.6], [29, 6], [14, 21], [11, 18], [25.5, 3]], f, 0.26); b.misch((x, y) => Math.abs(x + y - 32) < 0.6 && x > 14 && x < 27 ? 0.86 : 0); },
  (b, f) => b.flaeche([[8, 6.4], [14, 3.4], [21, 4.8], [25, 8.6], [22, 12.4], [18.6, 9], [9.6, 10.4]], f),
];
const TOENE = { apfel: [206, 46, 38], wolle: [238, 233, 222], fleisch: [206, 70, 66], braten: [150, 88, 46], fett: [244, 206, 192], stahl: [196, 201, 208] };
const beere = f => b => { b.bogen([[17, 3], [16, 8], [13, 12]], 0.9, [96, 118, 52]).kugel(22, 7, 5, 2.6, [92, 146, 54], -0.4).kugel(9, 9, 4, 2.2, [78, 130, 48], 0.5); for (const [x, y] of [[11, 14], [19, 13], [8, 20], [15.5, 19], [23, 18.5], [12, 25.5], [20, 25]]) { b.kugel(x, y, 4, 4, f); b.punkt(x - 1.5, y - 2, [255, 255, 255], 0.9).punkt(x - 2, y - 1, f, 1.5); } };
const barren = f => b => { b.flaeche([[4, 20], [10, 12], [28, 12], [23, 20]], f, 0.1, 1.14).flaeche([[4, 20], [23, 20], [22, 26], [5, 26]], f, 0.1, 0.92).flaeche([[23, 20], [28, 12], [28, 18], [22, 26]], f, 0.1, 0.7); b.flaeche([[10, 17.5], [13, 14], [23, 14], [20.4, 17.5]], f, -0.2, 1.04); };
const fleischstueck = (haut, rand) => b => { b.kugel(15.5, 15.5, 12.4, 9.4, rand, -0.35).kugel(15.8, 14.8, 11, 8, haut, -0.35); b.bogen([[8, 13], [13, 17], [20, 16], [25, 10]], 0.8, rand).kugel(10.5, 14, 3.2, 2.8, [244, 236, 216]).kugel(10.5, 14, 1.4, 1.2, [206, 176, 146]); };
// Fische: Rücken, Bauch und ein Merkmal je Art
const FISCHTON = [[[134, 128, 88], [226, 214, 178]], [[122, 138, 158], [228, 232, 236]], [[92, 116, 62], [214, 212, 156]], [[176, 130, 62], [236, 206, 138]]];
const fisch = (art, gar) => b => {
  const br = gar ? [168, 108, 52] : FISCHTON[art][0], ba = gar ? [214, 160, 92] : FISCHTON[art][1], dick = [5.4, 5.8, 4.4, 7.4][art], fl = br.map(v => v * 0.8);
  b.flaeche([[4, 27.6], [3.4, 20], [9.6, 21.4], [11, 28.2]], fl).flaeche([[13, 13], [18, 8 - (art === 3 ? 2 : 0)], [21, 11]], fl).flaeche([[17, 23], [20, 27], [22, 21]], fl).kugel(17, 16, 12.6, dick, br, -0.72);
  b.misch((x, y) => { const q = (x - 17) * 0.66 + (y - 16) * 0.75, l = (x - 17) * 0.75 - (y - 16) * 0.66; if (Math.abs(q) > dick || Math.abs(l) > 13) return 0; if (q > dick * 0.25) return [...ba, 0.85]; if (gar) return (l + 40 | 0) % 5 === 0 ? 0.6 : 0; if (art === 0) return fleck(x, y, 8) < 0.16 ? [196, 74, 56] : fleck(x, y, 9) < 0.14 ? 0.62 : 0; if (art === 1) return Math.abs(q) < 1 ? [226, 146, 118, 0.6] : 0; if (art === 2) return (l + 40 | 0) % 4 === 0 ? [196, 200, 128, 0.7] : 0; return (x + (y & 1) * 2) % 3 === 0 ? 0.84 : 0; });
  b.punkt(24, 8.5, gar ? [250, 244, 230] : [24, 24, 26]).punkt(25, 8.5, [250, 250, 246]).stab(21.4, 10.4, 22.6, 13.4, 0.5, 0.5, br.map(v => v * 0.68));
};
const pilz = (hut, r, unten, stielfarbe, dick) => b => { b.stab(16, 17, 16, 28, dick, dick * 1.24, stielfarbe).kugel(16, 13.5, r, 3.4, unten).kugel(16, 12, r, 8.4, hut); b.misch((x, y) => y > 13 && y < 17 && Math.abs(x - 16) < r && !(Math.abs(x - 16) < dick && y > 15) ? [...unten, 0.9] : 0); };
const eimer = inhalt => b => { b.bogen([[5, 11], [7, 5], [16, 2.6], [25, 5], [27, 11]], 0.8, [120, 124, 130]).flaeche([[4.6, 11], [27.4, 11], [23.6, 28.4], [8.4, 28.4]], TOENE.stahl, 0.2).kugel(16, 11, 11.8, 3.8, [172, 178, 186]).kugel(16, 11.6, 9.8, 2.7, inhalt || [92, 97, 104], 0, 0.2); b.misch((x, y) => y > 15 && (y === 19 || y === 24) ? 0.82 : y > 14 && x > 9 && x < 12 ? 1.1 : 0); };
const zaunbild = tor => b => {
  const h = [168, 130, 86], pf = tor ? [[3, 9], [27, 9]] : [[6, 5], [22, 5]];
  for (const y of [12, 20]) b.flaeche([[1, y], [31, y], [31, y + 3.4], [1, y + 3.4]], h, 0.2, 0.94); if (tor) b.flaeche([[13.6, 10], [18, 10], [18, 26], [13.6, 26]], h, 0.2);
  for (const [x, y] of pf) b.flaeche([[x - 1, y], [x + 4, y], [x + 4, 30], [x - 1, 30]], h, 0.24, 1.06); b.misch((x, y) => fleck(x >> 1, y, 4) < 0.14 ? 0.86 : 0);
};
const BILDER = {
  [D.STOCK]: b => b.stab(6, 27, 26, 5, 1.7, 1.3, HOLZ).stab(17, 15, 22, 15, 1, 0.7, HOLZ).misch((x, y) => (x * 2 + y) % 9 === 0 ? 0.8 : 0),
  [D.KOHLE]: b => { b.flaeche([[7, 12], [13, 6], [22, 7], [27, 14], [25, 23], [17, 27], [8, 24], [4, 18]], [56, 55, 62], 0.4); b.flaeche([[13, 7], [21, 8], [17, 14], [10, 13]], [96, 96, 108], 0.1).flaeche([[18, 15], [26, 14], [24, 22], [17, 21]], [40, 39, 44], 0.1).flaeche([[9, 15], [16, 16], [15, 24], [8, 22]], [66, 65, 73], 0.1).punkt(13, 9, [186, 188, 204]).punkt(14, 9, [160, 162, 178]); },
  [D.KUPFERBARREN]: barren([220, 132, 90]), [D.EISENBARREN]: barren([208, 213, 220]), [D.GOLDBARREN]: barren([246, 200, 70]),
  [D.FLEISCH_ROH]: fleischstueck(TOENE.fleisch, TOENE.fett), [D.FLEISCH_GEBRATEN]: fleischstueck(TOENE.braten, [112, 62, 32]),
  [D.APFEL]: b => { b.kugel(12, 18, 8.6, 9.4, TOENE.apfel).kugel(20, 18, 8.6, 9.4, TOENE.apfel).kugel(16, 19, 8, 9, TOENE.apfel, 0, 0.3); b.misch((x, y) => { const d = Math.hypot(x - 23, y - 23); return d < 7 ? [232, 190, 74, (7 - d) / 9] : 0; }); b.kugel(16, 10.6, 3.6, 1.2, [120, 30, 24]).bogen([[16, 11], [16.4, 7], [18.4, 3]], 0.9, [104, 74, 48]).kugel(22, 5.6, 4.6, 2.2, [104, 156, 58], -0.4).kugel(9.4, 14, 1.6, 2.6, [255, 226, 214], 0.5, 0.1); },
  [D.HEIDELBEEREN]: beere([82, 96, 170]), [D.PREISELBEEREN]: beere([210, 42, 50]), [D.HIMBEEREN]: b => { beere([220, 72, 106])(b); b.misch((x, y) => y > 10 && (x * 2 + y) % 4 === 0 ? 0.84 : 0); }, [D.BROMBEEREN]: b => { beere([74, 48, 88])(b); b.misch((x, y) => y > 10 && (x * 2 + y) % 4 === 0 ? 0.76 : 0); },
  [D.FLIEGENPILZ]: b => { pilz([208, 44, 34], 12.4, [240, 230, 208], [240, 232, 214], 3)(b); b.kugel(16, 20, 4.6, 1.3, [250, 246, 234]); for (const [x, y, r] of [[10, 9, 1.8], [17, 6.6, 1.7], [22.6, 10, 2], [15, 11.6, 1.5], [6.6, 13, 1.2], [26, 13.6, 1.1]]) b.kugel(x, y, r, r * 0.86, [252, 248, 240], 0, 0.4); },
  [D.STEINPILZ]: b => { pilz([146, 92, 54], 12, [226, 206, 158], [238, 226, 198], 4.8)(b); b.misch((x, y) => y > 18 && (x + (y >> 1)) % 4 === 0 ? 0.9 : 0); },
  [D.PARASOL]: b => { b.stab(16, 12, 16, 30, 1.4, 1.8, [226, 210, 180]).kugel(16, 11, 13.4, 2.6, [216, 198, 164]).kugel(16, 9.6, 13.6, 6, [226, 208, 172]).kugel(16, 5, 3.4, 2, [138, 96, 62]).kugel(16, 17, 3.4, 1.1, [240, 228, 202]); b.misch((x, y) => y < 12 && y > 5 && fleck(x >> 1, y >> 1, 6) < 0.24 ? [150, 108, 72, 0.8] : 0); },
  [D.BAUMPILZ]: b => { for (const [x, y, r] of [[16, 11, 11], [12, 22, 9]]) { b.kugel(x, y + 2, r, 3.4, [240, 230, 206]).kugel(x, y, r, 5, [176, 124, 74]).kugel(x - 1, y - 1, r * 0.66, 3, [142, 92, 54]).kugel(x - 2, y - 2, r * 0.34, 1.6, [112, 74, 46]); } },
  [D.ZWEIGE]: b => { const h = [126, 92, 62]; b.stab(4, 25, 27, 9, 1.3, 0.8, h).stab(6, 9, 26, 23, 1.2, 0.8, h).stab(12, 19, 13, 26, 0.8, 0.6, h).stab(19, 15, 17, 6, 0.8, 0.6, h).stab(20, 19, 27, 17, 0.7, 0.6, h).kugel(18, 6, 2.4, 1.4, [122, 142, 66], 0.6).kugel(27, 17, 2.2, 1.3, [148, 128, 58], 0.3); },
  [D.STEINCHEN]: b => b.kugel(21, 12, 6.4, 4.8, [156, 151, 142], 0.2).kugel(10, 16.6, 6, 4.4, [136, 134, 130], -0.2).kugel(20, 23, 5.4, 3.8, [168, 158, 144], 0.1).kugel(8, 25.6, 3.4, 2.4, [148, 142, 134]),
  [D.WEIZENSAMEN]: b => { for (const [x, y, w] of [[9, 10, 0.6], [18, 7, -0.4], [24, 14, 0.9], [13, 17, -0.7], [21, 22, 0.2], [8, 24, 0.4], [16, 27, -0.5]]) { b.kugel(x, y, 3.8, 2, [218, 178, 98], w); b.stab(x - Math.cos(w) * 2.6, y - Math.sin(w) * 2.6, x + Math.cos(w) * 2.6, y + Math.sin(w) * 2.6, 0.5, 0.5, [160, 118, 56]); } },
  [D.WEIZEN]: b => { for (const [x, n] of [[9, -6], [16, 0], [23, 6]]) { b.stab(16, 29, 16 + (x - 16) * 0.8, 14, 0.9, 0.8, [196, 160, 76]); for (let j = 0; j < 5; j++) for (const s of [-1, 1]) b.kugel(x + n * 0.1 + s * 1.5 - n * j * -0.03, 5 + j * 2.4, 1.7, 1.5, [232, 192, 92], s * 0.7); b.stab(x, 4, x + n * 0.1, 1.4, 0.5, 0.5, [240, 212, 134]); } b.stab(12, 22, 20, 22, 1.3, 1.3, [160, 60, 48]); },
  [D.BROT]: b => { b.kugel(16, 17, 13.4, 8, [178, 112, 56], -0.42).kugel(15.4, 15.6, 11.4, 5.8, [206, 142, 78], -0.42); for (let i = -1; i <= 1; i++) b.stab(13 + i * 6.2, 12 - i * 3, 17 + i * 6.2, 18.4 - i * 3, 1.1, 0.9, [242, 214, 158]); b.misch((x, y) => fleck(x, y, 7) < 0.07 ? 1.14 : 0); },
  [D.KAROTTE]: b => { b.bogen([[20, 11], [23, 6], [22, 2.6]], 0.8, [74, 140, 50]).bogen([[21, 11], [26, 8], [29, 4]], 0.8, [92, 160, 58]).bogen([[21, 12], [27, 11], [30, 10]], 0.8, [74, 140, 50]).stab(20.6, 11.6, 5, 27.4, 4.6, 0.7, [238, 132, 42]); b.misch((x, y) => x + y > 28 && x < 22 && (x - y + 60) % 7 === 0 && x > 7 ? 0.82 : 0); },
  [D.ERDAPFEL]: b => { b.kugel(16.4, 16.6, 12, 9, [196, 156, 96], -0.4).kugel(12, 18, 7, 6.6, [196, 156, 96], 0, 0.6); for (const [x, y] of [[11, 14], [18, 12], [22, 18], [14, 21], [24, 12]]) { b.punkt(x, y, [134, 98, 56]).punkt(x + 1, y, [150, 112, 66]).punkt(x, y + 1, [222, 186, 126]); } },
  [D.OFENERDAPFEL]: b => { b.kugel(16.4, 17, 12.4, 9, [156, 100, 54], -0.3).flaeche([[8, 17], [15, 10.6], [24, 9.6], [23, 14], [16, 18.6], [9.4, 20]], [250, 226, 150], 0.14); b.kugel(16.4, 14.6, 2.6, 2, [255, 244, 196]); for (const [x, y] of [[12, 16], [19, 12], [21, 13], [14, 14], [18, 16]]) b.punkt(x, y, [86, 148, 60]); },
  [D.APFELSTRUDEL]: b => { b.kugel(16, 25, 14, 3.4, [234, 234, 230]).flaeche([[4, 16], [18, 8], [28, 13], [28, 21], [14, 26], [4, 22]], [214, 152, 78], 0.2).flaeche([[14, 26], [13.4, 19], [28, 13], [28, 21]], [198, 130, 62], 0.1).kugel(20.6, 19.6, 5.4, 4, [240, 214, 142], -0.36).kugel(20.6, 19.6, 2.6, 1.8, [196, 128, 56], -0.36); b.misch((x, y) => y < 18 && x < 25 && fleck(x, y, 3) < 0.34 ? [255, 252, 246, 0.8] : 0); b.punkt(18, 21, [92, 50, 36]).punkt(23, 18, [92, 50, 36]); },
  [D.KAISERSCHMARRN]: b => { b.kugel(16, 22, 14.4, 6, [236, 236, 232]).kugel(16, 21, 11.6, 4.4, [206, 208, 206]); for (const [x, y, w] of [[9, 18, 0.4], [16, 20, -0.3], [22, 18, 0.5], [12, 13.6, -0.5], [19, 13.4, 0.2], [15.4, 9.6, 0.6]]) { b.flaeche([[x - 4.4, y - 1 + w * 2], [x + 2, y - 3], [x + 4.4, y + w], [x - 1, y + 3]], [244, 200, 108], 0.24); b.stab(x - 3, y + 1, x + 1, y + 2.4, 0.6, 0.6, [178, 112, 50]); } b.misch((x, y) => y < 20 && fleck(x, y, 2) < 0.18 ? [255, 252, 246, 0.85] : 0); b.kugel(25, 21.6, 3, 2, [186, 32, 48]).punkt(24, 20.6, [255, 190, 190]); },
  [D.HUEHNEREI]: b => { b.kugel(16, 18.4, 9, 9.6, [236, 206, 170]).kugel(16, 14, 7.4, 10, [236, 206, 170], 0, 0.86); b.misch((x, y) => fleck(x, y, 4) < 0.05 ? 0.88 : 0); b.kugel(12.6, 11.4, 1.7, 2.6, [255, 244, 226], 0.5, 0.1); },
  ...Object.fromEntries([0, 1, 2, 3].flatMap(i => [[D.FISCH_ROH + i, fisch(i, false)], [D.FISCH_GEBRATEN + i, fisch(i, true)]])),
  [D.ANGEL]: b => { b.stab(4, 28, 27, 4, 1.5, 0.7, [156, 112, 66]).stab(4, 28, 9, 22.8, 1.9, 1.7, [92, 62, 42]).kugel(12.4, 21.6, 2.4, 2.4, [178, 182, 190]).punkt(12, 21, [90, 94, 100]); b.bogen([[27, 4], [28, 12], [27.6, 19]], 0.45, [226, 228, 230]).kugel(27.4, 21, 2, 1.7, [246, 244, 238]).kugel(27.4, 19.8, 1.9, 1.2, [212, 54, 44]).bogen([[27.4, 23], [27.4, 26], [25.4, 26.6]], 0.45, [150, 154, 160]); },
  [D.BOOT]: b => { const h = [172, 116, 68]; b.flaeche([[2, 14], [8, 11.6], [24, 11.6], [30, 14], [25, 25], [7, 25]], [122, 80, 48], 0.2).flaeche([[4.6, 14], [9, 13], [23, 13], [27.4, 14], [24, 17], [8, 17]], [84, 54, 34], 0.1).flaeche([[2, 14], [8, 17], [24, 17], [30, 14], [25, 25], [7, 25]], h, 0.2).stab(3, 28, 14, 12, 0.9, 0.9, [206, 164, 106]).stab(29, 28, 18, 12, 0.9, 0.9, [206, 164, 106]).kugel(3.6, 27, 1.8, 3.4, [206, 164, 106], 0.6).kugel(28.4, 27, 1.8, 3.4, [206, 164, 106], -0.6); b.misch((x, y) => y > 17 && y % 4 === 1 && x > 6 && x < 26 ? 0.84 : 0); },
  [D.SCHERE]: b => { b.flaeche([[14, 17], [24, 3], [26.6, 4.6], [17.6, 19]], TOENE.stahl, 0.24).flaeche([[17.6, 17], [7.4, 3.6], [5, 5.4], [14.4, 19]], TOENE.stahl.map(v => v * 0.9), 0.24).kugel(16, 17.4, 1.6, 1.6, [98, 102, 110]); for (const s of [-1, 1]) for (let i = 0; i < 24; i++) { const w = i / 24 * 6.283; b.kugel(16 + s * 5.4 + Math.cos(w) * 3.4, 24 + Math.sin(w) * 3.6, 1.1, 1.1, [196, 52, 44]); } },
  [D.EIMER]: eimer(null), [D.WASSEREIMER]: eimer([64, 132, 186]), [D.MILCHEIMER]: eimer([250, 248, 240]),
  [D.HONIG]: b => { b.flaeche([[8, 11], [24, 11], [26, 15], [26, 26], [23, 29], [9, 29], [6, 26], [6, 15]], [236, 164, 40], 0.24).flaeche([[8, 6], [24, 6], [24, 11], [8, 11]], [224, 212, 186], 0.2).flaeche([[9, 17], [23, 17], [23, 25], [9, 25]], [250, 240, 214], 0.1).kugel(16, 21, 3.4, 2.4, [236, 176, 52]).stab(15, 19.6, 15, 22.4, 0.5, 0.5, [58, 40, 28]).stab(17, 19.6, 17, 22.4, 0.5, 0.5, [58, 40, 28]).stab(8.4, 15, 8.4, 25, 0.6, 0.6, [255, 220, 130]); },
  [D.ZAUN]: zaunbild(false), [D.ZAUNTOR]: zaunbild(true),
};
// Bett mit Decke in der gewünschten Farbe; Saum quer über die Decke, nicht über Kissen und Holz
const bettbild = f => b => {
  const h = [146, 100, 58], hell = (f[0] * 0.3 + f[1] * 0.59 + f[2] * 0.11) / 255, d = hell > 0.85 ? [226, 224, 216] : f, saum = hell > 0.85 ? [168, 150, 122, 0.8] : hell > 0.62 ? [...f.map(c => c * 0.62), 0.8] : [226, 214, 184, 0.8];
  b.flaeche([[3, 20], [18, 28], [18, 30], [15.6, 30], [3, 23]], h).flaeche([[18, 28], [30, 14], [30, 21], [27.6, 23], [27.6, 19.6], [18, 30]], h, 0.2, 0.8).flaeche([[2.6, 17], [15, 6], [30, 11.6], [18, 25]], d, 0.16, 1.04).flaeche([[2.6, 17], [18, 25], [18, 28], [2.6, 20]], d.map(c => c * 0.78), 0.1).flaeche([[18, 25], [30, 11.6], [30, 15], [18, 28]], d.map(c => c * 0.65), 0.1).flaeche([[14, 7.4], [18, 4.6], [29.6, 8.6], [27, 13]], [250, 248, 242], 0.14);
  b.misch((x, y) => y > 9 && Math.abs(((x * 0.75 + y * 0.66) % 8) - 4) < 0.7 && b.hat(x, y) && y > 8 + (x - 14) * 0.44 && y < Math.min(19 + (x - 2.6) * 0.52, 27 - (x - 18) * 1.08) ? saum : 0);
};
D.FARBEN.forEach((f, i) => { BILDER[D.bettVon(i)] = bettbild(i === D.TUERKIS ? [44, 118, 126] : f[2]); });
// Farbstoff: ein Häufchen Pulver in einer Holzschale
function farbtopf(b, f) {
  b.kugel(16, 15, 9.6, 6.6, f).kugel(16, 10.4, 5.2, 4.4, f); b.kugel(16, 21.4, 12.4, 6.4, [146, 104, 66]); b.stab(4.4, 18.6, 27.6, 18.6, 1.6, 1.6, [176, 130, 86]);
  b.misch((x, y) => y < 17 && fleck(x, y, 5) > 0.86 ? f.map(v => Math.min(255, v * 1.18 + 14)) : 0);
}
D.TIERNAMEN.forEach((_, i) => {
  BILDER[D.EI_AB + i] = b => {
    const [f, m] = EIFARBEN[i]; b.kugel(16, 18.6, 9.6, 9.8, f).kugel(16, 13.6, 7.8, 10.4, f, 0, 0.86);
    b.misch((x, y) => { for (let j = 0; j < 7; j++) { const a = 8 + fleck(j, i, 1) * 17, c = 5 + (j / 7 + fleck(j, i, 2) * 0.12) * 23, r = 1.4 + fleck(j, i, 3) * 1.9; if (Math.hypot(x - a, (y - c) * 1.15) < r) { const l = 1.1 - (x + y - 30) * 0.018; return m.map(v => v * l); } } return 0; });
    b.kugel(12.2, 10.6, 1.5, 2.6, f.map(v => v * 0.35 + 165), 0.5, 0.1);
  };
});
function pixelbild(g, d) {
  const b = new Brett(); g.setTransform(1, 0, 0, 1, 0, 0);
  if (d.farbe !== undefined) { farbtopf(b, D.FARBEN[d.farbe][2]); b.zeichne(g); return; }
  if (d.werkzeug) { const { stufe, art } = d.werkzeug; if (art === D.SCHWERT) b.stab(5, 27, 12, 20, 1.7, 1.5, [104, 70, 44]).kugel(4.6, 27.4, 2.2, 2.2, STOFF[stufe].map(v => v * 0.9)); else stiel(b); const vorher = new Set(); for (let y = 0; y <= B; y++) for (let x = 0; x <= B; x++) if (b.hat(x, y)) vorher.add(y * 64 + x); WERKZEUGE[art](b, STOFF[stufe]); if (art === D.SCHWERT) b.stab(8, 16.6, 15.4, 24, 1.5, 1.5, STOFF[stufe].map(v => v * 0.8)); maserung(b, stufe, vorher); }
  else BILDER[d.id](b);
  b.zeichne(g);
}
let Q = 1, M = 1;                                   // Bildpunkte der Kacheln je 32stel, Vergrößerung der Symbole
function wuerfel(g, tafeln, k, x0, y0, hoch = 30) {
  const zeige = (kachel, a, b, c, d, e, f, dunkel) => {
    g.setTransform(a * M, b * M, c * M, d * M, (x0 + e) * M, (y0 + f) * M); g.drawImage(tafeln[kachel], 0, 0, T, T);
    if (dunkel) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(0,0,0,${dunkel})`; g.fillRect(0, 0, T, T); g.globalCompositeOperation = 'source-over'; }
    g.setTransform(M, 0, 0, M, 0, 0);
  };
  const s = 26 / T, h = 13 / T, v = hoch / T; y0 += (30 - hoch) / 2;
  zeige(k[0], s, h, -s, h, 32, 4, 0);
  zeige(k.length > 3 ? k[3] : k[2], s, h, 0, v, 6, 17, 0.18);
  zeige(k[2], s, -h, 0, v, 32, 30, 0.36);
}

// Treppe, Stufe, Falltür: Quader in derselben Schrägsicht wie die Würfel, von hinten nach vorn
function quaderbild(g, tafeln, k, teil) {
  const px = (x, y, z) => [32 + (x - z) / 16 * 26, 4 + (x + z) / 16 * 13 + (16 - y) / 16 * 30], h = teil.art === D.STUFE_ ? -3.5 : teil.art === D.KLAPPE ? -10 : 0;
  const zeige = (kachel, o, u, v, bu, bv, su, sv, dunkel) => {   // o Ecke, u und v Bildrichtungen je Bildpunkt, su und sv Ausschnitt der Kachel
    g.setTransform(u[0] * M, u[1] * M, v[0] * M, v[1] * M, o[0] * M, (o[1] + h) * M); g.drawImage(tafeln[kachel], su * Q, sv * Q, bu * Q, bv * Q, 0, 0, bu, bv); if (dunkel) { g.fillStyle = `rgba(0,0,0,${dunkel})`; g.fillRect(0, 0, bu, bv); } g.setTransform(M, 0, 0, M, 0, 0);
  };
  const s = 26 / T, q = 13 / T, w = 30 / T;
  for (const [x0, y0, z0, x1, y1, z1] of teil.art === D.MAUER ? MUSTERMAUER : quaderVon(D.zusatz(teil.stoff, teil.art, teil.art === D.TREPPE ? 1 : 0), () => -1)) {
    zeige(k[2], px(x0, y1, z1), [s, q], [0, w], (x1 - x0) * 2, (y1 - y0) * 2, x0 * 2, (16 - y1) * 2, 0.18);
    zeige(k[2], px(x1, y1, z1), [s, -q], [0, w], (z1 - z0) * 2, (y1 - y0) * 2, (16 - z1) * 2, (16 - y1) * 2, 0.36);
    zeige(k[0], px(x0, y1, z0), [s, q], [-s, q], (x1 - x0) * 2, (z1 - z0) * 2, x0 * 2, z0 * 2, 0);
  }
}

// fein: Kacheln mit 64 Bildpunkten Kantenlänge aus dem modernen Texturpaket, Symbole in doppelter Größe
export function baueSymbole(kacheln, fein = false) {
  Q = M = fein ? 2 : 1; F = fein ? 4 : 1; const K = T * Q, G2 = G * M;
  const tafeln = D.KACHELN.map((_, i) => { const c = document.createElement('canvas'); c.width = c.height = K; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(kacheln.slice(i * K * K * 4, (i + 1) * K * K * 4)), K), 0, 0); return c; });
  const alle = D.REIHE, c = document.createElement('canvas'); c.width = SPALTEN * G2; c.height = Math.ceil(alle.length / SPALTEN) * G2;
  const lage = [], schicht = [], bilder = new Uint8Array(alle.length * K * K * 4), mini = document.createElement('canvas'); mini.width = mini.height = K; const mg = mini.getContext('2d', { willReadFrequently: true });
  const klein = document.createElement('canvas'); klein.width = klein.height = G2; const g = klein.getContext('2d'), z = c.getContext('2d');
  alle.forEach((d, i) => {
    g.setTransform(M, 0, 0, M, 0, 0); g.clearRect(0, 0, G, G); g.imageSmoothingEnabled = fein; g.imageSmoothingQuality = 'high';
    if (d.bau && d.bau.art === D.TUER) { const n = D.HOELZER[d.bau.stoff]; g.drawImage(tafeln[D.KACHEL[`tuer_${n}_oben`]], 17, 2, 30, 30); g.drawImage(tafeln[D.KACHEL[`tuer_${n}_unten`]], 17, 32, 30, 30); }
    else if (d.bau && d.bau.art === D.SCHEIBE) { const k = D.BLOECKE[d.id].k; g.drawImage(tafeln[k[2]], 7, 4, 50, 56); }
    else if (d.bau && d.bau.art === D.LEITER) {
      const t = tafeln[D.BLOECKE[d.id].k[2]], st = (sx, sy, b, h, x, y, w, l, a) => { g.drawImage(t, sx * Q, sy * Q, b * Q, h * Q, x, y, w, l); g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(x + w - 2, y, 2, l); g.fillRect(x, y + l - 2, w, 2); g.fillStyle = 'rgba(255,240,210,.22)'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, l); };
      for (let j = 0; j < 4; j++) st(4, j * 8, 24, 4, 14, 8 + j * 14, 36, 7, 0.3); st(0, 0, 5, 32, 10, 2, 9, 60, 0.35); st(16, 0, 5, 32, 45, 2, 9, 60, 0.35);
    }
    else if (d.bau) { if (d.bau.art === D.GANZ) wuerfel(g, tafeln, D.BLOECKE[d.id].k, 0, 0); else quaderbild(g, tafeln, D.BLOECKE[d.id].k, d.bau); }
    else if (d.setzt) g.drawImage(tafeln[D.BYTEKACHEL[d.setzt]], 4, 4, 56, 56);
    else if (d.id === D.FACKEL) { g.drawImage(tafeln[D.KACHEL.fackel], 14 * Q, 12 * Q, 4 * Q, 20 * Q, 26, 10, 12, 46); }
    else if (D.FORM[d.id] >= D.F_KREUZ && D.FORM[d.id] !== D.F_TEPPICH && D.FORM[d.id] !== D.F_QUADER && D.FORM[d.id] < D.F_FELD && D.BLOECKE[d.id]) { const k = D.BLOECKE[d.id].k; if (D.HOCH[d.id]) { g.drawImage(tafeln[k[0]], 16, 0, 32, 32); g.drawImage(tafeln[k[2]], 16, 32, 32, 32); } else g.drawImage(tafeln[k[2]], 4, 4, 56, 56); }
    else if (D.BLOECKE[d.id] && D.FORM[d.id] === D.F_TEPPICH) wuerfel(g, tafeln, D.BLOECKE[d.id].k, 0, 0, 4);
    else if (D.BLOECKE[d.id] && !BILDER[d.id]) wuerfel(g, tafeln, D.BLOECKE[d.id].k, 0, 0);
    else pixelbild(g, d);
    mg.clearRect(0, 0, K, K); mg.imageSmoothingEnabled = fein || (!!D.BLOECKE[d.id] && !BILDER[d.id]); mg.drawImage(klein, 0, 0, K, K); bilder.set(mg.getImageData(0, 0, K, K).data, i * K * K * 4); schicht[d.id] = i;
    z.drawImage(klein, i % SPALTEN * G2, Math.floor(i / SPALTEN) * G2);
    lage[d.id] = `${i % SPALTEN / (SPALTEN - 1) * 100}% ${Math.floor(i / SPALTEN) / (c.height / G2 - 1) * 100}%`;
  });
  const e = document.documentElement; let adresse = '', dran = false; const setze = () => { if (adresse && dran) { e.style.setProperty('--symbole', `url(${adresse})`); e.classList.toggle('fein', fein); } };
  c.toBlob(b => { adresse = URL.createObjectURL(b); setze(); });   // als Adresse, denn CSS-Variablen fassen höchstens 2 MB Text
  e.style.setProperty('--symbolmass', `${SPALTEN * 100}% ${c.height / G2 * 100}%`); F = 1;
  const zeige = an => { dran = an !== false; setze(); };           // diese Symbole in der Oberfläche verwenden
  return { zeige, lage, schicht, bilder, mass: K, zahl: alle.length };
}
