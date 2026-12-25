// Fernsicht: vereinfachte Landschaft jenseits der geladenen Chunks. Der Worker tastet das Gelände grob ab und baut daraus
// ein kleines Netz je Feld; gezeichnet wird es nur dort, wo noch kein echter Chunk liegt.
import * as D from './daten.js';
import { hash, zufall, WALD, WUESTE, SCHNEEGEBIET, FICHTENWALD, GLETSCHER, ALPEN, BERGE, WIESE, SEE } from './welt-gen.js';

const M = D.MEER, N = 16;                           // Säulen je Feldseite
export const ECKE = 12;                             // Bytes je Ecke: x y z Seite als Int16, r g b Art
// Durchschnittsfarben aller Blöcke: je Block oben und Seite
export function blockfarben(kacheln, T) {
  const aus = new Uint8Array(256 * 6), mittel = new Map();
  const farbe = k => { let f = mittel.get(k); if (f) return f; let r = 0, g = 0, b = 0, w = 0; for (let p = k * T * T * 4, e = p + T * T * 4; p < e; p += 4) { const a = kacheln[p + 3]; r += kacheln[p] * a; g += kacheln[p + 1] * a; b += kacheln[p + 2] * a; w += a; } mittel.set(k, f = w ? [r / w, g / w, b / w] : [128, 128, 128]); return f; };
  for (let i = 0; i < 256; i++) { const b = D.BLOECKE[i]; if (b && b.k) { aus.set(farbe(b.k[0]), i * 6); aus.set(farbe(b.k[2]), i * 6 + 3); } }
  return aus;
}
const STAMM = [92, 74, 58], RX = [1, -1, 0, 0], RZ = [0, 0, 1, -1], SEITE = [0, 1, 4, 5];

// Feld mit Schrittweite s (4, 8, 16 oder 32 Blöcke) an der Stelle tx, tz (in Feldern) bauen
export function fernfeld(gen, s, tx, tz, farben) {
  const B = N + 2, h = new Int16Array(B * B), hoch = new Int16Array(B * B), bio = new Uint8Array(B * B), ob = new Uint8Array(B * B), un = new Uint8Array(B * B), ton = new Float32Array(B * B * 3), t3 = [1, 1, 1];
  const x0 = tx * N * s, z0 = tz * N * s, wald = gen.waldanteil ? null : { [WALD]: 0.6, [FICHTENWALD]: 0.8, [SCHNEEGEBIET]: 0.2, [BERGE]: 0.2, [WIESE]: 0.04 };
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const q = j * B + i, x = x0 + (i - 1) * s + (s >> 1), z = z0 + (j - 1) * s + (s >> 1); h[q] = gen.spalte(x, z); bio[q] = gen.biom; gen.tonHier(t3); ton.set(t3, q * 3);
    if (gen.kk) { gen.kk[q] = gen.kalk ? 1 : 0; gen.aa[q] = 0; gen.ff[q] = (gen.fluss < 0.03 ? 1 : 0) | (gen.bach ? 2 : 0) | (gen.steppe > 0.3 ? 4 : 0); }
  }
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const q = j * B + i, y = h[q], b = bio[q], x = x0 + (i - 1) * s + (s >> 1), z = z0 + (j - 1) * s + (s >> 1); hoch[q] = y < M ? M + 1 : y + 1; if (y < M) { ob[q] = D.WASSER; un[q] = D.WASSER; if (b === SCHNEEGEBIET) ob[q] = D.EIS; continue; }
    if (gen.kk) {
      const n = gen.n, hang = Math.max(Math.abs(h[q - (i ? 1 : 0)] - h[q + (i < B - 1 ? 1 : 0)]), Math.abs(h[q - (j ? B : 0)] - h[q + (j < B - 1 ? B : 0)])) / s * 1.3; gen.nass = y <= M + 1;
      gen.decke(b, y, hang, n[2].z2(x / 13 + 200, z / 13), n[4].z2(x / 19 + 70, z / 19), x, z, q, M); ob[q] = gen.o[0]; un[q] = hang > 4 ? gen.o[3] : gen.o[0];
    } else { ob[q] = un[q] = b === WUESTE ? D.SAND : b === SCHNEEGEBIET || b === GLETSCHER || (b === ALPEN && y > 110) ? D.SCHNEE : b === BERGE && y > 90 || b === ALPEN ? D.STEIN : y <= M + 1 && b !== SEE ? D.SAND : D.GRAS; }
  }
  let v = new DataView(new ArrayBuffer(ECKE * 4 * 1024)), o = 0, unten = 999, oben = 0;
  // Rechteck: Seite wie im Chunknetz (0 +x, 1 -x, 2 oben, 4 +z, 5 -z); farbe[3], art 0 Land, 1 Wasser
  const flaeche = (f, x, y, z, b, hh, t, r, g, bl, art) => {
    if (o + ECKE * 4 > v.byteLength) { const n = new Uint8Array(v.byteLength * 2); n.set(new Uint8Array(v.buffer)); v = new DataView(n.buffer); }
    for (let e = 0; e < 4; e++) {
      const su = e === 1 || e === 2 ? 1 : 0, sv = e >= 2 ? 1 : 0; let a = x, c = y, d = z;
      if (f === 2) { a += su * b; d += (1 - sv) * t; } else if (f === 0) { d += (1 - su) * t; c += sv * hh; } else if (f === 1) { d += su * t; c += sv * hh; } else if (f === 4) { a += su * b; c += sv * hh; } else { a += (1 - su) * b; c += sv * hh; }
      v.setInt16(o, Math.round(a * 8), true); v.setInt16(o + 2, Math.round(c * 8), true); v.setInt16(o + 4, Math.round(d * 8), true); v.setInt16(o + 6, f, true); v.setUint8(o + 8, Math.min(255, r)); v.setUint8(o + 9, Math.min(255, g)); v.setUint8(o + 10, Math.min(255, bl)); v.setUint8(o + 11, art); o += ECKE;
    }
  };
  const kasten = (x, y, z, b, hh, t, F, k) => { const r = F[0] * k, g = F[1] * k, bl = F[2] * k; flaeche(2, x, y + hh, z, b, 0, t, r, g, bl, 2); flaeche(0, x + b, y, z, 0, hh, t, r, g, bl, 2); flaeche(1, x, y, z, 0, hh, t, r, g, bl, 2); flaeche(4, x, y, z + t, b, hh, 0, r, g, bl, 2); flaeche(5, x, y, z, b, hh, 0, r, g, bl, 2); oben = Math.max(oben, y + hh); };
  const F = [0, 0, 0], lade = (b, seite, q, laub) => {
    const p = b * 6 + seite * 3; for (let k = 0; k < 3; k++) F[k] = farben[p + k]; const an = laub ? 0.5 : Math.max(0, Math.min(1, (F[1] - Math.max(F[0], F[2]) * 0.94) / 255 * 9));
    for (let k = 0; k < 3; k++) F[k] = Math.min(255, F[k] * (1 + (ton[q * 3 + k] - 1) * an)); return F;
  };
  const weit = s > 16;                              // ganz weit weg: je Säule zwei breite Baumgruppen
  for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
    const q = j * B + i, y = hoch[q], x = (i - 1) * s, z = (j - 1) * s, r = hash(gen.seed, x0 + x, 77, z0 + z), nass = ob[q] === D.WASSER; if (y < unten) unten = y; if (y > oben) oben = y;
    lade(ob[q], 0, q, false); const hell = 0.975 + (r & 15) / 300; flaeche(2, x, nass ? y - 0.1 : y, z, s, 0, s, F[0] * hell, F[1] * hell, F[2] * hell, nass ? 1 : 0);
    if (!nass) {
      lade(un[q], ob[q] === un[q] && !D.ERDIG[ob[q]] ? 1 : 0, q, false); const k = 0.93 * hell;
      for (let d = 0; d < 4; d++) {
        const rand = (d === 0 && i === N) || (d === 1 && i === 1) || (d === 2 && j === N) || (d === 3 && j === 1), u = Math.min(hoch[q + RX[d] + RZ[d] * B], rand ? y - s * 0.75 : 999); if (u >= y) continue;   // Schürze am Feldrand gegen Lücken
        const f = SEITE[d]; flaeche(f, f === 0 ? x + s : x, u, f === 4 ? z + s : z, s, y - u, s, F[0] * k, F[1] * k, F[2] * k, 0);
      }
      // Bäume als grobe Kronen
      const p = gen.waldanteil ? gen.waldanteil(bio[q], h[q]) : wald[bio[q]] || 0; if (p <= 0 || (ob[q] === D.SCHNEE && bio[q] === ALPEN)) continue;
      if (s === 4 && (r >> 4 & 3)) continue;         // bei feiner Abtastung trägt nur jede vierte Säule einen Baum
      for (let n = 0; n < (s > 8 ? 2 : 1); n++) {
        const w = hash(r, n, 5, 1); if (w % 1000 / 1000 >= p) continue; const [laub, spitz, hh] = gen.waldanteil ? gen.fernbaum(bio[q], zufall(r, n, 6, 2)) : [bio[q] === WALD ? D.EICHENLAUB : D.FICHTENNADELN, bio[q] !== WALD, 14];
        lade(laub, 0, q, true); if (weit) { const g = 16 + (w >> 10 & 7), H = hh * 0.85, a = x + n * 15 + (w >> 13 & 3) - 2, c = z + (n ? 14 : 0) + (w >> 15 & 3); lade(laub, 0, q, true); kasten(a, y, c, g, H, g, F, spitz ? 0.78 : 0.86); continue; } const g = s > 8 ? 9 : 7, frei = s > 8 ? 0 : s === 8 ? 1 : -3, a = x + (s > 8 ? n * 7 : frei * (w >> 10 & 7) / 8), c = z + (s > 8 ? (w >> 12 & 7) : frei * (w >> 14 & 7) / 8), H = hh * (0.8 + (w >> 17 & 7) / 18), dunkel = 0.8 + (w >> 20 & 7) / 40, m = g / 2;
        if (spitz) {
          const L = [F[0], F[1], F[2]]; if (s < 16) kasten(a + m - 0.5, y, c + m - 0.5, 1, 2.5, 1, STAMM, 1);
          if (s > 4) { kasten(a, y + 2, c, g, H * 0.42, g, L, dunkel * 0.9); kasten(a + g * 0.18, y + 2 + H * 0.42, c + g * 0.18, g * 0.64, H * 0.33, g * 0.64, L, dunkel); if (s === 8) kasten(a + g * 0.34, y + 2 + H * 0.75, c + g * 0.34, g * 0.32, H * 0.25, g * 0.32, L, dunkel * 1.06); }
          else for (let e = 0; e < 5; e++) { const b = [3.4, 2.7, 2.1, 1.4, 0.7][e]; kasten(a + m - b, y + 2 + H * e * 0.19, c + m - b, b * 2, H * 0.19, b * 2, L, dunkel * (0.88 + e * 0.05)); }
        } else {
          const L = [F[0], F[1], F[2]]; if (s < 16) kasten(a + m - 0.5, y, c + m - 0.5, 1, H * 0.42, 1, STAMM, 1);
          if (s > 4) { kasten(a, y + H * 0.4, c, g, H * 0.4, g, L, dunkel * 0.95); kasten(a + 1, y + H * 0.8, c + 1, g - 2, H * 0.2, g - 2, L, dunkel * 1.05); }
          else { kasten(a + 1, y + H * 0.36, c + 1, 5, H * 0.14, 5, L, dunkel * 0.9); kasten(a, y + H * 0.5, c, 7, H * 0.32, 7, L, dunkel * 0.97); kasten(a + 1, y + H * 0.82, c + 1, 5, H * 0.18, 5, L, dunkel * 1.06); }
        }
      }
    }
  }
  return { buf: v.buffer.slice(0, o), n: o / ECKE / 4, unten: unten - s, oben };
}

const S0 = 32, GROB = S0 * N, TEILEN = { 32: 1900, 16: 760, 8: 400 };   // größtes Feld; näher als so viele Blöcke wird es in vier feinere geteilt
export class Fernsicht {
  constructor(grafik, welt) { this.grafik = grafik; this.welt = welt; this.felder = new Map(); this.reichweite = 0; this.offen = 0; this.sitzung = 0; this.uhr = 0; this.liste = []; welt.fern = m => this.fertig(m); }
  leeren() { for (const f of this.felder.values()) this.frei(f); this.felder.clear(); this.sitzung++; this.liste.length = 0; this.uhr = 0; }
  frei(f) { if (f.vao) { this.grafik.gl.deleteVertexArray(f.vao); this.grafik.gl.deleteBuffer(f.vbo); f.vao = null; } }
  fertig(m) {
    this.offen--; if (m.sitz !== this.sitzung) return; const f = this.felder.get(m.nr); if (!f) return; f.da = true; f.n = m.n; f.unten = m.unten; f.oben = m.oben; if (m.n) this.grafik.fernLaden(f, m.buf, m.n);
  }
  hole(s, x, z) {
    const nr = ((x + 1048576) * 2097152 + z + 1048576) * 4 + (s === 4 ? 0 : s === 8 ? 1 : s === 16 ? 2 : 3); let f = this.felder.get(nr); if (f) { f.alt = 0; return f; }
    if (this.offen >= this.grenze) return null; f = { nr, s, x, z, da: false, vao: null, n: 0, unten: 0, oben: 256, alt: 0 }; this.felder.set(nr, f); this.offen++;
    this.welt.fernAuftrag({ t: 'fern', nr, s, x, z, sitz: this.sitzung }); return f;
  }
  // je Bild: Liste der zu zeichnenden Felder rund um die Kamera, fehlende nach und nach bestellen
  aktualisiere(kx, kz, dt) {
    const R = this.reichweite; if (R <= 0) { this.liste.length = 0; return; } this.uhr -= dt; if (this.uhr > 0) return; this.uhr = 0.12;
    this.grenze = this.welt.unterwegs > this.welt.arbeiter.length * 2 ? 4 : 40; const l = this.liste, plan = []; l.length = 0; for (const f of this.felder.values()) f.alt++;
    this.kx = kx; this.kz = kz; this.innen = this.welt.sichtweite * 16 - 72; this.zugabe = Math.max(0, this.innen - 190);
    const cx = Math.floor(kx / GROB), cz = Math.floor(kz / GROB), r = Math.ceil(R / GROB);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = cx + i, z = cz + j, d = Math.hypot((x + 0.5) * GROB - kx, (z + 0.5) * GROB - kz); if (d < R + 200) plan.push([d, x, z]); }
    plan.sort((a, b) => a[0] - b[0]); for (const [, x, z] of plan) this.sammle(S0, x, z);   // nahe Felder samt feinen Teilen zuerst
    for (const [k, f] of this.felder) if (f.alt > 60 && f.da) { this.frei(f); this.felder.delete(k); }
  }
  // Legt das Feld oder seine feineren Teile in die Liste; false, solange davon etwas fehlt
  sammle(s, x, z) {
    const g = s * N, ax = Math.abs((x + 0.5) * g - this.kx) + g / 2, az = Math.abs((z + 0.5) * g - this.kz) + g / 2; if (Math.hypot(ax, az) < this.innen) return true;   // ganz von echten Chunks bedeckt
    const l = this.liste, f = this.hole(s, x, z), da = f !== null && f.da;
    if (Math.hypot(ax - g / 2, az - g / 2) < TEILEN[s] + this.zugabe) { const n = l.length; let alle = true; for (let k = 0; k < 4; k++) alle = this.sammle(s / 2, x * 2 + (k & 1), z * 2 + (k >> 1)) && alle; if (alle) return true; if (da) l.length = n; else return false; }
    if (da) l.push(f); return da;
  }
}
