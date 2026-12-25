// Blöcke, Gegenstände, Rezepte. Einzige Quelle für alles, was es im Spiel gibt.

export const CH = 256;            // Chunkhöhe, höchstens 256
export const VOLUMEN = CH * 256;  // Blöcke je Chunk
export const MEER = 46;           // oberste Wasserschicht
export const STAPEL = 64;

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

// Heimische Natur: Hölzer, Laub, Böden, Pflanzen
export const BUCHESTAMM = 154, LAERCHESTAMM = 155, ZIRBESTAMM = 156, FOEHRESTAMM = 157, WEIDESTAMM = 158, ERLESTAMM = 159, AHORNSTAMM = 160, MOOSSTAMM = 161, TOTHOLZ = 164, BUCHEBRETTER = 165,
  LAERCHEBRETTER = 166, ZIRBEBRETTER = 167, FOEHREBRETTER = 168, WEIDEBRETTER = 169, ERLEBRETTER = 170, AHORNBRETTER = 171, BUCHENLAUB = 172, LAERCHENNADELN = 173, ZIRBENNADELN = 174,
  FOEHRENNADELN = 175, WEIDENLAUB = 176, ERLENLAUB = 177, AHORNLAUB = 178, VOGELBEERLAUB = 179, HASELLAUB = 180, HOLUNDERLAUB = 183, WACHOLDER = 184, LATSCHE = 186, APFELLAUB = 187, LAUBBODEN
  = 188, KALKSTEIN = 189, GNEIS = 190, GEROELL = 191, FLECHTENFELS = 192, TORFMOOS = 193, TROCKENRASEN = 194, ALMRASEN = 195, WURZELWERK = 196, AMEISENHAUFEN = 197, SCHNEEDECKE = 198,
  LAUBDECKE = 199, FARN = 200, ADLERFARN = 201, SCHILF = 202, ROHRKOLBEN = 204, HEIDELBEERE = 205, PREISELBEERE = 207, HIMBEERE = 208, BROMBEERE = 210, ALMRAUSCH = 211, HEIDEKRAUT = 212,
  BAERLAUCH = 213, BRENNNESSEL = 214, FLIEGENPILZ = 215, STEINPILZ = 216, PARASOL = 217, EIERSCHWAMMERL = 218, BAUMPILZ = 219, EFEU = 220, BARTFLECHTE = 221, FEDERGRAS = 222, WOLLGRAS = 223,
  SEGGE = 224, PESTWURZ = 225, SAUERKLEE = 228, BUSCHWINDROESCHEN = 229, ALPENVEILCHEN = 230, KNABENKRAUT = 231, SCHLUESSELBLUME = 232, HERBSTZEITLOSE = 233, LOEWENZAHN = 234, SILBERDISTEL =
  235, SUMPFDOTTERBLUME = 236, TROLLBLUME = 237, WIESENSALBEI = 238, KUHSCHELLE = 239, ARNIKA = 240, JUNGFICHTE = 241, JUNGBUCHE = 242, TEICHROSE = 243, WASSERLINSEN = 244, ZWEIGE = 247,
  STEINCHEN = 248;

// Felder, Zäune
export const ACKER = 250, WEIZENPFLANZE = 251, KAROTTENPFLANZE = 252, ERDAPFELPFLANZE = 253, ZAUN = 254, ZAUNTOR = 255;

// Bauteile (Treppen, Stufen, Türen, Falltüren, weitere Ziegel): das Byte sagt nur, wie sie sich zu Licht und Nachbarn verhalten,
// alles Weitere steht im Zusatz (siehe bauteile.js). DICHT hält Licht ab, OFFEN lässt es durch, VOLL ist ein ganzer Würfel
export const BAU_OFFEN = 126, BAU_VOLL = 127, BAU_DICHT = 128;

export const STOCK = 64, KOHLE = 65, KUPFERBARREN = 66, EISENBARREN = 67, GOLDBARREN = 68,
  FLEISCH_ROH = 69, FLEISCH_GEBRATEN = 70, WOLLE = 71, HEIDELBEEREN = 72, PREISELBEEREN = 73, HIMBEEREN = 74, BROMBEEREN = 75, APFEL = 76, WERKZEUG_AB = 80, EI_AB = 96;

// Gegenstände ab 256 haben mit Blockbytes nichts zu tun
export const WEIZENSAMEN = 256, WEIZEN = 257, BROT = 258, KAROTTE = 259, ERDAPFEL = 260, OFENERDAPFEL = 261, APFELSTRUDEL = 262, KAISERSCHMARRN = 263, HUEHNEREI = 264,
  FISCH_ROH = 265, FISCH_GEBRATEN = 269,            // je vier: Forelle, Lachs, Hecht, Karpfen
  ANGEL = 273, BOOT = 274, SCHERE = 275, EIMER = 276, WASSEREIMER = 277, MILCHEIMER = 278, HONIG = 279, FELDHACKE_AB = 280, SETZLING_AB = 284, FARBE_AB = 300;

// Werkzeugarten
export const HACKE = 0, AXT = 1, SCHAUFEL = 2, SCHWERT = 3, FELDHACKE = 4;

// Farben für Glas: Name, Kürzel, Ton, Beiwort. Die Reihenfolge steht in Spielständen
export const FARBEN = [['Weiß', 'weiss', [238, 240, 238], 'Weißes'], ['Hellgrau', 'hellgrau', [168, 172, 172], 'Hellgraues'], ['Grau', 'grau', [92, 97, 102], 'Graues'], ['Schwarz', 'schwarz', [34, 34, 40], 'Schwarzes'], ['Braun', 'braun', [122, 80, 48], 'Braunes'], ['Rot', 'rot', [176, 46, 42], 'Rotes'],
  ['Orange', 'orange', [222, 124, 40], 'Oranges'], ['Gelb', 'gelb', [236, 198, 62], 'Gelbes'], ['Lindgrün', 'lindgruen', [140, 190, 62], 'Lindgrünes'], ['Grün', 'gruen', [66, 112, 48], 'Grünes'], ['Türkis', 'tuerkis', [36, 140, 142], 'Türkises'], ['Hellblau', 'hellblau', [98, 166, 214], 'Hellblaues'],
  ['Blau', 'blau', [48, 72, 164], 'Blaues'], ['Violett', 'violett', [118, 62, 162], 'Violettes'], ['Magenta', 'magenta', [184, 70, 156], 'Magentafarbenes'], ['Rosa', 'rosa', [232, 146, 170], 'Rosafarbenes']];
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
  'bienenstock_seite', 'bienenstock_vorn', 'bienenstock_oben', 'fichte_rinde', 'fichte_schnitt', 'fichte_nadeln', 'fichte_bretter', 'riss6', 'riss7', 'riss8', 'riss9',
  'buche_schnitt', 'buche_rinde', 'laerche_schnitt', 'laerche_rinde', 'zirbe_schnitt', 'zirbe_rinde', 'foehre_schnitt', 'foehre_rinde', 'weide_schnitt', 'weide_rinde', 'erle_schnitt',
  'erle_rinde', 'ahorn_schnitt', 'ahorn_rinde', 'totholz_schnitt', 'moos_rinde', 'totholz_rinde', 'buche_bretter', 'laerche_bretter', 'zirbe_bretter', 'foehre_bretter', 'weide_bretter',
  'erle_bretter', 'ahorn_bretter', 'buche_laub', 'laerche_nadeln', 'zirbe_nadeln', 'foehre_nadeln', 'weide_laub', 'erle_laub', 'ahorn_laub', 'vogelbeere_laub', 'hasel_laub', 'holunder_laub',
  'wacholder', 'latsche', 'apfel_laub', 'laubboden', 'laubboden_seite', 'kalkstein', 'gneis', 'geroell', 'flechtenfels', 'torfmoos', 'trockenrasen', 'trockenrasen_seite', 'almrasen',
  'almrasen_seite', 'wurzelwerk', 'ameisenhaufen', 'farn', 'adlerfarn_oben', 'adlerfarn_unten', 'schilf_oben', 'schilf_unten', 'rohrkolben_oben', 'rohrkolben_unten', 'heidelbeere',
  'preiselbeere', 'himbeere_oben', 'himbeere_unten', 'brombeere', 'almrausch', 'heidekraut', 'baerlauch', 'brennnessel', 'fliegenpilz', 'steinpilz', 'parasol', 'eierschwammerl', 'baumpilz',
  'efeu', 'bartflechte', 'federgras', 'wollgras', 'segge', 'pestwurz', 'sauerklee', 'buschwindroeschen', 'alpenveilchen', 'knabenkraut', 'schluesselblume', 'herbstzeitlose', 'loewenzahn',
  'silberdistel', 'sumpfdotterblume', 'trollblume', 'wiesensalbei', 'kuhschelle', 'arnika', 'jungfichte', 'jungbuche', 'teichrose', 'wasserlinsen', 'pilz_stiel_hell',
  'acker', 'acker_nass', 'acker_seite', 'weizen0', 'weizen1', 'weizen2', 'weizen3', 'karotte0', 'karotte1', 'karotte2', 'karotte3', 'erdapfel0', 'erdapfel1', 'erdapfel2', 'erdapfel3', 'zaunholz', 'herz',
  'jungeiche', 'jungbirke', 'junglaerche', 'jungzirbe', 'jungfoehre', 'jungahorn', 'jungtanne', 'funke', 'bootsholz', 'bootsrand', 'weiss', 'rot',
  ...FARBEN.map(f => 'glas_' + f[1]), 'glasrand', ...FARBEN.map(f => 'glasrand_' + f[1])];
// Holzarten für Türen und Falltüren, Gesteine für Ziegel: die Kacheln heißen tuer_<n>_oben, tuer_<n>_unten, klappe_<n>, ziegel_<n>
export const HOELZER = ['eiche', 'birke', 'tanne', 'fichte', 'buche', 'laerche', 'zirbe', 'foehre', 'weide', 'erle', 'ahorn'], ZIEGEL = ['moos', 'granit', 'diorit', 'andesit', 'tiefenschiefer', 'tuffstein', 'kalkstein', 'gneis', 'basalt', 'kalzit'];
KACHELN.push(...HOELZER.flatMap(h => [`tuer_${h}_oben`, `tuer_${h}_unten`, `klappe_${h}`]), ...ZIEGEL.map(z => 'ziegel_' + z));
// zu jeder Laubkachel ein ausgefranstes Büschel gleicher Farbe
export const BUESCHEL = KACHELN.filter(n => n.endsWith('_laub') || n.endsWith('_nadeln') || n === 'wacholder' || n === 'latsche');
KACHELN.push(...BUESCHEL.map(n => n + '_b'));
// Wolle in allen Farben, dazu je Farbe die neun Bettkacheln mit Decke; das Bett in Türkis hat die Kacheln ohne Zusatz
export const TUERKIS = 10, BETTTEILE = ['bett_fuss0', 'bett_fuss1', 'bett_fuss2', 'bett_fuss3', 'bett_kopf0', 'bett_kopf1', 'bett_kopf2', 'bett_kopf3', 'bett_seite_fuss'];
KACHELN.push(...FARBEN.map(f => 'wolle_' + f[1]), ...FARBEN.flatMap((f, i) => i === TUERKIS ? [] : BETTTEILE.map(n => n + '_' + f[1])));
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
block(BUCHESTAMM, 'Buchenstamm', ['buche_schnitt', 'buche_schnitt', 'buche_rinde'], 2, AXT, 0, 'holz');
block(LAERCHESTAMM, 'Lärchenstamm', ['laerche_schnitt', 'laerche_schnitt', 'laerche_rinde'], 2, AXT, 0, 'holz');
block(ZIRBESTAMM, 'Zirbenstamm', ['zirbe_schnitt', 'zirbe_schnitt', 'zirbe_rinde'], 2, AXT, 0, 'holz');
block(FOEHRESTAMM, 'Föhrenstamm', ['foehre_schnitt', 'foehre_schnitt', 'foehre_rinde'], 2, AXT, 0, 'holz');
block(WEIDESTAMM, 'Weidenstamm', ['weide_schnitt', 'weide_schnitt', 'weide_rinde'], 2, AXT, 0, 'holz');
block(ERLESTAMM, 'Erlenstamm', ['erle_schnitt', 'erle_schnitt', 'erle_rinde'], 2, AXT, 0, 'holz');
block(AHORNSTAMM, 'Ahornstamm', ['ahorn_schnitt', 'ahorn_schnitt', 'ahorn_rinde'], 2, AXT, 0, 'holz');
block(MOOSSTAMM, 'Bemooster Stamm', ['totholz_schnitt', 'totholz_schnitt', 'moos_rinde'], 1.6, AXT, 0, 'holz');
block(TOTHOLZ, 'Totholz', ['totholz_schnitt', 'totholz_schnitt', 'totholz_rinde'], 1.2, AXT, 0, 'holz');
block(BUCHEBRETTER, 'Buchenbretter', a('buche_bretter'), 2, AXT, 0, 'holz');
block(LAERCHEBRETTER, 'Lärchenbretter', a('laerche_bretter'), 2, AXT, 0, 'holz');
block(ZIRBEBRETTER, 'Zirbenbretter', a('zirbe_bretter'), 2, AXT, 0, 'holz');
block(FOEHREBRETTER, 'Föhrenbretter', a('foehre_bretter'), 2, AXT, 0, 'holz');
block(WEIDEBRETTER, 'Weidenbretter', a('weide_bretter'), 2, AXT, 0, 'holz');
block(ERLEBRETTER, 'Erlenbretter', a('erle_bretter'), 2, AXT, 0, 'holz');
block(AHORNBRETTER, 'Ahornbretter', a('ahorn_bretter'), 2, AXT, 0, 'holz');
block(BUCHENLAUB, 'Buchenlaub', a('buche_laub'), 0.2, -1, 0, 'laub');
block(LAERCHENNADELN, 'Lärchennadeln', a('laerche_nadeln'), 0.2, -1, 0, 'laub');
block(ZIRBENNADELN, 'Zirbennadeln', a('zirbe_nadeln'), 0.2, -1, 0, 'laub');
block(FOEHRENNADELN, 'Föhrennadeln', a('foehre_nadeln'), 0.2, -1, 0, 'laub');
block(WEIDENLAUB, 'Weidenlaub', a('weide_laub'), 0.2, -1, 0, 'laub');
block(ERLENLAUB, 'Erlenlaub', a('erle_laub'), 0.2, -1, 0, 'laub');
block(AHORNLAUB, 'Ahornlaub', a('ahorn_laub'), 0.2, -1, 0, 'laub');
block(VOGELBEERLAUB, 'Vogelbeerlaub', a('vogelbeere_laub'), 0.2, -1, 0, 'laub');
block(HASELLAUB, 'Haselstrauch', a('hasel_laub'), 0.2, -1, 0, 'laub');
block(HOLUNDERLAUB, 'Holunderstrauch', a('holunder_laub'), 0.2, -1, 0, 'laub');
block(WACHOLDER, 'Wacholder', a('wacholder'), 0.2, -1, 0, 'laub');
block(LATSCHE, 'Latschenkiefer', a('latsche'), 0.2, -1, 0, 'laub');
block(APFELLAUB, 'Apfelbaumlaub', a('apfel_laub'), 0.2, -1, 0, 'laub', APFEL);
block(LAUBBODEN, 'Laubboden', ['laubboden', 'erde', 'laubboden_seite'], 0.5, SCHAUFEL, 0, 'laub', ERDE);
block(KALKSTEIN, 'Kalkstein', a('kalkstein'), 1.5, HACKE, 1, 'stein');
block(GNEIS, 'Gneis', a('gneis'), 1.6, HACKE, 1, 'stein');
block(GEROELL, 'Geröll', a('geroell'), 0.8, SCHAUFEL, 0, 'kies');
block(FLECHTENFELS, 'Flechtenfels', a('flechtenfels'), 1.5, HACKE, 1, 'stein');
block(TORFMOOS, 'Torfmoos', a('torfmoos'), 0.3, SCHAUFEL, 0, 'moos');
block(TROCKENRASEN, 'Trockenrasen', ['trockenrasen', 'erde', 'trockenrasen_seite'], 0.6, SCHAUFEL, 0, 'gras', ERDE);
block(ALMRASEN, 'Almrasen', ['almrasen', 'erde', 'almrasen_seite'], 0.6, SCHAUFEL, 0, 'gras', ERDE);
block(WURZELWERK, 'Wurzelwerk', a('wurzelwerk'), 0.8, AXT, 0, 'erde');
block(AMEISENHAUFEN, 'Ameisenhaufen', a('ameisenhaufen'), 0.4, SCHAUFEL, 0, 'erde');
block(SCHNEEDECKE, 'Schneedecke', a('schnee'), 0.1, SCHAUFEL, 0, 'schnee');
block(LAUBDECKE, 'Laubdecke', a('laubboden'), 0.1, -1, 0, 'laub');
block(FARN, 'Wurmfarn', a('farn'), 0, -1, 0, 'pflanze');
block(ADLERFARN, 'Adlerfarn', ['adlerfarn_oben', 'adlerfarn_oben', 'adlerfarn_unten'], 0, -1, 0, 'pflanze');
block(SCHILF, 'Schilf', ['schilf_oben', 'schilf_oben', 'schilf_unten'], 0, -1, 0, 'pflanze');
block(ROHRKOLBEN, 'Rohrkolben', ['rohrkolben_oben', 'rohrkolben_oben', 'rohrkolben_unten'], 0, -1, 0, 'pflanze');
block(HEIDELBEERE, 'Heidelbeerstrauch', a('heidelbeere'), 0, -1, 0, 'pflanze', HEIDELBEEREN);
block(PREISELBEERE, 'Preiselbeerstrauch', a('preiselbeere'), 0, -1, 0, 'pflanze', PREISELBEEREN);
block(HIMBEERE, 'Himbeerstrauch', ['himbeere_oben', 'himbeere_oben', 'himbeere_unten'], 0, -1, 0, 'pflanze', HIMBEEREN);
block(BROMBEERE, 'Brombeerstrauch', a('brombeere'), 0, -1, 0, 'pflanze', BROMBEEREN);
block(ALMRAUSCH, 'Almrausch', a('almrausch'), 0, -1, 0, 'pflanze');
block(HEIDEKRAUT, 'Heidekraut', a('heidekraut'), 0, -1, 0, 'pflanze');
block(BAERLAUCH, 'Bärlauch', a('baerlauch'), 0, -1, 0, 'pflanze');
block(BRENNNESSEL, 'Brennnessel', a('brennnessel'), 0, -1, 0, 'pflanze');
block(FLIEGENPILZ, 'Fliegenpilz', a('fliegenpilz'), 0, -1, 0, 'pilz');
block(STEINPILZ, 'Steinpilz', a('steinpilz'), 0, -1, 0, 'pilz');
block(PARASOL, 'Parasol', a('parasol'), 0, -1, 0, 'pilz');
block(EIERSCHWAMMERL, 'Eierschwammerl', a('eierschwammerl'), 0, -1, 0, 'pilz');
block(BAUMPILZ, 'Zunderschwamm', a('baumpilz'), 0.2, AXT, 0, 'pilz');
block(EFEU, 'Efeu', a('efeu'), 0.2, AXT, 0, 'pflanze');
block(BARTFLECHTE, 'Bartflechte', a('bartflechte'), 0, -1, 0, 'pflanze');
block(FEDERGRAS, 'Federgras', a('federgras'), 0, -1, 0, 'pflanze');
block(WOLLGRAS, 'Wollgras', a('wollgras'), 0, -1, 0, 'pflanze');
block(SEGGE, 'Segge', a('segge'), 0, -1, 0, 'pflanze');
block(PESTWURZ, 'Pestwurz', a('pestwurz'), 0, -1, 0, 'pflanze');
block(SAUERKLEE, 'Sauerklee', a('sauerklee'), 0, -1, 0, 'pflanze');
block(BUSCHWINDROESCHEN, 'Buschwindröschen', a('buschwindroeschen'), 0, -1, 0, 'pflanze');
block(ALPENVEILCHEN, 'Alpenveilchen', a('alpenveilchen'), 0, -1, 0, 'pflanze');
block(KNABENKRAUT, 'Knabenkraut', a('knabenkraut'), 0, -1, 0, 'pflanze');
block(SCHLUESSELBLUME, 'Schlüsselblume', a('schluesselblume'), 0, -1, 0, 'pflanze');
block(HERBSTZEITLOSE, 'Herbstzeitlose', a('herbstzeitlose'), 0, -1, 0, 'pflanze');
block(LOEWENZAHN, 'Löwenzahn', a('loewenzahn'), 0, -1, 0, 'pflanze');
block(SILBERDISTEL, 'Silberdistel', a('silberdistel'), 0, -1, 0, 'pflanze');
block(SUMPFDOTTERBLUME, 'Sumpfdotterblume', a('sumpfdotterblume'), 0, -1, 0, 'pflanze');
block(TROLLBLUME, 'Trollblume', a('trollblume'), 0, -1, 0, 'pflanze');
block(WIESENSALBEI, 'Wiesensalbei', a('wiesensalbei'), 0, -1, 0, 'pflanze');
block(KUHSCHELLE, 'Kuhschelle', a('kuhschelle'), 0, -1, 0, 'pflanze');
block(ARNIKA, 'Arnika', a('arnika'), 0, -1, 0, 'pflanze');
block(JUNGFICHTE, 'Junge Fichte', a('jungfichte'), 0, -1, 0, 'pflanze');
block(JUNGBUCHE, 'Junge Buche', a('jungbuche'), 0, -1, 0, 'pflanze');
block(TEICHROSE, 'Teichrose', a('teichrose'), 0, -1, 0, 'pflanze');
block(WASSERLINSEN, 'Wasserlinsen', a('wasserlinsen'), 0, -1, 0, 'pflanze');
block(ZWEIGE, 'Zweige', a('totholz_rinde'), 0, -1, 0, 'holz', STOCK);
block(STEINCHEN, 'Lose Steine', a('geroell'), 0, -1, 0, 'kies');
block(ACKER, 'Acker', ['acker', 'erde', 'acker_seite'], 0.6, SCHAUFEL, 0, 'erde', ERDE);
block(WEIZENPFLANZE, 'Weizen', a('weizen3'), 0, -1, 0, 'pflanze', WEIZENSAMEN);
block(KAROTTENPFLANZE, 'Karotten', a('karotte3'), 0, -1, 0, 'pflanze', KAROTTE);
block(ERDAPFELPFLANZE, 'Erdäpfel', a('erdapfel3'), 0, -1, 0, 'pflanze', ERDAPFEL);
block(ZAUN, 'Zaun', a('zaunholz'), 1.5, AXT, 0, 'holz');
block(ZAUNTOR, 'Zauntor', a('zaunholz'), 1.5, AXT, 0, 'holz');
for (const b of [BAU_OFFEN, BAU_VOLL, BAU_DICHT]) block(b, 'Bauteil', a('stein'), 1.5, -1, 0, 'stein');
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
// Zustände der Blöcke mit eigener Nummer über 128 liegen in Bytes, die sonst niemand nutzt; alle Tabellen hier sind je Byte
// Stämme: stehend, liegend entlang x, liegend entlang z
const LAGEN = [[EICHENSTAMM, 75, 203], [BIRKENSTAMM, 78, 206], [TANNENSTAMM, 81, 209], [FICHTENSTAMM, 64, 65], [BUCHESTAMM, 66, 67], [LAERCHESTAMM, 68, 69], [ZIRBESTAMM, 70, 71], [FOEHRESTAMM, 72, 73], [WEIDESTAMM, 74, 76], [ERLESTAMM, 77, 79], [AHORNSTAMM, 80, 82], [MOOSSTAMM, 83, 84], [TOTHOLZ, 85, 86]];
export const ACHSE = new Uint8Array(256), LIEGT_X = new Uint8Array(256), LIEGT_Z = new Uint8Array(256);
for (const [id, x, z] of LAGEN) { ART[x] = ART[z] = id; ACHSE[x] = 1; ACHSE[z] = 2; LIEGT_X[id] = x; LIEGT_Z[id] = z; }
// Zwei Blöcke hohe Pflanzen: Byte der oberen Hälfte, und ob ein Byte eine obere Hälfte ist
export const OBERTEIL = new Uint8Array(256), IST_OBEN = new Uint8Array(256);
for (const [id, o] of [[GRAS_HOCH, GRAS_HOCH | OBEN], [SEEGRAS_HOCH, SEEGRAS_HOCH | OBEN], [ADLERFARN, 87], [SCHILF, 88], [ROHRKOLBEN, 89], [HIMBEERE, 90]]) { ART[o] = id; OBERTEIL[id] = o; IST_OBEN[o] = 1; }
// Pflanzen an Wänden: Richtung der Wand 0..3 = -z, -x, +z, +x
export const WANDBYTE = { [LIANE]: [0, 1, 2, 3].map(r => LIANE | r << 6) }, WANDSEITE = new Uint8Array(256);
for (const [id, a, b, c] of [[BAUMPILZ, 91, 92, 93], [EFEU, 94, 95, 96]]) { WANDBYTE[id] = [id, a, b, c]; ART[a] = ART[b] = ART[c] = id; }
for (const id in WANDBYTE) WANDBYTE[id].forEach((b, r) => { WANDSEITE[b] = r; });
// Acker: trocken oder feucht. Feldfrüchte: vier Stufen, die letzte ist reif. Zauntor: zu oder offen, entlang x oder z
export const ACKER_NASS = 97, TOR_X = ZAUNTOR, TOR_X_OFFEN = 109, TOR_Z = 110, TOR_Z_OFFEN = 111; ART[ACKER_NASS] = ACKER; ART[TOR_X_OFFEN] = ART[TOR_Z] = ART[TOR_Z_OFFEN] = ZAUNTOR;
export const TORWECHSEL = { [TOR_X]: TOR_X_OFFEN, [TOR_X_OFFEN]: TOR_X, [TOR_Z]: TOR_Z_OFFEN, [TOR_Z_OFFEN]: TOR_Z };
// Setzlinge: eigene Bytes, die sich wie die junge Fichte oder die junge Buche verhalten. [Name, Byte, Art, Kachel, Stamm, Laub]
export const SETZLINGE = [['Eichensetzling', 112, JUNGBUCHE, 'jungeiche', EICHENSTAMM, EICHENLAUB], ['Birkensetzling', 113, JUNGBUCHE, 'jungbirke', BIRKENSTAMM, BIRKENLAUB], ['Lärchensetzling', 114, JUNGFICHTE, 'junglaerche', LAERCHESTAMM, LAERCHENNADELN],
  ['Zirbensetzling', 119, JUNGFICHTE, 'jungzirbe', ZIRBESTAMM, ZIRBENNADELN], ['Föhrensetzling', 120, JUNGFICHTE, 'jungfoehre', FOEHRESTAMM, FOEHRENNADELN], ['Ahornsetzling', 122, JUNGBUCHE, 'jungahorn', AHORNSTAMM, AHORNLAUB], ['Tannensetzling', 124, JUNGFICHTE, 'jungtanne', TANNENSTAMM, TANNENNADELN]];
export const BYTEKACHEL = new Uint16Array(256), BYTEDING = new Uint16Array(256), LAUBSETZLING = { [FICHTENNADELN]: JUNGFICHTE, [BUCHENLAUB]: JUNGBUCHE };   // abweichende Kachel und Beute einzelner Bytes; Laub -> Setzling
export const BAUM = { [JUNGFICHTE]: [FICHTENSTAMM, FICHTENNADELN, true], [JUNGBUCHE]: [BUCHESTAMM, BUCHENLAUB, false] };   // Setzlingsbyte -> Stamm, Laub, Nadelbaum
SETZLINGE.forEach(([, b, art, k, stamm, laub], i) => { ART[b] = art; BYTEKACHEL[b] = K[k]; BYTEDING[b] = SETZLING_AB + i; LAUBSETZLING[laub] = SETZLING_AB + i; BAUM[b] = [stamm, laub, art === JUNGFICHTE]; });
// Wuchsstufe 0..3 einer Feldfrucht, -1 = keine; je Frucht die vier Bytes
export const STUFE = new Int8Array(256).fill(-1), FRUECHTE = { [WEIZENPFLANZE]: [WEIZENPFLANZE, 100, 101, 102], [KAROTTENPFLANZE]: [KAROTTENPFLANZE, 103, 104, 105], [ERDAPFELPFLANZE]: [ERDAPFELPFLANZE, 106, 107, 108] };
for (const [id, n] of [[WEIZENPFLANZE, 'weizen'], [KAROTTENPFLANZE, 'karotte'], [ERDAPFELPFLANZE, 'erdapfel']]) FRUECHTE[id].forEach((b, i) => { ART[b] = id; STUFE[b] = i; BYTEKACHEL[b] = K[n + i]; });
const tab = f => { const t = new Uint8Array(256); for (let i = 0; i < 256; i++) t[i] = f(ART[i]) ? 1 : 0; return t; };
// Form: 0 ganzer Würfel, sonst eigene Gestalt
export const F_FACKEL = 1, F_BETT = 2, F_KREUZ = 3, F_LIANE = 4, F_SEEROSE = 5, F_TEPPICH = 6, F_QUADER = 7, F_HAENGT = 8, F_FELD = 9, F_BAU = 10, F_ZAUN = 11, F_TOR = 12;
export const istBlume = b => (b >= MARGERITE && b <= ENZIAN) || BLUMEN.has(b);
const BLUMEN = new Set([BAERLAUCH, SAUERKLEE, BUSCHWINDROESCHEN, ALPENVEILCHEN, KNABENKRAUT, SCHLUESSELBLUME, HERBSTZEITLOSE, LOEWENZAHN, SILBERDISTEL, SUMPFDOTTERBLUME, TROLLBLUME, WIESENSALBEI, KUHSCHELLE, ARNIKA, ALMRAUSCH, HEIDEKRAUT]);
const KRAUT = new Set([GRAS_NIEDRIG, GRAS_HOCH, SEEGRAS_NIEDRIG, SEEGRAS_HOCH, FARN, ADLERFARN, SCHILF, ROHRKOLBEN, HEIDELBEERE, PREISELBEERE, HIMBEERE, BROMBEERE, BRENNNESSEL, EIERSCHWAMMERL, FEDERGRAS, WOLLGRAS, SEGGE, PESTWURZ, JUNGFICHTE, JUNGBUCHE]);
const formVon = b => b === BAU_DICHT || b === BAU_OFFEN ? F_BAU : b === FACKEL ? F_FACKEL : b === BETT || b === BETT_KOPF ? F_BETT : KRAUT.has(b) || istBlume(b) ? F_KREUZ : b === LIANE || b === EFEU ? F_LIANE : b === SEEROSE || b === TEICHROSE || b === WASSERLINSEN ? F_SEEROSE
  : b === MOOSTEPPICH || b === SCHNEEDECKE || b === LAUBDECKE ? F_TEPPICH : b === FLIEGENPILZ || b === STEINPILZ || b === PARASOL || b === ZWEIGE || b === STEINCHEN || b === BAUMPILZ ? F_QUADER : b === BARTFLECHTE ? F_HAENGT : b === ZAUN ? F_ZAUN : b === ZAUNTOR ? F_TOR : b >= WEIZENPFLANZE && b <= ERDAPFELPFLANZE ? F_FELD : 0;
export const FORM = new Uint8Array(256); for (let i = 0; i < 256; i++) FORM[i] = formVon(ART[i]);
export const DICKE = new Uint8Array(256).fill(1); DICKE[SCHNEEDECKE] = 2;   // Stärke der Teppiche in 1/16
export const istBett = b => FORM[b] === F_BETT;
// Wasser und alles, was im Wasser steht
export const NASS = tab(b => b === WASSER || b === SEEGRAS_NIEDRIG || b === SEEGRAS_HOCH);
export const HOCH = tab(b => OBERTEIL[b] > 0);
// Pflanzen, die im seichten Wasser stehen dürfen
export const UFER = tab(b => b === SCHILF || b === ROHRKOLBEN || b === SEGGE);
// Landgräser weichen, wenn man an ihre Stelle baut
export const WEICHT = tab(b => b === GRAS_NIEDRIG || b === GRAS_HOCH || b === SCHNEEDECKE || b === LAUBDECKE || b === FEDERGRAS || b === ZWEIGE);
export const FEST = tab(b => def[b] && b !== WASSER && (formVon(b) === 0 || formVon(b) === F_BETT || formVon(b) === F_BAU || formVon(b) === F_ZAUN || formVon(b) === F_TOR)); FEST[TOR_X_OFFEN] = FEST[TOR_Z_OFFEN] = 0;
export const BETTHOEHE = 9 / 16;
export const HOEHE = new Float32Array(256); for (let i = 0; i < 256; i++) HOEHE[i] = istBett(i) ? BETTHOEHE : 1;
// gibt Fackeln, Lianen und Pflanzen Halt
export const HALT = tab(b => FEST[b] && formVon(b) === 0);
// verdeckt die Fläche des Nachbarblocks vollständig
export const DECKEND = tab(b => HALT[b] && b !== GLAS);
export const LAUB = tab(b => b === EICHENLAUB || b === BIRKENLAUB || b === TANNENNADELN || b === FICHTENNADELN || (b >= BUCHENLAUB && b <= APFELLAUB && def[b] && def[b].klang === 'laub'));
export const NADELN = tab(b => b === TANNENNADELN || b === FICHTENNADELN || b === LAERCHENNADELN || b === ZIRBENNADELN || b === FOEHRENNADELN || b === WACHOLDER || b === LATSCHE);
export const STAMM = tab(b => LIEGT_X[b] > 0);
// Lichtdämpfung: 0 frei, 1 etwas, 255 lichtdicht
export const DAEMPFUNG = new Uint8Array(256);
for (let i = 0; i < 256; i++) { const b = ART[i]; DAEMPFUNG[i] = LAUB[b] || NASS[b] ? 1 : DECKEND[i] || b === BAU_DICHT ? 255 : 0; }
// Gestein, in dem Erzadern und andere Gesteine liegen können
export const GESTEIN = tab(b => b === STEIN || (b >= GRANIT && b <= BASALT) || b === KALKSTEIN || b === GNEIS);
// Boden, auf dem Kreaturen erscheinen
export const BODEN = tab(b => (b >= GRAS && b <= KIES) || b === SCHNEE || b === EIS || b === PACKEIS || (b >= GRANIT && b <= SCHLAMM) || b === MOOS_BRUCHSTEIN || b === FLUSSKIESEL || (b >= DUNKLER_SAND && b <= TORF) || (b >= LAUBBODEN && b <= AMEISENHAUFEN && def[b] !== undefined) || b === ACKER);
// woran ein Zaun anschließt; was ohne Halt herabfällt
export const ZAUNHALT = tab(b => HALT[b] || b === ZAUN || b === ZAUNTOR), FAELLT = tab(b => b === SAND || b === KIES || b === DUNKLER_SAND || b === FLUSSKIESEL || b === GEROELL);
// Boden, auf dem Landgräser stehen
export const ERDIG = tab(b => b === GRAS || b === ERDE || b === MOOSBLOCK || b === PODSOL || b === GROBE_ERDE || b === SCHLAMM || b === TORF || b === LAUBBODEN || b === TORFMOOS || b === TROCKENRASEN || b === ALMRASEN || b === WURZELWERK || b === ACKER);
// was sich mit der Feldhacke zu Acker machen lässt
export const HACKBAR = tab(b => ERDIG[b] && b !== ACKER && b !== MOOSBLOCK && b !== WURZELWERK && b !== SCHLAMM && b !== TORFMOOS);
// begrünter Boden, von dem Tiere fressen
export const WEIDE = tab(b => b === GRAS || b === MOOSBLOCK || b === TROCKENRASEN || b === ALMRASEN);
// Gibt ein Block einer Fackel oder Leiter Halt? r: Richtung von ihr zum Block wie beim Bett, -1 = er liegt darunter. zus: sein Zusatz oder -1
export function traegt(roh, zus, r) {
  if (HALT[roh] === 1) return true; if (zus < 0) return r < 0 && roh === ZAUN; const art = artVon(zus);
  return art === GANZ || (art === TREPPE && r >= 0 && (lageVon(zus) & 3) === (r + 2 & 3)) || (art === MAUER && r < 0);   // Treppen nur an der geschlossenen Rückseite
}
// Schließt ein Zaun in Richtung r an diesen Nachbarn an?
export const zaunAn = (roh, zus, r) => ZAUNHALT[roh] === 1 || (zus >= 0 && (artVon(zus) === MAUER || traegt(roh, zus, r)));
export const FACKEL_LICHT = 14;

// Werkzeuge: Stufe 1 Holz, 2 Stein, 3 Eisen, 4 Kristall
export const STUFEN = [null,
  { name: 'Holz', tempo: 2, schaden: 1 },
  { name: 'Stein', tempo: 4, schaden: 2 },
  { name: 'Eisen', tempo: 6, schaden: 3 },
  { name: 'Kristall', tempo: 8, schaden: 4 }];
// Sekunden zum Abbauen: mit bloßer Hand oder falschem Werkzeug dauert Gestein mehr als dreimal so lang
export const abbauzeit = (haerte, tempo, reicht) => haerte * (reicht ? 1.5 : 5) / tempo;
const ARTNAMEN = ['spitzhacke', 'axt', 'schaufel', 'schwert', 'feldhacke'];

export const DINGE = [];
for (const b of def) if (b && b.id !== BETT_KOPF && formVon(b.id) !== F_FELD && (b.id < BAU_OFFEN || b.id > BAU_DICHT)) DINGE[b.id] = { id: b.id, name: b.name, stapel: STAPEL };
const ding = (id, name, mehr) => { DINGE[id] = Object.assign({ id, name, stapel: STAPEL }, mehr); };
ding(STOCK, 'Stock');
ding(KOHLE, 'Kohle');
ding(KUPFERBARREN, 'Kupferbarren');
ding(EISENBARREN, 'Eisenbarren');
ding(GOLDBARREN, 'Goldbarren');
ding(FLEISCH_ROH, 'Rohes Fleisch', { nahrung: 3 });
ding(FLEISCH_GEBRATEN, 'Gebratenes Fleisch', { nahrung: 8 });
ding(HEIDELBEEREN, 'Heidelbeeren', { nahrung: 2 });
ding(PREISELBEEREN, 'Preiselbeeren', { nahrung: 2 });
ding(HIMBEEREN, 'Himbeeren', { nahrung: 2 });
ding(BROMBEEREN, 'Brombeeren', { nahrung: 2 });
ding(APFEL, 'Apfel', { nahrung: 4 });
ding(WEIZENSAMEN, 'Weizensamen', { pflanzt: WEIZENPFLANZE });
ding(WEIZEN, 'Weizen');
ding(BROT, 'Brot', { nahrung: 7 });
ding(KAROTTE, 'Karotte', { nahrung: 3, pflanzt: KAROTTENPFLANZE });
ding(ERDAPFEL, 'Erdapfel', { nahrung: 1, pflanzt: ERDAPFELPFLANZE });
ding(OFENERDAPFEL, 'Ofenerdapfel', { nahrung: 6 });
ding(APFELSTRUDEL, 'Apfelstrudel', { nahrung: 11 });
ding(KAISERSCHMARRN, 'Kaiserschmarrn', { nahrung: 14 });
ding(HUEHNEREI, 'Hühnerei');
export const FISCHNAMEN = ['Forelle', 'Lachs', 'Hecht', 'Karpfen'];
FISCHNAMEN.forEach((n, i) => { ding(FISCH_ROH + i, (i ? 'Roher ' : 'Rohe ') + n, { nahrung: 2 }); ding(FISCH_GEBRATEN + i, (i ? 'Gebratener ' : 'Gebratene ') + n, { nahrung: [6, 8, 7, 6][i] }); });
ding(ANGEL, 'Angel', { stapel: 1 });
ding(BOOT, 'Ruderboot', { stapel: 1 });
ding(SCHERE, 'Schere', { stapel: 1 });
ding(EIMER, 'Eimer', { stapel: 16 });
ding(WASSEREIMER, 'Wassereimer', { stapel: 1 });
ding(MILCHEIMER, 'Milcheimer', { stapel: 1, nahrung: 6, rest: EIMER });
ding(HONIG, 'Honig', { nahrung: 5 });
SETZLINGE.forEach(([n, b], i) => ding(SETZLING_AB + i, n, { setzt: b }));
export const werkzeug = (stufe, art) => art === FELDHACKE ? FELDHACKE_AB + stufe - 1 : WERKZEUG_AB + (stufe - 1) * 4 + art;
for (let s = 1; s <= 4; s++) for (let art = 0; art < 5; art++) {
  ding(werkzeug(s, art), STUFEN[s].name + ARTNAMEN[art], { stapel: 1, werkzeug: { stufe: s, art } });
}

// Spawn-Eier; Reihenfolge wie ARTEN in kreaturen.js
export const TIERNAMEN = ['Hirsch', 'Hase', 'Wildschwein', 'Schaf', 'Kuh', 'Huhn', 'Fuchs', 'Dachs', 'Ente', 'Wolf', 'Bär', 'Specht', 'Spatz', 'Meise', 'Forelle', 'Lachs', 'Hecht', 'Karpfen', 'Gämse', 'Murmeltier', 'Steinbock', 'Eichhörnchen', 'Reiher', 'Biene', 'Fischotter', 'Reh', 'Steinadler', 'Storch', 'Frosch', 'Igel', 'Uhu', 'Auerhahn', 'Schmetterling'];
TIERNAMEN.forEach((n, i) => ding(EI_AB + i, 'Spawn-Ei ' + n, { ei: i }));
// Bauteile. Zusatz zu einem Bauteil-Byte: Stoff (Bits 0-5) | Art (6-8) | Lage (9-15). Die Nummern der Stoffe stehen in Spielständen: nur hinten anfügen
export const TREPPE = 0, STUFE_ = 1, TUER = 2, KLAPPE = 3, GANZ = 4, MAUER = 5, SCHEIBE = 6, LEITER = 7, BAU_AB = 320, KLARGLAS = 43, BUNTGLAS = 44;   // Stoffe ab KLARGLAS sind Glas
export const OBENHAELFTE = 4, AUF = 8, ANSCHLAG = 16;        // Lage: Bits 0-1 Richtung wie beim Bett, dazu obere Hälfte, offen, Anschlag rechts
export const zusatz = (stoff, art, lage = 0) => stoff | art << 6 | lage << 9;
export const stoffVon = z => z & 63, artVon = z => z >> 6 & 7, lageVon = z => z >> 9;
// Wollblock und Bett tragen ihre Farbe in der Lage. Ungefärbte Wolle ist die weiße, das Bett ohne Farbangabe das türkise
export const WOLLSTOFF = 60, BETTSTOFF = 61, WASSERSTOFF = 62, WOLLE_AB = 832, BETT_AB = 848, FARBMENGE = FARBEN.length;
export const fliessend = stufe => WASSER | zusatz(WASSERSTOFF, stufe) << 8;   // fließendes Wasser: Stufe 1-7, 0 = fallend
export const wolleVon = farbe => farbe ? WOLLE_AB + farbe : WOLLE, bettVon = farbe => farbe === TUERKIS ? BETT : BETT_AB + farbe;
export const bauDing = z => (z & 63) === WOLLSTOFF ? wolleVon(z >> 9) : (z & 63) === BETTSTOFF ? bettVon(z >> 9) : BAU_AB + (z & 511);   // Zusatz -> Gegenstand
export const istGlas = stoff => stoff >= KLARGLAS && stoff < WOLLSTOFF;
export const bauByte = (art, stoff = 0) => art === GANZ ? istGlas(stoff) ? BAU_OFFEN : BAU_VOLL : art === TREPPE || art === STUFE_ ? BAU_DICHT : BAU_OFFEN;
// [Wortstamm, Block aus diesem Stoff oder null, bei eigenen Ziegeln: Name, Kachel, Ausgangsblock]
const holzStoff = [['Eichen', EICHENBRETTER], ['Birken', BIRKENBRETTER], ['Tannen', TANNENBRETTER], ['Fichten', FICHTENBRETTER], ['Buchen', BUCHEBRETTER], ['Lärchen', LAERCHEBRETTER], ['Zirben', ZIRBEBRETTER], ['Föhren', FOEHREBRETTER], ['Weiden', WEIDEBRETTER], ['Erlen', ERLEBRETTER], ['Ahorn', AHORNBRETTER]];
export const STOFFE = [...holzStoff, null, null, null, null, null,
  ['Stein', STEIN], ['Bruchstein', BRUCHSTEIN], ['Moosbruchstein', MOOS_BRUCHSTEIN], ['Steinziegel', STEINZIEGEL], ['Lehmziegel', LEHMZIEGEL], ['Sandstein', SANDSTEIN], ['Granit', GRANIT], ['Diorit', DIORIT], ['Andesit', ANDESIT], ['Tiefenschiefer', TIEFENSCHIEFER], ['Tuffstein', TUFFSTEIN], ['Kalzit', KALZIT], ['Basalt', BASALT], ['Kalkstein', KALKSTEIN], ['Gneis', GNEIS], ['Flechtenfels', FLECHTENFELS], ['Algenstein', ALGENSTEIN],
  ['Moosziegel', null, 'Bemooste Steinziegel', 'moos', STEINZIEGEL], ['Granitziegel', null, 'Granitziegel', 'granit', GRANIT], ['Dioritziegel', null, 'Dioritziegel', 'diorit', DIORIT], ['Andesitziegel', null, 'Andesitziegel', 'andesit', ANDESIT], ['Schieferziegel', null, 'Tiefenschieferziegel', 'tiefenschiefer', TIEFENSCHIEFER], ['Tuffziegel', null, 'Tuffziegel', 'tuffstein', TUFFSTEIN],
  ['Kalksteinziegel', null, 'Kalksteinziegel', 'kalkstein', KALKSTEIN], ['Gneisziegel', null, 'Gneisziegel', 'gneis', GNEIS], ['Basaltziegel', null, 'Basaltziegel', 'basalt', BASALT], ['Kalzitziegel', null, 'Kalzitziegel', 'kalzit', KALZIT],
  ['Glas', GLAS], ...FARBEN.map(f => [f[3] + ' Glas', null, f[3] + ' Glas', f[1], GLAS])];
const bauteil = (stoff, art, name, k, vorlage) => { const id = BAU_AB + (stoff | art << 6); def[id] = { id, name, k, haerte: vorlage.haerte, art: vorlage.art, stufe: vorlage.stufe, klang: vorlage.klang, beute: id }; ding(id, name, { bau: { stoff, art } }); };
STOFFE.forEach((s, i) => {
  if (!s) return;
  if (istGlas(i)) {                                 // Glas: ganzer Block (nur bunt) und Scheibe; oben und unten zeigt die Scheibe ihren Rand
    const f = i >= BUNTGLAS ? '_' + s[3] : ''; if (f) bauteil(i, GANZ, s[2], a('glas' + f).map(n => K[n]), def[GLAS]);
    bauteil(i, SCHEIBE, f ? s[2].replace('es Glas', 'e Glasscheibe') : 'Glasscheibe', ['glasrand' + f, 'glasrand' + f, 'glas' + f].map(n => K[n]), def[GLAS]); return;
  }
  const [stamm, block, name, kachel, aus] = s, v = def[block || aus], k = block ? v.k : a('ziegel_' + kachel).map(n => K[n]), vor = block ? v : { ...v, klang: 'ziegel', haerte: Math.max(1.5, v.haerte) };
  if (!block) bauteil(i, GANZ, name, k, vor);
  bauteil(i, TREPPE, stamm + 'treppe', k, vor); bauteil(i, STUFE_, stamm + 'stufe', k, vor); if (i >= HOELZER.length) bauteil(i, MAUER, stamm + 'mauer', k, vor);
  if (i < HOELZER.length) { bauteil(i, TUER, stamm + 'tür', k, vor); bauteil(i, KLAPPE, stamm + 'falltür', a('klappe_' + HOELZER[i]).map(n => K[n]), vor); bauteil(i, LEITER, stamm + 'leiter', k, { ...vor, haerte: 0.6 }); }
});
export const STOFFKACHEL = STOFFE.map((s, i) => !s ? null : istGlas(i) ? def[BAU_AB + (i | SCHEIBE << 6)].k : def[BAU_AB + i].k), VOLLKACHEL = STOFFKACHEL.map(k => k ? k[2] : 0);
FARBEN.forEach((f, i) => {
  const w = wolleVon(i), b = bettVon(i), k = K['wolle_' + f[1]]; def[w] = { id: w, name: i ? (f[3] + ' Wolle').replace('es Wolle', 'e Wolle') : 'Wolle', k: [k, k, k], haerte: 0.6, art: -1, stufe: 0, klang: 'wolle', beute: w };
  ding(w, def[w].name, { bau: { stoff: WOLLSTOFF, art: GANZ, lage: i } });
  if (i !== TUERKIS) def[b] = { ...def[BETT], id: b, beute: b, k: ['bett_fuss0_' + f[1], 'eiche_bretter', 'bett_seite_fuss_' + f[1]].map(n => K[n]) };
  ding(b, f[3] + ' Bett', { bett: i });
});
export const vollkachel = z => (z & 63) === WOLLSTOFF ? K['wolle_weiss'] + (z >> 9) : VOLLKACHEL[z & 63];
export const istWolle = id => id === WOLLE || (id > WOLLE_AB && id < WOLLE_AB + FARBMENGE);
const WOLLEN = FARBEN.map((_, i) => wolleVon(i)), BETTEN = FARBEN.map((_, i) => bettVon(i));
export const stoffblock = stoff => STOFFE[stoff][1] || BAU_AB + (stoff | GANZ << 6);   // Gegenstand des ganzen Blocks
FARBEN.forEach((f, i) => ding(FARBE_AB + i, 'Farbstoff ' + f[0], { farbe: i }));
const alleTeile = (art, von, bis) => STOFFE.flatMap((s, i) => s && i >= von && i < bis && def[BAU_AB + (i | art << 6)] ? [BAU_AB + (i | art << 6)] : []);

// Reihenfolge der Auswahl und beim Aufräumen: Böden, Gestein, Erze, Bäume, Pflanzen, Baustoffe, Einrichtung, Werkzeug, Material, Essen, Tiere
const HOLZARTEN = [FICHTENSTAMM, TANNENSTAMM, LAERCHESTAMM, ZIRBESTAMM, FOEHRESTAMM, BUCHESTAMM, EICHENSTAMM, BIRKENSTAMM, AHORNSTAMM, ERLESTAMM, WEIDESTAMM, MOOSSTAMM, TOTHOLZ];
const FOLGE = [
  GRAS, ALMRASEN, TROCKENRASEN, LAUBBODEN, PODSOL, ERDE, GROBE_ERDE, ACKER, WURZELWERK, MOOSBLOCK, TORFMOOS, TORF, SCHLAMM, LEHM, SAND, DUNKLER_SAND, KIES, FLUSSKIESEL, GEROELL, AMEISENHAUFEN, SCHNEE, SCHNEEDECKE, EIS, PACKEIS, WASSER,
  STEIN, KALKSTEIN, GNEIS, GRANIT, DIORIT, ANDESIT, TIEFENSCHIEFER, TUFFSTEIN, KALZIT, BASALT, FLECHTENFELS, ALGENSTEIN, KERNFELS, KOHLEERZ, KUPFERERZ, EISENERZ, GOLDERZ, KRISTALLERZ,
  ...HOLZARTEN, FICHTENNADELN, TANNENNADELN, LAERCHENNADELN, ZIRBENNADELN, FOEHRENNADELN, BUCHENLAUB, EICHENLAUB, BIRKENLAUB, AHORNLAUB, ERLENLAUB, WEIDENLAUB, APFELLAUB, VOGELBEERLAUB, HASELLAUB, HOLUNDERLAUB, WACHOLDER, LATSCHE,
  JUNGFICHTE, SETZLING_AB + 6, SETZLING_AB + 2, SETZLING_AB + 3, SETZLING_AB + 4, JUNGBUCHE, SETZLING_AB, SETZLING_AB + 1, SETZLING_AB + 5,
  GRAS_NIEDRIG, GRAS_HOCH, FEDERGRAS, WOLLGRAS, SEGGE, FARN, ADLERFARN, PESTWURZ, BRENNNESSEL, HEIDELBEERE, PREISELBEERE, HIMBEERE, BROMBEERE, ALMRAUSCH, HEIDEKRAUT, SCHILF, ROHRKOLBEN, SEEGRAS_NIEDRIG, SEEGRAS_HOCH, SEEROSE, TEICHROSE, WASSERLINSEN,
  MARGERITE, KORNBLUME, KLATSCHMOHN, LOEWENZAHN, WIESENSALBEI, SCHLUESSELBLUME, KNABENKRAUT, TROLLBLUME, SUMPFDOTTERBLUME, HERBSTZEITLOSE, SCHNEEGLOECKCHEN, MAERZENBECHER, LEBERBLUEMCHEN, BUSCHWINDROESCHEN, ALPENVEILCHEN, BAERLAUCH, SAUERKLEE, GLOCKENBLUME_PFIRSICH, GLOCKENBLUME_RUND, KUHSCHELLE, EDELWEISS, ENZIAN, ARNIKA, SILBERDISTEL,
  STEINPILZ, EIERSCHWAMMERL, PARASOL, FLIEGENPILZ, BAUMPILZ, PILZ_BRAUN, PILZ_ROT, EFEU, LIANE, BARTFLECHTE, MOOSTEPPICH, LAUBDECKE, ZWEIGE, STEINCHEN, KUERBIS, MELONE,
  FICHTENBRETTER, TANNENBRETTER, LAERCHEBRETTER, ZIRBEBRETTER, FOEHREBRETTER, BUCHEBRETTER, EICHENBRETTER, BIRKENBRETTER, AHORNBRETTER, ERLEBRETTER, WEIDEBRETTER, BRUCHSTEIN, MOOS_BRUCHSTEIN, STEINZIEGEL, ...alleTeile(GANZ, 0, KLARGLAS), LEHMZIEGEL, SANDSTEIN, KUPFERBLOCK, EISENBLOCK, GOLDBLOCK, GLAS, ...alleTeile(GANZ, KLARGLAS, 64), ...alleTeile(SCHEIBE, 0, 64), ...WOLLEN, ...alleTeile(TREPPE, 0, 16), ...alleTeile(TREPPE, 16, 64), ...alleTeile(STUFE_, 0, 16), ...alleTeile(STUFE_, 16, 64), ...alleTeile(MAUER, 0, 64), ...alleTeile(TUER, 0, 16), ...alleTeile(KLAPPE, 0, 16), ...alleTeile(LEITER, 0, 16),
  WERKBANK, OFEN, TRUHE, ...BETTEN, FACKEL, ZAUN, ZAUNTOR, BIENENSTOCK, BOOT,
  ...[HACKE, AXT, SCHAUFEL, FELDHACKE, SCHWERT].flatMap(art => [1, 2, 3, 4].map(st => werkzeug(st, art))), ANGEL, SCHERE, EIMER, WASSEREIMER, MILCHEIMER,
  STOCK, KOHLE, KUPFERBARREN, EISENBARREN, GOLDBARREN, ...FARBEN.map((_, i) => FARBE_AB + i), WEIZENSAMEN, WEIZEN, HUEHNEREI,
  APFEL, HEIDELBEEREN, PREISELBEEREN, HIMBEEREN, BROMBEEREN, KAROTTE, ERDAPFEL, OFENERDAPFEL, BROT, HONIG, APFELSTRUDEL, KAISERSCHMARRN, FLEISCH_ROH, FLEISCH_GEBRATEN, FISCH_ROH, FISCH_GEBRATEN, FISCH_ROH + 1, FISCH_GEBRATEN + 1, FISCH_ROH + 2, FISCH_GEBRATEN + 2, FISCH_ROH + 3, FISCH_GEBRATEN + 3];
export const PLATZ = []; FOLGE.forEach((id, i) => { PLATZ[id] = i; });
const platzVon = id => PLATZ[id] ?? 10000 + id;
export const REIHE = DINGE.filter(Boolean).sort((a, b) => platzVon(a.id) - platzVon(b.id));
export const vergleiche = (a, b) => platzVon(a) - platzVon(b);
// Reiter der Auswahl; reiterVon gibt die Nummer in REITER
export const REITER = ['Alle', 'Boden', 'Gestein', 'Holz', 'Pflanzen', 'Bauen', 'Geräte', 'Werkzeug', 'Vorräte', 'Tiere'];
const bis = (a, b) => id => PLATZ[id] >= PLATZ[a] && PLATZ[id] <= PLATZ[b];
const IM_REITER = [bis(GRAS, WASSER), bis(STEIN, KRISTALLERZ), id => bis(FICHTENSTAMM, TOTHOLZ)(id) || bis(FICHTENBRETTER, WEIDEBRETTER)(id), bis(FICHTENNADELN, MELONE), id => PLATZ[id] >= PLATZ[BRUCHSTEIN] && PLATZ[id] < PLATZ[WERKBANK], bis(WERKBANK, BOOT), bis(werkzeug(1, HACKE), MILCHEIMER), bis(STOCK, FISCH_GEBRATEN + 3)];
export const reiterVon = id => { const i = IM_REITER.findIndex(f => f(id)); return i < 0 ? REITER.length - 1 : i + 1; };

// Rezepte mit Legemuster: höchstens 2x2 geht im Inventar, Größeres nur an der Werkbank.
// zeichen: Buchstabe im Muster -> Ding oder Liste gleichwertiger Dinge. formlos: Anordnung egal
const BRETTER = [EICHENBRETTER, BIRKENBRETTER, TANNENBRETTER, FICHTENBRETTER, BUCHEBRETTER, LAERCHEBRETTER, ZIRBEBRETTER, FOEHREBRETTER, WEIDEBRETTER, ERLEBRETTER, AHORNBRETTER];
// Gestein, aus dem sich Werkzeug und Öfen bauen lassen
const FELS = [BRUCHSTEIN, KALKSTEIN, GNEIS, GRANIT, DIORIT, ANDESIT, TIEFENSCHIEFER, TUFFSTEIN, BASALT, FLECHTENFELS];
const SAMMELNAME = new Map([[EICHENBRETTER, 'Bretter'], [TOTHOLZ, 'Totholz'], [BRUCHSTEIN, 'Gestein aller Art'], [GLAS, 'Glas'], [BAU_AB + (KLARGLAS | SCHEIBE << 6), 'Glasscheiben'],
  ...[WOLLEN[0], WOLLEN[1]].map(w => [w, 'Wolle']), ...[BETTEN[0], BETTEN[1]].map(b => [b, 'Bett'])]);
// Blumen und Kräuter, aus denen die Farbstoffe kommen; alles Übrige wird gemischt
const FARBQUELLE = [[MARGERITE, SCHNEEGLOECKCHEN, MAERZENBECHER, EDELWEISS, BUSCHWINDROESCHEN, BAERLAUCH, SAUERKLEE, SILBERDISTEL], null, null, [KOHLE], [ROHRKOLBEN], [KLATSCHMOHN], [ARNIKA], [LOEWENZAHN, SCHLUESSELBLUME, SUMPFDOTTERBLUME, TROLLBLUME], [FARN], [BRENNNESSEL], null,
  [LEBERBLUEMCHEN, GLOCKENBLUME_PFIRSICH, GLOCKENBLUME_RUND], [KORNBLUME, ENZIAN], [WIESENSALBEI, HERBSTZEITLOSE, KUHSCHELLE], [KNABENKRAUT, HEIDEKRAUT], [ALPENVEILCHEN, ALMRAUSCH]];
const MISCHUNG = [[1, 0, 2], [1, 0, 0, 3], [2, 0, 3], [4, 3, 6], [6, 5, 7], [8, 0, 9], [9, 7, 12], [10, 9, 12], [11, 0, 12], [13, 5, 12], [14, 13, 15], [15, 0, 5]];   // Ergebnis, dann die Zutaten
export const REZEPTE = [];
export const GRUPPEN = ['Bauen', 'Einrichtung', 'Werkzeuge', 'Essen', 'Türen und Leitern', 'Treppen', 'Stufen', 'Mauern', 'Glas', 'Farbstoffe', 'Wolle und Betten'];
let gruppe = 0;
function rezept(id, anzahl, muster, zeichen, formlos = false) {
  const b = Math.max(...muster.map(z => z.length)), h = muster.length, felder = [], zutaten = [];
  for (const z of muster) for (let x = 0; x < b; x++) felder.push(z[x] && z[x] !== '.' ? [].concat(zeichen[z[x]]) : null);
  for (const k in zeichen) { const was = [].concat(zeichen[k]); zutaten.push({ was, n: muster.join('').split(k).length - 1, name: was.length > 1 ? SAMMELNAME.get(was[0]) : DINGE[was[0]].name }); }
  REZEPTE.push({ id, anzahl, b, h, felder, formlos, bank: b > 2 || h > 2, zutaten, gruppe });
}
rezept(EICHENBRETTER, 4, ['A'], { A: EICHENSTAMM });
rezept(BIRKENBRETTER, 4, ['A'], { A: BIRKENSTAMM });
rezept(TANNENBRETTER, 4, ['A'], { A: TANNENSTAMM });
rezept(FICHTENBRETTER, 4, ['A'], { A: FICHTENSTAMM });
rezept(BUCHEBRETTER, 4, ['A'], { A: BUCHESTAMM });
rezept(LAERCHEBRETTER, 4, ['A'], { A: LAERCHESTAMM });
rezept(ZIRBEBRETTER, 4, ['A'], { A: ZIRBESTAMM });
rezept(FOEHREBRETTER, 4, ['A'], { A: FOEHRESTAMM });
rezept(WEIDEBRETTER, 4, ['A'], { A: WEIDESTAMM });
rezept(ERLEBRETTER, 4, ['A'], { A: ERLESTAMM });
rezept(AHORNBRETTER, 4, ['A'], { A: AHORNSTAMM });
rezept(STOCK, 4, ['A', 'A'], { A: BRETTER });
rezept(STOCK, 6, ['A'], { A: [TOTHOLZ, MOOSSTAMM] });
rezept(STEINZIEGEL, 4, ['AA', 'AA'], { A: STEIN });
rezept(SANDSTEIN, 1, ['AA', 'AA'], { A: SAND });
rezept(MOOS_BRUCHSTEIN, 1, ['AB'], { A: BRUCHSTEIN, B: MOOSBLOCK }, true);
STOFFE.forEach((s, i) => { if (s && !s[1] && !istGlas(i)) { const id = stoffblock(i); if (s[3] === 'moos') rezept(id, 1, ['AB'], { A: STEINZIEGEL, B: MOOSBLOCK }, true); else rezept(id, 4, ['AA', 'AA'], { A: s[4] }); } });
rezept(KUPFERBLOCK, 1, ['AAA', 'AAA', 'AAA'], { A: KUPFERBARREN });
rezept(EISENBLOCK, 1, ['AAA', 'AAA', 'AAA'], { A: EISENBARREN });
rezept(GOLDBLOCK, 1, ['AAA', 'AAA', 'AAA'], { A: GOLDBARREN });
gruppe = 1;
rezept(WERKBANK, 1, ['AA', 'AA'], { A: BRETTER });
rezept(FACKEL, 4, ['K', 'S'], { K: KOHLE, S: STOCK });
rezept(OFEN, 1, ['AAA', 'A.A', 'AAA'], { A: FELS });
rezept(TRUHE, 1, ['AAA', 'A.A', 'AAA'], { A: BRETTER });
rezept(BETTEN[0], 1, ['WWW', 'AAA'], { W: WOLLE, A: BRETTER });
rezept(ZAUN, 4, ['ASA', 'ASA'], { A: BRETTER, S: STOCK });
rezept(ZAUNTOR, 1, ['SAS', 'SAS'], { A: BRETTER, S: STOCK });
rezept(BOOT, 1, ['A.A', 'AAA'], { A: BRETTER });
gruppe = 2;
rezept(ANGEL, 1, ['..S', '.SW', 'S.W'], { S: STOCK, W: WOLLEN });
rezept(EIMER, 1, ['A.A', '.A.'], { A: EISENBARREN });
rezept(SCHERE, 1, ['.A', 'A.'], { A: EISENBARREN });
[BRETTER, FELS, EISENBARREN, KRISTALLERZ].forEach((stoff, i) => {
  const z = { A: stoff, S: STOCK };
  rezept(werkzeug(i + 1, HACKE), 1, ['AAA', '.S.', '.S.'], z);
  rezept(werkzeug(i + 1, AXT), 1, ['AA', 'AS', '.S'], z);
  rezept(werkzeug(i + 1, SCHAUFEL), 1, ['A', 'S', 'S'], z);
  rezept(werkzeug(i + 1, SCHWERT), 1, ['A', 'A', 'S'], z);
  rezept(werkzeug(i + 1, FELDHACKE), 1, ['AA', '.S', '.S'], z);
});
gruppe = 3;
rezept(BROT, 1, ['AAA'], { A: WEIZEN });
rezept(APFELSTRUDEL, 1, ['AAA', 'WWW'], { A: APFEL, W: WEIZEN });
rezept(KAISERSCHMARRN, 1, ['EME', 'WPW'], { E: HUEHNEREI, M: MILCHEIMER, W: WEIZEN, P: PREISELBEEREN });

gruppe = 4; STOFFE.slice(0, HOELZER.length).forEach((s, i) => { rezept(BAU_AB + (i | TUER << 6), 3, ['AA', 'AA', 'AA'], { A: s[1] }); });
STOFFE.slice(0, HOELZER.length).forEach((s, i) => { rezept(BAU_AB + (i | KLAPPE << 6), 2, ['AAA', 'AAA'], { A: s[1] }); });
STOFFE.slice(0, HOELZER.length).forEach((s, i) => { rezept(BAU_AB + (i | LEITER << 6), 4, ['S.S', 'SAS', 'S.S'], { S: STOCK, A: s[1] }); });
gruppe = 7; STOFFE.forEach((s, i) => { if (s && def[BAU_AB + (i | MAUER << 6)]) rezept(BAU_AB + (i | MAUER << 6), 6, ['AAA', 'AAA'], { A: stoffblock(i) }); });
gruppe = 8; {
  const bunt = [GLAS, ...FARBEN.map((_, i) => stoffblock(BUNTGLAS + i))], scheibe = i => BAU_AB + (KLARGLAS + i | SCHEIBE << 6);
  bunt.forEach((g, i) => rezept(scheibe(i), 16, ['AAA', 'AAA'], { A: g }));
  FARBEN.forEach((_, i) => rezept(bunt[i + 1], 8, ['AAA', 'AFA', 'AAA'], { A: bunt.filter((_, j) => j !== i + 1), F: FARBE_AB + i }));
  FARBEN.forEach((_, i) => rezept(scheibe(i + 1), 8, ['AAA', 'AFA', 'AAA'], { A: bunt.map((_, j) => scheibe(j)).filter((_, j) => j !== i + 1), F: FARBE_AB + i }));
}
gruppe = 9;
FARBQUELLE.forEach((q, i) => { if (q) for (const b of q) rezept(FARBE_AB + i, 1, ['A'], { A: b }); });
for (const [aus, ...teile] of MISCHUNG) { const z = {}; let m = ''; teile.forEach(t => { const b = 'ABCDEFGHIJKLMNOP'[t]; m += b; z[b] = FARBE_AB + t; }); rezept(FARBE_AB + aus, teile.length, m.length > 2 ? [m.slice(0, 2), m.slice(2)] : [m], z, true); }
gruppe = 10;
FARBEN.forEach((_, i) => rezept(WOLLEN[i], 1, ['WF'], { W: WOLLEN.filter((_, j) => j !== i), F: FARBE_AB + i }, true));
FARBEN.forEach((_, i) => rezept(WOLLEN[i], 8, ['WWW', 'WFW', 'WWW'], { W: WOLLEN.filter((_, j) => j !== i), F: FARBE_AB + i }));
FARBEN.forEach((_, i) => { if (i) rezept(BETTEN[i], 1, ['WWW', 'AAA'], { W: WOLLEN[i], A: BRETTER }); });
FARBEN.forEach((_, i) => rezept(BETTEN[i], 1, ['BF'], { B: BETTEN.filter((_, j) => j !== i), F: FARBE_AB + i }, true));
gruppe = 5; STOFFE.forEach((s, i) => { if (s && !istGlas(i)) rezept(BAU_AB + (i | TREPPE << 6), 4, ['A..', 'AA.', 'AAA'], { A: stoffblock(i) }); });
gruppe = 6; STOFFE.forEach((s, i) => { if (s && !istGlas(i)) rezept(BAU_AB + (i | STUFE_ << 6), 6, ['AAA'], { A: stoffblock(i) }); });

// Ofen
export const SCHMELZEN = new Map([[KUPFERERZ, KUPFERBARREN], [EISENERZ, EISENBARREN], [GOLDERZ, GOLDBARREN],
  [FLEISCH_ROH, FLEISCH_GEBRATEN], [SAND, GLAS], [LEHM, LEHMZIEGEL], [BRUCHSTEIN, STEIN], [ERDAPFEL, OFENERDAPFEL],
  ...FISCHNAMEN.map((_, i) => [FISCH_ROH + i, FISCH_GEBRATEN + i]), ...HOLZARTEN.map(h => [h, KOHLE])]);   // aus Stämmen wird Holzkohle
export const SCHMELZZEIT = 8;                                 // Sekunden je Stück
export const BRENNSTOFF = new Map([[KRISTALLERZ, 320], [KOHLE, 64], [TORF, 24], ...HOLZARTEN.map(h => [h, 16]), ...BRETTER.map(b => [b, 12]), ...HOELZER.flatMap((_, i) => [[TREPPE, 12], [STUFE_, 6], [TUER, 8], [KLAPPE, 12], [LEITER, 6]].map(([art, s]) => [BAU_AB + (i | art << 6), s])), [ZAUN, 8], [ZWEIGE, 4], [STOCK, 4]]); // Brenndauer in Sekunden

// Womit beim Essen gekrümelt wird und was dabei knackt
const kr = (ids, ...k) => ids.map(i => [i, k]);
export const KRUEMEL = Object.fromEntries([...kr([APFEL], 'weizen3', 'rot'), ...kr([HEIDELBEEREN, BROMBEEREN], 'tiefenschiefer', 'heidelbeere'), ...kr([PREISELBEEREN, HIMBEEREN], 'rot', 'klatschmohn'), ...kr([KAROTTE], 'kuerbis_seite'), ...kr([ERDAPFEL, OFENERDAPFEL], 'sandstein', 'lehm'), ...kr([BROT, APFELSTRUDEL], 'eiche_bretter', 'weizen3'), ...kr([KAISERSCHMARRN], 'weizen3', 'weiss'),
  ...kr([FLEISCH_ROH], 'rot', 'lehmziegel'), ...kr([FLEISCH_GEBRATEN], 'grobe_erde', 'laerche_rinde'), ...kr([0, 1, 2, 3].map(i => FISCH_ROH + i), 'kalzit', 'lehmziegel'), ...kr([0, 1, 2, 3].map(i => FISCH_GEBRATEN + i), 'sandstein', 'grobe_erde'), ...kr([MILCHEIMER], 'weiss'), ...kr([HONIG], 'kuerbis_seite', 'weizen3')]);
export const KNUSPRIG = new Set([APFEL, KAROTTE, ERDAPFEL, BROT, APFELSTRUDEL]);

export const TAGESLAENGE = 1200;  // 20 Minuten
// Namen der Biome, Reihenfolge wie die Nummern in welt-gen.js
export const BIOME = ['Wiese', 'Wald', 'Berge', 'Wüste', 'Schneegebiet', 'Seenlandschaft', 'Moor', 'Weitläufige Wiesen', 'Hügelland', 'Alpen', 'Gletscher', 'Fichtenwald', 'Schilfgürtel', 'Buchenwald', 'Mischwald', 'Auwald', 'Zirben- und Lärchenwald', 'Alm', 'Föhrenwald', 'Trockensteppe', 'Streuobstwiese'];

// Schwierigkeitsgrade: Schaden durch Gegner, Gegner zugleich, Hungertempo, Leben, unter das Hungern nicht drückt
export const GRADE = [
  { name: 'Friedlich', schaden: 0, gegner: 0, hunger: 0, rest: 20, sturz: 0 },
  { name: 'Leicht', schaden: 0.5, gegner: 3, hunger: 1, rest: 10, sturz: 0.6 },
  { name: 'Normal', schaden: 1, gegner: 6, hunger: 1, rest: 0, sturz: 1 },
  { name: 'Schwer', schaden: 1.5, gegner: 10, hunger: 1.5, rest: 0, sturz: 1.2 }];
export const NORMAL = 2;

// Womit man Tiere anlockt und füttert: Nummer der Art wie in TIERNAMEN -> Futter. Was hier fehlt, lässt sich nicht züchten.
const WURZELN = [KAROTTE, ERDAPFEL], FISCHE = [0, 1, 2, 3].map(i => FISCH_ROH + i), BEEREN = [HEIDELBEEREN, PREISELBEEREN, HIMBEEREN, BROMBEEREN];
export const FUTTER = { 0: [APFEL, KAROTTE], 1: [KAROTTE, LOEWENZAHN], 2: [...WURZELN, APFEL], 3: [WEIZEN], 4: [WEIZEN], 5: [WEIZENSAMEN], 6: [FLEISCH_ROH, ...BEEREN], 7: [APFEL, ...BEEREN], 8: [WEIZENSAMEN, BROT], 18: [WEIZEN, APFEL], 19: [KAROTTE, LOEWENZAHN], 20: [WEIZEN, APFEL],
  21: [WEIZENSAMEN, APFEL], 24: FISCHE, 25: [APFEL, KAROTTE], 29: [APFEL, ...BEEREN], 31: [HEIDELBEEREN, PREISELBEEREN] };
