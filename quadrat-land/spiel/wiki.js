// Das Wiki: erklärt das Spiel. Rezepte, Schmelzen, Essen, Futter und Tiere kommen aus den Spieldaten und sind dadurch immer aktuell.
import * as D from './daten.js';
import { ARTEN } from './modelle.js';

const neu = (art, klasse, text) => { const e = document.createElement(art); if (klasse) e.className = klasse; if (text !== undefined) e.textContent = text; return e; };
const minuten = s => s < 100 ? Math.round(s) + ' Sekunden' : (Math.round(s / 30) / 2).toLocaleString('de-DE') + ' Minuten', name = id => D.DINGE[id].name;
// Wo Tiere leben, die nicht an eine einzelne Landschaft gebunden sind
const ORT = { 8: 'Seen, Flüsse und Moor', 9: 'nachts in Wäldern und im Gebirge, im Rudel', 10: 'nachts in Wäldern und im Gebirge', 14: 'Bäche, Flüsse und klare Bergseen', 15: 'Flüsse und Seen', 16: 'Seen, Moor und Schilf', 17: 'Seen, Moor und Schilf', 22: 'flache Ufer und Schilfgürtel', 23: 'an Bienenstöcken und auf Blumen in der Nähe', 24: 'Bäche, Flüsse und Auwald, jede Familie mit eigenem Revier', 27: 'feuchte Wiesen, Auwald und Schilfgürtel', 28: 'Ufer, Moor und Schilfgürtel', 32: 'Blumenwiesen bei Tag' };

export class Wiki {
  // tu: { taste(aktion) → Beschriftung, hilfe() → Liste der Chatbefehle }
  constructor(lage, tu) { this.lage = lage; this.tu = tu; this.jetzt = 0; this.fertig = false; this.liste = document.getElementById('wListe'); this.blatt = document.getElementById('wBlatt'); this.suche = document.getElementById('wSuche'); this.suche.oninput = () => this.zeige(); }
  // --- Bausteine ---
  bild(id, gross) { const b = neu('div', 'symbol mini' + (gross ? ' gross' : '')); b.style.backgroundPosition = this.lage[id]; b.title = name(id); return b; }
  p(text) { return neu('p', '', text); }
  h(text) { return neu('h3', '', text); }
  punkte(...t) { return t.map(x => neu('div', 'wpunkt', x)); }
  zeile(ids, titel, text, rechts) { const z = neu('div', 'wzeile'), b = neu('div', 'wbilder'), t = neu('div', 'wtext'); for (const id of [].concat(ids)) b.append(this.bild(id)); t.append(neu('b', '', titel)); if (text) t.append(neu('span', '', text)); z.append(b, t); if (rechts) z.append(neu('div', 'wrechts', rechts)); return z; }
  rezept(r) {
    const z = neu('div', 'wzeile wrezept'), g = neu('div', 'wgitter'), t = neu('div', 'wtext'), n = Math.max(r.b, r.h); g.style.gridTemplateColumns = `repeat(${n},22px)`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const f = neu('div', 'wfach'), was = y < r.h && x < r.b ? r.felder[y * r.b + x] : null; if (was) f.append(this.bild(was[0])); g.append(f); }
    t.append(neu('b', '', name(r.id) + (r.anzahl > 1 ? ' × ' + r.anzahl : '')), neu('span', '', r.zutaten.map(q => `${q.n} ${q.name}`).join(', ') + (r.formlos ? ' (Anordnung egal)' : '')));
    z.append(g, neu('div', 'zeiger klein'), this.bild(r.id, true), t, neu('div', 'wrechts', r.bank ? 'Werkbank' : 'überall')); return z;
  }

  // --- Kapitel ---
  kapitel() {
    const n = a => this.tu.taste(a), p = t => this.p(t), h = t => this.h(t), P = (...t) => this.punkte(...t), Z = (...a) => this.zeile(...a), werk = (st, art) => D.werkzeug(st, art);
    return [
      ['Erste Schritte', () => [
        p('Quadrat-Land ist eine Landschaft nach österreichischem Vorbild, die in jeder Welt neu entsteht. Du baust ab, was du siehst, machst Werkzeug daraus und richtest dich ein, wie es dir gefällt.'),
        h('Der erste Tag'), ...P(
          'Halte die linke Maustaste auf einen Baumstamm, bis er zerfällt. Lauf über das Stück, dann liegt es in deinem Inventar.',
          `Öffne mit ${n('inventar')} das Inventar und mach aus dem Stamm Bretter, aus vier Brettern eine Werkbank.`,
          'Stell die Werkbank auf und klick sie mit der rechten Maustaste an. Dort baust du aus Brettern und Stöcken die erste Holzspitzhacke.',
          'Mit ihr holst du Bruchstein und Kohle. Acht Steine im Ring ergeben einen Ofen, Kohle und Stock ergeben Fackeln.',
          'Bau vor dem Abend einen Unterstand. Nachts sind Wölfe und Bären unterwegs, außer auf dem Schwierigkeitsgrad Friedlich.',
          'Drei Schafe geben genug Wolle für ein Bett. Damit überspringst du die Nacht und beginnst nach einem Tod dort neu.'),
        h('Was dann?'), ...P('Ein Feld mit Weizen und eine eingezäunte Weide sorgen dafür, dass immer genug zu essen da ist.', 'Eisen und Kristall findest du tief unter der Erde. Je besser das Werkzeug, desto schneller geht alles.', 'Mit dem Boot kommst du auf Seen und Flüssen am schnellsten voran.')]],
      ['Steuerung', () => [
        ...[[`${n('vor')} ${n('links')} ${n('zurueck')} ${n('rechts')}`, 'Bewegen; im Boot rudern und lenken'], ['Maus', 'Umsehen'], [n('springen'), 'Springen, im Wasser auftauchen. Im Kreativmodus zweimal kurz: fliegen, dann halten: steigen'], [n('sprinten'), `Sprinten, auch beim Schwimmen (oder zweimal kurz ${n('vor')}, das geht auch im Flug). Im Flug: sinken und landen. Im Boot: aussteigen`], [n('sinken'), 'Tauchen und im Flug sinken'],
          ['Linke Maustaste', 'Halten: abbauen. Klicken: angreifen'], ['Rechte Maustaste', 'Setzen, benutzen, füttern. Beim Essen gedrückt halten'], ['Mittlere Maustaste', 'Den Block, das Tier oder das Boot vor dir in die Schnellleiste holen. Im Überleben nur, wenn du es schon im Inventar hast'], [n('inventar'), 'Inventar'], [n('werfen'), 'Wegwerfen: eines, mit Strg den ganzen Stapel. Auch über einem Feld im Inventar. Was am Mauszeiger hängt, wirfst du weg, indem du neben das Fenster klickst (rechts: eines)'], [`${n('fach1')} bis ${n('fach9')}, Mausrad`, 'Feld der Schnellleiste wählen'], ['Strg und Mausrad', 'Im Kreativmodus beim Fliegen: schneller (nach vorne) oder langsamer (nach hinten), bis zum Sechsfachen'], [n('ansicht'), 'Ansicht: aus den Augen, von hinten, von vorne'], [n('chat'), 'Chat und Befehle'], [n('foto'), 'Screenshot'], [n('leistung'), 'Koordinaten, Landschaft und Auslastung'], ['Esc', 'Pause']].map(([a, b]) => { const z = neu('div', 'wzeile'), t = neu('div', 'wtaste', a), u = neu('div', 'wtext', b); z.append(t, u); return z; }),
        p('Alle Tasten lassen sich unter Einstellungen, Tastatur ändern.')]],
      ['Herstellen', () => [
        p('Rezepte mit höchstens zwei mal zwei Feldern gehen direkt im Inventar, größere an der Werkbank. Ein Klick auf ein Rezept in der Liste legt die Zutaten von selbst ins Raster. Wo Bretter stehen, passt jede Holzart, wo Stein steht, fast jedes Gestein.'),
        ...D.GRUPPEN.flatMap((g, i) => [h(g), ...D.REZEPTE.filter(r => r.gruppe === i).map(r => this.rezept(r))])]],
      ['Ofen', () => [
        p(`Leg oben hinein, was gebraten oder geschmolzen werden soll, unten den Brennstoff. Ein Stück dauert ${D.SCHMELZZEIT} Sekunden. Der Ofen arbeitet weiter, während du unterwegs bist.`),
        h('Was herauskommt'), ...[...D.SCHMELZEN].filter(([, b]) => b !== D.KOHLE).map(([a, b]) => Z([a, b], name(b), 'aus ' + name(a))), Z([D.EICHENSTAMM, D.KOHLE], 'Kohle', 'aus jedem Baumstamm (Holzkohle)'),
        h('Brennstoff'), ...[...D.BRENNSTOFF].filter(([a], i, l) => l.findIndex(([, s]) => s === D.BRENNSTOFF.get(a)) === i).map(([a, s]) => Z(a, D.STAMM[a] ? 'Jeder Stamm' : a === D.EICHENBRETTER || /bretter$/.test(name(a)) ? 'Alle Bretter' : name(a), `brennt ${minuten(s)}`, `${(s / D.SCHMELZZEIT).toLocaleString('de-DE')} Stück`))]],
      ['Werkzeug und Abbauen', () => [
        p('Jeder Block hat ein passendes Werkzeug. Mit dem richtigen geht es viel schneller, und Gestein und Erz geben nur dann etwas her. Werkzeug nutzt sich nicht ab.'),
        Z(werk(1, 0), 'Spitzhacke', 'Gestein, Erze, Ziegel, Metall, Ofen'), Z(werk(1, 1), 'Axt', 'Holz, Bretter, Truhe, Werkbank, Zäune'), Z(werk(1, 2), 'Schaufel', 'Erde, Sand, Kies, Lehm, Schnee'), Z(werk(1, 4), 'Feldhacke', 'macht aus Gras und Erde einen Acker'), Z(werk(1, 3), 'Schwert', 'der meiste Schaden gegen Wölfe und Bären'), Z(D.SCHERE, 'Schere', 'schert Schafe, erntet Honig'),
        h('Stufen'), ...[1, 2, 3, 4].map(st => Z(werk(st, 0), D.STUFEN[st].name, `${D.STUFEN[st].tempo}-mal so schnell wie die Hand · Schwert ${3 + st * 2} Schaden`)),
        h('Welche Hacke für welches Erz?'), ...[[D.KOHLEERZ, 'bis weit hinauf ins Gebirge'], [D.KUPFERERZ, 'unter Höhe 76'], [D.EISENERZ, 'unter Höhe 62, im Hochgebirge auch darüber'], [D.GOLDERZ, 'unter Höhe 32'], [D.KRISTALLERZ, 'unter Höhe 18, sehr selten']].map(([e, wo]) => Z(e, name(e), wo, 'ab ' + D.STUFEN[D.BLOECKE[e].stufe].name)),
        p(`Die Höhe zeigt ${n('leistung')} an. In großen Höhlen liegen viele Erze offen, nimm Fackeln mit.`),
        h('Gut zu wissen'), ...P('Sand und Kies fallen, wenn darunter nichts mehr ist.', 'Fällst du den ganzen Stamm, verwelkt das Laub nach und nach und lässt Setzlinge und Stöcke fallen. Laub, das du selbst gesetzt hast, bleibt.')]],
      ['Wasser und Eimer', () => [Z(D.WASSEREIMER, 'Wassereimer', 'mit dem leeren Eimer aus einer Quelle geschöpft'), ...P('Ausgegossenes Wasser ist eine Quelle. Es fließt bis zu sieben Blöcke weit und nimmt dabei den Weg zur nächsten Kante.', 'Über Kanten fällt es in die Tiefe und breitet sich unten wieder aus.', 'Schöpfst du die Quelle weg, versiegt alles, was aus ihr geflossen ist. Fließendes Wasser selbst passt nicht in den Eimer.', 'Zwischen zwei Quellen entsteht eine neue. So baust du einen Brunnen, der nie leer wird.', 'Die Strömung nimmt dich, Tiere, Boote und liegende Sachen mit und spült Blumen, Gräser und Fackeln weg.', 'Seen, Flüsse und Bäche laufen auch in Löcher nach, die du daneben gräbst.')]],
      ['Leben und Essen', () => [
        p('Links über der Schnellleiste stehen deine Herzen, rechts die Brezeln für den Hunger. Halte die rechte Maustaste gedrückt, um zu essen. Bist du fast satt, heilen deine Wunden von selbst. Ist der Hunger ganz leer, verlierst du Leben. Laufen und vor allem Sprinten machen hungrig.'),
        p('Wer tief fällt, verletzt sich: ab etwa vier Blöcken, auf Laub, Schnee, Wolle und Betten nur halb so stark, im Wasser gar nicht. Unter Wasser zeigen Blasen, wie lange die Luft reicht.'),
        h('Was wie satt macht'), ...D.DINGE.filter(d => d && d.nahrung).sort((a, b) => b.nahrung - a.nahrung).map(d => Z(d.id, d.name, '', `${(d.nahrung / 2).toLocaleString('de-DE')} Brezeln`))]],
      ['Felder und Bäume', () => [
        Z([werk(1, 4), D.WEIZENSAMEN, D.WEIZEN], 'Vom Samen zum Brot', 'hacken, säen, wachsen lassen, ernten'), ...P(
          'Samen, Karotten und Erdäpfel stecken manchmal in Gräsern: einfach Gras abbauen.', 'Klick mit der Feldhacke rechts auf Gras oder Erde, dann wird daraus ein Acker.', 'Liegt Wasser höchstens vier Blöcke entfernt, bleibt der Acker feucht und dunkel. Auch Regen macht ihn nass. Feucht wächst alles gut doppelt so schnell.',
          'Klick mit Samen, Karotte oder Erdapfel auf den Acker. Pflanzen brauchen Licht, eine Fackel genügt.', 'Reif sieht man es: goldene Ähren, orange Karotten, helle Knollen am Boden. Wer zu früh erntet, bekommt nur das Saatgut zurück.', 'Auf feuchtem Boden dauert es von der Saat bis zur Ernte im Mittel sechs bis sieben Minuten, Schlafen spult vor.', 'Ein trockener, leerer Acker wird mit der Zeit wieder zu Erde.'),
        h('Bäume pflanzen'), Z([D.JUNGFICHTE, D.JUNGBUCHE], 'Setzlinge', 'fallen aus Laub und Nadeln'), ...P('Setz sie auf Erde oder Gras und lass nach oben Platz. Nach etwa vier bis fünf Minuten im Licht steht ein Baum.', 'Aus Apfellaub fallen Äpfel, auch aus den Bäumen der Streuobstwiese.')]],
      ['Tiere züchten', () => [
        p('Fast alle friedlichen Tiere lassen sich füttern und vermehren. Halte ihr Futter in der Hand: Sie werden neugierig und kommen dir nach. Scheue Tiere wie Rehe brauchen Ruhe, geh langsam und renne nicht.'),
        h('So geht es'), ...P('Bau eine Weide aus Zäunen mit einem Zauntor. Über Zäune kommst nur du: Tiere springen nicht darüber.', 'Lock zwei Tiere derselben Art mit dem Futter hinein und schließ das Tor.', 'Gib beiden mit der rechten Maustaste je ein Stück Futter. Herzen steigen auf und sie gehen aufeinander zu.', 'Kurz darauf steht ein Jungtier da. Es folgt seinen Eltern und ist nach einem Tag im Spiel (20 Minuten) erwachsen. Jedes Stück Futter macht es schneller groß.', 'Die Eltern brauchen danach fünf Minuten Pause.', 'Gefütterte Tiere sind zahm: Sie laufen nicht mehr vor dir davon, bleiben in der Gegend und werden gespeichert. Futter heilt sie auch.'),
        h('Wer frisst was?'), ...Object.keys(D.FUTTER).map(k => Z([D.EI_AB + +k, ...D.FUTTER[k]], ARTEN[k].name, D.FUTTER[k].map(name).join(', '))),
        h('Was Tiere geben'), Z([D.SCHERE, D.WOLLE], 'Wolle', 'Schaf mit der Schere scheren: ein bis drei Stück, sie wächst in gut vier Minuten nach'), Z([D.EIMER, D.MILCHEIMER], 'Milch', 'Kuh mit leerem Eimer melken, alle vier Minuten'), Z(D.HUEHNEREI, 'Eier', 'legen Hühner alle fünf bis zehn Minuten'), Z([D.SCHERE, D.HONIG], 'Honig', 'Bienenstock mit der Schere ernten, nach sieben Minuten ist er wieder voll'), Z(D.FLEISCH_ROH, 'Fleisch', 'gibt nur ein erwachsenes Tier, gebraten macht es viel satter'),
        p('Bienenstöcke hängen etwa an jedem fünfundzwanzigsten Baum. Hör auf das Summen.')]],
      ['Angeln', () => [
        Z(D.ANGEL, 'Angel', 'aus drei Stöcken und zwei Wolle'), ...P('Wirf den Schwimmer mit der rechten Maustaste ins Wasser. Das geht vom Ufer und vom Boot aus.', 'Warte. Kleine Zupfer zählen noch nicht.', 'Zieht eine Spur aus Bläschen auf den Schwimmer zu, ist ein Fisch im Anmarsch.', 'Taucht der Schwimmer mit einem lauten Platschen unter, hol sofort ein: noch einmal rechts klicken. Du hast gut eine Sekunde.', 'Bei Regen beißen die Fische schneller.'),
        h('Was wo beißt'), Z(D.FISCH_ROH, 'Forelle', 'Bäche und Bergseen, Alpen, Zirbenwald'), Z(D.FISCH_ROH + 1, 'Lachs', 'Bergflüsse und kalte Gegenden'), Z(D.FISCH_ROH + 2, 'Hecht', 'Seen, Schilf, Moor'), Z(D.FISCH_ROH + 3, 'Karpfen', 'warme Seen, Moor, Auwald'), p('Schwimmt ein Fisch sichtbar in der Nähe, beißt genau dieser. Manchmal hängt auch nur ein Stock am Haken, ganz selten ein kleiner Schatz.')]],
      ['Boote', () => [Z(D.BOOT, 'Boot', 'aus fünf Brettern an der Werkbank'), ...P('Klick mit dem Boot in der Hand rechts auf das Wasser.', 'Steig mit einem Rechtsklick ein.', `${n('vor')} rudert vorwärts, ${n('zurueck')} rückwärts, ${n('links')} und ${n('rechts')} drehen.`, `Mit ${n('sprinten')} steigst du aus, am liebsten gleich ans Ufer.`, 'Ein paar Schläge mit der linken Maustaste, und du kannst das Boot wieder mitnehmen.', 'An Land kommt es kaum vom Fleck.')]],
      ['Tierlexikon', () => [
        p('Jede Art hat ihren eigenen Lebensraum und Tagesablauf: Sie weiden, trinken, ruhen, spielen, wachen und schlafen. Wer sich leise nähert, sieht mehr. Eichhörnchen flüchten auf Bäume, Murmeltiere pfeifen und verschwinden im Bau, Igel rollen sich ein, Füchse jagen Hasen.'),
        ...ARTEN.map((a, k) => Z(D.EI_AB + k, a.name, ORT[k] || a.biome.map(b => D.BIOME[b[0]]).join(', '), a.boese ? 'gefährlich' : D.FUTTER[k] ? 'züchtbar' : ''))]],
      ['Landschaften', () => {
        const wer = i => ARTEN.filter(a => a.biome && a.biome.some(b => b[0] === i)).map(a => a.name);
        return [p(`Einundzwanzig Landschaften gehen fließend ineinander über. Welche gerade um dich ist, zeigt ${n('leistung')}.`), ...D.BIOME.map((b, i) => Z([], b, wer(i).length ? 'Hier leben: ' + wer(i).join(', ') : 'Hier leben Wasser- und Ufertiere'))];
      }],
      ['Tag, Nacht und Wetter', () => [...P('Ein Tag dauert 20 Minuten, zur Hälfte Tag, zur Hälfte Nacht.', 'Nachts kommen Wölfe und Bären. Licht hilft beim Sehen, sicher ist nur ein geschlossener Raum.', 'Regen zieht in warmen Gegenden auf, im Gebirge und im Norden fällt er als Schnee.', 'Uhu, Igel, Dachs und Fuchs sind in der Dämmerung und nachts am ehesten zu sehen, Bienen und Schmetterlinge nur bei Tag.'),
        h('Betten'), Z(D.bettVon(0), 'Bett', 'aus drei Wolle und drei Brettern an der Werkbank'), ...P('Ein Rechtsklick macht das Bett zu deinem Startpunkt.', 'Nachts schläfst du darin bis zum Morgen. Felder, Setzlinge und Tiere haben in dieser Zeit weitergemacht.')]],
      ['Bauen', () => [
        p('Aus jeder Holzart und jedem Gestein gibt es Treppen und Stufen, aus Holz dazu Türen, Falltüren und Leitern, aus Gestein Mauern. Alles entsteht an der Werkbank.'),
        ...[D.STEINZIEGEL, D.bauDing(D.zusatz(17, D.TREPPE)), D.bauDing(D.zusatz(3, D.STUFE_)), D.bauDing(D.zusatz(6, D.TUER)), D.bauDing(D.zusatz(0, D.KLAPPE))].map(id => this.rezept(D.REZEPTE.find(r => r.id === id))),
        ...P('Vier gleiche Steine im Quadrat ergeben Steinziegel, das geht auch mit Granit, Diorit, Kalkstein und den anderen Gesteinen.', 'Treppen steigen in deine Blickrichtung. Zeigst du auf die obere Hälfte einer Wand oder an eine Decke, stehen sie auf dem Kopf. An Ecken verbinden sie sich von selbst.', 'Stufen liegen unten oder oben im Feld. Zwei gleiche übereinander werden ein ganzer Block.', 'Über Treppen und Stufen gehst du ohne zu springen, Tiere auch.', 'Türen brauchen festen Boden. Zwei nebeneinander werden zur Doppeltür und gehen gemeinsam auf. Durch offene Türen und Zauntore gehen auch Tiere, geschlossene halten sie auf.', 'Falltüren hängen an der Seite, an die du sie setzt.', `Leitern hängen an einer Wand. Geh gegen die Leiter oder halte ${n('springen')}, um zu steigen. Lässt du los, rutschst du langsam hinunter, mit ${n('sinken')} hältst du dich fest. Klickst du mit einer Leiter auf eine Leiter, wird sie länger.`, 'Mauern verbinden sich mit Mauern, Zäunen, Toren und Blöcken. Kein Landtier kommt darüber.', 'Fackeln halten an der geschlossenen Rückseite von Treppen und oben auf Mauern.')]],
      ['Glas und Farben', () => [
        p('Aus sechs Glasblöcken werden 16 Glasscheiben. Scheiben verbinden sich miteinander und mit den Blöcken daneben.'),
        this.rezept(D.REZEPTE.find(r => r.id === D.BAU_AB + (D.KLARGLAS | D.SCHEIBE << 6))), this.rezept(D.REZEPTE.find(r => r.id === D.BAU_AB + (D.BUNTGLAS + 12 | D.GANZ << 6))),
        ...P('Ein Farbstoff färbt acht Blöcke Glas oder acht Scheiben. Schon gefärbtes Glas lässt sich umfärben.', 'Farbstoffe kommen von Blumen und Kräutern: Weiß von Margerite, Schneeglöckchen, Edelweiß und anderen weißen Blüten, Gelb von Löwenzahn, Schlüsselblume, Sumpfdotterblume und Trollblume, Orange von Arnika, Rot vom Klatschmohn, Rosa von Alpenveilchen und Almrausch, Magenta von Knabenkraut und Heidekraut, Violett von Wiesensalbei, Herbstzeitlose und Kuhschelle, Blau von Kornblume und Enzian, Hellblau von Leberblümchen und Glockenblumen.', 'Grün gibt die Brennnessel, Lindgrün der Farn, Braun der Rohrkolben, Schwarz die Kohle.', 'Den Rest mischst du: Schwarz und Weiß ergeben Grau, Grau und Weiß Hellgrau, Grün und Blau Türkis. Auch andere Farben lassen sich mischen, etwa Rot und Gelb zu Orange.'),
        h('Buntes Licht'), ...P('Scheint die Sonne durch buntes Glas, fällt ein Fleck in dieser Farbe auf Boden, Wände und Tiere. Er wandert mit der Sonne.', 'Auch der Raum hinter dem Fenster nimmt die Farbe leicht an. Brennt nachts drinnen eine Fackel, leuchtet die Farbe nach draußen.'),
        h('Wolle und Betten'), this.rezept(D.REZEPTE.find(r => r.id === D.wolleVon(5) && r.bank)), this.rezept(D.REZEPTE.find(r => r.id === D.bettVon(12) && r.bank)), this.rezept(D.REZEPTE.find(r => r.id === D.bettVon(12) && !r.bank)),
        ...P('Wolle färbst du einzeln im Inventar oder acht Stück auf einmal an der Werkbank. Weißer Farbstoff macht bunte Wolle wieder weiß.', 'Wolle lässt sich auch als Block setzen. Wer darauf fällt, verletzt sich nur halb so stark.', 'Drei gleichfarbige Wolle und drei Bretter ergeben ein Bett in dieser Farbe. Ein fertiges Bett färbst du mit einem Farbstoff um.')]],
      ['Inventar und Truhen', () => [...P('Umschalt und Klick schiebt einen Stapel zwischen Truhe und Inventar oder zwischen Inventar und Schnellleiste hin und her.', `Ein Feld fasst ${D.STAPEL} Stück, Werkzeug, Eimer und Boote einzeln.`, 'Stapel teilen: Ein Rechtsklick nimmt die Hälfte auf die Maus, die andere bleibt im Feld. Leg sie ab, wo du magst. Schließt du das Fenster vorher, kommt sie in die Schnellleiste.', 'Verteilen: Stapel aufnehmen und mit gedrückter linker Taste über mehrere Felder ziehen, dann bekommt jedes gleich viel. Mit der rechten Taste bekommt jedes ein Stück.', 'Ein Doppelklick sammelt alle gleichen Stücke zu einem Stapel.', 'Eine Zifferntaste tauscht das Feld unter der Maus mit der Schnellleiste.', 'Ordnen sortiert nach Böden, Gestein, Holz, Pflanzen, Baustoffen, Geräten, Werkzeug und Vorräten.', 'Tipp in das Suchfeld, um etwas zu finden, auch in der Rezeptliste.', 'Zwei Truhen nebeneinander werden zu einer großen.'), Z(D.TRUHE, 'Truhe', '27 Felder, als Doppeltruhe 54')]],
      ['Schwierigkeit und Modus', () => [p('Im Überlebensmodus sammelst du alles selbst. Im Kreativmodus hast du alle Blöcke, kannst fliegen und nimmst keinen Schaden. Beides lässt sich im Pausenmenü jederzeit wechseln.'),
        ...D.GRADE.map((g, i) => Z([], g.name, ['keine Wölfe und Bären, kein Hunger, kein Sturzschaden', 'halber Schaden, Hunger tötet nicht', 'so ist das Spiel gedacht', 'mehr Gegner, mehr Schaden, schneller hungrig'][i]))]],
      ['Chatbefehle', () => [p(`${n('chat')} öffnet den Chat. Befehle beginnen mit einem Schrägstrich, Groß- und Kleinschreibung ist egal.`), ...this.tu.hilfe().map(t => neu('div', 'wpunkt', t))]],
      ['Bild, Ton und Leistung', () => [...P('Licht: vier Stimmungen von schlicht bis stimmungsvoll. Die einfachste ist auch die schnellste.', 'Ruckelt es, hilft zuerst eine kleinere detailgetreue Sicht, dann eine kürzere grobe Fernsicht, dann der Sonnenschatten.', 'Die Landschaft wird in zwei Stufen gezeichnet: bis zu 32 Chunks weit detailgetreu mit jedem Block, dahinter bis zu 6000 Blöcke weit in groben Formen. Beide Weiten stellst du getrennt ein.', 'Texturen: Modern ist fein gezeichnet und wirkt im Licht plastisch, Klassisch ist das einfache Pixelbild.', 'Auflösung automatisch senken: Das Spiel spart von selbst, wenn die Bilder pro Sekunde fallen. Der Schalter steht unter Grafik.', 'Full Bright macht alles hell, auch Höhlen und Nächte.', 'Musik: passt sich an Landschaft und Tageszeit an und macht zwischen den Stücken Pause. Schalter und Lautstärke stehen unter Töne.', `${n('leistung')} zeigt Bilder pro Sekunde und die Auslastung von Prozessor und Grafikkarte.`)]],
    ];
  }

  oeffne() {
    this.liste.textContent = ''; this.blatt.textContent = ''; this.teile = this.kapitel().map(([titel, bau], i) => {
      const b = neu('button', 'ruhig', titel), s = neu('section'); b.type = 'button'; b.onclick = () => { this.suche.value = ''; this.jetzt = i; this.zeige(); this.blatt.scrollTop = 0; }; this.liste.append(b); s.append(neu('h2', '', titel), ...bau()); this.blatt.append(s); return { b, s };
    });
    this.suche.value = ''; this.zeige(); this.blatt.scrollTop = 0;
  }
  zeige() {
    const q = this.suche.value.trim().toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
    this.teile.forEach(({ b, s }, i) => {
      b.setAttribute('aria-pressed', !q.length && i === this.jetzt); let da = 0; const titel = s.firstChild.textContent.toLowerCase();
      for (const e of [...s.children].slice(1)) { const t = e.textContent.toLowerCase(), an = !q.length || (e.tagName !== 'H3' && q.every(w => t.includes(w) || titel.includes(w))); e.style.display = an ? '' : 'none'; if (an) da++; }
      s.style.display = q.length ? (da ? '' : 'none') : i === this.jetzt ? '' : 'none'; if (q.length && da) n++;
    });
    document.getElementById('wNichts').style.display = q.length && !n ? '' : 'none';
  }
}
