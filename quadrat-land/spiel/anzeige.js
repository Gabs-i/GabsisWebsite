// Leben, Hunger und Luft als kleine Pixelbilder über der Schnellleiste
const FARBE = { '#': '#1c1512', r: '#d8362c', R: '#ff6a55', d: '#9c1f1d', w: '#fff1e6', l: '#3b2b2a', L: '#4c3836',
  b: '#c98a3e', B: '#eab865', k: '#8a5524', h: '#f8dfa4', c: '#8fd0ee', C: '#d8f4ff', x: '#4b9cc9', g: '#f2c04a' };
// Herz, Breze und Luftblase; jeweils voll, dazu die leere Hülle
const HERZ = ['.##...##.', '#RR#.#rr#', '#RwRrrrr#', '#RRrrrrd#', '#rrrrrrd#', '.#rrrrd#.', '..#rrd#..', '...#d#...', '....#....'];
const BREZE = ['..###.###..', '.#hBB#BBB#.', '#hB##B##Bb#', '#B#.#B#.#b#', '#B#.#b#.#b#', '#Bb#Bwb#bk#', '.#bBb#Bbk#.', '..#wB#Bw#..', '...#####...'];
const LEER = z => z.map(t => t.replace(/[^.#]/g, 'l'));
const BLASE = ['..xxxx..', '.xCccxx.', 'xCwCcccx', 'xCCccccx', 'xcccccxx', 'xccccxcx', '.xxcccx.', '..xxxx..'];
const PLATZT = ['x..x..x.', '...x....', '.x....x.', 'xx....xx', '........', '.x....x.', '...x....', 'x..x..x.'];

function male(g, z, x0, y0, von = 0, bis = 99, weiss = false) {
  for (let y = 0; y < z.length; y++) for (let x = Math.max(0, von); x < Math.min(z[y].length, bis); x++) { const f = z[y][x]; if (f === '.') continue; g.fillStyle = weiss && f === '#' ? '#ffffff' : FARBE[f]; g.fillRect(x0 + x, y0 + y, 1, 1); }
}
export class Anzeige {
  // leinwand: 10 Bilder links für Leben, 10 rechts für Hunger, darüber rechts die Luft
  constructor(leinwand) { this.l = leinwand; this.b = leinwand.width = 230; this.h = leinwand.height = 23; this.g = leinwand.getContext('2d'); this.stand = ''; this.uhr = 0; this.blitz = 0; this.alt = 20; }
  // leben und hunger 0 bis 20, luft 0 bis 1
  zeige(dt, leben, hunger, luft) {
    this.uhr += dt; if (leben < this.alt) this.blitz = 0.6; this.alt = leben; this.blitz = Math.max(0, this.blitz - dt);
    const takt = Math.floor(this.uhr * 9), bangt = leben <= 4, knurrt = hunger <= 4, weiss = this.blitz > 0 && (takt & 1) === 0, L = Math.ceil(leben), H = Math.ceil(hunger), A = luft >= 1 ? -1 : Math.ceil(luft * 10 - 0.001), knapp = A >= 0 && luft * 10 % 1 > 0.8;
    const s = L + '|' + H + '|' + A + '|' + weiss + '|' + knapp + (bangt || knurrt ? '|' + takt : ''); if (s === this.stand) return; this.stand = s;
    const g = this.g, wackelt = (i, an) => an ? ((takt * 7 + i * 5) % 3) - 1 : 0; g.clearRect(0, 0, this.b, this.h);
    for (let i = 0; i < 10; i++) {
      const x = 1 + i * 10, y = 13 + wackelt(i, bangt); male(g, this.leerH ??= LEER(HERZ), x, y, 0, 99, weiss); if (L >= i * 2 + 1) male(g, HERZ, x, y, 0, L >= i * 2 + 2 ? 99 : 5, weiss);
      const u = this.b - 12 - i * 11, v = 13 + wackelt(i + 3, knurrt); male(g, this.leerB ??= LEER(BREZE), u, v); if (H >= i * 2 + 1) male(g, BREZE, u, v, H >= i * 2 + 2 ? 0 : 6);
      if (A >= 0 && i < A) male(g, i === A - 1 && knapp && A < 10 ? PLATZT : BLASE, this.b - 10 - i * 11, 2);
    }
  }
}
