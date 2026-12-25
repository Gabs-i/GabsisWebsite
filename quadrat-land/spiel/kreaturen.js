// Verhalten der Tiere und Gegner. Jedes Tier hat Hunger, Durst und Müdigkeit und wählt danach, was es als Nächstes tut:
// weiden, trinken, ruhen, schlafen, Ausschau halten, spielen, jagen, klettern. Herden halten zusammen, Junge folgen einem Elterntier, scheue Arten fliehen.
import * as D from './daten.js';
import { bewege, strahlKasten, frei, durchgang } from './physik.js';
import { nassBei, stroemung } from './wasser.js';
import { modelle, ARTEN, TAG, NACHT, GRAST, WUEHLT, HASE, FUCHS, ENTE, WOLF, BAER, SPECHT, FORELLE, HECHT, MURMELTIER, STEINBOCK, HOERNCHEN, REIHER, BIENE, OTTER, HIRSCH, HUHN, WILDSCHWEIN, ADLER, STORCH, FROSCH, FALTER, SCHAF } from './modelle.js';
import { FELL } from './texturen.js';
const strom = [0, 0];
import { hash, zufall as fest, WIESE, WALD, BERGE, WUESTE, SCHNEEGEBIET, SEE, MOOR, WEITE, HUEGEL, ALPEN, GLETSCHER, FICHTENWALD, SEICHT, BUCHENWALD, MISCHWALD, AUWALD, BERGWALD, ALM, FOEHRENWALD, STEPPE, STREUOBST } from './welt-gen.js';
export { ARTEN };

export const STEHT = 0, GEHT = 1, WEIDET = 2, TRINKT = 3, RUHT = 4, SCHLAEFT = 5, WACHT = 6, FLIEHT = 7, JAGT = 8, SPIELT = 9, FRISST = 10, KLETTERT = 11, VERSTECKT = 12, STOESST = 13, SAEUGT = 14, SUHLT = 15, BALZT = 16, KUGELT = 17, LAUERT = 18, KREIST = 19;
export const TUN = ['steht', 'geht', 'weidet', 'trinkt', 'ruht', 'schläft', 'wacht', 'flieht', 'jagt', 'spielt', 'frisst', 'klettert', 'versteckt', 'stößt', 'säugt', 'suhlt', 'balzt', 'kugelt sich', 'lauert', 'kreist'];
// Gruppen mit eigenen Höchstzahlen: Landtiere und Enten, Gegner, kleine Vögel, Fische, Reiher und Otter, Bienen
const SAEUGER = new Set([HIRSCH, HASE, WILDSCHWEIN, 3, 4, FUCHS, WOLF, 18, STEINBOCK, 25]);
const LAND = 0, GEGNER = 1, VOGEL = 2, FISCH = 3, GAST = 4, INSEKT = 5, ZAHL = [30, 10, 8, 12, 14, 12];
ARTEN.forEach((d, i) => { d.nr = i; d.gruppe = d.boese ? GEGNER : i === REIHER || i === OTTER || i === STORCH || i === FROSCH ? GAST : d.biene ? INSEKT : d.vogel ? VOGEL : d.fisch ? FISCH : LAND; });
for (const d of ARTEN) d.heim = new Set(d.biome.map(b => b[0]));
// Reviere: Das Land ist in Zellen geteilt, jede gehört höchstens einer Herde und einem Einzelgänger. So begegnen sich die Tiere nur an den Rändern.
const ZELLE = 64, BESETZT = { [WIESE]: 0.8, [WEITE]: 0.72, [HUEGEL]: 0.7, [STREUOBST]: 0.8, [ALM]: 0.92, [WALD]: 0.62, [BUCHENWALD]: 0.62, [MISCHWALD]: 0.6, [FICHTENWALD]: 0.58, [AUWALD]: 0.6, [BERGWALD]: 0.56, [ALPEN]: 0.62, [GLETSCHER]: 0.3, [SCHNEEGEBIET]: 0.42, [STEPPE]: 0.5, [FOEHRENWALD]: 0.5, [MOOR]: 0.42, [SEE]: 0.4, [SEICHT]: 0.3, [BERGE]: 0.5, [WUESTE]: 0.4 };
const FALTERTON = [null, [1, 0.86, 0.3, 0.55], [1, 0.56, 0.2, 0.6], [0.5, 0.66, 1, 0.6], [0.9, 0.44, 0.36, 0.55]];
const FISCHE = ARTEN.filter(d => d.fisch).map(d => d.nr);
// Wilde Tiere und Gegner entstehen und verschwinden von selbst; dazu kommen Plätze für Tiere aus Spawn-Eiern
const MAX = ZAHL.reduce((a, b) => a + b) + 60, FERN = 92;
export const KINDZEIT = 1200;                       // so viele Sekunden dauert es, bis ein Jungtier erwachsen ist
const PI2 = Math.PI * 2, RX = [1, -1, 0, 0], RZ = [0, 0, 1, -1], LENKUNG = [0, 0.5, 1, 1.5, 2.1, 2.8];
const zufall = (a, b) => a + Math.random() * (b - a);
const klemme = (v, a, b) => v < a ? a : v > b ? b : v;

class Wesen {
  constructor() {
    this.da = false; this.nr = 0; this.art = 0; this.x = this.y = this.z = 0; this.vx = this.vy = this.vz = 0; this.b = 0.3; this.h = 1; this.amBoden = false; this.stoss = false;
    this.gier = 0; this.ziel = 0; this.leben = 1; this.bleibt = false; this.klein = 0; this.mass = 1;
    this.tun = STEHT; this.danach = STEHT; this.uhr = 0; this.denk = 0; this.eile = 1; this.zx = this.zy = this.zz = 0; this.hx = this.hy = this.hz = 0; this.fx = this.fz = 0;
    this.hunger = 0; this.durst = 0; this.ruhig = 0; this.seite = 1; this.fest = 0; this.lx = this.lz = 0; this.pause = 0; this.kurs = false;
    this.leit = null; this.leitNr = 0; this.eltern = null; this.elternNr = 0; this.beute = null; this.beuteNr = 0;
    this.phase = 0; this.schwung = 0; this.kopf = 0; this.kopfZiel = 0; this.schau = 0; this.schauZiel = 0; this.liegt = 0; this.auf = 0; this.aufZiel = 0; this.nick = 0; this.sink = 0; this.weg = false;
    this.getroffen = 0; this.tot = 0; this.angriff = 0; this.wut = 0; this.ruf = 0; this.hell = 240; this.blass = 0;
    this.fliegt = false; this.haengt = false; this.richt = 1; this.stamm = -1; this.sx = this.sz = 0; this.klopft = 0; this.steigt = 0; this.taucht = false; this.stock = null; this.bluete = 0; this.geht = 0; this.revier = null; this.laut = 0; this.warNass = false;
    this.zahm = false; this.satt = this.warte = this.geschoren = this.milch = this.schreck = this.nah = 0; this.legt = 300; this.zaunHoch = 1; this.zaun = false; this.torBis = this.torSuche = this.torX = this.torY = this.torZ = 0; this.torSeite = 1; this.tritt = 0; this.hub = 0;   // Zucht: satt = will sich paaren, warte = Pause danach
  }
}

// Modell ohne Wolle: Vlies weg, darunter ein schmalerer, heller Körper
function schere(m) {
  const w = FELL.wolle; m.q = m.q.filter(q => q[1] !== w || Math.min(q[5], q[6], q[7]) > 2.4).map(q => { if (q[1] !== w || q[0] > 1) return q; const [k, , x, y, z, b, h, t] = q, e = k ? 0.3 : 1.1; return [k, FELL.reh_hell, x + e, y + e * 0.9, z + e * 0.6, b - 2 * e, h - 1.8 * e, t - 1.2 * e]; });
}

export class Kreaturen {
  constructor(grafik, klang) {
    this.grafik = grafik; this.klang = klang;
    this.modelle = modelle().map(m => { const g = grafik.modell(m.ecken(), m.q.length * 6); g.achsen = m.achsen; return g; });
    { const m = modelle()[SCHAF]; schere(m); const g = grafik.modell(m.ecken(), m.q.length * 6); g.achsen = m.achsen; this.geschoren = g; }
    this.liste = []; for (let i = 0; i < MAX; i++) this.liste.push(new Wesen());
    this.knochen = new Float32Array(160);
    this.uhr = 0; this.erstes = 0; this.gegner = 6; this.staerke = 1; this.naechste = 1;
    this.schlaf = [];                               // Tiere aus Spawn-Eiern, die gerade zu weit weg sind
    this.treffer = null; this.trefferWeit = 0;
    this.um = { nacht: false, zeit: 0.2, regen: false }; this.belag = 0; this.dach = false; this.gx = this.gz = 0;
    this.reviere = new Map(); this.t = 0; this.gen = null;
    this.staub = null;                              // (x, y, z) => Bröckchen beim Wühlen
    this.futter = 0; this.herz = null; this.beiNachwuchs = null; this.beiEi = null;   // was der Spieler in der Hand hält; Herzchen; Meldungen an das Spiel
  }

  // --- Bestand ---
  leeren() { for (const w of this.liste) { if (w.da && w.bleibt) this.lege(w); w.da = false; } this.uhr = 0; this.erstes = 170; this.reviere.clear(); }
  lade(tiere) { for (const w of this.liste) w.da = false; this.schlaf = (tiere || []).filter(t => ARTEN[t.art]); this.leeren(); }
  daten(w) { const t = { art: w.art, x: w.x, y: w.y, z: w.z, leben: w.leben }; if (w.klein > 0) t.klein = Math.ceil(w.klein); if (w.zahm) t.zahm = 1; for (const k of ['warte', 'geschoren', 'milch']) if (w[k] > 0) t[k] = Math.ceil(w[k]); return t; }
  lege(w) { if (w.tot <= 0) this.schlaf.push(this.daten(w)); }
  bewahrte() { const a = this.schlaf.slice(); for (const w of this.liste) if (w.da && w.bleibt && w.tot <= 0) a.push(this.daten(w)); return a; }
  zaehle(gruppe) { let n = 0; for (let i = 0; i < MAX; i++) { const w = this.liste[i]; if (w.da && !w.bleibt && ARTEN[w.art].gruppe === gruppe) n++; } return n; }
  zaehleArt(k) { let n = 0; for (let i = 0; i < MAX; i++) if (this.liste[i].da && this.liste[i].art === k) n++; return n; }
  platz() { for (let i = 0; i < MAX; i++) if (!this.liste[i].da) return this.liste[i]; return null; }
  setze(w, k, x, y, z, bleibt, klein = 0) {
    const d = ARTEN[k];
    w.da = true; w.nr = this.naechste++; w.art = k; w.x = w.hx = w.lx = x; w.y = w.hy = y; w.z = w.hz = w.lz = z; w.vx = w.vy = w.vz = 0; w.bleibt = bleibt; w.klein = klein; w.mass = groesse(klein); w.b = d.b * w.mass; w.h = d.h * w.mass; w.leben = klein > 0 ? Math.ceil(d.leben / 2) : d.leben;
    w.gier = w.ziel = Math.random() * PI2; w.tun = w.danach = STEHT; w.uhr = Math.random() * 3; w.denk = Math.random() * 0.3; w.hunger = Math.random(); w.durst = Math.random() * 0.9; w.ruhig = 0; w.fest = 0; w.pause = 0; w.eile = 1; w.seite = Math.random() < 0.5 ? 1 : -1;
    w.leit = w.eltern = w.beute = null; w.phase = Math.random() * 6; w.schwung = w.kopf = w.kopfZiel = w.schau = w.schauZiel = w.liegt = w.auf = w.aufZiel = w.nick = w.sink = 0; w.weg = false;
    w.getroffen = w.tot = w.wut = w.blass = 0; w.angriff = 0.5; w.ruf = 4 + Math.random() * 40; w.fliegt = w.haengt = w.taucht = false; w.stamm = -1; w.klopft = w.steigt = 0; w.stock = null; w.bluete = 0; w.revier = null; w.laut = 0;
    w.torBis = w.torSuche = 0; w.zahm = false; w.satt = w.warte = w.geschoren = w.milch = w.schreck = w.nah = 0; w.legt = zufall(200, 600); w.zaunHoch = d.vogel || d.fisch || d.biene ? 1 : 2.6; w.tritt = d.fisch || d.biene ? 0 : 0.6;   // Landtiere kommen über keinen Zaun
  }
  // Passt eine Kreatur dieser Art an die Stelle? x, z = Mitte, y = Füße
  passt(welt, k, x, y, z, m = 1) { const d = ARTEN[k], b = d.b * m, h = d.h * m; return (!d.fisch || D.NASS[welt.roh(Math.floor(x), Math.floor(y + h / 2), Math.floor(z))] === 1) && frei(welt, x - b, y + 0.01, z - b, x + b, y + h, z + b); }
  ausEi(welt, k, x, y, z, klein = 0) {
    const w = this.platz(); if (w === null || !this.passt(welt, k, x, y, z, groesse(klein))) return false;
    this.setze(w, k, x, y, z, true, klein); this.klang.ruf(k, x, y, z, 0, klein > 0); return true;
  }
  wecke(welt, sp) {
    for (let i = this.schlaf.length - 1; i >= 0; i--) {
      const t = this.schlaf[i]; if (Math.hypot(t.x - sp.x, t.z - sp.z) > FERN - 12 || !welt.bereit(Math.floor(t.x), Math.floor(t.z)) || (ARTEN[t.art].boese && this.gegner === 0)) continue;
      const w = this.platz(); if (w === null) return;
      this.setze(w, t.art, t.x, t.y, t.z, true, t.klein || 0); w.leben = t.leben; w.zahm = !!t.zahm; w.warte = t.warte || 0; w.geschoren = t.geschoren || 0; w.milch = t.milch || 0; this.schlaf.splice(i, 1);
    }
  }
  lebt(w, nr) { return w !== null && w.da && w.nr === nr && w.tot <= 0; }
  naechstes(w, k, weit, probe) {                    // nächstes Tier der Art k, das der Probe genügt
    let q = weit * weit, best = null;
    for (let i = 0; i < MAX; i++) { const a = this.liste[i]; if (!a.da || a === w || a.art !== k || a.tot > 0 || a.weg || (probe && !probe(a))) continue; const r = (a.x - w.x) ** 2 + (a.y - w.y) ** 2 + (a.z - w.z) ** 2; if (r < q) { q = r; best = a; } }
    return best;
  }
  vater(w) {                                        // Elterntier eines Jungtiers, notfalls ein neues suchen
    if (this.lebt(w.eltern, w.elternNr)) return w.eltern;
    const a = this.naechstes(w, w.art, 24, a => a.klein <= 0); w.eltern = a; if (a) w.elternNr = a.nr; return a;
  }
  leiter(w) { if (w.leit === null) return null; if (this.lebt(w.leit, w.leitNr)) return w.leit; const a = this.naechstes(w, w.art, 20, a => a.klein <= 0 && a.leit === null); w.leit = a; if (a) w.leitNr = a.nr; return a; }

  // --- Gelände ---
  boden(welt, x, z, wasser) {                       // Fußhöhe in Spalte x,z oder -1; wasser = Oberfläche muss Wasser sein
    if (!welt.bereit(x, z)) return -1;
    for (let y = D.CH - 2; y > 30; y--) {
      const b = welt.roh(x, y, z);
      if (b === D.LUFT || D.LAUB[b] || (!D.FEST[b] && !D.NASS[b])) continue;   // Pflanzen und Laub stehen nicht im Weg
      if (wasser) return D.NASS[b] ? y + 0.6 : -1;
      return D.BODEN[b] ? y + 1 : -1;
    }
    return -1;
  }
  // höchster fester Block einer Spalte (auch Laub) als Landeplatz; -1 = Wasser oder nicht geladen
  gipfel(welt, x, z, y0 = D.CH - 2, y1 = 30) { if (!welt.bereit(x, z)) return -1; for (let y = Math.min(D.CH - 2, y0); y > y1; y--) { const b = welt.roh(x, y, z); if (D.NASS[b]) return -1; if (D.FEST[b]) { this.belag = b; return y + 1; } } return -1; }
  // Boden in der Nähe der Höhe y0; merkt sich Belag und ob Laub darüber hängt
  bodenNah(welt, x, y0, z, durchLaub) {
    if (!welt.bereit(x, z)) return -1; this.dach = false;
    for (let y = y0 + 8, e = y0 - 11; y > e; y--) {
      const b = welt.roh(x, y, z);
      if (D.NASS[b]) { this.belag = b; return y + 1; }
      if (!D.FEST[b]) continue;
      if (durchLaub && D.LAUB[b]) { this.dach = true; continue; }
      if (y === y0 + 8) return -1;                  // mitten im Berg
      this.belag = b; return y + 1;
    }
    return -1;
  }
  // Kann das Tier in Richtung a weitergehen? Stufen, Kanten, Wasser und Kopfhöhe
  begehbar(w, d, welt, a, nass) {
    const weit = Math.max(0.75, w.b + 0.6), x = Math.floor(w.x - Math.sin(a) * weit), z = Math.floor(w.z - Math.cos(a) * weit), fy = Math.floor(w.y + 0.01); if (!welt.bereit(x, z)) return false; const passt = w.b < 0.5;
    for (let k = d.hoch; k >= (d.klettert ? -5 : -3); k--) {
      const u = welt.roh(x, fy + k - 1, z); if (passt && durchgang(welt, x, fy + k - 1, z)) continue; if (D.FEST[u] && (D.FORM[u] >= D.F_ZAUN || (u === D.BAU_OFFEN && D.artVon(welt.zusatz(x, fy + k - 1, z)) !== D.GANZ))) return false;   // nicht über Zäune, durch Türen und Tore nur, wenn sie offen sind
      if (D.NASS[u]) return !!(nass || d.schwimmt || (d.watet && !D.NASS[welt.roh(x, fy + k - 2, z)]));
      if (!D.FEST[u]) continue;
      for (let j = 0, n = Math.ceil(w.h); j < n; j++) if (D.FEST[welt.roh(x, fy + k + j, z)] && !(passt && durchgang(welt, x, fy + k + j, z))) return false;
      return true;
    }
    return false;
  }
  // gewünschte Richtung nehmen oder die nächstbeste, in der es weitergeht
  lenke(w, d, welt, wunsch, nass) {
    if (w.torBis > this.t) { const a = this.hindurch(w, welt); if (a !== null) wunsch = a; }
    else if (w.tun === GEHT && w.zaunHoch > 1 && w.torSuche < this.t && !nass && !this.begehbar(w, d, welt, wunsch, nass)) { w.torSuche = this.t + 1.2; if (this.sucheTor(w, welt)) { const a = this.hindurch(w, welt); if (a !== null) wunsch = a; } }
    for (const l of LENKUNG) for (let i = 0; i < 2; i++) {
      const a = wunsch + l * (i ? -w.seite : w.seite); if (!this.begehbar(w, d, welt, a, nass)) continue;
      if (i && l > 0) w.seite = -w.seite; w.ziel = a; return true;
    }
    return false;
  }
  // Versperrt etwas den Weg zum Ziel: offene Tür oder offenes Tor in der Nähe, über das es weitergeht
  sucheTor(w, welt) {
    if (w.b >= 0.5) return false; const fx = Math.floor(w.x), fy = Math.floor(w.y + 0.01), fz = Math.floor(w.z); let best = Math.hypot(w.zx - w.x, w.zz - w.z) + 13, da = false;
    for (let y = fy; y > fy - 2 && !da; y--) for (let z = fz - 7; z <= fz + 7; z++) for (let x = fx - 7; x <= fx + 7; x++) {
      const q = durchgang(welt, x, y, z); if (!q || durchgang(welt, x, y - 1, z)) continue;   // die obere Türhälfte zählt nicht
      const hier = q === 1 ? w.z - z - 0.5 : w.x - x - 0.5, dort = q === 1 ? w.zz - z - 0.5 : w.zx - x - 0.5, l = Math.hypot(x + 0.5 - w.x, z + 0.5 - w.z) + Math.hypot(x + 0.5 - w.zx, z + 0.5 - w.zz) + (hier * dort > 0 ? 5 : 0); if (l >= best) continue;
      best = l; da = true; w.torX = x; w.torY = y; w.torZ = z; w.torSeite = hier < 0 ? -1 : 1;
    }
    if (da) w.torBis = this.t + 9; return da;
  }
  // Richtung zur Mitte vor dem Durchgang, dann gerade hindurch; null = geschafft oder inzwischen zu
  hindurch(w, welt) {
    const q = durchgang(welt, w.torX, w.torY, w.torZ), s = w.torSeite, mx = w.torX + 0.5, mz = w.torZ + 0.5, vor = (q === 1 ? w.z - mz : w.x - mx) * s, quer = q === 1 ? w.x - mx : w.z - mz;
    if (!q || vor < -0.7 - w.b) { w.torBis = 0; w.torSuche = this.t + (q ? 2 : 1); return null; }
    const ziel = (vor > 0.45 && Math.abs(quer) > 0.3 ? 0.9 + w.b : -1.4 - w.b) * s, dx = (q === 1 ? mx : mx + ziel) - w.x, dz = (q === 1 ? mz + ziel : mz) - w.z; return Math.atan2(-dx, -dz);
  }
  // Ort nach Wunsch suchen und als Ziel merken: 'weide', 'wasser', 'see', 'ufer', 'dach', 'hoch', 'land'
  finde(w, d, welt, was, r0, r1, n) {
    let best = -1e9, bx = 0, by = 0, bz = 0; const fy = Math.floor(w.y);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * PI2, r = zufall(r0, r1), x = Math.floor(w.x + Math.cos(a) * r), z = Math.floor(w.z + Math.sin(a) * r), y = this.bodenNah(welt, x, fy, z, true); if (y < 0) continue;
      const nass = D.NASS[this.belag] === 1; let s = Math.random();
      if (was === 'wasser' || was === 'see') { if (!nass) continue; if (was === 'wasser') s -= r * 0.15; }
      else {
        if (nass || !D.BODEN[this.belag]) continue;
        if (was === 'weide') { if (d.frisst === GRAST && !D.ERDIG[this.belag]) s -= 0.8; const p = welt.roh(x, y, z); if (D.WEICHT[p] || D.istBlume(p)) s += 0.7; if (d.klettert) s += (y - w.y) * 0.07; }
        else if (was === 'dach') { if (!this.dach) continue; s -= r * 0.05; }
        else if (was === 'schlamm') { if (this.belag !== D.SCHLAMM && this.belag !== D.TORF && this.belag !== D.TORFMOOS && this.belag !== D.DUNKLER_SAND) continue; s -= r * 0.06; }
        else if (was === 'hoch') s += (y - w.y) * 0.16;
        else if (was === 'ufer') { let u = false; for (let k = 0; k < 4 && !u; k++) u = D.NASS[welt.roh(x + RX[k], y - 1, z + RZ[k])] === 1; if (!u) continue; s -= r * 0.05; }
      }
      if (r > 7 && this.gen !== null && !w.bleibt && d.heim.size) { this.gen.spalte(x, z); if (!d.heim.has(this.gen.biom)) s -= 1.4; }   // und in seinem Lebensraum
      const h = Math.hypot(x - w.hx, z - w.hz); if (h > 26) s -= (h - 26) * 0.12;   // jedes Tier bleibt in seinem Revier
      if (s > best) { best = s; bx = x; by = y; bz = z; }
    }
    if (best < -5) return false; w.zx = bx + 0.5; w.zy = by; w.zz = bz + 0.5; return true;
  }
  findeStamm(w, welt, r, nah) {                     // Baumstamm mit freier Seite in Reichweite
    let n = 0, beste = 1e9; const fx = Math.floor(w.x), fz = Math.floor(w.z);
    for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) {
      const tx = fx + x, tz = fz + z; if (!welt.bereit(tx, tz)) continue;
      for (let e = -2; e < 3; e++) {
        const y = Math.floor(w.y) + e; if (!D.STAMM[welt.roh(tx, y, tz)] || !D.STAMM[welt.roh(tx, y + 2, tz)]) continue;
        for (let s = 0; s < 4; s++) {
          const ax = tx + RX[s], az = tz + RZ[s]; if (D.FEST[welt.roh(ax, y, az)] || D.NASS[welt.roh(ax, y, az)] || !D.FEST[welt.roh(ax, y - 1, az)] || D.FEST[welt.roh(ax, y + 1, az)]) continue;
          const q = nah ? (x * x + z * z) : Math.random() * 100 + (x * x + z * z) * 0.1; if (q >= beste) continue; beste = q; n++; w.stamm = s; w.sx = ax + 0.5; w.sz = az + 0.5; w.zx = w.sx; w.zy = y; w.zz = w.sz;
        }
        break;
      }
    }
    return n > 0;
  }

  // --- Entstehen und Verschwinden ---
  wahl(biom, vogel) {                               // Art nach Gewicht im Biom auslosen
    let summe = 0, k = -1;
    for (const d of ARTEN) { if (!!d.vogel !== vogel) continue; for (const [b, g] of d.biome) if (b === biom) { summe += g; if (Math.random() * summe < g) k = d.nr; } }
    return k;
  }
  sichtbar(sp, x, y, z, nah) { const g = this.grafik; return Math.hypot(x - sp.x, z - sp.z) < nah && g.imBild(x - 1 - g.kx, y - g.ky, z - 1 - g.kz, x + 2 - g.kx, y + 2 - g.ky, z + 2 - g.kz); }
  // Gruppe rund um mx, mz aufstellen: erst Erwachsene, oft mit Jungen dabei. ort(x, z) liefert die Fußhöhe oder -1
  gruppe(welt, sp, k, mx, mz, frisch, streu, nah, ort, rev = null) {
    const d = ARTEN[k], zahl = rev ? Math.max(1, rev.zahl - rev.tot) : 1 + Math.floor(Math.random() * d.rudel), junge = rev ? rev.junge : Math.random() < 0.42 ? 1 + Math.floor(Math.random() * d.jung) : 0; let erster = null, letzter = null, da = 0;
    for (let i = 0; i < zahl + junge; i++) {
      const kind = i >= zahl; if (kind && erster === null) return da;
      const x = i ? mx + Math.floor(Math.random() * (streu * 2 + 1)) - streu : mx, z = i ? mz + Math.floor(Math.random() * (streu * 2 + 1)) - streu : mz, y = ort(x, z), klein = kind ? KINDZEIT * zufall(0.35, 1) : 0;
      if (y < 0 || Math.abs(y - sp.y) > 75 || !this.passt(welt, k, x + 0.5, y, z + 0.5, groesse(klein)) || (!frisch && this.sichtbar(sp, x, y, z, nah))) continue;   // nicht plötzlich im Blickfeld auftauchen
      const w = this.platz(); if (w === null) return da;
      this.setze(w, k, x + 0.5, y, z + 0.5, false, klein); w.revier = rev; da++;
      if (kind) { const e = k === ENTE && letzter ? letzter : erster; w.eltern = e; w.elternNr = e.nr; letzter = w; }   // Entenküken schwimmen hintereinander
      else if (erster === null) erster = w; else { w.leit = erster; w.leitNr = erster.nr; }
      if (erster && w !== erster) { w.hx = erster.hx; w.hy = erster.hy; w.hz = erster.hz; }
    }
    return da;
  }
  stelle(sp, nah, fern) {                           // Ort im Ring um den Spieler; wer schnell unterwegs ist, trifft vor sich auf neue Tiere
    const r = zufall(nah, fern), a = Math.hypot(sp.vx, sp.vz) > 7 ? Math.atan2(sp.vz, sp.vx) + (Math.random() - 0.5) * 2.4 : Math.random() * PI2; this.gx = Math.floor(sp.x + Math.cos(a) * r); this.gz = Math.floor(sp.z + Math.sin(a) * r);
  }
  // Revier q der Zelle: 0 Herdentiere, 1 Einzelgänger und Eichhörnchen. Ergibt sich allein aus dem Seed und dem Biom
  revier(gen, cx, cz, q) {
    const nr = ((cx & 0xffff) * 65536 + (cz & 0xffff)) * 2 + q; let r = this.reviere.get(nr); if (r) return r;
    if (this.reviere.size > 1500) for (const [k, v] of this.reviere) if (v.n === 0 && v.tot === 0) this.reviere.delete(k);
    const s = gen.seed ^ 0x6a09e667 + q * 7919, x = cx * ZELLE + 12 + hash(s, cx, 1, cz) % 40, z = cz * ZELLE + 12 + hash(s, cx, 2, cz) % 40; r = { art: -1, x, z, zahl: 1, junge: 0, n: 0, tot: 0, frei: 0 }; gen.spalte(x, z);
    if (gen.h >= D.MEER && fest(s, cx, 3, cz) < (BESETZT[gen.biom] || 0) * (q ? 0.62 : 1)) {
      let g = 0; const l = []; for (const d of ARTEN) if (!d.vogel && !d.boese && !!(d.einzeln || d.baumtier) === (q === 1)) for (const [b, w] of d.biome) if (b === gen.biom) { l.push(d); g += w; }
      let w = fest(s, cx, 4, cz) * g; for (const d of l) { w -= d.biome.find(b => b[0] === gen.biom)[1]; if (w <= 0) { r.art = d.nr; break; } }
      if (r.art >= 0) { const d = ARTEN[r.art], n = d.einzeln ? 1 : d.rudel; r.zahl = n < 3 ? 1 + hash(s, cx, 5, cz) % n : 2 + hash(s, cx, 5, cz) % (n - 1); r.junge = fest(s, cx, 6, cz) < 0.45 ? 1 + hash(s, cx, 7, cz) % Math.max(1, d.jung) : 0; }
    }
    this.reviere.set(nr, r); return r;
  }
  besiedle(welt, gen, sp, frisch, nacht) {
    for (const r of this.reviere.values()) r.n = 0; let land = 0;
    for (const w of this.liste) if (w.da && !w.bleibt) { if (w.revier) w.revier.n++; if (ARTEN[w.art].gruppe === LAND) land++; }
    const cx = Math.floor(sp.x / ZELLE), cz = Math.floor(sp.z / ZELLE);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (let q = 0; q < 2; q++) {
      const r = this.revier(gen, cx + i, cz + j, q); if (r.art < 0 || r.n > 0 || r.frei > this.t || land >= ZAHL[LAND]) continue;
      const weit = Math.hypot(r.x - sp.x, r.z - sp.z), d = ARTEN[r.art]; if (weit > 80 || weit < (frisch ? 9 : 25) || (d.aktiv === NACHT && !nacht) || !welt.bereit(r.x, r.z)) continue;
      const da = this.gruppe(welt, sp, r.art, r.x, r.z, frisch, d.baumtier ? 3 : 5, 52, (x, z) => this.boden(welt, x, z, false), r); land += da; if (da) r.n = da; else r.frei = this.t + (frisch ? 0.4 : 4);
      if (da && !frisch) return;
    }
  }
  einzelnDa(k, x, z, weit) { for (const w of this.liste) if (w.da && w.art === k && Math.hypot(w.x - x, w.z - z) < weit) return true; return false; }
  erscheineKlein(welt, gen, sp, gruppe, nah, fern, frisch) {   // Vögel auf Bäumen oder am Boden, Fische im Wasser
    this.stelle({ x: sp.x, z: sp.z, vx: 0, vz: 0 }, nah, fern); const mx = this.gx, mz = this.gz; gen.spalte(mx, mz);
    if (gruppe === FISCH) {
      if (gen.h > D.MEER - 2 || gen.biom === SCHNEEGEBIET) return;
      this.gruppe(welt, sp, gen.h > D.MEER - 4 ? FORELLE : FISCHE[Math.random() * FISCHE.length | 0], mx, mz, frisch, 3, 24, (x, z) => this.wassertiefe(welt, x, z));
    } else { const k = this.wahl(gen.biom, true); if (k >= 0 && !(ARTEN[k].einzeln && this.einzelnDa(k, mx, mz, ARTEN[k].adler ? 200 : 60))) this.gruppe(welt, sp, k, mx, mz, frisch, 3, 36, (x, z) => this.gipfel(welt, x, z)); }
  }
  wassertiefe(welt, x, z) { if (!welt.bereit(x, z)) return -1; let u = D.MEER; while (u > 30 && D.NASS[welt.roh(x, u, z)]) u--; return D.MEER - u < 2 ? -1 : u + 1.1 + Math.random() * (D.MEER - u - 1.4); }
  erscheine(welt, gen, sp, boese, nah, fern, frisch) {
    this.stelle(sp, nah, fern); const mx = this.gx, mz = this.gz; gen.spalte(mx, mz); const biom = gen.biom, see = gen.h < D.MEER && biom !== SCHNEEGEBIET;
    if (boese) { if (!see) this.gruppe(welt, sp, biom === WUESTE || Math.random() < 0.65 ? WOLF : BAER, mx, mz, frisch, 5, 50, (x, z) => this.boden(welt, x, z, false)); return; }
    if (see) { if (gen.h < D.MEER - 1 && this.zaehleArt(ENTE) < 5) this.gruppe(welt, sp, ENTE, mx, mz, frisch, 4, 50, (x, z) => this.boden(welt, x, z, true)); return; }   // Seen sollen nicht voller Enten sein
  }
  // Reiher stehen selten in knietiefem Wasser, Otterfamilien haben Bäche und Flüsse als eigenes Revier
  erscheineAmWasser(welt, gen, sp, nah, fern, frisch) {
    for (let i = 0; i < 14; i++) {
      this.stelle({ x: sp.x, z: sp.z, vx: 0, vz: 0 }, nah, fern); const x = this.gx, z = this.gz; gen.spalte(x, z); const tief = D.MEER - gen.h, t = { x, y: D.MEER, z }; if (tief < 1 || gen.biom === SCHNEEGEBIET) continue;
      if (tief === 1) {
        const b = gen.biom, q = Math.random(), hier = (a, c) => this.seicht(welt, a, c);
        if ((b === MOOR || b === SEICHT || b === AUWALD || b === SEE) && q < 0.5) { if (this.zaehleArt(FROSCH) < 7 && this.naechstes(t, FROSCH, 24) === null) this.gruppe(welt, sp, FROSCH, x, z, frisch, 3, 30, (a, c) => this.boden(welt, a, c, true)); }
        else if ((b === SEICHT || b === AUWALD || gen.steppe > 0.4) && q < 0.75) { if (this.zaehleArt(STORCH) < 2 && this.naechstes(t, STORCH, 90) === null) this.gruppe(welt, sp, STORCH, x, z, frisch, 4, 60, hier); }
        else if (this.zaehleArt(REIHER) < 2 && this.naechstes(t, REIHER, 40) === null) this.gruppe(welt, sp, REIHER, x, z, frisch, 3, 60, hier);
        return;
      }
      if ((gen.bach || gen.biom === AUWALD || (gen.fluss < 0.02 && Math.random() < 0.4)) && gen.biom !== MOOR && this.zaehleArt(OTTER) < 4 && this.naechstes(t, OTTER, 110) === null) { this.gruppe(welt, sp, OTTER, x, z, frisch, 2, 50, (a, c) => this.boden(welt, a, c, true)); return; }
    }
  }
  seicht(welt, x, z) { return welt.bereit(x, z) && D.NASS[welt.roh(x, D.MEER, z)] && !D.NASS[welt.roh(x, D.MEER - 1, z)] && welt.roh(x, D.MEER + 1, z) === D.LUFT ? D.MEER : -1; }
  bienenSchicht(welt, sp) {                         // tagsüber bei trockenem Wetter schwärmen aus jedem Stock in der Nähe Bienen aus
    if (this.um.nacht || this.um.regen || this.zaehle(INSEKT) >= ZAHL[INSEKT]) return;
    if (Math.random() < 0.6 && this.zaehleArt(FALTER) < 6) for (let i = 0; i < 14; i++) {   // Schmetterlinge, wo Blumen stehen
      const a = Math.random() * PI2, q = zufall(5, 34), x = Math.floor(sp.x + Math.cos(a) * q), z = Math.floor(sp.z + Math.sin(a) * q), y = this.boden(welt, x, z, false); if (y < 0 || !D.istBlume(welt.roh(x, y, z)) || !this.passt(welt, FALTER, x + 0.5, y + 0.9, z + 0.5)) continue;
      const w = this.platz(); if (w === null) return; this.setze(w, FALTER, x + 0.5, y + 0.9, z + 0.5, false, Math.random() < 0.15 ? KINDZEIT * 0.6 : 0); w.fliegt = true; break;
    }
    const cx = Math.floor(sp.x) >> 4, cz = Math.floor(sp.z) >> 4; let q = 46 * 46, s = null;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const c = welt.chunkBei(cx + i, cz + j); if (c === null || !c.stoecke) continue;
      for (let k = 0; k < c.stoecke.length; k += 3) {
        const x = c.stoecke[k], y = c.stoecke[k + 1], z = c.stoecke[k + 2], r = (x - sp.x) ** 2 + (z - sp.z) ** 2 + Math.random() * 60; if (r >= q) continue;
        let n = 0; for (const w of this.liste) if (w.da && w.art === BIENE && w.stock && w.stock[0] === x && w.stock[1] === y && w.stock[2] === z) n++; if (n < 3) { q = r; s = [x, y, z]; }
      }
    }
    if (s === null) return;
    for (let k = 0; k < 4; k++) { const x = s[0] + 0.5 + RX[k] * 0.75, z = s[2] + 0.5 + RZ[k] * 0.75; if (!this.passt(welt, BIENE, x, s[1] + 0.4, z)) continue; const w = this.platz(); if (w === null) return; this.setze(w, BIENE, x, s[1] + 0.4, z, false, Math.random() < 0.15 ? KINDZEIT * zufall(0.4, 1) : 0); w.stock = s; w.fliegt = true; return; }
  }

  aktualisiere(dt, welt, gen, sp, nacht, jagd, zeit = nacht ? 0.75 : 0.2, regen = false) {
    const u = this.um; u.nacht = nacht; u.zeit = zeit; u.regen = regen; u.mittag = zeit > 0.17 && zeit < 0.34; u.tief = zeit > 0.6 && zeit < 0.9;
    this.uhr -= dt; this.t += dt; this.gen = gen;
    if (this.uhr <= 0) {
      this.uhr = 0.5; this.wecke(welt, sp); const n = this.zaehleArt(ENTE), v = this.zaehle(VOGEL), f = this.zaehle(FISCH), a = this.zaehle(GAST);
      if (this.erstes > 0) {
        this.erstes--; this.uhr = 0;
        if (this.erstes % 6 === 0) this.besiedle(welt, gen, sp, true, nacht); if (n < 5) this.erscheine(welt, gen, sp, false, 10, 62, true);
        if (v < ZAHL[VOGEL] - 3) this.erscheineKlein(welt, gen, sp, VOGEL, 8, 50, true);
        if (f < ZAHL[FISCH] - 3) this.erscheineKlein(welt, gen, sp, FISCH, 4, 40, true);
        if (a < 10 && this.erstes % 10 === 0) this.erscheineAmWasser(welt, gen, sp, 8, 60, true);
        if (this.erstes % 20 === 0) this.bienenSchicht(welt, sp);
      } else {
        this.besiedle(welt, gen, sp, false, nacht); if (n < 4) this.erscheine(welt, gen, sp, false, 24, 66, false);
        if (v < ZAHL[VOGEL] - 3) this.erscheineKlein(welt, gen, sp, VOGEL, 18, 52, false);
        if (f < ZAHL[FISCH] - 3) for (let i = 0; i < 3; i++) this.erscheineKlein(welt, gen, sp, FISCH, 9, 42, false);
        if (a < 9 && Math.random() < 0.14) this.erscheineAmWasser(welt, gen, sp, 26, 66, false);
        if (Math.random() < 0.35) this.bienenSchicht(welt, sp);
        if (nacht && this.zaehle(GEGNER) < this.gegner && Math.random() < 0.024 * this.gegner) this.erscheine(welt, gen, sp, true, 22, 46, false);
      }
    }
    for (let i = 0; i < MAX; i++) { const w = this.liste[i]; if (w.da) this.schritt(w, dt, welt, sp, nacht, jagd); }
  }

  // --- Entscheidungen ---
  tu(w, t, uhr) {
    w.tun = t; w.uhr = uhr; w.pause = 0; w.aufZiel = 0; w.taucht = false; w.fest = 0;
    w.kopfZiel = t === WEIDET || t === TRINKT ? 1 : t === SCHLAEFT ? 0.45 : t === WACHT ? -0.15 : t === LAUERT ? 0.35 : t === KUGELT ? 1.3 : t === BALZT ? -0.45 : t === SUHLT ? 0.25 : t === SAEUGT ? -0.12 : 0; if (t !== WACHT) w.schauZiel = 0;
    if (ARTEN[w.art].maennchen && (t === WACHT || t === FRISST)) w.aufZiel = 1; if (t === BALZT) { w.laut = 0; if (ARTEN[w.art].faecher) w.aufZiel = 1; }
  }
  geh(w, x, z, eile, danach) { this.tu(w, GEHT, 4 + Math.hypot(x - w.x, z - w.z) / Math.max(0.5, ARTEN[w.art].tempo * eile) * 1.7); w.zx = x; w.zz = z; w.eile = eile; w.danach = danach; }
  dauer(t) { return t === WEIDET ? zufall(7, 17) : t === TRINKT ? zufall(4, 8) : t === RUHT ? zufall(12, 30) : t === SCHLAEFT ? zufall(20, 45) : t === FRISST ? zufall(6, 11) : t === SPIELT ? zufall(3, 8) : t === WACHT ? zufall(3, 6) : t === SUHLT ? zufall(7, 15) : t === SAEUGT ? zufall(5, 10) : zufall(2, 5); }
  ruhebedarf(d) { const u = this.um; return d.aktiv === TAG ? (u.nacht ? 0.94 : u.mittag ? 0.12 : 0.015) : d.aktiv === NACHT ? (u.nacht ? 0.03 : 0.3) : u.mittag ? 0.13 : u.tief ? 0.3 : 0.03; }
  waehle(w, d, welt, nass) {
    const u = this.um, jung = w.klein > 0, e = jung ? this.vater(w) : null, r = Math.random();
    if (w.weg) { w.uhr = 1; return; }
    if (d.bau && u.nacht) { if (Math.hypot(w.hx - w.x, w.hz - w.z) < 1) this.verstecke(w); else this.geh(w, w.hx, w.hz, 1.3, VERSTECKT); return; }   // nachts in den Bau
    if (e) {                                        // Junge bleiben beim Elterntier, ahmen es nach und spielen
      const q = Math.hypot(e.x - w.x, e.z - w.z), nah = w.art === ENTE ? 1.1 : 3.4;
      if (q > nah) { if (q > 8) this.klang.ruf(w.art, w.x, w.y, w.z, 0, true); this.geh(w, e.x + zufall(-0.8, 0.8), e.z + zufall(-0.8, 0.8), q > 9 ? 2.4 : 1.5, STEHT); return; }
      if ((e.tun === RUHT || e.tun === SCHLAEFT) && r < 0.75) { this.tu(w, e.tun, zufall(5, 12)); return; }
      if (SAEUGER.has(w.art) && r > 0.82 && (e.tun === WEIDET || e.tun === STEHT || e.tun === WACHT)) {   // trinkt bei der Mutter, die dafür stillhält
        const sx = Math.cos(e.gier) * w.seite, sz = -Math.sin(e.gier) * w.seite; this.geh(w, e.x + sx * (e.b + w.b + 0.12), e.z + sz * (e.b + w.b + 0.12), 1, SAEUGT); if (e.tun !== WACHT) this.tu(e, STEHT, zufall(9, 14)); return;
      }
      if (r < 0.45 && !u.nacht) { this.tu(w, SPIELT, zufall(3, 8)); return; }
      if (e.tun === WEIDET && d.frisst) { this.tu(w, WEIDET, zufall(3, 7)); return; }
      this.tu(w, STEHT, zufall(1, 3)); return;
    }
    if (d.baumtier && this.hoernchenWahl(w, d, welt)) return;
    if (d.schwimmt && this.wasserWahl(w, d, welt, nass)) return;
    const l = this.leiter(w);
    if (l && Math.hypot(l.x - w.x, l.z - w.z) > 6 + d.rudel) { this.geh(w, l.x + zufall(-3.5, 3.5), l.z + zufall(-3.5, 3.5), Math.hypot(l.x - w.x, l.z - w.z) > 18 ? 2 : 1.1, d.frisst ? WEIDET : STEHT); return; }   // die Herde bleibt zusammen
    if (nass) { if (this.finde(w, d, welt, 'land', 2, 14, 14)) this.geh(w, w.zx, w.zz, 1.4, STEHT); else this.tu(w, STEHT, 1); return; }
    if (u.regen && d.scheu >= 8 && r < 0.7) {      // wilde Tiere stellen sich bei Regen unter
      this.bodenNah(welt, Math.floor(w.x), Math.floor(w.y), Math.floor(w.z), true); if (this.dach) { this.tu(w, RUHT, zufall(10, 25)); return; }
      if (this.finde(w, d, welt, 'dach', 3, 16, 14)) { this.geh(w, w.zx, w.zz, 1.4, RUHT); return; }
    }
    const hell = u.zeit > 0.07 && u.zeit < 0.43, dunst = u.zeit > 0.4 && u.zeit < 0.58;
    if (((d.deckung && hell && r < 0.6) || (d.schatten && u.mittag && r < 0.4)) && w.hunger < 1.5) {   // Wild ruht tagsüber in Deckung, Weidevieh sucht mittags Schatten
      this.bodenNah(welt, Math.floor(w.x), Math.floor(w.y), Math.floor(w.z), true); if (this.dach) { this.tu(w, RUHT, zufall(18, 45)); return; }
      if (this.finde(w, d, welt, 'dach', 3, d.deckung ? 24 : 16, 16)) { this.geh(w, w.zx, w.zz, 1.1, RUHT); return; }
    }
    if (d.balz && (w.art === HIRSCH ? dunst : u.zeit > 0.94 || u.zeit < 0.14) && r < 0.3) { this.tu(w, BALZT, zufall(5, 9)); return; }   // Hirsche röhren am Abend, der Auerhahn balzt am Morgen
    if (d.suhlt && r > 0.9 && !u.nacht && this.finde(w, d, welt, 'schlamm', 2, 22, 34)) { this.geh(w, w.zx, w.zz, 1.2, SUHLT); return; }
    if (d.scheu >= 15 && d.rudel > 2 && r > 0.72 && l !== null) {   // in der Herde passt immer jemand auf
      let wacht = false; for (const a of this.liste) if (a.da && a !== w && a.art === w.art && a.tun === WACHT && Math.hypot(a.x - w.x, a.z - w.z) < 16) wacht = true;
      if (!wacht) { this.tu(w, WACHT, zufall(5, 11)); const b = Math.random() * PI2; w.fx = w.x + Math.cos(b) * 12; w.fz = w.z + Math.sin(b) * 12; return; }
    }
    if (Math.random() < this.ruhebedarf(d)) { this.tu(w, u.nacht || d.aktiv !== TAG ? SCHLAEFT : RUHT, zufall(14, 38)); return; }
    if (d.bau && r < 0.28) { this.tu(w, WACHT, zufall(3, 8)); w.fx = w.x - Math.sin(w.gier) * 9; w.fz = w.z - Math.cos(w.gier) * 9; return; }   // einer passt immer auf
    if (d.jaeger && w.hunger > 0.45 && this.sucheBeute(w)) return;
    if (w.art === FUCHS && r < 0.3) { this.tu(w, LAUERT, zufall(1.6, 3.4)); w.ziel = w.gier + zufall(-1, 1); return; }   // mäuseln: lauschen, dann mit einem hohen Satz zupacken
    if (w.durst > 1) { if (this.finde(w, d, welt, 'wasser', 2, 22, 26)) { this.geh(w, w.zx, w.zz, 1.1, TRINKT); return; } w.durst = 0.5; }
    if (d.frisst && w.hunger > 0.35) { if (r < 0.5 || !this.finde(w, d, welt, 'weide', l === null && r > 0.86 ? 12 : 3, l === null && r > 0.86 ? 24 : 13, 9)) this.tu(w, WEIDET, zufall(7, 17)); else this.geh(w, w.zx, w.zz, 1, WEIDET); return; }
    if (d.stoesst && r < 0.2) { const p = this.naechstes(w, w.art, 9, a => a.klein <= 0 && a.tun !== FLIEHT && a.tun !== STOESST); if (p) { for (const [a, b] of [[w, p], [p, w]]) { this.tu(a, STOESST, 9); a.beute = b; a.beuteNr = b.nr; } return; } }
    if (d.maennchen && r < 0.45) { this.tu(w, WACHT, zufall(3, 8)); w.fx = w.x - Math.sin(w.gier) * 9; w.fz = w.z - Math.cos(w.gier) * 9; return; }
    if (r < 0.55) { this.tu(w, STEHT, zufall(2, 6)); return; }
    if (r < 0.66 && d.aktiv === TAG) { this.tu(w, RUHT, zufall(8, 20)); return; }
    if (this.finde(w, d, welt, d.klettert ? 'hoch' : 'land', 4, 15, 7)) this.geh(w, w.zx, w.zz, 1, STEHT); else this.tu(w, STEHT, zufall(1, 3));
  }
  // Enten und Otter: schwimmen, gründeln oder tauchen, am Ufer ruhen
  wasserWahl(w, d, welt, nass) {
    const u = this.um, r = Math.random(), l = this.leiter(w);
    if (d.frosch) {                                 // sitzt am Ufer, hüpft ein Stück, quakt am Abend
      if (nass) { if (r < 0.5 && this.finde(w, d, welt, 'ufer', 1, 9, 26)) this.geh(w, w.zx, w.zz, 1.2, STEHT); else if (r < 0.8 && this.finde(w, d, welt, 'see', 1, 6, 12)) this.geh(w, w.zx, w.zz, 1, STEHT); else this.tu(w, STEHT, zufall(3, 9)); return true; }
      if (!u.mittag && r < 0.4) { this.tu(w, BALZT, zufall(4, 8)); return true; } if (r < 0.62 && this.finde(w, d, welt, r < 0.52 ? 'ufer' : 'see', 1, 5, 18)) { this.geh(w, w.zx, w.zz, 1, STEHT); return true; }
      this.tu(w, STEHT, zufall(5, 16)); return true;
    }
    if (l && Math.hypot(l.x - w.x, l.z - w.z) > 7) { this.geh(w, l.x + zufall(-2, 2), l.z + zufall(-2, 2), 1.3, STEHT); return true; }
    if (d.otter && w.hunger > 0.4 && !u.tief && this.sucheBeute(w, welt)) return true;
    if (Math.random() < this.ruhebedarf(d)) { if (!nass) { this.tu(w, u.nacht ? SCHLAEFT : RUHT, zufall(14, 34)); return true; } if (this.finde(w, d, welt, 'ufer', 2, 18, 40)) { this.geh(w, w.zx, w.zz, 1, u.nacht ? SCHLAEFT : RUHT); return true; } }
    if (!nass) {
      if (d.otter && r < 0.3) { this.tu(w, WACHT, zufall(2, 5)); w.fx = w.x - Math.sin(w.gier) * 9; w.fz = w.z - Math.cos(w.gier) * 9; return true; }
      if (r < 0.55 && this.finde(w, d, welt, 'see', 1, 18, 30)) { this.geh(w, w.zx, w.zz, 1.2, d.otter ? SPIELT : WEIDET); return true; }
      if (r < 0.8) { this.tu(w, d.otter ? STEHT : WEIDET, zufall(3, 8)); return true; }
      this.tu(w, RUHT, zufall(6, 16)); return true;
    }
    if (d.otter ? r < 0.3 : r < 0.4) { this.tu(w, d.otter ? SPIELT : WEIDET, zufall(4, 10)); return true; }
    if (r < 0.85 && this.finde(w, d, welt, 'see', 3, 15, 24)) { this.geh(w, w.zx, w.zz, 1, STEHT); w.taucht = !!d.otter && Math.random() < 0.6; return true; }
    if (this.finde(w, d, welt, 'ufer', 2, 14, 30)) { this.geh(w, w.zx, w.zz, 1, d.otter ? WACHT : RUHT); return true; }
    this.tu(w, STEHT, zufall(2, 4)); return true;
  }
  hoernchenWahl(w, d, welt) {
    const r = Math.random(), unten = welt.roh(Math.floor(w.x), Math.floor(w.y - 0.2), Math.floor(w.z)), oben = D.LAUB[unten] || D.STAMM[unten];
    if (oben) {                                     // in der Krone: Nüsse knabbern, umherhuschen, wieder hinunter
      if (this.um.nacht) { this.tu(w, SCHLAEFT, zufall(15, 40)); return true; }
      if (r < 0.4) { this.tu(w, FRISST, zufall(4, 9)); return true; }
      if (r < 0.72) { const a = Math.random() * PI2, q = zufall(1.5, 4); this.geh(w, w.x + Math.cos(a) * q, w.z + Math.sin(a) * q, 1.3, STEHT); w.uhr = 3; return true; }
      if (w.stamm >= 0 && Math.hypot(w.sx - w.x, w.sz - w.z) < 9) { this.geh(w, w.sx, w.sz, 1.4, KLETTERT); w.richt = -1; return true; }
      return false;
    }
    if ((this.um.nacht || r < 0.45) && this.findeStamm(w, welt, 9, false)) { w.richt = 1; this.geh(w, w.zx, w.zz, 1.6, KLETTERT); return true; }
    if (r < 0.62) { this.tu(w, FRISST, zufall(3, 7)); return true; }
    return false;
  }
  sucheBeute(w, welt) {
    const otter = w.art === OTTER; let p = null;
    if (otter) {
      for (const k of FISCHE) { const a = this.naechstes(w, k, 17, a => !a.bleibt); if (a && (!p || Math.hypot(a.x - w.x, a.z - w.z) < Math.hypot(p.x - w.x, p.z - w.z))) p = a; }
      if (!p) {                                     // im Revier eines Otters gibt es immer wieder Fische
        if (this.zaehle(FISCH) < ZAHL[FISCH] + 3) for (let i = 0; i < 12; i++) { const a = Math.random() * PI2, r = zufall(6, 13), x = Math.floor(w.x + Math.cos(a) * r), z = Math.floor(w.z + Math.sin(a) * r), y = this.wassertiefe(welt, x, z); if (y < 0 || !this.passt(welt, FORELLE, x + 0.5, y, z + 0.5)) continue; p = this.platz(); if (p) this.setze(p, FORELLE, x + 0.5, y, z + 0.5, false); break; }
        if (!p) { w.hunger = 0.1; return false; }
      }
    } else { p = this.naechstes(w, HASE, w.art === WOLF ? 22 : 15, a => !a.bleibt); if (!p && w.art === FUCHS) p = this.naechstes(w, HUHN, 13, a => !a.bleibt); if (!p && w.art === WOLF) p = this.naechstes(w, 25, 22, a => !a.bleibt); if (!p && w.art === WOLF) p = this.naechstes(w, 0, 22, a => !a.bleibt); if (!p) { w.hunger = 0.2; return false; } }
    this.tu(w, JAGT, 24); w.beute = p; w.beuteNr = p.nr; return true;
  }
  flieh(w, d, welt, fx, fz, warnt) {
    const neu = w.tun !== FLIEHT; if (w.haengt || w.weg) return; if (d.kugel) { if (w.tun === KUGELT) w.uhr = Math.max(w.uhr, 3); else { this.tu(w, KUGELT, zufall(5, 9)); this.klang.ruf(w.art, w.x, w.y, w.z, 0, w.klein > 0); } return; }
    w.fx = fx; w.fz = fz; if (!neu) { w.uhr = Math.max(w.uhr, 2); return; }
    if (d.baumtier && this.findeStamm(w, welt, 9, true)) { w.richt = 1; this.geh(w, w.zx, w.zz, 2.6, KLETTERT); w.ruhig = 5; }
    else if (d.bau && Math.hypot(w.hx - w.x, w.hz - w.z) < 24) { this.geh(w, w.hx, w.hz, 2.6, VERSTECKT); w.ruhig = 8; }
    else if (d.schwimmt && !D.NASS[welt.roh(Math.floor(w.x), Math.floor(w.y + 0.2), Math.floor(w.z))] && this.finde(w, d, welt, 'see', 1, 12, 40)) { this.geh(w, w.zx, w.zz, 2.4, STEHT); w.taucht = !!d.otter; w.ruhig = 4; }
    else { this.tu(w, FLIEHT, zufall(3.5, 6)); if (d.otter) w.taucht = true; if (d.faecher && w.amBoden) w.vy = 9.5; }
    if (warnt) {
      if (d.bau || d.klettert || d.baumtier) this.klang.ruf(w.art, w.x, w.y, w.z, 2, w.klein > 0);   // Warnpfiff
      for (let i = 0; i < MAX; i++) { const a = this.liste[i]; if (a.da && a !== w && a.art === w.art && a.tot <= 0 && !a.fliegt && a.tun !== FLIEHT && Math.hypot(a.x - w.x, a.z - w.z) < 18) this.flieh(a, d, welt, fx, fz, false); }
    }
  }
  verstecke(w) { this.tu(w, VERSTECKT, zufall(5, 10)); w.vx = w.vz = 0; }
  // Gefahr erkennen: 0 nichts, 1 beobachten, 2 fliehen; merkt sich den Ort
  gefahr(w, d, sp, weit) {
    let stufe = 0;
    if (!d.boese) for (let i = 0; i < MAX; i++) {
      const a = this.liste[i]; if (!a.da || a.tot > 0 || a.weg) continue; let r = 0;
      if (a.art === WOLF || a.art === BAER) r = a.klein > 0 ? 0 : 13; else if (a.art === ADLER) r = a.fliegt && d.fleisch === 1 && w.b < 0.3 ? (a.tun === JAGT ? 13 : 0) : 0; else if (a.art === FUCHS && a.tun === JAGT && a.beute === w) r = a.eile > 1 ? 8 : 3.4;
      if (r > 0 && Math.abs(a.y - w.y) < (a.art === ADLER ? 20 : 8) && Math.hypot(a.x - w.x, a.z - w.z) < r) { this.gx = a.x; this.gz = a.z; return 2; }
    }
    if (d.scheu > 0 && !sp.tot && !(w.zahm && w.schreck <= 0) && Math.abs(sp.y - w.y) < 14) {
      const v = Math.hypot(sp.vx, sp.vz), laut = v < 0.4 ? 0.72 : v > 5 ? 1.35 : 1;   // wer stillsteht, kommt näher heran
      if (weit < d.scheu * laut) stufe = 1; if (weit < d.flucht * laut) stufe = 2; this.gx = sp.x; this.gz = sp.z;
    }
    return stufe;
  }
  // --- Zucht ---
  // Lockt das Futter in der Hand des Spielers? Wer rennt oder gerade zugeschlagen hat, verscheucht die Tiere
  lockt(w, d, sp, weit) {
    const f = D.FUTTER[w.art]; if (f === undefined || this.futter === 0 || !f.includes(this.futter)) return false;
    return !sp.tot && w.schreck <= 0 && weit < klemme(d.scheu, 9, 17) && Math.abs(sp.y - w.y) < 5 && Math.hypot(sp.vx, sp.vz) < 5;
  }
  zucht(w, d, welt, sp, weit) {                     // true = das Tier ist beschäftigt
    if (w.haengt || w.weg || w.tun === JAGT || d.boese) return false;
    if (w.satt > 0) {
      const p = this.naechstes(w, w.art, 16, a => a.satt > 0 && a.klein <= 0);
      if (p) {
        const q = Math.hypot(p.x - w.x, p.z - w.z); if (q > w.b + p.b + 0.75) { this.geh(w, p.x, p.z, 1.25, STEHT); return true; }
        this.tu(w, WACHT, 1.5); w.fx = p.x; w.fz = p.z; w.nah += 0.3; if (w.nah > 1.6) this.nachwuchs(w, p, welt); return true;
      }
    }
    if (!this.lockt(w, d, sp, weit)) return false;
    if (weit > w.b + 1.5) this.geh(w, sp.x, sp.z, d.scheu > 9 && !w.zahm ? 1 : 1.35, STEHT); else this.tu(w, WACHT, 1.4); w.fx = sp.x; w.fz = sp.z; w.ruhig = 3; return true;
  }
  vorspulen(sek) { for (const w of this.liste) if (w.da) { if (w.klein > 0) w.klein = Math.max(0.01, w.klein - sek); w.warte -= sek; w.milch -= sek; w.geschoren -= sek; } for (const t of this.schlaf) for (const k of ['klein', 'warte', 'geschoren', 'milch']) if (t[k]) t[k] = Math.max(0, t[k] - sek); }
  zaehme(w) {                                       // gehört ab jetzt zum Hof: bleibt da, wird gespeichert und hat keine Angst mehr
    w.zahm = true; if (w.bleibt) return; w.bleibt = true; const r = w.revier; w.revier = null; w.leit = null;
    if (r) { r.tot++; if (r.n <= 1) { r.tot = 0; r.frei = this.t + 1200; } }
  }
  // Füttern: 0 = kein Futter für dieses Tier, 1 = gefressen, 2 = gerade satt
  fuettere(w, id) {
    const f = D.FUTTER[w.art]; if (f === undefined || !f.includes(id) || w.tot > 0 || w.weg) return 0; const d = ARTEN[w.art], krank = w.leben < (w.klein > 0 ? Math.ceil(d.leben / 2) : d.leben);
    if (w.klein <= 0 && (w.warte > 0 || w.satt > 0) && !krank) return 2;
    this.zaehme(w); w.leben = Math.min(d.leben, w.leben + 4); w.hunger = 0; w.schreck = 0; w.kopf = 0.8; this.klang.ruf(w.art, w.x, w.y, w.z, 0, w.klein > 0);
    if (w.klein > 0) w.klein = Math.max(1, w.klein - KINDZEIT * 0.12); else if (w.warte <= 0) { w.satt = 40; w.nah = 0; }
    this.herzen(w, w.satt > 0 ? 5 : 2); return 1;
  }
  herzen(w, n) { if (this.herz) for (let i = 0; i < n; i++) this.herz(w.x + zufall(-w.b, w.b) * 1.2, w.y + w.h * zufall(0.7, 1.1), w.z + zufall(-w.b, w.b) * 1.2); }
  nachwuchs(a, b, welt) {
    a.satt = b.satt = a.nah = b.nah = 0; a.warte = b.warte = 300; const n = this.platz(), m = groesse(KINDZEIT), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, ort = [[x, a.y, z], [a.x, a.y, a.z], [b.x, b.y, b.z]].find(o => this.passt(welt, a.art, o[0], o[1] + 0.02, o[2], m));
    if (n === null || !ort) { if (this.beiNachwuchs) this.beiNachwuchs(a.art, false); return; }
    this.setze(n, a.art, ort[0], ort[1] + 0.02, ort[2], true, KINDZEIT); n.zahm = true; n.eltern = a; n.elternNr = a.nr; this.herzen(a, 5); this.herzen(b, 5); this.klang.ruf(a.art, n.x, n.y, n.z, 0, true); if (this.beiNachwuchs) this.beiNachwuchs(a.art, true);
  }
  // Schaf scheren: Zahl der Wollknäuel oder 0
  schere(w) { if (w.art !== SCHAF || w.klein > 0 || w.geschoren > 0 || w.tot > 0) return 0; w.geschoren = 260; w.schreck = 0; return 1 + (Math.random() * 3 | 0); }
  denke(w, d, dt, welt, sp, weit, nass) {
    const m = groesse(w.klein); if (Math.abs(m - w.mass) > 0.03 || (m === 1 && w.mass !== 1)) if (frei(welt, w.x - d.b * m, w.y + 0.01, w.z - d.b * m, w.x + d.b * m, w.y + d.h * m, w.z + d.b * m)) { w.mass = m; w.b = d.b * m; w.h = d.h * m; }
    if (this.zucht(w, d, welt, sp, weit)) return;
    if (!w.haengt && w.tun !== JAGT) {
      const g = this.gefahr(w, d, sp, weit);
      if (g === 2 && !(w.tun === GEHT && w.ruhig > 0 && (w.danach === KLETTERT || w.danach === VERSTECKT || w.eile > 2))) this.flieh(w, d, welt, this.gx, this.gz, true);
      else if (g === 1 && w.ruhig <= 0 && w.tun !== FLIEHT && w.tun !== SCHLAEFT && w.tun !== STOESST && !d.kugel && !d.frosch) {
        const fx = this.gx, fz = this.gz;           // Kopf hoch: die ganze Gruppe schaut herüber
        for (let i = 0; i < MAX; i++) { const a = this.liste[i]; if (!a.da || a.art !== w.art || a.tot > 0 || a.haengt || a.weg || a.ruhig > 0 || a.tun === FLIEHT || a.tun === JAGT || a.tun === SCHLAEFT || (a !== w && Math.hypot(a.x - w.x, a.z - w.z) > 9)) continue; const liegt = a.tun === RUHT; if (!liegt) this.tu(a, WACHT, zufall(1.8, 4)); a.fx = fx; a.fz = fz; a.ruhig = d.flucht ? zufall(6, 13) : zufall(12, 26); }
      }
    }
    // wer den Anschluss verliert, bricht ab und läuft hinterher
    if (w.uhr > 0.3 && w.tun !== GEHT && w.tun !== FLIEHT && w.tun !== JAGT && w.tun !== SCHLAEFT && w.tun !== VERSTECKT) { const a = w.klein > 0 ? this.vater(w) : this.leiter(w); if (a && Math.hypot(a.x - w.x, a.z - w.z) > (w.klein > 0 ? 5.5 : 11 + d.rudel)) w.uhr = 0; }
    // kommt es nicht voran, sucht es sich etwas anderes
    if (w.revier && w.tot > 0) w.revier = null;
    const eilig = w.tun === GEHT || w.tun === FLIEHT || w.tun === JAGT;
    if (eilig && w.pause <= 0) { if (Math.hypot(w.x - w.lx, w.z - w.lz) < 0.1) { if (++w.fest > 5) { w.fest = 0; w.seite = -w.seite; if (w.tun === FLIEHT) w.ziel = Math.random() * PI2; else this.tu(w, STEHT, zufall(0.5, 2)); } } else w.fest = Math.max(0, w.fest - 1); }
    w.lx = w.x; w.lz = w.z;
  }

  schritt(w, dt, welt, sp, nacht, jagd) {
    const d = ARTEN[w.art], dx = sp.x - w.x, dz = sp.z - w.z, weit = Math.hypot(dx, dz);
    if (weit > (d.fisch && !w.bleibt ? 56 : FERN) || !welt.bereit(Math.floor(w.x), Math.floor(w.z)) || w.y < -5 || (d.boese && this.gegner === 0)) { if (w.bleibt && w.y >= -5) this.lege(w); w.da = false; return; }
    if (w.getroffen > 0) w.getroffen -= dt;
    if (w.tot > 0) { w.tot += dt; if (w.tot > 0.9) w.da = false; w.vx *= 0.9; w.vz *= 0.9; w.vy -= 24 * dt; bewege(welt, w, dt); return; }
    if (d.boese && !nacht && !w.bleibt) { w.blass += dt; if (w.blass > 1.2) { w.da = false; return; } } else w.blass = 0;   // Gegner gibt es nur nachts, außer aus Spawn-Eiern
    if (w.klein > 0) w.klein = Math.max(0, w.klein - dt);
    w.hunger += dt / 50; w.durst += dt / 210; w.ruhig -= dt; w.uhr -= dt; w.warte -= dt; w.milch -= dt; w.schreck -= dt;
    if (w.geschoren > 0) w.geschoren -= dt * (w.tun === WEIDET ? 1.6 : 0.8);   // wer weidet, dem wächst die Wolle schneller nach
    if (w.satt > 0) { w.satt -= dt; if (weit < 30 && Math.random() < dt * 1.6) this.herzen(w, 1); }
    if (w.art === HUHN && w.klein <= 0 && (w.legt -= dt) <= 0) { w.legt = zufall(280, 620); if (this.beiEi && weit < 60) this.beiEi(w); }

    const ix = Math.floor(w.x), iz = Math.floor(w.z); w.hell = welt.lichtBei(ix, Math.floor(w.y + w.h * 0.7), iz);
    w.schau += (w.schauZiel - w.schau) * Math.min(1, dt * 5); w.auf += (w.aufZiel - w.auf) * Math.min(1, dt * 7);
    if (d.adler) { this.adlerSchritt(w, d, dt, welt, sp, weit); return; }
    if (d.watet) { this.reiherSchritt(w, d, dt, welt, sp, weit); return; }
    if (d.vogel) { this.vogelSchritt(w, d, dt, welt, sp, weit); return; }
    if (d.fisch) { this.fischSchritt(w, d, dt, welt, sp, weit); return; }
    if (d.biene) { this.bieneSchritt(w, d, dt, welt, weit); return; }
    if (w.haengt) { this.klettere(w, d, dt, welt, sp, weit); return; }
    const nass = nassBei(welt, w.x, w.y + Math.min(0.35, w.h * 0.4), w.z);
    if (nass !== w.warNass) { w.warNass = nass; if (this.platsch && weit < 40 && nass && w.vy < -0.5) this.platsch(w.x, D.MEER + 0.9 > w.y ? Math.floor(w.y + 0.35) + 0.9 : w.y + 0.3, w.z, klemme(w.b * 1.2, 0.1, 0.7)); }
    if (nass && w.taucht && this.blase && weit < 26 && Math.random() < dt * 5) this.blase(w.x, w.y + w.h, w.z);
    const jagt = d.boese && jagd && w.klein <= 0 && weit < 26 && Math.abs(sp.y - w.y) < 12;
    w.denk -= dt; let denkt = false; if (w.denk <= 0) { w.denk = zufall(0.22, 0.34); denkt = true; this.denke(w, d, dt, welt, sp, weit, nass); }
    if (w.tun === VERSTECKT) {                      // im Bau verschwinden und später vorsichtig wieder herausschauen
      w.vx = w.vz = 0; const ruhe = w.uhr <= 0 && weit > 12 && !this.um.nacht && this.gefahr(w, d, sp, weit) < 2;
      w.sink = klemme(w.sink + (ruhe ? -dt * 2 : dt * 3.5), 0, 1); w.weg = w.sink >= 1; if (ruhe && w.sink <= 0) { this.tu(w, WACHT, zufall(3, 7)); w.fx = sp.x; w.fz = sp.z; w.ruhig = 5; } else if (w.uhr <= 0 && !ruhe) w.uhr = zufall(2, 5);
      w.vy -= 26 * dt; bewege(welt, w, dt); return;
    }
    let tempo = 0, wunsch = w.ziel, tief = null;
    if (jagt) { tempo = this.greifeAn(w, d, dt, sp, dx, dz, weit, denkt); wunsch = w.ziel; }
    else {
      w.wut = 0; if (w.uhr <= 0) this.beende(w, d, welt, sp, nass);
      switch (w.tun) {
        case GEHT: {
          const ax = w.zx - w.x, az = w.zz - w.z, q = Math.hypot(ax, az); wunsch = Math.atan2(-ax, -az); tempo = d.tempo * w.eile * Math.min(1, 0.45 + q);
          if (w.danach === TRINKT) { const u = Math.max(0.75, w.b + 0.5), ux = Math.floor(w.x + ax / (q || 1) * u), uz = Math.floor(w.z + az / (q || 1) * u); if (D.NASS[welt.roh(ux, Math.floor(w.y - 0.5), uz)] || D.NASS[welt.roh(ux, Math.floor(w.y + 0.2), uz)]) { this.tu(w, TRINKT, zufall(4, 8)); w.gier = w.ziel = wunsch; tempo = 0; break; } }
          if (q < (w.danach === KLETTERT ? 0.3 : w.danach === VERSTECKT ? 0.9 : 0.8)) { this.kommAn(w, d, welt); tempo = 0; }
          else if (w.danach === KLETTERT && q < 1.4) { w.ziel = wunsch; tempo = Math.max(tempo, 1.2); }
          if (w.taucht) tief = D.MEER - 1.1;
          break;
        }
        case WEIDET:                                // Schritt für Schritt weiter, dazwischen fressen
          w.hunger = Math.max(0, w.hunger - dt / 9); w.pause -= dt;
          if (w.pause <= 0) { w.pause = zufall(2.2, 5.5); w.ziel = w.gier + zufall(-0.9, 0.9); w.kopfZiel = 1; if (Math.random() < 0.2) { w.kopfZiel = 0; w.schauZiel = zufall(-0.6, 0.6); } else w.schauZiel = 0; }
          if (w.pause < 0.75) { tempo = d.tempo * 0.42; wunsch = w.ziel; }
          else if (d.frisst === WUEHLT && w.kopfZiel > 0.5 && this.staub && weit < 30 && Math.random() < dt * 5) this.staub(w.x - Math.sin(w.gier) * (w.b + 0.35), w.y, w.z - Math.cos(w.gier) * (w.b + 0.35));
          break;
        case TRINKT: w.durst = 0; break;
        case WACHT: case STEHT: case RUHT: {
          if (w.tun === WACHT || w.ruhig > 11) {     // zum Beobachteten schauen, notfalls den Körper drehen
            let a = Math.atan2(-(w.fx - w.x), -(w.fz - w.z)) - w.gier; a -= Math.round(a / PI2) * PI2; if (Math.abs(a) > 1 && w.tun === WACHT) w.ziel = w.gier + a; w.schauZiel = klemme(a, -1, 1);
          } else { w.pause -= dt; if (w.pause <= 0) { w.pause = zufall(0.9, 3); w.schauZiel = Math.random() < 0.4 ? 0 : zufall(-0.9, 0.9); } }
          break;
        }
        case FLIEHT: wunsch = Math.atan2(-(w.x - w.fx), -(w.z - w.fz)) + (w.art === HASE ? Math.sin(w.uhr * 5.5) * 0.85 : 0); tempo = d.tempo * 2.5; if (d.huepfig && w.amBoden && Math.random() < dt * 3.5) w.vy = 6.8; if (w.taucht) tief = D.MEER - 1.2; break;
        case SPIELT: {                              // Junge toben um das Elterntier, Otter rollen und tauchen
          w.pause -= dt; const e = w.klein > 0 ? this.vater(w) : null;
          if (w.pause <= 0) { w.pause = zufall(0.35, 1.1); const mx = e ? e.x : w.hx, mz = e ? e.z : w.hz, q = Math.hypot(mx - w.x, mz - w.z); w.ziel = q > (e ? 3.2 : 16) ? Math.atan2(-(mx - w.x), -(mz - w.z)) : w.gier + zufall(-1.8, 1.8); w.eile = Math.random() < 0.2 ? 0 : 1.9; w.taucht = !!d.otter && Math.random() < 0.6; if (w.amBoden && Math.random() < 0.45) w.vy = 5.4; }
          wunsch = w.ziel; tempo = d.tempo * w.eile; if (w.taucht) tief = D.MEER - 1.2; break;
        }
        case JAGT: tempo = this.jage(w, d, dt, welt, nass); if (w.tun === JAGT) { wunsch = Math.atan2(-(w.beute.x - w.x), -(w.beute.z - w.z)); if (w.art === OTTER) tief = w.beute.y; } break;
        case SAEUGT: { const e = this.vater(w); if (!e || Math.hypot(e.x - w.x, e.z - w.z) > e.b + w.b + 0.9) w.uhr = 0; else { w.ziel = Math.atan2(-(e.x - w.x), -(e.z - w.z)); w.kopfZiel = -0.12 + Math.sin(w.uhr * 9) * 0.05; } break; }
        case SUHLT: w.pause -= dt; if (w.pause <= 0) { w.pause = zufall(0.4, 1.2); w.ziel = w.gier + zufall(-0.7, 0.7); } if (this.staub && weit < 30 && Math.random() < dt * 7) this.staub(w.x + zufall(-0.5, 0.5), w.y + 0.1, w.z + zufall(-0.5, 0.5)); break;
        case BALZT: w.laut -= dt; if (w.laut <= 0) { w.laut = w.art === FROSCH ? zufall(1.1, 2.4) : zufall(3.5, 6); if (weit < 46) this.klang.ruf(w.art, w.x, w.y, w.z, w.art === FROSCH ? 0 : 2, false); if (w.art === HIRSCH) { const a = this.naechstes(w, HIRSCH, 40, a => a.klein <= 0 && a.tun !== FLIEHT && a.tun !== BALZT); if (a && Math.random() < 0.3) this.tu(a, BALZT, zufall(4, 7)); } } if (d.faecher) w.ziel += dt * 0.7; break;
        case LAUERT: w.schauZiel = Math.sin(w.uhr * 2.3) * 0.35; break;
        case STOESST: tempo = this.stosse(w, d, dt); wunsch = w.ziel; break;
      }
    }
    if (tempo > 0) { if (denkt || !w.kurs) { if (!(w.tun === GEHT && w.danach === KLETTERT && Math.hypot(w.zx - w.x, w.zz - w.z) < 1.4)) { if (!this.lenke(w, d, welt, wunsch, nass)) { w.kurs = false; if (!jagt) tempo = 0; } else w.kurs = true; } else w.kurs = true; } } else w.kurs = false;
    this.laufe(w, d, dt, welt, tempo, nass, tief);
    w.ruf -= dt; if (w.ruf <= 0) { w.ruf = 28 + Math.random() * 55; if (weit < 30 && w.tun !== SCHLAEFT && !w.weg) this.klang.ruf(w.art, w.x, w.y, w.z, 0, w.klein > 0); }
  }
  beende(w, d, welt, sp, nass) {                    // Tätigkeit ist vorbei
    if (w.tun === FLIEHT) {
      if (Math.hypot(w.fx - w.x, w.fz - w.z) < Math.max(9, d.flucht * 1.5)) { w.uhr = 2; return; }
      this.tu(w, WACHT, zufall(2, 4)); w.ruhig = 4; return;   // in sicherer Entfernung zurückschauen
    }
    if (w.tun === LAUERT) { w.vy = 6.6; w.vx = -Math.sin(w.gier) * 3.2; w.vz = -Math.cos(w.gier) * 3.2; this.tu(w, FRISST, zufall(2, 4)); w.kopfZiel = 1; return; }
    if (w.tun === FRISST) w.hunger = -0.6;
    this.waehle(w, d, welt, nass);
  }
  kommAn(w, d, welt) {
    const t = w.danach;
    if (t === VERSTECKT) this.verstecke(w);
    else if (t === KLETTERT) { this.tu(w, KLETTERT, 30); w.haengt = true; w.x = w.sx - RX[w.stamm] * (0.48 - w.b); w.z = w.sz - RZ[w.stamm] * (0.48 - w.b); w.vx = w.vy = w.vz = 0; w.gier = w.ziel = Math.atan2(RX[w.stamm], RZ[w.stamm]); w.pause = zufall(1, 3); }
    else { this.tu(w, t, this.dauer(t)); if (t === WACHT) { w.fx = w.x - Math.sin(w.gier) * 9; w.fz = w.z - Math.cos(w.gier) * 9; } }
  }
  // Wölfe kreisen ihr Opfer ein, Bären richten sich erst drohend auf
  greifeAn(w, d, dt, sp, dx, dz, weit, denkt) {
    if (w.tun !== JAGT) { this.tu(w, JAGT, 9); w.beute = null; } w.uhr = 9; w.angriff -= dt; w.schauZiel = 0;
    if (w.wut === 0) { w.wut = 0.001; if (w.art === BAER) { w.aufZiel = 1; this.klang.ruf(w.art, w.x, w.y, w.z, 2); } }
    w.wut += dt; let q = Math.atan2(-dx, -dz);
    if (w.art === BAER && w.wut < 1.3) { w.ziel = q; return 0; } w.aufZiel = 0;
    if (w.art === WOLF && weit > 4.5) q += ((w.nr % 3) - 1) * Math.min(0.85, weit * 0.06);
    if (weit < d.reichweite && Math.abs(sp.y - w.y) < 1.8 && w.angriff <= 0) { w.angriff = d.takt; w.kopf = -0.7; sp.verletze(d.schaden * this.staerke, dx / (weit || 1), dz / (weit || 1)); this.klang.ruf(w.art, w.x, w.y, w.z, 1); }
    w.zx = sp.x; w.zz = sp.z; if (denkt || !w.kurs) w.ziel = q; return weit > d.b + 0.75 ? d.tempo : 0;
  }
  jage(w, d, dt, welt, nass) {                      // anschleichen, dann sprinten; Otter jagen Fische unter Wasser
    const p = w.beute; if (!this.lebt(p, w.beuteNr) || p.weg || w.uhr <= 0) { w.hunger = 0.25; this.tu(w, STEHT, zufall(1, 3)); return 0; }
    const q = Math.hypot(p.x - w.x, p.z - w.z), otter = w.art === OTTER;
    if (q < w.b + p.b + 0.3 && Math.abs(p.y - w.y) < 0.9) {
      this.klang.ruf(p.art, p.x, p.y, p.z, 1); if (otter) p.da = false; else p.tot = 0.001; w.kopf = 1;
      if (otter && this.finde(w, d, welt, 'ufer', 1, 14, 50)) this.geh(w, w.zx, w.zz, 1.3, FRISST); else this.tu(w, FRISST, zufall(6, 11)); w.hunger = 0; return 0;
    }
    if (otter) { w.eile = 2.3; return d.tempo * (nass ? 2.3 : 1.5); }
    w.kopfZiel = q > 5 ? 0.25 : 0; w.eile = q > 5.5 && p.tun !== FLIEHT ? 0.55 : w.art === WOLF ? 1.15 : 2.9; return d.tempo * w.eile;
  }
  stosse(w, d, dt) {                                // zwei Steinböcke messen ihre Kräfte
    const p = w.beute; if (!this.lebt(p, w.beuteNr) || p.tun !== STOESST) { this.tu(w, STEHT, 2); return 0; }
    const dx = p.x - w.x, dz = p.z - w.z, q = Math.hypot(dx, dz) || 1; w.ziel = Math.atan2(-dx, -dz);
    if (q > 5) return d.tempo; if (w.pause > 0) { w.pause -= dt; w.kopfZiel = 0; if (q < 2.7) { w.vx -= dx / q * 9 * dt; w.vz -= dz / q * 9 * dt; } return 0; }
    w.kopfZiel = 0.55; if (q > 1.75) return d.tempo * 2; w.pause = p.pause = zufall(1, 1.8); w.vx = -dx / q * 2.4; w.vz = -dz / q * 2.4; p.vx = dx / q * 2.4; p.vz = dz / q * 2.4; this.klang.stoff('bruch', 'holz', w.x, w.y + 1, w.z, 0.5); return 0;
  }
  laufe(w, d, dt, welt, tempo, nass, tief) {
    let dreh = w.ziel - w.gier; dreh -= Math.round(dreh / PI2) * PI2;
    w.gier += klemme(dreh * 2, -1, 1) * Math.min(1, dt * 6) * Math.min(1, Math.abs(dreh)); if (Math.abs(dreh) > 1.7 && tempo > 0 && !nass) tempo *= 0.35;   // erst drehen, dann laufen
    const vx = -Math.sin(w.gier), vz = -Math.cos(w.gier);
    if (tempo > 0 && w.stoss && (w.amBoden || nass)) {
      const vorX = Math.floor(w.x + vx * (w.b + 0.55)), vorZ = Math.floor(w.z + vz * (w.b + 0.55)), fy = Math.floor(w.y + 0.01);
      const zaun = y => { const q = welt.roh(vorX, y, vorZ); return D.FEST[q] === 1 && (D.FORM[q] >= D.F_ZAUN || q === D.BAU_OFFEN); };   // auch an Türen springen sie nicht hoch
      if (w.zaun || zaun(fy) || zaun(fy - 1) || zaun(fy + 1)) w.vy = Math.min(w.vy, 0); else if (!D.FEST[welt.roh(vorX, fy + 1, vorZ)]) w.vy = nass ? 5.5 : 8.2; else if (d.hoch > 1 && !D.FEST[welt.roh(vorX, fy + 2, vorZ)]) w.vy = 10.9;
    }
    if (d.huepft && tempo > 0 && w.amBoden) w.vy = 3.6;
    // Im Durchgang und davor zur Mitte rücken, sonst bleibt ein breites Tier am Pfosten hängen
    let mitteX = 0, mitteZ = 0, vorrang = false;
    if (tempo > 0 && w.zaunHoch > 1 && w.b < 0.5) {
      const y = Math.floor(w.y + 0.01), hx = Math.floor(w.x), hz = Math.floor(w.z), hier = durchgang(welt, hx, y, hz), ax = Math.floor(w.x + vx * (w.b + 0.4)), az = Math.floor(w.z + vz * (w.b + 0.4)), q = hier || durchgang(welt, ax, y, az);
      if (q) { const e = q === 1 ? (hier ? hx : ax) + 0.5 - w.x : (hier ? hz : az) + 0.5 - w.z, v = klemme(e * 6, -1.2, 1.2); if (q === 1) mitteX = v; else mitteZ = v; if (!hier && Math.abs(e) > (0.5 - w.b) * 0.7) tempo *= 0.2;
        const px = (hier ? hx : ax) + 0.5, pz = (hier ? hz : az) + 0.5, ich = (px - w.x) ** 2 + (pz - w.z) ** 2; vorrang = true;   // drängen sich mehrere davor, geht das nächste zuerst, die anderen weichen zurück
        for (let i = 0; i < MAX; i++) { const a = this.liste[i]; if (a === w || !a.da || a.weg || a.fliegt || !a.kurs || Math.abs(a.y - w.y) > 1 || Math.abs(a.x - w.x) > w.b + a.b + 0.05 || Math.abs(a.z - w.z) > w.b + a.b + 0.05) continue; const er = (px - a.x) ** 2 + (pz - a.z) ** 2; if (er < ich - 0.02 || (er < ich + 0.02 && a.nr < w.nr)) { vorrang = false; tempo *= -0.4; mitteX = mitteZ = 0; break; } }
      }
    }
    const zug = Math.min(1, dt * (w.amBoden || nass ? 9 : 2.5)); if (nass) tempo *= d.otter ? 1.25 : d.schwimmt ? 0.9 : 0.55;
    w.vx += ((mitteX || vx * tempo) - w.vx) * zug; w.vz += ((mitteZ || vz * tempo) - w.vz) * zug;
    if (nass && tief !== null) w.vy += (klemme((tief - w.y) * 2.5, -2.4, 2.4) - w.vy) * Math.min(1, dt * 6);
    else if (nass) { const auf = d.schwimmt ? 0.9 : 2.2; w.vy += ((D.NASS[welt.roh(Math.floor(w.x), Math.floor(w.y + (d.schwimmt ? 0.35 : w.h * 0.62)), Math.floor(w.z))] ? auf : -0.6) - w.vy) * Math.min(1, dt * 6); }
    else { w.vy -= 26 * dt; if (d.fluegel && w.vy < -2.5) w.vy = -2.5; if (w.vy < -40) w.vy = -40; }
    if (nass && stroemung(welt, Math.floor(w.x), Math.floor(w.y + 0.1), Math.floor(w.z), strom)) { w.vx += strom[0] * dt * 5; w.vz += strom[1] * dt * 5; }
    bewege(welt, w, dt); if (!vorrang) this.schiebe(w, dt);
    const v = Math.hypot(w.vx, w.vz), ruht = (w.tun === RUHT || w.tun === SCHLAEFT || w.tun === SUHLT || w.tun === KUGELT) && !nass && w.amBoden;
    w.phase += v * dt * (d.b < 0.3 ? 7.5 : 4.6) / Math.sqrt(w.mass); w.schwung += (Math.min(1, v / 2.2) - w.schwung) * Math.min(1, dt * 8);
    w.liegt += ((ruht ? 1 : 0) - w.liegt) * Math.min(1, dt * 3.5);
    w.nick += ((nass ? (d.otter ? klemme(w.vy * 0.4, -0.9, 0.9) : w.tun === WEIDET && w.kopfZiel > 0.5 && w.pause > 0.75 ? -1.05 : 0) : 0) - w.nick) * Math.min(1, dt * 6);
    w.kopf += (w.kopfZiel + (w.kopfZiel > 0.5 ? Math.sin(w.uhr * 7) * (d.frisst === GRAST ? 0.05 : 0.22) : 0) - w.kopf) * Math.min(1, dt * 5);
  }
  schiebe(w, dt) {                                  // Kreaturen schieben sich auseinander
    for (let i = 0; i < MAX; i++) { const a = this.liste[i]; if (a === w || !a.da || a.weg || a.fliegt) continue; const ax = w.x - a.x, az = w.z - a.z, q = ax * ax + az * az, r = w.b + a.b; if (q < r * r && q > 1e-6 && Math.abs(w.y - a.y) < 1) { const l = Math.sqrt(q); w.vx += ax / l * 6 * dt; w.vz += az / l * 6 * dt; } }
  }
  // Eichhörnchen am Stamm: hinauf durch das Laub bis auf die Krone oder kopfüber hinunter
  klettere(w, d, dt, welt, sp, weit) {
    const cx = Math.floor(w.x), cz = Math.floor(w.z), tx = cx - RX[w.stamm], tz = cz - RZ[w.stamm], stamm = y => D.STAMM[welt.roh(tx, Math.floor(y), tz)] === 1, laub = y => D.LAUB[welt.roh(cx, Math.floor(y), cz)] === 1;
    w.pause -= dt; const eilig = weit < 7; if (w.pause <= 0) { w.pause = w.pause < -zufall(0.4, 1.4) || eilig ? zufall(0.8, 2.6) : w.pause; }
    const v = w.pause <= 0 ? 0 : eilig ? 4 : 2.4, y = w.y + v * w.richt * dt; w.phase += v * dt * 9; w.schwung = v > 0 ? 0.8 : 0; w.kopf += (0 - w.kopf) * Math.min(1, dt * 5);
    if (w.richt > 0) {
      const b = welt.roh(cx, Math.floor(y + 0.4), cz);
      if (stamm(y + 0.1) || laub(y + 0.1) || laub(y - 0.6)) { if (D.FEST[b] && !D.LAUB[b]) { w.richt = -1; return; } if (!stamm(y + 0.1) && !laub(y + 0.1) && !laub(y + 0.5)) { w.y = Math.floor(y + 0.1) + 0.01; this.steigAb(w); return; } w.y = y; }
      else { w.y = Math.floor(y + 0.1) + 0.02; if (!D.FEST[welt.roh(cx, Math.floor(w.y - 0.1), cz)] && D.STAMM[welt.roh(tx, Math.floor(w.y - 0.1), tz)]) { w.x = tx + 0.5; w.z = tz + 0.5; } this.steigAb(w); }
    } else {
      const b = welt.roh(cx, Math.floor(y - 0.05), cz); if ((D.FEST[b] && !D.LAUB[b]) || D.NASS[b]) { w.y = Math.floor(y - 0.05) + 1.01; this.steigAb(w); return; }
      if (!stamm(y + 0.2) && !laub(y + 0.2) && !laub(y - 0.5)) { this.steigAb(w); return; } w.y = y;
    }
  }
  steigAb(w) { w.haengt = false; w.vx = w.vy = w.vz = 0; this.tu(w, w.richt > 0 ? FRISST : STEHT, zufall(2, 6)); w.fest = 0; }

  // --- Vögel ---
  // Ziel eines Fluges: Baumstamm (Specht), Baumkrone oder Boden; weg = Fluchtrichtung oder null
  suchePlatz(w, welt, weg, nurBaum) {
    const l = this.leiter(w) || (w.klein > 0 ? this.vater(w) : null), y0 = Math.floor(w.y);
    if (w.art === SPECHT && Math.random() < 0.92) {
      const mx = Math.floor(w.x), mz = Math.floor(w.z); let n = 0;
      for (let i = 0; i < 150; i++) {               // Stämme in der Umgebung von oben nach unten nach einer freien Stelle absuchen
        const a = weg === null ? Math.random() * PI2 : weg + (Math.random() - 0.5) * 2, r = 2 + Math.random() * 17, x = Math.floor(mx + Math.cos(a) * r), z = Math.floor(mz + Math.sin(a) * r), s = Math.random() * 4 | 0;
        for (let q = y0 + 6; q > y0 - 22; q--) {
          if (!D.STAMM[welt.block(x, q, z)] || !D.STAMM[welt.block(x, q + 1, z)] || welt.roh(x + RX[s], q, z + RZ[s]) !== D.LUFT || welt.roh(x + RX[s], q + 1, z + RZ[s]) !== D.LUFT || welt.roh(x + RX[s], q - 1, z + RZ[s]) !== D.LUFT || Math.random() * ++n >= 1) continue;
          w.stamm = s; w.zx = x + 0.5 + RX[s] * (0.52 + w.b); w.zy = q + 0.2; w.zz = z + 0.5 + RZ[s] * (0.52 + w.b);
        }
        if (n > 6) break;
      }
      if (n > 0) return true;
    }
    for (let i = 0; i < 30; i++) {
      const folgt = weg === null && l && i < 14, a = weg === null ? Math.random() * PI2 : weg + (Math.random() - 0.5) * 2, r = folgt ? Math.random() * 4 : 5 + Math.random() * 15, mx = folgt ? (l.fliegt ? l.zx : l.x) : w.x, mz = folgt ? (l.fliegt ? l.zz : l.z) : w.z;
      const x = Math.floor(mx + Math.cos(a) * r), z = Math.floor(mz + Math.sin(a) * r), y = this.gipfel(welt, x, z, y0 + 16, y0 - 18); if (y < 0 || (nurBaum && i < 26 && !D.LAUB[this.belag])) continue;
      w.stamm = -1; w.zx = x + 0.3 + Math.random() * 0.4; w.zy = y; w.zz = z + 0.3 + Math.random() * 0.4; return true;
    }
    return false;
  }
  hebAb(w) { w.fliegt = true; w.haengt = false; w.uhr = 10; w.vy = 3; w.kopfZiel = 0; w.klopft = 0; w.tun = GEHT; w.liegt = 0; }
  // Bogenflug zum Ziel; true = gelandet
  fluggang(w, d, dt, welt, hoch, tempo) {
    const dx = w.zx - w.x, dy = w.zy - w.y, dz = w.zz - w.z, h = Math.hypot(dx, dz), bogen = Math.min(hoch, h * 0.45), l = Math.hypot(dx, dy + bogen, dz) || 1, v = tempo * Math.min(1, 0.35 + h * 0.4), z = Math.min(1, dt * 5);
    w.vx += (dx / l * v - w.vx) * z; w.vy += ((dy + bogen) / l * v - w.vy) * z; w.vz += (dz / l * v - w.vz) * z;
    if (w.stoss) { w.vy = 4; if (h < 0.7) w.uhr -= 1; } if (h > 0.2) w.gier = w.ziel = Math.atan2(-w.vx, -w.vz);
    w.laub = d.gruppe === VOGEL; bewege(welt, w, dt); w.laub = false; if (h < 0.3 && Math.abs(dy) < 0.45) return true;
    if (w.uhr <= 0) {                               // aufgegeben: nicht mitten im Laub sitzen bleiben
      w.fliegt = false; w.uhr = 1; w.stamm = -1; for (let i = 0; i < 24 && !frei(welt, w.x - w.b, w.y + 0.01, w.z - w.b, w.x + w.b, w.y + w.h, w.z + w.b); i++) w.y = Math.floor(w.y) + 1;
    }
    return false;
  }
  vogelSchritt(w, d, dt, welt, sp, weit) {
    const u = d.eule ? { nacht: !this.um.nacht, regen: this.um.regen, zeit: 0.5 } : this.um; w.phase += dt * (w.fliegt ? 26 : 5); w.denk -= dt;
    if (!w.fliegt) {
      let scheuch = null;
      if (w.denk <= 0) {
        w.denk = zufall(0.2, 0.35); w.mass = groesse(w.klein); w.b = d.b * w.mass; w.h = d.h * w.mass; const nah = Math.hypot(sp.vx, sp.vz) > 5 ? 1.4 : 1;
        if (!sp.tot && weit < d.flucht * nah && Math.abs(sp.y - w.y) < 4) scheuch = Math.atan2(w.z - sp.z, w.x - sp.x);
        else for (let i = 0; i < MAX && scheuch === null; i++) { const a = this.liste[i]; if (a.da && a.tot <= 0 && (a.art === FUCHS || a.art === WOLF) && Math.hypot(a.x - w.x, a.y - w.y, a.z - w.z) < 3.5) scheuch = Math.atan2(w.z - a.z, w.x - a.x); }
      }
      if (w.tun === FLIEHT && w.uhr <= 0) scheuch = Math.atan2(w.z - sp.z, w.x - sp.x);
      const l = this.leiter(w);
      if (scheuch !== null) {                       // der ganze Schwarm fliegt auf
        if (this.suchePlatz(w, welt, scheuch, true)) this.hebAb(w); else w.tun = STEHT;
        for (let i = 0; i < MAX; i++) { const a = this.liste[i]; if (a.da && a !== w && a.art === w.art && !a.fliegt && a.tot <= 0 && a.tun !== FLIEHT && Math.hypot(a.x - w.x, a.z - w.z) < 7) { a.tun = FLIEHT; a.uhr = zufall(0.05, 0.5); } }
      } else if (l && l.fliegt && !w.haengt && Math.hypot(l.zx - w.x, l.zz - w.z) > 6 && w.uhr > 0.6) w.uhr = zufall(0.1, 0.6);   // dem Schwarm hinterher
      else if (w.uhr <= 0) this.vogelWahl(w, d, welt, weit, u);
    }
    if (w.klopft > 0) w.klopft -= dt;
    if (w.fliegt) {
      if (this.fluggang(w, d, dt, welt, 3.2, d.tempo * (w.klein > 0 ? 0.8 : 1))) {
        w.fliegt = false; w.tun = STEHT; w.uhr = zufall(1.5, 6); w.vx = w.vy = w.vz = 0;
        if (w.stamm >= 0) { w.haengt = true; w.x = w.zx; w.y = w.zy; w.z = w.zz; w.gier = Math.atan2(RX[w.stamm], RZ[w.stamm]); } else w.y = Math.max(w.y, w.zy);
      }
    } else if (w.haengt) {
      w.vx = w.vy = w.vz = 0; const tx = Math.floor(w.x - RX[w.stamm] * 0.7), tz = Math.floor(w.z - RZ[w.stamm] * 0.7);
      if (w.steigt > 0) { const n = w.y + dt * 1.1; w.steigt -= dt; if (D.STAMM[welt.block(tx, Math.floor(n + 0.5), tz)] && welt.roh(Math.floor(w.x), Math.floor(n + w.h + 0.2), Math.floor(w.z)) === D.LUFT) w.y = n; else w.steigt = 0; }
      if (!D.STAMM[welt.block(tx, Math.floor(w.y), tz)]) { w.haengt = false; w.uhr = 0; }
    } else {
      const nass = D.NASS[welt.roh(Math.floor(w.x), Math.floor(w.y + 0.1), Math.floor(w.z))]; if (nass) { w.vy = 3; w.tun = FLIEHT; w.uhr = Math.min(w.uhr, 0.2); } else w.vy = Math.max(-3, w.vy - 14 * dt);
      const z = Math.min(1, dt * (w.amBoden ? 10 : 1)); w.vx -= w.vx * z; w.vz -= w.vz * z; bewege(welt, w, dt);
    }
    const pickt = w.kopfZiel > 0.7 ? 0.5 + 0.5 * Math.sin(w.phase * 1.6) : 1; w.kopf += (w.kopfZiel * pickt - w.kopf) * Math.min(1, dt * 12);
    w.liegt += ((w.tun === SCHLAEFT && !w.fliegt && !w.haengt ? 1 : 0) - w.liegt) * Math.min(1, dt * 4);
    w.ruf -= dt; if (w.ruf <= 0) { w.ruf = (u.zeit < 0.12 ? 9 : 22) + Math.random() * 36; if (weit < 30 && w.tun !== SCHLAEFT && !u.nacht) this.klang.ruf(w.art, w.x, w.y, w.z, 0, w.klein > 0); }   // morgens wird am meisten gesungen
  }
  vogelWahl(w, d, welt, weit, u) {
    const imBaum = w.haengt || D.LAUB[welt.roh(Math.floor(w.x), Math.floor(w.y - 0.2), Math.floor(w.z))] === 1; w.kopfZiel = 0; w.schauZiel = zufall(-1, 1);
    if (u.nacht || (u.regen && Math.random() < 0.8)) {   // nachts und bei Regen im Baum
      if (!imBaum && this.suchePlatz(w, welt, null, true)) { this.hebAb(w); return; }
      w.tun = u.nacht ? SCHLAEFT : STEHT; w.kopfZiel = u.nacht ? 0.35 : 0; w.schauZiel = 0; w.uhr = zufall(5, 14); return;
    }
    const l = this.leiter(w); if (Math.random() < (l && Math.hypot(l.x - w.x, l.z - w.z) > 7 ? 0.8 : w.haengt ? 0.1 : w.art === SPECHT ? 0.55 : 0.2) && this.suchePlatz(w, welt, null, false)) { this.hebAb(w); return; }
    w.tun = STEHT; w.uhr = zufall(1.2, 4);
    if (d.eule) { w.uhr = zufall(5, 14); w.schauZiel = zufall(-2.4, 2.4); return; }   // dreht den Kopf fast bis nach hinten
    if (w.haengt) { if (Math.random() < 0.55) { w.klopft = 0.62; if (weit < 34) this.klang.bei('klopfen', w.x, w.y, w.z, 0.55, 'tiere'); w.uhr = zufall(1.4, 3.5); } else w.steigt = zufall(0.3, 0.9); return; }   // Specht: klopfen, ein Stück höher rutschen, lauschen
    if (Math.random() < 0.55) { w.tun = WEIDET; w.kopfZiel = 1; w.schauZiel = 0; w.uhr = zufall(0.8, 2.6); }
    else if (w.amBoden) { w.vy = 2.6; w.ziel = w.gier = l && Math.random() < 0.5 ? Math.atan2(w.x - l.x, w.z - l.z) : w.gier + zufall(-1.6, 1.6); w.vx = -Math.sin(w.gier) * 1.6; w.vz = -Math.cos(w.gier) * 1.6; w.uhr = zufall(0.4, 1.6); }
  }
  // Reiher: steht reglos im seichten Wasser, schreitet langsam, stößt nach Fischen, fliegt vor dem Spieler auf
  reiherSchritt(w, d, dt, welt, sp, weit) {
    const u = this.um, wo = (x, z) => { const y = this.seicht(welt, x, z); if (y > 0 || w.art !== STORCH) return y; const q = this.bodenNah(welt, x, Math.floor(w.y), z, false); return q > 0 && D.WEIDE[this.belag] ? q : -1; }; w.phase += dt * (w.fliegt ? 9 : 0); w.denk -= dt; if (w.klopft > 0) w.klopft -= dt;
    const suche = (r0, r1, weg) => {
      for (let i = 0; i < 70; i++) { const a = weg === null ? Math.random() * PI2 : weg + (Math.random() - 0.5) * 2.2, r = zufall(r0, r1), x = Math.floor(w.x + Math.cos(a) * r), z = Math.floor(w.z + Math.sin(a) * r); const y = wo(x, z); if (y < 0) continue; w.zx = x + 0.5; w.zy = y; w.zz = z + 0.5; return true; }
      if (weg === null) return false;
      for (let i = 0; i < 20; i++) { const a = weg + (Math.random() - 0.5) * 2, r = zufall(14, 40), x = Math.floor(w.x + Math.cos(a) * r), z = Math.floor(w.z + Math.sin(a) * r), y = this.boden(welt, x, z, false); if (y < 0) continue; w.zx = x + 0.5; w.zy = y; w.zz = z + 0.5; return true; }
      return false;
    };
    if (w.fliegt) { if (this.fluggang(w, d, dt, welt, 9, 6.5)) { w.fliegt = false; w.vx = w.vy = w.vz = 0; w.tun = STEHT; w.uhr = zufall(5, 12); } w.kopf += (0 - w.kopf) * Math.min(1, dt * 5); w.schwung = 0; return; }
    const nah = Math.hypot(sp.vx, sp.vz) > 5 ? 1.3 : 1, e = w.klein > 0 ? this.vater(w) : null;
    if (w.denk <= 0) {
      w.denk = 0.3; const m = groesse(w.klein); w.mass = m; w.b = d.b * m; w.h = d.h * m;
      if ((!sp.tot && weit < d.flucht * nah && Math.abs(sp.y - w.y) < 8) || w.tun === FLIEHT || (e && e.fliegt)) {
        if (e && e.fliegt) { w.zx = e.zx + 1; w.zy = e.zy; w.zz = e.zz; w.uhr = 14; w.fliegt = true; w.vy = 4; return; }
        if (suche(15, 48, Math.atan2(w.z - sp.z, w.x - sp.x))) { this.hebAb(w); w.uhr = 16; w.vy = 4; this.klang.ruf(w.art, w.x, w.y, w.z, 2, w.klein > 0); return; } w.tun = STEHT;
      }
      if (weit < d.scheu && w.tun !== GEHT) { let a = Math.atan2(-(sp.x - w.x), -(sp.z - w.z)) - w.gier; a -= Math.round(a / PI2) * PI2; w.schauZiel = klemme(a, -1.2, 1.2); }
    }
    if (w.tun === JAGT) {                           // zustoßen
      w.kopf += ((w.uhr > 0.55 ? 0.15 : 1.15) - w.kopf) * Math.min(1, dt * (w.uhr > 0.55 ? 6 : 26));
      if (w.uhr < 0.35 && w.beute) { const p = w.beute; w.beute = null; this.klang.bei('platsch', w.x, w.y, w.z, 0.25, 'tiere'); if (this.lebt(p, w.beuteNr)) { if (Math.random() < 0.6 && !p.bleibt) { p.da = false; w.hunger = 0; } else p.getroffen = 0; } }
    } else w.kopf += ((w.tun === SCHLAEFT ? -0.12 : 0) - w.kopf) * Math.min(1, dt * 3);
    if (w.uhr <= 0) {
      w.schauZiel = zufall(-0.8, 0.8); const p = u.nacht ? null : (w.art === STORCH && this.naechstes(w, FROSCH, 3.2)) || FISCHE.reduce((b, k) => b || this.naechstes(w, k, 3.2), null), r = Math.random();
      if (e && Math.hypot(e.x - w.x, e.z - w.z) > 4) { w.tun = GEHT; w.zx = e.x; w.zz = e.z; w.uhr = 5; }
      else if (u.nacht) { w.tun = SCHLAEFT; w.uhr = zufall(15, 30); }
      else if (p || (r < 0.22 && (w.art === STORCH || D.NASS[welt.roh(Math.floor(w.x), Math.floor(w.y + 0.3), Math.floor(w.z))]))) { w.tun = JAGT; w.uhr = 1; w.beute = p; if (p) { w.beuteNr = p.nr; w.ziel = Math.atan2(-(p.x - w.x), -(p.z - w.z)); } w.schauZiel = 0; }
      else if (r < 0.62 && suche(1.5, 6, null)) { w.tun = GEHT; w.uhr = 9; w.schauZiel = 0; }
      else if (r < 0.7 && suche(10, 40, null)) { this.hebAb(w); w.uhr = 14; return; }
      else { w.tun = STEHT; w.uhr = zufall(6, 18); }
    }
    let tempo = 0;
    if (w.tun === GEHT) { const ax = w.zx - w.x, az = w.zz - w.z; if (Math.hypot(ax, az) < 0.5 || w.uhr < 0.2 || !this.lenke(w, d, welt, Math.atan2(-ax, -az), false)) { w.tun = STEHT; w.uhr = zufall(5, 14); } else tempo = 0.75; }
    let dreh = w.ziel - w.gier; dreh -= Math.round(dreh / PI2) * PI2; w.gier += dreh * Math.min(1, dt * 3); const z = Math.min(1, dt * 7);
    if (tempo > 0 && w.stoss && w.amBoden) w.vy = 8; w.vx += (-Math.sin(w.gier) * tempo - w.vx) * z; w.vz += (-Math.cos(w.gier) * tempo - w.vz) * z; w.vy = Math.max(-8, w.vy - 22 * dt); bewege(welt, w, dt);
    if (D.NASS[welt.roh(Math.floor(w.x), Math.floor(w.y + w.h * 0.7), Math.floor(w.z))]) { w.tun = FLIEHT; w.vy = 3; }   // zu tief geraten
    const v = Math.hypot(w.vx, w.vz); w.phase += v * dt * 4.5; w.schwung += (Math.min(1, v / 0.8) - w.schwung) * Math.min(1, dt * 6);
    w.ruf -= dt; if (w.ruf <= 0) { w.ruf = 50 + Math.random() * 70; if (weit < 34 && !u.nacht) this.klang.ruf(w.art, w.x, w.y, w.z, 0, w.klein > 0); }
  }

  // Steinadler: kreist im Aufwind über seinem Revier, rastet auf Felsen, stößt auf Murmeltiere und Hasen herab
  adlerSchritt(w, d, dt, welt, sp, weit) {
    const u = this.um, ruhe = u.nacht || u.regen; w.denk -= dt; if (w.steigt > 0) w.steigt -= dt; w.phase += dt * (w.fliegt ? (w.steigt > 0 ? 9 : 1.1) : 3);
    if (w.denk <= 0) { w.denk = 0.5; w.mass = groesse(w.klein); w.b = d.b * w.mass; w.h = d.h * w.mass; if (w.fliegt && this.gen !== null) { this.gen.spalte(Math.floor(w.x), Math.floor(w.z)); w.zy = Math.min(247, Math.max(this.gen.h + 15, w.hy + 13)); } }
    if (!w.fliegt) {
      const scheuch = !sp.tot && weit < d.flucht && Math.abs(sp.y - w.y) < 14; w.vx *= 0.8; w.vz *= 0.8; w.vy = Math.max(-20, w.vy - 22 * dt); bewege(welt, w, dt); w.kopf += ((w.tun === FRISST ? 0.8 + Math.sin(w.phase * 2) * 0.3 : 0) - w.kopf) * Math.min(1, dt * 6);
      if (scheuch || (w.uhr <= 0 && !ruhe)) { w.fliegt = true; w.tun = KREIST; w.uhr = zufall(35, 90); w.vy = 5; w.steigt = 4; w.schauZiel = 0; w.kopf = 0; if (scheuch && weit < 40) this.klang.ruf(w.art, w.x, w.y, w.z, 0, w.klein > 0); return; }
      if (w.uhr <= 0) { w.uhr = zufall(8, 20); w.tun = ruhe ? SCHLAEFT : WACHT; } w.pause -= dt; if (w.pause <= 0) { w.pause = zufall(1, 3); w.schauZiel = zufall(-1.3, 1.3); } return;
    }
    let tx = 0, ty = 0, tz = 0, v = 6.8;
    if (w.tun === JAGT) {
      const p = w.beute; if (!this.lebt(p, w.beuteNr) || p.weg || w.uhr <= 0) { w.tun = KREIST; w.uhr = zufall(25, 60); w.steigt = 5; w.hunger = 0.2; return; }
      tx = p.x; ty = p.y + 0.3; tz = p.z; v = 14; if (Math.hypot(tx - w.x, ty - w.y, tz - w.z) < 1.2) { if (Math.random() < 0.5) { p.tot = 0.001; w.fliegt = false; w.tun = FRISST; w.uhr = zufall(8, 14); w.hunger = -1; this.klang.ruf(p.art, p.x, p.y, p.z, 1); } else { w.uhr = 0; } return; }
    } else if (w.tun === GEHT) {
      if (this.fluggang(w, d, dt, welt, 2, 7)) { w.fliegt = false; w.tun = WACHT; w.uhr = zufall(18, 45); w.vx = w.vy = w.vz = 0; } else if (!w.fliegt) { w.fliegt = true; w.tun = KREIST; w.uhr = 20; } return;
    } else {
      const a = Math.atan2(w.z - w.hz, w.x - w.hx) + 0.42 * w.seite, r = 17 + Math.sin(w.phase * 0.11) * 5; tx = w.hx + Math.cos(a) * r; tz = w.hz + Math.sin(a) * r; ty = w.zy + Math.sin(w.phase * 0.17) * 3; if (ty > w.y + 4) w.steigt = Math.max(w.steigt, 1);
      if (w.uhr <= 0 || ruhe) {
        w.uhr = zufall(20, 50); const p = !ruhe && w.hunger > 0.5 ? this.naechstes(w, MURMELTIER, 44, a => !a.bleibt) || this.naechstes(w, HASE, 44, a => !a.bleibt) : null;
        if (p) { w.tun = JAGT; w.uhr = 7; w.beute = p; w.beuteNr = p.nr; }
        else if (ruhe || Math.random() < 0.6) for (let i = 0; i < 12; i++) { const b = Math.random() * PI2, q = Math.random() * 20, x = Math.floor(w.hx + Math.cos(b) * q), z = Math.floor(w.hz + Math.sin(b) * q), y = this.gipfel(welt, x, z); if (y < 0) continue; w.tun = GEHT; w.uhr = 14; w.stamm = -1; w.zx = x + 0.5; w.zy = y; w.zz = z + 0.5; break; }
        else if (weit < 60) this.klang.ruf(w.art, w.x, w.y, w.z, 0, w.klein > 0); if (w.tun === GEHT) return;
      }
    }
    const dx = tx - w.x, dy = ty - w.y, dz = tz - w.z, l = Math.hypot(dx, dy, dz) || 1, z = Math.min(1, dt * (w.tun === JAGT ? 3 : 1.4)); w.vx += (dx / l * v - w.vx) * z; w.vy += (klemme(dy, -v, w.steigt > 0 ? 3.4 : 1.2) * (w.tun === JAGT ? v / l : 1) - w.vy) * z; w.vz += (dz / l * v - w.vz) * z; if (w.stoss) { w.vy = 5; w.steigt = 2; }
    let g = Math.atan2(-w.vx, -w.vz) - w.gier; g -= Math.round(g / PI2) * PI2; w.gier += g * Math.min(1, dt * 5); w.nick += (klemme(w.vy * 0.09, -0.9, 0.4) - w.nick) * Math.min(1, dt * 4); bewege(welt, w, dt);
  }

  // --- Fische ziehen im Schwarm, der Hecht lauert allein ---
  fischSchritt(w, d, dt, welt, sp, weit) {
    const drin = (x, y, z) => nassBei(welt, x, y + w.h / 2, z);
    if (!drin(w.x, w.y, w.z)) {                     // an Land: zappelt und stirbt bald
      w.phase += dt * 30; w.leben -= dt * 0.7; if (w.leben <= 0) { w.tot = 0.001; return; }
      if (w.amBoden && Math.random() < dt * 4) { w.vy = 3.4; w.vx = (Math.random() - 0.5) * 3; w.vz = (Math.random() - 0.5) * 3; }
      w.vy -= 20 * dt; if (w.amBoden) { w.vx *= 0.8; w.vz *= 0.8; } bewege(welt, w, dt); return;
    }
    if (w.angriff > 0) w.angriff -= dt; w.denk -= dt;   // angriff: Restzeit der Flucht oder des Vorstoßes
    if (w.uhr <= 0) {
      w.uhr = zufall(1.4, 4.5); w.steigt = (Math.random() - 0.5) * 0.8; const l = this.leiter(w) || (w.klein > 0 ? this.vater(w) : null), q = l ? Math.hypot(l.x - w.x, l.z - w.z) : 0;
      if (l && q > 1.6) { w.ziel = Math.atan2(-(l.x - w.x), -(l.z - w.z)); w.geht = 1; w.steigt = klemme(l.y - w.y, -0.5, 0.5); w.uhr = zufall(0.6, 1.4); }
      else if (l) { w.ziel = l.ziel + zufall(-0.3, 0.3); w.geht = l.geht; }
      else { w.geht = Math.random() < (w.art === HECHT ? 0.35 : 0.85) ? 1 : 0; w.ziel = w.gier + (Math.random() - 0.5) * 2.4; }
    }
    if (w.denk <= 0) {
      w.denk = 0.25; w.mass = groesse(w.klein); w.b = d.b * w.mass; w.h = d.h * w.mass; let fx = 0, fz = 0, flieht = weit < 2.6 && Math.abs(sp.y - w.y) < 3; if (flieht) { fx = sp.x; fz = sp.z; }
      for (let i = 0; i < MAX && !flieht; i++) { const a = this.liste[i]; if (!a.da || a === w || a.tot > 0) continue; if ((a.art === OTTER && Math.hypot(a.x - w.x, a.z - w.z) < 3.6) || (a.art === HECHT && w.art !== HECHT && a.angriff > 0 && Math.hypot(a.x - w.x, a.y - w.y, a.z - w.z) < 2.6)) { flieht = true; fx = a.x; fz = a.z; } }
      if (flieht && w.angriff <= 0) { w.angriff = 1.1; w.ziel = Math.atan2(fx - w.x, fz - w.z) + (Math.random() - 0.5); w.uhr = 1.4; w.geht = 1; }
      else if (w.art === HECHT && w.klein <= 0 && w.angriff <= 0 && Math.random() < 0.02) { const p = this.naechstes(w, FORELLE, 6); if (p) { w.angriff = 0.9; w.ziel = Math.atan2(-(p.x - w.x), -(p.z - w.z)); w.uhr = 1.2; w.geht = 1; } }
    }
    let vx = -Math.sin(w.gier), vz = -Math.cos(w.gier); const vor = w.b + 0.55;
    if (!drin(w.x + vx * vor, w.y, w.z + vz * vor)) { w.ziel = w.gier + (drin(w.x + vz * vor, w.y, w.z - vx * vor) ? 1.3 : drin(w.x - vz * vor, w.y, w.z + vx * vor) ? -1.3 : 3); w.geht = 1; w.uhr = Math.max(w.uhr, 0.8); }
    if (!drin(w.x, w.y + w.h / 2 + 0.3, w.z)) w.steigt = -0.35; else if (!drin(w.x, w.y - w.h / 2 - 0.2, w.z)) w.steigt = 0.35;
    let dreh = w.ziel - w.gier; dreh -= Math.round(dreh / PI2) * PI2; w.gier += dreh * Math.min(1, dt * 4); vx = -Math.sin(w.gier); vz = -Math.cos(w.gier);
    const v = d.tempo * (w.angriff > 0 ? 2.2 : w.geht ? 0.7 : 0.08), z = Math.min(1, dt * 3), x0 = w.x, y0 = w.y, z0 = w.z;
    w.vx += (vx * v - w.vx) * z; w.vz += (vz * v - w.vz) * z; w.vy += (w.steigt * (0.3 + v * 0.4) - w.vy) * z; bewege(welt, w, dt);
    if (!drin(w.x, w.y, w.z)) { w.x = x0; w.y = y0; w.z = z0; w.vx = w.vy = w.vz = 0; w.ziel = w.gier + 2.5; w.steigt = -0.2; }
    w.phase += dt * (3 + v * 7);
  }

  // --- Bienen fliegen von Blüte zu Blüte und zurück in ihren Stock ---
  bieneSchritt(w, d, dt, welt, weit) {
    const u = this.um, heim = u.nacht || u.regen; if (d.falter && heim) { if (!w.bleibt && weit > 9) { w.da = false; return; } w.vx = w.vz = 0; w.vy = -1.5; bewege(welt, w, dt); return; } w.fliegt = !w.amBoden; w.phase += dt * 60; w.denk -= dt; w.kopf = 0;
    if (w.stock && w.denk <= 0) { w.denk = 1; if (welt.block(w.stock[0], w.stock[1], w.stock[2]) !== D.BIENENSTOCK) w.stock = null; w.mass = groesse(w.klein); w.b = d.b * w.mass; w.h = d.h * w.mass; }
    if (w.weg) { w.vx = w.vy = w.vz = 0; if (!w.stock || (w.uhr <= 0 && !heim)) { w.weg = false; w.tun = STEHT; w.uhr = 0; w.bluete = 0; } else if (heim && w.uhr <= -8 && !w.bleibt) w.da = false; return; }   // drinnen
    if (w.uhr <= 0 || (heim && w.stock && w.tun !== VERSTECKT)) {
      if (w.stock && (heim || w.bluete >= 3)) { w.tun = VERSTECKT; w.uhr = 25; const s = w.stock; let k = 0, q = 1e9; for (let i = 0; i < 4; i++) { const r = Math.hypot(s[0] + RX[i] - w.x, s[2] + RZ[i] - w.z); if (r < q && !D.FEST[welt.roh(s[0] + RX[i], s[1], s[2] + RZ[i])]) { q = r; k = i; } } w.zx = s[0] + 0.5 + RX[k] * 0.62; w.zy = s[1] + 0.35; w.zz = s[2] + 0.5 + RZ[k] * 0.62; }
      else if (this.sucheBluete(w, welt)) { w.tun = GEHT; w.uhr = 14; }
      else { w.tun = SPIELT; w.uhr = zufall(1.5, 4); const m = w.stock || [w.x, w.y, w.z], a = Math.random() * PI2, r = zufall(1, 6); w.zx = m[0] + Math.cos(a) * r; w.zy = klemme(w.y + zufall(-1.5, 1), m[1] - 5, m[1] + 3); w.zz = m[2] + Math.sin(a) * r; }
    }
    const dx = w.zx - w.x, dy = w.zy - w.y, dz = w.zz - w.z, h = Math.hypot(dx, dz), l = Math.hypot(dx, dy, dz) || 1;
    if (w.tun === GEHT && l < 0.22) { w.tun = FRISST; w.uhr = zufall(3, 7); w.bluete++; }   // an der Blüte
    if (w.tun === VERSTECKT && l < 0.5) { w.weg = true; w.uhr = zufall(6, 16); return; }
    const v = w.tun === FRISST ? 0 : d.tempo * Math.min(1, 0.25 + l * 0.5), steig = h > 2.5 ? 0.9 : 0, z = Math.min(1, dt * 4), t = w.phase * 0.09, zitter = w.tun === FRISST ? 0.06 : 0.55;
    w.vx += (dx / l * v + Math.sin(t * 2.3) * zitter - w.vx) * z; w.vy += ((dy + steig) / l * v + Math.sin(t * 3.1) * zitter * (d.falter ? 2.4 : 1) - w.vy) * z; w.vz += (dz / l * v + Math.cos(t * 1.9) * zitter - w.vz) * z;
    if (w.stoss) { w.vy = 1.8; w.vx += Math.sin(t * 7) * 2 * dt * 10; w.vz += Math.cos(t * 7) * 2 * dt * 10; } if (D.NASS[welt.roh(Math.floor(w.x), Math.floor(w.y - 0.3), Math.floor(w.z))]) w.vy = 1.5;
    if (v > 0.3) { let a = Math.atan2(-w.vx, -w.vz) - w.gier; a -= Math.round(a / PI2) * PI2; w.gier += a * Math.min(1, dt * 6); } bewege(welt, w, dt);
    w.ruf -= dt; if (w.ruf <= 0) { w.ruf = 3 + Math.random() * 7; if (weit < 7 && !d.falter) this.klang.bei('ruf' + BIENE, w.x, w.y, w.z, 0.3, 'tiere', w.klein > 0 ? 1.4 : 1); }
  }
  sucheBluete(w, welt) {
    let n = 0; const R = 8, fx = Math.floor(w.x), fy = Math.floor(w.y), fz = Math.floor(w.z);
    for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
      if (!welt.bereit(fx + x, fz + z) || (Math.abs(x) + Math.abs(z) < 2 && w.bluete > 0)) continue;
      for (let y = 3; y > -10; y--) { const b = welt.roh(fx + x, fy + y, fz + z); if (!D.istBlume(b)) { if (D.FEST[b] && !D.LAUB[b]) break; continue; } if (Math.random() * ++n < 1) { w.zx = fx + x + 0.5; w.zy = fy + y + 0.62; w.zz = fz + z + 0.5; } break; }
    }
    return n > 0;
  }

  // --- Spieler ---
  ziele(ox, oy, oz, dx, dy, dz, reichweite) {       // anvisierte Kreatur suchen
    this.treffer = null; this.trefferWeit = reichweite;
    for (let i = 0; i < MAX; i++) {
      const w = this.liste[i]; if (!w.da || w.tot > 0 || w.weg) continue;
      const b = w.b + 0.12, t = strahlKasten(ox, oy, oz, dx, dy, dz, w.x - b, w.y, w.z - b, w.x + b, w.y + w.h + 0.1, w.z + b);
      if (t >= 0 && t < this.trefferWeit) { this.treffer = w; this.trefferWeit = t; }
    }
    return this.treffer;
  }
  schlage(w, schaden, dx, dz, welt) {               // true = erlegt
    if (w.tot > 0 || w.getroffen > 0.12 || w.weg) return false; const d = ARTEN[w.art];
    w.leben -= schaden; w.getroffen = 0.28; w.schreck = 14; w.satt = 0; w.haengt = false; w.vx += dx * 6; w.vz += dz * 6; w.vy = Math.max(w.vy, 4); this.klang.ruf(w.art, w.x, w.y, w.z, 1, w.klein > 0);
    if (w.leben <= 0) { w.tot = 0.001; if (w.revier) { w.revier.tot++; if (w.revier.n <= 1) { w.revier.tot = 0; w.revier.frei = this.t + 1200; } } return true; }
    const fx = w.x - dx * 3, fz = w.z - dz * 3;
    if (d.vogel) { w.tun = FLIEHT; w.uhr = 0; w.denk = 0; } else if (d.fisch) { w.angriff = 1.4; w.ziel = Math.atan2(-dx, -dz); }
    else if (d.biene) w.uhr = 0; else if (!d.boese) { w.tun = STEHT; w.ruhig = 0; if (welt) this.flieh(w, d, welt, fx, fz, true); if (w.tun === STEHT) { this.tu(w, FLIEHT, 5); w.fx = fx; w.fz = fz; } }
    return false;
  }
  imWeg(x, y, z) { for (let i = 0; i < MAX; i++) { const w = this.liste[i]; if (w.da && !w.weg && w.x + w.b > x && w.x - w.b < x + 1 && w.z + w.b > z && w.z - w.b < z + 1 && w.y + w.h > y && w.y < y + 1) return true; } return false; }

  // --- Zeichnen ---
  zeichne() {
    const g = this.grafik, k = this.knochen; let an = false;
    for (let i = 0; i < MAX; i++) {
      const w = this.liste[i]; if (!w.da || w.weg) continue;
      const x = w.x - g.kx, y = w.y - g.ky, z = w.z - g.kz, r = 1.4;
      if (g.imSchatten ? x * x + z * z > 4900 : !g.imBild(x - r, y - 0.2, z - r, x + r, y + 2.9, z + r)) continue;
      if (!an) { an = true; g.wesenBeginn(); }
      const m = w.geschoren > 0 && w.klein <= 0 ? this.geschoren : this.modelle[w.art], a = m.achsen, d = ARTEN[w.art], s = Math.max(0.01, 1 - Math.max(0, w.blass - 0.2)) / 16 * w.mass, kipp = w.tot > 0 ? Math.min(1, w.tot * 3) * 1.5 : 0, kind = 1 + (1 - w.mass) * (d.fisch || d.biene ? 0 : 0.8);
      const hang = !w.haengt ? 0 : d.baumtier ? 1.5 : 1.25, unten = w.haengt && d.baumtier && w.richt < 0 ? -1 : 1, cp = Math.cos(hang), sp = Math.sin(hang), cg = Math.cos(w.gier), sg = Math.sin(w.gier), ck = Math.cos(kipp), sk = Math.sin(kipp);
      const beinH = a[7], tief = w.liegt * beinH * 0.8 + w.sink * (d.h * 16 + 2), auf = w.auf * (d.faecher ? 0.22 : 1.15), ca = Math.cos(auf), sa = Math.sin(auf), ay = a[13], az = a[14], cn = Math.cos(w.nick), sn = Math.sin(w.nick), my = d.h * 7;
      for (let b = 0; b < 10; b++) {
        let rx = 0, rz = 0, ry = 0, dy = 0, gr = 1;
        if (d.fisch) ry = Math.sin(w.phase - (b === 6 ? 0.9 : 0)) * (b === 6 ? 0.5 : 0.09);
        else if (d.biene) { if (b >= 7) rz = (b === 7 ? -1 : 1) * (d.falter ? (w.tun === FRISST ? -1.2 + Math.sin(w.phase * 0.05) * 0.3 : -0.3 + Math.sin(w.phase * 0.7) * 1.1) : Math.sin(w.phase * 1.7) * 0.6); }
        else if (b === 1 || b === 9) { rx = w.klopft > 0 && w.haengt ? Math.sin(w.klopft * 57) * 0.5 : -w.kopf * d.neig + (d.vogel ? 0 : Math.sin(w.phase * 0.5) * 0.04 * w.schwung) - auf; ry = w.schau; dy = -w.kopf * d.senk; gr = b === 1 ? kind : w.mass < 0.85 ? 0 : kind; }
        else if (d.vogel) {
          if (b === 2 || b === 3) rx = w.fliegt ? (d.watet ? -1.5 : 1.1) : Math.sin(w.phase + (b === 2 ? 0 : Math.PI)) * 0.55 * w.schwung + w.liegt * 1.4;
          else if (b >= 7 && d.adler) { if (w.fliegt) rz = (b === 7 ? -1 : 1) * (1.52 + Math.sin(w.phase) * (w.steigt > 0 ? 0.6 : 0.07)); else gr = 0.46; }
          else if (b >= 7 && w.fliegt) rz = (b === 7 ? -1 : 1) * (1.45 + Math.sin(w.phase) * 0.85);
        } else if (b >= 2 && b <= 5) rx = (d.huepft ? (w.amBoden ? 0 : b < 4 ? 0.8 : -0.8) : Math.sin(w.phase + (d.fluegel ? (b === 2 ? 0 : Math.PI) : b === 2 || b === 5 ? 0 : Math.PI)) * 0.75 * w.schwung) * (1 - w.liegt) + w.liegt * 1.4 + (b < 4 && !d.fluegel ? w.auf * 0.5 : 0);
        else if (b === 6) rx = d.faecher ? w.auf * 1.25 : d.baumtier ? Math.sin(w.phase * 0.7) * 0.1 : d.otter ? Math.sin(w.phase * 0.6) * 0.12 : -0.25 + Math.sin(w.phase * 0.7) * 0.15 * w.schwung;
        else if (b >= 7) rz = (b === 7 ? -1 : 1) * (!w.amBoden && d.fluegel && w.vy < -1 ? 0.7 + Math.sin(w.phase * 3 + w.y * 14) * 0.6 : 0);
        const c = Math.cos(rx), n = Math.sin(rx), cz = Math.cos(rz), nz = Math.sin(rz), cy = Math.cos(ry), ny = Math.sin(ry), e = b === 9 ? 3 : b * 3, px = a[e], py = a[e + 1], pz = a[e + 2], o = b * 16;
        // lokal: L = Ry * Rx * Rz um die Achse des Knochens, dann der Rumpf (aufrichten, neigen, hängen), dann Kippen und Gieren
        const r20 = n * nz, r21 = n * cz, l00 = (cy * cz + ny * r20) * gr, l01 = (-cy * nz + ny * r21) * gr, l02 = ny * c * gr, l10 = c * nz * gr, l11 = c * cz * gr, l12 = -n * gr, l20 = (-ny * cz + cy * r20) * gr, l21 = (ny * nz + cy * r21) * gr, l22 = cy * c * gr;
        const tx = px - (l00 * px + l01 * py + l02 * pz), ty = py + dy - (l10 * px + l11 * py + l12 * pz), tz = pz - (l20 * px + l21 * py + l22 * pz), steht = b === 4 || b === 5;
        for (let q = 0; q < 4; q++) {
          let vx = q === 0 ? l00 : q === 1 ? l01 : q === 2 ? l02 : tx, vy = q === 0 ? l10 : q === 1 ? l11 : q === 2 ? l12 : ty, vz = q === 0 ? l20 : q === 1 ? l21 : q === 2 ? l22 : tz;
          if (auf !== 0 && !steht) { const p = q === 3 ? 1 : 0, u = vy - ay * p, v = vz - az * p; vy = u * ca - v * sa + ay * p; vz = u * sa + v * ca + az * p; }
          if (w.nick !== 0) { const p = q === 3 ? my : 0, u = vy - p; vy = u * cn - vz * sn + p; vz = u * sn + vz * cn; }
          if (hang !== 0) { const t = vy * cp - vz * sp; vz = vy * sp + vz * cp - (q === 3 ? d.baumtier ? d.b * 16 : 1.6 : 0); vy = t * unten; vx *= unten; }   // am Stamm: Kopf nach oben oder unten
          if (q === 3) vy -= tief;
          const wx = vx * ck - vy * sk, wy = vx * sk + vy * ck;
          k[o + q * 4] = (wx * cg + vz * sg) * s; k[o + q * 4 + 1] = wy * s; k[o + q * 4 + 2] = (-wx * sg + vz * cg) * s; k[o + q * 4 + 3] = 0;
        }
        k[o + 12] += x; k[o + 13] += y; k[o + 14] += z; k[o + 15] = 1;
      }
      g.wesen(m, k, w.hell >> 4, w.hell & 15, w.getroffen > 0, d.falter ? FALTERTON[w.nr % 5] : w.mass < 0.85 ? d.kindTon : null);
    }
  }
}
// Größe eines Jungtiers: erst halb so groß, im letzten Drittel wächst es zur vollen Größe heran
function groesse(klein) { return klein <= 0 ? 1 : 0.5 + 0.5 * Math.max(0, 1 - klein / (KINDZEIT / 3)); }
