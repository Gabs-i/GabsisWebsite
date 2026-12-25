// Halt von Fackeln und Pflanzen: wo sie gesetzt werden dürfen und wann sie abfallen.
import * as D from './daten.js';
import { lageBei, traegtBei } from './physik.js';

export const LX = [0, -1, 0, 1], LZ = [-1, 0, 1, 0];         // Richtung der Wand einer Liane
// Hat der Block mit dem Byte b an dieser Stelle Halt?
export function haelt(welt, x, y, z, b) {
  const art = D.ART[b], unten = welt.roh(x, y - 1, z);
  switch (D.FORM[b]) {
    case D.F_FACKEL: return lageBei(welt, x, y, z) >= 0;
    case D.F_LIANE: return D.HALT[welt.roh(x + LX[D.WANDSEITE[b]], y, z + LZ[D.WANDSEITE[b]])] === 1 || welt.roh(x, y + 1, z) === b;
    case D.F_HAENGT: { const o = welt.roh(x, y + 1, z); return D.HALT[o] === 1 || o === b; }
    case D.F_QUADER: return art === D.BAUMPILZ ? D.HALT[welt.roh(x + LX[D.WANDSEITE[b]], y, z + LZ[D.WANDSEITE[b]])] === 1 : D.HALT[unten] === 1;
    case D.F_BAU: {                                  // Leitern brauchen eine Wand, Türen Boden und ihre andere Hälfte
      const s = welt.zusatz(x, y, z); if (s >= 0 && D.artVon(s) === D.LEITER) return traegtBei(welt, x, y, z, D.lageVon(s) & 3); if (s < 0 || D.artVon(s) !== D.TUER) return true; const oben = D.lageVon(s) & D.OBENHAELFTE, n = welt.zusatz(x, y + (oben ? -1 : 1), z);
      return n >= 0 && (n & 511) === (s & 511) && (oben !== 0 || (D.FEST[unten] === 1 && (unten !== D.BAU_OFFEN || D.artVon(welt.zusatz(x, y - 1, z)) === D.GANZ)));
    }
    case D.F_SEEROSE: return D.NASS[unten] === 1;
    case D.F_TEPPICH: return D.HALT[unten] === 1;
    case D.F_FELD: return D.ART[unten] === D.ACKER;
    case D.F_KREUZ:
      if (D.HOCH[b]) { if (D.IST_OBEN[b]) return unten === art; if (welt.roh(x, y + 1, z) !== D.OBERTEIL[art]) return false; }
      return D.NASS[b] ? D.HALT[unten] === 1 : D.ERDIG[unten] === 1 || (D.UFER[b] === 1 && D.HALT[unten] === 1);
  }
  return true;
}
// Setzbares Byte für diese Pflanze an der freien Stelle (nx, nz = angeklickte Seite), oder -1
export function setzbar(welt, id, x, y, z, nx, nz) {
  const da = welt.roh(x, y, z), frei = q => q === D.LUFT || D.WEICHT[q] === 1;
  if (id === D.SEEGRAS_NIEDRIG || id === D.SEEGRAS_HOCH) return da === D.WASSER && welt.flussstufe(x, y, z) < 0 && D.HALT[welt.roh(x, y - 1, z)] && (id === D.SEEGRAS_NIEDRIG || welt.roh(x, y + 1, z) === D.WASSER) ? id : -1;
  if (!frei(da) || (da === D.WASSER && D.FORM[id] === D.F_FELD)) return -1;
  if (D.WANDBYTE[id]) {
    if (nx || nz) for (let r = 0; r < 4; r++) if (LX[r] === -nx && LZ[r] === -nz && D.HALT[welt.roh(x - nx, y, z - nz)]) return D.WANDBYTE[id][r];
    const oben = welt.roh(x, y + 1, z); return D.ART[oben] === id && id !== D.BAUMPILZ ? oben : -1;
  }
  if (D.HOCH[id]) { if (y + 1 >= D.CH || !frei(welt.roh(x, y + 1, z))) return -1; const u = welt.roh(x, y - 1, z); return D.ERDIG[u] || (D.UFER[id] && D.HALT[u]) ? id : -1; }
  return haelt(welt, x, y, z, id) ? id : -1;
}
