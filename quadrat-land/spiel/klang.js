// Alle Geräusche werden beim Start einmal berechnet und danach nur noch abgespielt.
const RATE = 32000;

function rauschen() { let s = 12345; return () => { s = Math.imul(s, 1664525) + 1013904223 | 0; return s / 2147483648; }; }
const rnd = rauschen();

// Kurzes Materialgeräusch: gefiltertes Rauschen aus mehreren Körnern plus Tonanteile
function material({ dauer, tief, hoch, koerner, abkling, ton = 0, tonAnteil = 0, tonAbkling = 30 }) {
  const n = Math.floor(dauer * RATE), a = new Float32Array(n);
  const orte = []; for (let i = 0; i < koerner; i++) orte.push([i === 0 ? 0 : Math.abs(rnd()) * dauer * 0.6 * RATE, i === 0 ? 1 : 0.35 + Math.abs(rnd()) * 0.5]);
  let l1 = 0, l2 = 0, h = 0; const kl = 1 - Math.exp(-6.283 * tief / RATE), kh = 1 - Math.exp(-6.283 * hoch / RATE);
  for (let i = 0; i < n; i++) {
    let e = 0; for (const [o, s] of orte) if (i >= o) e += s * Math.exp(-(i - o) / RATE * abkling);
    l1 += (rnd() * e - l1) * kl; l2 += (l1 - l2) * kl; h += (l2 - h) * kh;
    a[i] = l2 - h;
    if (ton) for (let k = 1; k < 4; k++) a[i] += Math.sin(6.283 * ton * (k === 2 ? 2.76 : k === 3 ? 5.4 : 1) * i / RATE) * tonAnteil / k * Math.exp(-i / RATE * tonAbkling * k);
  }
  return fertig(a);
}
// Tierlaut: Stimmquelle mit Tonhöhenverlauf, Resonanzen und Rauschanteil. teile: [Dauer, Pause danach, [Tonhöhen], Lautstärke]
function stimme({ teile, formanten, hauch = 0.1, rau = 0, zitter = 0, puls = 0.5 }) {
  let n = 0; for (const t of teile) n += Math.floor((t[0] + t[1]) * RATE);
  const roh = new Float32Array(n), aus = new Float32Array(n); let o = 0, ph = 0;
  for (const [d, pause, toene, laut] of teile) {
    const m = Math.floor(d * RATE);
    for (let i = 0; i < m; i++) {
      const t = i / m, p = t * (toene.length - 1), j = Math.min(toene.length - 2, Math.floor(p)), f = toene[j] + (toene[j + 1] - toene[j]) * (p - j);
      ph += f * (1 + zitter * Math.sin(i / RATE * 6.283 * 7) + rau * rnd() * 0.5) / RATE; ph -= Math.floor(ph);
      const q = ph < puls ? 1 - 2 * ph / puls : -1 + 2 * (ph - puls) / (1 - puls);
      const e = Math.min(1, t * 9) * Math.min(1, (1 - t) * 5) * laut * (1 - rau * 0.5 * Math.abs(Math.sin(i / RATE * 6.283 * 31)));
      roh[o + i] = (q * (1 - hauch) + rnd() * hauch) * e;
    }
    o += m + Math.floor(pause * RATE);
  }
  for (const [f, guete, g] of formanten) {
    const w = 6.283 * f / RATE, al = Math.sin(w) / (2 * guete), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < n; i++) { const x = roh[i], y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; aus[i] += y * g; }
  }
  return fertig(aus);
}
function fertig(a) {
  let m = 1e-6; for (const v of a) m = Math.max(m, Math.abs(v));
  const n = a.length; for (let i = 0; i < n; i++) a[i] = a[i] / m * 0.9 * Math.min(1, (n - i) / 200);
  return a;
}

const STOFFE = {
  gras: { tief: 2600, hoch: 500, koerner: 5, abkling: 55 }, erde: { tief: 1100, hoch: 120, koerner: 4, abkling: 48 }, sand: { tief: 4200, hoch: 1300, koerner: 7, abkling: 42 },
  stein: { tief: 3000, hoch: 380, koerner: 2, abkling: 75, ton: 320, tonAnteil: 0.05, tonAbkling: 60 }, holz: { tief: 1300, hoch: 160, koerner: 2, abkling: 70, ton: 190, tonAnteil: 0.13, tonAbkling: 45 },
  laub: { tief: 5200, hoch: 1700, koerner: 8, abkling: 46 }, schnee: { tief: 1900, hoch: 600, koerner: 9, abkling: 60 }, glas: { tief: 7000, hoch: 2400, koerner: 4, abkling: 60, ton: 2100, tonAnteil: 0.1, tonAbkling: 28 },
  metall: { tief: 4000, hoch: 700, koerner: 2, abkling: 60, ton: 760, tonAnteil: 0.12, tonAbkling: 16 }, wasser: { tief: 900, hoch: 200, koerner: 9, abkling: 22 },
  kies: { tief: 5000, hoch: 900, koerner: 12, abkling: 85 }, schlamm: { tief: 620, hoch: 70, koerner: 6, abkling: 26 }, eis: { tief: 7800, hoch: 1900, koerner: 3, abkling: 75, ton: 1450, tonAnteil: 0.09, tonAbkling: 42 },
  wolle: { tief: 780, hoch: 150, koerner: 5, abkling: 34 }, moos: { tief: 1200, hoch: 260, koerner: 6, abkling: 40 }, kuerbis: { tief: 850, hoch: 110, koerner: 2, abkling: 55, ton: 115, tonAnteil: 0.24, tonAbkling: 34 }, pilz: { tief: 1000, hoch: 130, koerner: 4, abkling: 50, ton: 95, tonAnteil: 0.1, tonAbkling: 40 },
  ziegel: { tief: 3600, hoch: 520, koerner: 3, abkling: 80, ton: 460, tonAnteil: 0.08, tonAbkling: 52 }, erz: { tief: 4200, hoch: 520, koerner: 3, abkling: 70, ton: 880, tonAnteil: 0.08, tonAbkling: 36 },
  schiefer: { tief: 1900, hoch: 180, koerner: 3, abkling: 62, ton: 175, tonAnteil: 0.12, tonAbkling: 48 }, pflanze: { tief: 6200, hoch: 2300, koerner: 5, abkling: 80 },
};
// Reihenfolge wie ARTEN in kreaturen.js
const RUFE = [
  { teile: [[0.75, 0, [150, 210, 190, 120], 1]], formanten: [[480, 4, 1], [1050, 5, 0.5]], rau: 0.5, hauch: 0.25 },                                            // Hirsch: röhrt
  { teile: [[0.07, 0.05, [1250, 1500], 0.7], [0.09, 0, [1400, 1150], 1]], formanten: [[1500, 3, 1], [2900, 4, 0.5]], hauch: 0.3 },                            // Hase: fiept
  { teile: [[0.13, 0.05, [95, 130, 85], 1], [0.1, 0.04, [105, 80], 0.8], [0.17, 0, [115, 140, 75], 1]], formanten: [[420, 3, 1], [1300, 4, 0.6]], rau: 0.8, hauch: 0.35 }, // Wildschwein: grunzt
  { teile: [[0.7, 0, [330, 350, 340, 300], 1]], formanten: [[720, 5, 1], [1500, 6, 0.8], [2500, 6, 0.3]], zitter: 0.09, hauch: 0.08, puls: 0.3 },               // Schaf
  { teile: [[1.25, 0, [105, 140, 150, 145, 95], 1]], formanten: [[300, 4, 1], [720, 5, 0.6], [1900, 6, 0.1]], hauch: 0.06 },                                    // Kuh
  { teile: [[0.07, 0.08, [420, 520], 0.6], [0.07, 0.1, [430, 540], 0.7], [0.25, 0, [480, 760, 560], 1]], formanten: [[1000, 4, 1], [2300, 5, 0.7]], hauch: 0.12, puls: 0.25 }, // Huhn
  { teile: [[0.13, 0.09, [520, 760, 480], 1], [0.13, 0.1, [540, 780, 470], 0.9], [0.18, 0, [560, 820, 420], 1]], formanten: [[1100, 3, 1], [2200, 4, 0.5]], rau: 0.45, hauch: 0.25 }, // Fuchs: bellt heiser
  { teile: [[0.09, 0.05, [230, 170], 0.8], [0.09, 0.05, [240, 170], 1], [0.12, 0, [250, 150], 0.9]], formanten: [[650, 3, 1], [1700, 4, 0.5]], rau: 0.7, hauch: 0.35 },          // Dachs: keckert
  { teile: [[0.15, 0.08, [270, 250], 1], [0.13, 0.08, [265, 240], 0.85], [0.12, 0, [255, 230], 0.7]], formanten: [[1150, 6, 1], [2000, 6, 0.8]], hauch: 0.1, puls: 0.14 },         // Ente
  { teile: [[0.6, 0, [92, 105, 98, 84], 1]], formanten: [[380, 3, 1], [900, 4, 0.7], [2100, 5, 0.3]], rau: 1, hauch: 0.35 },                                     // Wolf: knurrt
  { teile: [[0.95, 0, [62, 88, 80, 52], 1]], formanten: [[260, 3, 1], [620, 4, 0.8], [1500, 5, 0.25]], rau: 0.9, hauch: 0.35 },                                  // Bär: brummt
  { teile: [[0.05, 0.05, [2300, 2900, 2200], 1], [0.05, 0.05, [2300, 2850, 2150], 0.95], [0.05, 0.05, [2250, 2800, 2100], 0.9], [0.06, 0, [2200, 2700, 1950], 0.8]], formanten: [[2600, 3, 1], [4200, 4, 0.4]], rau: 0.15, hauch: 0.12 },  // Specht: lacht
  { teile: [[0.07, 0.1, [3300, 4300, 3100], 1], [0.06, 0.13, [3500, 4500, 3300], 0.85], [0.08, 0, [3200, 4400, 3000], 1]], formanten: [[3700, 3, 1], [5600, 4, 0.4]], hauch: 0.14 },                                                       // Spatz: tschilpt
  { teile: [[0.07, 0.04, [5200, 5000], 0.8], [0.07, 0.05, [5200, 5000], 0.8], [0.13, 0.04, [3900, 3800], 1], [0.07, 0.04, [5200, 5000], 0.7], [0.07, 0.05, [5200, 5000], 0.7], [0.13, 0, [3900, 3750], 0.9]], formanten: [[4300, 2.5, 1], [5200, 4, 0.8]], hauch: 0.08 }, // Meise: zi-zi-bäh
  null, null, null, null,                                                                                                                                       // Fische sind stumm
  { teile: [[0.42, 0, [390, 430, 400, 330], 1]], formanten: [[820, 5, 1], [1700, 6, 0.6], [2700, 6, 0.3]], zitter: 0.06, hauch: 0.2, puls: 0.2 },                // Gämse: meckert
  { teile: [[0.16, 0, [2700, 3300, 2500], 1]], formanten: [[3000, 3, 1], [4700, 5, 0.2]], hauch: 0.05 },                                                      // Murmeltier: pfeift
  { teile: [[0.13, 0.12, [520, 460], 1], [0.4, 0, [250, 275, 240], 0.7]], formanten: [[620, 5, 1], [1500, 6, 0.6]], zitter: 0.07, hauch: 0.35, puls: 0.25 },     // Steinbock
  { teile: [[0.05, 0.06, [2100, 1500], 1], [0.05, 0.06, [2150, 1500], 0.9], [0.06, 0, [2000, 1400], 0.8]], formanten: [[2100, 3, 1], [3700, 4, 0.5]], rau: 0.55, hauch: 0.3 },   // Eichhörnchen: keckert
  { teile: [[0.34, 0, [340, 420, 300], 1]], formanten: [[950, 4, 1], [2100, 5, 0.7]], rau: 0.95, hauch: 0.35, puls: 0.2 },                                    // Reiher: krächzt
  { teile: [[0.75, 0, [215, 235, 225, 240, 205], 1]], formanten: [[450, 3, 1], [900, 4, 0.6]], rau: 0.1, zitter: 0.03, hauch: 0.1 },                          // Biene: summt
  { teile: [[0.14, 0.06, [1300, 1750, 1500], 1], [0.16, 0, [1400, 1850, 1450], 0.9]], formanten: [[1700, 3, 1], [3200, 4, 0.4]], hauch: 0.15 },               // Fischotter: pfeift
  { teile: [[0.16, 0.1, [520, 640, 380], 1], [0.2, 0, [500, 620, 340], 0.9]], formanten: [[760, 3, 1], [1700, 4, 0.6]], rau: 0.7, hauch: 0.3 },                  // Reh: schreckt (bellt)
  { teile: [[0.16, 0.07, [2500, 3100, 2300], 1], [0.14, 0.07, [2500, 3000, 2200], 0.8], [0.2, 0, [2400, 2900, 1900], 0.7]], formanten: [[2700, 3, 1], [4100, 4, 0.3]], rau: 0.12, hauch: 0.1 },   // Steinadler
  { teile: Array.from({ length: 11 }, (_, i) => [0.025, 0.05 - i * 0.002, [900, 700], 0.6 + i * 0.04]), formanten: [[1300, 5, 1], [2600, 6, 0.6]], rau: 0.4, hauch: 0.7 },   // Storch: klappert
  { teile: [[0.16, 0.07, [310, 420, 330], 1], [0.2, 0, [320, 450, 310], 0.9]], formanten: [[900, 5, 1], [1700, 5, 0.7]], rau: 0.9, hauch: 0.12, puls: 0.2 },     // Frosch: quakt
  { teile: [[0.07, 0.05, [180, 150], 0.8], [0.06, 0.06, [190, 150], 0.9], [0.09, 0, [170, 140], 0.7]], formanten: [[900, 2, 1], [2400, 3, 0.8]], rau: 0.8, hauch: 0.8 },   // Igel: schnauft
  { teile: [[0.28, 0.12, [330, 350, 340], 0.8], [0.6, 0, [345, 365, 340, 300], 1]], formanten: [[360, 5, 1], [720, 6, 0.15]], hauch: 0.05, puls: 0.5 },          // Uhu: ruft
  { teile: [[0.04, 0.12, [1500, 900], 0.7], [0.04, 0.09, [1500, 900], 0.75], [0.04, 0.06, [1500, 900], 0.8], [0.04, 0.03, [1500, 900], 0.9], [0.05, 0.05, [700, 1900], 1], [0.3, 0, [3600, 4300, 3700], 0.4]], formanten: [[1600, 3, 1], [3400, 3, 0.7]], rau: 0.5, hauch: 0.5 },   // Auerhahn: balzt
  null,                                                                                                                                                        // Schmetterling
];

export class Klang {
  constructor() { this.ctx = null; this.puffer = new Map(); this.ox = this.oy = this.oz = 0; this.rx = 1; this.rz = 0; this.stimmen = 0; this.rufAb = 0; this.regler = { gesamt: 70, tiere: 40, bloecke: 70, schritte: 50, sonst: 70, musik: 50 }; this.kanal = null; }
  // Lautstärken von 0 bis 100; 70 ist die Grundeinstellung der Töne
  stelle(r) { this.regler = r; if (this.kanal) for (const k in this.kanal) this.kanal[k].gain.value = (r[k] / 70) ** 1.5; }
  // erst nach einer Eingabe erlaubt
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const K = window.AudioContext; if (!K) return;
    this.ctx = new K();
    this.ziel = this.ctx.createGain(); this.ziel.gain.value = 0.55;
    const k = this.ctx.createDynamicsCompressor(); this.ziel.connect(k); k.connect(this.ctx.destination);
    this.kanal = {}; for (const n of ['gesamt', 'tiere', 'bloecke', 'schritte', 'sonst', 'musik']) { this.kanal[n] = this.ctx.createGain(); this.kanal[n].connect(n === 'gesamt' ? this.ziel : this.kanal.gesamt); }
    this.stelle(this.regler);
    const lege = (name, d) => { const b = this.ctx.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); this.puffer.set(name, b); };
    for (const s in STOFFE) for (let i = 0; i < 3; i++) {
      lege('schritt_' + s + i, material({ ...STOFFE[s], dauer: 0.16, abkling: STOFFE[s].abkling * 1.4, tonAnteil: (STOFFE[s].tonAnteil || 0) * 0.35 }));
      lege('bruch_' + s + i, material({ ...STOFFE[s], dauer: s === 'glas' || s === 'metall' ? 0.45 : 0.32, koerner: STOFFE[s].koerner + 4, abkling: STOFFE[s].abkling * 0.6 }));
      lege('setz_' + s + i, material({ ...STOFFE[s], dauer: 0.2, abkling: STOFFE[s].abkling * 0.95 }));
    }
    RUFE.forEach((r, i) => { if (r === null) return; lege('ruf' + i, stimme(r)); lege('wehe' + i, stimme({ ...r, teile: r.teile.slice(0, 1).map(([d, , t, l]) => [Math.min(0.28, d), 0, t.map(f => f * 1.35), l]), rau: Math.min(1, (r.rau || 0) + 0.3) })); });
    lege('platsch', material({ dauer: 0.6, tief: 1700, hoch: 260, koerner: 14, abkling: 14 }));
    const klopf = material({ ...STOFFE.holz, dauer: 0.055, koerner: 1, abkling: 120, tonAbkling: 90 }), wirbel = new Float32Array(Math.floor(0.66 * RATE)); for (let i = 0; i < 11; i++) for (let j = 0, o = Math.floor(i * 0.055 * RATE); j < klopf.length && o + j < wirbel.length; j++) wirbel[o + j] += klopf[j] * (0.55 + 0.45 * Math.sin((i + 1) / 12 * Math.PI));
    lege('klopfen', wirbel);
    // Geräte: Angel, Ruder, Zauntor, Schere, Melken
    const reihe = (dauer, ...t) => { const a = new Float32Array(Math.floor(dauer * RATE)); for (const [wann, laut, b] of t) for (let i = 0, o = Math.floor(wann * RATE); i < b.length && o + i < a.length; i++) a[o + i] += b[i] * laut; return fertig(a); };
    const knack = (tief, hoch, ab, ton = 0) => material({ dauer: 0.09, tief, hoch, koerner: 1, abkling: ab, ton, tonAnteil: ton ? 0.2 : 0, tonAbkling: 70 });
    { const a = new Float32Array(Math.floor(0.42 * RATE)); let l = 0, h = 0; for (let i = 0; i < a.length; i++) { const t = i / a.length, k = 0.05 + 0.35 * Math.sin(t * Math.PI); l += (rnd() - l) * k; h += (l - h) * 0.06; a[i] = (l - h) * Math.sin(t * Math.PI) ** 2; } lege('wurf', fertig(a)); }
    // Mensch: kauen, knuspern, trinken, schlucken, Schmerz, Hieb
    lege('essen', reihe(0.5, ...[0, 0.17, 0.33].map((t, i) => [t, 1 - i * 0.15, material({ dauer: 0.13, tief: 1800, hoch: 320, koerner: 5, abkling: 38 })])));
    for (let i = 0; i < 3; i++) {
      lege('kauen' + i, reihe(0.2, [0, 1, material({ dauer: 0.15, tief: 1500 + i * 180, hoch: 260, koerner: 5, abkling: 34 })], [0.05, 0.5, knack(700, 120, 60)]));
      lege('knuspern' + i, reihe(0.2, [0, 1, material({ dauer: 0.16, tief: 4300 + i * 500, hoch: 800, koerner: 8, abkling: 42 })], [0.01, 0.6, knack(1500, 250, 70)]));
      lege('trinken' + i, reihe(0.3, [0, 1, stimme({ teile: [[0.09, 0, [240 + i * 20, 170, 330], 1]], formanten: [[420, 4, 1], [1100, 5, 0.4]], hauch: 0.35 })], [0.05, 0.35, material({ dauer: 0.16, tief: 1300, hoch: 350, koerner: 4, abkling: 26 })]));
    }
    lege('schluck', reihe(0.4, [0, 1, stimme({ teile: [[0.12, 0, [210, 120, 260], 1]], formanten: [[380, 4, 1], [950, 5, 0.4]], hauch: 0.3 })], [0.03, 0.5, knack(600, 90, 40)]));
    lege('schmerz', reihe(0.36, [0, 1, stimme({ teile: [[0.24, 0, [215, 235, 170, 130], 1]], formanten: [[620, 5, 1], [1150, 6, 0.7], [2500, 6, 0.25]], rau: 0.3, hauch: 0.35 })], [0, 0.7, knack(650, 80, 32)]));
    { const a = new Float32Array(Math.floor(0.13 * RATE)); let l = 0, h = 0; for (let i = 0; i < a.length; i++) { const t = i / a.length; l += (rnd() - l) * (0.08 + 0.3 * t); h += (l - h) * 0.05; a[i] = (l - h) * Math.sin(t * Math.PI) ** 2; } lege('hieb', reihe(0.26, [0, 0.7, fertig(a)], [0.085, 1, material({ dauer: 0.13, tief: 900, hoch: 130, koerner: 2, abkling: 36 })])); }
    lege('kurbel', reihe(0.5, ...Array.from({ length: 11 }, (_, i) => [i * 0.042, 0.4 + 0.6 * (i % 2), knack(5200, 1500, 150, 1700 + i * 30)])));
    lege('biss', reihe(0.55, [0, 1, material({ dauer: 0.5, tief: 1500, hoch: 220, koerner: 9, abkling: 17 })], [0.02, 0.5, knack(900, 120, 40, 240)]));
    lege('ruder', reihe(0.7, [0, 0.35, knack(900, 150, 55, 150)], [0.1, 1, material({ dauer: 0.55, tief: 1000, hoch: 180, koerner: 11, abkling: 12 })]));
    lege('tor', reihe(0.42, [0, 0.6, stimme({ teile: [[0.2, 0, [210, 330, 280], 1]], formanten: [[900, 4, 1], [1900, 5, 0.6]], rau: 0.7, hauch: 0.3 })], [0.19, 1, material({ ...STOFFE.holz, dauer: 0.2, abkling: 45 })]));
    lege('schere', reihe(0.42, [0, 0.8, knack(8500, 2600, 90, 2900)], [0.07, 1, knack(9000, 3000, 110, 3500)], [0.22, 0.8, knack(8500, 2600, 90, 2700)], [0.29, 1, knack(9000, 3000, 110, 3300)]));
    lege('milch', reihe(1, ...[0, 0.27, 0.52, 0.76].map((t, i) => [t, 0.7 + i * 0.1, material({ dauer: 0.22, tief: 6000 - i * 900, hoch: 1500 - i * 250, koerner: 5, abkling: 18, ton: 620 - i * 60, tonAnteil: 0.05, tonAbkling: 25 })])));
    lege('klick', material({ dauer: 0.05, tief: 2400, hoch: 500, koerner: 1, abkling: 130, ton: 620, tonAnteil: 0.2, tonAbkling: 90 }));
    lege('truhe', material({ dauer: 0.35, tief: 1100, hoch: 150, koerner: 4, abkling: 38, ton: 150, tonAnteil: 0.12, tonAbkling: 24 }));
  }
  // Regenrauschen als Endlosschleife, Lautstärke 0 bis 1
  regen(laut) {
    if (!this.ctx || this.ctx.state !== 'running' || (!this.regenG && laut < 0.01)) return;
    if (!this.regenG) {
      const n = RATE * 3, a = new Float32Array(n + 2000); let l1 = 0, l2 = 0; for (let i = 0; i < a.length; i++) { const w = rnd(); l1 += (w - l1) * 0.42; l2 += (l1 - l2) * 0.07; a[i] = (l1 - l2) * (0.5 + 0.12 * Math.sin(i / n * 18.85)) + (rnd() > 0.9985 ? rnd() * 0.5 : 0); }
      for (let i = 0; i < 2000; i++) a[i] = a[i] * i / 2000 + a[n + i] * (1 - i / 2000);
      const b = this.ctx.createBuffer(1, n, RATE), q = this.ctx.createBufferSource(); b.copyToChannel(a.subarray(0, n), 0); q.buffer = b; q.loop = true; this.regenG = this.ctx.createGain(); this.regenG.gain.value = 0; q.connect(this.regenG); this.regenG.connect(this.kanal.sonst); q.start(); this.regenL = 0;
    }
    if (Math.abs(laut - this.regenL) > 0.01) { this.regenL = laut; this.regenG.gain.setTargetAtTime(laut * 0.32, this.ctx.currentTime, 0.4); }
  }
  // sofort still, auch wenn der Ton gerade angehalten ist (Welt verlassen)
  regenAus() { if (!this.regenG) return; const g = this.regenG.gain; g.cancelScheduledValues(0); g.value = 0; g.setValueAtTime(0, this.ctx.currentTime); this.regenL = 0; }
  halt() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
  weiter() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
  hoerer(x, y, z, gier) { this.ox = x; this.oy = y; this.oz = z; this.rx = Math.cos(gier); this.rz = -Math.sin(gier); }
  spiele(name, laut, tempo) { this.sende(name, laut, tempo, 0, 'sonst'); }
  sende(name, laut, tempo, seite, kanal) {
    const b = this.puffer.get(name); if (!b || !this.ctx || this.ctx.state !== 'running' || this.stimmen > 20) return;
    const q = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner();
    q.buffer = b; q.playbackRate.value = tempo; g.gain.value = laut; p.pan.value = seite;
    q.connect(g); g.connect(p); p.connect(this.kanal[kanal]); this.stimmen++;
    q.onended = () => { this.stimmen--; p.disconnect(); }; q.start();
  }
  bei(name, x, y, z, laut, kanal = 'sonst', tempo = 1) {
    const dx = x - this.ox, dy = y - this.oy, dz = z - this.oz, w = Math.sqrt(dx * dx + dy * dy + dz * dz), s = w > 0.5 ? (dx * this.rx + dz * this.rz) / w : 0;
    const l = laut / (1 + w * w * 0.02); if (l > 0.015) this.sende(name, l, (0.92 + Math.random() * 0.16) * tempo, s * 0.7, kanal);
  }
  stoff(art, stoff, x, y, z, laut) { this.bei(NAMEN[art][stoff][Math.random() * 3 | 0], x, y, z, laut, art === 'schritt' ? 'schritte' : 'bloecke'); }
  // art: 0 Ruf, 1 Schmerz oder Angriff, 2 Warnruf (geht immer durch); Jungtiere klingen höher
  ruf(i, x, y, z, art, klein) {
    if (RUFE[i] === null) { if (art) this.bei('platsch', x, y, z, 0.4, 'tiere'); return; }
    if (!art) { const t = performance.now(); if (t < this.rufAb) return; this.rufAb = t + 3000; }   // nie alle durcheinander
    this.bei((+art === 1 ? WEHE : RUF)[i], x, y, z, art ? 0.8 : 0.6, 'tiere', klein ? 1.45 : 1);
  }
}
// Namen vorab bauen, damit beim Abspielen keine Zeichenketten entstehen
const NAMEN = {}; for (const a of ['schritt', 'bruch', 'setz']) { NAMEN[a] = {}; for (const s in STOFFE) NAMEN[a][s] = [0, 1, 2].map(i => a + '_' + s + i); }
const RUF = RUFE.map((_, i) => 'ruf' + i), WEHE = RUFE.map((_, i) => 'wehe' + i);
