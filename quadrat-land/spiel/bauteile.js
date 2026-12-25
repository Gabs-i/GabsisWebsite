// Gestalt der Bauteile: Treppen (mit Ecken), Stufen, Türen, Falltüren. Rechnet nur, kennt weder Welt noch Grafik.
import * as D from './daten.js';

// Richtungen 0..3 = -z, -x, +z, +x (wie beim Bett); eine Treppe steigt in diese Richtung an
export const RX = [0, -1, 0, 1], RZ = [-1, 0, 1, 0];
// Viertel des Grundrisses: Bit 0 (-x,-z), 1 (+x,-z), 2 (-x,+z), 3 (+x,+z)
const HAELFTE = [0b0011, 0b0101, 0b1100, 0b1010];
const QUADER = [];                                  // Viertelmaske -> Rechtecke [x0, z0, x1, z1]
for (let m = 0; m < 16; m++) {
  const l = [], alle = (b, r) => { if ((m & b) === b && !l.some(q => (q.b & b) === b)) l.push({ b, r }); };
  alle(0b0011, [0, 0, 16, 8]); alle(0b1100, [0, 8, 16, 16]);
  if (!l.length) { alle(0b0101, [0, 0, 8, 16]); alle(0b1010, [8, 0, 16, 16]); }
  const da = l.reduce((a, q) => a | q.b, 0); for (let i = 0; i < 4; i++) if (m & ~da & 1 << i) l.push({ b: 1 << i, r: [i & 1 ? 8 : 0, i & 2 ? 8 : 0, i & 1 ? 16 : 8, i & 2 ? 16 : 8] });
  QUADER.push(l.map(q => q.r));
}
// Welche Viertel der hohen Hälfte sind gefüllt? hol(dx, dz) gibt den Zusatz des Nachbarfeldes oder -1, wenn dort kein Bauteil steht
export function viertel(z, hol) {
  const l = D.lageVon(z), r = l & 3, bei = d => { const n = hol(RX[d], RZ[d]); return n >= 0 && D.artVon(n) === D.TREPPE && (D.lageVon(n) & 4) === (l & 4) ? D.lageVon(n) & 3 : -1; };
  const vorn = bei(r); if (vorn >= 0 && (vorn & 1) !== (r & 1) && bei(vorn + 2 & 3) !== r) return HAELFTE[r] & HAELFTE[vorn];      // Außenecke
  const hinten = bei(r + 2 & 3); if (hinten >= 0 && (hinten & 1) !== (r & 1) && bei(hinten) !== r) return HAELFTE[r] | HAELFTE[hinten];   // Innenecke
  return HAELFTE[r];
}
// Platte an einer Seite des Feldes, d Sechzehntel stark, t vom Rand entfernt
const platte = (s, y0, y1, d, t = 0) => s === 0 ? [0, y0, t, 16, y1, t + d] : s === 1 ? [t, y0, 0, t + d, y1, 16] : s === 2 ? [0, y0, 16 - t - d, 16, y1, 16 - t] : [16 - t - d, y0, 0, 16 - t, y1, 16];
export const tuerseite = l => l & D.AUF ? (l & 3) + (l & D.ANSCHLAG ? 3 : 1) & 3 : (l & 3) + 2 & 3;
const merk = new Map();                             // gleiche Gestalt, gleiche Liste: nichts neu anlegen
// Quader in Sechzehnteln [x0, y0, z0, x1, y1, z1]; die Listen werden geteilt und nicht verändert
export function quaderVon(z, hol) {
  const art = D.artVon(z), l = D.lageVon(z), m = art === D.TREPPE ? viertel(z, hol) : 0, k = art << 12 | l << 4 | m; let q = merk.get(k); if (q) return q;
  if (art === D.TREPPE) { const o = l & 4; q = [[0, o ? 8 : 0, 0, 16, o ? 16 : 8, 16], ...QUADER[m].map(([a, b, c, d]) => [a, o ? 0 : 8, b, c, o ? 8 : 16, d])]; }
  else if (art === D.STUFE_) q = [l & 4 ? [0, 8, 0, 16, 16, 16] : [0, 0, 0, 16, 8, 16]];
  else if (art === D.TUER) q = [platte(tuerseite(l), 0, 16, 2, 1)];
  else if (art === D.KLAPPE) q = [l & D.AUF ? platte(l & 3, 0, 16, 3) : l & 4 ? [0, 13, 0, 16, 16, 16] : [0, 0, 0, 16, 3, 16]];
  else q = [[0, 0, 0, 16, 16, 16]];
  merk.set(k, q); return q;
}
// Griff einer Tür: zwei Knäufe auf der Seite gegenüber dem Anschlag; Lage der Tür wie oben. Sitzt unten in der oberen Hälfte
export function griff(l) {
  if (!(l & 4)) return null; const s = tuerseite(l), r = l & 3, a = (l & D.ANSCHLAG ? r + 3 : r + 1) & 3;      // a: Seite des Anschlags bei geschlossener Tür
  // Seite, zu der die freie Kante zeigt: geschlossen gegenüber dem Anschlag, offen in Blickrichtung der Tür
  const f = l & D.AUF ? r : a + 2 & 3, q = platte(s, 0, 3, 4), quer = s & 1 ? 2 : 0, plus = RX[f] + RZ[f] > 0; q[quer] = plus ? 12 : 2; q[quer + 3] = plus ? 14 : 4; return q;
}
// Umriss aller Quader als [x, y, z, Breite, Höhe, Tiefe] in Blöcken
export function umriss(z, hol) { const k = [16, 16, 16, 0, 0, 0]; for (const q of quaderVon(z, hol)) for (let a = 0; a < 3; a++) { k[a] = Math.min(k[a], q[a]); k[a + 3] = Math.max(k[a + 3], q[a + 3]); } return [k[0] / 16, k[1] / 16, k[2] / 16, (k[3] - k[0]) / 16, (k[4] - k[1]) / 16, (k[5] - k[2]) / 16]; }
