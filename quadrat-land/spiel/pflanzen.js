// Halt von Fackeln und Pflanzen: wo sie gesetzt werden dürfen und wann sie abfallen.
import * as D from './daten.js';
import { lageBei } from './physik.js';

export const LX = [0, -1, 0, 1], LZ = [-1, 0, 1, 0];         // Richtung der Wand einer Liane
// Hat der Block mit dem Byte b an dieser Stelle Halt?
export function haelt(welt, x, y, z, b) {
  const art = D.ART[b], unten = welt.roh(x, y - 1, z);
  switch (D.FORM[b]) {
    case D.F_FACKEL: return lageBei(welt, x, y, z) >= 0;
    case D.F_LIANE: return D.HALT[welt.roh(x + LX[b >> 6], y, z + LZ[b >> 6])] === 1 || welt.roh(x, y + 1, z) === b;
    case D.F_SEEROSE: return D.NASS[unten] === 1;
    case D.F_TEPPICH: return D.HALT[unten] === 1;
    case D.F_KREUZ:
      if (D.HOCH[b]) { if (b & D.OBEN) return unten === art; if (welt.roh(x, y + 1, z) !== (art | D.OBEN)) return false; }
      return D.NASS[b] ? D.HALT[unten] === 1 : D.ERDIG[unten] === 1;
  }
  return true;
}
// Setzbares Byte für diese Pflanze an der freien Stelle (nx, nz = angeklickte Seite), oder -1
export function setzbar(welt, id, x, y, z, nx, nz) {
  const da = welt.roh(x, y, z), frei = q => q === D.LUFT || D.WEICHT[q] === 1;
  if (id === D.SEEGRAS_NIEDRIG || id === D.SEEGRAS_HOCH) return da === D.WASSER && D.HALT[welt.roh(x, y - 1, z)] && (id === D.SEEGRAS_NIEDRIG || welt.roh(x, y + 1, z) === D.WASSER) ? id : -1;
  if (!frei(da)) return -1;
  if (id === D.LIANE) {
    if (nx || nz) for (let r = 0; r < 4; r++) if (LX[r] === -nx && LZ[r] === -nz && D.HALT[welt.roh(x - nx, y, z - nz)]) return id | r << 6;
    const oben = welt.roh(x, y + 1, z); return D.ART[oben] === D.LIANE ? oben : -1;
  }
  if (id === D.GRAS_HOCH && (y + 1 >= D.CH || !frei(welt.roh(x, y + 1, z)))) return -1;
  if (id === D.GRAS_HOCH) return D.ERDIG[welt.roh(x, y - 1, z)] ? id : -1;
  return haelt(welt, x, y, z, id) ? id : -1;
}
