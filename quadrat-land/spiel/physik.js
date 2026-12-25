// Kollision gegen Blöcke und Blickstrahl. Arbeitet auf vorhandenen Objekten, erzeugt keine neuen.
import * as D from './daten.js';
import { fackelLage } from './netz.js';
import { quaderVon, umriss, RX, RZ } from './bauteile.js';

const E = 1e-4;

// Bauteile füllen ihr Feld nur zum Teil: ihre Quader in Sechzehnteln
let bw = null, bx = 0, by = 0, bz = 0; const nachbarBau = (dx, dz, dy = 0) => { const s = bw.zusatz(bx + dx, by + dy, bz + dz); if (s >= 0) return s; const b = bw.roh(bx + dx, by + dy, bz + dz); return D.FORM[b] >= D.F_ZAUN ? -3 : D.HALT[b] ? -2 : -1; }, NICHTS = [];
export function nachbarn(welt, x, y, z) { bw = welt; bx = x; by = y; bz = z; return nachbarBau; }
// Offenes Tor oder offene Tür: 1 = man geht entlang z hindurch, 2 = entlang x, 0 = keins von beiden
export function durchgang(welt, x, y, z) {
  const b = welt.roh(x, y, z); if (b === D.TOR_X_OFFEN) return 1; if (b === D.TOR_Z_OFFEN) return 2; if (b !== D.BAU_OFFEN) return 0;
  const s = welt.zusatz(x, y, z), l = D.lageVon(s); return s >= 0 && D.artVon(s) === D.TUER && l & D.AUF ? 1 + (l & 1) : 0;
}
export function quader(welt, x, y, z) { const s = welt.zusatz(x, y, z); if (s < 0) return NICHTS; bw = welt; bx = x; by = y; bz = z; return quaderVon(s, nachbarBau); }
const trifft = (q, x0, y0, z0, x1, y1, z1) => x1 * 16 > q[0] && x0 * 16 < q[3] && y1 * 16 > q[1] && y0 * 16 < q[4] && z1 * 16 > q[2] && z0 * 16 < q[5];
// Steckt der Punkt in etwas Festem?
export function punktFest(welt, x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), b = welt.roh(ix, iy, iz); if (D.FEST[b] === 0) return false; if (D.FORM[b] !== D.F_BAU) return true;
  for (const q of quader(welt, ix, iy, iz)) if (trifft(q, x - ix, y - iy, z - iz, x - ix, y - iy, z - iz)) return true; return false;
}
// So weit kommt der Körper entlang einer Achse (0 x, 1 y, 2 z), bis ein Bauteil im Weg ist
const lo = new Float64Array(3), hi = new Float64Array(3), u = new Float64Array(3), o = new Float64Array(3);
function bauWeg(welt, k, achse, d) {
  const b = k.b - E; u[0] = lo[0] = k.x - b; u[1] = lo[1] = k.y + E; u[2] = lo[2] = k.z - b; o[0] = hi[0] = k.x + b; o[1] = hi[1] = k.y + k.h - E; o[2] = hi[2] = k.z + b;
  const vorn = achse === 1 ? (d > 0 ? k.y + k.h : k.y) : (achse ? k.z : k.x) + (d > 0 ? k.b : -k.b);
  if (d > 0) o[achse] = vorn + d; else u[achse] = vorn + d; let weg = d;
  for (let y = Math.floor(u[1]) - (zaunHoch > 1 ? 2 : 0); y <= Math.floor(o[1]); y++) for (let z = Math.floor(u[2]); z <= Math.floor(o[2]); z++) for (let x = Math.floor(u[0]); x <= Math.floor(o[0]); x++) {
    if (D.FORM[welt.roh(x, y, z)] !== D.F_BAU || (zaunHoch > 1 && durchgang(welt, x, y, z))) continue; const ort = [x, y, z];
    const l = quader(welt, x, y, z), hoch = zaunHoch > 1 && istMauer(welt, x, y, z) ? zaunHoch * 16 : 0;   // Mauern sind für Landtiere so hoch wie Zäune
    for (const q of l) {
      let da = true; for (let a = 0; a < 3 && da; a++) if (a !== achse && (hi[a] <= ort[a] + q[a] / 16 || lo[a] >= ort[a] + (a === 1 && hoch || q[a + 3]) / 16)) da = false; if (!da) continue;
      const w = ort[achse] + (d > 0 ? q[achse] : achse === 1 && hoch || q[achse + 3]) / 16 - vorn; if (d > 0 ? w > -0.01 && w < weg : w < 0.01 && w > weg) weg = d > 0 ? Math.max(0, w - E) : achse === 1 ? w : Math.min(0, w + E);
    }
  }
  return weg;
}
const istMauer = (welt, x, y, z) => D.artVon(welt.zusatz(x, y, z)) === D.MAUER;
// Höchste Oberseite bis zur Schrittweite über den Füßen, auf die der Körper an der Stelle x, z treten könnte; -1 = keine
function trittHoehe(welt, k, nx, nz) {
  const b = k.b - E; let hoch = -1;
  for (let y = Math.floor(k.y); y <= Math.floor(k.y + k.tritt); y++) for (let z = Math.floor(nz - b); z <= Math.floor(nz + b); z++) for (let x = Math.floor(nx - b); x <= Math.floor(nx + b); x++) {
    const q = welt.roh(x, y, z); if (D.FEST[q] === 0 || D.FORM[q] >= D.F_ZAUN) continue; const merk = o => { if (o > k.y + E && o <= k.y + k.tritt + E && o > hoch) hoch = o; };
    if (D.FORM[q] !== D.F_BAU) { merk(y + D.HOEHE[q]); continue; }
    for (const p of quader(welt, x, y, z)) if (nx + b > x + p[0] / 16 && nx - b < x + p[3] / 16 && nz + b > z + p[2] / 16 && nz - b < z + p[5] / 16) merk(y + p[4] / 16);
  }
  return hoch;
}

// laub = true: Laub hält nicht auf (fliegende Singvögel schlüpfen durch die Kronen)
export function frei(welt, x0, y0, z0, x1, y1, z1, laub = false, ohneBau = false) {
  for (let y = Math.floor(y0) - (zaunHoch > 1 ? 2 : 0); y <= Math.floor(y1); y++) for (let z = Math.floor(z0); z <= Math.floor(z1); z++) for (let x = Math.floor(x0); x <= Math.floor(x1); x++) {
    const q = welt.roh(x, y, z); if (D.FEST[q] === 0 || (laub && D.LAUB[q] === 1)) continue;
    if (D.FORM[q] === D.F_BAU) { if (!ohneBau && !(zaunHoch > 1 && durchgang(welt, x, y, z))) {   // ein offener Türflügel hält Tiere nicht auf
      const hoch = zaunHoch > 1 && istMauer(welt, x, y, z) ? y0 - y < zaunHoch ? Math.min(y0 - y, 0.5) : 9 : y0 - y; for (const p of quader(welt, x, y, z)) if (trifft(p, x0 - x, hoch, z0 - z, x1 - x, y1 - y, z1 - z)) { amZaun = false; return false; } } continue; }
    amZaun = D.FORM[q] >= D.F_ZAUN;
    if (y0 >= y + (amZaun ? zaunHoch : D.HOEHE[q])) continue; if (!amZaun || zaunTrifft(welt, x, y, z, q, x0 - x, z0 - z, x1 - x, z1 - z)) return false;
  }
  return true;
}
const zaunAn = (welt, x, y, z, r) => { const a = x + RX[r], c = z + RZ[r], b = welt.roh(a, y, c); return D.zaunAn(b, D.FORM[b] === D.F_BAU ? welt.zusatz(a, y, c) : -1, r); };
// Zäune und Tore füllen ihre Zelle nur zum Teil: Pfosten in der Mitte, Latten zu den Nachbarn
const Z0 = 0.375, Z1 = 0.625; let amZaun = false, zaunHoch = 1;   // amZaun: das letzte Hindernis war ein Zaun. zaunHoch: so hoch ist er für den, der sich gerade bewegt
function zaunTrifft(welt, x, y, z, q, x0, z0, x1, z1) {
  const inX = x1 > Z0 && x0 < Z1, inZ = z1 > Z0 && z0 < Z1;
  if (q === D.TOR_X) return inZ && x1 >= 0 && x0 <= 1; if (q === D.TOR_Z) return inX && z1 >= 0 && z0 <= 1;
  if (inX && inZ) return true;
  if (inZ && ((x1 > Z1 && x0 <= 1 && zaunAn(welt, x, y, z, 3)) || (x0 < Z0 && x1 >= 0 && zaunAn(welt, x, y, z, 1)))) return true;
  return inX && ((z1 > Z1 && z0 <= 1 && zaunAn(welt, x, y, z, 2)) || (z0 < Z0 && z1 >= 0 && zaunAn(welt, x, y, z, 0)));
}
// Höchste Oberseite unter den Füßen, auf der der Körper beim Fallen nach n landet
function landung(welt, k, n) {
  const b = k.b; let hoch = -1e9;
  for (let y = Math.floor(n - E) - (zaunHoch > 1 ? 2 : 0), bis = Math.floor(k.y + E); y <= bis; y++) for (let z = Math.floor(k.z - b + E); z <= Math.floor(k.z + b - E); z++) for (let x = Math.floor(k.x - b + E); x <= Math.floor(k.x + b - E); x++) {
    const q = welt.roh(x, y, z); if (D.FORM[q] === D.F_BAU) continue; const o = y + (D.FORM[q] >= D.F_ZAUN ? zaunHoch : D.HOEHE[q]);
    if (D.FEST[q] && o > hoch && o > n - 2 * E && o <= k.y + 2 * E && (D.FORM[q] < D.F_ZAUN || zaunTrifft(welt, x, y, z, q, k.x - b - x, k.z - b - z, k.x + b - x, k.z + b - z))) hoch = o;
  }
  return hoch > -1e9 ? hoch : Math.floor(n - E) + 1;
}

// Körper k: x,y,z (Mitte der Füße), vx,vy,vz, b (halbe Breite), h (Höhe). Über Zäune kommt nur der Spieler: für Landtiere (k.zaunHoch) reichen sie weit hinauf
export function bewege(welt, k, dt) { zaunHoch = k.zaunHoch || 1; bewegt(welt, k, dt); zaunHoch = 1; }
function bewegt(welt, k, dt) {
  const b = k.b, h = k.h, l = k.laub === true, stand = k.amBoden, ax = k.x, az = k.z, wx = k.vx, wz = k.vz;
  k.stoss = false; k.amBoden = false;
  let d = k.vx * dt;
  if (d !== 0) { const e = bauWeg(welt, k, 0, d); if (e !== d) { d = e; k.vx = 0; k.stoss = true; k.zaun = false; } }
  if (d !== 0) {
    const n = k.x + d, s = d > 0 ? n + b : n - b;
    if (frei(welt, d > 0 ? s - d : s, k.y + E, k.z - b + E, d > 0 ? s : s - d, k.y + h - E, k.z + b - E, l, true)) k.x = n;
    else { const q = d > 0 ? Math.floor(s) - b - E : Math.floor(s) + 1 + b + E; if (!amZaun || (d > 0 ? q > k.x : q < k.x)) k.x = q; k.vx = 0; k.stoss = true; k.zaun = amZaun; }
  }
  d = k.vz * dt;
  if (d !== 0) { const e = bauWeg(welt, k, 2, d); if (e !== d) { d = e; k.vz = 0; k.stoss = true; k.zaun = false; } }
  if (d !== 0) {
    const n = k.z + d, s = d > 0 ? n + b : n - b;
    if (frei(welt, k.x - b + E, k.y + E, d > 0 ? s - d : s, k.x + b - E, k.y + h - E, d > 0 ? s : s - d, l, true)) k.z = n;
    else { const q = d > 0 ? Math.floor(s) - b - E : Math.floor(s) + 1 + b + E; if (!amZaun || (d > 0 ? q > k.z : q < k.z)) k.z = q; k.vz = 0; k.stoss = true; k.zaun = amZaun; }
  }
  // Kleine Stufen nimmt man im Gehen: Treppen, Stufen, das Bett
  if (k.stoss && stand && k.tritt > 0 && k.vy <= 0.01) {
    const nx = ax + wx * dt, nz = az + wz * dt, o = trittHoehe(welt, k, nx, nz);
    if (o > 0 && frei(welt, nx - b + E, o + E, nz - b + E, nx + b - E, o + h - E, nz + b - E, l) && frei(welt, ax - b + E, o + E, az - b + E, ax + b - E, o + h - E, az + b - E, l)) { k.hub = (k.hub || 0) + o - k.y; k.x = nx; k.z = nz; k.y = o; k.vx = wx; k.vz = wz; k.stoss = false; }
  }
  d = k.vy * dt; let baut = false; if (d !== 0) { const e = bauWeg(welt, k, 1, d); if (e !== d) { d = e; baut = true; } }
  if (d > 0 && k.vy > 0) {
    const n = k.y + d, s = n + h;
    if (frei(welt, k.x - b + E, s, k.z - b + E, k.x + b - E, s, k.z + b - E, l, true)) { k.y = n; if (baut) k.vy = 0; }
    else { k.y = Math.floor(s) - h - E; k.vy = 0; }
  } else {
    const n = k.y + d;
    if (frei(welt, k.x - b + E, n - E, k.z - b + E, k.x + b - E, d < -0.5 ? k.y : n - E, k.z + b - E, l, true)) { k.y = n; if (baut) { if (k.vy <= 0) k.amBoden = true; k.vy = 0; } }
    else { k.y = landung(welt, k, n); k.vy = 0; k.amBoden = true; }
  }
}

// Sichtbarer Kasten der Fackel in Blockkoordinaten, je Lage
const FK = [[0.4, 0, 0.4, 0.2, 0.63, 0.2], [0, 0.18, 0.38, 0.33, 0.64, 0.24], [0.67, 0.18, 0.38, 0.33, 0.64, 0.24], [0.38, 0.18, 0, 0.24, 0.64, 0.33], [0.38, 0.18, 0.67, 0.24, 0.64, 0.33]];
export const traegtBei = (welt, x, y, z, r) => { const a = r < 0 ? x : x + RX[r], u = r < 0 ? y - 1 : y, c = r < 0 ? z : z + RZ[r]; return D.traegt(welt.roh(a, u, c), welt.zusatz(a, u, c), r); };
export function lageBei(welt, x, y, z) { return fackelLage(r => traegtBei(welt, x, y, z, r)); }
const FORMKASTEN = [null, null, [0, 0, 0, 1, D.BETTHOEHE, 1], [0.15, 0, 0.15, 0.7, 0.7, 0.7], null, [0.06, -0.06, 0.06, 0.88, 0.1, 0.88], [0, 0, 0, 1, 1 / 16, 1], [0.12, 0, 0.12, 0.76, 0.5, 0.76], [0.15, 0.1, 0.15, 0.7, 0.9, 0.7]], FELDHOCH = [0.35, 0.55, 0.85, 0.95];
const zk = [0, 0, 0, 1, 1, 1], TK = [[0, 0.15, 0.4, 1, 0.85, 0.2], [0.4, 0.15, 0, 0.2, 0.85, 1]];
function zaunkasten(welt, x, y, z) { const h = r => zaunAn(welt, x, y, z, r); zk[0] = h(1) ? 0 : Z0; zk[2] = h(0) ? 0 : Z0; zk[3] = (h(3) ? 1 : Z1) - zk[0]; zk[5] = (h(2) ? 1 : Z1) - zk[2]; return zk; }
const fk = [0, 0, 0, 1, 1, 1];
const HOCHKASTEN = [0.15, 0, 0.15, 0.7, 1, 0.7], LIANENKASTEN = [[0, 0, 0, 1, 1, 0.1], [0, 0, 0, 0.1, 1, 1], [0, 0, 0.9, 1, 1, 0.1], [0.9, 0, 0, 0.1, 1, 1]];
const GANZ = [0, 0, 0, 1, 1, 1];
export function kasten(welt, x, y, z) {
  const b = welt.roh(x, y, z), f = D.FORM[b];
  if (f >= D.F_FELD) { if (f === D.F_BAU) { const s = welt.zusatz(x, y, z); if (s < 0) return GANZ; quader(welt, x, y, z); return umriss(s, nachbarBau); } if (f === D.F_ZAUN) return zaunkasten(welt, x, y, z); if (f === D.F_TOR) return TK[b === D.TOR_X || b === D.TOR_X_OFFEN ? 0 : 1]; fk[4] = FELDHOCH[D.STUFE[b]]; return fk; }
  return f === D.F_FACKEL ? FK[Math.max(0, lageBei(welt, x, y, z))] : f === D.F_LIANE ? LIANENKASTEN[D.WANDSEITE[b]] : f === D.F_TEPPICH ? [0, 0, 0, 1, D.DICKE[b] / 16, 1] : D.HOCH[b] ? HOCHKASTEN : FORMKASTEN[f];
}

// block: Blocknummer oder Gegenstand eines Bauteils; roh: Byte; hx, hy, hz: getroffener Punkt im Feld
export const treffer = { da: false, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, block: 0, roh: 0, weit: 0, hx: 0, hy: 0, hz: 0 };

// Schnitt eines Strahls mit einem Quader; Entfernung oder -1
export function strahlKasten(ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
  let a = 0, b = 1e9;
  if (Math.abs(dx) < 1e-9) { if (ox < x0 || ox > x1) return -1; } else { const p = (x0 - ox) / dx, q = (x1 - ox) / dx; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
  if (Math.abs(dy) < 1e-9) { if (oy < y0 || oy > y1) return -1; } else { const p = (y0 - oy) / dy, q = (y1 - oy) / dy; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
  if (Math.abs(dz) < 1e-9) { if (oz < z0 || oz > z1) return -1; } else { const p = (z0 - oz) / dz, q = (z1 - oz) / dz; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
  return a <= b ? a : -1;
}

export function strahl(welt, ox, oy, oz, dx, dy, dz, reichweite) {
  const t = treffer;
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const ax = Math.abs(1 / (dx || 1e-12)), ay = Math.abs(1 / (dy || 1e-12)), az = Math.abs(1 / (dz || 1e-12));
  let tx = (dx > 0 ? x + 1 - ox : ox - x) * ax, ty = (dy > 0 ? y + 1 - oy : oy - y) * ay, tz = (dz > 0 ? z + 1 - oz : oz - z) * az;
  let weit = 0; t.nx = t.ny = t.nz = 0; t.da = false;
  while (weit <= reichweite) {
    const roh = welt.roh(x, y, z), b = D.ART[roh];
    if (b !== D.LUFT && b !== D.WASSER) {
      let ja = welt.bereit(x, z);
      if (ja && D.FORM[roh] === D.F_BAU) {          // Bauteil: der nächste getroffene Quader bestimmt auch die Seite
        let n = null, w = 1e9; for (const q of quader(welt, x, y, z)) { const v = strahlKasten(ox, oy, oz, dx, dy, dz, x + q[0] / 16, y + q[1] / 16, z + q[2] / 16, x + q[3] / 16, y + q[4] / 16, z + q[5] / 16); if (v >= 0 && v < w) { w = v; n = q; } }
        ja = n !== null && w <= reichweite;
        if (ja) {
          weit = w; const p = [(ox + dx * w - x) * 16, (oy + dy * w - y) * 16, (oz + dz * w - z) * 16], r = [dx, dy, dz]; let a = 0, nah = 1e9; for (let i = 0; i < 3; i++) if (r[i] !== 0) { const e = Math.abs(p[i] - n[r[i] > 0 ? i : i + 3]); if (e < nah) { nah = e; a = i; } }
          t.nx = a === 0 ? -sx : 0; t.ny = a === 1 ? -sy : 0; t.nz = a === 2 ? -sz : 0;
        }
      } else if (ja && D.FORM[b] !== 0) {
        const f = kasten(welt, x, y, z), w = strahlKasten(ox, oy, oz, dx, dy, dz, x + f[0], y + f[1], z + f[2], x + f[0] + f[3], y + f[1] + f[4], z + f[2] + f[5]);
        ja = w >= 0 && w <= reichweite; if (ja) weit = w;
      }
      if (ja) { t.da = true; t.x = x; t.y = y; t.z = z; t.block = D.FORM[roh] === D.F_BAU || roh === D.BAU_VOLL ? welt.block(x, y, z) : b; t.roh = roh; t.weit = weit; t.hx = ox + dx * weit - x; t.hy = oy + dy * weit - y; t.hz = oz + dz * weit - z; return t; }
    }
    if (tx < ty && tx < tz) { x += sx; weit = tx; tx += ax; t.nx = -sx; t.ny = 0; t.nz = 0; }
    else if (ty < tz) { y += sy; weit = ty; ty += ay; t.nx = 0; t.ny = -sy; t.nz = 0; }
    else { z += sz; weit = tz; tz += az; t.nx = 0; t.ny = 0; t.nz = -sz; }
  }
  return t;
}
