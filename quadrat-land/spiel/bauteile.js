// Gestalt der Bauteile: Treppen (mit Ecken), Stufen, Türen, Falltüren, Mauern, Scheiben, Leitern. Rechnet nur, kennt weder Welt noch Grafik.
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
// Welche Viertel der hohen Hälfte sind gefüllt? hol(dx, dz) gibt den Zusatz des Nachbarfeldes; ohne Bauteil -1, bei einem vollen Block -2, bei Zaun und Tor -3
export function viertel(z, hol) {
  const l = D.lageVon(z), r = l & 3, bei = d => { const n = hol(RX[d], RZ[d]); return n >= 0 && D.artVon(n) === D.TREPPE && (D.lageVon(n) & 4) === (l & 4) ? D.lageVon(n) & 3 : -1; };
  const vorn = bei(r); if (vorn >= 0 && (vorn & 1) !== (r & 1) && bei(vorn + 2 & 3) !== r) return HAELFTE[r] & HAELFTE[vorn];      // Außenecke
  const hinten = bei(r + 2 & 3); if (hinten >= 0 && (hinten & 1) !== (r & 1) && bei(hinten) !== r) return HAELFTE[r] | HAELFTE[hinten];   // Innenecke
  return HAELFTE[r];
}
// Platte an einer Seite des Feldes, d Sechzehntel stark, t vom Rand entfernt
const platte = (s, y0, y1, d, t = 0) => s === 0 ? [0, y0, t, 16, y1, t + d] : s === 1 ? [t, y0, 0, t + d, y1, 16] : s === 2 ? [0, y0, 16 - t - d, 16, y1, 16 - t] : [16 - t - d, y0, 0, 16 - t, y1, 16];
export const tuerseite = l => l & D.AUF ? (l & 3) + (l & D.ANSCHLAG ? 3 : 1) & 3 : (l & 3) + 2 & 3;
// Mauer und Scheibe schließen an volle Blöcke, aneinander, an ganze Bauteile und an den Rücken von Treppen an. Bits 0-3: Richtungen
export function anschluss(z, hol) {
  let m = 0; for (let d = 0; d < 4; d++) { const n = hol(RX[d], RZ[d]); if (n === -2 || (n === -3 && D.artVon(z) === D.MAUER)) m |= 1 << d; else if (n >= 0) { const a = D.artVon(n); if (a === D.GANZ || a === D.MAUER || a === D.SCHEIBE || (a === D.TREPPE && (D.lageVon(n) & 3) === (d + 2 & 3))) m |= 1 << d; } }
  return m;
}
// Quader mit siebtem Wert: Bits der Flächen (0..5 = +x -x +y -y +z -z), die an einem anderen Quader desselben Bauteils liegen
function scheibe(m, l) {
  const nz = m & 1, nx = m >> 1 & 1, pz = m >> 2 & 1, px = m >> 3 & 1, X = nx | px, Z = nz | pz;
  if (!Z && (X || !(l & 1))) return [[0, 0, 7, 16, 16, 9, 0]]; if (!X) return [[7, 0, 0, 9, 16, 16, 0]];      // ohne oder mit nur einer Richtung durchgehend
  const q = [[nx ? 0 : 7, 0, 7, px ? 16 : 9, 16, 9, 0]]; if (nz) q.push([7, 0, 0, 9, 16, 7, 1 << 4]); if (pz) q.push([7, 0, 9, 9, 16, 16, 1 << 5]); return q;
}
function mauer(m, hoch) {
  const h = hoch ? 16 : 14; if (m === 0b1010) return [[0, 0, 5, 16, h, 11, 0]]; if (m === 0b0101) return [[5, 0, 0, 11, h, 16, 0]];
  const q = [[4, 0, 4, 12, 16, 12, 0]]; if (m & 1) q.push([5, 0, 0, 11, h, 4, 1 << 4]); if (m & 2) q.push([0, 0, 5, 4, h, 11, 1]); if (m & 4) q.push([5, 0, 12, 11, h, 16, 1 << 5]); if (m & 8) q.push([12, 0, 5, 16, h, 11, 2]); return q;
}
const darauf = n => n === -2 || (n >= 0 && D.artVon(n) !== D.LEITER && D.artVon(n) !== D.SCHEIBE);   // steht etwas auf der Mauer, reicht sie bis oben
// Leiter: zwei Holme und vier Sprossen vor der Wand in Richtung r
const LEITERN = [0, 1, 2, 3].map(r => [[2, 0, 0, 4, 16, 2], [12, 0, 0, 14, 16, 2], ...[2, 6, 10, 14].map(y => [4, y - 1, 0, 12, y + 1, 1, 3])].map(([a, b, c, d, e, f, g]) => r === 0 ? [a, b, c, d, e, f, g] : r === 2 ? [16 - d, b, 16 - f, 16 - a, e, 16 - c, g] : r === 1 ? [c, b, a, f, e, d, g ? 48 : 0] : [16 - f, b, a, 16 - c, e, d, g ? 48 : 0]));
// Was gezeichnet wird; nur bei der Leiter etwas anderes als das, woran man stößt
export const bildquader = (z, hol) => D.artVon(z) === D.LEITER ? LEITERN[D.lageVon(z) & 3] : quaderVon(z, hol);
// Für Hand und Symbol: ein Stück Mauer mit Pfeiler
export const MUSTERMAUER = [[0, 0, 5, 4, 14, 11], [4, 0, 4, 12, 16, 12], [12, 0, 5, 16, 14, 11]];
const merk = new Map();                             // gleiche Gestalt, gleiche Liste: nichts neu anlegen
// Quader in Sechzehnteln [x0, y0, z0, x1, y1, z1]; die Listen werden geteilt und nicht verändert
export function quaderVon(z, hol) {
  const art = D.artVon(z), l = D.lageVon(z), m = art === D.TREPPE ? viertel(z, hol) : art === D.SCHEIBE ? anschluss(z, hol) : art === D.MAUER ? anschluss(z, hol) | (darauf(hol(0, 0, 1)) ? 16 : 0) : 0, k = art << 13 | l << 5 | m; let q = merk.get(k); if (q) return q;
  if (art === D.TREPPE) { const o = l & 4; q = [[0, o ? 8 : 0, 0, 16, o ? 16 : 8, 16], ...QUADER[m].map(([a, b, c, d]) => [a, o ? 0 : 8, b, c, o ? 8 : 16, d])]; }
  else if (art === D.STUFE_) q = [l & 4 ? [0, 8, 0, 16, 16, 16] : [0, 0, 0, 16, 8, 16]];
  else if (art === D.TUER) q = [platte(tuerseite(l), 0, 16, 2, 1)];
  else if (art === D.KLAPPE) q = [l & D.AUF ? platte(l & 3, 0, 16, 3) : l & 4 ? [0, 13, 0, 16, 16, 16] : [0, 0, 0, 16, 3, 16]];
  else if (art === D.SCHEIBE) q = scheibe(m, l); else if (art === D.MAUER) q = mauer(m & 15, m >> 4); else if (art === D.LEITER) q = [platte(l & 3, 0, 16, 2)];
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
