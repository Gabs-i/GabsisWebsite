// Symbole für Inventar und Schnellleiste: Blöcke als kleine Würfel, Gegenstände als Pixelbilder.
import * as D from './daten.js';
import { T } from './texturen.js';

const G = 64, SPALTEN = 10;
const WERKZEUGE = [
  ['................', '.....MMMMMM.....', '....MMMMMMMMM...', '.........MMMMM..', '..........SMMM..', '.........SS.MMM.', '........SS...MM.', '.......SS....MM.', '......SS.....MM.', '.....SS......M..', '....SS..........', '...SS...........', '..SS............', '.SS.............', '.S..............', '................'],
  ['................', '.....MMM........', '....MMMMM..SS...', '...MMMMMMMSS....', '...MMMMMMSSM....', '...MMMMMSSMM....', '....MMMSSMMM....', '.....MSSMMM.....', '......SS.MM.....', '.....SS.........', '....SS..........', '...SS...........', '..SS............', '.SS.............', '.S..............', '................'],
  ['................', '..........MMM...', '.........MMMMM..', '........MMMMMM..', '........MMMMMM..', '........MMMMM...', '........SMMM....', '.......SS.......', '......SS........', '.....SS.........', '....SS..........', '...SS...........', '..SS............', '.SSS............', '.SS.............', '................'],
  ['.............MM.', '............MMM.', '...........MMM..', '..........MMM...', '.........MMM....', '........MMM.....', '.......MMM......', '..D...MMM.......', '..DD.MMM........', '...DDMM.........', '...SDDD.........', '..SS.DDD........', '.SS....D........', '.S..............', '................', '................'],
];
const GEGENSTAENDE = {
  [D.STOCK]: ['................', '...........SS...', '..........SSS...', '.........SSS....', '.........SS.....', '........SS......', '.......SSS......', '.......SS.......', '......SS........', '.....SSS........', '.....SS.........', '....SS..........', '...SSS..........', '...SS...........', '................', '................'],
  [D.KOHLE]: ['................', '................', '......KKKK......', '....KKKLKKK.....', '...KKLLKKKKK....', '..KKLLKKKKKKK...', '..KKKKKKKLKKK...', '..KKKKKKLLKKKK..', '..KLKKKKKKKKKK..', '..KLLKKKKKKKKK..', '...KKKKKKLKKK...', '...KKKKKLLKKK...', '....KKKKKKKK....', '......KKKK......', '................', '................'],
  [D.FLEISCH_ROH]: ['................', '................', '.....RRRRRR.....', '...RRRRRRRRRR...', '..RRRWWRRRRRRR..', '..RRWBBWRRRRRR..', '..RRWBBWRRWRRR..', '..RRRWWRRRWWRR..', '..RRRRRRRRRWRR..', '...RRRRWRRRRRW..', '...WRRRRWWRRW...', '....WWRRRRWW....', '......WWWW......', '................', '................', '................'],
};
GEGENSTAENDE[D.WOLLE] = ['................', '................', '.....OOOO.......', '...OOOPOOOOO....', '..OOPOOOOOPOO...', '..OOOOOPOOOOOO..', '.OPOOOPPPOOOPO..', '.OOOOPPOPPOOOO..', '.OOPOPOOOPOOPO..', '.OOOOPPOPPOOOO..', '..OPOOPPPOOPO...', '..OOOOOOOOOOO...', '...OOPOOOPOO....', '.....OOOOO......', '................', '................'];
GEGENSTAENDE[D.BETT] = ['................', '................', '................', '................', '..........WWW...', '.S......WWWWWW..', '.SUU...WWWWWWWS.', '.SUUUUUXWWWWWWS.', '.SUUVUUUUXWWWWS.', '.SUUUVUUUUUXWWS.', '.SSUUUVUUUUUUSS.', '..SSSUUUVUUSSSS.', '..S..SSSUUSSS.S.', '..S....SSSS...S.', '.......S........', '................'];
const EI = ['................', '......EEEE......', '.....EEEEEE.....', '....EEFEEEEE....', '....EFFEEEEE....', '...EEEFEEEFEE...', '...EEEEEEFFFE...', '...EFEEEEEFEE...', '..EFFFEEEEEEEE..', '..EEFEEEFEEEEE..', '..EEEEEFFFEEFE..', '..EEEEEEFEEFFE..', '...EEFEEEEEEE...', '....EEEEEEEE....', '......EEEE......', '................'];
// Grundfarbe und Flecken je Tier, Reihenfolge wie D.TIERNAMEN
const EIFARBEN = [[[142, 92, 54], [222, 200, 166]], [[186, 160, 126], [240, 230, 214]], [[84, 70, 58], [160, 120, 106]], [[238, 232, 220], [92, 80, 72]], [[240, 233, 222], [146, 82, 44]], [[196, 118, 60], [206, 48, 40]],
  [[210, 108, 44], [246, 240, 230]], [[120, 118, 116], [36, 34, 36]], [[34, 106, 72], [228, 164, 58]], [[120, 118, 118], [244, 196, 62]], [[92, 62, 42], [158, 118, 84]],
  [[36, 34, 38], [206, 48, 40]], [[142, 100, 66], [196, 190, 180]], [[232, 206, 72], [52, 78, 116]], [[142, 132, 92], [196, 82, 62]], [[176, 186, 196], [226, 138, 110]], [[92, 112, 62], [206, 206, 142]], [[174, 128, 62], [236, 204, 134]],
  [[156, 112, 68], [234, 218, 188]], [[158, 124, 82], [84, 70, 58]], [[142, 122, 100], [82, 66, 54]], [[184, 88, 40], [246, 236, 218]], [[142, 154, 168], [48, 54, 66]], [[236, 176, 52], [58, 40, 28]], [[112, 78, 54], [206, 184, 156]],
  [[172, 104, 56], [240, 226, 204]], [[92, 66, 44], [196, 148, 82]], [[238, 238, 234], [214, 72, 44]], [[98, 134, 58], [186, 202, 96]], [[112, 90, 66], [206, 188, 156]], [[146, 106, 66], [244, 148, 34]], [[46, 46, 52], [196, 44, 38]], [[242, 240, 232], [226, 150, 52]]];
for (let i = 0; i < D.TIERNAMEN.length; i++) GEGENSTAENDE[D.EI_AB + i] = EI;
GEGENSTAENDE[D.FLEISCH_GEBRATEN] = GEGENSTAENDE[D.FLEISCH_ROH].map(z => z.replace(/W/g, 'H'));
const BILD = (id, ...zeilen) => { while (zeilen.length < 16) zeilen.push('................'); GEGENSTAENDE[id] = zeilen.map(z => z.padEnd(16, '.')); };
const L0 = '................';
BILD(D.FLIEGENPILZ, L0, '.....rrrrrr.....', '...rrrwrrrrrr...', '..rrrrrrrrwrrr..', '..rwrrrrrrrrrr..', '.rrrrrrwrrrrwrr.', '.rrwrrrrrrrrrrr.', '.rrrrrrrrrwrrrr.', '..nnnnccccnnnn..', '......cccc......', '......cccn......', '.....cccccc.....', '......cccn......', '......cccn......', '.....ccccnn.....', '......ccnn......');
BILD(D.STEINPILZ, L0, L0, L0, '....iiiiiiii....', '..iiiiiiiiiiii..', '..iiiiiiiiiiii..', '.iiiiiiiiiiiiii.', '.iiiiiiiiiiiiii.', '..ccccccccccnn..', '.....cccccc.....', '....cccccccn....', '....cccccccn....', '....cccccccn....', '....ccccccnn....', '.....cccccn.....', L0);
BILD(D.PARASOL, '.......ii.......', '.....cciicc.....', '...ccncccccnc...', '..cccccnccccccc.', '.ccnccccccccnccc', '.nnnnnnccnnnnnnn', '.......cc.......', '......nccn......', '.......cc.......', '.......cn.......', '.......cc.......', '.......cn.......', '.......cc.......', '.......cn.......', '......cccn......', '......cccn......');
BILD(D.BAUMPILZ, L0, L0, L0, '.nnnnnnn........', '.nggggggnn......', '.ngggggggggn....', '.niiiiiiiiiin...', '.ciiiiiiiiiiic..', '.ccccccccccccc..', '..nnnnnnnnnn....', L0, '.ggggg..........', '.iiiiiii........', '.cccccccc.......', '..nnnnn.........', L0);
BILD(D.ZWEIGE, L0, L0, '............h...', '...h.......hh...', '...hh.....hh....', '....hh...hh.....', '.....hh.hh......', '......hhhhhhhh..', '.....hhh....hhh.', '....hh.hh.......', '...hh...hh......', '..hh.....hh.....', '.hh.......hhh...', '............hh..', L0, L0);
BILD(D.STEINCHEN, L0, L0, L0, L0, '.........ggg....', '........ggggg...', '........gggkk...', '...gg....kkk....', '..gggg..........', '..ggkkk...gg....', '...kkk...gggg...', '.........gkkk...', '.....gg...kk....', '....ggkk........', '.....kk.........', L0);
const BEEREN = (id, a) => BILD(id, L0, '........ll......', '......llll......', '.......l..ll....', '....aa.laall....', '...aaaaaaaa.....', '...awaaawaaa....', '...aaaaaaaaa....', '..aabaaabaaaa...', '..awaabaaawaa...', '..aaaawaaaaaa...', '...abaaaabaa....', '....aaabaaa.....', '......aaa.......', L0, L0);
for (const b of [D.HEIDELBEEREN, D.PREISELBEEREN, D.HIMBEEREN, D.BROMBEEREN]) BEEREN(b);
BILD(D.APFEL, '........h.......', '........h.ll....', '.......h.lll....', '...rrr.hrrr.....', '..rrrrrrrrrrr...', '.rrwwrrrrrrrrr..', '.rwwrrrrrrrrrr..', '.rwrrrrrrrrryy..', '.rrrrrrrrrrryy..', '.rrrrrrrrrryyy..', '.rrrrrrrrryyyb..', '..rrrrrrrryyb...', '..rrrrrrryybb...', '...rrrrrrybb....', '....rrr.rbb.....', L0);
const BEERENFARBE = { [D.HEIDELBEEREN]: [70, 84, 150], [D.PREISELBEEREN]: [206, 40, 48], [D.HIMBEEREN]: [214, 62, 96], [D.BROMBEEREN]: [58, 34, 66] };
const FEIN = { r: [204, 44, 36], w: [250, 244, 232], c: [236, 224, 200], n: [196, 178, 146], i: [140, 88, 52], g: [150, 144, 134], k: [104, 100, 94], h: [118, 86, 58], l: [92, 146, 54], y: [226, 190, 70], b: [170, 60, 40] };
const BARREN = ['................', '................', '................', '................', '.....MMMMMMMMM..', '....MMMMMMMMMMM.', '...MMMMMMMMMMDD.', '..MMMMMMMMMMDDD.', '.MMMMMMMMMMDDDD.', '.DDDDDDDDDDDDD..', '.DDDDDDDDDDDD...', '.DDDDDDDDDDD....', '................', '................', '................', '................'];
for (const b of [D.KUPFERBARREN, D.EISENBARREN, D.GOLDBARREN]) GEGENSTAENDE[b] = BARREN;

const FARBE = { S: [140, 100, 60], K: [44, 43, 47], L: [92, 90, 98], B: [238, 230, 210], O: [238, 233, 222], P: [204, 196, 180], U: [44, 112, 118], V: [226, 214, 184], X: [206, 202, 192] };
const STOFF = [null, [168, 126, 78], [138, 139, 141], [214, 217, 221], [176, 116, 236]];
const farbeFuer = (z, id) => {
  if (z >= 'a') { const f = BEERENFARBE[id]; return f && z === 'a' ? f : f && z === 'b' ? f.map(v => v * 0.68) : f && z === 'w' ? f.map(v => v * 0.45 + 140) : FEIN[z]; }
  if (z === 'E' || z === 'F') return EIFARBEN[id - D.EI_AB][z === 'E' ? 0 : 1];
  if (z === 'W' && id === D.BETT) return [248, 245, 238];
  if (z === 'R') return id === D.FLEISCH_GEBRATEN ? [138, 80, 42] : [206, 66, 62];
  if (z === 'W') return [240, 190, 180];
  if (z === 'H') return [186, 124, 70];
  if (z === 'M' || z === 'D') {
    const w = D.DINGE[id].werkzeug, f = w ? STOFF[w.stufe] : id === D.KUPFERBARREN ? [214, 126, 84] : id === D.EISENBARREN ? [214, 217, 221] : [246, 202, 74];
    return z === 'D' ? f.map(v => v * 0.68) : f;
  }
  return FARBE[z];
};

function pixelbild(g, bild, id, x0, y0) {
  const da = (x, y) => y >= 0 && y < 16 && x >= 0 && x < 16 && bild[y][x] !== '.';
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (!da(x, y)) { if (da(x - 1, y) || da(x + 1, y) || da(x, y - 1) || da(x, y + 1)) { g.fillStyle = 'rgba(22,18,16,.85)'; g.fillRect(x0 + x * 4, y0 + y * 4, 4, 4); } continue; }
    const f = farbeFuer(bild[y][x], id), l = (!da(x - 1, y) || !da(x, y - 1) ? 1.16 : !da(x + 1, y) || !da(x, y + 1) ? 0.8 : 1) * (0.96 + (x * 7 + y * 13) % 5 * 0.02);
    g.fillStyle = `rgb(${f.map(v => Math.min(255, v * l) | 0)})`; g.fillRect(x0 + x * 4, y0 + y * 4, 4, 4);
  }
}
function wuerfel(g, tafeln, k, x0, y0, hoch = 30) {
  const zeige = (kachel, a, b, c, d, e, f, dunkel) => {
    g.setTransform(a, b, c, d, x0 + e, y0 + f); g.drawImage(tafeln[kachel], 0, 0);
    if (dunkel) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(0,0,0,${dunkel})`; g.fillRect(0, 0, T, T); g.globalCompositeOperation = 'source-over'; }
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  const s = 26 / T, h = 13 / T, v = hoch / T; y0 += (30 - hoch) / 2;
  zeige(k[0], s, h, -s, h, 32, 4, 0);
  zeige(k.length > 3 ? k[3] : k[2], s, h, 0, v, 6, 17, 0.18);
  zeige(k[2], s, -h, 0, v, 32, 30, 0.36);
}

export function baueSymbole(kacheln) {
  const tafeln = D.KACHELN.map((_, i) => { const c = document.createElement('canvas'); c.width = c.height = T; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(kacheln.slice(i * T * T * 4, (i + 1) * T * T * 4)), T), 0, 0); return c; });
  const alle = D.REIHE, c = document.createElement('canvas'); c.width = SPALTEN * G; c.height = Math.ceil(alle.length / SPALTEN) * G;
  const lage = [], schicht = [], bilder = new Uint8Array(alle.length * T * T * 4), mini = document.createElement('canvas'); mini.width = mini.height = T; const mg = mini.getContext('2d', { willReadFrequently: true });
  const klein = document.createElement('canvas'); klein.width = klein.height = G; const g = klein.getContext('2d'), z = c.getContext('2d');
  alle.forEach((d, i) => {
    g.clearRect(0, 0, G, G); g.imageSmoothingEnabled = false;
    if (d.id === D.FACKEL) { g.drawImage(tafeln[D.KACHEL.fackel], 14, 12, 4, 20, 26, 10, 12, 46); }
    else if (D.FORM[d.id] >= D.F_KREUZ && D.FORM[d.id] !== D.F_TEPPICH && D.FORM[d.id] !== D.F_QUADER && D.BLOECKE[d.id]) { const k = D.BLOECKE[d.id].k; if (D.HOCH[d.id]) { g.drawImage(tafeln[k[0]], 16, 0, 32, 32); g.drawImage(tafeln[k[2]], 16, 32, 32, 32); } else g.drawImage(tafeln[k[2]], 4, 4, 56, 56); }
    else if (D.BLOECKE[d.id] && D.FORM[d.id] === D.F_TEPPICH) wuerfel(g, tafeln, D.BLOECKE[d.id].k, 0, 0, 4);
    else if (D.BLOECKE[d.id] && !GEGENSTAENDE[d.id]) wuerfel(g, tafeln, D.BLOECKE[d.id].k, 0, 0);
    else pixelbild(g, d.werkzeug ? WERKZEUGE[d.werkzeug.art] : GEGENSTAENDE[d.id], d.id, 0, 0);
    mg.clearRect(0, 0, T, T); mg.imageSmoothingEnabled = !!D.BLOECKE[d.id] && !GEGENSTAENDE[d.id]; mg.drawImage(klein, 0, 0, T, T); bilder.set(mg.getImageData(0, 0, T, T).data, i * T * T * 4); schicht[d.id] = i;
    z.drawImage(klein, i % SPALTEN * G, Math.floor(i / SPALTEN) * G);
    lage[d.id] = `${i % SPALTEN / (SPALTEN - 1) * 100}% ${Math.floor(i / SPALTEN) / (c.height / G - 1) * 100}%`;
  });
  document.documentElement.style.setProperty('--symbole', `url(${c.toDataURL()})`);
  document.documentElement.style.setProperty('--symbolmass', `${SPALTEN * 100}% ${c.height / G * 100}%`);
  // Bodenstreifen für das Hauptmenü aus den eigenen Texturen
  const b = document.createElement('canvas'); b.width = 64 * 12; b.height = 64 * 4; const h = b.getContext('2d'); h.imageSmoothingEnabled = false;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 12; x++) { const n = (x * 5 + y * 7 + x * y) % 11; h.drawImage(tafeln[y === 0 ? D.KACHEL.gras_seite : y === 1 ? D.KACHEL.erde : n === 0 ? D.KACHEL.kohleerz : n === 3 && y === 3 ? D.KACHEL.golderz : n === 6 && y === 3 ? D.KACHEL.kristallerz : D.KACHEL.stein], x * 64, y * 64, 64, 64); }
  document.documentElement.style.setProperty('--boden', `url(${b.toDataURL()})`);
  return { lage, schicht, bilder, zahl: alle.length };
}
