// Leben, Hunger und Luft als schlanke Balken über der Schnellleiste
const F = 4, B = 230, H = 23;                        // Zeichenfläche in Einheiten, F Bildpunkte je Einheit
const HERZ = 'M5 9.2C2.4 7.2 .5 5.6 .5 3.4 .5 1.9 1.6 .8 3 .8c.9 0 1.6.4 2 1.1C5.400 1.200 6.100 .8 7 .8c1.400 0 2.500 1.100 2.500 2.600C9.500 5.600 7.600 7.200 5 9.200z';
const BREZE = 'M3.300 8.700C4.800 7.500 7.600 5.600 7.900 3.600 8.200 1.700 6 1 5 2.800 4 1 1.800 1.700 2.100 3.600 2.400 5.600 5.200 7.500 6.700 8.700M3.300 8.700C.4 7.900 -.2 3.700 1.500 1.900M6.700 8.700C9.600 7.900 10.200 3.700 8.500 1.900';
const BLASE = 'M5 1a4 4 0 1 0 .001 0zM3.400 3.200a2 2 0 0 1 1.400-.8';
export class Anzeige {
  // leinwand: links das Leben, rechts der Hunger, darüber rechts die Luft
  constructor(leinwand) { leinwand.width = B * F; leinwand.height = H * F; this.g = leinwand.getContext('2d'); this.stand = ''; this.uhr = 0; this.blitz = 0; this.alt = 20; this.zeigt = [20, 20, 1]; this.herz = new Path2D(HERZ); this.breze = new Path2D(BREZE); this.blase = new Path2D(BLASE); }
  // leben und hunger 0 bis 20, luft 0 bis 1
  zeige(dt, leben, hunger, luft) {
    this.uhr += dt; if (leben < this.alt) this.blitz = 0.6; this.alt = leben; this.blitz = Math.max(0, this.blitz - dt);
    const ziel = [Math.ceil(leben), Math.ceil(hunger), Math.max(0, luft)], z = this.zeigt; for (let i = 0; i < 3; i++) { const d = ziel[i] - z[i]; z[i] = Math.abs(d) < 0.02 ? ziel[i] : z[i] + d * Math.min(1, dt * 9); }   // Balken gleiten zum neuen Stand
    const puls = k => k ? 0.5 + 0.5 * Math.sin(this.uhr * 9) : 0, pl = puls(leben <= 4), ph = puls(hunger <= 4), pa = puls(luft < 0.25), w = this.blitz > 0 ? this.blitz / 0.6 : 0;
    const s = [z[0].toFixed(2), z[1].toFixed(2), z[2].toFixed(3), luft < 1, w.toFixed(2), pl.toFixed(1), ph.toFixed(1), luft < 1 ? pa.toFixed(1) : 0].join('|'); if (s === this.stand) return; this.stand = s;
    const g = this.g; g.setTransform(F, 0, 0, F, 0, 0); g.clearRect(0, 0, B, H);
    this.balken(1, 13, z[0] / 20, '#ec6a58', '#c23f35', this.herz, true, pl, w); this.balken(120, 13, z[1] / 20, '#efc27a', '#c98f42', this.breze, false, ph, 0); if (luft < 1) this.balken(120, 1.5, z[2], '#a5dcf4', '#5aa9d6', this.blase, false, pa, 0);
  }
  balken(x, y, teil, hell, dunkel, bild, voll, puls, weiss) {
    const g = this.g, b = 109, h = 4.6, x0 = x + 13, w = b - 13, y0 = y + 2.4, rund = (u, v, p, q) => { g.beginPath(); g.roundRect(u, v, p, q, Math.min(p, q) / 2); g.fill(); };
    g.fillStyle = 'rgba(30,20,13,.62)'; rund(x0, y0, w, h); if (puls > 0) { g.fillStyle = `rgba(226,74,56,${0.4 * puls})`; rund(x0, y0, w, h); }
    const l = Math.max(0, Math.min(1, teil)) * (w - 1.2); if (l > 0.05) { const f = g.createLinearGradient(0, y0, 0, y0 + h); f.addColorStop(0, hell); f.addColorStop(1, dunkel); g.save(); g.beginPath(); g.roundRect(x0 + 0.6, y0 + 0.6, w - 1.2, h - 1.2, (h - 1.2) / 2); g.clip(); g.fillStyle = f; rund(x0 + 0.6, y0 + 0.6, Math.max(l, 1.6), h - 1.2); if (weiss > 0) { g.fillStyle = `rgba(255,255,255,${weiss * 0.7})`; g.fillRect(x0, y0, w, h); } g.restore(); }
    const k = 1 + puls * 0.12; g.save(); g.translate(x + 5, y + 4.7); g.scale(k * 0.95, k * 0.95); g.translate(-5, -5); g.lineCap = g.lineJoin = 'round'; g.lineWidth = voll ? 1.3 : 3; g.strokeStyle = 'rgba(30,18,10,.8)'; g.stroke(bild); if (voll) { g.fillStyle = hell; g.fill(bild); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(3, 2.8, 1.1, 0.8, -0.6, 0, 7); g.fill(); } else { g.lineWidth = 1.5; g.strokeStyle = hell; g.stroke(bild); } g.restore();
  }
}
