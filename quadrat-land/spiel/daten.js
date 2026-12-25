// Blöcke, Gegenstände, Rezepte. Einzige Quelle für alles, was es im Spiel gibt.

export const CH = 192;            // Chunkhöhe, höchstens 256
export const VOLUMEN = CH * 256;  // Blöcke je Chunk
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
export const MARGERITE = 140, KORNBLUME = 141, KLATSCHMOHN = 142, SCHNEEGLOECKCHEN = 143, LEBERBLUEMCHEN = 144, MAERZENBECHER = 145,
  GLOCKENBLUME_PFIRSICH = 146, GLOCKENBLUME_RUND = 147, EDELWEISS = 148, ENZIAN = 149, BIENENSTOCK = 150,
  FICHTENSTAMM = 151, FICHTENNADELN = 152, FICHTENBRETTER = 153;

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
  'truhe_vorn', 'truhe_seite', 'truhe_oben', 'truhe_vorn_l', 'truhe_vorn_r', 'truhe_wand_l', 'truhe_wand_r', 'truhe_halb0', 'truhe_halb1', 'truhe_halb2', 'truhe_halb3', 'fackel', 'riss0', 'riss1', 'riss2', 'riss3', 'riss4', 'riss5',
  'granit', 'diorit', 'andesit', 'tiefenschiefer', 'tuffstein', 'kalzit', 'basalt_oben', 'basalt_seite', 'moos', 'podsol_oben',
  'podsol_seite', 'grobe_erde', 'schlamm', 'packeis', 'kuerbis_oben', 'kuerbis_seite', 'melone_oben', 'melone_seite',
  'pilz_braun', 'pilz_rot', 'pilz_unten', 'pilz_stiel',
  'bett_fuss0', 'bett_fuss1', 'bett_fuss2', 'bett_fuss3', 'bett_kopf0', 'bett_kopf1', 'bett_kopf2', 'bett_kopf3', 'bett_seite_fuss', 'bett_seite_kopf', 'bett_ende',
  'moos_bruchstein', 'liane', 'gras_niedrig', 'gras_hoch_unten', 'gras_hoch_oben', 'seegras_niedrig', 'seegras_hoch_unten', 'seegras_hoch_oben', 'seerose',
  'flusskiesel', 'dunkler_sand', 'algenstein', 'torf', 'margerite', 'kornblume', 'klatschmohn', 'schneegloeckchen', 'leberbluemchen', 'maerzenbecher', 'glockenblume_pfirsich', 'glockenblume_rund', 'edelweiss', 'enzian',
  'bienenstock_seite', 'bienenstock_vorn', 'bienenstock_oben', 'fichte_rinde', 'fichte_schnitt', 'fichte_nadeln', 'fichte_bretter', 'riss6', 'riss7', 'riss8', 'riss9'];
const K = {};
KACHELN.forEach((n, i) => { K[n] = i; });
export const KACHEL = K;
export const RISSE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => K['riss' + i]);

// name, Kacheln [oben, unten, Seite, (vorn)], Härte (Abbauzeit siehe abbauzeit()), Werkzeugart (-1 egal), Mindeststufe (0 = Hand), Klang, Beute
const def = [];
function block(id, name, k, haerte, art, stufe, klang, beute) {
  def[id] = { id, name, k: k.map(n => K[n]), haerte, art, stufe, klang, beute: beute === undefined ? id : beute };
}
const a = n => [n, n, n];
block(GRAS, 'Gras', ['gras_oben', 'erde', 'gras_seite'], 0.6, SCHAUFEL, 0, 'gras', ERDE);
block(ERDE, 'Erde', a('erde'), 0.5, SCHAUFEL, 0, 'erde');
block(STEIN, 'Stein', a('stein'), 1.5, HACKE, 1, 'stein', BRUCHSTEIN);
block(SAND, 'Sand', a('sand'), 0.5, SCHAUFEL, 0, 'sand');
block(KIES, 'Kies', a('kies'), 0.6, SCHAUFEL, 0, 'kies');
block(LEHM, 'Lehm', a('lehm'), 0.6, SCHAUFEL, 0, 'schlamm');
block(SCHNEE, 'Schnee', a('schnee'), 0.2, SCHAUFEL, 0, 'schnee');
block(EIS, 'Eis', a('eis'), 0.5, HACKE, 0, 'eis');
block(WASSER, 'Wasser', a('wasser'), Infinity, -1, 0, 'wasser');
block(KERNFELS, 'Kernfels', a('kernfels'), Infinity, -1, 0, 'stein');
block(EICHENSTAMM, 'Eichenstamm', ['eiche_schnitt', 'eiche_schnitt', 'eiche_rinde'], 2, AXT, 0, 'holz');
block(EICHENLAUB, 'Eichenlaub', a('eiche_laub'), 0.2, -1, 0, 'laub');
block(EICHENBRETTER, 'Eichenbretter', a('eiche_bretter'), 2, AXT, 0, 'holz');
block(BIRKENSTAMM, 'Birkenstamm', ['birke_schnitt', 'birke_schnitt', 'birke_rinde'], 2, AXT, 0, 'holz');
block(BIRKENLAUB, 'Birkenlaub', a('birke_laub'), 0.2, -1, 0, 'laub');
block(BIRKENBRETTER, 'Birkenbretter', a('birke_bretter'), 2, AXT, 0, 'holz');
block(TANNENSTAMM, 'Tannenstamm', ['tanne_schnitt', 'tanne_schnitt', 'tanne_rinde'], 2, AXT, 0, 'holz');
block(TANNENNADELN, 'Tannennadeln', a('tanne_nadeln'), 0.2, -1, 0, 'laub');
block(TANNENBRETTER, 'Tannenbretter', a('tanne_bretter'), 2, AXT, 0, 'holz');
block(KOHLEERZ, 'Kohleerz', a('kohleerz'), 3, HACKE, 1, 'erz', KOHLE);
block(KUPFERERZ, 'Kupfererz', a('kupfererz'), 3, HACKE, 2, 'erz');
block(EISENERZ, 'Eisenerz', a('eisenerz'), 3, HACKE, 2, 'erz');
block(GOLDERZ, 'Golderz', a('golderz'), 3, HACKE, 3, 'erz');
block(KRISTALLERZ, 'Kristallerz', a('kristallerz'), 3, HACKE, 3, 'glas');
block(BRUCHSTEIN, 'Bruchstein', a('bruchstein'), 2, HACKE, 1, 'stein');
block(STEINZIEGEL, 'Steinziegel', a('steinziegel'), 1.5, HACKE, 1, 'ziegel');
block(LEHMZIEGEL, 'Lehmziegel', a('lehmziegel'), 2, HACKE, 1, 'ziegel');
block(SANDSTEIN, 'Sandstein', ['sandstein_oben', 'sandstein_oben', 'sandstein'], 0.8, HACKE, 1, 'stein');
block(GLAS, 'Glas', a('glas'), 0.3, -1, 0, 'glas');
block(KUPFERBLOCK, 'Kupferblock', a('kupferblock'), 3, HACKE, 2, 'metall');
block(EISENBLOCK, 'Eisenblock', a('eisenblock'), 5, HACKE, 2, 'metall');
block(GOLDBLOCK, 'Goldblock', a('goldblock'), 3, HACKE, 3, 'metall');
block(WERKBANK, 'Werkbank', ['werkbank_oben', 'eiche_bretter', 'werkbank_seite'], 2.5, AXT, 0, 'holz');
block(OFEN, 'Ofen', ['ofen_oben', 'ofen_oben', 'ofen_seite', 'ofen_vorn'], 3.5, HACKE, 1, 'stein');
block(TRUHE, 'Truhe', ['truhe_oben', 'truhe_oben', 'truhe_seite', 'truhe_vorn'], 2.5, AXT, 0, 'holz');
block(FACKEL, 'Fackel', a('fackel'), 0, -1, 0, 'holz');
block(GRANIT, 'Granit', a('granit'), 1.5, HACKE, 1, 'stein');
block(DIORIT, 'Diorit', a('diorit'), 1.5, HACKE, 1, 'stein');
block(ANDESIT, 'Andesit', a('andesit'), 1.5, HACKE, 1, 'stein');
block(TIEFENSCHIEFER, 'Tiefenschiefer', a('tiefenschiefer'), 3, HACKE, 1, 'schiefer');
block(TUFFSTEIN, 'Tuffstein', a('tuffstein'), 1.5, HACKE, 1, 'stein');
block(KALZIT, 'Kalzit', a('kalzit'), 0.75, HACKE, 1, 'stein');
block(BASALT, 'Basalt', ['basalt_oben', 'basalt_oben', 'basalt_seite'], 1.25, HACKE, 1, 'schiefer');
block(MOOSBLOCK, 'Moosblock', a('moos'), 0.1, SCHAUFEL, 0, 'moos');
block(PODSOL, 'Podsol', ['podsol_oben', 'erde', 'podsol_seite'], 0.5, SCHAUFEL, 0, 'erde', ERDE);
block(GROBE_ERDE, 'Grobe Erde', a('grobe_erde'), 0.5, SCHAUFEL, 0, 'erde');
block(SCHLAMM, 'Schlamm', a('schlamm'), 0.5, SCHAUFEL, 0, 'schlamm');
block(PACKEIS, 'Packeis', a('packeis'), 0.5, HACKE, 0, 'eis');
block(KUERBIS, 'Kürbis', ['kuerbis_oben', 'kuerbis_oben', 'kuerbis_seite'], 1, AXT, 0, 'kuerbis');
block(MELONE, 'Melone', ['melone_oben', 'melone_oben', 'melone_seite'], 1, AXT, 0, 'kuerbis');
block(PILZ_BRAUN, 'Brauner Pilzblock', ['pilz_braun', 'pilz_unten', 'pilz_braun'], 0.2, AXT, 0, 'pilz');
block(PILZ_ROT, 'Roter Pilzblock', ['pilz_rot', 'pilz_unten', 'pilz_rot'], 0.2, AXT, 0, 'pilz');
block(BETT, 'Bett', ['bett_fuss0', 'eiche_bretter', 'bett_seite_fuss'], 0.2, AXT, 0, 'holz');
block(BETT_KOPF, 'Bett', ['bett_kopf0', 'eiche_bretter', 'bett_seite_kopf'], 0.2, AXT, 0, 'holz', BETT);
block(MOOS_BRUCHSTEIN, 'Bemooster Bruchstein', a('moos_bruchstein'), 2, HACKE, 1, 'stein');
block(MOOSTEPPICH, 'Moosteppich', a('moos'), 0.1, -1, 0, 'moos');
block(LIANE, 'Liane', a('liane'), 0.2, AXT, 0, 'pflanze');
block(GRAS_NIEDRIG, 'Niedriges Gras', a('gras_niedrig'), 0, -1, 0, 'pflanze');
block(GRAS_HOCH, 'Hohes Gras', ['gras_hoch_oben', 'gras_hoch_oben', 'gras_hoch_unten'], 0, -1, 0, 'pflanze');
block(SEEGRAS_NIEDRIG, 'Niedriges Seegras', a('seegras_niedrig'), 0, -1, 0, 'pflanze');
block(SEEGRAS_HOCH, 'Hohes Seegras', ['seegras_hoch_oben', 'seegras_hoch_oben', 'seegras_hoch_unten'], 0, -1, 0, 'pflanze');
block(SEEROSE, 'Seerose', a('seerose'), 0, -1, 0, 'pflanze');
block(FLUSSKIESEL, 'Flusskiesel', a('flusskiesel'), 0.6, SCHAUFEL, 0, 'kies');
block(DUNKLER_SAND, 'Dunkler Sand', a('dunkler_sand'), 0.5, SCHAUFEL, 0, 'sand');
block(ALGENSTEIN, 'Algenstein', a('algenstein'), 1.5, HACKE, 1, 'stein');
block(TORF, 'Torf', a('torf'), 0.5, SCHAUFEL, 0, 'schlamm');
[[MARGERITE, 'Margerite', 'margerite'], [KORNBLUME, 'Kornblume', 'kornblume'], [KLATSCHMOHN, 'Klatschmohn', 'klatschmohn'], [SCHNEEGLOECKCHEN, 'Schneeglöckchen', 'schneegloeckchen'],
  [LEBERBLUEMCHEN, 'Leberblümchen', 'leberbluemchen'], [MAERZENBECHER, 'Märzenbecher', 'maerzenbecher'], [GLOCKENBLUME_PFIRSICH, 'Pfirsichblättrige Glockenblume', 'glockenblume_pfirsich'],
  [GLOCKENBLUME_RUND, 'Rundblättrige Glockenblume', 'glockenblume_rund'], [EDELWEISS, 'Edelweiß', 'edelweiss'], [ENZIAN, 'Enzian', 'enzian']].forEach(([id, name, k]) => block(id, name, a(k), 0, -1, 0, 'pflanze'));
block(BIENENSTOCK, 'Bienenstock', ['bienenstock_oben', 'bienenstock_oben', 'bienenstock_seite', 'bienenstock_vorn'], 0.3, AXT, 0, 'holz');
block(FICHTENSTAMM, 'Fichtenstamm', ['fichte_schnitt', 'fichte_schnitt', 'fichte_rinde'], 2, AXT, 0, 'holz');
block(FICHTENNADELN, 'Fichtennadeln', a('fichte_nadeln'), 0.2, -1, 0, 'laub');
block(FICHTENBRETTER, 'Fichtenbretter', a('fichte_bretter'), 2, AXT, 0, 'holz');
export const BLOECKE = def;

// Bits 6/7 eines Blockbytes tragen einen Zusatz: die Richtung (Ofen, Truhe, Bett, Liane), den Zustand "Stiel" (Pilzblöcke)
// oder "obere Hälfte" (hohe Gräser). Alle übrigen Bytes ab 64 sind frei für eigene Blocknummern.
// ART: Byte -> Blocknummer; diese und alle folgenden Tabellen sind 256 lang.
export const STIEL = 64, OBEN = 64;
// Hälften einer Doppeltruhe, von vorn gesehen: je vier Bytes für die Richtungen
export const TRUHE_LINKS = 132, TRUHE_RECHTS = 136;
export const truhenteil = b => b >= TRUHE_LINKS && b < TRUHE_RECHTS ? 1 : b >= TRUHE_RECHTS && b < TRUHE_RECHTS + 4 ? 2 : 0;   // 0 einzeln, 1 linke, 2 rechte Hälfte
export const richtung = b => truhenteil(b) ? b & 3 : b >> 6;
export const RECHTSX = [1, 0, -1, 0], RECHTSZ = [0, 1, 0, -1];   // wohin "rechts" zeigt, wenn man vor der Truhe steht
export const ART = new Uint8Array(256); for (let i = 0; i < 256; i++) ART[i] = truhenteil(i) ? TRUHE : i >= 64 && def[i] ? i : i & 63;
const tab = f => { const t = new Uint8Array(256); for (let i = 0; i < 256; i++) t[i] = f(ART[i]) ? 1 : 0; return t; };
// Form: 0 ganzer Würfel, sonst eigene Gestalt
export const F_FACKEL = 1, F_BETT = 2, F_KREUZ = 3, F_LIANE = 4, F_SEEROSE = 5, F_TEPPICH = 6;
export const istBlume = b => b >= MARGERITE && b <= ENZIAN;
const formVon = b => b === FACKEL ? F_FACKEL : b === BETT || b === BETT_KOPF ? F_BETT : (b >= GRAS_NIEDRIG && b <= SEEGRAS_HOCH) || istBlume(b) ? F_KREUZ : b === LIANE ? F_LIANE : b === SEEROSE ? F_SEEROSE : b === MOOSTEPPICH ? F_TEPPICH : 0;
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
export const LAUB = tab(b => b === EICHENLAUB || b === BIRKENLAUB || b === TANNENNADELN || b === FICHTENNADELN);
export const STAMM = tab(b => b === EICHENSTAMM || b === BIRKENSTAMM || b === TANNENSTAMM || b === FICHTENSTAMM);
// Lichtdämpfung: 0 frei, 1 etwas, 255 lichtdicht
export const DAEMPFUNG = new Uint8Array(256);
for (let i = 0; i < 256; i++) { const b = ART[i]; DAEMPFUNG[i] = LAUB[b] || NASS[b] ? 1 : DECKEND[i] ? 255 : 0; }
// Gestein, in dem Erzadern und andere Gesteine liegen können
export const GESTEIN = tab(b => b === STEIN || (b >= GRANIT && b <= BASALT));
// Boden, auf dem Kreaturen erscheinen
export const BODEN = tab(b => (b >= GRAS && b <= KIES) || b === SCHNEE || b === EIS || b === PACKEIS || (b >= GRANIT && b <= SCHLAMM) || b === MOOS_BRUCHSTEIN || b === FLUSSKIESEL || (b >= DUNKLER_SAND && b <= TORF));
// Boden, auf dem Landgräser stehen
export const ERDIG = tab(b => b === GRAS || b === ERDE || b === MOOSBLOCK || b === PODSOL || b === GROBE_ERDE || b === SCHLAMM || b === TORF);
export const FACKEL_LICHT = 14;

// Werkzeuge: Stufe 1 Holz, 2 Stein, 3 Eisen, 4 Kristall
export const STUFEN = [null,
  { name: 'Holz', tempo: 2, schaden: 1 },
  { name: 'Stein', tempo: 4, schaden: 2 },
  { name: 'Eisen', tempo: 6, schaden: 3 },
  { name: 'Kristall', tempo: 8, schaden: 4 }];
// Sekunden zum Abbauen: mit bloßer Hand oder falschem Werkzeug dauert Gestein mehr als dreimal so lang
export const abbauzeit = (haerte, tempo, reicht) => haerte * (reicht ? 1.5 : 5) / tempo;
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
export const TIERNAMEN = ['Hirsch', 'Hase', 'Wildschwein', 'Schaf', 'Kuh', 'Huhn', 'Fuchs', 'Dachs', 'Ente', 'Wolf', 'Bär', 'Specht', 'Spatz', 'Meise', 'Forelle', 'Lachs', 'Hecht', 'Karpfen', 'Gämse', 'Murmeltier', 'Steinbock', 'Eichhörnchen', 'Reiher', 'Biene', 'Fischotter'];
TIERNAMEN.forEach((n, i) => ding(EI_AB + i, 'Spawn-Ei ' + n, { ei: i }));
// Reihenfolge der Auswahl im Kreativmodus: erst alle Blöcke, dann die Gegenstände
export const REIHE = DINGE.filter(Boolean).sort((a, b) => (BLOECKE[a.id] ? 0 : 1) - (BLOECKE[b.id] ? 0 : 1) || a.id - b.id);

// Rezepte mit Legemuster: höchstens 2x2 geht im Inventar, Größeres nur an der Werkbank.
// zeichen: Buchstabe im Muster -> Ding oder Liste gleichwertiger Dinge. formlos: Anordnung egal
const BRETTER = [EICHENBRETTER, BIRKENBRETTER, TANNENBRETTER, FICHTENBRETTER];
export const REZEPTE = [];
export const GRUPPEN = ['Bauen', 'Einrichtung', 'Werkzeuge'];
let gruppe = 0;
function rezept(id, anzahl, muster, zeichen, formlos = false) {
  const b = Math.max(...muster.map(z => z.length)), h = muster.length, felder = [], zutaten = [];
  for (const z of muster) for (let x = 0; x < b; x++) felder.push(z[x] && z[x] !== '.' ? [].concat(zeichen[z[x]]) : null);
  for (const k in zeichen) { const was = [].concat(zeichen[k]); zutaten.push({ was, n: muster.join('').split(k).length - 1, name: was.length > 1 ? 'Bretter' : DINGE[was[0]].name }); }
  REZEPTE.push({ id, anzahl, b, h, felder, formlos, bank: b > 2 || h > 2, zutaten, gruppe });
}
rezept(EICHENBRETTER, 4, ['A'], { A: EICHENSTAMM });
rezept(BIRKENBRETTER, 4, ['A'], { A: BIRKENSTAMM });
rezept(TANNENBRETTER, 4, ['A'], { A: TANNENSTAMM });
rezept(FICHTENBRETTER, 4, ['A'], { A: FICHTENSTAMM });
rezept(STOCK, 4, ['A', 'A'], { A: BRETTER });
rezept(STEINZIEGEL, 4, ['AA', 'AA'], { A: STEIN });
rezept(SANDSTEIN, 1, ['AA', 'AA'], { A: SAND });
rezept(MOOS_BRUCHSTEIN, 1, ['AB'], { A: BRUCHSTEIN, B: MOOSBLOCK }, true);
rezept(KUPFERBLOCK, 1, ['AAA', 'AAA', 'AAA'], { A: KUPFERBARREN });
rezept(EISENBLOCK, 1, ['AAA', 'AAA', 'AAA'], { A: EISENBARREN });
rezept(GOLDBLOCK, 1, ['AAA', 'AAA', 'AAA'], { A: GOLDBARREN });
gruppe = 1;
rezept(WERKBANK, 1, ['AA', 'AA'], { A: BRETTER });
rezept(FACKEL, 4, ['K', 'S'], { K: KOHLE, S: STOCK });
rezept(OFEN, 1, ['AAA', 'A.A', 'AAA'], { A: BRUCHSTEIN });
rezept(TRUHE, 1, ['AAA', 'A.A', 'AAA'], { A: BRETTER });
rezept(BETT, 1, ['WWW', 'AAA'], { W: WOLLE, A: BRETTER });
gruppe = 2;
[BRETTER, BRUCHSTEIN, EISENBARREN, KRISTALLERZ].forEach((stoff, i) => {
  const z = { A: stoff, S: STOCK };
  rezept(werkzeug(i + 1, HACKE), 1, ['AAA', '.S.', '.S.'], z);
  rezept(werkzeug(i + 1, AXT), 1, ['AA', 'AS', '.S'], z);
  rezept(werkzeug(i + 1, SCHAUFEL), 1, ['A', 'S', 'S'], z);
  rezept(werkzeug(i + 1, SCHWERT), 1, ['A', 'A', 'S'], z);
});

// Ofen
export const SCHMELZEN = new Map([[KUPFERERZ, KUPFERBARREN], [EISENERZ, EISENBARREN], [GOLDERZ, GOLDBARREN],
  [FLEISCH_ROH, FLEISCH_GEBRATEN], [SAND, GLAS], [LEHM, LEHMZIEGEL], [BRUCHSTEIN, STEIN]]);
export const SCHMELZZEIT = 8;                                 // Sekunden je Stück
export const BRENNSTOFF = new Map([[KOHLE, 64], [KRISTALLERZ, 320]]); // Brenndauer in Sekunden

export const TAGESLAENGE = 1200;  // 20 Minuten
// Namen der Biome, Reihenfolge wie die Nummern in welt-gen.js
export const BIOME = ['Wiese', 'Wald', 'Berge', 'Wüste', 'Schneegebiet', 'Seenlandschaft', 'Moor', 'Weitläufige Wiesen', 'Hügelland', 'Alpen', 'Gletscher', 'Fichtenwald', 'Seichtes Gewässer'];

// Schwierigkeitsgrade: Schaden durch Gegner, Gegner zugleich, Hungertempo, Leben, unter das Hungern nicht drückt
export const GRADE = [
  { name: 'Friedlich', schaden: 0, gegner: 0, hunger: 0, rest: 20 },
  { name: 'Leicht', schaden: 0.5, gegner: 3, hunger: 1, rest: 10 },
  { name: 'Normal', schaden: 1, gegner: 6, hunger: 1, rest: 0 },
  { name: 'Schwer', schaden: 1.5, gegner: 10, hunger: 1.5, rest: 0 }];
export const NORMAL = 2;
