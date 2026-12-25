// Figur bearbeiten: Fläche wählen, Pixel malen, Vorschau zum Drehen.
import { TEILE, SEITEN, masse, stelle, standardHaut } from './figur.js';
import { N, U, V } from './raum.js';

const $ = id => document.getElementById(id);
const FARBEN = ['#e2b08a', '#c68a5e', '#8a5a3c', '#5a3826', '#86401f', '#a2522c', '#d8a040', '#f0d878', '#1e1c1e', '#58585c', '#a0a2a4', '#f4f2ec', '#26686f', '#3e86b0', '#2c4c8c', '#5c3c86', '#a83c34', '#d8703a', '#3c7a3c', '#86b04c'];
const alsHex = (d, i) => '#' + [0, 1, 2].map(a => d[i + a].toString(16).padStart(2, '0')).join('');

export class Hautfenster {
  constructor() {
    this.teil = 0; this.seite = 5; this.farbe = FARBEN[0]; this.werkzeug = 'stift'; this.w = 0.5; this.n = -0.15; this.d = null; this.vorher = [];
    this.flaechen = []; for (let i = 0; i < 36; i++) { const [b, h] = masse(i / 6 | 0, i % 6), c = document.createElement('canvas'); c.width = b; c.height = h; this.flaechen.push(c); }
    const knopf = (ort, text, tu) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = tu; $(ort).append(b); return b; };
    this.kTeil = TEILE.map((t, i) => knopf('fTeile', t.name, () => { this.teil = i; this.zeige(); }));
    this.kSeite = [5, 4, 0, 1, 2, 3].map(s => [s, knopf('fSeiten', SEITEN[s], () => { this.seite = s; this.zeige(); })]);
    this.kZeug = [['stift', 'Stift'], ['fuellen', 'Füllen'], ['pipette', 'Pipette']].map(([z, t]) => [z, knopf('fZeug', t, () => { this.werkzeug = z; this.zeige(); })]);
    this.kZurueck = knopf('fZeug', 'Rückgängig', () => { if (this.vorher.length) { this.d = this.vorher.pop(); this.alles(); } });
    for (const f of FARBEN) { const b = knopf('fFarben', '', () => this.nimm(f)); b.style.background = f; b.dataset.farbe = f; b.setAttribute('aria-label', 'Farbe ' + f); }
    $('fFrei').oninput = () => this.nimm($('fFrei').value);
    const g = $('fGitter'); let malt = false, letzter = '';
    const male = e => {
      const r = g.getBoundingClientRect(), [b, h] = masse(this.teil, this.seite), x = Math.floor((e.clientX - r.left) / r.width * b), y = Math.floor((e.clientY - r.top) / r.height * h);
      if (x < 0 || y < 0 || x >= b || y >= h || letzter === x + ',' + y) return; letzter = x + ',' + y; this.tupfe(x, y);
    };
    g.addEventListener('pointerdown', e => { if (e.button !== 0) return; g.setPointerCapture(e.pointerId); malt = true; letzter = ''; if (this.werkzeug !== 'pipette') this.merke(); male(e); });
    g.addEventListener('pointermove', e => { if (malt && this.werkzeug === 'stift') male(e); }); for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, () => { malt = false; });
    const v = $('fVorschau'); let zieht = false; v.addEventListener('pointerdown', e => { zieht = true; v.setPointerCapture(e.pointerId); }); for (const n of ['pointerup', 'pointercancel']) v.addEventListener(n, () => { zieht = false; });
    v.addEventListener('pointermove', e => { if (!zieht) return; this.w += e.movementX * 0.012; this.n = Math.max(-0.9, Math.min(0.9, this.n - e.movementY * 0.01)); this.vorschau(); });
    $('fStandard').onclick = () => { this.merke(); this.d = standardHaut(); this.alles(); };
  }
  oeffne(haut) { this.d = haut.slice(); this.vorher = []; this.alles(); }
  merke() { this.vorher.push(this.d.slice()); if (this.vorher.length > 60) this.vorher.shift(); }
  nimm(f) { this.farbe = f; if (this.werkzeug === 'pipette') this.werkzeug = 'stift'; this.zeige(); }
  setze(x, y) { const i = stelle(this.teil, this.seite, x, y); for (let a = 0; a < 3; a++) this.d[i + a] = parseInt(this.farbe.slice(1 + a * 2, 3 + a * 2), 16); }
  tupfe(x, y) {
    if (this.werkzeug === 'pipette') { this.nimm(alsHex(this.d, stelle(this.teil, this.seite, x, y))); return; }
    if (this.werkzeug === 'fuellen') { const [b, h] = masse(this.teil, this.seite); for (let q = 0; q < h; q++) for (let p = 0; p < b; p++) this.setze(p, q); } else this.setze(x, y);
    this.flaeche(this.teil * 6 + this.seite); this.zeige();
  }
  flaeche(i) { const c = this.flaechen[i], g = c.getContext('2d'), b = g.createImageData(c.width, c.height), a = stelle(i / 6 | 0, i % 6, 0, 0); for (let p = 0; p < c.width * c.height; p++) { for (let k = 0; k < 3; k++) b.data[p * 4 + k] = this.d[a + p * 3 + k]; b.data[p * 4 + 3] = 255; } g.putImageData(b, 0, 0); }
  alles() { for (let i = 0; i < 36; i++) this.flaeche(i); this.zeige(); }
  zeige() {
    const an = (b, ja) => b.setAttribute('aria-pressed', ja);
    this.kTeil.forEach((b, i) => an(b, i === this.teil)); for (const [s, b] of this.kSeite) an(b, s === this.seite); for (const [z, b] of this.kZeug) an(b, z === this.werkzeug); this.kZurueck.disabled = !this.vorher.length;
    for (const b of $('fFarben').children) an(b, b.dataset.farbe === this.farbe); $('fFrei').value = this.farbe;
    const [b, h] = masse(this.teil, this.seite), g = $('fGitter'), p = 20; g.width = b * p; g.height = h * p; g.style.width = b * p + 'px'; g.style.height = h * p + 'px';
    const k = g.getContext('2d'); k.imageSmoothingEnabled = false; k.drawImage(this.flaechen[this.teil * 6 + this.seite], 0, 0, g.width, g.height); k.fillStyle = 'rgba(0,0,0,.22)'; for (let x = 1; x < b; x++) k.fillRect(x * p, 0, 1, h * p); for (let y = 1; y < h; y++) k.fillRect(0, y * p, b * p, 1);
    this.vorschau();
  }
  // Schrägansicht ohne Perspektive: jede sichtbare Fläche ist nur eine verzerrte Zeichnung
  vorschau() {
    const c = $('fVorschau'), g = c.getContext('2d'), M = 10.5, cw = Math.cos(this.w), sw = Math.sin(this.w), cn = Math.cos(this.n), sn = Math.sin(this.n);
    // Blick von vorn auf die nach -z schauende Figur: Bildschirm rechts = -x
    const dreh = ([x, y, z]) => { const a = -x * cw - z * sw, t = x * sw - z * cw; return [a, y * cn + t * sn, t * cn - y * sn]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; const liste = [];
    TEILE.forEach((t, p) => { const m = [t.ort[0] + t.b / 2, t.ort[1] + t.h / 2 - 15.5, t.ort[2] + t.t / 2], r = [t.b / 2, t.h / 2, t.t / 2]; for (let f = 0; f < 6; f++) { const n = dreh(N[f]); if (n[2] <= 0.001) continue; const e = [0, 1, 2].map(a => m[a] + (N[f][a] - U[f][a] + V[f][a]) * r[a]); liste.push([dreh(m)[2] + n[2] * 0.01, p, f, dreh(e), dreh(U[f]), dreh(V[f]), n]); } });
    liste.sort((a, b) => a[0] - b[0]);
    for (const [, p, f, e, u, v, n] of liste) {
      g.setTransform(u[0] * M, -u[1] * M, -v[0] * M, v[1] * M, c.width / 2 + e[0] * M, c.height / 2 - e[1] * M); const b = this.flaechen[p * 6 + f]; g.drawImage(b, 0, 0);
      g.fillStyle = `rgba(0,0,0,${f === 2 ? 0 : f === 3 ? 0.4 : 0.05 + 0.28 * (1 - n[2])})`; g.fillRect(0, 0, b.width, b.height);
      if (p === this.teil && f === this.seite) { g.strokeStyle = 'rgba(255,214,90,.9)'; g.lineWidth = 0.35; g.strokeRect(0.18, 0.18, b.width - 0.36, b.height - 0.36); }
    }
  }
}
