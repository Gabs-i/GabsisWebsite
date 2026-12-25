// Kollision gegen Blöcke und Blickstrahl. Arbeitet auf vorhandenen Objekten, erzeugt keine neuen.
import * as D from './daten.js';
import { fackelLage } from './netz.js';

const E = 1e-4;

// laub = true: Laub hält nicht auf (fliegende Singvögel schlüpfen durch die Kronen)
export function frei(welt, x0, y0, z0, x1, y1, z1, laub = false) {
  for (let y = Math.floor(y0) - (zaunHoch > 1 ? 2 : 0); y <= Math.floor(y1); y++) for (let z = Math.floor(z0); z <= Math.floor(z1); z++) for (let x = Math.floor(x0); x <= Math.floor(x1); x++) {
    const q = welt.roh(x, y, z); if (D.FEST[q] === 0 || (laub && D.LAUB[q] === 1)) continue; amZaun = D.FORM[q] >= D.F_ZAUN;
    if (y0 >= y + (amZaun ? zaunHoch : D.HOEHE[q])) continue; if (!amZaun || zaunTrifft(welt, x, y, z, q, x0 - x, z0 - z, x1 - x, z1 - z)) return false;
  }
  return true;
}
// Zäune und Tore füllen ihre Zelle nur zum Teil: Pfosten in der Mitte, Latten zu den Nachbarn
const Z0 = 0.375, Z1 = 0.625; let amZaun = false, zaunHoch = 1;   // amZaun: das letzte Hindernis war ein Zaun. zaunHoch: so hoch ist er für den, der sich gerade bewegt
function zaunTrifft(welt, x, y, z, q, x0, z0, x1, z1) {
  const inX = x1 > Z0 && x0 < Z1, inZ = z1 > Z0 && z0 < Z1;
  if (q === D.TOR_X) return inZ && x1 >= 0 && x0 <= 1; if (q === D.TOR_Z) return inX && z1 >= 0 && z0 <= 1;
  if (inX && inZ) return true;
  if (inZ && ((x1 > Z1 && x0 <= 1 && D.ZAUNHALT[welt.roh(x + 1, y, z)]) || (x0 < Z0 && x1 >= 0 && D.ZAUNHALT[welt.roh(x - 1, y, z)]))) return true;
  return inX && ((z1 > Z1 && z0 <= 1 && D.ZAUNHALT[welt.roh(x, y, z + 1)] === 1) || (z0 < Z0 && z1 >= 0 && D.ZAUNHALT[welt.roh(x, y, z - 1)] === 1));
}
// Höchste Oberseite unter den Füßen, auf der der Körper beim Fallen nach n landet
function landung(welt, k, n) {
  const b = k.b; let hoch = -1e9;
  for (let y = Math.floor(n - E) - (zaunHoch > 1 ? 2 : 0), bis = Math.floor(k.y + E); y <= bis; y++) for (let z = Math.floor(k.z - b + E); z <= Math.floor(k.z + b - E); z++) for (let x = Math.floor(k.x - b + E); x <= Math.floor(k.x + b - E); x++) {
    const q = welt.roh(x, y, z), o = y + (D.FORM[q] >= D.F_ZAUN ? zaunHoch : D.HOEHE[q]);
    if (D.FEST[q] && o > hoch && o > n - 2 * E && o <= k.y + 2 * E && (D.FORM[q] < D.F_ZAUN || zaunTrifft(welt, x, y, z, q, k.x - b - x, k.z - b - z, k.x + b - x, k.z + b - z))) hoch = o;
  }
  return hoch > -1e9 ? hoch : Math.floor(n - E) + 1;
}

// Körper k: x,y,z (Mitte der Füße), vx,vy,vz, b (halbe Breite), h (Höhe). Über Zäune kommt nur der Spieler: für Landtiere (k.zaunHoch) reichen sie weit hinauf
export function bewege(welt, k, dt) { zaunHoch = k.zaunHoch || 1; bewegt(welt, k, dt); zaunHoch = 1; }
function bewegt(welt, k, dt) {
  const b = k.b, h = k.h, l = k.laub === true;
  k.stoss = false; k.amBoden = false;
  let d = k.vx * dt;
  if (d !== 0) {
    const n = k.x + d, s = d > 0 ? n + b : n - b;
    if (frei(welt, d > 0 ? s - d : s, k.y + E, k.z - b + E, d > 0 ? s : s - d, k.y + h - E, k.z + b - E, l)) k.x = n;
    else { const q = d > 0 ? Math.floor(s) - b - E : Math.floor(s) + 1 + b + E; if (!amZaun || (d > 0 ? q > k.x : q < k.x)) k.x = q; k.vx = 0; k.stoss = true; k.zaun = amZaun; }
  }
  d = k.vz * dt;
  if (d !== 0) {
    const n = k.z + d, s = d > 0 ? n + b : n - b;
    if (frei(welt, k.x - b + E, k.y + E, d > 0 ? s - d : s, k.x + b - E, k.y + h - E, d > 0 ? s : s - d, l)) k.z = n;
    else { const q = d > 0 ? Math.floor(s) - b - E : Math.floor(s) + 1 + b + E; if (!amZaun || (d > 0 ? q > k.z : q < k.z)) k.z = q; k.vz = 0; k.stoss = true; k.zaun = amZaun; }
  }
  d = k.vy * dt;
  if (d > 0) {
    const n = k.y + d, s = n + h;
    if (frei(welt, k.x - b + E, s, k.z - b + E, k.x + b - E, s, k.z + b - E, l)) k.y = n;
    else { k.y = Math.floor(s) - h - E; k.vy = 0; }
  } else {
    const n = k.y + d;
    if (frei(welt, k.x - b + E, n - E, k.z - b + E, k.x + b - E, d < -0.5 ? k.y : n - E, k.z + b - E, l)) k.y = n;
    else { k.y = landung(welt, k, n); k.vy = 0; k.amBoden = true; }
  }
}

// Sichtbarer Kasten der Fackel in Blockkoordinaten, je Lage
const FK = [[0.4, 0, 0.4, 0.2, 0.63, 0.2], [0, 0.18, 0.38, 0.33, 0.64, 0.24], [0.67, 0.18, 0.38, 0.33, 0.64, 0.24], [0.38, 0.18, 0, 0.24, 0.64, 0.33], [0.38, 0.18, 0.67, 0.24, 0.64, 0.33]];
export function lageBei(welt, x, y, z) { return fackelLage(welt.roh(x, y - 1, z), welt.roh(x + 1, y, z), welt.roh(x - 1, y, z), welt.roh(x, y, z + 1), welt.roh(x, y, z - 1)); }
const FORMKASTEN = [null, null, [0, 0, 0, 1, D.BETTHOEHE, 1], [0.15, 0, 0.15, 0.7, 0.7, 0.7], null, [0.06, -0.06, 0.06, 0.88, 0.1, 0.88], [0, 0, 0, 1, 1 / 16, 1], [0.12, 0, 0.12, 0.76, 0.5, 0.76], [0.15, 0.1, 0.15, 0.7, 0.9, 0.7]], FELDHOCH = [0.35, 0.55, 0.85, 0.95];
const zk = [0, 0, 0, 1, 1, 1], TK = [[0, 0.15, 0.4, 1, 0.85, 0.2], [0.4, 0.15, 0, 0.2, 0.85, 1]];
function zaunkasten(welt, x, y, z) { const h = (a, c) => D.ZAUNHALT[welt.roh(x + a, y, z + c)]; zk[0] = h(-1, 0) ? 0 : Z0; zk[2] = h(0, -1) ? 0 : Z0; zk[3] = (h(1, 0) ? 1 : Z1) - zk[0]; zk[5] = (h(0, 1) ? 1 : Z1) - zk[2]; return zk; }
const fk = [0, 0, 0, 1, 1, 1];
const HOCHKASTEN = [0.15, 0, 0.15, 0.7, 1, 0.7], LIANENKASTEN = [[0, 0, 0, 1, 1, 0.1], [0, 0, 0, 0.1, 1, 1], [0, 0, 0.9, 1, 1, 0.1], [0.9, 0, 0, 0.1, 1, 1]];
export function kasten(welt, x, y, z) {
  const b = welt.roh(x, y, z), f = D.FORM[b];
  if (f >= D.F_FELD) { if (f === D.F_ZAUN) return zaunkasten(welt, x, y, z); if (f === D.F_TOR) return TK[b === D.TOR_X || b === D.TOR_X_OFFEN ? 0 : 1]; fk[4] = FELDHOCH[D.STUFE[b]]; return fk; }
  return f === D.F_FACKEL ? FK[Math.max(0, lageBei(welt, x, y, z))] : f === D.F_LIANE ? LIANENKASTEN[D.WANDSEITE[b]] : f === D.F_TEPPICH ? [0, 0, 0, 1, D.DICKE[b] / 16, 1] : D.HOCH[b] ? HOCHKASTEN : FORMKASTEN[f];
}

export const treffer = { da: false, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, block: 0, weit: 0 };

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
    const b = welt.block(x, y, z);
    if (b !== D.LUFT && b !== D.WASSER) {
      let ja = welt.bereit(x, z);
      if (ja && D.FORM[b] !== 0) {
        const f = kasten(welt, x, y, z), w = strahlKasten(ox, oy, oz, dx, dy, dz, x + f[0], y + f[1], z + f[2], x + f[0] + f[3], y + f[1] + f[4], z + f[2] + f[5]);
        ja = w >= 0 && w <= reichweite; if (ja) weit = w;
      }
      if (ja) { t.da = true; t.x = x; t.y = y; t.z = z; t.block = b; t.weit = weit; return t; }
    }
    if (tx < ty && tx < tz) { x += sx; weit = tx; tx += ax; t.nx = -sx; t.ny = 0; t.nz = 0; }
    else if (ty < tz) { y += sy; weit = ty; ty += ay; t.nx = 0; t.ny = -sy; t.nz = 0; }
    else { z += sz; weit = tz; tz += az; t.nx = 0; t.ny = 0; t.nz = -sz; }
  }
  return t;
}
