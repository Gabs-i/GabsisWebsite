// Hauptprogramm: Zustände, Eingabe, Spieler, Spielschleife.
import * as D from './daten.js';
import { Grafik, STILE } from './grafik.js';
import { Welt } from './welt.js';
import { Farblicht } from './farblicht.js';
import { seedZahl, FASSUNG } from './welt-gen.js';
import { neuerGenerator } from './landschaft.js';
import { bewege, strahl, treffer, kasten, quader, lageBei, frei, nachbarn, traegtBei } from './physik.js';
import { quaderVon, RX as BAUX, RZ as BAUZ } from './bauteile.js';
import { Kreaturen, ARTEN, TUN, KINDZEIT } from './kreaturen.js';
import { Klang } from './klang.js';
import { Speicher } from './speicher.js';
import { Faecher, Truhe, Ofen, Verbund, behaelterAus } from './inventar.js';
import { Splitter } from './splitter.js';
import { Anzeige } from './anzeige.js';
import { Fernsicht, blockfarben } from './fernsicht.js';
import { T as KACHELMASS, FELLE } from './texturen.js';
import { S, FREI, verkleinere } from './stoffe.js';
import { Wetter } from './wetter.js';
import { baueSymbole } from './symbole.js';
import { Fach, Fenster } from './fenster.js';
import { Chat, deute } from './chat.js';
import { Dinge } from './raum.js';
import { Beute } from './beute.js';
import { Figur, merkeHaut } from './figur.js';
import { Hautfenster } from './hautfenster.js';
import { Einstellungen, norm, ladeBelegung } from './einstellungen.js';
import { haelt, setzbar } from './pflanzen.js';
import { Natur, beuteVon, HONIGZEIT, stockSchluessel } from './natur.js';
import { Angel, RUHT as ANGEL_RUHT } from './angeln.js';
import { Boote, SITZTIEFE } from './boot.js';
import { nassBei, stroemung, quelltHier } from './wasser.js';
import { Musik, komponiere } from './musik.js';
import { Wiki } from './wiki.js';
/* global __ARBEITER__ */

const $ = id => document.getElementById(id);
const SEITEN = ['menue', 'neu', 'loeschen', 'laden', 'pause', 'statistik', 'tot', 'einstellungen', 'figur', 'wiki'];
const LUFTZEIT = 18, AUGE = 1.62, REICHWEITE = 5, SCHWERKRAFT = 28, PI2 = Math.PI * 2;
const begrenze = (v, a, b) => v < a ? a : v > b ? b : v;
const glatt = (a, b, x) => { const t = begrenze((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

let anzeige, fernsicht, grafik, welt, gen, kreaturen, fenster, lage, beute, figur, hautfenster, splitter, wetter, natur, angel, boote, farblicht;
const E = new Einstellungen();
const klang = new Klang(), musik = new Musik(klang, (n, m) => welt.arbeiter[welt.arbeiter.length - 1].postMessage({ t: 'instrument', n, m })), speicher = new Speicher(), chat = new Chat();
let zustand = 'menue';                              // menue, laden, spiel, fenster, chat, schlaf, pause, tot
let akte = null;                                    // Datensatz der offenen Welt
let kreativ = false, zeit = 0, behaelter = new Map(), behaelterWeg = [], oefen = [], inv = new Faecher(36), wahl = 0, grad = D.GRADE[D.NORMAL];
let laeuft = false, vorher = 0, ansicht = 0;            // Ansicht: 0 aus den Augen, 1 von hinten, 2 von vorne
const taste = Object.create(null), an = aktion => taste[E.w.tasten[aktion]] === true; let mausL = false, klickL = false, mausR = false, mausNeu = false, mausAb = Infinity;

const spieler = {
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, b: 0.3, h: 1.8, amBoden: false, stoss: false, gier: 0, nick: 0, leben: 20, hunger: 20, fliegt: false,
  heil: 0, darben: 0, schritt: 0, nass: false, kopfNass: false, luft: 1, atem: 0, schwimmt: false, lage: 0, zug: 0, sprint: false, rot: 0, boot: null, tritt: 0.6, hub: 0, klettert: 0, leiter: -1, sprosse: 0,   // tritt: so hohe Stufen nimmt man im Gehen; hub: was die Augen dabei noch nachholen
  verletze(n, dx, dz) {
    if (kreativ || n <= 0 || this.leben <= 0) return;
    this.leben = Math.max(0, this.leben - n); this.vx += dx * 7; this.vz += dz * 7; if (dx || dz) this.vy = Math.max(this.vy, 4.5);
    rot = 1; klang.spiele('schmerz', 0.9, 1);
    if (this.leben <= 0) sterben();
  },
};

// ---------- Anzeige ----------
let rot = 0, meldungZeit = 0, nameZeit = 0, f3 = false, anzStand = -1, anzWahl = -1, anzRot = -1;
const leiste = [];
function melde(text) { $('meldung').textContent = text; $('meldung').style.opacity = 1; meldungZeit = 2.4; }
function hud(dt) {
  if (inv.stand !== anzStand) { anzStand = inv.stand; for (let i = 0; i < 9; i++) leiste[i].zeige(inv.id[i], inv.n[i]); if (wahl === anzWahl) nameZeigen(); }
  if (wahl !== anzWahl) { if (anzWahl >= 0) leiste[anzWahl].e.classList.remove('an'); leiste[wahl].e.classList.add('an'); anzWahl = wahl; nameId = -1; nameZeigen(); }
  if (!kreativ) anzeige.zeige(dt, spieler.leben, spieler.hunger, spieler.luft);
  if (meldungZeit > 0 && (meldungZeit -= dt) <= 0) $('meldung').style.opacity = 0;
  if (nameZeit > 0 && (nameZeit -= dt) <= 0) $('name').style.opacity = 0;
  if (rot > 0) rot = Math.max(0, rot - dt * 2);
  if (rot !== anzRot) { anzRot = rot; $('rot').style.display = rot > 0 ? 'block' : 'none'; $('rot').style.opacity = rot; }
}
let nameId = -1;
function nameZeigen() { const id = inv.id[wahl]; if (id === nameId) return; nameId = id; $('name').textContent = id ? D.DINGE[id].name : ''; $('name').style.opacity = id ? 1 : 0; nameZeit = id ? 1.8 : 0; }
let seite = '';
function zeige(s0) { seite = s0; for (const s of SEITEN) $(s).style.display = s === s0 ? 'flex' : 'none'; $('buehne').style.display = s0 === 'laden' || (s0 && zustand === 'menue') ? 'block' : 'none'; }

let fpsN = 0, fpsT = 0;
function messen(jetzt) {
  fpsN++;
  if (jetzt - fpsT < 500) return;
  const fps = Math.round(fpsN * 1000 / (jetzt - fpsT)); fpsN = 0; fpsT = jetzt;
  if (f3) f3Zeigen(fps);
}
// Auslastung und Prozessor kennt nur das Programmfenster; es antwortet über window.geraetInfo
let geraet = null, geraetUhr = 0;
window.geraetInfo = d => { geraet = d; };
const huelle = window.chrome && window.chrome.webview;
const komma = (v, n) => v.toFixed(n).replace('.', ',');
function f3Zeigen(fps) {
  const p = spieler, t = treffer, x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z), l = welt.lichtBei(x, Math.floor(p.y + 0.5), z);
  if (huelle && --geraetUhr <= 0) { geraetUhr = 2; huelle.postMessage('geraet'); }
  gen.spalte(x, z); const biom = D.BIOME[gen.biom], w = kreaturen.treffer, g = geraet, zeile = [];
  zeile.push(`FPS: ${fps}`, `Draw Calls: ${grafik.draws + grafik.sDraws}`, `Geladene Chunks: ${welt.geladen}`, '', `X: ${komma(p.x, 1)}   Y: ${komma(p.y, 1)}   Z: ${komma(p.z, 1)}`, `Biom: ${biom}`,
    `Fadenkreuz: ${w ? ARTEN[w.art].name : t.da ? `${D.BLOECKE[t.block].name} (${t.x} ${t.y} ${t.z})` : '–'}`, `Licht: Himmel ${l >> 4}, Fackeln ${l & 15}`, '',
    `Grafikkarte: ${grafik.karte}`, `Prozessor: ${g && g.cpu || (navigator.hardwareConcurrency || '?') + ' Kerne'}`);
  if (g) { zeile.push(`Auslastung Prozessor: ${g.cpuLast >= 0 ? g.cpuLast + ' %' : '–'}`, `Auslastung Grafikkarte: ${g.gpuLast >= 0 ? g.gpuLast + ' %' : '–'}`); if (g.ram > 0) zeile.push(`Arbeitsspeicher: ${komma(g.ramBelegt, 1)} von ${komma(g.ram, 1)} GB belegt`); }
  $('f3').textContent = zeile.join('\n');
}

// ---------- Hauptmenü ----------
async function menue() {
  zustand = 'menue'; $('bild').style.display = $('hud').style.display = 'none'; zeige('menue');
  tastenZeigen(); const liste = await speicher.liste(), e = $('welten'); e.textContent = '';
  if (!liste.length) { const l = document.createElement('div'); l.className = 'leise'; l.textContent = 'Noch keine Welt vorhanden.'; e.append(l); }
  for (const w of liste) {
    const z = document.createElement('div'), t = document.createElement('div'), n = document.createElement('b'), s = document.createElement('span'), a = document.createElement('button'), d = document.createElement('button');
    z.className = 'welt'; n.textContent = w.name; s.textContent = `${w.modus === 'kreativ' ? 'Kreativmodus' : 'Überlebensmodus'} · ${D.GRADE[w.grad ?? D.NORMAL].name} · ${new Date(w.gespielt).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })} · Seed ${w.seed}`;
    a.textContent = 'Laden'; d.textContent = 'Löschen'; d.className = 'rot'; t.append(n, s); z.append(t, a, d); e.append(z);
    a.onclick = () => { klang.start(); laden(w.id).catch(fehler); };
    d.onclick = () => {
      $('lText').textContent = `„${w.name}“ wird mit allen Bauwerken und Gegenständen gelöscht. Das lässt sich nicht rückgängig machen.`;
      $('lJa').onclick = () => speicher.loesche(w.id).then(menue).catch(fehler); zeige('loeschen'); $('lNein').focus();
    };
  }
}
// Tastenübersicht im Hauptmenü, folgt der eigenen Belegung
function tastenZeigen() {
  const n = a => E.name(a), e = $('tastenliste'); e.textContent = '';
  for (const [t, d] of [[`${n('vor')} ${n('links')} ${n('zurueck')} ${n('rechts')}, Maus`, 'Bewegen, umsehen'], [n('sprinten') + ` oder zweimal ${n('vor')}`, `Sprinten, auch beim Schwimmen; im Flug sprintet nur zweimal ${n('vor')}. ${n('sprinten')} im Boot: aussteigen`], [n('springen'), `Springen, schwimmen; im Kreativmodus zweimal: fliegen (halten: steigen, ${n('sprinten')}: sinken)`],
    ['Linke / rechte Maustaste', 'Abbauen, angreifen / setzen, benutzen, füttern; halten: essen'], ['Mittlere Maustaste', 'Angesehenen Block in die Hand nehmen (Überleben: aus dem Inventar)'], [n('inventar'), 'Inventar'], [n('werfen'), 'Wegwerfen, mit Strg den ganzen Stapel; im Inventar auch neben das Fenster klicken'], [`${n('fach1')}–${n('fach9')}, Mausrad`, 'Schnellleiste'], ['Strg und Mausrad', 'Im Flug schneller oder langsamer, bis 6-fach'], [n('ansicht'), 'Ansicht: Augen, von hinten, von vorne'], [n('chat'), 'Chat, Befehle mit /hilfe'], [`${n('foto')} / ${n('leistung')}`, 'Screenshot / Koordinaten und Leistung'], ['Esc', 'Pause']]) {
    const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = t; b.textContent = d; e.append(a, b);
  }
}
let neuKreativ = false, neuGrad = D.NORMAL;
function gradWahl(n) { neuGrad = n; gradKnoepfe('nGrad', n); }
function gradKnoepfe(id, n) { [...$(id).children].forEach((b, i) => b.setAttribute('aria-pressed', i === n)); }
function modusWahl(k) { neuKreativ = k; $('nUeber').setAttribute('aria-pressed', !k); $('nKreativ').setAttribute('aria-pressed', k); }
async function erstellen() {
  const name = $('nName').value.trim() || 'Neue Welt', text = $('nSeed').value.trim() || String(Math.floor(Math.random() * 1e10));
  const w = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), name, seed: text, modus: neuKreativ ? 'kreativ' : 'ueberleben', grad: neuGrad, fassung: FASSUNG, erstellt: Date.now(), gespielt: Date.now(), zeit: 0.05, spieler: null, inventar: [], wahl: 0 };
  await speicher.anlegen(w); await laden(w.id);
}
let wartetAufStart = false;
async function laden(id) {
  if (zustand === 'laden') return;
  musik.ende(1.5); musik.pause = 9; zustand = 'laden'; zeige('laden'); $('ladeB').style.transform = 'scaleX(0)';
  const d = await speicher.lade(id); akte = d.welt;
  kreativ = akte.modus === 'kreativ'; zeit = akte.zeit; wahl = akte.wahl || 0; inv.lade(akte.inventar);
  behaelter = new Map(); behaelterWeg = [];
  for (const b of d.behaelter) { const q = behaelterAus(b); q.alt = q.f.stand; behaelter.set(ort(q.x, q.y, q.z), q); }
  oefenSammeln();
  akte.fassung = akte.fassung || 1; akte.statistik = Object.assign({ meter: 0, abgebaut: {}, gesetzt: {}, hergestellt: {}, gefischt: 0, nachwuchs: 0, geerntet: 0, rudern: 0 }, akte.statistik);
  setzeGrad(akte.grad ?? D.NORMAL); chat.leeren(); einpassen = false;
  const seed = seedZahl(akte.seed); gen = neuerGenerator(seed, akte.fassung);
  if (!akte.start) { const s = gen.start(); akte.start = [s.x, s.y, s.z]; }
  const s = akte.spieler, p = spieler;
  p.vx = p.vy = p.vz = 0; p.heil = p.darben = p.schritt = 0; rot = 0; flugstufe = 2;
  if (s) { p.x = s.x; p.y = s.y; p.z = s.z; p.gier = s.gier; p.nick = s.nick; p.leben = s.leben; p.hunger = s.hunger; p.fliegt = s.fliegt && kreativ; }
  else { p.x = akte.start[0] + 0.5; p.y = akte.start[1]; p.z = akte.start[2] + 0.5; p.gier = 0.6; p.nick = -0.05; p.leben = p.hunger = 20; p.fliegt = false; }
  wartetAufStart = !s || s.leben <= 0; if (wartetAufStart && s) auferstehen();
  fernsicht.leeren(); grafik.gruenLeeren(); welt.oeffne(seed, d.aenderungen, akte.fassung); natur.oeffne(akte.natur); kreaturen.lade(akte.tiere); beute.lade(akte.liegt); boote.lade(akte.boote); angel.weg(); p.boot = s && s.boot >= 0 && boote.liste[s.boot] || null; splitter.leeren(); wetter.lade(akte.wetter); ansicht = 0; p.sprint = false; figur.gier = p.gier; abbau.an = false; sicherUhr = 0; geaendert = !s;
  anzeige.stand = ''; anzeige.alt = p.leben; p.luft = 1; p.lage = 0; p.schwimmt = false; anzStand = -1; nameId = -1; fpsT = performance.now();
  $('bild').style.display = 'block'; setzeModus(kreativ);
  starte();
}
function auferstehen() {
  const p = spieler, o = akte.bett || akte.start; p.leben = p.hunger = 20; p.luft = 1; p.lage = 0; p.schwimmt = false; p.vx = p.vy = p.vz = 0; p.fliegt = false; p.boot = null; p.x = o[0] + 0.5; p.y = o[1]; p.z = o[2] + 0.5; wartetAufStart = true; rot = 0;
}
// freien Stand am Startpunkt suchen; false = das Bett gibt es nicht mehr, neuer Versuch am Startpunkt der Welt
function startSuchen() {
  const p = spieler, b = akte.bett;
  if (b) {
    if (D.istBett(welt.roh(b[0], b[1], b[2]))) {
      const passt = (x, y, z) => frei(welt, x + 0.5 - p.b, y + 0.01, z + 0.5 - p.b, x + 0.5 + p.b, y + p.h, z + 0.5 + p.b);
      for (let r = 1; r < 4; r++) for (const dy of [0, 1, -1]) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        const x = b[0] + dx, y = b[1] + dy, z = b[2] + dz; if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || D.istBett(welt.roh(x, y - 1, z)) || !D.FEST[welt.roh(x, y - 1, z)] || D.NASS[welt.roh(x, y, z)] || !passt(x, y, z)) continue;
        p.x = x + 0.5; p.y = y; p.z = z + 0.5; return true;
      }
      p.x = b[0] + 0.5; p.y = b[1] + D.BETTHOEHE; p.z = b[2] + 0.5; hebe(); return true;
    }
    akte.bett = null; auferstehen(); chat.zeile('Dein Bett fehlt, deshalb beginnst du am Startpunkt der Welt.', 12); return false;
  }
  for (let r = 0; r < 14; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const x = akte.start[0] + dx, z = akte.start[2] + dz, y = kreaturen.boden(welt, x, z, false);
    if (y > 0) { p.x = x + 0.5; p.y = y; p.z = z + 0.5; return true; }
  }
  let y = D.CH - 1; while (y > 1 && !D.FEST[welt.roh(akte.start[0], y - 1, akte.start[2])]) y--;
  p.y = y; return true;
}
async function verlassen() {
  if (zustand === 'laden') return;
  // Die Schleife muss schon vor dem Speichern stehen: sonst hält sie „laden“ für einen fertigen Ladevorgang und fängt die Maus wieder ein
  zustand = 'laden'; laeuft = false; loslassen(); await sichern(); welt.schliesse(); kreaturen.lade([]); beute.leeren(); boote.lade([]); angel.weg(); spieler.boot = null; akte = null; klang.regenAus(); klang.start(); musik.ende(1.5); musik.pause = 4; await menue();
}

// ---------- Speichern ----------
let sicherUhr = 0, geaendert = false, kette = Promise.resolve();
const ort = (x, y, z) => `${x},${y},${z}`;
function sichern() {
  if (!akte || (zustand === 'laden' && !geaendert && laeuft && wartetAufStart)) return kette;
  sicherUhr = 0; natur.setzeAb();
  const p = spieler, a = akte; a.natur = natur.daten(); a.boote = boote.daten();
  a.gespielt = Date.now(); a.zeit = zeit; a.wahl = wahl; a.inventar = inventarMitHand(); a.tiere = kreaturen.bewahrte(); a.liegt = beute.daten(); a.wetter = wetter.daten();
  a.spieler = { x: p.x, y: p.y, z: p.z, gier: p.gier, nick: p.nick, leben: p.leben, hunger: p.hunger, fliegt: p.fliegt, boot: p.boot ? boote.liste.indexOf(p.boot) : -1 };
  const chunks = new Set(welt.ungespeichert), weg = behaelterWeg, b = new Map(); welt.ungespeichert.clear(); behaelterWeg = [];
  for (const [k, v] of behaelter) if (v.alt !== v.f.stand || v.brennt > 0) { v.alt = v.f.stand; b.set(k, v); }
  const aend = welt.aenderungen, w = welt.sitzung;
  // synchron starten, damit auch beim Schließen des Fensters alles unterwegs ist
  const lauf = speicher.sichere(a, aend, chunks, b, weg).catch(e => {
    if (welt.sitzung === w) { for (const k of chunks) welt.ungespeichert.add(k); behaelterWeg = weg.concat(behaelterWeg); for (const v of b.values()) v.alt = -1; }
    melde('Speichern fehlgeschlagen: ' + (e && e.message || e)); throw e;
  });
  kette = lauf.catch(() => {});
  return lauf;
}
function inventarMitHand() {                        // was am Mauszeiger hängt oder im Legefeld liegt, darf beim Speichern nicht fehlen
  const lose = fenster.offen ? fenster.loses() : []; if (!lose.length) return inv.kopie();
  const k = new Faecher(36); k.lade(inv.kopie()); for (const [id, n] of lose) k.lege(id, n); return k.kopie();
}

// ---------- Pause, Fenster, Maus ----------
function fange() {
  const l = $('bild'); let versuche = 0;
  const v = () => {
    if (zustand !== 'spiel' || document.pointerLockElement === l) return;
    const r = l.requestPointerLock();
    if (r && r.catch) r.catch(() => { if (++versuche < 12) setTimeout(v, 150); else if (zustand === 'spiel') pause(); });
  };
  v();
}
function loslassen() { mausL = klickL = mausR = mausNeu = false; for (const k in taste) taste[k] = false; spieler.sprint = false; abbau.an = false; abbau.riss = -1; if (document.pointerLockElement) document.exitPointerLock(); }
function spielen() { zustand = 'spiel'; zeige(''); $('hud').style.display = 'block'; klang.start(); klang.weiter(); fange(); }
function pause() {
  if (zustand === 'fenster') fensterZu(false);
  if (zustand === 'chat') chatZu(false);
  if (zustand !== 'spiel') return;
  zustand = 'pause'; loslassen(); zeige('pause'); $('pSichern').textContent = 'Speichern'; klang.halt(); sichern().catch(() => {});
}
function fensterAuf(art, b) { zustand = 'fenster'; $('unten').style.display = 'none'; loslassen(); fenster.oeffne(art, inv, b || null, kreativ); if (art === 'truhe') klang.spiele('truhe', 0.6, 1); }
function fensterZu(weiter) { if (fenster.art === 'truhe') klang.spiele('truhe', 0.5, 0.85); fenster.schliesse(); $('unten').style.display = ''; zustand = 'spiel'; if (weiter) fange(); }
function sterben() { if (zustand === 'fenster') fensterZu(false); if (zustand === 'chat') chatZu(false); zustand = 'tot'; loslassen(); zeige('tot'); sichern().catch(() => {}); }

// ---------- Schwierigkeit, Modus, Statistik ----------
function setzeGrad(n) {
  akte.grad = n; grad = D.GRADE[n]; kreaturen.gegner = grad.gegner; kreaturen.staerke = grad.schaden; gradKnoepfe('pGrad', n);
}
function setzeModus(k) {
  kreativ = k; akte.modus = k ? 'kreativ' : 'ueberleben'; $('werte').style.display = k ? 'none' : 'block'; if (!k) spieler.fliegt = false;
  $('pUeber').setAttribute('aria-pressed', !k); $('pKreativ').setAttribute('aria-pressed', k);
}
// Einstellungen und Figur: Unterseiten von Hauptmenü und Pause
function einstellungenAuf() { E.abbrechen(); E.zeige(); zeige('einstellungen'); klang.start(); }   // die Töne laufen hier weiter, damit man die Lautstärke gleich hört
function unterseiteZu() { E.abbrechen(); if (zustand === 'pause') { klang.halt(); zeige('pause'); } else { tastenZeigen(); zeige('menue'); } }
let wiki = null, wikiAusChat = false;
function wikiAuf(ausChat) { wikiAusChat = ausChat; E.abbrechen(); if (!wiki) wiki = new Wiki(lage, { taste: a => E.name(a), hilfe }); zeige('wiki'); wiki.oeffne(); }
function wikiZu() { if (wikiAusChat) spielen(); else einstellungenAuf(); }
function zaehle(was, id, n) { const s = akte.statistik[was]; s[id] = (s[id] || 0) + n; }
const ZAHL = new Intl.NumberFormat('de-DE');
let statistikAusChat = false;
function statistikAuf(ausChat) {
  statistikAusChat = ausChat; const s = akte.statistik, e = $('sListe'); e.textContent = '';
  $('sWerte').textContent = ''; for (const [t, w] of [['Gereist', ZAHL.format(Math.floor(s.meter)) + ' m'], ['Gerudert', ZAHL.format(Math.floor(s.rudern)) + ' m'], ['Geerntet', ZAHL.format(s.geerntet)], ['Fische', ZAHL.format(s.gefischt)], ['Nachwuchs', ZAHL.format(s.nachwuchs)]]) { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = w; d.append(b, t); $('sWerte').append(d); }
  const summe = id => (s.abgebaut[id] || 0) + (s.gesetzt[id] || 0) + (s.hergestellt[id] || 0);
  const ids = D.DINGE.filter(d => d && summe(d.id)).map(d => d.id).sort((a, b) => summe(b) - summe(a) || a - b);
  $('sKopf').style.display = ids.length ? '' : 'none'; $('sLeer').style.display = ids.length ? 'none' : '';
  for (const id of ids) {
    const z = document.createElement('div'), b = document.createElement('div'), n = document.createElement('span');
    z.className = 'szeile'; b.className = 'symbol mini'; b.style.backgroundPosition = lage[id]; n.textContent = D.DINGE[id].name; z.append(b, n);
    for (const was of ['abgebaut', 'gesetzt', 'hergestellt']) { const q = document.createElement('span'); q.className = 'szahl'; q.textContent = s[was][id] ? ZAHL.format(s[was][id]) : '–'; z.append(q); }
    e.append(z);
  }
  zeige('statistik'); $('sListe').scrollTop = 0;
}
function statistikZu() { if (statistikAusChat) spielen(); else zeige('pause'); }

// ---------- Chat ----------
function chatAuf() { zustand = 'chat'; loslassen(); chat.auf(); }
function chatZu(weiter) { chat.zu(); zustand = 'spiel'; if (weiter) fange(); }
const ohnePunkte = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[\s\-_]/g, '');
const hilfe = () => ['/hilfe', '/speichern', '/menü – speichern und zum Hauptmenü', '/sicht 4 bis 32 – detailgetreue Sichtweite', '/schwierigkeit friedlich, leicht, normal oder schwer', '/statistik', '/wiki – alles über das Spiel', `/foto – Screenshot (auch ${E.name('foto')})`,
  '/zeit tag oder nacht', '/modus kreativ oder überleben', '/tp x y z – ohne Zahlen: eigene Position zeigen', '/gib Name Anzahl – zum Beispiel /gib Steinziegel 20'];
const BEFEHLE = {
  hilfe() { for (const h of hilfe()) chat.zeile(h, 25); },
  speichern() { sichern().then(() => chat.zeile('Gespeichert.'), () => {}); },
  menue() { verlassen().catch(fehler); },
  sicht(w) { const v = +w[0]; if (!Number.isInteger(v) || v < 4 || v > 32) return 'Die Sichtweite geht von 4 bis 32, zum Beispiel: /sicht 12'; E.setze('grafik', 'sicht', v); chat.zeile(`Sichtweite: ${v} Chunks`); },
  schwierigkeit(w) { const i = D.GRADE.findIndex(g => ohnePunkte(g.name) === ohnePunkte(w[0] || '')); if (i < 0) return 'Möglich sind: friedlich, leicht, normal, schwer'; setzeGrad(i); chat.zeile('Schwierigkeit: ' + D.GRADE[i].name); },
  statistik() { pause(); statistikAuf(true); },
  wiki() { pause(); wikiAuf(true); },
  foto() { fotoWunsch = true; },
  zeit(w) { const t = ohnePunkte(w[0] || ''); if (t !== 'tag' && t !== 'nacht') return 'Möglich sind: /zeit tag und /zeit nacht'; zeit = t === 'tag' ? 0.1 : 0.56; chat.zeile(t === 'tag' ? 'Es ist Tag.' : 'Es ist Nacht.'); },
  modus(w) { const m = ohnePunkte(w[0] || ''), k = m === 'kreativ' || m === 'kreativmodus'; if (!k && m !== 'ueberleben' && m !== 'ueberlebensmodus') return 'Möglich sind: /modus kreativ und /modus überleben'; setzeModus(k); chat.zeile(k ? 'Kreativmodus' : 'Überlebensmodus'); },
  tp(w) {
    const p = spieler, z = w.map(v => +v.replace(',', '.')), hier = () => `${Math.floor(p.x)} ${Math.floor(p.y)} ${Math.floor(p.z)}`;
    if (!w.length) { chat.zeile('Deine Position: ' + hier()); return; }
    if (z.length !== 3 || !z.every(Number.isFinite)) return 'So geht es: /tp x y z. Deine Position: ' + hier();
    p.x = begrenze(z[0], -1e6, 1e6) + (Number.isInteger(z[0]) ? 0.5 : 0); p.y = begrenze(z[1], 1, 250); p.z = begrenze(z[2], -1e6, 1e6) + (Number.isInteger(z[2]) ? 0.5 : 0);
    p.vx = p.vy = p.vz = 0; p.boot = null; angel.weg(); einpassen = true; kreaturen.leeren(); chat.zeile('Teleportiert nach ' + hier());
  },
  gib(w) {
    const z = w.length > 1 && /^\d+$/.test(w[w.length - 1]) ? +w.pop() : 1, name = ohnePunkte(w.join(' '));
    if (!name) return 'So geht es: /gib Name Anzahl, zum Beispiel: /gib Steinziegel 20';
    const d = D.DINGE.find(q => q && ohnePunkte(q.name) === name) || D.REIHE.find(q => ohnePunkte(q.name).endsWith(' ' + name)); if (!d) return `„${w.join(' ')}“ gibt es nicht.`;
    if (z < 1) return 'Die Anzahl muss mindestens 1 sein.';
    const n = Math.min(z, 36 * d.stapel), rest = inv.lege(d.id, n); geaendert = true;
    chat.zeile(rest === n ? 'Dein Inventar ist voll.' : `${d.name} × ${n - rest} erhalten.`);
  },
};
function chatAbsenden(text) {
  chatZu(false); const b = deute(text);
  if (b === null) { if (text.trim()) chat.zeile('Du: ' + text.trim()); } else {
    const tu = Object.hasOwn(BEFEHLE, ohnePunkte(b.name)) ? BEFEHLE[ohnePunkte(b.name)] : null, f = tu ? tu(b.werte) : `Den Befehl /${b.name} gibt es nicht. /hilfe zeigt alle Befehle.`;
    if (f) chat.zeile(f, 10, true);
  }
  if (zustand === 'spiel') fange();
}

// ---------- Screenshot ----------
let fotoWunsch = false;
function foto() {
  $('bild').toBlob(async b => {
    try {
      if (!b) throw new Error('kein Bild');
      if (huelle) { const l = new FileReader(); l.onload = () => huelle.postMessage('foto:' + l.result.slice(l.result.indexOf(',') + 1)); l.readAsDataURL(b); return; }   // das Programmfenster speichert
      const a = document.createElement('a'), t = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace('T', ' ').replace(/:/g, '.');
      a.href = URL.createObjectURL(b); a.download = `Quadrat-Land ${t}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); window.fotoFertig(a.download);
    } catch { window.fotoFertig(''); }
  }, 'image/png');
}
window.fotoFertig = ort => { if (ort) klang.spiele('klick', 0.6, 1.5); chat.zeile(ort ? 'Screenshot gespeichert: ' + ort : 'Der Screenshot ließ sich nicht speichern.', 8, !ort); };

// ---------- Schlafen ----------
let schlafUhr = 0;
function schlafen() { zustand = 'schlaf'; schlafUhr = 0; mausL = klickL = mausR = mausNeu = false; for (const k in taste) taste[k] = false; abbau.an = false; $('dunkel').style.opacity = 1; }
function schlafSchritt(dt) {
  schlafUhr += dt; if (schlafUhr < 1.4) return;
  { const sek = ((1.03 - zeit) % 1) * D.TAGESLAENGE; natur.vorspulen(sek); kreaturen.vorspulen(sek); } zeit = 0.03; wetter.aufklaren(); geaendert = true; $('dunkel').style.opacity = 0; zustand = 'spiel'; sichern().catch(() => {});
  if (document.pointerLockElement !== $('bild')) fange();
}

// ---------- Spieler ----------
let einpassen = false;                              // nach einem Teleport: aus Blöcken heraus nach oben heben
function hebe() { const p = spieler; while (p.y < D.CH && !frei(welt, p.x - p.b, p.y + 0.01, p.z - p.b, p.x + p.b, p.y + p.h, p.z + p.b)) p.y = Math.floor(p.y) + 1; }
const abbau = { an: false, x: 0, y: 0, z: 0, weit: 0, riss: -1, takt: 0 };
let hiebPause = 0, setzPause = 0, abbauPause = 0, fx = 0, fy = 0, fz = 0, letzteLeer = 0;

// Höhe des Wasserspiegels über der Stelle
function spiegelHoehe(x, y, z) { let u = Math.floor(y + 0.35); for (let i = 0; i < 40 && D.NASS[welt.roh(x, u, z)]; i++) u++; const s = welt.flussstufe(x, u - 1, z); return s > 0 ? u - 1 + s * 0.109375 : u - 0.1; }
const strom = [0, 0];
const FLUGSTUFEN = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 6]; let flugstufe = 2, radZeit = 0;   // Flugtempo im Kreativmodus: Strg und Mausrad
function flugtempo(schneller) {
  const t = performance.now(); if (t - radZeit < 35) return; radZeit = t;
  flugstufe = begrenze(flugstufe + (schneller ? 1 : -1), 0, FLUGSTUFEN.length - 1); melde(`Flugtempo ${String(FLUGSTUFEN[flugstufe]).replace('.', ',')}×`);
}
function bewegeSpieler(dt) {
  const p = spieler; p.leiter = -1;
  if (!welt.bereit(Math.floor(p.x), Math.floor(p.z))) { p.vx = p.vy = p.vz = 0; return; }
  const spielt = zustand === 'spiel';
  let vor = spielt ? (an('vor') ? 1 : 0) - (an('zurueck') ? 1 : 0) : 0, quer = spielt ? (an('rechts') ? 1 : 0) - (an('links') ? 1 : 0) : 0;
  if (p.boot) { rudern(p, vor, quer); return; }
  if (!an('vor')) p.sprint = false;
  const l = Math.hypot(vor, quer); if (l > 1) { vor /= l; quer /= l; }
  const rennt = spielt && ((an('sprinten') && !p.fliegt) || p.sprint) && vor > 0 && (kreativ || p.hunger > 0), hoch = spielt && an('springen'), runter = spielt && (an('sinken') || (p.fliegt && an('sprinten')));   // im Flug geht es mit Umschalt abwärts
  const s = Math.sin(p.gier), c = Math.cos(p.gier), wx = -s * vor + c * quer, wz = -c * vor - s * quer;
  const ix = Math.floor(p.x), iz = Math.floor(p.z), warNass = p.nass;
  p.nass = nassBei(welt, p.x, p.y + 0.35, p.z);
  p.kopfNass = nassBei(welt, p.x, p.y + AUGE, p.z); const zieht = !p.fliegt && stroemung(welt, ix, Math.floor(p.y + 0.05), iz, strom) && nassBei(welt, p.x, p.y + 0.05, p.z), sx = zieht ? strom[0] : 0, sz = zieht ? strom[1] : 0;
  if (p.nass && !warNass && p.vy < -2.5) { const w = begrenze(-p.vy / 12, 0.2, 2); klang.bei('platsch', p.x, p.y, p.z, 0.35 + w * 0.4, 'sonst', 1.25 - w * 0.25); const y = spiegelHoehe(ix, p.y, iz); splitter.platsch(p.x, y, p.z, lichtUm(ix, Math.floor(y), iz), w); for (let i = 0; i < 6 + w * 14; i++) splitter.blase(p.x + (Math.random() - 0.5) * 0.6, p.y + Math.random() * 1.2, p.z + (Math.random() - 0.5) * 0.6, 200, 0, -1.5, 0); }
  p.lage += ((p.schwimmt ? 1 : 0) - p.lage) * Math.min(1, dt * 6); if (!p.nass || p.fliegt) p.schwimmt = false;
  if (p.fliegt) {
    const f = FLUGSTUFEN[flugstufe], z = Math.min(1, dt * 8); let v = 11 * (rennt ? Math.max(f, Math.min(6, f * 2)) : f);
    if (v > 22 && l > 0 && !(welt.bereit(Math.floor(p.x + wx * v * 0.4), Math.floor(p.z + wz * v * 0.4)) && welt.bereit(Math.floor(p.x + wx * 16), Math.floor(p.z + wz * 16)))) v = 22;   // nicht schneller, als die Landschaft entsteht
    p.vx += (wx * v - p.vx) * z; p.vz += (wz * v - p.vz) * z; p.vy += (((hoch ? 1 : 0) - (runter ? 1 : 0)) * 9 * f - p.vy) * z;
    if (p.y > 250 && p.vy > 0) p.vy = 0;
    for (let n = Math.max(1, Math.ceil(Math.max(Math.abs(p.vx), Math.abs(p.vy), Math.abs(p.vz)) * dt / 0.45)), i = 0; i < n; i++) bewege(welt, p, dt / n);   // kleine Schritte, damit nichts durch Wände geht
    if (p.amBoden && runter) p.fliegt = false;
    return;
  }
  if (p.nass) {
    const tief = D.NASS[welt.roh(ix, Math.floor(p.y + 1.1), iz)] === 1, z = Math.min(1, dt * 5), l = Math.hypot(vor, quer);
    p.schwimmt = l > 0.1 && (tief || (p.schwimmt && !p.amBoden));   // im tiefen Wasser legt sich der Körper flach und zieht mit Armen und Beinen
    const zug = 0.82 + 0.3 * Math.max(0, Math.sin(p.zug)), v = p.schwimmt ? (rennt ? 5.4 : 3.3) * zug : rennt ? 3.9 : 2.7;   // jeder Zug schiebt ein Stück an
    // unter Wasser geht es dorthin, wohin man blickt; an der Oberfläche trägt einen das Wasser
    const tauch = p.schwimmt && vor > 0 && (p.kopfNass || p.nick < -0.6), cn = tauch ? Math.cos(p.nick) : 1; p.vx += (wx * cn * v + sx * 1.8 - p.vx) * z; p.vz += (wz * cn * v + sz * 1.8 - p.vz) * z;
    let steigt = hoch ? (tief ? 3.8 : begrenze((spiegelHoehe(ix, p.y, iz) - 0.95 - p.y) * 6, -2, 1.2)) : runter ? -3.6 : tauch ? Math.sin(p.nick) * v * vor : p.schwimmt ? (p.kopfNass ? 1.5 : tief ? 0.55 + Math.sin(p.zug * 2) * 0.25 : -0.9) : p.kopfNass ? -0.75 : -1.1;
    p.vy += (steigt - p.vy) * z;
    if (hoch && p.stoss && !tief) p.vy = 7.6;        // ans Ufer klettern
    else if (p.schwimmt && p.stoss && !tief && vor > 0 && p.nick > -0.5) p.vy = Math.max(p.vy, 5.4);
    bewege(welt, p, dt);
    if (p.schwimmt) {
      const vorher = Math.sin(p.zug); p.zug += dt * (rennt ? 7.4 : 5); const y = spiegelHoehe(ix, p.y, iz), li = lichtUm(ix, Math.floor(p.y + 1), iz);
      if (vorher < 0.2 && Math.sin(p.zug) >= 0.2 || vorher > -0.2 && Math.sin(p.zug) <= -0.2) {   // ein Armzug, abwechselnd links und rechts
        const s0 = Math.sin(p.zug) > 0 ? 1 : -1, x = p.x - s * 0.7 + c * 0.42 * s0, zz = p.z - c * 0.7 - s * 0.42 * s0;
        if (!p.kopfNass) { splitter.platsch(x, y, zz, li, rennt ? 0.3 : 0.12); klang.stoff('schritt', 'wasser', p.x, p.y, p.z, rennt ? 0.7 : 0.45); } else { for (let i = 0; i < 4; i++) splitter.blase(x, p.y + 1.35, zz, li, p.vx * 0.3, p.vy * 0.3, p.vz * 0.3); klang.stoff('schritt', 'wasser', p.x, p.y, p.z, 0.22); }
      }
      if (Math.random() < dt * (rennt ? 26 : 12)) { const h = 0.9 + Math.random() * 0.5, x = p.x + s * h + (Math.random() - 0.5) * 0.5, zz = p.z + c * h + (Math.random() - 0.5) * 0.5; if (!p.kopfNass) splitter.schaum(x, y, zz, li); else if (rennt) splitter.blase(x, p.y + 0.9, zz, li); }
    }
  } else {
    const leiter = anLeiter(ix, Math.floor(p.y + 0.02), iz), v = leiter ? 2.6 : rennt ? 6.3 : 4.4, z = Math.min(1, dt * (p.amBoden || leiter ? 14 : 3.2));
    p.vx += (wx * v + sx - p.vx) * z; p.vz += (wz * v + sz - p.vz) * z;
    if (leiter) {                                   // klettern: gegen die Leiter gehen oder springen steigt, Sinken hält fest, sonst rutscht man langsam
      p.leiter = p.amBoden ? -1 : D.lageVon(welt.zusatz(ix, Math.floor(p.y + 0.02), iz)) & 3; const y = p.y, steigt = hoch || (p.stoss && Math.hypot(vor, quer) > 0.1); p.vy = steigt ? 3.1 : runter ? 0 : Math.max(p.vy - SCHWERKRAFT * dt, -3); if (p.amBoden && !steigt) p.vy = -1;
      bewege(welt, p, dt); if (steigt && p.vy > 0 && !anLeiter(ix, Math.floor(p.y + 0.02), iz) && !hoch) p.vy = 2.2;
      p.klettert += Math.abs(p.y - y); p.sprosse += p.y - y; if (p.klettert > 0.75) { p.klettert = 0; klang.stoff('schritt', 'holz', p.x, p.y, p.z, 0.4); }
      if (!kreativ) p.hunger = Math.max(0, p.hunger - dt * grad.hunger * 0.022); return;
    }
    if (hoch && p.amBoden) p.vy = 8.5;
    p.vy -= SCHWERKRAFT * dt / 2; const fall = p.vy; bewege(welt, p, dt); if (p.amBoden && fall < -15.5) aufprall(p, fall); p.vy = Math.max(-50, p.vy - SCHWERKRAFT * dt / 2);
  }
  const v = Math.hypot(p.vx, p.vz);
  if ((p.amBoden || p.nass) && v > 0.6) {
    if (!p.schwimmt) p.schritt += v * dt;
    if (p.schritt > (p.nass ? 2.4 : rennt ? 2.5 : 1.9)) { p.schritt = 0; const b = D.BLOECKE[welt.block(ix, Math.floor(p.y - 0.1), iz)]; if (p.nass) klang.stoff('schritt', 'wasser', p.x, p.y, p.z, 0.5); else if (b) klang.stoff('schritt', b.klang, p.x, p.y, p.z, 0.4); }
  }
  if (!kreativ) {
    p.hunger = Math.max(0, p.hunger - dt * grad.hunger * (0.018 + (v > 0.6 ? 0.008 : 0) + (rennt && v > 4.5 ? 0.04 : 0)));
  }
}
const anLeiter = (x, y, z) => { if (welt.roh(x, y, z) !== D.BAU_OFFEN) return false; const s = welt.zusatz(x, y, z); return s >= 0 && D.artVon(s) === D.LEITER; };
// Ein tiefer Sturz tut weh: ab gut vier Blöcken, auf Laub, Moos und Schnee nur halb so sehr, auf Friedlich nie
function aufprall(p, fall) {
  const b = welt.block(Math.floor(p.x), Math.floor(p.y - 0.1), Math.floor(p.z)), weich = D.LAUB[b] || b === D.MOOSBLOCK || b === D.SCHNEE || D.istBett(b) || b === D.TORFMOOS || b === D.LAUBBODEN || D.istWolle(b), h = fall * fall / (2 * SCHWERKRAFT);
  if (D.BLOECKE[b]) klang.stoff('bruch', D.BLOECKE[b].klang, p.x, p.y, p.z, 0.6);
  const n = Math.floor((h - 3.6) * grad.sturz * (weich ? 0.5 : 1)); if (n > 0) p.verletze(n, 0, 0);
}
function rudern(p, vor, quer) {
  const b = p.boot; steuer.vor = vor; steuer.quer = quer; steuer.boot = b; p.nass = p.kopfNass = p.schwimmt = p.sprint = p.fliegt = false; p.lage = 0; p.amBoden = true;
  p.vx = b.vx; p.vz = b.vz; p.vy = 0; p.x = b.x; p.y = b.y - SITZTIEFE; p.z = b.z; p.gier += b.gier - b.alt; b.alt = b.gier;
}
const steuer = { boot: null, vor: 0, quer: 0 };
function einsteigen(b) { const p = spieler; p.boot = b; b.alt = b.gier; p.vx = p.vy = p.vz = 0; p.schwimmt = false; angel.weg(); abbau.an = false; abbau.riss = -1; klang.stoff('setz', 'holz', b.x, b.y, b.z, 0.6); melde(`Aussteigen mit ${E.name('sprinten')}`); }
function aussteigen() {                             // möglichst ans Ufer, sonst ins Wasser neben das Boot
  const p = spieler, b = p.boot; if (!b) return; p.boot = null; steuer.boot = null; let gut = null, wert = -1;
  for (let i = 0; i < 16; i++) for (const r of [1.1, 1.6, 2.1]) for (const h of [0, 1, -1]) {
    const x = b.x - Math.sin(p.gier + i * Math.PI / 8) * r, z = b.z - Math.cos(p.gier + i * Math.PI / 8) * r, y = Math.floor(b.y + 0.3) + h + 0.02, u = welt.roh(Math.floor(x), Math.floor(y - 0.1), Math.floor(z)); if (!frei(welt, x - p.b, y, z - p.b, x + p.b, y + p.h, z + p.b)) continue;
    const w = (D.FEST[u] && !D.NASS[welt.roh(Math.floor(x), Math.floor(y), Math.floor(z))] ? 10 : 0) + 3 - r - i * 0.05 - Math.abs(h) * 0.2; if (w > wert) { wert = w; gut = [x, y, z]; }
  }
  if (gut) { [p.x, p.y, p.z] = gut; } else p.y = b.y + 0.6; p.vx = p.vz = 0; hebe();
}
function koerper(dt) {                              // Heilung und Hungern
  const p = spieler;
  if (p.kopfNass && Math.random() < dt * (p.luft < 0.3 ? 5 : 2.2)) for (let i = 0; i < 3; i++) splitter.blase(p.x + fx * 0.6, p.y + AUGE - 0.3, p.z + fz * 0.6, lichtUm(Math.floor(p.x), Math.floor(p.y + AUGE), Math.floor(p.z)), fx * 0.5, 0.3, fz * 0.5);   // ausgeatmete Luft
  if (kreativ || p.leben <= 0) { p.luft = 1; return; }
  if (p.kopfNass) { p.luft = Math.max(0, p.luft - dt / LUFTZEIT); if (p.luft <= 0) { p.atem += dt; if (p.atem > 1) { p.atem = 0; p.verletze(2, 0, 0); if (p.leben <= 0) return; } } } else { p.atem = 0; p.luft = Math.min(1, p.luft + dt / 2.5); }
  if (grad.hunger === 0) { p.hunger = Math.min(20, p.hunger + dt); p.heil += dt; if (p.heil > 1) { p.heil = 0; p.leben = Math.min(20, p.leben + 1); } p.darben = 0; return; }   // Friedlich
  if (p.hunger >= 14 && p.leben < 20) { p.heil += dt; if (p.heil > 4) { p.heil = 0; p.leben = Math.min(20, p.leben + 1); p.hunger -= 0.4; } } else p.heil = 0;
  if (p.hunger <= 0 && p.leben > grad.rest) { p.darben += dt; if (p.darben > 5) { p.darben = 0; p.verletze(1, 0, 0); } } else p.darben = 0;
}
// Beute fällt zu Boden und muss aufgesammelt werden
// Weggeworfenes fliegt in Blickrichtung und bleibt kurz liegen, bevor man es wieder aufhebt
function werfen(id, n) {
  const p = spieler, s = beute.neu(id, n, p.x + fx * 0.3, p.y + AUGE - 0.35, p.z + fz * 0.3); s.vx = fx * 6.5 + p.vx * 0.5; s.vz = fz * 6.5 + p.vz * 0.5; s.vy = fy * 6.5 + 1.6; s.warte = 1.6;
  geaendert = true; klang.spiele('klick', 0.3, 0.7);
}
function wegwerfen(alles) { const id = inv.id[wahl], n = alles ? inv.n[wahl] : 1; if (!id) return; inv.setze(wahl, id, inv.n[wahl] - n); werfen(id, n); figur.schlag(0.3); }
function wirf(id, n, x, y, z) { beute.neu(id, n, x, y, z); geaendert = true; }
const passtHinein = id => { if (inv.platzFuer(id, 1)) return true; if (meldungZeit <= 0) melde('Inventar voll'); return false; };
const nimmAuf = (id, n) => { const rest = inv.lege(id, n); if (rest < n) { klang.spiele('klick', 0.45, 1.9); geaendert = true; } return rest; };

const BETTWEG = [[0, -1], [-1, 0], [0, 1], [1, 0]];   // vom Fußteil zum Kopfteil
function entferne(x, y, z, b, bekommt) {
  const roh = welt.roh(x, y, z), zus = welt.zusatz(x, y, z), nass = D.NASS[roh] === 1 || quelltHier(welt, x, y, z);   // im See schließt sich das Loch sofort, sonst fließt das Wasser nach
  const bett = D.istBett(b) ? D.bettVon(welt.bettfarbe(x, y, z)) : 0;
  if (bett) {                                       // die andere Hälfte verschwindet mit
    const d = BETTWEG[roh >> 6], s = b === D.BETT ? 1 : -1, ax = x + d[0] * s, az = z + d[1] * s;
    if (welt.roh(ax, y, az) === ((b === D.BETT ? D.BETT_KOPF : D.BETT) | roh & 192)) welt.setze(ax, y, az, D.LUFT);
  }
  splitter.bruch(x, y, z, bett || b, form(x, y, z, roh), lichtUm(x, y, z)); haelfteWeg(x, y, z, roh); tuerWeg(x, y, z, zus);
  welt.setze(x, y, z, nass ? D.WASSER : D.LUFT); geaendert = true;
  klang.stoff('bruch', D.BLOECKE[b].klang, x + 0.5, y + 0.5, z + 0.5, 0.8);
  if (bekommt) for (const [id, n] of bett ? [[bett, 1]] : beuteVon(roh, zus)) wirf(id, n, x + 0.5, y + 0.3, z + 0.5);
  stuetze(x, y, z);
}
// hohe Gräser belegen zwei Felder, die gemeinsam verschwinden
function haelfteWeg(x, y, z, roh) { if (!D.HOCH[roh]) return; const art = D.ART[roh], oben = D.IST_OBEN[roh] === 1, u = oben ? y - 1 : y + 1; if (welt.roh(x, u, z) === (oben ? art : D.OBERTEIL[art])) welt.setze(x, u, z, D.NASS[roh] ? D.WASSER : D.LUFT); }
function tuerWeg(x, y, z, zus) { if (zus < 0 || D.artVon(zus) !== D.TUER) return; const u = D.lageVon(zus) & D.OBENHAELFTE ? y - 1 : y + 1, n = welt.zusatz(x, u, z); if (n >= 0 && (n & 511) === (zus & 511)) welt.setze(x, u, z, D.LUFT); }
// Fackeln und Pflanzen neben einer geänderten Stelle fallen ab, wenn sie keinen Halt mehr haben
function stuetze(x, y, z) {
  for (let i = 0; i < 6; i++) {
    const a = x + (i === 0 ? 1 : i === 1 ? -1 : 0), u = y + (i === 2 ? 1 : i === 3 ? -1 : 0), c = z + (i === 4 ? 1 : i === 5 ? -1 : 0), b = welt.roh(a, u, c);
    if (D.FORM[b] === 0 || D.istBett(b) || haelt(welt, a, u, c, b)) continue;
    const zus = welt.zusatz(a, u, c); haelfteWeg(a, u, c, b); tuerWeg(a, u, c, zus); welt.setze(a, u, c, D.NASS[b] ? D.WASSER : D.LUFT);
    if (!kreativ) for (const [id, n] of beuteVon(b, zus)) wirf(id, n, a + 0.5, u + 0.3, c + 0.5);
    stuetze(a, u, c);
  }
}
// Kasten eines Blocks im Feld und hellstes Licht an seinen freien Seiten, für Splitter
const GANZ = [0, 0, 0, 1, 1, 1];
const form = (x, y, z, roh) => D.FORM[roh] ? kasten(welt, x, y, z) || GANZ : GANZ;
function lichtUm(x, y, z) { let h = 0, g = 0; for (const [a, b, c] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const l = welt.lichtBei(x + a, y + b, z + c); h = Math.max(h, l >> 4); g = Math.max(g, l & 15); } return h << 4 | g; }
function oefenSammeln() { oefen = [...behaelter.values()].filter(b => b.art === D.OFEN); }
function behaelterRaeumen(x, y, z) {                // Inhalt fällt heraus
  const k = ort(x, y, z), b = behaelter.get(k); if (!b) return;
  if (!kreativ) for (let i = 0; i < b.f.laenge; i++) if (b.f.id[i]) wirf(b.f.id[i], b.f.n[i], x + 0.5, y + 0.4, z + 0.5);
  behaelter.delete(k); behaelterWeg.push([x, y, z]); oefenSammeln();
}
// Doppeltruhe: Ort der anderen Hälfte oder null
function andereHaelfte(x, y, z) {
  const b = welt.roh(x, y, z), t = D.truhenteil(b); if (!t) return null;
  const r = D.richtung(b), s = t === 1 ? 1 : -1, ax = x + D.RECHTSX[r] * s, az = z + D.RECHTSZ[r] * s, q = welt.roh(ax, y, az);
  return D.truhenteil(q) === 3 - t && D.richtung(q) === r ? [ax, az] : null;
}
function brich(x, y, z, b, bekommt) {
  if (b === D.TRUHE || b === D.OFEN) behaelterRaeumen(x, y, z);
  if (b === D.TRUHE) { const o = andereHaelfte(x, y, z); if (o) welt.setze(o[0], y, o[1], D.TRUHE | D.richtung(welt.roh(x, y, z)) << 6); }   // die andere Hälfte bleibt als einzelne Truhe
  const roh = welt.roh(x, y, z), reif = D.STUFE[roh] > 2, bett = D.istBett(b) ? D.bettVon(welt.bettfarbe(x, y, z)) : 0; if (reif) akte.statistik.geerntet++;
  entferne(x, y, z, b, bekommt); if (D.STUFE[roh] < 0) zaehle('abgebaut', bett || D.BYTEDING[roh] || b, 1);
}
const SCHLAGTAKT = tempo => 0.36 / Math.sqrt(Math.sqrt(tempo));   // Dauer eines Hiebes: bloße Hand gemächlich, Kristall am schnellsten
function abbauen(dt) {
  abbauPause -= dt;
  const t = treffer;
  if (klickL && !t.da) figur.schlag(0.3);           // Schlag in die Luft
  if (!(mausL || klickL) || !t.da) { abbau.an = false; abbau.riss = -1; return; }
  const def = D.BLOECKE[t.block], ding = D.DINGE[inv.id[wahl]], w = ding && ding.werkzeug, passt = w && w.art === def.art, tempo = passt ? D.STUFEN[w.stufe].tempo : 1;
  if (figur.hieb >= 1 && (abbauPause <= 0 || mausL)) figur.schlag(kreativ ? 0.25 : SCHLAGTAKT(tempo));
  if (def.haerte === Infinity || abbauPause > 0) { abbau.an = false; abbau.riss = -1; return; }
  if (kreativ) { brich(t.x, t.y, t.z, t.block, false); abbauPause = 0.25; return; }
  const reicht = def.stufe === 0 || (passt && w.stufe >= def.stufe), dauer = D.abbauzeit(def.haerte, tempo, reicht);
  if (dauer < 0.05) { abbau.an = false; abbau.riss = -1; brich(t.x, t.y, t.z, t.block, reicht); abbauPause = 0.15; return; }   // Pflanzen und Fackeln sofort
  if (!abbau.an || abbau.x !== t.x || abbau.y !== t.y || abbau.z !== t.z) { abbau.an = true; abbau.x = t.x; abbau.y = t.y; abbau.z = t.z; abbau.weit = 0; abbau.takt = 0; }
  abbau.weit += dt / dauer; abbau.takt -= dt;
  if (abbau.takt <= 0) {                            // fünfmal je Sekunde klopft es und es bröckelt an der getroffenen Seite
    abbau.takt += 0.2; klang.stoff('setz', def.klang, t.x + 0.5, t.y + 0.5, t.z + 0.5, 0.3);
    splitter.schlag(t.x, t.y, t.z, t.nx, t.ny, t.nz, t.block, form(t.x, t.y, t.z, welt.roh(t.x, t.y, t.z)), lichtUm(t.x, t.y, t.z));
  }
  abbau.riss = Math.min(9, Math.floor(abbau.weit * 10));
  if (abbau.weit >= 1) { abbau.an = false; abbau.riss = -1; abbauPause = 0.25; brich(t.x, t.y, t.z, t.block, reicht); }
}
function angreifen() {
  if (boote.treffer) { bootSchlag(boote.treffer); return; }
  const w = kreaturen.treffer, ding = D.DINGE[inv.id[wahl]], z = ding && ding.werkzeug;
  const schaden = kreativ ? 100 : !z ? 1 : z.art === D.SCHWERT ? 3 + z.stufe * 2 : 1 + D.STUFEN[z.stufe].schaden;
  klang.spiele('hieb', 0.6, 0.95 + Math.random() * 0.1); hiebPause = 0.38; figur.schlag(0.36);
  if (kreaturen.schlage(w, schaden, fx, fz, welt) && !kreativ && w.klein <= 0) { const a = ARTEN[w.art]; if (a.fisch) wirf(D.FISCH_ROH + w.art - 14, 1, w.x, w.y + 0.3, w.z); else if (a.fleisch) wirf(D.FLEISCH_ROH, a.fleisch, w.x, w.y + 0.3, w.z); if (a.wolle && w.geschoren <= 0) wirf(D.WOLLE, a.wolle, w.x, w.y + 0.4, w.z); }
}
function bootSchlag(b) {
  hiebPause = 0.38; figur.schlag(0.36); klang.stoff('setz', 'holz', b.x, b.y, b.z, 0.8); b.getroffen = 0.3; b.leben -= kreativ ? 9 : 1; b.vx += fx * 1.2; b.vz += fz * 1.2; b.ruht = 0; if (b.leben > 0) return;
  splitter.bruch(Math.floor(b.x), Math.floor(b.y), Math.floor(b.z), D.EICHENBRETTER, GANZ, lichtUm(Math.floor(b.x), Math.floor(b.y + 1), Math.floor(b.z))); klang.stoff('bruch', 'holz', b.x, b.y, b.z, 0.9); boote.entferne(b); if (!kreativ) wirf(D.BOOT, 1, b.x, b.y + 0.4, b.z); geaendert = true;
}
function verbrauche() { if (!kreativ) inv.setze(wahl, inv.id[wahl], inv.n[wahl] - 1); geaendert = true; }
function tausche(neu) {                              // ein Stück in der Hand gegen ein anderes tauschen (Eimer)
  geaendert = true; if (kreativ) { if (inv.zaehle([neu]) === 0) inv.lege(neu, 1); return; }
  if (inv.n[wahl] === 1) { inv.setze(wahl, 0, 0); inv.setze(wahl, neu, 1); return; } inv.setze(wahl, inv.id[wahl], inv.n[wahl] - 1); if (inv.lege(neu, 1)) wirf(neu, 1, spieler.x + fx, spieler.y + 1.2, spieler.z + fz);
}
// Tiere füttern, scheren, melken; true = das war gemeint
function amTier(w, id, ding) {
  const a = ARTEN[w.art], f = kreaturen.fuettere(w, id);
  if (f === 1) { setzPause = 0.4; figur.schlag(0.3); klang.bei('essen', w.x, w.y + w.h, w.z, 0.5, 'tiere', 1.2); verbrauche(); return true; }
  if (f === 2) { setzPause = 0.6; melde(`${a.name}: gerade satt`); return true; }
  if (id === D.SCHERE) {
    const n = kreaturen.schere(w); if (!n) { if (w.art === 3) { setzPause = 0.6; melde(w.klein > 0 ? 'Das Lamm ist noch zu klein' : 'Die Wolle muss erst nachwachsen'); return true; } return false; }
    setzPause = 0.5; figur.schlag(0.3); klang.bei('schere', w.x, w.y + 0.8, w.z, 0.8); for (let i = 0; i < 16; i++) splitter.neu(w.x + (Math.random() - 0.5) * 0.9, w.y + 0.5 + Math.random() * 0.6, w.z + (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2, 0.8, 0.09, D.KACHEL.weiss, w.hell); wirf(D.WOLLE, n, w.x, w.y + 1, w.z); return true;
  }
  if (id === D.EIMER && w.art === 4) {
    if (w.klein > 0 || w.milch > 0) { setzPause = 0.6; melde(w.klein > 0 ? 'Das Kalb gibt noch keine Milch' : 'Diese Kuh wurde gerade gemolken'); return true; }
    w.milch = 240; w.schreck = 0; setzPause = 0.5; figur.schlag(0.4); klang.bei('milch', w.x, w.y + 0.5, w.z, 0.8); tausche(D.MILCHEIMER); return true;
  }
  return false;
}
// Arbeiten am Block: Tor, Acker, Aussaat, Setzlinge, Honig; true = erledigt
function amBlock(t, id, ding, neu) {
  const roh = welt.roh(t.x, t.y, t.z), oben = welt.roh(t.x, t.y + 1, t.z);
  if (neu && D.TORWECHSEL[roh] !== undefined) {
    const p = spieler, n = D.TORWECHSEL[roh]; if (D.FEST[n] && (kreaturen.imWeg(t.x, t.y, t.z) || (p.x + p.b > t.x && p.x - p.b < t.x + 1 && p.z + p.b > t.z && p.z - p.b < t.z + 1 && p.y + p.h > t.y && p.y < t.y + 1))) { melde('Das Tor ist versperrt'); return true; }
    welt.setze(t.x, t.y, t.z, n); geaendert = true; klang.bei('tor', t.x + 0.5, t.y + 0.5, t.z + 0.5, 0.7, 'bloecke', D.FEST[n] ? 0.85 : 1.05); figur.schlag(0.24); setzPause = 0.24; return true;
  }
  const zus = neu ? welt.zusatz(t.x, t.y, t.z) : -1; if (zus >= 0 && (D.artVon(zus) === D.TUER || D.artVon(zus) === D.KLAPPE)) { klappe(t.x, t.y, t.z, zus); return true; }
  if (!ding) return false;
  if (ding.werkzeug && ding.werkzeug.art === D.FELDHACKE) {
    if (!D.HACKBAR[t.block]) return false; if (D.FEST[oben] || D.NASS[oben] || (oben !== D.LUFT && !D.WEICHT[oben])) return true;
    if (oben !== D.LUFT) entferne(t.x, t.y + 1, t.z, D.ART[oben], !kreativ); welt.setze(t.x, t.y, t.z, D.ACKER); geaendert = true; klang.stoff('bruch', 'erde', t.x + 0.5, t.y + 1, t.z + 0.5, 0.7); splitter.schlag(t.x, t.y, t.z, 0, 1, 0, D.ERDE, GANZ, lichtUm(t.x, t.y, t.z)); figur.schlag(0.28); setzPause = 0.3; return true;
  }
  if (ding.pflanzt && (D.ART[roh] === D.ACKER || D.STUFE[roh] >= 0)) {
    if (D.ART[roh] === D.ACKER && t.ny >= 0 && oben === D.LUFT) { welt.setze(t.x, t.y + 1, t.z, ding.pflanzt); klang.stoff('setz', 'pflanze', t.x + 0.5, t.y + 1, t.z + 0.5, 0.7); figur.schlag(0.24); setzPause = 0.22; verbrauche(); } return true;
  }
  if (ding.setzt) {
    const x = D.WEICHT[roh] ? t.x : t.x + t.nx, y = D.WEICHT[roh] ? t.y : t.y + t.ny, z = D.WEICHT[roh] ? t.z : t.z + t.nz, da = welt.roh(x, y, z); if ((da !== D.LUFT && !D.WEICHT[da]) || !D.ERDIG[welt.roh(x, y - 1, z)]) return true;
    haelfteWeg(x, y, z, da); welt.setze(x, y, z, ding.setzt); stuetze(x, y, z); zaehle('gesetzt', id, 1); klang.stoff('setz', 'pflanze', x + 0.5, y, z + 0.5, 0.7); figur.schlag(0.24); setzPause = 0.24; verbrauche(); return true;
  }
  if (id === D.SCHERE && t.block === D.BIENENSTOCK) {
    const k = stockSchluessel(t.x, t.y, t.z); setzPause = 0.5; if (natur.honig.has(k)) { melde('Die Waben sind noch leer'); return true; }
    natur.honig.set(k, HONIGZEIT); geaendert = true; klang.bei('schere', t.x + 0.5, t.y + 0.5, t.z + 0.5, 0.7); figur.schlag(0.3); wirf(D.HONIG, 1 + (Math.random() * 2 | 0), t.x + 0.5 + t.nx * 0.7, t.y + 0.3 + t.ny * 0.5, t.z + 0.5 + t.nz * 0.7); return true;
  }
  return false;
}
// Eimer, Boot und Angel brauchen die Wasserfläche vor dem Blick; true = erledigt
function amWasser(id, neu) {
  if (id === D.ANGEL) {
    if (!neu) return true; const p = spieler; figur.schlag(0.3); setzPause = 0.35; if (angel.ist === ANGEL_RUHT) { angel.wirf(p.x, p.y + AUGE, p.z, fx, fy, fz); return true; }
    const x = angel.x, y = angel.y, z = angel.z, f = angel.hole(gen, welt, kreaturen); if (!f) return true;
    const s = beute.neu(f.id, f.n, x, y + 0.4, z), w = Math.hypot(p.x - x, p.z - z), t = 0.55 + w * 0.035; s.vx = (p.x - x) / t; s.vz = (p.z - z) / t; s.vy = (p.y + 0.8 - y) / t + 10 * t; s.warte = 0.2; s.flug = t; geaendert = true;
    if (f.fisch >= 0) akte.statistik.gefischt++; melde(f.fisch >= 0 ? `${D.FISCHNAMEN[f.fisch]} gefangen!` : f.fisch === -2 ? `Ein Fund: ${D.DINGE[f.id].name}` : `Beifang: ${D.DINGE[f.id].name}`); return true;
  }
  if (id !== D.EIMER && id !== D.WASSEREIMER && id !== D.BOOT) return false; const p = spieler, o = wasserVor(id === D.EIMER);
  if (id === D.EIMER) {
    if (!o || welt.roh(o[0], o[1], o[2]) !== D.WASSER) return false; setzPause = 0.35; figur.schlag(0.3); welt.setze(o[0], o[1], o[2], D.LUFT); stuetze(o[0], o[1], o[2]); klang.bei('platsch', o[0] + 0.5, o[1] + 0.5, o[2] + 0.5, 0.5, 'sonst', 1.4); tausche(D.WASSEREIMER); return true;
  }
  const t = treffer;
  if (id === D.WASSEREIMER) {
    if (!neu) return true; if (!t.da) return false; let x = t.x, y = t.y, z = t.z; if (D.FEST[t.roh]) { x += t.nx; y += t.ny; z += t.nz; } if (y < 1 || y >= D.CH - 1) return true;
    const da = welt.roh(x, y, z); if (D.FEST[da] || (D.NASS[da] && da !== D.WASSER)) return true; if (da !== D.LUFT && !D.NASS[da]) entferne(x, y, z, D.ART[da], !kreativ);
    welt.setze(x, y, z, D.WASSER); stuetze(x, y, z); setzPause = 0.35; figur.schlag(0.3); klang.bei('platsch', x + 0.5, y + 0.5, z + 0.5, 0.6); splitter.platsch(x + 0.5, y + 0.9, z + 0.5, lichtUm(x, y, z), 0.4); if (!kreativ) tausche(D.EIMER); geaendert = true; return true;
  }
  if (!neu) return true; let b = null; const gier = p.gier;
  if (o) b = boote.setze(welt, o[0] + 0.5, o[1] + 0.8, o[2] + 0.5, gier); else if (t.da && t.ny > 0 && D.FEST[t.roh]) b = boote.setze(welt, t.x + 0.5, t.y + 1.01, t.z + 0.5, gier); else return true;
  if (!b) { melde('Hier ist zu wenig Platz für ein Boot'); return true; } setzPause = 0.4; figur.schlag(0.3); klang.stoff('setz', 'holz', b.x, b.y, b.z, 0.8); if (o) splitter.platsch(b.x, o[1] + 0.9, b.z, 230, 0.5); verbrauche(); return true;
}
// erste Wasserzelle entlang des Blicks, an der Oberfläche; null = keine
function wasserVor(nurQuelle) {
  const p = spieler, bis = treffer.da ? Math.min(REICHWEITE, treffer.weit) : REICHWEITE;
  for (let d = 0; d < bis; d += 0.05) { const x = Math.floor(p.x + fx * d), y = Math.floor(p.y + AUGE + fy * d), z = Math.floor(p.z + fz * d); if (D.NASS[welt.roh(x, y, z)] && !(nurQuelle && welt.flussstufe(x, y, z) >= 0)) return [x, y, z]; } return null;
}
// Essen: rechte Maustaste halten. Das Essen wandert zum Mund, bei jedem Biss fliegen Krümel, geschluckt wird am Ende
const mahl = { an: false, id: 0, wahl: 0, zeit: 0, biss: 0 };
function essenSchritt(dt) {
  if (mahl.an && (!mausR || zustand !== 'spiel' || wahl !== mahl.wahl || inv.id[wahl] !== mahl.id)) mahl.an = false;
  figur.mahl += ((mahl.an ? 1 : 0) - figur.mahl) * Math.min(1, dt * (mahl.an ? 11 : 8)); if (!mahl.an) { figur.rest += (1 - figur.rest) * Math.min(1, dt * 12); return; }
  const p = spieler, ding = D.DINGE[mahl.id], fluessig = mahl.id === D.MILCHEIMER; mahl.zeit += dt; figur.kau = mahl.zeit;
  if (!fluessig) { const z = 1 - Math.min(0.5, Math.floor(mahl.zeit / 0.23) * 0.085); figur.rest += (z - figur.rest) * Math.min(1, dt * 18); }
  if (mahl.zeit >= mahl.biss) {
    mahl.biss += fluessig ? 0.32 : 0.23; klang.spiele((fluessig ? 'trinken' : D.KNUSPRIG.has(mahl.id) ? 'knuspern' : 'kauen') + Math.floor(Math.random() * 3), 0.7, 0.92 + Math.random() * 0.16);
    const licht = lichtUm(Math.floor(p.x), Math.floor(p.y + AUGE), Math.floor(p.z)), weit = ansicht > 0 ? 0.34 : 0.5, c = Math.cos(p.nick), kacheln = D.KRUEMEL[mahl.id] || ['weizen3'], tief = ansicht > 0 ? 0.16 : 0.2;
    for (let i = 0; i < (fluessig ? 3 : 6); i++) splitter.neu(p.x + fx * weit + (Math.random() - 0.5) * 0.14, p.y + AUGE + fy * weit - tief * c, p.z + fz * weit + (Math.random() - 0.5) * 0.14, fx * 0.7 + (Math.random() - 0.5) * 1.3 + p.vx, 0.5 + Math.random() * 1.1, fz * 0.7 + (Math.random() - 0.5) * 1.3 + p.vz, 0.35 + Math.random() * 0.4, 0.018 + Math.random() * 0.018, D.KACHEL[kacheln[i % kacheln.length]], licht);
  }
  if (mahl.zeit < ESSZEIT) return;
  mahl.an = false; setzPause = 0.35; klang.spiele('schluck', 0.8, 0.95 + Math.random() * 0.1); if (kreativ) return;
  p.hunger = Math.min(20, p.hunger + ding.nahrung); if (ding.rest) tausche(ding.rest); else inv.setze(wahl, mahl.id, inv.n[wahl] - 1); geaendert = true;
}
const ESSZEIT = 1.5;
// Mittlere Maustaste: was man ansieht, kommt in die Hand. Im Überleben nur, wenn man es schon dabei hat
const waehlbar = new Set(D.REIHE.map(d => d.id));
function dingImBlick() {
  const w = kreaturen.treffer, t = treffer; if (w) return D.EI_AB + w.art; if (boote.treffer) return D.BOOT; if (!t.da) return 0;
  const roh = welt.roh(t.x, t.y, t.z), zus = welt.zusatz(t.x, t.y, t.z), id = D.istBett(roh) ? D.bettVon(welt.bettfarbe(t.x, t.y, t.z)) : zus >= 0 ? D.bauDing(zus) : D.BYTEDING[roh] || D.ART[roh];
  if (waehlbar.has(id)) return id;
  const b = beuteVon(D.ART[roh], zus)[0]; return b && waehlbar.has(b[0]) ? b[0] : 0;   // Acker, Feldfrüchte
}
function aufnehmen() {
  const id = dingImBlick(); if (!id || mahl.an) return;
  let da = -1; for (let i = 0; i < inv.laenge && da < 0; i++) if (inv.id[i] === id) da = i;
  if (da >= 0 && da < 9) { wahl = da; return; }
  if (da < 0 && !kreativ) { melde(`${D.DINGE[id].name}: nicht im Inventar`); return; }
  let ziel = wahl; if (inv.id[wahl]) for (let i = 0; i < 9; i++) if (!inv.id[i]) { ziel = i; break; }   // zuerst ein freies Fach der Schnellleiste
  const alt = inv.id[ziel], n = inv.n[ziel];
  if (da >= 0) { inv.setze(ziel, id, inv.n[da]); inv.setze(da, alt, n); } else { inv.setze(ziel, id, D.DINGE[id].stapel); if (alt) inv.lege(alt, n, 9); }
  wahl = ziel; geaendert = true; klang.spiele('klick', 0.35, 1.3);
}
function benutzen(neu) {
  const t = treffer, id = inv.id[wahl], ding = D.DINGE[id];
  if (mahl.an) return;
  if (spieler.boot && id !== D.ANGEL && !(ding && ding.nahrung)) return;
  if (kreaturen.treffer && ding && amTier(kreaturen.treffer, id, ding)) return;
  if (neu && boote.treffer && id !== D.BOOT) { einsteigen(boote.treffer); return; }
  if (neu && ding && ding.ei !== undefined && kreaturen.treffer && kreaturen.treffer.art === ding.ei) {   // Spawn-Ei auf ein Tier derselben Art: Jungtier
    const w = kreaturen.treffer; setzPause = 0.24;
    if (!kreaturen.ausEi(welt, ding.ei, w.x, w.y + 0.02, w.z, KINDZEIT)) { melde('Hier ist zu wenig Platz'); return; }
    figur.schlag(0.24); geaendert = true; if (!kreativ) inv.setze(wahl, id, inv.n[wahl] - 1); return;
  }
  if (neu && t.da && !kreaturen.treffer) {
    if (D.istBett(t.block)) {                       // Bett: Startpunkt setzen, nachts schlafen
      const roh = welt.roh(t.x, t.y, t.z), d = BETTWEG[roh >> 6], k = t.block === D.BETT ? 0 : 1, o = [t.x - d[0] * k, t.y, t.z - d[1] * k], neu = !akte.bett || akte.bett.join() !== o.join();
      akte.bett = o; geaendert = true; if (neu) chat.zeile('Startpunkt gesetzt: Du beginnst ab jetzt an diesem Bett.', 8);
      if (nacht) schlafen(); else melde(neu ? 'Startpunkt gesetzt' : 'Schlafen geht nur nachts'); return;
    }
    if (t.block === D.WERKBANK) { fensterAuf('werkbank'); return; }
    if (t.block === D.TRUHE || t.block === D.OFEN) {
      const hole = (x, y, z) => { const k = ort(x, y, z); let b = behaelter.get(k); if (!b) { b = t.block === D.OFEN ? new Ofen(x, y, z) : new Truhe(x, y, z); behaelter.set(k, b); oefenSammeln(); } return b; };
      const b = hole(t.x, t.y, t.z), o = andereHaelfte(t.x, t.y, t.z); if (!o) { fensterAuf(t.block === D.OFEN ? 'ofen' : 'truhe', b); return; }
      const a = hole(o[0], t.y, o[1]), teile = D.truhenteil(welt.roh(t.x, t.y, t.z)) === 1 ? [b.f, a.f] : [a.f, b.f]; fensterAuf('truhe', { art: D.TRUHE, f: new Verbund(teile[0], teile[1]), teile }); return;
    }
  }
  if (t.da && !kreaturen.treffer && amBlock(t, id, ding, neu)) return;
  if (!ding || amWasser(id, neu)) return;
  if (ding.nahrung) {
    if (!kreativ && spieler.hunger >= 19.5) { if (neu) melde('Du bist satt'); return; }
    if (!mahl.an) { mahl.an = true; mahl.id = id; mahl.wahl = wahl; mahl.zeit = 0; mahl.biss = 0.22; } return;
  }
  if (ding.ei !== undefined) {
    if (!t.da || (t.nx === 0 && t.ny === 0 && t.nz === 0)) return;
    setzPause = 0.3;
    if (ARTEN[ding.ei].boese && grad.gegner === 0) { melde('Auf Friedlich gibt es keine Wölfe und Bären'); return; }
    if (!kreaturen.ausEi(welt, ding.ei, t.x + t.nx + 0.5, t.y + (t.ny > 0 ? t.hy : t.ny), t.z + t.nz + 0.5)) { melde(ARTEN[ding.ei].fisch && !D.NASS[welt.roh(t.x + t.nx, t.y + t.ny, t.z + t.nz)] ? 'Fische brauchen Wasser' : kreaturen.platz() ? 'Hier ist zu wenig Platz' : 'Hier sind schon zu viele Tiere'); return; }
    figur.schlag(0.24); geaendert = true; if (!kreativ) inv.setze(wahl, id, inv.n[wahl] - 1); return;
  }
  if (ding.bau) { setzeBauteil(t, id, ding.bau); return; }
  if (ding.bett !== undefined) { setzeBett(t, id, ding.bett); return; }
  if (!D.BLOECKE[id]) return;
  let x, y, z, nx = t.nx, nz = t.nz;
  if (D.FORM[id] === D.F_SEEROSE) { if (!wasserspiegel()) return; x = spiegelOrt[0]; y = spiegelOrt[1]; z = spiegelOrt[2]; } else {
    if (!t.da || (nx === 0 && t.ny === 0 && nz === 0)) return;
    if (D.WEICHT[t.block]) { x = t.x; y = t.y; z = t.z; nx = nz = 0; } else { x = t.x + nx; y = t.y + t.ny; z = t.z + nz; }   // Landgräser werden ersetzt
  }
  const da = welt.roh(x, y, z);
  if (y < 1 || y >= D.CH - 1 || !welt.bereit(x, z) || (da !== D.LUFT && !D.WEICHT[da] && (da !== D.WASSER || id === D.WASSER)) || D.ART[da] === id) return;
  let byte = D.LIEGT_X[id] && t.nx ? D.LIEGT_X[id] : D.LIEGT_X[id] && t.nz ? D.LIEGT_Z[id] : id;   // Stämme liegen, wenn man sie an eine Seite setzt
  if (id === D.ZAUNTOR) byte = torRichtung(x, y, z); else if (D.FORM[id] !== 0 && id !== D.ZAUN) { byte = setzbar(welt, id, x, y, z, nx, nz); if (byte < 0) return; }
  if (D.FEST[id]) {
    const p = spieler;
    if (p.x + p.b > x && p.x - p.b < x + 1 && p.z + p.b > z && p.z - p.b < z + 1 && p.y + p.h > y && p.y < y + 1) return;
    if (kreaturen.imWeg(x, y, z)) return;
  }
  const richtung = id === D.OFEN || id === D.TRUHE ? -Math.round(spieler.gier / (Math.PI / 2)) & 3 : 0;
  if (id === D.TRUHE) byte = truheNeben(x, y, z, richtung); else byte |= richtung << 6;
  haelfteWeg(x, y, z, da); welt.setze(x, y, z, byte); if (D.HOCH[id]) welt.setze(x, y + 1, z, D.OBERTEIL[id]);
  stuetze(x, y, z); if (D.LAUB[id]) natur.vonHand(x, y, z);
  geaendert = true; zaehle('gesetzt', id, 1);
  if (!kreativ) inv.setze(wahl, id, inv.n[wahl] - 1);
  klang.stoff('setz', D.BLOECKE[id].klang, x + 0.5, y + 0.5, z + 0.5, 0.7); setzPause = 0.24; figur.schlag(0.24);
}
// Tür oder Falltür auf und zu; bei einer Doppeltür gehen beide Flügel mit
function klappe(x, y, z, zus) {
  if (D.artVon(zus) === D.TUER && D.lageVon(zus) & D.AUF && [y, D.lageVon(zus) & D.OBENHAELFTE ? y - 1 : y + 1].some(u => kreaturen.imWeg(x, u, z))) { melde('Die Tür ist versperrt'); return; }
  const neu = zus ^ D.AUF << 9, art = D.artVon(zus), l = D.lageVon(zus), stell = (a, u, c, s) => welt.setze(a, u, c, D.BAU_OFFEN | s << 8); stell(x, y, z, neu);
  if (art === D.TUER) {
    const u = l & D.OBENHAELFTE ? y - 1 : y + 1, w = welt.zusatz(x, u, z); if (w >= 0 && (w & 511) === (zus & 511)) stell(x, u, z, w ^ D.AUF << 9);
    const s = (l & 3) + (l & D.ANSCHLAG ? 1 : 3) & 3, a = x + BAUX[s], c = z + BAUZ[s];   // der andere Flügel steht dem Anschlag gegenüber
    for (const v of [y, u]) { const n = welt.zusatz(a, v, c); if (n >= 0 && D.artVon(n) === D.TUER && (D.lageVon(n) & ~D.OBENHAELFTE) === ((l & ~D.OBENHAELFTE) ^ D.ANSCHLAG)) stell(a, v, c, n ^ D.AUF << 9); }
  }
  const auf = (l & D.AUF) === 0; geaendert = true; klang.bei('tor', x + 0.5, y + 0.5, z + 0.5, 0.7, 'bloecke', (auf ? 1.05 : 0.85) * (art === D.TUER ? 0.9 : 1.1)); figur.schlag(0.24); setzPause = 0.24;
}
// Ein Bett setzen: Fußteil hierher, Kopfteil in Blickrichtung davor; die Farbe steht bei beiden Hälften
function setzeBett(t, id, farbe) {
  if (!t.da || (t.nx === 0 && t.ny === 0 && t.nz === 0)) return;
  const p = spieler, weicht = D.WEICHT[t.roh] === 1, x = weicht ? t.x : t.x + t.nx, y = weicht ? t.y : t.y + t.ny, z = weicht ? t.z : t.z + t.nz, r = Math.round(p.gier / (Math.PI / 2)) & 3, kx = x + BETTWEG[r][0], kz = z + BETTWEG[r][1];
  const frei = (a, c) => { const b = welt.roh(a, y, c); return welt.bereit(a, c) && (b === D.LUFT || D.WEICHT[b] === 1) && !kreaturen.imWeg(a, y, c) && !(p.x + p.b > a && p.x - p.b < a + 1 && p.z + p.b > c && p.z - p.b < c + 1 && p.y + p.h > y && p.y < y + D.BETTHOEHE); };
  if (y < 1 || y >= D.CH - 1) return; if (!frei(x, z) || !frei(kx, kz)) { melde('Hier ist zu wenig Platz für ein Bett'); setzPause = 0.24; return; }
  const zus = farbe === D.TUERKIS ? 0 : D.zusatz(D.BETTSTOFF, D.GANZ, farbe) << 8; haelfteWeg(x, y, z, welt.roh(x, y, z)); haelfteWeg(kx, y, kz, welt.roh(kx, y, kz));
  welt.setze(kx, y, kz, D.BETT_KOPF | r << 6 | zus); welt.setze(x, y, z, D.BETT | r << 6 | zus); stuetze(x, y, z); stuetze(kx, y, kz);
  geaendert = true; zaehle('gesetzt', id, 1); if (!kreativ) inv.setze(wahl, id, inv.n[wahl] - 1); klang.stoff('setz', 'holz', x + 0.5, y + 0.5, z + 0.5, 0.7); setzPause = 0.24; figur.schlag(0.24);
}
// Ein Bauteil setzen: Treppe, Stufe, Tür, Falltür, Mauer, Scheibe, Leiter, Ziegel, buntes Glas
function setzeBauteil(t, id, { stoff, art, lage: eigen = 0 }) {
  if (!t.da || (t.nx === 0 && t.ny === 0 && t.nz === 0)) return;
  const p = spieler, blick = Math.round(p.gier / (Math.PI / 2)) & 3, byte = D.bauByte(art, stoff), fertig = (x, y, z) => { geaendert = true; stuetze(x, y, z); zaehle('gesetzt', id, 1); if (!kreativ) inv.setze(wahl, id, inv.n[wahl] - 1); klang.stoff('setz', D.BLOECKE[id].klang, x + 0.5, y + 0.5, z + 0.5, 0.7); setzPause = 0.24; figur.schlag(0.24); };
  const imWeg = (x, y, z, q) => kreaturen.imWeg(x, y, z) || q.some(k => p.x + p.b > x + k[0] / 16 && p.x - p.b < x + k[3] / 16 && p.z + p.b > z + k[2] / 16 && p.z - p.b < z + k[5] / 16 && p.y + p.h > y + k[1] / 16 && p.y < y + k[4] / 16);
  // zwei gleiche Stufen in einem Feld werden zum ganzen Block
  const fuelle = (x, y, z, unten) => {
    const s = art === D.STUFE_ ? welt.zusatz(x, y, z) : -1; if (s < 0 || (s & 511) !== (stoff | art << 6) || (unten !== null && ((D.lageVon(s) & D.OBENHAELFTE) !== 0) === unten)) return false;
    if (imWeg(x, y, z, quaderVon(D.zusatz(stoff, D.STUFE_, (D.lageVon(s) & D.OBENHAELFTE) ^ D.OBENHAELFTE), KEINBAU))) return true;
    const b = D.STOFFE[stoff][1]; welt.setze(x, y, z, b === null ? D.BAU_VOLL | D.zusatz(stoff, D.GANZ) << 8 : b); fertig(x, y, z); return true;
  };
  if (t.ny !== 0 && fuelle(t.x, t.y, t.z, t.ny > 0)) return;
  let weicht = D.WEICHT[t.roh] === 1, x = weicht ? t.x : t.x + t.nx, y = weicht ? t.y : t.y + t.ny, z = weicht ? t.z : t.z + t.nz, sprosse = -1;
  if (art === D.LEITER && anLeiter(t.x, t.y, t.z)) {   // Leiter auf Leiter verlängert sie: nach oben, sonst nach unten
    const r = D.lageVon(welt.zusatz(t.x, t.y, t.z)) & 3, leer = u => welt.roh(t.x, u, t.z) === D.LUFT && traegtBei(welt, t.x, u, t.z, r); let o = t.y, u = t.y; while (anLeiter(t.x, o, t.z)) o++; while (anLeiter(t.x, u, t.z)) u--;
    const ziel = leer(o) ? o : leer(u) ? u : -1; if (ziel < 0) return; x = t.x; y = ziel; z = t.z; weicht = false; sprosse = r;
  } if (fuelle(x, y, z, null)) return;
  const da = welt.roh(x, y, z), frei = q => q === D.LUFT || D.WEICHT[q] === 1; if (y < 1 || y >= D.CH - 1 || !welt.bereit(x, z) || (!frei(da) && da !== D.WASSER)) return;
  const oben = weicht || t.ny > 0 ? 0 : t.ny < 0 ? D.OBENHAELFTE : t.hy > 0.5 ? D.OBENHAELFTE : 0; let lage = eigen;
  if (art === D.TREPPE) lage = blick | oben; else if (art === D.STUFE_) lage = oben;
  else if (art === D.KLAPPE) { let r = blick; if (!weicht && (t.nx || t.nz)) for (let i = 0; i < 4; i++) if (BAUX[i] === -t.nx && BAUZ[i] === -t.nz) r = i; lage = r | oben; }
  else if (art === D.TUER) {
    const u = welt.roh(x, y - 1, z), o = welt.roh(x, y + 1, z); if (!frei(o) && o !== D.WASSER) { melde('Hier ist zu wenig Platz für eine Tür'); return; } if (!D.FEST[u] || (u === D.BAU_OFFEN && D.artVon(welt.zusatz(x, y - 1, z)) !== D.GANZ)) { melde('Eine Tür braucht festen Boden'); return; }
    // Anschlag: neben einer Tür als zweiter Flügel, sonst an der Wand, sonst dort, wohin man gezeigt hat
    const l = blick + 1 & 3, r = blick + 3 & 3, tuer = d => { const n = welt.zusatz(x + BAUX[d], y, z + BAUZ[d]); return n >= 0 && D.artVon(n) === D.TUER && (D.lageVon(n) & 3) === blick; }, wand = d => D.HALT[welt.roh(x + BAUX[d], y, z + BAUZ[d])] + D.HALT[welt.roh(x + BAUX[d], y + 1, z + BAUZ[d])];
    const rechts = tuer(l) ? true : tuer(r) ? false : wand(l) !== wand(r) ? wand(r) > wand(l) : ((t.hx - 0.5) * BAUX[r] + (t.hz - 0.5) * BAUZ[r]) > 0.05; lage = blick | (rechts ? D.ANSCHLAG : 0);
  }
  else if (art === D.LEITER) {                      // an die angeklickte Wand, sonst an die nächste, die trägt
    if (sprosse < 0) { const an = [0, 1, 2, 3].filter(r => traegtBei(welt, x, y, z, r)); if (!an.length) { melde('Eine Leiter braucht eine Wand'); return; } sprosse = an.find(r => BAUX[r] === -t.nx && BAUZ[r] === -t.nz && !weicht) ?? (an.includes(blick) ? blick : an[0]); } lage = sprosse;
  }
  const zus = D.zusatz(stoff, art, lage); if (imWeg(x, y, z, quaderVon(zus, nachbarn(welt, x, y, z)))) return;
  haelfteWeg(x, y, z, da); welt.setze(x, y, z, byte | zus << 8);
  if (art === D.TUER) { haelfteWeg(x, y + 1, z, welt.roh(x, y + 1, z)); welt.setze(x, y + 1, z, byte | (zus | D.OBENHAELFTE << 9) << 8); }
  fertig(x, y, z);
}
const KEINBAU = () => -1;
// Ein Tor schließt an vorhandene Zäune an, sonst steht es quer zum Blick
function torRichtung(x, y, z) {
  const h = (a, c) => D.ZAUNHALT[welt.roh(x + a, y, z + c)], inX = h(1, 0) + h(-1, 0), inZ = h(0, 1) + h(0, -1); if (inX !== inZ) return inX > inZ ? D.TOR_X : D.TOR_Z;
  return Math.abs(Math.cos(spieler.gier)) > 0.707 ? D.TOR_X : D.TOR_Z;
}
// Neue Truhe neben einer einzelnen mit gleicher Blickrichtung: beide werden zur Doppeltruhe
function truheNeben(x, y, z, r) {
  for (const s of [1, -1]) {
    const ax = x + D.RECHTSX[r] * s, az = z + D.RECHTSZ[r] * s; if (welt.roh(ax, y, az) !== (D.TRUHE | r << 6)) continue;
    welt.setze(ax, y, az, (s === 1 ? D.TRUHE_RECHTS : D.TRUHE_LINKS) + r); return (s === 1 ? D.TRUHE_LINKS : D.TRUHE_RECHTS) + r;
  }
  return D.TRUHE | r << 6;
}
// Wo trifft der Blick zuerst auf eine freie Wasseroberfläche? Dort schwimmt eine Seerose.
const spiegelOrt = [0, 0, 0];
function wasserspiegel() {
  const p = spieler, bis = treffer.da ? Math.min(REICHWEITE, treffer.weit) : REICHWEITE;
  for (let d = 0; d < bis; d += 0.05) { const x = Math.floor(p.x + fx * d), y = Math.floor(p.y + AUGE + fy * d), z = Math.floor(p.z + fz * d); if (D.NASS[welt.roh(x, y, z)]) { spiegelOrt[0] = x; spiegelOrt[1] = y + 1; spiegelOrt[2] = z; return welt.roh(x, y + 1, z) === D.LUFT; } }
  return false;
}

// ---------- Tageszeit ----------
const ZT = [0.26, 0.49, 0.80], ZN = [0.008, 0.013, 0.035], HT = [0.68, 0.81, 0.92], HN = [0.028, 0.042, 0.085], LT = [1, 0.985, 0.95], LN = [0.22, 0.265, 0.39], GF = [0.62, 0.24, 0.02];
let nacht = false;
function himmelStellen(dt) {
  const w = zeit * PI2, hoehe = Math.sin(w), tag = glatt(-0.16, 0.2, hoehe), g = grafik;
  nacht = hoehe < -0.1;
  const glut = Math.max(0, 1 - Math.abs(hoehe + 0.01) / 0.24), t = 0.42, ct = Math.cos(t), st = Math.sin(t), cw = Math.cos(w), sw = Math.sin(w);
  // Achsen des gedrehten Himmels: X zur Sonne, Z = Drehachse
  g.sonne[0] = cw; g.sonne[1] = sw * ct; g.sonne[2] = sw * st;
  const d = g.dreh; d[0] = cw; d[3] = sw * ct; d[6] = sw * st; d[1] = -sw; d[4] = cw * ct; d[7] = cw * st; d[2] = 0; d[5] = -st; d[8] = ct;
  const tauch = kameraNass;
  for (let i = 0; i < 3; i++) {
    g.zenit[i] = ZN[i] + (ZT[i] - ZN[i]) * tag; g.horizont[i] = HN[i] + (HT[i] - HN[i]) * tag;
    g.tag[i] = LN[i] + (LT[i] - LN[i]) * tag; g.glut[i] = GF[i] * glut;
  }
  g.tag[2] *= 1 - glut * 0.18; g.tag[1] *= 1 - glut * 0.07;
  // Sonne oder Mond als gerichtetes Licht; bei beiden am Horizont ist es null, so bleibt der Wechsel unsichtbar
  const wolkig = wetter.hier === 0 ? 0 : wetter.staerke, sonnig = hoehe > 0, stand = glatt(0.02, 0.3, Math.abs(hoehe)), q = Math.floor(zeit * D.TAGESLAENGE) / D.TAGESLAENGE * PI2, sq = Math.sin(q), v = sonnig ? 1 : -1;
  g.richtung[0] = Math.cos(q) * v; g.richtung[1] = sq * ct * v; g.richtung[2] = sq * st * v;
  const kraft = stand * (sonnig ? 0.46 : 0.085) * (1 - 0.92 * wolkig), warm = sonnig ? 1 - glatt(0.05, 0.45, hoehe) : 0;
  g.direkt[0] = kraft * (sonnig ? 1 : 0.62); g.direkt[1] = kraft * (sonnig ? 0.96 - 0.2 * warm : 0.76); g.direkt[2] = kraft * (sonnig ? 0.88 - 0.42 * warm : 1);
  g.klar = 1 - wolkig; g.truebe = wolkig;
  if (wolkig > 0) { const grau = 0.05 + 0.55 * tag; for (let i = 0; i < 3; i++) { g.zenit[i] += (grau * [0.82, 0.88, 0.96][i] - g.zenit[i]) * wolkig * 0.85; g.horizont[i] += (grau * [1, 1.04, 1.1][i] - g.horizont[i]) * wolkig * 0.85; g.tag[i] *= 1 - 0.2 * wolkig; g.glut[i] *= 1 - wolkig * 0.9; } }
  const st0 = g.stil > 0 && g.kannVib ? STILE[g.stil] : null;
  if (st0) {                                        // Lichtstile: tiefblaue Nächte, kräftigere Dämmerung, eigene Farbe der Luft
    const n = (1 - tag) * st0.nacht * (1 - 0.5 * wolkig);
    for (let i = 0; i < 3; i++) { g.zenit[i] += n * [0.03, 0.08, 0.145][i]; g.horizont[i] = g.horizont[i] * (1 + (st0.luft[i] - 1) * tag) + n * [0.06, 0.1, 0.18][i]; g.tag[i] *= 1 + 0.55 * n; g.glut[i] *= st0.glut * [1.05, 0.92, 0.8][i]; if (!sonnig) g.direkt[i] *= 1 + 0.9 * n; }
  }
  const weit = (welt.sichtweite * 16 - 6) * (1 - 0.12 * wolkig);
  if (tauch) { const h = 0.1 + 0.9 * tag; g.horizont[0] = 0.05 * h; g.horizont[1] = 0.21 * h; g.horizont[2] = 0.34 * h; g.glut.fill(0); g.nebel0 = -5; g.nebel1 = 26; } else { g.nebel0 = weit * (st0 ? st0.dunst : 0.58); g.nebel1 = weit; if (fernsicht.reichweite > 0) { g.nebel0 = weit * 0.35 * (st0 ? st0.dunst * 1.6 : 1); g.nebel1 = -(st0 ? st0.luftweite : 700) * Math.max(1, Math.pow(fernsicht.reichweite / 1500, 0.7)) * (1 - 0.45 * wolkig) * (0.55 + 0.45 * tag); } }
  g.tauch = tauch ? 1 : 0; g.sterne = 1 - glatt(-0.2, 0.06, hoehe);
}

// ---------- Spielschleife ----------
let schleife = 0;                                   // nur die zuletzt gestartete Schleife läuft weiter
function starte() { if (laeuft) return; laeuft = true; vorher = performance.now(); const n = ++schleife, naechstes = t => { if (!laeuft || n !== schleife) return; requestAnimationFrame(naechstes); bild(t); }; requestAnimationFrame(naechstes); }
let ruhe = 0, musikUhr = 0, dunkelZeit = 0;
// Bleibt das Bild längere Zeit unter 50 FPS, sinkt die Auflösung schrittweise; läuft es wieder flüssig, steigt sie. Bringt das nichts, wird stattdessen
// in zwei Stufen Fernsicht, Bewuchs und Schatten zurückgenommen, bis die Einstellungen geändert werden oder das Spiel neu startet.
const takt = { t: 0, n: 0, gut: 0, zuvor: 0, schritte: 0, sperre: 0, gestiegen: false, spar: 0 };
function anpassen(dt) {
  const g = grafik, k = takt; if (!E.w.grafik.fluessig) return; if (zustand !== 'spiel' || welt.offen) { k.t = k.n = 0; return; }
  k.sperre -= dt; k.t += dt; k.n++; if (k.t < 1.5) return; const fps = k.n / k.t; k.t = k.n = 0; if (k.sperre > 0) return;
  if (fps < 50) {
    k.gut = 0; if (k.gestiegen) { k.gestiegen = false; k.sperre = 300; }
    if (k.schritte >= 2 && fps < k.zuvor * 1.06) { g.auto = 1; k.schritte = 0; if (k.spar < 2) { k.spar++; wendeAn(); k.sperre = 5; } else k.sperre = 180; return; }
    if (k.schritte === 0) k.zuvor = fps; if (g.auto > 0.56) { g.auto = Math.max(0.55, g.auto * 0.88); k.schritte++; }
  } else { k.schritte = 0; if (fps > 56 && g.auto < 1 && ++k.gut >= 20) { k.gut = 0; g.auto = Math.min(1, g.auto / 0.88); k.gestiegen = true; } else if (k.gut > 3) k.gestiegen = false; }
}
function bild(jetzt) {
  const dt = begrenze((jetzt - vorher) / 1000, 0, 0.1), echt = Math.min(1, (jetzt - vorher) / 1000); vorher = jetzt;
  if (document.hidden) return; anpassen(echt);
  if (zustand === 'pause' && ++ruhe % 6) return;    // in der Pause nur sparsam neu zeichnen
  try { schritt(dt, jetzt); } catch (e) { fehler(e); }
}
function schritt(dt, jetzt) {
  const p = spieler;
  welt.aktualisiere(p.x, p.z, zustand === 'laden' ? 12 : 3 + (welt.wartend.length >> 2));
  if (zustand === 'laden') {
    if (!akte) return;
    const f = Math.min(welt.fortschritt(3.5), texturpaket.stand === 1 ? 0.96 : 1); $('ladeB').style.transform = `scaleX(${f})`;
    if (f < 1) return;
    if (wartetAufStart) { if (!startSuchen()) return; wartetAufStart = false; geaendert = true; }
    // liegt an der gespeicherten Stelle inzwischen ein Block, auf ihn heben
    else hebe();
    spielen();
  }
  if (einpassen && welt.bereit(Math.floor(p.x), Math.floor(p.z))) { hebe(); einpassen = false; }
  if (zustand === 'schlaf') schlafSchritt(dt);
  if (zustand === 'spiel' || zustand === 'fenster' || zustand === 'chat' || zustand === 'tot') {
    zeit = (zeit + dt / D.TAGESLAENGE) % 1;
    hiebPause -= dt; setzPause -= dt;
    const n = Math.max(1, Math.ceil(dt * 60 - 0.05)), h = dt / n;
    for (let i = 0; i < n; i++) { if (zustand !== 'tot') { const x = p.x, z = p.z; bewegeSpieler(h); const w = Math.hypot(p.x - x, p.z - z); akte.statistik.meter += w; if (p.boot) akte.statistik.rudern += w; } p.tot = zustand === 'tot'; kreaturen.aktualisiere(h, welt, gen, p, nacht, !kreativ && zustand !== 'tot', zeit, wetter.hier !== 0 && wetter.staerke > 0.4); beute.schritt(h, welt, p, zustand !== 'tot', passtHinein, nimmAuf); splitter.schritt(h, welt); if (!p.boot) steuer.boot = null; boote.schritt(h, welt, steuer); if (p.boot) { p.x = p.boot.x; p.y = p.boot.y - SITZTIEFE; p.z = p.boot.z; } angel.schritt(h, welt, p, wetter.hier === 1, kreaturen); }
    if (angel.ist !== ANGEL_RUHT && (inv.id[wahl] !== D.ANGEL || zustand === 'tot')) angel.weg(); natur.regen = wetter.hier === 1 && wetter.staerke > 0.4; natur.schritt(dt); kreaturen.futter = inv.id[wahl];
    wetter.schritt(dt); wetter.spritzer(welt, splitter); natur.wasser.gischt(dt, spieler, splitter, (s, x, y, z) => klang.stoff('schritt', s, x, y, z, 0.35)); wolkenZug = (wolkenZug + dt * 2.2) % 185600;
    figur.schritt(dt, p);
    if (zustand !== 'tot') koerper(dt);
    for (let i = 0; i < oefen.length; i++) oefen[i].schritt(dt);
    sicherUhr += dt; if (sicherUhr > 15) sichern().catch(() => {});
  }
  wetter.spalten(welt, gen, p.x, p.y + AUGE, p.z, dt); klang.regen(wetter.hier === 1 && !p.kopfNass ? wetter.staerke * (0.25 + 0.45 * wetter.heftig) * Math.min(1, wetter.dicht * 1.5) * (0.12 + 0.88 * (welt.lichtBei(Math.floor(p.x), Math.floor(p.y + AUGE), Math.floor(p.z)) >> 4) / 15) : 0);
  klang.hoerer(p.x, p.y + AUGE, p.z, p.gier);
  if ((musikUhr += dt) > 0.4) { gen.spalte(Math.floor(p.x), Math.floor(p.z)); dunkelZeit = welt.lichtBei(Math.floor(p.x), Math.floor(p.y + AUGE), Math.floor(p.z)) >> 4 === 0 ? dunkelZeit + musikUhr : 0; musik.schritt(musikUhr, gen.biom, zeit, dunkelZeit > 9); musikUhr = 0; }
  p.hub *= Math.exp(-dt * 14); if (p.hub < 0.002 || p.hub > 1.5) p.hub = 0;
  const ey = p.y + AUGE - p.hub, cn = Math.cos(p.nick); fx = -Math.sin(p.gier) * cn; fy = Math.sin(p.nick); fz = -Math.cos(p.gier) * cn;
  strahl(welt, p.x, ey, p.z, fx, fy, fz, REICHWEITE);
  kreaturen.ziele(p.x, ey, p.z, fx, fy, fz, Math.min(4, treffer.da ? treffer.weit : 4));
  boote.ziele(p.x, ey, p.z, fx, fy, fz, Math.min(4, treffer.da ? treffer.weit : 4, kreaturen.treffer ? kreaturen.trefferWeit : 4), p.boot);
  if (zustand === 'spiel') {
    if (kreaturen.treffer || boote.treffer) { abbau.an = false; abbau.riss = -1; if ((mausL || klickL) && hiebPause <= 0) angreifen(); } else abbauen(dt);
    klickL = false;                                 // kurze Klicks zählen auch zwischen zwei Bildern
    if (mausNeu || (mausR && setzPause <= 0)) { const neu = mausNeu; mausNeu = false; benutzen(neu); }
    essenSchritt(dt);
    if (zustand === 'spiel') strahl(welt, p.x, ey, p.z, fx, fy, fz, REICHWEITE);
  }
  else essenSchritt(dt);
  if (zustand === 'fenster') fenster.auffrischen(false);
  hud(dt); chat.schritt(dt); zeichne(ey, dt); messen(jetzt);
  if (fotoWunsch) { fotoWunsch = false; foto(); }  // direkt nach dem Zeichnen, sonst ist die Leinwand leer
}
let kameraNass = false, wolkenZug = 0;
function zeichne(ey, dt) {
  const g = grafik, p = spieler, hinten = ansicht === 1 ? -1 : 1; let kx = p.x, ky = ey, kz = p.z;
  if (ansicht > 0) for (let d = 0.1; d <= 4; d += 0.1) {   // von außen: so weit weg, wie nichts im Weg steht
    const x = p.x + fx * d * hinten, y = ey + fy * d * hinten, z = p.z + fz * d * hinten; if (!frei(welt, x - 0.2, y - 0.2, z - 0.2, x + 0.2, y + 0.2, z + 0.2)) break; kx = x; ky = y; kz = z;
  }
  const cx = Math.floor(kx), cz = Math.floor(kz); kameraNass = nassBei(welt, kx, ky, kz); p.rot = rot;
  if (welt.flussstufe(cx, Math.floor(ky), cz) < 0 && (kameraNass || (D.NASS[welt.roh(cx, Math.floor(ky - 0.2), cz)] === 1 && welt.flussstufe(cx, Math.floor(ky - 0.2), cz) < 0))) {   // knapp an der Oberfläche: ganz darüber oder ganz darunter, sonst schneidet das Bild durch den Spiegel
    const s = Math.floor(kameraNass ? ky : ky - 0.2) + 0.845; if (D.NASS[welt.roh(cx, Math.floor(s) + 1, cz)] !== 1) { if (ky >= s) { kameraNass = false; ky = Math.max(ky, s + 0.13); } else ky = Math.min(ky, s - 0.13); }
  }
  g.groesse(); g.zeit = (g.zeit + dt) % 1000; himmelStellen(dt);
  g.kamera(kx, ky, kz, ansicht === 2 ? p.gier + Math.PI : p.gier, ansicht === 2 ? -p.nick : p.nick, E.w.grafik.sichtfeld * Math.PI / 180, fernsicht.reichweite > 0 ? Math.max(3400, fernsicht.reichweite + 900) : 1400);
  fernsicht.aktualisiere(kx, kz, dt); welt.suche(kx, ky, kz); g.gruenen((x, z, aus) => gen.ton(x, z, aus), zustand === 'laden' ? 1400 : 220);
  const l = welt.lichtBei(Math.floor(p.x), Math.floor(ey), Math.floor(p.z)), id = inv.id[wahl], lebt = zustand !== 'tot' && zustand !== 'laden';
  farblicht.schritt(dt); g.schatten(welt, dt, () => { kreaturen.zeichne(); boote.zeichne(welt, p.boot); if (lebt) figur.zeichne(p, id, 0, 0); });
  g.beginne(welt); kreaturen.zeichne(); beute.zeichne(welt); natur.zeichne(); boote.zeichne(welt, p.boot); if (angel.ist !== ANGEL_RUHT) { const o = rutenspitze(p); angel.zeichne(welt, o[0], o[1], o[2]); } if (ansicht > 0 && lebt && Math.abs(kx - p.x) + Math.abs(ky - ey) + Math.abs(kz - p.z) > 0.7) figur.zeichne(p, id, l >> 4, l & 15);   // steht die Kamera an der Wand im Kopf, bleibt die Figur weg
  g.fern(fernsicht.liste, fernsicht.reichweite); splitter.zeichne(); g.pflanzen(); g.himmel(); if (E.w.grafik.wolken) g.wolken(wolkenZug);
  const t = treffer;
  const rahmen = t.da && !kreaturen.treffer && !boote.treffer && zustand === 'spiel' && !fotoWunsch && ansicht < 2;
  g.durchsichtig(); wetter.zeichne();
  if (rahmen) { if (D.FORM[t.roh] === D.F_BAU) for (const q of quader(welt, t.x, t.y, t.z)) g.auswahl(t.x + q[0] / 16, t.y + q[1] / 16, t.z + q[2] / 16, (q[3] - q[0]) / 16, (q[4] - q[1]) / 16, (q[5] - q[2]) / 16, abbau.riss); else if (D.FORM[t.roh] !== 0) { const k = kasten(welt, t.x, t.y, t.z); g.auswahl(t.x + k[0], t.y + k[1], t.z + k[2], k[3], k[4], k[5], abbau.riss); } else g.auswahl(t.x, t.y, t.z, 1, 1, 1, abbau.riss); }
  if (ansicht === 0 && lebt) figur.zeichneHand(id, l >> 4, l & 15);
  g.fertig(); if (ansicht < 2 && lebt && !fotoWunsch && zustand !== 'fenster') g.kreuz();
}

// Wo endet die Angelrute? In der Ich-Ansicht aus der Lage der Hand gerechnet, von außen aus der Lage des Arms
const spitze = [0, 0, 0];
function rutenspitze(p) {
  if (ansicht > 0) { const s = Math.sin(figur.gier), c = Math.cos(figur.gier); spitze[0] = p.x + c * 0.32 - s * 1.35; spitze[1] = p.y + 1.62; spitze[2] = p.z - s * 0.32 - c * 1.35; return spitze; }
  const k = Math.tan(E.w.grafik.sichtfeld * Math.PI / 360) / Math.tan(0.61), s = figur.hieb < 1 ? Math.sin(figur.hieb * Math.PI) : 0, a = (RUTE[0] - s * 0.2) * k, b = (RUTE[1] - s * 0.25) * k, d = RUTE[2], sg = Math.sin(p.gier), cg = Math.cos(p.gier), sn = Math.sin(p.nick), cn = Math.cos(p.nick);
  const vor = d * cn - b * sn, hoch = d * sn + b * cn; spitze[0] = p.x - sg * vor + cg * a; spitze[1] = p.y + AUGE + hoch; spitze[2] = p.z - cg * vor - sg * a; return spitze;
}
const RUTE = [0.397, -0.085, 1.02];

// ---------- Eingabe ----------
let letzteVor = 0;
function eingaben() {
  setInterval(() => { if (zustand === 'menue' && !document.hidden) musik.schritt(0.4, 7, 0.2, false); }, 400); addEventListener('pointerdown', () => { if (zustand === 'menue') klang.start(); });   // auch das Hauptmenü hat Musik
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    const c = norm(e.code), a = E.aktion(c), imMenue = zustand === 'menue' || zustand === 'pause';
    if (zustand === 'chat') { if (c === 'Escape') { e.preventDefault(); chatZu(true); } return; }
    if (/^F\d/.test(c) && !e.altKey) e.preventDefault();   // F5 darf die Seite nicht neu laden
    if (akte && zustand !== 'laden' && !imMenue && (a === 'leistung' || a === 'foto')) {
      e.preventDefault(); if (e.repeat) return;
      if (a === 'foto') fotoWunsch = true; else { f3 = !f3; $('f3').style.display = f3 ? 'block' : 'none'; $('f3').textContent = ''; fpsN = 0; fpsT = performance.now() - 400; }
      return;
    }
    if (zustand === 'spiel') {
      if (!e.metaKey && !(e.altKey && c === 'F4')) e.preventDefault();
      if (e.repeat) return;
      taste[c] = true;
      if (c === 'Escape') pause();
      else if (spieler.boot && (a === 'sprinten' || a === 'sinken')) { taste[c] = false; aussteigen(); }
      else if (a === 'inventar') fensterAuf('inventar');
      else if (a === 'werfen') wegwerfen(e.ctrlKey);
      else if (a === 'chat') chatAuf();
      else if (a === 'ansicht') { ansicht = (ansicht + 1) % 3; }
      else if (a.startsWith('fach')) wahl = +a[4] - 1;
      else if (a === 'vor') { const t = performance.now(); if (t - letzteVor < 300) spieler.sprint = true; letzteVor = t; }   // zweimal kurz hintereinander: sprinten
      else if (a === 'springen' && kreativ) { const t = performance.now(); if (t - letzteLeer < 300) { spieler.fliegt = !spieler.fliegt; spieler.vy = 0; letzteLeer = 0; } else letzteLeer = t; }
    } else if (zustand === 'fenster' && !e.repeat && (a === 'inventar' || c === 'Escape')) { e.preventDefault(); fensterZu(true); }
    else if (zustand === 'fenster' && !e.repeat && a === 'werfen') fenster.werfe(e.ctrlKey);
    else if (zustand === 'fenster' && !e.repeat && a.startsWith('fach')) fenster.tausche(+a[4] - 1);
    else if (imMenue && c === 'Escape' && !e.repeat) {
      e.preventDefault(); if (seite === 'statistik') statistikZu(); else if (seite === 'wiki') wikiZu(); else if (seite === 'einstellungen' || seite === 'figur') unterseiteZu(); else if (seite === 'neu' || seite === 'loeschen') zeige('menue'); else if (zustand === 'pause') spielen();
    }
  });
  addEventListener('keyup', e => { taste[norm(e.code)] = false; });
  $('bild').addEventListener('mousedown', e => {
    if (zustand !== 'spiel') return;
    if (document.pointerLockElement !== $('bild')) { fange(); return; }
    if (e.button === 0) mausL = klickL = true; else if (e.button === 2) { mausR = true; mausNeu = true; } else if (e.button === 1) { e.preventDefault(); aufnehmen(); }
  });
  addEventListener('mouseup', e => { if (e.button === 0) mausL = false; else if (e.button === 2) mausR = false; });
  addEventListener('mousemove', e => {
    if (zustand !== 'spiel' || document.pointerLockElement !== $('bild') || performance.now() < mausAb || Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return;
    const v = 0.000023 * E.w.maus.tempo; spieler.gier = (spieler.gier - e.movementX * v) % PI2; spieler.nick = begrenze(spieler.nick - e.movementY * v, -1.565, 1.565);
  });
  addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); if (zustand === 'spiel' && kreativ && spieler.fliegt && e.deltaY) flugtempo(e.deltaY < 0); if (zustand !== 'spiel' || (kreativ && spieler.fliegt)) return; } if (zustand === 'spiel' && e.deltaY) wahl = (wahl + (e.deltaY > 0 ? 1 : 8)) % 9; }, { passive: false });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement && zustand !== 'spiel' && zustand !== 'schlaf') { document.exitPointerLock(); return; }   // verspätet eingefangen, während schon ein Menü offen ist
    mausAb = document.pointerLockElement ? performance.now() + 100 : Infinity;   // der erste Sprung zur Bildmitte ist keine Eingabe
    if (!document.pointerLockElement && zustand === 'spiel') pause(); });
  addEventListener('blur', () => { if (zustand === 'spiel' || zustand === 'fenster' || zustand === 'chat') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (zustand === 'spiel' || zustand === 'fenster' || zustand === 'chat') pause(); else if (akte && zustand !== 'laden') sichern().catch(() => {}); } });
  addEventListener('pagehide', () => { if (akte && zustand !== 'laden') sichern().catch(() => {}); });
  $('bNeu').onclick = () => { $('nName').value = 'Neue Welt'; $('nSeed').value = ''; modusWahl(false); gradWahl(D.NORMAL); zeige('neu'); $('nName').select(); };
  $('nUeber').onclick = () => modusWahl(false); $('nKreativ').onclick = () => modusWahl(true); $('nZurueck').onclick = () => zeige('menue'); $('lNein').onclick = () => zeige('menue');
  $('neu').onsubmit = e => { e.preventDefault(); if (zustand !== 'menue') return; klang.start(); erstellen().catch(fehler); };
  for (const [id, tu] of [['nGrad', gradWahl], ['pGrad', setzeGrad]]) D.GRADE.forEach((g, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = g.name; b.onclick = () => tu(i); $(id).append(b); });
  $('pStatistik').onclick = () => statistikAuf(false); $('sZurueck').onclick = statistikZu;
  chat.eingabe.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); if (!e.repeat && zustand === 'chat') chatAbsenden(chat.eingabe.value); } });
  $('pWeiter').onclick = spielen; $('pMenue').onclick = () => verlassen().catch(fehler);
  $('pSichern').onclick = () => { const b = $('pSichern'); b.textContent = 'Speichert …'; sichern().then(() => { b.textContent = 'Gespeichert'; }, () => { b.textContent = 'Speichern fehlgeschlagen'; }); };
  $('tWeiter').onclick = () => { auferstehen(); kreaturen.leeren(); zustand = 'laden'; zeige('laden'); };
  $('pUeber').onclick = () => setzeModus(false); $('pKreativ').onclick = () => setzeModus(true);
  $('bEinstellungen').onclick = $('pEinstellungen').onclick = einstellungenAuf; $('eZurueck').onclick = $('fAbbrechen').onclick = unterseiteZu; $('eWiki').onclick = () => wikiAuf(false); $('wZurueck').onclick = wikiZu;
  $('bFigur').onclick = () => { zeige('figur'); hautfenster.oeffne(figur.haut); };
  $('fFertig').onclick = () => { try { merkeHaut(hautfenster.d); } catch (e) { fehler(e); return; } figur.ziehe(hautfenster.d.slice()); unterseiteZu(); };
  E.baue(); E.beiRegler = (g, n) => { if (g !== 'toene') return; if (n === 'tiere') klang.bei('ruf3', klang.ox, klang.oy, klang.oz, 0.6, 'tiere'); else if (n === 'schritte') klang.stoff('schritt', 'gras', klang.ox, klang.oy, klang.oz, 0.5); else if (n === 'bloecke') klang.stoff('bruch', 'stein', klang.ox, klang.oy, klang.oz, 0.8); else if (n !== 'musik') klang.spiele('klick', 0.8, 1); };
  E.beiAenderung = einstellen; einstellen(); ladeBelegung().then(() => { E.zeige(); tastenZeigen(); });
  $('bild').addEventListener('webglcontextlost', e => { e.preventDefault(); if (akte) sichern().catch(() => {}); fehler(new Error('Die Grafikkarte hat die Verbindung verloren. Bitte das Spiel neu starten.')); });
}
function einstellen() { takt.spar = takt.schritte = takt.gut = takt.sperre = 0; grafik.auto = 1; wendeAn(); }
// Modernes Texturpaket: die Arbeiter malen es beim Start in kleinen Portionen, danach wechselt das Bild
const texturpaket = {
  stand: 0, naechste: 0, offen: 0, liste: null, klein: null, klassisch: null, modern: null, dinge: null,   // stand: 0 nicht begonnen, 1 in Arbeit, 2 fertig
  waehle(modern) { if (modern && this.stand === 0) this.beginne(); this.wechsle(modern && this.stand === 2); },
  beginne() {
    this.stand = 1; grafik.neuesPaket(S, FREI); this.klein = new Uint8Array(D.KACHELN.length * 64 * 64 * 4); this.liste = []; for (let i = 0; i < FELLE.length; i += 8) this.liste.push({ t: 'stoffe', fell: true, ab: i, zahl: Math.min(8, FELLE.length - i) });
    for (let i = 0; i < D.KACHELN.length; i += 8) this.liste.push({ t: 'stoffe', fell: false, ab: i, zahl: Math.min(8, D.KACHELN.length - i) }); this.offen = this.liste.length; for (let w = 0; w < welt.arbeiter.length; w++) this.weiter(w);
  },
  weiter(w) { const m = this.liste.pop(); if (m) welt.stoffAuftrag(w, m); },
  teil(w, m) {
    const f = new Uint8Array(m.farbe); this.weiter(w); if (m.fell) grafik.paketTeil('fell', m.ab, m.zahl, f); else { const r = new Uint8Array(m.relief); grafik.paketTeil('block', m.ab, m.zahl, f); grafik.paketTeil('relief', m.ab, m.zahl, r); verkleinere(f, r, m.zahl, this.klein, m.ab); }
    if (--this.offen) return; grafik.paketFertig(); grafik.neu.bau = grafik.array(this.klein, D.KACHELN.length, 64, true); this.stand = 2; this.modern = baueSymbole(this.klein, true); this.klein = null; grafik.modern = false; this.wechsle(E.w.grafik.texturen === 1, true);
  },
  wechsle(an, sofort) {
    if (grafik.modern === an && !sofort) return; grafik.modern = an; const s = an ? this.modern : this.klassisch; (an ? this.klassisch : this.modern || s).zeige(false); s.zeige(); grafik.dingBilder(s); this.dinge.wechsle(s);
  },
};
function wendeAn() {                                // Einstellungen anwenden
  const g = E.w.grafik; texturpaket.waehle(g.texturen === 1); if (welt.sichtweite !== g.sicht) welt.setzeSichtweite(g.sicht);
  const spar = takt.spar; fernsicht.reichweite = g.fern ? Math.max(Math.min(g.fern, [6000, 1500, 600][spar]), g.sicht * 16 + 200) : 0; fernsicht.uhr = 0; grafik.schaerfe = g.schaerfe / 100; grafik.pflanzenWeit = Math.min(g.pflanzen, [16, 6, 4][spar]); grafik.mindest = 0.006 + g.helligkeit * 0.0012; grafik.schattenWeit = spar > 1 ? Math.min(g.schatten, 32) : g.schatten; grafik.voll = g.hell ? 1 : 0; grafik.stil = g.stil; grafik.gamma = g.helligkeit / 125; grafik.weich = g.weich ? 1 : 0; wetter.dicht = g.regen / 100; grafik.buschig = g.laub && spar < 2; klang.stelle(E.w.toene); musik.stelle(E.w.toene.musikAn);
}
function fehler(e) { laeuft = false; if (document.pointerLockElement) document.exitPointerLock(); $('fehler').style.display = 'block'; $('fehler').textContent = 'Es ist ein Fehler aufgetreten:\n\n' + (e && e.message || e); console.error(e); }

// Vom Programmfenster vor dem Schließen aufgerufen
window.sichernVorEnde = async () => { try { if (akte && zustand !== 'laden') await sichern(); await kette; } catch { /* Fenster schließt trotzdem */ } };

async function anfang() {
  await speicher.oeffne();
  grafik = new Grafik($('bild')); const symbole = baueSymbole(grafik.kacheln); lage = symbole.lage; grafik.dingBilder(symbole);
  const dinge = new Dinge(grafik, symbole); symbole.zeige(); texturpaket.klassisch = symbole; texturpaket.dinge = dinge; beute = new Beute(dinge); figur = new Figur(grafik, dinge); hautfenster = new Hautfenster(); splitter = new Splitter(grafik); wetter = new Wetter(grafik);
  anzeige = new Anzeige($('werte')); welt = new Welt(grafik, __ARBEITER__); farblicht = new Farblicht(welt, grafik); fernsicht = new Fernsicht(grafik, welt); { const farben = blockfarben(grafik.kacheln, KACHELMASS); for (const a of welt.arbeiter) a.postMessage({ t: 'farben', farben }); } kreaturen = new Kreaturen(grafik, klang); welt.beiInstrument = m => musik.nimm(m); boote = new Boote(grafik, splitter, klang); angel = new Angel(grafik, splitter, klang); natur = new Natur(welt, dinge, { stuetze, wirf, klang: (s, x, y, z) => klang.stoff('bruch', s, x, y, z, 0.5), belegt: (x, y, z) => { const p = spieler; return kreaturen.imWeg(x, y, z) || (Math.abs(p.x - x - 0.5) < 0.85 && Math.abs(p.z - z - 0.5) < 0.85 && p.y < y + 12 && p.y + p.h > y); }, hoch: hebe, raeume: (x, y, z) => { const b = welt.roh(x, y, z); entferne(x, y, z, D.ART[b], !kreativ); } });
  kreaturen.herz = (x, y, z) => splitter.herz(x, y, z, 240); kreaturen.beiEi = w => wirf(D.HUEHNEREI, 1, w.x, w.y + 0.2, w.z); kreaturen.beiNachwuchs = (art, da) => { if (da) { akte.statistik.nachwuchs++; geaendert = true; } else melde('Für ein Jungtier ist kein Platz'); }; kreaturen.platsch = (x, y, z, wucht) => { splitter.platsch(x, y, z, 220, wucht); if (wucht > 0.25) klang.bei('platsch', x, y, z, 0.25, 'tiere', 1.5); }; kreaturen.blase = (x, y, z) => splitter.blase(x, y, z, 200); kreaturen.staub = (x, y, z) => { const b = welt.roh(Math.floor(x), Math.floor(y - 0.3), Math.floor(z)); if (D.FEST[b]) splitter.neu(x, y + 0.05, z, (Math.random() - 0.5) * 2, 1.2 + Math.random(), (Math.random() - 0.5) * 2, 0.5, 0.06, splitter.kachel(D.ART[b]), welt.lichtBei(Math.floor(x), Math.floor(y), Math.floor(z))); }; fenster = new Fenster(lage, klang); fenster.beiHerstellung = (id, n) => zaehle('hergestellt', id, n); fenster.beiWurf = werfen; fenster.beiRest = (id, n) => wirf(id, n, spieler.x, spieler.y + 1, spieler.z);
  for (let i = 0; i < 9; i++) { const f = new Fach(lage); $('leiste').append(f.e); leiste.push(f); }
  welt.beiStoff = (w, m) => texturpaket.teil(w, m); wendeAn(); eingaben(); await menue();
  if (__TEST__) window.T = { get farblicht() { return farblicht; }, spieler, quader, get fern() { return fernsicht; }, get welt() { return welt; }, get zustand() { return zustand; }, get inv() { return inv; }, kreaturen, grafik, fenster, D, treffer, behaelter: () => behaelter, zeit(v) { if (v !== undefined) zeit = v; return zeit; }, frei, sichern, klang, chat, ARTEN, TUN, get kreativ() { return kreativ; }, get nacht() { return nacht; }, get gen() { return gen; }, taste, E, beute, figur, hautfenster, abbau, splitter, wetter, get mausL() { return mausL; }, benutzen, brich, melde, setzbar, haelt, get ansicht() { return ansicht; }, akte: () => akte, wahl(v) { wahl = v; }, get natur() { return natur; }, musik, komponiere, Musik, get angel() { return angel; }, get boote() { return boote; }, einsteigen, aussteigen, mahl, maus(l, r) { mausL = l; mausNeu = r && !mausR; mausR = r; }, schritt };
}
anfang().catch(fehler);
