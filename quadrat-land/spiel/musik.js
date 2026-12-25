// Musik: Instrumente, Themen und Begleitung entstehen im Programm. Tonart, Tempo und Besetzung richten sich nach Landschaft und Tageszeit.
import { WIESE, WALD, BERGE, WUESTE, SCHNEEGEBIET, SEE, MOOR, WEITE, HUEGEL, ALPEN, GLETSCHER, FICHTENWALD, SEICHT, BUCHENWALD, MISCHWALD, AUWALD, BERGWALD, ALM, FOEHRENWALD, STEPPE, STREUOBST } from './welt-gen.js';
import { RATE, INSTRUMENTE, ALLE } from './instrumente.js';

const z = (a, b) => a + Math.random() * (b - a), eins = a => a[Math.floor(Math.random() * a.length)];

// --- Stimmungen ---
const DUR = [0, 2, 4, 5, 7, 9, 11], MOLL = [0, 2, 3, 5, 7, 8, 10], DORISCH = [0, 2, 3, 5, 7, 9, 10], LYDISCH = [0, 2, 4, 6, 7, 9, 11], MIXO = [0, 2, 4, 5, 7, 9, 10];
// ton: Grundton (MIDI), takt: Schläge, tempo je Minute, weg: Akkordstufen je Takt, art: Begleitung
const STIMMUNG = {
  wiese: { name: 'Ländler', ton: 55, leiter: DUR, takt: 3, tempo: 104, weg: [[0, 0, 4, 4, 4, 4, 0, 0], [3, 3, 0, 0, 4, 4, 0, 0], [0, 3, 4, 0, 5, 3, 4, 0]], art: 'laendler', begleit: 'zither', melodie: ['klarinette', 'floete', 'zither'], flaeche: 0.35 },
  berg: { name: 'Alphornruf', ton: 53, leiter: DUR, takt: 4, tempo: 62, weg: [[0, 0, 3, 0], [0, 4, 3, 0], [0, 5, 3, 4]], art: 'weit', begleit: 'harfe', melodie: ['alphorn'], flaeche: 1, natur: true },
  wald: { name: 'Waldweg', ton: 50, leiter: DORISCH, takt: 3, tempo: 78, weg: [[0, 6, 3, 0], [0, 2, 6, 4], [0, 3, 0, 6]], art: 'arpeggio', begleit: 'harfe', melodie: ['floete', 'klarinette'], flaeche: 0.6 },
  wasser: { name: 'Am Wasser', ton: 51, leiter: LYDISCH, takt: 4, tempo: 70, weg: [[0, 4, 5, 3], [0, 1, 0, 4], [5, 3, 0, 4]], art: 'fluss', begleit: 'harfe', melodie: ['klarinette', 'floete'], flaeche: 0.7 },
  moor: { name: 'Nebel', ton: 45, leiter: MOLL, takt: 4, tempo: 54, weg: [[0, 5, 0, 3], [0, 6, 5, 4]], art: 'weit', begleit: 'zither', melodie: ['klarinette'], flaeche: 1, karg: 0.45 },
  schnee: { name: 'Schnee', ton: 52, leiter: MOLL, takt: 4, tempo: 60, weg: [[0, 5, 2, 6], [0, 3, 5, 4]], art: 'tropfen', begleit: 'glocke', melodie: ['floete', 'glocke'], flaeche: 0.9, karg: 0.25 },
  steppe: { name: 'Weite', ton: 50, leiter: MIXO, takt: 4, tempo: 84, weg: [[0, 6, 3, 0], [0, 0, 6, 0]], art: 'fluss', begleit: 'zither', melodie: ['klarinette', 'zither'], flaeche: 0.5 },
  tiefe: { name: 'Tiefe', ton: 41, leiter: MOLL, takt: 4, tempo: 46, weg: [[0, 0, 5, 5], [0, 3, 0, 4]], art: 'tropfen', begleit: 'glocke', melodie: ['alphorn'], flaeche: 1, karg: 0.7 },
};
const LAND = { [WIESE]: 'wiese', [WEITE]: 'wiese', [HUEGEL]: 'wiese', [STREUOBST]: 'wiese', [ALM]: 'berg', [BERGE]: 'berg', [ALPEN]: 'berg', [GLETSCHER]: 'schnee', [SCHNEEGEBIET]: 'schnee', [SEE]: 'wasser', [SEICHT]: 'wasser', [AUWALD]: 'wasser', [MOOR]: 'moor', [WALD]: 'wald', [BUCHENWALD]: 'wald', [MISCHWALD]: 'wald', [FICHTENWALD]: 'wald', [BERGWALD]: 'wald', [FOEHRENWALD]: 'wald', [STEPPE]: 'steppe', [WUESTE]: 'steppe' };
const MOLLWEG = [[0, 5, 2, 6], [0, 3, 0, 4], [0, 5, 3, 4]];
const RHYTHMUS = { 3: [[1, 1, 1], [2, 1], [1.5, 0.5, 1], [1, 2], [1, 0.5, 0.5, 1]], 4: [[2, 1, 1], [1, 1, 2], [1.5, 0.5, 2], [3, 1], [1, 1, 1, 1]] };

// Ein ganzes Stück als Liste von Tönen: [Zeit, Instrument, Tonhöhe, Lautstärke, Dauer]
export function komponiere(land, zeit) {
  const s = STIMMUNG[land], nachts = zeit > 0.54 && zeit < 0.95, abends = zeit > 0.4 && zeit <= 0.54, frueh = zeit >= 0.95 || zeit < 0.1, tief = land === 'tiefe';
  const mollig = nachts && s.leiter === DUR, leiter = mollig ? MOLL : s.leiter, ton = s.ton + (mollig ? -3 : 0) + eins([0, 0, 2, -2]), T = s.takt, schlag = 60 / (s.tempo * (nachts && !tief ? 0.72 : abends ? 0.85 : frueh ? 0.92 : 1) * z(0.96, 1.04));
  const wege = mollig ? MOLLWEG : s.weg, A = eins(wege), B = eins(wege.filter(w => w !== A)) || A, solo = nachts && !s.natur ? eins(['harfe', 'floete']) : eins(s.melodie), begleit = nachts && s.begleit === 'zither' ? 'harfe' : s.begleit, art = nachts && s.art === 'laendler' ? 'arpeggio' : s.art, n = [];
  const hoehe = (stufe, basis) => basis + 12 * Math.floor(stufe / 7) + leiter[(stufe % 7 + 7) % 7], setze = (t, i, m, l, d) => n.push([t * schlag + z(0, 0.018), i, m, l * z(0.86, 1.08), d * schlag]);
  // Thema aus zwei Halbsätzen zu je vier Takten: der erste fragt, der zweite antwortet auf dem Grundton
  const thema = weg => {
    const r = [eins(RHYTHMUS[T]), eins(RHYTHMUS[T])], teil = []; let p = eins([2, 4, 4, 7]); const richtung = [eins([-1, 1]), eins([-1, 1])];
    for (let t = 0; t < 8; t++) {
      const a = weg[t % weg.length], ende = t === 3 || t === 7, form = ende ? [T] : r[t % 2], takte = []; let o = 0;
      form.forEach((d, i) => {
        if (i === 0) { const ziele = [a, a + 2, a + 4, a + 7, a + 9, a - 3].filter(q => q > -2 && q < 11); p = t === 7 ? (p > 3 ? 7 : 0) : ziele.sort((x, y) => Math.abs(x - p) - Math.abs(y - p))[Math.random() < 0.7 ? 0 : 1]; }
        else p += richtung[t % 2] * (Math.random() < 0.75 ? 1 : 2) * (Math.random() < 0.85 ? 1 : -1); if (p > 10) p -= 3; if (p < -2) p += 3;
        takte.push([o, p, d]); o += d;
      }); teil.push(takte);
    }
    return teil;
  };
  const naturton = q => { const l = [0, 2, 4, 7, 9, 11, 14]; return l.reduce((a, b) => Math.abs(b - q) < Math.abs(a - q) ? b : a); };   // das Alphorn bläst nur Dreiklangstöne
  const spiele = (t0, teil, laut, inst, hoch) => teil.forEach((takte, t) => { if (s.karg && Math.random() < s.karg && t !== 7) return; for (const [o, p, d] of takte) { const q = s.natur || inst === 'alphorn' ? naturton(p) : p; setze(t0 + t * T + o, inst, hoehe(q, ton + hoch), laut * (o === 0 ? 1 : 0.82), d * 0.95); } });
  const unter = (t0, weg, takte, laut) => {
    for (let t = 0; t < takte; t++) {
      const a = weg[t % weg.length], b = t0 + t * T, ak = [a, a + 2, a + 4];
      if (s.flaeche && laut > 0.5) for (const q of ak) setze(b, 'streicher', hoehe(q, ton), 0.55 * s.flaeche * laut, T * 1.02);
      if (art === 'laendler') { setze(b, begleit, hoehe(t % 2 ? a + 4 : a, ton - 12), 0.75 * laut, 1.6); for (const k of [1, 2]) for (const q of ak) setze(b + k + (q - a) * 0.012, begleit, hoehe(q, ton), 0.34 * laut, 0.8); }
      else if (art === 'arpeggio') { const f = eins([[0, 2, 4, 7, 4, 2], [0, 4, 7, 9, 7, 4]]); f.forEach((q, i) => setze(b + i * T / 6, begleit, hoehe(a + q, ton - (i ? 0 : 12)), (i ? 0.38 : 0.62) * laut, 2)); }
      else if (art === 'fluss') [0, 4, 7, 9, 11, 9, 7, 4].forEach((q, i) => { if (i === 0 || Math.random() < 0.88) setze(b + i * T / 8, begleit, hoehe(a + q, ton - 12), (i ? 0.36 : 0.6) * laut, 2.2); });
      else if (art === 'weit') { setze(b, begleit, hoehe(a, ton - 12), 0.6 * laut, 4); setze(b + 0.5, begleit, hoehe(a + 4, ton - 12), 0.4 * laut, 3.5); if (Math.random() < 0.7) setze(b + 1, begleit, hoehe(a + 9, ton - 12), 0.36 * laut, 3); if (Math.random() < 0.4) setze(b + 2.5, begleit, hoehe(a + 7, ton), 0.26 * laut, 2); }
      else for (let i = 0; i < 3; i++) if (Math.random() < 0.6) setze(b + Math.floor(z(0, T * 2)) / 2, begleit, hoehe(a + eins([0, 2, 4, 7]), ton + 24), 0.5 * laut, 3);
    }
  };
  const a = thema(A), b = thema(B), hoch = solo === 'alphorn' ? (tief ? 12 : 0) : solo === 'floete' ? 24 : solo === 'glocke' ? 24 : 12, laut = 0.9, zweit = eins(s.melodie), h2 = zweit === 'floete' || zweit === 'glocke' ? 24 : zweit === 'alphorn' ? 0 : 12; let t = 0;
  unter(t, A, 2, 0.8); t += 2 * T; unter(t, A, 8, 0.9); spiele(t, a, laut, solo, hoch); t += 8 * T;
  if (T === 3 || s.takt * schlag * 8 < 28) { unter(t, A, 8, 1); spiele(t, a, laut * 0.95, solo, hoch); if (Math.random() < 0.6) spiele(t, a.map(k => k.filter(x => x[0] === 0).map(([o, p]) => [o, p - 2, T])), 0.45, nachts ? 'harfe' : 'zither', 12); t += 8 * T; }
  unter(t, B, 8, 1); spiele(t, b, laut, zweit, h2); t += 8 * T; unter(t, A, 8, 0.9); spiele(t, a, laut * 0.9, solo, hoch); t += 8 * T;
  if (s.natur) for (const e of n.filter(e => e[1] === 'alphorn')) if (e[4] > schlag) n.push([e[0] + 1.35, 'alphorn', e[2], e[3] * 0.22, e[4] * 0.8]);   // das Echo kommt vom Berg zurück
  for (const [i, q] of [0, 4, 7, 9].entries()) setze(t + i * 0.35, begleit === 'glocke' ? 'harfe' : begleit, hoehe(q, ton - 12), 0.6 - i * 0.08, 5); setze(t, 'streicher', ton, 0.5, T * 1.5);
  n.sort((x, y) => x[0] - y[0]); return { name: s.name, noten: n, dauer: (t + T + 2) * schlag };
}

export class Musik {
  constructor(klang, rufe) { this.klang = klang; this.rufe = rufe; this.an = true; this.puffer = new Map(); this.offen = -1; this.hall = null; this.stueck = null; this.i = 0; this.t0 = 0; this.pause = 5; this.land = ''; this.fremd = 0; this.nachts = false; this.laufend = new Set(); }
  stelle(an) { if (this.an && !an) this.ende(1.2); if (!this.an && an) this.pause = 1.5; this.an = an; }
  ende(dauer) { if (!this.stueck) return; const c = this.klang.ctx, g = this.g; g.gain.cancelScheduledValues(c.currentTime); for (const x of [g, this.hallAn]) x.gain.setTargetAtTime(0, c.currentTime, dauer / 3); for (const q of this.laufend) try { q.stop(c.currentTime + dauer * 1.6); } catch { /* schon fertig */ } { const h = this.hallAn; setTimeout(() => { g.disconnect(); h.disconnect(); }, dauer * 1600 + 300); } this.stueck = null; }
  // Ein fertig berechneter Klang kommt vom Arbeiter
  nimm({ n, m, d }) {
    const c = this.klang.ctx; this.offen--; if (n !== 'hall') { const b = c.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); this.puffer.set(n + m, b); return; }
    const l = d.length / 2, q = RATE / c.sampleRate, b = c.createBuffer(2, Math.floor((l - 2) / q), c.sampleRate);   // der Nachhall muss die Rate der Ausgabe haben
    for (let k = 0; k < 2; k++) { const a = b.getChannelData(k); for (let i = 0; i < a.length; i++) { const p = i * q, j = Math.floor(p), r = p - j; a[i] = d[k * l + j] * (1 - r) + d[k * l + j + 1] * r; } }
    this.hall = c.createConvolver(); this.hall.buffer = b; const g = c.createGain(); g.gain.value = 0.55; this.hall.connect(g); g.connect(this.klang.kanal.musik);
  }
  // land: Schlüssel der Stimmung, zeit: 0..1
  schritt(dt, biom, zeit, tief) {
    const k = this.klang, c = k.ctx; if (!this.an || !c || c.state !== 'running' || k.regler.musik <= 0 || k.regler.gesamt <= 0) return; if (this.offen < 0) { this.offen = ALLE.length; for (const [n, m] of ALLE) this.rufe(n, m); } if (this.offen > 0) return;
    const land = tief ? 'tiefe' : LAND[biom] || 'wald', nacht = zeit > 0.54 && zeit < 0.95;
    if (this.stueck === null) { if ((this.pause -= dt) > 0) return; this.beginne(land, zeit, nacht); }
    this.fremd = land !== this.land || nacht !== this.nachts ? this.fremd + dt : 0; if (this.fremd > 28) { this.ende(5); this.pause = z(5, 12); this.fremd = 0; return; }   // andere Gegend: ausklingen lassen und neu beginnen
    const jetzt = c.currentTime - this.t0, n = this.stueck.noten; while (this.i < n.length && n[this.i][0] < jetzt + 1.2) this.note(n[this.i++]);
    if (jetzt > this.stueck.dauer) { const g = this.g, h = this.hallAn; setTimeout(() => { g.disconnect(); h.disconnect(); }, 8000); this.stueck = null; this.pause = z(18, 46); }
  }
  beginne(land, zeit, nacht) { const c = this.klang.ctx; this.land = land; this.nachts = nacht; this.fremd = 0; this.stueck = komponiere(land, zeit); this.i = 0; this.t0 = c.currentTime + 0.25; this.laufend = new Set(); this.g = c.createGain(); this.g.connect(this.klang.kanal.musik); this.hallAn = c.createGain(); this.hallAn.connect(this.hall); }
  note([t, name, m, laut, dauer]) {
    const c = this.klang.ctx, I = INSTRUMENTE[name], wann = Math.max(c.currentTime, this.t0 + t); let b = I.toene[0]; for (const x of I.toene) if (Math.abs(x - m) < Math.abs(b - m)) b = x;
    const q = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), h = c.createGain(), gezupft = I.an < 0.01, ende = wann + (gezupft ? Math.max(dauer, 1.4) : dauer), l = I.laut * laut; q.buffer = this.puffer.get(name + b); q.playbackRate.value = 2 ** ((m - b) / 12);
    g.gain.setValueAtTime(0, wann); g.gain.linearRampToValueAtTime(l, wann + Math.min(I.an, dauer * 0.5)); if (!gezupft) g.gain.setTargetAtTime(l * 0.85, wann + I.an, 0.6); g.gain.setTargetAtTime(0, Math.max(wann + I.an, ende - I.ab * 0.25), I.ab / 3.5);
    p.pan.value = name === 'streicher' ? z(-0.35, 0.35) : { zither: -0.25, harfe: 0.2, floete: 0.12, klarinette: -0.1, alphorn: 0, glocke: 0.35 }[name]; h.gain.value = I.hall * 0.6;
    q.connect(g); g.connect(p); p.connect(this.g); p.connect(h); h.connect(this.hallAn); this.laufend.add(q); q.onended = () => { this.laufend.delete(q); p.disconnect(); h.disconnect(); }; q.start(wann); q.stop(ende + I.ab * 1.3);
  }
}
