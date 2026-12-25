// Texturen für Felder, Zäune, Setzlinge und Teilchen, dazu verfeinerte Erze, Metalle und Pilzblöcke. Bekommt die Malwerkzeuge von texturen.js.
const T = 32;
export function nutzMaler({ F, MALER, bretter, leerbild, halm, blumen }) {
  const z = (k, n) => k.r() * n | 0, wahl = (k, l) => l[z(k, l.length)];
  const setz = (k, x, y, c, h = 1) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x > 31 || y > 31) return; k.px(x, y, c); if (h !== 1) k.hell(x, y, h); };
  const acker = (k, ton) => {                       // Furchen: helle Kämme, dunkle Rinnen, Krümel
    k.grund(ton, 9, 0.7);
    k.alle((x, y) => { const q = (y + Math.round(Math.sin(x * 0.39) * 0.8) + 32) % 8; k.hell(x, y, [0.62, 0.72, 0.9, 1.08, 1.18, 1.1, 0.94, 0.76][q]); });
    for (let i = 0; i < 26; i++) { const x = z(k, 32), y = z(k, 4) * 8 + 3 + z(k, 3); k.hell(x, y, 1.24); k.hell(x + 1, y + 1, 0.76); }
  };
  // Getreide: Halme in Büscheln; reif mit Ähren und Grannen
  const HALM = [[[78, 126, 50], [98, 150, 60], [122, 172, 74]], [[82, 132, 52], [104, 156, 62], [132, 180, 80]], [[122, 150, 62], [150, 168, 74], [178, 180, 86]], [[186, 150, 66], [206, 170, 80], [222, 188, 96]]];
  const weizen = (k, s) => {
    const f = HALM[s], h = [8, 15, 24, 27][s]; leerbild(k, f[1]);
    for (let i = 0; i < 13; i++) {
      const x = 1.5 + i * 2.35 + k.r() * 1.2, l = h - k.r() * h * 0.22, n = (k.r() - 0.5) * (s === 3 ? 6 : 3.5); halm(k, x, 31, l, n, f, i % 3 ? 1 : 2);
      if (s < 2) continue; const a = x + n, b = 31 - l;                                   // Ähre
      for (let j = 0; j < 7; j++) { const c = s === 3 ? [[232, 194, 96], [214, 168, 72], [246, 214, 122]][(j + i) % 3] : [[164, 184, 90], [142, 166, 76], [184, 196, 104]][(j + i) % 3]; setz(k, a + (j & 1), b + j - 2, c); setz(k, a + 1 - (j & 1) * 2, b + j - 2, c, 0.86); }
      if (s === 3) for (const q of [-2, 0, 2]) for (let j = 0; j < 3; j++) setz(k, a + q * (0.5 + j * 0.3), b - 3 - j, [238, 212, 140]);
    }
  };
  // Gefiedertes Kraut der Karotte; reif schauen die Wurzeln heraus
  const karotte = (k, s) => {
    const f = [[62, 122, 44], [80, 146, 52], [106, 170, 66]], h = [7, 12, 18, 21][s]; leerbild(k, f[1]);
    for (const x0 of [4, 12, 20, 28]) {
      for (let a = 0; a < 5; a++) { const n = (a - 2) * (1.2 + s * 0.9), l = h * (1 - Math.abs(a - 2) * 0.13); for (let j = 0; j < l; j++) { const t = j / l, x = x0 + n * t * t, y = 29 - j; setz(k, x, y, f[Math.min(2, t * 3 | 0)]); if (j > 3 && j % 2) { const w = 1 + (1 - t) * 1.6; setz(k, x - w, y - 1, f[1], 0.96); setz(k, x + w, y - 1, f[2]); } } }
      if (s > 1) for (let j = 0; j < s + 1; j++) for (let i = -1; i <= 1; i++) setz(k, x0 + i, 31 - j, [[232, 126, 40], [244, 146, 56], [214, 104, 28]][i + 1]);
    }
  };
  const erdapfel = (k, s) => {
    const f = [[54, 104, 46], [70, 126, 54], [90, 148, 66]], h = [6, 11, 16, 19][s]; leerbild(k, f[1]);
    for (const x0 of [5, 13, 20, 27]) {
      halm(k, x0, 31, h, (x0 % 3) - 1, [[88, 118, 62], [96, 134, 66]], 1);
      for (let j = 3; j < h; j += 3) for (const v of [-1, 1]) for (let b = 0; b < 3; b++) for (let a = 1; a < 5; a++) if (!(b !== 1 && a === 4)) setz(k, x0 + v * a, 31 - j + b - (a > 2 ? 1 : 0), f[(a + b + j) % 3], b === 2 ? 0.82 : 1.04);
      if (s === 2) { setz(k, x0, 31 - h, [246, 244, 250]); setz(k, x0 + 1, 31 - h, [222, 206, 238]); setz(k, x0, 30 - h, [244, 208, 86]); setz(k, x0 - 1, 31 - h, [236, 228, 246]); }
      if (s === 3) for (let b = 0; b < 3; b++) for (let a = 0; a < 4; a++) if (!(b === 0 && a % 3 === 0)) setz(k, x0 - 2 + a, 29 + b, [204, 168, 108], b ? 0.94 : 1.1);
    }
  };
  // Setzlinge: kleiner Laubbaum mit runder Krone oder Nadelbäumchen mit Etagen
  const laubling = (k, holz, f, krone) => {
    leerbild(k, f[0]); halm(k, 15, 31, 17, 0.6, [holz, holz.map(v => v * 0.86)], 2);
    k.alle((x, y) => { const d = Math.hypot((x - 15.5) / krone, (y - 11.5) / 10) + (k.r() - 0.5) * 0.34; if (d < 1) k.px(x, y, f[Math.max(0, Math.min(f.length - 1, Math.floor((1.35 - y / 21 + (15 - x) * 0.012 + (k.r() - 0.5) * 0.6) * f.length * 0.62)))]); });
    for (let j = 0; j < 7; j++) { setz(k, 11 + j * 0.6, 18 - j, holz); setz(k, 20 - j * 0.6, 16 - j, holz); }
  };
  const nadelling = (k, holz, f, breit, licht) => {
    leerbild(k, f[0]); halm(k, 15, 31, 30, 0, [holz], 2);
    for (let j = 2; j < 27; j++) { const e = j % 6, b = Math.round(breit * (j / 27) * (0.5 + e * 0.11)); for (let i = -b; i <= b; i++) if (k.r() < licht) setz(k, 15.5 + i, j + 1 + (Math.abs(i) > b * 0.6 ? 1 : 0), f[Math.min(f.length - 1, z(k, f.length - 1) + (Math.abs(i) > b - 2 ? 1 : 0))]); }
  };
  // Erz: Muttergestein mit Adern und kantigen Körnern, die Licht fangen
  const erz = (k, farben, glanz, kristall) => {
    MALER.stein(k);
    const orte = [[7, 8], [22, 6], [15, 16], [6, 23], [25, 20], [17, 27]];
    for (const [ox, oy] of orte) {
      const cx = ox + z(k, 3) - 1, cy = oy + z(k, 3) - 1, r = 2.4 + k.r() * 1.5, w = k.r() * 3;
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
        const a = Math.atan2(y, x), kante = r * (1 + 0.22 * Math.cos(a * 5 + w)) * (kristall ? 1 + 0.16 * Math.cos(a * 2 + 1) : 1), d = Math.hypot(x, y);
        if (d < kante) { const l = (-x - y) / kante * 0.5 + 0.5 + ((x * 3 + y * 5) % 4) * 0.05; k.px(cx + x, cy + y, farben[Math.max(0, Math.min(farben.length - 1, Math.floor((1 - l) * farben.length)))]); if (d > kante - 1.1 && x + y > 1) k.hell(cx + x, cy + y, 0.8); }
        else if (d < kante + 1.2) k.hell(cx + x, cy + y, x + y > 0 ? 0.68 : 0.84);
      }
      k.px(cx - 1, cy - 1, glanz); if (r > 3) k.px(cx, cy - 2, glanz);
      for (let j = 0, x = cx + 3, y = cy + 2; j < 4 + z(k, 4); j++) { k.misch(x, y, farben[1], 0.62); x++; if (k.r() < 0.6) y += k.r() < 0.5 ? 1 : -1; }   // feine Ader
    }
  };
  // Metall: gebürstete Platte mit abgesetztem Rahmen und Nieten
  const metall = (k, f) => {
    const n = k.rausch(4), zeile = []; for (let i = 0; i < T; i++) zeile.push(k.r());
    k.alle((x, y) => {
      const q = Math.min(x, y, 31 - x, 31 - y), v = n(x, y) * 0.34 + (62 - x - y) / 62 * 0.5 + zeile[y] * 0.16;
      k.px(x, y, f[Math.max(0, Math.min(f.length - 1, Math.floor(v * f.length)))]);
      const oben = x + y < 31; k.hell(x, y, q === 0 ? (oben ? 1.14 : 0.7) : q === 3 ? (oben ? 0.8 : 1.12) : q === 4 ? (oben ? 1.1 : 0.86) : 0.98 + zeile[(y * 3 + (x >> 3)) & 31] * 0.05);
    });
    for (const [x, y] of [[1, 1], [29, 1], [1, 29], [29, 29], [15, 1], [15, 29], [1, 15], [29, 15]]) { k.hell(x, y, 1.18); k.hell(x + 1, y, 1.05); k.hell(x, y + 1, 1.02); k.hell(x + 1, y + 1, 0.64); }
  };
  // Hut großer Pilze: weiche Wölbung, feine Fasern, unregelmäßige Schuppen
  const hut = (k, f, schuppe, zahl, gross) => {
    const n = k.rausch(5), m = k.rausch(13);
    k.alle((x, y) => { const v = n(x, y) * 0.6 + m(x, y) * 0.4; k.px(x, y, f[Math.min(f.length - 1, Math.floor(v * f.length))]); k.hell(x, y, 0.95 + k.r() * 0.1); });
    for (let i = 0; i < zahl; i++) { const cx = (i * 11 + z(k, 5)) & 31, cy = ((i * 7 % zahl) * 32 / zahl + z(k, 5)) & 31, r = gross * (0.55 + k.r() * 0.6); for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y * 1.2) + (k.r() - 0.5) * 0.9; if (d < r) { k.px(cx + x, cy + y, schuppe[x + y < 0 ? 0 : 1]); if (d > r - 1 && x + y > 0) k.hell(cx + x, cy + y, 0.86); } else if (d < r + 1 && x + y > 0) k.hell(cx + x, cy + y, 0.8); } }
  };
  const einfarbig = f => k => k.alle((x, y) => { k.px(x, y, f); k.hell(x, y, 0.96 + k.r() * 0.08); });
  return {
    acker: k => acker(k, [[96, 68, 44], [110, 80, 53], [124, 92, 62]]), acker_nass: k => acker(k, [[58, 40, 28], [68, 48, 34], [80, 57, 41]]),
    acker_seite: k => { MALER.erde(k); k.alle((x, y) => { if (y < 3) k.hell(x, y, y === 0 ? 1.12 : 0.92); }); },
    ...Object.fromEntries([0, 1, 2, 3].flatMap(s => [['weizen' + s, k => weizen(k, s)], ['karotte' + s, k => karotte(k, s)], ['erdapfel' + s, k => erdapfel(k, s)]])),
    zaunholz: k => { const n = k.rausch(6); k.alle((x, y) => { const w = Math.sin(y * 1.7 + n(x, y) * 5) * 0.5 + 0.5; k.px(x, y, [[150, 116, 76], [166, 130, 88], [180, 144, 100]][Math.min(2, w * 3 | 0)]); k.hell(x, y, (y % 8 === 7 ? 0.78 : y % 8 === 0 ? 1.08 : 1) * (0.94 + k.r() * 0.1)); }); for (const [x, y] of [[6, 3], [21, 12], [13, 20], [27, 27]]) { k.hell(x, y, 0.55); k.hell(x + 1, y, 0.7); } },
    herz: k => { leerbild(k, [226, 54, 60]); k.alle((x, y) => { const a = (x - 15.5) / 11.5, b = (14.5 - y) / 11.5, q = a * a + b * b - 0.72, v = q * q * q - a * a * b * b * b * 1.35; if (v < 0) { k.px(x, y, v > -0.035 ? [150, 22, 34] : x < 12 && y < 12 && x > 7 ? [255, 176, 176] : y > 18 ? [204, 38, 50] : [236, 66, 74]); } }); },
    jungeiche: k => laubling(k, [112, 88, 62], [[52, 92, 36], [68, 114, 44], [86, 134, 54], [106, 154, 66]], 9), jungbirke: k => laubling(k, [222, 218, 208], [[88, 128, 48], [106, 146, 58], [126, 166, 70], [148, 184, 86]], 7.5),
    jungahorn: k => laubling(k, [118, 98, 76], [[84, 124, 42], [104, 146, 52], [128, 166, 62], [156, 184, 76]], 10), junglaerche: k => nadelling(k, [140, 104, 76], [[96, 142, 62], [116, 162, 74], [136, 180, 88], [160, 198, 106]], 11, 0.62),
    jungzirbe: k => nadelling(k, [120, 92, 70], [[38, 74, 58], [50, 92, 68], [66, 110, 80], [92, 134, 98]], 9, 0.95), jungfoehre: k => nadelling(k, [168, 108, 66], [[58, 96, 58], [72, 114, 66], [90, 134, 78], [116, 156, 92]], 10, 0.74),
    jungtanne: k => nadelling(k, [118, 104, 88], [[28, 66, 46], [38, 82, 56], [50, 98, 66], [80, 128, 88]], 12.5, 0.92),
    funke: k => { leerbild(k, [255, 226, 130]); k.alle((x, y) => { const a = Math.abs(x - 15.5), b = Math.abs(y - 15.5); if (a * b < 9 && a + b < 14) k.px(x, y, a + b < 5 ? [255, 252, 232] : [255, 222, 120]); }); },
    bootsholz: k => bretter(k, [[150, 98, 54], [164, 110, 64], [178, 124, 76]], [86, 54, 30]), bootsrand: k => { bretter(k, [[108, 70, 42], [120, 80, 48], [132, 90, 56]], [70, 44, 26]); },
    weiss: einfarbig([240, 238, 230]), rot: einfarbig([206, 52, 42]),
    kohleerz: k => erz(k, [[86, 84, 92], [58, 57, 62], [42, 41, 45], [28, 27, 31]], [132, 132, 142]),
    kupfererz: k => erz(k, [[250, 176, 128], [226, 140, 92], [196, 108, 64], [96, 148, 122]], [255, 214, 178]),
    eisenerz: k => erz(k, [[242, 214, 190], [220, 184, 156], [194, 154, 126], [160, 120, 96]], [255, 240, 224]),
    golderz: k => erz(k, [[255, 232, 132], [248, 206, 78], [226, 174, 48], [186, 134, 34]], [255, 250, 208]),
    kristallerz: k => erz(k, [[240, 208, 255], [206, 152, 248], [164, 106, 224], [116, 68, 180]], [255, 246, 255], true),
    kupferblock: k => metall(k, [[186, 104, 68], [200, 117, 78], [212, 131, 90], [224, 147, 105], [236, 164, 122]]), eisenblock: k => metall(k, [[186, 190, 196], [198, 202, 207], [210, 213, 217], [220, 223, 226], [232, 234, 236]]), goldblock: k => metall(k, [[216, 164, 44], [232, 184, 58], [242, 200, 78], [250, 216, 104], [255, 232, 140]]),
    pilz_braun: k => hut(k, [[122, 86, 58], [136, 98, 67], [150, 110, 76], [164, 124, 88]], [[190, 154, 116], [172, 136, 100]], 9, 2),
    pilz_rot: k => hut(k, [[164, 32, 28], [180, 42, 34], [196, 52, 42], [208, 66, 52]], [[250, 246, 236], [230, 220, 206]], 7, 3.4),
    pilz_stiel: k => { const n = k.rausch(4), sp = []; for (let x = 0; x < T; x++) sp.push(k.r()); k.alle((x, y) => { const v = sp[(x + Math.round(n(x, y) * 3)) & 31]; k.px(x, y, [212 + v * 24, 204 + v * 24, 186 + v * 26]); k.hell(x, y, (v < 0.24 ? 0.84 : 1) * (0.96 + k.r() * 0.07) * (y % 11 === 0 && v > 0.5 ? 0.92 : 1)); }); },
  };
}
