// Alle Texturen entstehen hier per Code, 32x32 Pixel je Kachel.
import { KACHELN, BUESCHEL } from './daten.js';
import { naturMaler, bueschel } from './naturtexturen.js';

export const T = 32;

function zufallsgeber(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = s + 0x6d2b79f5 >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

class Kachel {
  constructor(seed) { this.d = new Uint8ClampedArray(T * T * 4); this.r = zufallsgeber(seed); }
  px(x, y, c, a = 255) { const i = ((y & 31) * T + (x & 31)) * 4, d = this.d; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; }
  hell(x, y, f) { const i = ((y & 31) * T + (x & 31)) * 4, d = this.d; d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; }
  misch(x, y, c, t) { const i = ((y & 31) * T + (x & 31)) * 4, d = this.d; for (let k = 0; k < 3; k++) d[i + k] += (c[k] - d[i + k]) * t; }
  alle(f) { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) f(x, y); return this; }
  // nahtloses Wertrauschen, z Zellen je Kachel
  rausch(z) {
    const g = []; for (let i = 0; i < z * z; i++) g.push(this.r());
    return (x, y) => {
      const fx = x / T * z, fy = y / T * z, x0 = Math.floor(fx), y0 = Math.floor(fy); let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const q = (a, b) => g[(b % z + z) % z * z + (a % z + z) % z];
      return (q(x0, y0) * (1 - u) + q(x0 + 1, y0) * u) * (1 - v) + (q(x0, y0 + 1) * (1 - u) + q(x0 + 1, y0 + 1) * u) * v;
    };
  }
  // Grundfläche: Farbe mit Rauschen in Stufen, wirkt wie gemalte Pixel
  grund(farben, zellen = 8, korn = 0.35) {
    const n = this.rausch(zellen), m = this.rausch(zellen * 2);
    return this.alle((x, y) => {
      const v = n(x, y) * 0.55 + m(x, y) * 0.45 + (this.r() - 0.5) * korn;
      const i = Math.max(0, Math.min(farben.length - 1, Math.floor((v - 0.2) / 0.6 * farben.length)));
      this.px(x, y, farben[i]);
    });
  }
}

const F = {
  erde: [[92, 66, 43], [107, 78, 52], [121, 90, 61], [135, 102, 71]],
  gras: [[74, 112, 45], [86, 127, 52], [98, 141, 60], [112, 155, 70]],
  stein: [[112, 114, 116], [122, 124, 126], [131, 133, 134], [141, 142, 143]],
};

function steine(k, farben, fuge, anzahl, kante) {   // unregelmäßige Steine (Voronoi), nahtlos
  const p = []; for (let i = 0; i < anzahl; i++) p.push([k.r() * T, k.r() * T, farben[Math.floor(k.r() * farben.length)]]);
  k.alle((x, y) => {
    let a = 1e9, b = 1e9, n = null, nx = 0, ny = 0;
    for (const q of p) {
      let dx = x + 0.5 - q[0], dy = y + 0.5 - q[1];
      dx -= Math.round(dx / T) * T; dy -= Math.round(dy / T) * T;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < a) { b = a; a = d; n = q; nx = dx; ny = dy; } else if (d < b) b = d;
    }
    if (b - a < kante) { k.px(x, y, fuge); k.hell(x, y, 0.9 + k.r() * 0.2); return; }
    k.px(x, y, n[2]);
    k.hell(x, y, 1 + (-nx - ny) * 0.018 + (k.r() - 0.5) * 0.08);
  });
}
function ziegel(k, farben, fuge, h, b) {
  k.alle((x, y) => {
    const r = Math.floor(y / h), v = r % 2 ? b / 2 : 0, xx = (x + v) % T, s = Math.floor(xx / b), ix = xx - s * b, iy = y - r * h;
    if (iy === h - 1 || ix === b - 1) { k.px(x, y, fuge); k.hell(x, y, 0.94 + k.r() * 0.12); return; }
    k.px(x, y, farben[(r * 7 + s * 3 + r * s) % farben.length]);
    k.hell(x, y, (iy === 0 || ix === 0 ? 1.1 : iy === h - 2 || ix === b - 2 ? 0.88 : 1) * (0.95 + k.r() * 0.1));
  });
}
function bretter(k, farben, fuge) {
  const n = k.rausch(8);
  k.alle((x, y) => {
    const r = y >> 3, iy = y & 7, stoss = (r * 13 + 5) % 32;
    const w = Math.sin(y * 1.9 + n(x, y) * 5 + r * 2) * 0.5 + 0.5;
    k.px(x, y, farben[Math.min(farben.length - 1, Math.floor(w * farben.length))]);
    k.hell(x, y, 0.94 + (r * 5 % 4) * 0.035 + (k.r() - 0.5) * 0.06);
    if (iy === 7) k.px(x, y, fuge); else if (iy === 0) k.hell(x, y, 1.08);
    if (x === stoss && iy < 7) k.px(x, y, fuge);
    if ((x === ((stoss + 2) & 31) || x === ((stoss + 30) & 31)) && iy === 3) k.hell(x, y, 0.6);
  });
}
function rinde(k, farben, tiefe) {
  const spalten = []; for (let x = 0; x < T; x++) spalten.push(k.r());
  const n = k.rausch(6);
  k.alle((x, y) => {
    const v = spalten[(x + Math.round(n(x, y) * 3)) & 31];
    k.px(x, y, farben[Math.floor(v * farben.length)]);
    k.hell(x, y, 0.92 + k.r() * 0.16);
    if (v < tiefe && k.r() < 0.85) k.hell(x, y, 0.68);
  });
}
function schnitt(k, holz, ring, rindenfarbe) {
  const n = k.rausch(5);
  k.alle((x, y) => {
    const dx = x - 15.5, dy = y - 15.5, q = Math.max(Math.abs(dx), Math.abs(dy)), d = Math.sqrt(dx * dx + dy * dy) * 0.55 + q * 0.45 + n(x, y) * 1.8;
    if (q > 13.6) { k.px(x, y, rindenfarbe); k.hell(x, y, 0.85 + k.r() * 0.3); return; }
    k.px(x, y, Math.floor(d) % 3 === 0 ? ring : holz); k.hell(x, y, 0.95 + k.r() * 0.1);
  });
}
function laub(k, farben, loch, dichte) {
  k.alle((x, y) => { k.px(x, y, loch); k.hell(x, y, 0.8 + k.r() * 0.4); });
  for (let i = 0; i < dichte; i++) {
    const x = Math.floor(k.r() * T), y = Math.floor(k.r() * T), c = farben[Math.floor(Math.min(0.999, i / dichte * 0.7 + k.r() * 0.3) * farben.length)], g = k.r() < 0.5;
    k.px(x, y, c); k.px(x + 1, y, c); k.px(x, y + 1, c); if (g) k.px(x + 1, y + 1, c); else k.px(x - 1, y, c);
    k.hell(x, y, 1.14); k.hell(x + 1, y + 1, 0.86);
  }
}
function erz(k, farben, glanz) {
  k.grund(F.stein, 6, 0.3);
  const orte = [[7, 7], [22, 5], [15, 15], [5, 22], [25, 20], [15, 27]];
  for (const [ox, oy] of orte) {
    const cx = ox + Math.floor(k.r() * 3) - 1, cy = oy + Math.floor(k.r() * 3) - 1, r = 2.1 + k.r() * 1.3;
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
      const d = Math.abs(x) * 0.8 + Math.abs(y) * 0.8 + k.r() * 0.9;
      if (d < r) k.px(cx + x, cy + y, farben[Math.max(0, Math.min(farben.length - 1, Math.floor((x + y + 4) / 8 * farben.length)))]);
      else if (d < r + 1.1) k.hell(cx + x, cy + y, 0.72);
    }
    k.px(cx - 1, cy - 1, glanz);
  }
}
function metall(k, farben) {
  const n = k.rausch(3);
  k.alle((x, y) => {
    const rand = x === 0 || y === 0 ? 1.16 : x === 31 || y === 31 ? 0.68 : (x === 1 || y === 1) ? 1.08 : (x === 30 || y === 30) ? 0.8 : 1;
    const v = n(x, y) * 0.5 + ((x + y) % 32) / 64;
    k.px(x, y, farben[Math.min(farben.length - 1, Math.floor(v * farben.length))]);
    k.hell(x, y, rand * (0.98 + k.r() * 0.04));
    const nx = Math.min(x, 31 - x), ny = Math.min(y, 31 - y);
    if (nx >= 4 && nx <= 5 && ny >= 4 && ny <= 5) k.hell(x, y, nx === 4 && ny === 4 ? 1.2 : 0.75);
  });
}
const HOLZ = { eiche: [[143, 106, 64], [158, 119, 74], [171, 131, 84]], birke: [[199, 176, 130], [211, 189, 143], [221, 200, 156]], tanne: [[104, 72, 45], [117, 83, 53], [129, 93, 61]] };

const MALER = {
  gras_oben: k => { k.grund(F.gras, 8, 0.75); for (let i = 0; i < 60; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0; k.px(x, y, [124, 167, 78]); k.hell(x, y + 1, 0.86); } },
  gras_seite: k => {
    k.grund(F.erde, 8, 0.6);
    for (let x = 0; x < T; x++) {
      const h = 6 + Math.floor(k.r() * 4 + 1.6 * Math.sin(x * 0.9));
      for (let y = 0; y < h; y++) { k.px(x, y, F.gras[Math.min(3, Math.floor(k.r() * 2.6 + (y < 2 ? 1.3 : 0)))]); }
      k.hell(x, h, 0.72);
    }
  },
  erde: k => { k.grund(F.erde, 8, 0.6); for (let i = 0; i < 9; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0; k.px(x, y, [150, 128, 104]); k.px(x + 1, y, [138, 116, 92]); k.hell(x, y + 1, 0.8); } },
  stein: k => { k.grund(F.stein, 5, 0.28); for (let i = 0; i < 7; i++) { let x = k.r() * 32 | 0, y = k.r() * 32 | 0; for (let j = 0; j < 7; j++) { k.hell(x, y, 0.84); k.hell(x, y + 1, 1.05); x++; if (k.r() < 0.35) y += k.r() < 0.5 ? 1 : -1; } } },
  sand: k => { k.grund([[208, 189, 138], [216, 198, 147], [223, 206, 156], [230, 214, 166]], 6, 0.7); },
  kies: k => steine(k, [[126, 122, 118], [146, 141, 134], [110, 107, 106], [158, 148, 136], [134, 124, 116]], [84, 80, 77], 44, 0.8),
  lehm: k => { k.grund([[150, 126, 112], [160, 136, 121], [168, 145, 129]], 4, 0.18); k.alle((x, y) => { if ((y + Math.round(Math.sin(x * 0.4))) % 9 === 0) k.hell(x, y, 0.94); }); },
  schnee: k => k.grund([[226, 234, 242], [236, 242, 247], [243, 247, 250], [249, 251, 253]], 5, 0.4),
  eis: k => {                                        // undurchsichtig wie das Packeis, nur heller
    k.grund([[172, 206, 234], [182, 214, 240], [192, 221, 245]], 4, 0.25);
    for (let i = 0; i < 5; i++) { let x = k.r() * 32, y = k.r() * 32; const w = k.r() * 6.28; for (let j = 0; j < 14; j++) { k.px(x | 0, y | 0, [222, 238, 251]); k.hell((x | 0) + 1, (y | 0) + 1, 0.95); x += Math.cos(w) + (k.r() - 0.5) * 0.7; y += Math.sin(w) + (k.r() - 0.5) * 0.7; } }
  },
  wasser: k => { const n = k.rausch(4), m = k.rausch(8); k.alle((x, y) => { const v = n(x, y) * 0.6 + m(x, y) * 0.4, w = Math.abs(v - 0.5) < 0.035 ? 26 : 0; k.px(x, y, [42 + v * 24 + w, 98 + v * 30 + w, 140 + v * 34 + w], 172); }); },
  kernfels: k => { steine(k, [[44, 42, 48], [58, 55, 62], [35, 33, 39], [70, 66, 74]], [22, 21, 26], 20, 1.2); },
  eiche_rinde: k => rinde(k, [[86, 66, 45], [99, 77, 53], [112, 88, 62], [104, 82, 58]], 0.3),
  birke_rinde: k => {
    const n = k.rausch(4);
    k.alle((x, y) => { const v = n(x, y); k.px(x, y, [214 + v * 24, 210 + v * 24, 200 + v * 24]); k.hell(x, y, 0.96 + k.r() * 0.06); });
    for (let i = 0; i < 15; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0, l = 3 + k.r() * 7 | 0; for (let j = 0; j < l; j++) { k.px(x + j, y, [52, 48, 46]); if (j > 0 && j < l - 1 && k.r() < 0.6) k.px(x + j, y + 1, [92, 87, 82]); } }
  },
  tanne_rinde: k => { rinde(k, [[74, 51, 36], [86, 60, 43], [97, 69, 50]], 0.35); for (let i = 0; i < 26; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0; k.hell(x, y, 0.7); k.hell(x + 1, y, 0.7); k.hell(x + 2, y, 0.75); } },
  eiche_schnitt: k => schnitt(k, [176, 138, 90], [150, 114, 71], [94, 73, 50]),
  birke_schnitt: k => schnitt(k, [218, 198, 156], [196, 174, 130], [216, 212, 202]),
  tanne_schnitt: k => schnitt(k, [147, 107, 70], [121, 85, 54], [82, 57, 41]),
  eiche_laub: k => laub(k, [[44, 82, 30], [56, 98, 37], [68, 113, 44], [82, 128, 52]], [27, 52, 20], 215),
  birke_laub: k => laub(k, [[88, 126, 48], [103, 142, 56], [119, 157, 65], [136, 171, 76]], [58, 88, 32], 215),
  fichte_rinde: k => { rinde(k, [[104, 78, 60], [120, 90, 70], [136, 104, 82]], 0.3); for (let i = 0; i < 34; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0; k.px(x, y, [150, 116, 94]); k.px(x + 1, y, [142, 108, 86]); k.hell(x, y + 1, 0.76); k.hell(x + 1, y + 1, 0.76); } },
  fichte_schnitt: k => schnitt(k, [212, 178, 128], [184, 148, 100], [112, 84, 64]),
  fichte_nadeln: k => { MALER.tanne_nadeln(k); k.alle((x, y) => { const i = ((y & 31) * T + (x & 31)) * 4, d = k.d; if (d[i + 3] === 0) return; const l = (d[i] + d[i + 1] + d[i + 2]) / 3; d[i] = l * 0.72; d[i + 1] = l * 1.42 + 6; d[i + 2] = l * 0.98; }); },
  fichte_bretter: k => bretter(k, [[188, 152, 104], [200, 164, 116], [212, 178, 130]], [138, 104, 66]),
  tanne_nadeln: k => {
    k.alle((x, y) => { k.px(x, y, [20, 44, 32]); k.hell(x, y, 0.85 + k.r() * 0.3); });
    const f = [[30, 63, 43], [38, 76, 52], [47, 90, 61], [58, 103, 70]];
    for (let i = 0; i < 150; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0, c = f[Math.floor(Math.min(0.99, i / 150 * 0.7 + k.r() * 0.3) * 4)], s = k.r() < 0.5 ? 1 : -1, l = 2 + k.r() * 3 | 0; for (let j = 0; j < l; j++) k.px(x + j * s, y + j, c); }
  },
  eiche_bretter: k => bretter(k, HOLZ.eiche, [96, 69, 40]),
  birke_bretter: k => bretter(k, HOLZ.birke, [152, 129, 88]),
  tanne_bretter: k => bretter(k, HOLZ.tanne, [66, 44, 27]),
  kohleerz: k => erz(k, [[52, 51, 54], [38, 37, 40], [27, 26, 29]], [88, 87, 92]),
  kupfererz: k => erz(k, [[222, 138, 92], [198, 110, 66], [112, 152, 124]], [246, 186, 146]),
  eisenerz: k => erz(k, [[218, 186, 160], [196, 158, 130], [168, 128, 102]], [240, 218, 200]),
  golderz: k => erz(k, [[250, 214, 92], [234, 186, 56], [200, 148, 38]], [255, 244, 176]),
  kristallerz: k => erz(k, [[214, 168, 250], [168, 112, 228], [122, 74, 186]], [250, 236, 255]),
  bruchstein: k => steine(k, [[128, 129, 130], [114, 115, 117], [142, 142, 141], [120, 118, 116]], [72, 72, 75], 13, 1.5),
  steinziegel: k => ziegel(k, [[130, 132, 133], [122, 124, 126], [138, 139, 139]], [88, 89, 91], 8, 16),
  lehmziegel: k => ziegel(k, [[164, 86, 66], [152, 77, 59], [174, 96, 74], [158, 88, 70]], [188, 172, 154], 8, 16),
  sandstein: k => { k.grund([[204, 183, 131], [212, 192, 140], [219, 200, 149]], 6, 0.35); k.alle((x, y) => { if (y === 7 || y === 21) k.hell(x, y, 0.8); if (y === 8 || y === 22 || y === 0) k.hell(x, y, 1.06); if (y > 8 && y < 21 && (y + Math.round(Math.sin(x * 0.35) * 1.4)) % 5 === 0) k.hell(x, y, 0.91); if (y === 31) k.hell(x, y, 0.8); }); },
  sandstein_oben: k => { k.grund([[210, 190, 138], [217, 198, 146], [223, 205, 154]], 6, 0.35); k.alle((x, y) => { const q = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5)); if (q > 14.9) k.hell(x, y, 0.86); }); },
  glas: k => k.alle((x, y) => {
    const q = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5));
    if (q > 14.6) k.px(x, y, [196, 220, 224], 235); else if (q > 13.6) k.px(x, y, [156, 188, 196], 150);
    else { const s = x + y, st = (s >= 17 && s <= 19 && x > 4 && x < 14) || (s >= 22 && s <= 22 && x > 5 && x < 16) || (s >= 44 && s <= 45 && x > 18 && x < 27); k.px(x, y, st ? [236, 247, 250] : [190, 218, 226], st ? 150 : 26); }
  }),
  kupferblock: k => metall(k, [[186, 104, 68], [200, 117, 78], [212, 131, 90], [224, 147, 105]]),
  eisenblock: k => metall(k, [[198, 200, 203], [208, 210, 212], [218, 219, 221], [228, 229, 230]]),
  goldblock: k => metall(k, [[226, 178, 52], [236, 192, 66], [244, 206, 84], [250, 220, 108]]),
  werkbank_oben: k => {
    MALER.eiche_bretter(k);
    k.alle((x, y) => { const q = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5)); if (q > 13) { k.px(x, y, [98, 68, 41]); k.hell(x, y, 0.9 + k.r() * 0.2); } else if (q > 12) k.hell(x, y, 0.7); });
    for (let i = 5; i < 27; i++) if (i % 2) { k.hell(i, 8, 0.55); if (i % 4 === 1) k.hell(i, 9, 0.55); }           // Maßkerben
    for (let i = 0; i < 9; i++) { k.px(9 + i, 23 - i, [122, 88, 54]); k.px(10 + i, 23 - i, [86, 60, 36]); }          // Hammerstiel
    for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x - y) < 4 && Math.abs(x + y) < 3) k.px(19 + x, 14 + y, x + y < 0 ? [168, 172, 176] : [128, 132, 137]);
  },
  werkbank_seite: k => {
    MALER.eiche_bretter(k);
    k.alle((x, y) => { if (y < 5) { k.px(x, y, [98, 68, 41]); k.hell(x, y, 0.9 + k.r() * 0.2); } if (y === 5) k.hell(x, y, 0.6); if (x < 4 || x > 27) { k.px(x, y, [110, 78, 48]); k.hell(x, y, (x === 3 || x === 31 ? 0.75 : 1) * (0.92 + k.r() * 0.16)); } });
    for (let y = 10; y < 25; y++) { k.px(10, y, [104, 74, 45]); k.px(11, y, [126, 92, 58]); }                                // Hammer
    for (let y = 9; y < 13; y++) for (let x = 7; x < 15; x++) k.px(x, y, y < 10 ? [178, 181, 184] : [138, 142, 146]);
    for (let y = 10; y < 25; y++) { const w = 2 + (y - 10) * 0.28; for (let x = 0; x < w; x++) k.px(19 + x, y, x + 1 >= w ? [110, 114, 119] : [172, 176, 180]); } // Säge
    for (let y = 21; y < 27; y++) for (let x = 18; x < 25; x++) if (y === 21 || y === 26 || x === 18 || x === 24) k.px(x, y, [92, 60, 34]);
  },
  ofen_seite: k => { ziegel(k, [[118, 117, 118], [110, 109, 111], [126, 125, 125]], [74, 73, 76], 11, 16); k.alle((x, y) => { if (y > 30) k.hell(x, y, 0.8); }); },
  ofen_oben: k => { MALER.ofen_seite(k); k.alle((x, y) => { const d = Math.hypot(x - 15.5, y - 15.5); if (d < 7) { k.px(x, y, [40, 37, 38]); k.hell(x, y, 0.8 + k.r() * 0.4); } else if (d < 9) { k.px(x, y, [98, 96, 98]); k.hell(x, y, 0.9 + k.r() * 0.2); } }); },
  ofen_vorn: k => {
    MALER.ofen_seite(k);
    k.alle((x, y) => {
      const dx = Math.abs(x - 15.5), oben = 12 + dx * dx * 0.045;
      if (dx < 10.5 && y > oben - 2 && y < 29) { k.px(x, y, [92, 90, 92]); k.hell(x, y, 0.9 + k.r() * 0.2); }
      if (dx < 8.5 && y > oben && y < 27) {
        const g = Math.max(0, (y - 19) / 8) * (1 - dx / 11) + (k.r() - 0.5) * 0.25;
        k.px(x, y, g > 0.55 ? [236, 152, 58] : g > 0.35 ? [190, 86, 36] : g > 0.2 ? [104, 48, 30] : [34, 29, 30]);
      }
      if (y > 3 && y < 8 && dx < 8 && dx % 4 < 2) k.px(x, y, [42, 39, 41]);
    });
  },
  truhe_seite: k => {
    bretter(k, [[130, 86, 48], [143, 97, 56], [155, 108, 65]], [82, 52, 28]);
    k.alle((x, y) => { const q = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5)); if (q > 13) { k.px(x, y, [92, 60, 34]); k.hell(x, y, (q > 14.9 ? 0.8 : 1.05) * (0.92 + k.r() * 0.16)); } if (y === 11) k.px(x, y, [54, 34, 20]); if (y === 12) k.hell(x, y, 0.8); });
    for (const x0 of [6, 23]) for (let y = 0; y < 32; y++) for (let x = 0; x < 3; x++) { k.px(x0 + x, y, x === 0 ? [122, 126, 130] : [98, 102, 106]); if (y % 8 === 3 && x === 1) k.px(x0 + x, y, [168, 172, 176]); }
  },
  truhe_vorn: k => { MALER.truhe_seite(k); for (let y = 8; y < 18; y++) for (let x = 12; x < 20; x++) { const r = y === 8 || x === 12 ? 1.15 : y === 17 || x === 19 ? 0.7 : 1; k.px(x, y, [204, 164, 74]); k.hell(x, y, r); } for (let y = 11; y < 15; y++) k.px(15, y, [48, 36, 20]), k.px(16, y, [48, 36, 20]); },
  truhe_oben: k => { bretter(k, [[130, 86, 48], [143, 97, 56], [155, 108, 65]], [82, 52, 28]); k.alle((x, y) => { const q = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5)); if (q > 13) { k.px(x, y, [92, 60, 34]); k.hell(x, y, 0.92 + k.r() * 0.16); } if ((x >= 6 && x <= 8) || (x >= 23 && x <= 25)) k.px(x, y, x === 6 || x === 23 ? [122, 126, 130] : [98, 102, 106]); }); },
  ...Object.fromEntries(['truhe_vorn_l', 'truhe_vorn_r', 'truhe_wand_l', 'truhe_wand_r'].map(n => [n, k => {   // Hälften der Doppeltruhe: _l ist rechts offen, _r links
    const rechts = n.endsWith('_l'), rand = x => rechts ? x : 31 - x;
    bretter(k, [[130, 86, 48], [143, 97, 56], [155, 108, 65]], [82, 52, 28]);
    k.alle((x, y) => { const q = Math.max(15.5 - rand(x), Math.abs(y - 15.5)); if (q > 13) { k.px(x, y, [92, 60, 34]); k.hell(x, y, (q > 14.9 ? 0.8 : 1.05) * (0.92 + k.r() * 0.16)); } if (y === 11) k.px(x, y, [54, 34, 20]); if (y === 12) k.hell(x, y, 0.8); });
    for (let y = 0; y < 32; y++) for (let x = 0; x < 3; x++) { const xx = rand(8 + x); k.px(xx, y, x === 0 ? [122, 126, 130] : [98, 102, 106]); if (y % 8 === 3 && x === 1) k.px(xx, y, [168, 172, 176]); }
    if (n.includes('vorn')) for (let y = 8; y < 18; y++) for (let j = 0; j < 4; j++) { const xx = rand(31 - j); k.px(xx, y, [204, 164, 74]); k.hell(xx, y, y === 8 ? 1.15 : y === 17 || j === 3 ? 0.7 : 1); if (j === 0 && y > 10 && y < 15) k.px(xx, y, [48, 36, 20]); }
  }])),
  ...Object.fromEntries([0, 1, 2, 3].map(o => ['truhe_halb' + o, k => {   // Deckel, offen nach +x, -z, -x, +z
    bretter(k, [[130, 86, 48], [143, 97, 56], [155, 108, 65]], [82, 52, 28]);
    k.alle((x, y) => { const d = [31 - x, y, x, 31 - y], q = 15.5 - Math.min(...d.filter((_, i) => i !== o)), l = 31 - d[o]; if (q > 13) { k.px(x, y, [92, 60, 34]); k.hell(x, y, 0.92 + k.r() * 0.16); } if (l >= 8 && l <= 10) k.px(x, y, l === 8 ? [122, 126, 130] : [98, 102, 106]); });
  }])),
  // Fackel: genutzt wird der Streifen in der Mitte (4 breit, 20 hoch)
  fackel: k => k.alle((x, y) => { if (y < 18) k.px(x, y, y < 14 ? [255, 236, 150] : y < 16 ? [255, 196, 84] : [214, 116, 40]); else { k.px(x, y, x & 1 ? [122, 86, 52] : [142, 103, 64]); k.hell(x, y, 0.86 + k.r() * 0.28); } }),

  granit: k => { k.grund([[136, 92, 76], [150, 104, 86], [162, 116, 97], [172, 128, 108]], 9, 0.6); koerner(k, [[190, 152, 134], [112, 76, 66], [204, 172, 156]], 70); },
  diorit: k => { k.grund([[176, 176, 175], [190, 190, 189], [203, 203, 202], [214, 214, 213]], 9, 0.5); koerner(k, [[118, 119, 121], [140, 141, 143], [232, 232, 231]], 85); },
  andesit: k => { k.grund([[118, 121, 116], [127, 130, 125], [136, 139, 133]], 6, 0.4); koerner(k, [[158, 161, 155], [98, 101, 98]], 60); },
  tiefenschiefer: k => {                             // dunkle, liegende Lagen
    const n = k.rausch(4);
    k.alle((x, y) => { const v = Math.sin((y + n(x, y) * 7) * 1.25) * 0.5 + 0.5; k.px(x, y, [[62, 63, 70], [72, 73, 80], [82, 83, 90]][Math.min(2, v * 3 | 0)]); k.hell(x, y, 0.93 + k.r() * 0.14); });
    for (let i = 0; i < 12; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0, l = 4 + k.r() * 8 | 0; for (let j = 0; j < l; j++) k.hell(x + j, y, 0.7); }
  },
  tuffstein: k => { k.grund([[96, 100, 90], [106, 110, 99], [116, 120, 108], [126, 129, 116]], 7, 0.8); for (let i = 0; i < 26; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0; k.px(x, y, [72, 75, 68]); k.px(x + 1, y, [80, 83, 75]); k.hell(x, y + 1, 1.12); } },
  kalzit: k => {
    k.grund([[222, 224, 220], [230, 232, 228], [238, 239, 236]], 5, 0.35);
    for (let i = 0; i < 8; i++) { let x = k.r() * 32, y = k.r() * 32; const l = 6 + k.r() * 9; for (let j = 0; j < l; j++) { k.px(x | 0, y | 0, [200, 205, 203]); k.hell(x | 0, (y | 0) + 1, 1.04); x += 0.8; y += 0.5 + (k.r() - 0.5) * 1.3; } }
  },
  basalt_oben: k => steine(k, [[84, 85, 92], [74, 75, 82], [94, 95, 101]], [46, 46, 52], 9, 1.3),
  basalt_seite: k => {                               // stehende Säulen
    const breite = [6, 5, 7, 6, 8]; let x0 = 0;
    breite.forEach((b, i) => { for (let x = x0; x < x0 + b; x++) for (let y = 0; y < T; y++) { const q = x - x0; k.px(x, y, q === b - 1 ? [44, 44, 50] : [[80, 81, 88], [72, 73, 80], [88, 89, 95]][i % 3]); k.hell(x, y, (q === 0 ? 1.18 : q === b - 2 ? 0.86 : 1) * (0.92 + k.r() * 0.16)); } const y = 3 + i * 11 % 27; for (let x = x0; x < x0 + b - 1; x++) k.hell(x, y, 0.62); x0 += b; });
  },
  moos: k => { k.grund([[70, 92, 34], [82, 106, 40], [94, 120, 47], [106, 133, 56]], 10, 0.9); for (let i = 0; i < 46; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0; k.px(x, y, [124, 150, 68]); k.px(x + 1, y, [116, 142, 62]); k.hell(x, y + 1, 0.74); k.hell(x + 1, y + 1, 0.74); } },
  podsol_oben: k => {                                // Nadelstreu
    k.grund([[82, 56, 30], [94, 65, 35], [106, 75, 41]], 8, 0.7);
    for (let i = 0; i < 80; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0, c = [[140, 100, 52], [122, 84, 42], [62, 42, 25]][k.r() * 3 | 0], s = k.r() < 0.5 ? 1 : -1, l = 2 + k.r() * 2 | 0; for (let j = 0; j < l; j++) k.px(x + j, y + (j >> 1) * s, c); }
  },
  podsol_seite: k => {
    k.grund(F.erde, 8, 0.6);
    for (let x = 0; x < T; x++) { const h = 4 + Math.floor(k.r() * 3 + 1.4 * Math.sin(x * 0.8)); for (let y = 0; y < h; y++) k.px(x, y, [[82, 56, 30], [100, 70, 38], [122, 86, 46]][k.r() * 3 | 0]); k.hell(x, h, 0.7); }
  },
  grobe_erde: k => { k.grund([[84, 61, 41], [100, 74, 50], [116, 87, 60]], 8, 0.9); for (let i = 0; i < 34; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0, c = [[146, 126, 104], [128, 108, 88], [160, 142, 120]][k.r() * 3 | 0]; k.px(x, y, c); k.px(x + 1, y, c); if (k.r() < 0.6) k.px(x, y + 1, c); k.hell(x + 1, y + 1, 0.62); } },
  schlamm: k => { k.grund([[54, 49, 50], [61, 56, 56], [69, 63, 62]], 4, 0.25); const n = k.rausch(4); k.alle((x, y) => { const v = Math.abs(n(x, y) - 0.5); if (v < 0.03) { k.px(x, y, [92, 88, 90]); k.hell(x, y, 0.95 + k.r() * 0.1); } }); },
  packeis: k => {
    k.grund([[142, 178, 222], [152, 187, 229], [163, 196, 235]], 4, 0.25);
    for (let i = 0; i < 7; i++) { let x = k.r() * 32, y = k.r() * 32; const w = k.r() * 6.28; for (let j = 0; j < 13; j++) { k.px(x | 0, y | 0, [204, 226, 247]); k.hell((x | 0) + 1, (y | 0) + 1, 0.93); x += Math.cos(w) + (k.r() - 0.5) * 0.6; y += Math.sin(w) + (k.r() - 0.5) * 0.6; } }
  },
  kuerbis_oben: k => {
    rippen(k, [[214, 126, 34], [226, 140, 42], [236, 154, 54]], 10);
    k.alle((x, y) => { const d = Math.hypot(x - 15.5, y - 15.5); if (d < 3.6) { k.px(x, y, d < 2 ? [126, 118, 58] : [92, 96, 44]); k.hell(x, y, 0.9 + k.r() * 0.2); } else if (d < 5) k.hell(x, y, 0.72); });
  },
  kuerbis_seite: k => laengs(k, [[206, 114, 28], [224, 134, 38], [238, 152, 52]], 8, 0.62),
  melone_oben: k => { rippen(k, [[88, 132, 42], [104, 150, 52], [122, 166, 62]], 14); k.alle((x, y) => { const d = Math.hypot(x - 15.5, y - 15.5); if (d < 2.4) k.px(x, y, [150, 134, 72]); }); },
  melone_seite: k => { const n = k.rausch(8); k.alle((x, y) => { const v = Math.sin((x + n(x, y) * 4) * Math.PI / 4); k.px(x, y, v > 0.35 ? [62, 104, 34] : v > -0.3 ? [98, 144, 48] : [136, 176, 70]); k.hell(x, y, 0.92 + k.r() * 0.16); }); },
  pilz_braun: k => { k.grund([[138, 104, 74], [148, 113, 82], [158, 123, 91]], 5, 0.35); flecken(k, [[176, 143, 110], [186, 154, 121]], 7, 1.6); },
  pilz_rot: k => { k.grund([[172, 40, 34], [186, 48, 40], [198, 58, 48]], 5, 0.3); flecken(k, [[226, 216, 204], [238, 230, 220]], 6, 2.3); },
  pilz_unten: k => k.alle((x, y) => { const d = Math.atan2(y - 15.5, x - 15.5) * 14 / Math.PI; k.px(x, y, Math.floor(d + 28) % 2 ? [206, 186, 152] : [184, 162, 128]); k.hell(x, y, 0.94 + k.r() * 0.12); }),
  pilz_stiel: k => { const sp = []; for (let x = 0; x < T; x++) sp.push(k.r()); k.alle((x, y) => { const v = sp[x]; k.px(x, y, [204 + v * 22, 198 + v * 22, 186 + v * 22]); k.hell(x, y, (v < 0.2 ? 0.88 : 1) * (0.95 + k.r() * 0.08)); }); },
};
function koerner(k, farben, anzahl) { for (let i = 0; i < anzahl; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0, c = farben[k.r() * farben.length | 0]; k.px(x, y, c); if (k.r() < 0.6) k.px(x + 1, y, c); if (k.r() < 0.4) k.px(x, y + 1, c); } }
function rippen(k, farben, zahl) { k.alle((x, y) => { const v = Math.cos(Math.atan2(y - 15.5, x - 15.5) * zahl); k.px(x, y, farben[Math.min(2, (v * 0.5 + 0.5) * 3 | 0)]); k.hell(x, y, (v < -0.8 ? 0.8 : 1) * (0.94 + k.r() * 0.12)); }); }
function laengs(k, farben, breite, furche) { k.alle((x, y) => { const q = x % breite, v = Math.sin((q + 0.5) / breite * Math.PI); k.px(x, y, farben[Math.min(2, v * 3 | 0)]); k.hell(x, y, (q === 0 ? furche : 1) * (y < 2 || y > 29 ? 0.88 : 1) * (0.94 + k.r() * 0.12)); }); }
function flecken(k, farben, anzahl, r) { for (let i = 0; i < anzahl; i++) { const x = (i * 13 + k.r() * 6) | 0, y = (i * 11 % 32 + k.r() * 6) | 0, rr = r + k.r() * 1.2, c = farben[i % farben.length]; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (Math.hypot(a, b) < rr) { k.px(x + a, y + b, c); k.hell(x + a, y + b, a + b > rr * 0.9 ? 0.9 : 1); } } }
// Bett: Decke, Kissen und Holzrahmen; Oberseite in vier Richtungen, bei 0 liegt das Kopfende oben im Bild
function decke(k, x, y, quer, laengs) { k.px(x, y, laengs % 10 < 2 ? [226, 214, 184] : [44, 112, 118]); k.hell(x, y, (quer % 6 === 0 ? 0.92 : 1) * (0.95 + k.r() * 0.08)); }
function rahmen(k, x, y) { k.px(x, y, [134, 92, 54]); k.hell(x, y, 0.88 + k.r() * 0.18); }
function laken(k, x, y) { k.px(x, y, [232, 228, 218]); k.hell(x, y, 0.96 + k.r() * 0.05); }
function bettOben(k, kopf, r) {
  k.alle((x, y) => {
    const q = r === 0 ? x : r === 1 ? 31 - y : r === 2 ? 31 - x : y, l = r === 0 ? y : r === 1 ? x : r === 2 ? 31 - y : 31 - x;
    if (q < 2 || q > 29 || (kopf ? l < 2 : l > 29)) { rahmen(k, x, y); return; }
    if (!kopf) { decke(k, x, y, q, l + 4); return; }
    if (l >= 18) { decke(k, x, y, q, l - 18 + 4); if (l === 18) k.hell(x, y, 0.8); return; }
    laken(k, x, y);
    if (q > 4 && q < 27 && l > 3 && l < 15) { k.px(x, y, [250, 248, 242]); const rand = q === 5 || q === 26 || l === 4 || l === 14; k.hell(x, y, rand ? 0.84 : 0.97 + 0.03 * Math.sin(q * 0.5)); }
  });
}
for (let r = 0; r < 4; r++) { MALER['bett_fuss' + r] = k => bettOben(k, false, r); MALER['bett_kopf' + r] = k => bettOben(k, true, r); }
MALER.bett_seite_fuss = k => k.alle((x, y) => { if (y < 24) decke(k, x, y, x, 5); else rahmen(k, x, y); if (y === 24) k.hell(x, y, 0.7); });
MALER.bett_seite_kopf = k => k.alle((x, y) => { if (y < 24) laken(k, x, y); else rahmen(k, x, y); if (y === 24) k.hell(x, y, 0.7); });
MALER.bett_ende = k => k.alle((x, y) => { rahmen(k, x, y); if (x % 8 === 0 || y === 14 || y === 15) k.hell(x, y, 0.76); });
// Abbau-Risse: ein einziges Netz aus feinen Brüchen wächst von der Mitte nach außen. Jede Stufe zeigt die Brüche
// der vorigen und einige mehr, dadurch wandert nichts und überdeckt sich nichts.
const RISSZAHL = 10;
let rissfolge = null;
function rissFolge() {                               // Bildpunkte in der Reihenfolge, in der sie aufbrechen
  const r = zufallsgeber(4711), alter = new Float32Array(T * T).fill(1e9);
  const lauf = (x, y, w, zeit, laenge, tiefe) => {
    for (let j = 0; j < laenge; j++) {
      const ix = Math.floor(x), iy = Math.floor(y); if (ix < 0 || iy < 0 || ix >= T || iy >= T) return;
      const t = zeit + j; if (t < alter[iy * T + ix]) alter[iy * T + ix] = t;
      if (tiefe < 3 && j > 2 && r() < 0.17) lauf(x, y, w + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.7), t + 2, laenge * (0.4 + r() * 0.35), tiefe + 1);
      w += (r() - 0.5) * 0.85; x += Math.cos(w); y += Math.sin(w);
    }
  };
  for (let a = 0; a < 5; a++) lauf(15.5 + (r() - 0.5) * 3, 15.5 + (r() - 0.5) * 3, a * 1.2566 + r() * 0.7, a * 1.6, 20 + r() * 8, 0);
  for (let a = 0; a < 6; a++) { const w = a * 1.047 + 0.4; lauf(15.5 + Math.cos(w) * (7 + r() * 4), 15.5 + Math.sin(w) * (7 + r() * 4), w + 1.3 + r(), 15 + a * 1.5, 9 + r() * 6, 1); }
  const alle = []; for (let i = 0; i < T * T; i++) if (alter[i] < 1e9) alle.push(i);
  return alle.sort((a, b) => alter[a] - alter[b] || a - b);
}
for (let i = 0; i < RISSZAHL; i++) MALER['riss' + i] = k => {
  rissfolge = rissfolge || rissFolge();
  k.alle((x, y) => k.px(x, y, [16, 14, 13], 0));
  const bis = Math.round(rissfolge.length * ((i + 1) / RISSZAHL) ** 1.15), an = new Set(rissfolge.slice(0, bis));
  for (let j = 0; j < bis; j++) {                    // frische Spitzen sind blass, ältere Brüche tiefer; unten rechts eine helle Kante
    const p = rissfolge[j], x = p % T, y = p / T | 0, alt = Math.min(1, (bis - j) / (rissfolge.length * 0.22));
    if (x < 31 && y < 31 && !an.has(p + T + 1)) k.px(x + 1, y + 1, [255, 252, 244], 26 + 34 * alt);
    k.px(x, y, [16, 14, 13], 96 + 124 * alt);
  }
};

// Pflanzen: durchsichtiger Grund in Blattfarbe, damit die Ränder auch von weitem sauber bleiben
function leerbild(k, farbe) { k.alle((x, y) => k.px(x, y, farbe, 0)); }
function halm(k, x, unten, hoch, neigung, farben, breit = 2) {
  for (let j = 0; j < hoch; j++) {
    const t = j / hoch, xx = Math.round(x + neigung * t * t), y = unten - j; if (y < 0) break;
    const c = farben[Math.min(farben.length - 1, Math.floor(t * farben.length))], b = t > 0.72 ? 1 : breit;
    for (let q = 0; q < b; q++) if (xx + q >= 0 && xx + q < T) { k.px(xx + q, y, c); if (q) k.hell(xx + q, y, 0.84); }
  }
}
const GRASTON = [[62, 98, 38], [78, 119, 47], [96, 140, 58], [118, 162, 74]], SEETON = [[26, 78, 52], [34, 98, 62], [46, 118, 72], [66, 142, 86]];
// Blumen: Stiele [x, Höhe, Neigung], Blüten oben, dazu Blätter am Boden
function blumen(k, stiele, kopf, blaetter, breit = 1, ton = [[70, 116, 50], [90, 140, 64]]) {
  leerbild(k, ton[0]);
  for (const [x, h, n] of stiele) { halm(k, x, 31, h, n, ton, breit); for (let j = 0; j < blaetter; j++) halm(k, x, 31, 3 + (j * 3 + x) % 5, (j & 1 ? 1 : -1) * (3 + j), ton, 2); }
  for (const [x, h, n] of stiele) kopf(k, x + n, 31 - h, n);
}
function bluete(k, mx, my, r, farben, mitte, blaetter) {
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y), w = Math.atan2(y, x); if (d > r * (0.8 + 0.28 * Math.cos(w * blaetter)) + 0.35 || my + y < 0) continue; k.px(mx + x, my + y, d < r * 0.36 ? mitte : farben[Math.cos(w * blaetter) > 0.1 ? 0 : 1]); if (y > 1) k.hell(mx + x, my + y, 0.9); }
}
function glocke(k, x, y, b, h, farbe, spitze) { for (let j = 0; j < h; j++) { const w = j === 0 ? 0 : j === h - 1 ? b + 1 : b; for (let i = -w; i <= w; i++) if (y + j >= 0) { k.px(x + i, y + j, j === h - 1 && (i & 1) === 0 ? spitze : farbe); if (i === w && w) k.hell(x + i, y + j, 0.88); } } }
Object.assign(MALER, {
  moos_bruchstein: k => {
    MALER.bruchstein(k); const n = k.rausch(5), m = k.rausch(10);
    k.alle((x, y) => { const v = n(x, y) * 0.65 + m(x, y) * 0.35; if (v > 0.53) { k.px(x, y, [[74, 98, 38], [88, 114, 45], [104, 131, 54]][Math.min(2, k.r() * 3 | 0)]); if (v < 0.56) k.hell(x, y, 0.78); } });
  },
  liane: k => {
    leerbild(k, [58, 104, 40]);
    for (const [x0, s] of [[5, 0], [12, 2], [19, 4], [26, 1]]) for (let y = 0; y < T; y++) {   // Ranken laufen nahtlos nach unten weiter
      const x = Math.round(x0 + Math.sin((y / T + s / 5) * 6.283) * 2); k.px(x, y, [66, 86, 40]); k.px(x + 1, y, [52, 70, 32]);
      if ((y + s * 2) % 5 === 0) { const r = (y / 5 | 0) + s & 1 ? 2 : -3; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (a + b > 0) { k.px(x + r + a, y + b, [[70, 122, 46], [86, 142, 56], [60, 106, 40]][(a + b + s) % 3]); } }
    }
  },
  gras_niedrig: k => { leerbild(k, GRASTON[1]); for (let i = 0; i < 15; i++) halm(k, 2 + i * 1.9 + k.r() * 1.4, 31, 9 + k.r() * 10, (k.r() - 0.5) * 11, GRASTON); },
  gras_hoch_unten: k => { leerbild(k, GRASTON[1]); for (let i = 0; i < 15; i++) halm(k, 2 + i * 1.9 + k.r() * 1.4, 31, i % 2 ? 40 : 14 + k.r() * 12, i % 2 ? 0 : (k.r() - 0.5) * 12, i % 2 ? GRASTON.slice(0, 3) : GRASTON); },
  gras_hoch_oben: k => { leerbild(k, GRASTON[2]); for (let i = 1; i < 15; i += 2) { const x = 2 + i * 1.9 + k.r(), h = 13 + k.r() * 13, d = (k.r() - 0.5) * 8; halm(k, x, 31, h, d, GRASTON.slice(1)); for (let j = 0; j < 5; j++) k.px(Math.round(x + d) + (j & 1), Math.max(0, Math.round(31 - h) + j), [164, 160, 92]); } },
  seegras_niedrig: k => { leerbild(k, SEETON[1]); for (let i = 0; i < 11; i++) halm(k, 3 + i * 2.4 + k.r(), 31, 11 + k.r() * 11, Math.sin(i * 1.7) * 5, SEETON, 3); },
  seegras_hoch_unten: k => { leerbild(k, SEETON[1]); seeband(k, true); },
  seegras_hoch_oben: k => { leerbild(k, SEETON[2]); seeband(k, false); },
  margerite: k => blumen(k, [[8, 13, 1], [18, 19, -1], [25, 11, 1]], (k, x, y) => { bluete(k, x, y, 3.6, [[250, 250, 246], [232, 233, 230]], [246, 196, 52], 8); }, 3),
  kornblume: k => blumen(k, [[9, 18, -1], [17, 22, 1], [24, 14, 1]], (k, x, y) => { bluete(k, x, y, 3.2, [[72, 104, 224], [52, 78, 196]], [112, 62, 170], 6); k.px(x - 3, y - 2, [92, 126, 240]); k.px(x + 3, y - 3, [92, 126, 240]); }, 2),
  klatschmohn: k => blumen(k, [[10, 20, 2], [20, 15, -2], [26, 23, -1]], (k, x, y) => { bluete(k, x, y, 3.8, [[226, 52, 34], [200, 34, 26]], [42, 30, 34], 4); }, 2),
  schneegloeckchen: k => blumen(k, [[7, 13, 2], [14, 16, -2], [21, 12, 2], [26, 15, -1]], (k, x, y, n) => { glocke(k, x + n, y + 1, 1, 4, [250, 252, 248], [104, 164, 84]); }, 3),
  leberbluemchen: k => blumen(k, [[6, 8, -1], [12, 11, 1], [18, 8, 0], [25, 10, 1]], (k, x, y) => { bluete(k, x, y, 2.8, [[116, 112, 226], [92, 86, 204]], [240, 240, 250], 6); }, 4, 1),
  maerzenbecher: k => blumen(k, [[8, 15, 2], [17, 19, -2], [25, 14, 2]], (k, x, y, n) => { glocke(k, x + n, y + 1, 2, 4, [252, 252, 246], [214, 218, 74]); }, 4),
  glockenblume_pfirsich: k => { leerbild(k, GRASTON[1]); for (const [x, h] of [[8, 25], [17, 29], [25, 22]]) { halm(k, x, 31, h, 0, [[76, 122, 60], [96, 146, 74]], 1); for (let j = 0; j < 4; j++) { const s = j & 1 ? 1 : -1; glocke(k, x + s * 3, 31 - h + j * 4 + 1, 2, 3, [122, 128, 236], [98, 100, 214]); } for (let j = 0; j < 3; j++) k.px(x + (j & 1 ? 1 : -1), 27 - j * 3, [84, 132, 64]); } },
  glockenblume_rund: k => { leerbild(k, GRASTON[1]); for (const [x, h, n] of [[5, 13, 2], [12, 18, -2], [19, 15, 2], [26, 12, -1]]) { halm(k, x, 31, h, n, [[84, 128, 66], [100, 146, 78]], 1); glocke(k, x + n * 2, 32 - h, 1, 4, [142, 116, 222], [116, 90, 200]); } for (let i = 0; i < 6; i++) { k.px(3 + i * 5, 30, [82, 126, 62]); k.px(4 + i * 5, 30, [96, 140, 70]); k.px(3 + i * 5, 29, [96, 140, 70]); } },
  edelweiss: k => blumen(k, [[8, 10, 1], [17, 13, -1], [25, 9, 1]], (k, x, y) => { bluete(k, x, y, 4.2, [[242, 243, 234], [216, 220, 208]], [222, 196, 92], 7); }, 4, 1, [[126, 146, 116], [150, 168, 138]]),
  enzian: k => blumen(k, [[7, 8, 0], [15, 11, -1], [23, 9, 1]], (k, x, y) => { bluete(k, x, y, 3.4, [[34, 62, 214], [22, 42, 170]], [214, 226, 255], 5); for (let j = 3; j < 6; j++) { k.px(x, y + j, [26, 48, 180]); k.px(x + 1, y + j, [20, 38, 150]); } }, 4, 1),
  bienenstock_seite: k => { k.alle((x, y) => { const q = y % 8; k.px(x, y, [[206, 158, 78], [220, 174, 92], [226, 184, 104], [214, 166, 84], [200, 150, 72], [186, 136, 64], [170, 122, 56], [146, 102, 46]][q]); k.hell(x, y, 0.94 + k.r() * 0.12); }); },
  bienenstock_vorn: k => { MALER.bienenstock_seite(k); k.alle((x, y) => { const d = Math.hypot((x - 15.5) / 1.25, y - 19.5); if (d < 4.2) k.px(x, y, d < 3.2 ? [44, 28, 18] : [112, 76, 36]); }); for (const [x, y] of [[9, 9], [22, 13], [6, 24]]) { k.px(x, y, [250, 206, 62]); k.px(x + 1, y, [38, 30, 26]); k.px(x + 2, y, [250, 206, 62]); k.px(x + 1, y - 1, [230, 238, 246]); } },
  bienenstock_oben: k => { k.alle((x, y) => { const d = Math.hypot(x - 15.5, y - 15.5); k.px(x, y, [[226, 184, 104], [214, 166, 84], [196, 146, 70], [164, 118, 54]][Math.floor(d) % 4]); k.hell(x, y, 0.94 + k.r() * 0.12); }); },
  seerose: k => {
    leerbild(k, [58, 112, 48]);
    k.alle((x, y) => {
      const dx = x - 15.5, dy = y - 15.5, d = Math.hypot(dx, dy), w = Math.atan2(dy, dx); if (d > 13.6 + Math.sin(w * 5) * 0.5 || (Math.abs(w - 0.7) < 0.24 && d > 2.5)) return;
      k.px(x, y, d > 12.4 ? [44, 90, 40] : Math.abs(Math.sin(w * 4.5)) < 0.1 && d > 2 ? [104, 156, 78] : [66, 124, 54]); k.hell(x, y, 0.93 + k.r() * 0.14);
    });
  },
  flusskiesel: k => steine(k, [[132, 124, 112], [156, 148, 136], [112, 112, 114], [172, 160, 142], [124, 108, 94], [98, 102, 106]], [66, 60, 54], 26, 1),
  dunkler_sand: k => { k.grund([[128, 112, 84], [138, 121, 92], [148, 131, 101], [156, 139, 109]], 6, 0.6); k.alle((x, y) => { if ((y + Math.round(Math.sin(x * 0.39) * 1.6)) % 8 === 0) k.hell(x, y, 0.9); }); },
  algenstein: k => {
    MALER.stein(k); const n = k.rausch(4), m = k.rausch(11);
    k.alle((x, y) => { const v = n(x, y) * 0.6 + m(x, y) * 0.4; if (v > 0.44) { k.misch(x, y, [[46, 92, 60], [58, 108, 68], [38, 78, 54]][k.r() * 3 | 0], v > 0.52 ? 0.86 : 0.5); if (v < 0.46) k.hell(x, y, 0.82); } });
  },
  torf: k => { k.grund([[52, 38, 27], [61, 45, 32], [70, 52, 37]], 7, 0.6); for (let i = 0; i < 42; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0, l = 2 + k.r() * 5 | 0, c = [[98, 72, 45], [36, 26, 20], [84, 64, 42]][k.r() * 3 | 0]; for (let j = 0; j < l; j++) k.px(x + j, y + (j > 2 ? 1 : 0), c); } },
});
// Bänder, die über beide Hälften des hohen Seegrases durchlaufen
function seeband(k, unten) {
  for (let i = 0; i < 6; i++) { const x0 = 3 + i * 4.8, h = 44 + (i * 7 % 4) * 5; for (let j = 0; j < h; j++) { if (unten !== j < 32) continue; const x = Math.round(x0 + Math.sin(j * 0.17 + i * 1.3) * 2), y = 31 - j % 32, c = SEETON[Math.min(3, j / h * 4 | 0)], b = j > h - 5 ? 1 : 3; for (let q = 0; q < b; q++) { k.px(x + q, y, c); if (q === 2) k.hell(x + q, y, 0.8); } } }
}

Object.assign(MALER, naturMaler({ F, HOLZ, MALER, steine, bretter, rinde, schnitt, laub, koerner, leerbild, halm, blumen, bluete, glocke, GRASTON }));
for (const n of BUESCHEL) MALER[n + '_b'] = k => bueschel(k, MALER[n], n.endsWith('nadeln') || n === 'wacholder' || n === 'latsche');
export function baueKacheln() {
  const aus = new Uint8Array(KACHELN.length * T * T * 4);
  KACHELN.forEach((name, i) => {
    const k = new Kachel(name.startsWith('riss') ? 77 : 1000 + i * 31);
    MALER[name](k); const g = helligkeit(name);
    if (g !== 1) for (let j = 0; j < k.d.length; j += 4) for (let c = 0; c < 3; c++) k.d[j + c] = 255 * (k.d[j + c] / 255) ** g;
    aus.set(k.d, i * T * T * 4);
  });
  return aus;
}
// Aufhellung je Kachel: Hochzahl unter 1 hebt vor allem dunkle Töne
const DUNKLES = ['tiefenschiefer', 'basalt_oben', 'basalt_seite', 'tuffstein', 'kohleerz', 'kernfels'], GEMAUERT = ['bruchstein', 'moos_bruchstein', 'algenstein', 'andesit', 'steinziegel', 'ofen_vorn', 'ofen_seite', 'ofen_oben'];
const BODENTON = ['erde', 'grobe_erde', 'torf', 'schlamm', 'podsol_oben', 'podsol_seite', 'gras_seite', 'gras_oben', 'dunkler_sand', 'moos', 'flusskiesel', 'kies'];
function helligkeit(n) {
  if (n.startsWith('riss') || n === 'wasser' || n === 'fackel') return 1;
  return DUNKLES.includes(n) ? 0.66 : GEMAUERT.includes(n) ? 0.8 : BODENTON.includes(n) ? 0.76 : /laub|nadeln/.test(n) ? 0.66 : /liane|_rinde|_bretter|_schnitt|truhe|werkbank|gras|bett_/.test(n) ? 0.78 : 0.9;
}

// Felle, Federn und Einzelteile der Kreaturen
export const FELLE = ['hirsch', 'hirsch_hell', 'horn', 'hase', 'hase_hell', 'keiler', 'keiler_dunkel', 'ruessel', 'wolle', 'schafgesicht', 'kuh', 'kuh_weiss',
  'huf', 'huhn', 'huhn_dunkel', 'kamm', 'schnabel', 'fuchs', 'fuchs_weiss', 'dunkel', 'dachs', 'dachs_weiss', 'dachs_schwarz', 'ente', 'ente_kopf', 'ente_brust', 'ente_hell',
  'wolf', 'wolf_hell', 'wolf_dunkel', 'baer', 'baer_hell', 'auge', 'augeboese', 'zahn',
  'specht_schwarz', 'specht_weiss', 'specht_rot', 'spatz', 'spatz_hell', 'spatz_kappe', 'meise_gelb', 'meise_blau', 'meise_weiss', 'schnabel_grau',
  'forelle', 'forelle_bauch', 'lachs', 'lachs_bauch', 'hecht', 'hecht_bauch', 'karpfen', 'karpfen_flosse',
  'gaemse', 'gaemse_hell', 'gaemse_dunkel', 'murmel', 'murmel_hell', 'murmel_dunkel', 'steinbock', 'steinbock_hell', 'steinbock_dunkel', 'hoernchen', 'hoernchen_hell', 'reiher', 'reiher_weiss', 'reiher_dunkel', 'reiher_bein', 'biene', 'fluegel', 'otter', 'otter_hell',
  'ohr', 'hirsch_dunkel', 'gold_glocke', 'reh', 'reh_hell', 'adler', 'adler_hell', 'adler_dunkel', 'adler_gold', 'storch_rot', 'frosch', 'frosch_bauch', 'frosch_streif', 'igel', 'igel_hell', 'uhu', 'uhu_hell', 'uhu_dunkel', 'uhu_auge', 'auerhahn', 'auer_gruen', 'auer_braun', 'falter'];
export const FELL = {}; FELLE.forEach((n, i) => { FELL[n] = i; });

function fell(k, farbe, streu, laenge) {
  k.alle((x, y) => { k.px(x, y, farbe); k.hell(x, y, 1 + (k.r() - 0.5) * streu * 0.6); });
  for (let i = 0; i < 130; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0, f = 1 + (k.r() - 0.5) * streu * 1.6; for (let j = 0; j < laenge; j++) k.hell(x, y + j, f); }
}
const FELLMALER = {
  hirsch: k => fell(k, [142, 92, 54], 0.22, 4), hirsch_hell: k => fell(k, [204, 176, 138], 0.14, 3), horn: k => fell(k, [148, 122, 90], 0.25, 6),
  hase: k => fell(k, [146, 120, 90], 0.3, 2), hase_hell: k => fell(k, [222, 210, 192], 0.1, 2),
  keiler: k => fell(k, [84, 70, 58], 0.45, 6), keiler_dunkel: k => fell(k, [54, 45, 39], 0.4, 6), ruessel: k => fell(k, [150, 112, 100], 0.12, 1),
  wolle: k => { k.grund([[212, 205, 190], [224, 218, 205], [235, 230, 219], [243, 239, 230]], 10, 0.4); }, schafgesicht: k => fell(k, [72, 62, 56], 0.15, 2),
  kuh: k => { fell(k, [146, 82, 44], 0.14, 3); const n = k.rausch(3); k.alle((x, y) => { if (n(x, y) > 0.58) { k.px(x, y, [240, 234, 224]); k.hell(x, y, 0.95 + k.r() * 0.07); } }); }, kuh_weiss: k => fell(k, [240, 233, 222], 0.08, 2),
  huf: k => fell(k, [58, 50, 45], 0.15, 2), huhn: k => { fell(k, [184, 106, 52], 0.18, 2); k.alle((x, y) => { if ((x + (y >> 2) * 2) % 4 === 0 && y % 4 === 3) k.hell(x, y, 0.72); }); },
  huhn_dunkel: k => fell(k, [60, 58, 52], 0.3, 4), kamm: k => fell(k, [196, 44, 38], 0.14, 1), schnabel: k => fell(k, [228, 164, 58], 0.1, 1),
  fuchs: k => fell(k, [206, 104, 42], 0.18, 4), fuchs_weiss: k => fell(k, [244, 238, 228], 0.08, 3), dunkel: k => fell(k, [44, 36, 34], 0.2, 3),
  dachs: k => fell(k, [120, 118, 116], 0.4, 5), dachs_weiss: k => fell(k, [236, 234, 228], 0.08, 3), dachs_schwarz: k => fell(k, [40, 38, 40], 0.25, 4),
  ente: k => { fell(k, [150, 140, 128], 0.16, 1); k.alle((x, y) => { if (y % 4 === 0) k.hell(x, y, 0.88); }); }, ente_kopf: k => fell(k, [30, 98, 66], 0.2, 1), ente_brust: k => fell(k, [104, 62, 42], 0.18, 1), ente_hell: k => fell(k, [232, 230, 224], 0.06, 1),
  wolf: k => fell(k, [112, 110, 110], 0.38, 5), wolf_hell: k => fell(k, [186, 180, 170], 0.16, 4), wolf_dunkel: k => fell(k, [66, 64, 67], 0.3, 5),
  baer: k => fell(k, [88, 58, 38], 0.32, 5), baer_hell: k => fell(k, [140, 104, 74], 0.18, 3),
  auge: k => k.alle((x, y) => k.px(x, y, [18, 15, 14])), augeboese: k => k.alle((x, y) => k.px(x, y, [244, 196, 62])), zahn: k => k.alle((x, y) => k.px(x, y, [240, 236, 222])),
  specht_schwarz: k => { fell(k, [34, 32, 36], 0.2, 1); k.alle((x, y) => { if (y % 6 < 2 && x % 4 < 2) k.px(x, y, [226, 222, 212]); }); }, specht_weiss: k => fell(k, [232, 226, 214], 0.06, 1), specht_rot: k => fell(k, [204, 44, 38], 0.12, 1),
  spatz: k => { fell(k, [140, 98, 62], 0.2, 1); k.alle((x, y) => { if (x % 4 === 0) k.hell(x, y, 0.62); }); }, spatz_hell: k => fell(k, [196, 186, 170], 0.08, 1), spatz_kappe: k => fell(k, [104, 62, 40], 0.14, 1),
  meise_gelb: k => fell(k, [236, 206, 74], 0.08, 1), meise_blau: k => fell(k, [74, 112, 164], 0.14, 1), meise_weiss: k => fell(k, [240, 240, 236], 0.05, 1), schnabel_grau: k => fell(k, [70, 66, 66], 0.1, 1),
  forelle: k => { schuppen(k, [134, 126, 84]); punkte(k, [52, 46, 34], 34); punkte(k, [186, 66, 48], 12); }, forelle_bauch: k => schuppen(k, [214, 200, 152]),
  lachs: k => { schuppen(k, [128, 146, 164]); punkte(k, [48, 56, 66], 14); }, lachs_bauch: k => schuppen(k, [226, 214, 210]),
  hecht: k => { schuppen(k, [88, 108, 58]); for (let i = 0; i < 26; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0; for (let j = 0; j < 3; j++) k.px(x + j, y, [186, 192, 122]); } }, hecht_bauch: k => schuppen(k, [212, 210, 160]),
  karpfen: k => { schuppen(k, [172, 126, 62]); k.alle((x, y) => { if ((x + (y >> 2 & 1) * 2) % 4 === 0 || y % 4 === 0) k.hell(x, y, 0.76); }); }, karpfen_flosse: k => fell(k, [136, 80, 48], 0.15, 3),
  gaemse: k => fell(k, [156, 112, 68], 0.24, 4), gaemse_hell: k => fell(k, [234, 218, 188], 0.1, 3), gaemse_dunkel: k => fell(k, [66, 48, 38], 0.24, 4),
  murmel: k => fell(k, [158, 124, 82], 0.36, 4), murmel_hell: k => fell(k, [214, 176, 118], 0.2, 3), murmel_dunkel: k => fell(k, [84, 70, 58], 0.3, 3),
  steinbock: k => fell(k, [142, 122, 100], 0.24, 4), steinbock_hell: k => fell(k, [212, 198, 176], 0.12, 3), steinbock_dunkel: k => fell(k, [82, 66, 54], 0.24, 4),
  hoernchen: k => fell(k, [184, 88, 40], 0.26, 4), hoernchen_hell: k => fell(k, [246, 236, 218], 0.08, 2),
  reiher: k => { fell(k, [142, 154, 168], 0.12, 1); k.alle((x, y) => { if (y % 5 === 0) k.hell(x, y, 0.86); }); }, reiher_weiss: k => fell(k, [236, 238, 238], 0.06, 2), reiher_dunkel: k => fell(k, [48, 54, 66], 0.2, 2), reiher_bein: k => fell(k, [150, 126, 78], 0.14, 2),
  biene: k => { fell(k, [236, 176, 52], 0.12, 1); k.alle((x, y) => { if (((x + 1) & 3) < 2) k.px(x, y, [58, 40, 28]); }); }, fluegel: k => { fell(k, [222, 234, 240], 0.06, 1); k.alle((x, y) => { if (x % 5 === 0) k.hell(x, y, 0.84); }); },
  otter: k => fell(k, [112, 78, 54], 0.24, 4), otter_hell: k => fell(k, [206, 184, 156], 0.12, 3),
  ohr: k => fell(k, [214, 160, 144], 0.1, 2), hirsch_dunkel: k => fell(k, [92, 60, 38], 0.32, 6), gold_glocke: k => { fell(k, [206, 160, 62], 0.1, 1); k.alle((x, y) => { if (y % 8 === 7) k.hell(x, y, 0.7); }); },
  reh: k => fell(k, [172, 104, 56], 0.2, 4), reh_hell: k => fell(k, [222, 196, 160], 0.1, 3),
  adler: k => { fell(k, [104, 74, 48], 0.24, 2); federn(k, 0.78); }, adler_hell: k => { fell(k, [140, 104, 66], 0.2, 2); federn(k, 0.84); }, adler_dunkel: k => { fell(k, [66, 48, 36], 0.26, 4); federn(k, 0.74); }, adler_gold: k => fell(k, [190, 142, 78], 0.2, 3),
  storch_rot: k => fell(k, [214, 72, 44], 0.1, 1), frosch: k => { fell(k, [98, 134, 58], 0.14, 1); punkte(k, [58, 74, 38], 46); }, frosch_bauch: k => fell(k, [220, 220, 180], 0.06, 1), frosch_streif: k => fell(k, [186, 202, 96], 0.08, 1),
  igel: k => { fell(k, [112, 90, 66], 0.5, 3); k.alle((x, y) => { if ((x * 5 + y * 3) % 7 === 0) k.px(x, y, [206, 188, 156]); }); }, igel_hell: k => fell(k, [178, 146, 108], 0.16, 2),
  uhu: k => { fell(k, [146, 106, 66], 0.24, 2); punkte(k, [64, 46, 32], 70); federn(k, 0.8); }, uhu_hell: k => { fell(k, [204, 168, 118], 0.14, 2); k.alle((x, y) => { if (x % 5 === 2 && y % 6 < 4) k.hell(x, y, 0.6); }); }, uhu_dunkel: k => { fell(k, [84, 62, 44], 0.3, 3); federn(k, 0.8); }, uhu_auge: k => fell(k, [244, 148, 34], 0.05, 1),
  auerhahn: k => { fell(k, [46, 46, 52], 0.24, 2); federn(k, 0.8); }, auer_gruen: k => fell(k, [36, 92, 82], 0.2, 1), auer_braun: k => { fell(k, [104, 72, 48], 0.24, 2); federn(k, 0.78); },
  falter: k => { fell(k, [242, 240, 232], 0.05, 1); k.alle((x, y) => { if ((x + 3) % 9 < 2 && (y + 2) % 9 < 2) k.px(x, y, [70, 60, 54]); }); },
};
function federn(k, f) { k.alle((x, y) => { if (((x + (y >> 2 & 1) * 3) % 6 === 0) || (y % 4 === 3 && (x + (y >> 2 & 1) * 3) % 6 < 2)) k.hell(x, y, f); }); }
function schuppen(k, farbe) { k.alle((x, y) => { k.px(x, y, farbe); k.hell(x, y, 0.93 + k.r() * 0.14); if ((x + (y >> 1 & 1) * 2) % 4 === 0 && y % 2) k.hell(x, y, 0.86); }); }
function punkte(k, farbe, zahl) { for (let i = 0; i < zahl; i++) { const x = k.r() * 32 | 0, y = k.r() * 32 | 0; k.px(x, y, farbe); if (k.r() < 0.5) k.px(x + 1, y, farbe); } }
export function baueFelle() {
  const aus = new Uint8Array(FELLE.length * T * T * 4);
  FELLE.forEach((name, i) => { const k = new Kachel(5000 + i * 17); FELLMALER[name](k); aus.set(k.d, i * T * T * 4); });
  return aus;
}
