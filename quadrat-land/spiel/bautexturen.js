// Texturen für Türen, Falltüren und Ziegel aus heimischem Gestein. Baut auf den Kacheln der Bretter und Gesteine auf.
import { HOELZER, ZIEGEL, FARBEN } from './daten.js';

const T = 32, EISEN = [[72, 74, 80], [92, 95, 101], [116, 120, 126]], GLAS = [[104, 140, 152], [126, 164, 174], [156, 192, 198]];
// Bauweise der Tür je Holz: Sprossenfenster, ausgesägtes Herz (Almhütte), eiserne Bänder, zwei schmale Fenster
const BAUART = { eiche: 'fenster', birke: 'fenster', tanne: 'band', fichte: 'herz', buche: 'schmal', laerche: 'herz', zirbe: 'herz', foehre: 'band', weide: 'schmal', erle: 'fenster', ahorn: 'schmal' };
export function bauMaler(MALER) {
  // Kachel des Holzes um 90 Grad gedreht: Bretter stehen senkrecht
  const stehend = (k, name) => { MALER[name](k); const d = k.d.slice(); k.alle((x, y) => { const i = (x * T + y) * 4; k.px(x, y, [d[i], d[i + 1], d[i + 2]]); }); };
  // erhabene oder vertiefte Fläche: Kanten im Licht von links oben
  const rahmen = (k, x0, y0, x1, y1, hoch, f = 1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const lo = x === x0 || y === y0, ru = x === x1 || y === y1; k.hell(x, y, f * (lo ? (hoch ? 1.2 : 0.66) : ru ? (hoch ? 0.66 : 1.16) : 1)); } };
  const band = (k, y) => { for (let x = 1; x < 31; x++) for (let j = 0; j < 4; j++) { k.px(x, y + j, EISEN[j === 0 ? 2 : j === 3 ? 0 : 1]); if (x % 7 === 3 && (j === 1 || j === 2)) k.px(x, y + j, j === 1 ? [150, 154, 160] : [58, 60, 66]); } for (let x = 1; x < 31; x++) k.hell(x, y + 4, 0.7); };
  const scheibe = (k, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = (x - x0 + y - y0) % 11; k.px(x, y, GLAS[q < 2 ? 2 : (x + y * 2) % 9 < 5 ? 1 : 0]); if (y === y0 || x === x0) k.hell(x, y, 0.72); } };
  const holz = (k, h) => {                          // Türblatt mit Rahmen
    stehend(k, h + '_bretter'); for (const [a, b, c, d] of [[0, 0, 3, 31], [28, 0, 31, 31]]) rahmen(k, a, b, c, d, true, 0.94);
  };
  const oben = (k, h) => {
    holz(k, h); rahmen(k, 4, 0, 27, 3, true, 0.94); const art = BAUART[h];
    if (art === 'fenster') { rahmen(k, 6, 6, 25, 25, false, 0.9); for (const x of [7, 17]) for (const y of [7, 17]) scheibe(k, x, y, x + 7, y + 7); for (let i = 7; i < 25; i++) { k.hell(16, i, 0.72); k.hell(i, 16, 0.72); } }
    else if (art === 'schmal') for (const x of [7, 19]) { rahmen(k, x - 1, 6, x + 6, 27, false, 0.9); scheibe(k, x, 7, x + 5, 26); }
    else if (art === 'band') { band(k, 12); for (let y = 0; y < 32; y++) for (const x of [11, 20]) k.hell(x, y, 0.84); }
    else k.alle((x, y) => { const a = (x - 15.5) / 6.4, b = (13 - y) / 6.4, q = a * a + b * b - 0.8, v = q * q * q - a * a * b * b * b * 1.5; if (v < 0) { const innen = v < -0.05; k.px(x, y, innen ? [44, 32, 24] : [78, 56, 38]); if (y < 12 && innen) k.hell(x, y, 0.8); } });
  };
  const unten = (k, h) => {
    holz(k, h); rahmen(k, 4, 28, 27, 31, true, 0.92); const art = BAUART[h];
    if (art === 'band') { band(k, 16); return; }
    if (art === 'herz') { for (let i = 0; i < 24; i++) for (let j = -1; j <= 2; j++) { const y = 27 - i + j; if (y > 2 && y < 28) k.hell(4 + i, y, j === -1 ? 1.22 : j === 2 ? 0.66 : 1.08); } rahmen(k, 4, 0, 27, 3, true, 0.96); return; }   // schräge Strebe
    for (const [a, b] of [[2, 12], [15, 26]]) { rahmen(k, 6, a, 25, b, false); rahmen(k, 9, a + 3, 22, b - 3, true, 1.04); }
  };
  const klappe = (k, h) => {
    MALER[h + '_bretter'](k); for (const [a, b, c, d] of [[0, 0, 31, 3], [0, 28, 31, 31], [0, 4, 3, 27], [28, 4, 31, 27]]) rahmen(k, a, b, c, d, true, 0.92);
    for (const x of [8, 20]) rahmen(k, x, 4, x + 3, 27, true, 0.98); for (const [x, y] of [[1, 1], [29, 1], [1, 29], [29, 29], [9, 5], [21, 5], [9, 25], [21, 25]]) { k.px(x, y, EISEN[2]); k.px(x + 1, y, EISEN[1]); k.px(x, y + 1, EISEN[1]); k.px(x + 1, y + 1, EISEN[0]); }
  };
  // Mauerwerk: das Gestein selbst, in Quader mit Fugen zerlegt, jeder etwas anders getönt
  const ziegel = (k, name) => {
    MALER[name](k); const ton = []; for (let i = 0; i < 16; i++) ton.push(0.92 + k.r() * 0.17);
    k.alle((x, y) => {
      const r = y >> 3, v = r % 2 ? 8 : 0, xx = x + v & 31, s = xx >> 4, ix = xx & 15, iy = y & 7;
      if (iy === 7 || ix === 15) { k.hell(x, y, 0.58 + k.r() * 0.08); return; }
      k.hell(x, y, ton[r * 2 + s] * (iy === 0 || ix === 0 ? 1.13 : iy === 6 || ix === 14 ? 0.84 : 1));
    });
  };
  // Buntes Glas: durchscheinende Füllung, kräftiger Rand, helle Schlieren. Der Rand allein ist die Schmalseite von Scheiben
  const glas = (k, f) => k.alle((x, y) => {
    const q = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5)), hell = v => f.map(c => Math.min(255, c * v + 22 * (v - 0.8)));
    if (q > 14.6) k.px(x, y, hell(x + y < 31 ? 1.12 : 0.86), 238); else if (q > 13.6) k.px(x, y, hell(0.9), 190);
    else { const s = x + y, st = (s >= 17 && s <= 19 && x > 4 && x < 14) || (s === 22 && x > 5 && x < 16) || (s >= 44 && s <= 45 && x > 18 && x < 27); k.px(x, y, st ? f.map(c => c * 0.55 + 112) : f, st ? 176 : 124); }
  });
  const rand = (k, f) => k.alle((x, y) => { k.px(x, y, f, 232); k.hell(x, y, 0.94 + k.r() * 0.1); });
  const GRUND = { basalt: 'basalt_oben', moos: 'steinziegel' }, MOOS = [[78, 104, 46], [94, 122, 54], [112, 142, 66]];
  const moos = k => { MALER.steinziegel(k); const n = k.rausch(5), m = k.rausch(11); k.alle((x, y) => { const v = n(x, y) * 0.7 + m(x, y) * 0.3 + ((y & 7) > 5 ? 0.09 : 0) + (k.r() - 0.5) * 0.1; if (v > 0.6) { k.px(x, y, MOOS[Math.min(2, k.r() * 3 | 0)]); k.hell(x, y, 0.92 + (v - 0.6) * 0.7); } else if (v > 0.56) k.hell(x, y, 0.8); }); };
  return { glasrand: k => rand(k, [186, 212, 218]), ...Object.fromEntries(FARBEN.flatMap(([, n, f]) => [['glas_' + n, k => glas(k, f)], ['glasrand_' + n, k => rand(k, f)]])), ...Object.fromEntries(HOELZER.flatMap(h => [[`tuer_${h}_oben`, k => oben(k, h)], [`tuer_${h}_unten`, k => unten(k, h)], [`klappe_${h}`, k => klappe(k, h)]])), ...Object.fromEntries(ZIEGEL.map(z => ['ziegel_' + z, z === 'moos' ? moos : k => ziegel(k, GRUND[z] || z)])) };
}
