// Blöcke, Gegenstände, Rezepte. Einzige Quelle für alles, was es im Spiel gibt.

export const CH = 128;            // Chunkhöhe
export const MEER = 46;           // oberste Wasserschicht
export const STAPEL = 99;

export const LUFT = 0, GRAS = 1, ERDE = 2, STEIN = 3, SAND = 4, KIES = 5, LEHM = 6, SCHNEE = 7, EIS = 8,
  WASSER = 9, KERNFELS = 10, EICHENSTAMM = 11, EICHENLAUB = 12, EICHENBRETTER = 13, BIRKENSTAMM = 14,
  BIRKENLAUB = 15, BIRKENBRETTER = 16, TANNENSTAMM = 17, TANNENNADELN = 18, TANNENBRETTER = 19,
  KOHLEERZ = 20, KUPFERERZ = 21, EISENERZ = 22, GOLDERZ = 23, KRISTALLERZ = 24, BRUCHSTEIN = 25,
  STEINZIEGEL = 26, LEHMZIEGEL = 27, SANDSTEIN = 28, GLAS = 29, KUPFERBLOCK = 30, EISENBLOCK = 31,
  GOLDBLOCK = 32, WERKBANK = 33, OFEN = 34, TRUHE = 35, FACKEL = 36,
  GRANIT = 37, DIORIT = 38, ANDESIT = 39, TIEFENSCHIEFER = 40, TUFFSTEIN = 41, KALZIT = 42, BASALT = 43, MOOSBLOCK = 44,
  PODSOL = 45, GROBE_ERDE = 46, SCHLAMM = 47, PACKEIS = 48, KUERBIS = 49, MELONE = 50, PILZ_BRAUN = 51, PILZ_ROT = 52,
  BETT = 53, BETT_KOPF = 54;     // ein Bett belegt zwei Felder: Fußteil und Kopfteil; das Kopfteil gibt es nicht einzeln
export const MOOS_BRUCHSTEIN = 55, MOOSTEPPICH = 56, LIANE = 57, GRAS_NIEDRIG = 58, GRAS_HOCH = 59, SEEGRAS_NIEDRIG = 60, SEEGRAS_HOCH = 61, SEEROSE = 62, FLUSSKIESEL = 63;
// Ab hier Nummern über 128: Bytes, deren Zusatzbits kein anderer Block braucht (siehe ART)
export const DUNKLER_SAND = 129, ALGENSTEIN = 130, TORF = 131;

export const STOCK = 64, KOHLE = 65, KUPFERBARREN = 66, EISENBARREN = 67, GOLDBARREN = 68,
  FLEISCH_ROH = 69, FLEISCH_GEBRATEN = 70, WOLLE = 71, WERKZEUG_AB = 80, EI_AB = 96;

// Werkzeugarten
export const HACKE = 0, AXT = 1, SCHAUFEL = 2, SCHWERT = 3;

// Texturschichten; Reihenfolge = Schicht im Texture-Array
export const KACHELN = ['gras_oben', 'gras_seite', 'erde', 'stein', 'sand', 'kies', 'lehm', 'schnee', 'eis',
  'wasser', 'kernfels', 'eiche_rinde', 'eiche_schnitt', 'eiche_laub', 'eiche_bretter', 'birke_rinde', 'birke_schnitt',
  'birke_laub', 'birke_bretter', 'tanne_rinde', 'tanne_schnitt', 'tanne_nadeln', 'tanne_bretter', 'kohleerz', 'kupfererz',
  'eisenerz', 'golderz', 'kristallerz', 'bruchstein', 'steinziegel', 'lehmziegel', 'sandstein', 'sandstein_oben', 'glas',
  'kupferblock', 'eisenblock', 'goldblock', 'werkbank_oben', 'werkbank_seite', 'ofen_vorn', 'ofen_seite', 'ofen_oben',
  'truhe_vorn', 'truhe_seite', 'truhe_oben', 'fackel', 'riss0', 'riss1', 'riss2', 'riss3', 'riss4', 'riss5',
  'granit', 'diorit', 'andesit', 'tiefenschiefer', 'tuffstein', 'kalzit', 'basalt_oben', 'basalt_seite', 'moos', 'podsol_oben',
  'podsol_seite', 'grobe_erde', 'schlamm', 'packeis', 'kuerbis_oben', 'kuerbis_seite', 'melone_oben', 'melone_seite',
  'pilz_braun', 'pilz_rot', 'pilz_unten', 'pilz_stiel',
  'bett_fuss0', 'bett_fuss1', 'bett_fuss2', 'bett_fuss3', 'bett_kopf0', 'bett_kopf1', 'bett_kopf2', 'bett_kopf3', 'bett_seite_fuss', 'bett_seite_kopf', 'bett_ende',
  'moos_bruchstein', 'liane', 'gras_niedrig', 'gras_hoch_unten', 'gras_hoch_oben', 'seegras_niedrig', 'seegras_hoch_unten', 'seegras_hoch_oben', 'seerose',
  'flusskiesel', 'dunkler_sand', 'algenstein', 'torf', 'riss6', 'riss7', 'riss8', 'riss9'];
const K = {};
KACHELN.forEach((n, i) => { K[n] = i; });
export const KACHEL = K;
export const RISSE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => K['riss' + i]);

// name, Kacheln [oben, unten, Seite, (vorn)], härte (s mit Hand), Werkzeugart (-1 egal), Mindeststufe (0 = Hand), Klang, Beute
const def = [];
function block(id, name, k, haerte, art, stufe, klang, beute) {
  def[id] = { id, name, k: k.map(n => K[n]), haerte, art, stufe, klang, beute: beute === undefined ? id : beute };
}
const a = n => [n, n, n];
block(GRAS, 'Gras', ['gras_oben', 'erde', 'gras_seite'], 0.9, SCHAUFEL, 0, 'gras', ERDE);
block(ERDE, 'Erde', a('erde'), 0.8, SCHAUFEL, 0, 'erde');
block(STEIN, 'Stein', a('stein'), 6, HACKE, 1, 'stein', BRUCHSTEIN);
block(SAND, 'Sand', a('sand'), 0.8, SCHAUFEL, 0, 'sand');
block(KIES, 'Kies', a('kies'), 0.9, SCHAUFEL, 0, 'kies');
block(LEHM, 'Lehm', a('lehm'), 0.9, SCHAUFEL, 0, 'schlamm');
block(SCHNEE, 'Schnee', a('schnee'), 0.6, SCHAUFEL, 0, 'schnee');
block(EIS, 'Eis', a('eis'), 0.9, HACKE, 0, 'eis');
block(WASSER, 'Wasser', a('wasser'), Infinity, -1, 0, 'wasser');
block(KERNFELS, 'Kernfels', a('kernfels'), Infinity, -1, 0, 'stein');
block(EICHENSTAMM, 'Eichenstamm', ['eiche_schnitt', 'eiche_schnitt', 'eiche_rinde'], 2.8, AXT, 0, 'holz');
block(EICHENLAUB, 'Eichenlaub', a('eiche_laub'), 0.35, -1, 0, 'laub');
block(EICHENBRETTER, 'Eichenbretter', a('eiche_bretter'), 2.4, AXT, 0, 'holz');
block(BIRKENSTAMM, 'Birkenstamm', ['birke_schnitt', 'birke_schnitt', 'birke_rinde'], 2.8, AXT, 0, 'holz');
block(BIRKENLAUB, 'Birkenlaub', a('birke_laub'), 0.35, -1, 0, 'laub');
block(BIRKENBRETTER, 'Birkenbretter', a('birke_bretter'), 2.4, AXT, 0, 'holz');
block(TANNENSTAMM, 'Tannenstamm', ['tanne_schnitt', 'tanne_schnitt', 'tanne_rinde'], 2.8, AXT, 0, 'holz');
block(TANNENNADELN, 'Tannennadeln', a('tanne_nadeln'), 0.35, -1, 0, 'laub');
block(TANNENBRETTER, 'Tannenbretter', a('tanne_bretter'), 2.4, AXT, 0, 'holz');
block(KOHLEERZ, 'Kohleerz', a('kohleerz'), 8, HACKE, 1, 'erz', KOHLE);
block(KUPFERERZ, 'Kupfererz', a('kupfererz'), 8, HACKE, 2, 'erz');
block(EISENERZ, 'Eisenerz', a('eisenerz'), 8, HACKE, 2, 'erz');
block(GOLDERZ, 'Golderz', a('golderz'), 9, HACKE, 3, 'erz');
block(KRISTALLERZ, 'Kristallerz', a('kristallerz'), 10, HACKE, 3, 'glas');
block(BRUCHSTEIN, 'Bruchstein', a('bruchstein'), 6.5, HACKE, 1, 'stein');
block(STEINZIEGEL, 'Steinziegel', a('steinziegel'), 6.5, HACKE, 1, 'ziegel');
block(LEHMZIEGEL, 'Lehmziegel', a('lehmziegel'), 6.5, HACKE, 1, 'ziegel');
block(SANDSTEIN, 'Sandstein', ['sandstein_oben', 'sandstein_oben', 'sandstein'], 4, HACKE, 1, 'stein');
block(GLAS, 'Glas', a('glas'), 0.5, -1, 0, 'glas');
block(KUPFERBLOCK, 'Kupferblock', a('kupferblock'), 9, HACKE, 2, 'metall');
block(EISENBLOCK, 'Eisenblock', a('eisenblock'), 10, HACKE, 2, 'metall');
block(GOLDBLOCK, 'Goldblock', a('goldblock'), 9, HACKE, 3, 'metall');
block(WERKBANK, 'Werkbank', ['werkbank_oben', 'eiche_bretter', 'werkbank_seite'], 2.6, AXT, 0, 'holz');
block(OFEN, 'Ofen', ['ofen_oben', 'ofen_oben', 'ofen_seite', 'ofen_vorn'], 6.5, HACKE, 1, 'stein');
block(TRUHE, 'Truhe', ['truhe_oben', 'truhe_oben', 'truhe_seite', 'truhe_vorn'], 2.6, AXT, 0, 'holz');
block(FACKEL, 'Fackel', a('fackel'), 0.1, -1, 0, 'holz');
block(GRANIT, 'Granit', a('granit'), 6, HACKE, 1, 'stein');
block(DIORIT, 'Diorit', a('diorit'), 6, HACKE, 1, 'stein');
block(ANDESIT, 'Andesit', a('andesit'), 6, HACKE, 1, 'stein');
block(TIEFENSCHIEFER, 'Tiefenschiefer', a('tiefenschiefer'), 8, HACKE, 1, 'schiefer');
block(TUFFSTEIN, 'Tuffstein', a('tuffstein'), 5, HACKE, 1, 'stein');
block(KALZIT, 'Kalzit', a('kalzit'), 4, HACKE, 1, 'stein');
block(BASALT, 'Basalt', ['basalt_oben', 'basalt_oben', 'basalt_seite'], 6, HACKE, 1, 'schiefer');
block(MOOSBLOCK, 'Moosblock', a('moos'), 0.5, SCHAUFEL, 0, 'moos');
block(PODSOL, 'Podsol', ['podsol_oben', 'erde', 'podsol_seite'], 0.9, SCHAUFEL, 0, 'erde', ERDE);
block(GROBE_ERDE, 'Grobe Erde', a('grobe_erde'), 0.8, SCHAUFEL, 0, 'erde');
block(SCHLAMM, 'Schlamm', a('schlamm'), 0.8, SCHAUFEL, 0, 'schlamm');
block(PACKEIS, 'Packeis', a('packeis'), 1, HACKE, 0, 'eis');
block(KUERBIS, 'Kürbis', ['kuerbis_oben', 'kuerbis_oben', 'kuerbis_seite'], 1.6, AXT, 0, 'kuerbis');
block(MELONE, 'Melone', ['melone_oben', 'melone_oben', 'melone_seite'], 1.6, AXT, 0, 'kuerbis');
block(PILZ_BRAUN, 'Brauner Pilzblock', ['pilz_braun', 'pilz_unten', 'pilz_braun'], 0.6, AXT, 0, 'pilz');
block(PILZ_ROT, 'Roter Pilzblock', ['pilz_rot', 'pilz_unten', 'pilz_rot'], 0.6, AXT, 0, 'pilz');
block(BETT, 'Bett', ['bett_fuss0', 'eiche_bretter', 'bett_seite_fuss'], 0.8, AXT, 0, 'holz');
block(BETT_KOPF, 'Bett', ['bett_kopf0', 'eiche_bretter', 'bett_seite_kopf'], 0.8, AXT, 0, 'holz', BETT);
block(MOOS_BRUCHSTEIN, 'Bemooster Bruchstein', a('moos_bruchstein'), 6.5, HACKE, 1, 'stein');
block(MOOSTEPPICH, 'Moosteppich', a('moos'), 0.15, -1, 0, 'moos');
block(LIANE, 'Liane', a('liane'), 0.25, AXT, 0, 'pflanze');
block(GRAS_NIEDRIG, 'Niedriges Gras', a('gras_niedrig'), 0.05, -1, 0, 'pflanze');
block(GRAS_HOCH, 'Hohes Gras', ['gras_hoch_oben', 'gras_hoch_oben', 'gras_hoch_unten'], 0.05, -1, 0, 'pflanze');
block(SEEGRAS_NIEDRIG, 'Niedriges Seegras', a('seegras_niedrig'), 0.05, -1, 0, 'pflanze');
block(SEEGRAS_HOCH, 'Hohes Seegras', ['seegras_hoch_oben', 'seegras_hoch_oben', 'seegras_hoch_unten'], 0.05, -1, 0, 'pflanze');
block(SEEROSE, 'Seerose', a('seerose'), 0.05, -1, 0, 'pflanze');
block(FLUSSKIESEL, 'Flusskiesel', a('flusskiesel'), 0.9, SCHAUFEL, 0, 'kies');
block(DUNKLER_SAND, 'Dunkler Sand', a('dunkler_sand'), 0.8, SCHAUFEL, 0, 'sand');
block(ALGENSTEIN, 'Algenstein', a('algenstein'), 6, HACKE, 1, 'stein');
block(TORF, 'Torf', a('torf'), 0.8, SCHAUFEL, 0, 'schlamm');
export const BLOECKE = def;

// Bits 6/7 eines Blockbytes tragen einen Zusatz: die Richtung (Ofen, Truhe, Bett, Liane), den Zustand "Stiel" (Pilzblöcke)
// oder "obere Hälfte" (hohe Gräser). Alle übrigen Bytes ab 64 sind frei für eigene Blocknummern.
// ART: Byte -> Blocknummer; diese und alle folgenden Tabellen sind 256 lang.
export const STIEL = 64, OBEN = 64;
export const ART = new Uint8Array(256); for (let i = 0; i < 256; i++) ART[i] = i >= 64 && def[i] ? i : i & 63;
const tab = f => { const t = new Uint8Array(256); for (let i = 0; i < 256; i++) t[i] = f(ART[i]) ? 1 : 0; return t; };
// Form: 0 ganzer Würfel, sonst eigene Gestalt
export const F_FACKEL = 1, F_BETT = 2, F_KREUZ = 3, F_LIANE = 4, F_SEEROSE = 5, F_TEPPICH = 6;
const formVon = b => b === FACKEL ? F_FACKEL : b === BETT || b === BETT_KOPF ? F_BETT : b >= GRAS_NIEDRIG && b <= SEEGRAS_HOCH ? F_KREUZ : b === LIANE ? F_LIANE : b === SEEROSE ? F_SEEROSE : b === MOOSTEPPICH ? F_TEPPICH : 0;
export const FORM = new Uint8Array(256); for (let i = 0; i < 256; i++) FORM[i] = formVon(ART[i]);
export const istBett = b => FORM[b] === F_BETT;
// Wasser und alles, was im Wasser steht
export const NASS = tab(b => b === WASSER || b === SEEGRAS_NIEDRIG || b === SEEGRAS_HOCH);
export const HOCH = tab(b => b === GRAS_HOCH || b === SEEGRAS_HOCH);
// Landgräser weichen, wenn man an ihre Stelle baut
export const WEICHT = tab(b => b === GRAS_NIEDRIG || b === GRAS_HOCH);
export const FEST = tab(b => def[b] && b !== WASSER && (formVon(b) === 0 || formVon(b) === F_BETT));
export const BETTHOEHE = 9 / 16;
export const HOEHE = new Float32Array(256); for (let i = 0; i < 256; i++) HOEHE[i] = istBett(i) ? BETTHOEHE : 1;
// gibt Fackeln, Lianen und Pflanzen Halt
export const HALT = tab(b => FEST[b] && formVon(b) === 0);
// verdeckt die Fläche des Nachbarblocks vollständig
export const DECKEND = tab(b => HALT[b] && b !== GLAS);
// Lichtdämpfung: 0 frei, 1 etwas, 255 lichtdicht
export const DAEMPFUNG = new Uint8Array(256);
for (let i = 0; i < 256; i++) { const b = ART[i]; DAEMPFUNG[i] = b === EICHENLAUB || b === BIRKENLAUB || b === TANNENNADELN || NASS[b] ? 1 : DECKEND[i] ? 255 : 0; }
// Gestein, in dem Erzadern und andere Gesteine liegen können
export const GESTEIN = tab(b => b === STEIN || (b >= GRANIT && b <= BASALT));
// Boden, auf dem Kreaturen erscheinen
export const BODEN = tab(b => (b >= GRAS && b <= KIES) || b === SCHNEE || b === EIS || b === PACKEIS || (b >= GRANIT && b <= SCHLAMM) || b === MOOS_BRUCHSTEIN || b === FLUSSKIESEL || b >= DUNKLER_SAND);
// Boden, auf dem Landgräser stehen
export const ERDIG = tab(b => b === GRAS || b === ERDE || b === MOOSBLOCK || b === PODSOL || b === GROBE_ERDE || b === SCHLAMM || b === TORF);
export const FACKEL_LICHT = 14;

// Werkzeuge: Stufe 1 Holz, 2 Stein, 3 Eisen, 4 Kristall
export const STUFEN = [null,
  { name: 'Holz', tempo: 3, schaden: 1 },
  { name: 'Stein', tempo: 5, schaden: 2 },
  { name: 'Eisen', tempo: 7.5, schaden: 3 },
  { name: 'Kristall', tempo: 11, schaden: 4 }];
const ARTNAMEN = ['spitzhacke', 'axt', 'schaufel', 'schwert'];

export const DINGE = [];
for (const b of def) if (b && b.id !== BETT_KOPF) DINGE[b.id] = { id: b.id, name: b.name, stapel: STAPEL };
const ding = (id, name, mehr) => { DINGE[id] = Object.assign({ id, name, stapel: STAPEL }, mehr); };
ding(STOCK, 'Stock');
ding(KOHLE, 'Kohle');
ding(KUPFERBARREN, 'Kupferbarren');
ding(EISENBARREN, 'Eisenbarren');
ding(GOLDBARREN, 'Goldbarren');
ding(FLEISCH_ROH, 'Rohes Fleisch', { nahrung: 3 });
ding(FLEISCH_GEBRATEN, 'Gebratenes Fleisch', { nahrung: 8 });
ding(WOLLE, 'Wolle');
export const werkzeug = (stufe, art) => WERKZEUG_AB + (stufe - 1) * 4 + art;
for (let s = 1; s <= 4; s++) for (let art = 0; art < 4; art++) {
  ding(werkzeug(s, art), STUFEN[s].name + ARTNAMEN[art], { stapel: 1, werkzeug: { stufe: s, art } });
}

// Spawn-Eier; Reihenfolge wie ARTEN in kreaturen.js
export const TIERNAMEN = ['Hirsch', 'Hase', 'Wildschwein', 'Schaf', 'Kuh', 'Huhn', 'Fuchs', 'Dachs', 'Ente', 'Wolf', 'Bär', 'Specht', 'Spatz', 'Meise', 'Forelle', 'Lachs', 'Hecht', 'Karpfen'];
TIERNAMEN.forEach((n, i) => ding(EI_AB + i, 'Spawn-Ei ' + n, { ei: i }));
// Reihenfolge der Auswahl im Kreativmodus: erst alle Blöcke, dann die Gegenstände
export const REIHE = DINGE.filter(Boolean).sort((a, b) => (BLOECKE[a.id] ? 0 : 1) - (BLOECKE[b.id] ? 0 : 1) || a.id - b.id);

// Rezepte. bank = Werkbank nötig. Zutat: [Ding oder Liste gleichwertiger Dinge, Anzahl]
const BRETTER = [EICHENBRETTER, BIRKENBRETTER, TANNENBRETTER];
const BRETTER_NAME = 'Bretter';
export const REZEPTE = [];
const rezept = (id, anzahl, bank, ...zutaten) => REZEPTE.push({ id, anzahl, bank, zutaten: zutaten.map(([w, n]) => ({
  was: Array.isArray(w) ? w : [w], n, name: Array.isArray(w) ? BRETTER_NAME : DINGE[w].name })) });
rezept(EICHENBRETTER, 4, false, [EICHENSTAMM, 1]);
rezept(BIRKENBRETTER, 4, false, [BIRKENSTAMM, 1]);
rezept(TANNENBRETTER, 4, false, [TANNENSTAMM, 1]);
rezept(STOCK, 4, false, [BRETTER, 2]);
rezept(WERKBANK, 1, false, [BRETTER, 4]);
rezept(FACKEL, 4, false, [KOHLE, 1], [STOCK, 1]);
rezept(OFEN, 1, true, [BRUCHSTEIN, 8]);
rezept(TRUHE, 1, true, [BRETTER, 8]);
rezept(BETT, 1, true, [WOLLE, 3], [BRETTER, 3]);
rezept(MOOS_BRUCHSTEIN, 1, false, [BRUCHSTEIN, 1], [MOOSBLOCK, 1]);
rezept(STEINZIEGEL, 4, true, [STEIN, 4]);
rezept(SANDSTEIN, 1, true, [SAND, 4]);
rezept(KUPFERBLOCK, 1, true, [KUPFERBARREN, 9]);
rezept(EISENBLOCK, 1, true, [EISENBARREN, 9]);
rezept(GOLDBLOCK, 1, true, [GOLDBARREN, 9]);
[BRETTER, BRUCHSTEIN, EISENBARREN, KRISTALLERZ].forEach((stoff, i) => {
  rezept(werkzeug(i + 1, HACKE), 1, true, [stoff, 3], [STOCK, 2]);
  rezept(werkzeug(i + 1, AXT), 1, true, [stoff, 3], [STOCK, 2]);
  rezept(werkzeug(i + 1, SCHAUFEL), 1, true, [stoff, 1], [STOCK, 2]);
  rezept(werkzeug(i + 1, SCHWERT), 1, true, [stoff, 2], [STOCK, 1]);
});

// Ofen
export const SCHMELZEN = new Map([[KUPFERERZ, KUPFERBARREN], [EISENERZ, EISENBARREN], [GOLDERZ, GOLDBARREN],
  [FLEISCH_ROH, FLEISCH_GEBRATEN], [SAND, GLAS], [LEHM, LEHMZIEGEL], [BRUCHSTEIN, STEIN]]);
export const SCHMELZZEIT = 8;                                 // Sekunden je Stück
export const BRENNSTOFF = new Map([[KOHLE, 64], [KRISTALLERZ, 320]]); // Brenndauer in Sekunden

export const TAGESLAENGE = 1200;  // 20 Minuten

// Schwierigkeitsgrade: Schaden durch Gegner, Gegner zugleich, Hungertempo, Leben, unter das Hungern nicht drückt
export const GRADE = [
  { name: 'Friedlich', schaden: 0, gegner: 0, hunger: 0, rest: 20 },
  { name: 'Leicht', schaden: 0.5, gegner: 3, hunger: 1, rest: 10 },
  { name: 'Normal', schaden: 1, gegner: 6, hunger: 1, rest: 0 },
  { name: 'Schwer', schaden: 1.5, gegner: 10, hunger: 1.5, rest: 0 }];
export const NORMAL = 2;
