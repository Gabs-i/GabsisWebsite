// Klänge der Musikinstrumente. Gerechnet wird in einem Arbeiter, damit das Bild dabei nicht stockt.
export const RATE = 32000;
const PI2 = Math.PI * 2, z = (a, b) => a + Math.random() * (b - a);
const hz = m => 440 * 2 ** ((m - 69) / 12);

// --- Instrumente: ein Klangbild je Grundton, gespielt wird mit angepasster Geschwindigkeit ---
function normiert(a, aus = 0.02) { let m = 1e-6; for (const v of a) m = Math.max(m, Math.abs(v)); const n = a.length, e = aus * RATE; for (let i = 0; i < n; i++) a[i] = a[i] / m * 0.8 * Math.min(1, (n - i) / e); return a; }
function saite(m, dauer, hell, dumpf) {             // gezupfte Saite: Rauschen läuft im Kreis und wird dabei immer weicher
  const n = Math.floor(dauer * RATE), a = new Float32Array(n), weich = m > 60 ? 0.2 : 0.45, p = RATE / hz(m) - weich, L = Math.floor(p), rest = p - L, k = new Float32Array(L + 2); let l = 0;
  for (let i = 0; i < L + 2; i++) { l += ((Math.random() * 2 - 1) - l) * hell; k[i] = l; } let vor = 0, j = 0, ap = 0;
  for (let i = 0; i < n; i++) { const x = k[j], y = (x * (1 - weich) + vor * weich) * dumpf; vor = x; const f = y * (1 - rest) + ap * rest; ap = y; k[j] = f; a[i] = x; if (++j >= L) j = 0; }
  let tief = 0; for (let i = 0; i < n; i++) { tief += (a[i] - tief) * 0.004; a[i] = (a[i] - tief) * Math.min(1, i / 40); } return normiert(a, 0.3);
}
function blaeser(m, dauer, teile, hauch, zitter, ansatz) {   // Obertöne mit Vibrato, das erst nach dem Ansatz kommt, dazu Atemgeräusch
  const n = Math.floor(dauer * RATE), a = new Float32Array(n), f = hz(m), ph = teile.map(() => Math.random() * PI2); let r1 = 0, r2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, v = zitter * Math.min(1, Math.max(0, t - 0.35) * 2) * Math.sin(PI2 * 4.8 * t), w = PI2 * f * (1 + v) / RATE, an = Math.min(1, t / ansatz); let s = 0;
    for (let k = 0; k < teile.length; k++) { ph[k] += w * (k + 1); s += Math.sin(ph[k]) * teile[k] * Math.pow(an, 1 + k * 0.35); }
    r1 += ((Math.random() * 2 - 1) - r1) * 0.35; r2 += (r1 - r2) * 0.06; a[i] = s * (1 + v * 6) + (r1 - r2) * hauch * (1 + 2 * Math.exp(-t * 14));
  }
  return normiert(a, 0.4);
}
function flaeche(m, dauer) {                        // weiche Streicher: leicht verstimmte Stimmen
  const n = Math.floor(dauer * RATE), a = new Float32Array(n), f = hz(m); for (const [d, g] of [[0.9965, 1], [1, 0.8], [1.0042, 1], [1.997, 0.22]]) for (let k = 1; k < 7; k++) { const w = PI2 * f * d * k / RATE, l = g / (k * k) * (1 + (k < 4 ? 0.5 : 0)), p = Math.random() * PI2, q = z(0.25, 0.6); for (let i = 0; i < n; i++) a[i] += Math.sin(w * i + p + 0.9 * k * 0.12 * Math.sin(q * PI2 * i / RATE)) * l; }
  return normiert(a, 0.5);
}
function glocke(m, dauer) { const n = Math.floor(dauer * RATE), a = new Float32Array(n), f = hz(m); for (const [r, g, ab] of [[0.5, 0.25, 1], [1, 1, 1.4], [2.004, 0.5, 2.1], [2.76, 0.32, 3.4], [4.1, 0.16, 5], [5.43, 0.1, 7]]) for (let i = 0; i < n; i++) a[i] += Math.sin(PI2 * f * r * i / RATE) * g * Math.exp(-i / RATE * ab) * Math.min(1, i / 60); return normiert(a, 0.2); }
// Name -> Grundtöne, Bauweise, Lautstärke, Hallanteil, Ein- und Ausklang
export const INSTRUMENTE = {
  zither: { toene: [45, 57, 69], baue: m => saite(m, 3.4, m > 60 ? 0.75 : 0.5, 0.997), laut: 0.5, hall: 0.35, an: 0.002, ab: 1.2 }, harfe: { toene: [40, 52, 64, 76], baue: m => saite(m, 4, 0.22, 0.9985), laut: 0.62, hall: 0.5, an: 0.004, ab: 1.6 },
  floete: { toene: [67, 77], baue: m => blaeser(m, 3.6, [1, 0.32, 0.1, 0.03], 0.22, 0.006, 0.07), laut: 0.26, hall: 0.6, an: 0.05, ab: 0.22 }, klarinette: { toene: [55, 65], baue: m => blaeser(m, 3.6, [1, 0.05, 0.55, 0.04, 0.27, 0.02, 0.12], 0.05, 0.003, 0.05), laut: 0.24, hall: 0.45, an: 0.05, ab: 0.2 },
  alphorn: { toene: [41, 53], baue: m => blaeser(m, 4.6, [1, 0.75, 0.5, 0.34, 0.2, 0.11, 0.06], 0.05, 0.002, 0.14), laut: 0.34, hall: 0.9, an: 0.1, ab: 0.4 }, streicher: { toene: [48, 60], baue: m => flaeche(m, 7), laut: 0.17, hall: 0.6, an: 1.1, ab: 1.6 }, glocke: { toene: [72, 84], baue: m => glocke(m, 3.2), laut: 0.2, hall: 0.8, an: 0.001, ab: 1.5 },
};
// Nachhall zweier Ohren hintereinander in einem Feld
function hall() { const l = Math.floor(RATE * 2.6), a = new Float32Array(l * 2); for (let k = 0; k < 2; k++) { let t = 0; for (let i = 0; i < l; i++) { const e = Math.exp(-i / RATE * 2.3); t += ((Math.random() * 2 - 1) - t) * (0.12 + 0.6 * e); a[k * l + i] = t * e * Math.min(1, i / 500); } } return a; }
export const ALLE = [['hall', 0], ...Object.entries(INSTRUMENTE).flatMap(([n, i]) => i.toene.map(m => [n, m]))];
export const berechne = (n, m) => n === 'hall' ? hall() : INSTRUMENTE[n].baue(m);
