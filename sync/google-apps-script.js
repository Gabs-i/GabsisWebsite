/* Spielstände für Gabsi's Hub – in die Google-Tabelle unter Erweiterungen → Apps Script einfügen.
   Jede Zeile im Blatt „Spielstände“ ist ein Wert eines Spiels für eine Person:
   Profil | Schlüssel | Wert | Zeit (Millisekunden seit 1970, neuerer Wert gewinnt)

   PASSWORT: nie hier in den Code schreiben (die Datei ist auf GitHub öffentlich), sondern unter
   Projekteinstellungen → Skripteigenschaften anlegen: Eigenschaft SYNC_PASSWORT, Wert = euer Passwort
   (mindestens 12 Zeichen). Ohne diese Eigenschaft lässt das Script niemanden hinein.

   Nach jeder Änderung: Bereitstellen → Bereitstellungen verwalten → Stift → Version „Neue Version“ → Bereitstellen.
   So bleibt der Link gleich. Ohne neue Version läuft der alte Code weiter. */

var BLATT = 'Spielstände';
var MAX_ZEILEN = 5000;     // mehr Einträge nimmt die Tabelle nicht an
var MAX_WERT = 49000;      // eine Zelle fasst höchstens 50.000 Zeichen

function blatt_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(BLATT);
  if (!s) {
    s = ss.insertSheet(BLATT);
    s.appendRow(['Profil', 'Schlüssel', 'Wert', 'Zeit']);
    s.setFrozenRows(1);
  }
  // Immer als Text speichern, sonst macht Google aus „2026-11-30“ ein Datum und aus „=…“ eine Formel
  s.getRange('A:C').setNumberFormat('@');
  return s;
}

function zeilen_(s) {
  var n = s.getLastRow();
  return n < 2 ? [] : s.getRange(2, 1, n - 1, 4).getValues();
}

function antwort_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* '' = Zugang erlaubt, sonst der Grund */
function sperre_(pw) {
  var soll = PropertiesService.getScriptProperties().getProperty('SYNC_PASSWORT') || '';
  soll = soll.trim();
  if (soll.length < 12) return 'nicht eingerichtet';
  return typeof pw === 'string' && pw === soll ? '' : 'passwort';
}

/* Namen und Schlüssel: kurz und nichts, was Google als Formel lesen könnte */
function erlaubt_(t, max) { return t.length > 0 && t.length <= max && !/^[=+\-@']/.test(t) && !VERBOTEN.test(t); }

/* Nur echte Spielstände: Zahlen, Namen, Datumswerte, Emojis. Alles mit HTML-Zeichen wird abgelehnt.
   Der Wert wird dafür entpackt, damit auch verschlüsselte Schreibweisen wie \u003c auffallen. */
var VERBOTEN = /[<>"`\\\u0000]|javascript:/i;
function sauber_(k, v) {
  var o;
  try { o = JSON.parse(v); } catch (e) { o = v; }
  var ok = function (x, tief) {
    if (typeof x === 'string') return !VERBOTEN.test(x);
    if (x === null || typeof x !== 'object') return true;
    if (tief > 20) return false;
    return Object.keys(x).every(function (n) { return !VERBOTEN.test(n) && n !== '__proto__' && ok(x[n], tief + 1); });
  };
  return !VERBOTEN.test(k) && ok(o, 0);
}

/* Über die Adresse allein gibt es keine Daten mehr */
function doGet() {
  return antwort_({ ok: false, error: 'passwort' });
}

/* { pw, action: 'profiles' }              → alle Namen
   { pw, action: 'load', name: 'Gabsi' }   → alle Werte dieser Person
   { pw, action: 'save', name: 'Gabsi', changes: { schlüssel: { v: 'wert', t: 1732960000000 } } } */
function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { b = null; }
  if (!b || typeof b !== 'object') return antwort_({ ok: false, error: 'anfrage' });
  var grund = sperre_(b.pw);
  if (grund) return antwort_({ ok: false, error: grund });

  if (b.action === 'profiles') {
    var namen = Object.create(null);
    zeilen_(blatt_()).forEach(function (r) { if (r[0] !== '') namen[r[0]] = 1; });
    return antwort_({ ok: true, profiles: Object.keys(namen) });
  }
  var name = String(b.name || '').trim();
  if (!erlaubt_(name, 24)) return antwort_({ ok: false, error: 'name' });
  if (b.action === 'load') {
    var data = Object.create(null);
    zeilen_(blatt_()).forEach(function (r) { if (String(r[0]) === name) data[r[1]] = { v: String(r[2]), t: Number(r[3]) || 0 }; });
    return antwort_({ ok: true, data: data });
  }
  if (b.action === 'save') return speichern_(name, b.changes || {});
  return antwort_({ ok: false, error: 'anfrage' });
}

function speichern_(name, ch) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var s = blatt_(), z = zeilen_(s), idx = Object.create(null);
    z.forEach(function (r, i) { if (String(r[0]) === name) idx[r[1]] = i; });
    var neu = [], saved = 0, skipped = [];
    Object.keys(ch).forEach(function (k) {
      var c = ch[k] || {}, v = c.v == null ? '' : String(c.v), t = Number(c.t) || Date.now();
      var i = idx[k];
      if (!erlaubt_(k, 200) || v.length > MAX_WERT || v.charAt(0) === '=' || !sauber_(k, v) ||
          (i == null && z.length + neu.length >= MAX_ZEILEN)) { skipped.push(k); return; }
      if (i != null) {
        if ((Number(z[i][3]) || 0) <= t) s.getRange(i + 2, 3, 1, 2).setValues([[v, t]]);
      } else {
        neu.push([name, k, v, t]);
      }
      saved++;
    });
    if (neu.length) {
      var ab = s.getLastRow() + 1, fehlt = ab + neu.length - 1 - s.getMaxRows();
      if (fehlt > 0) s.insertRowsAfter(s.getMaxRows(), fehlt);
      s.getRange(ab, 1, neu.length, 4).setValues(neu);
    }
    return antwort_({ ok: true, saved: saved, skipped: skipped });
  } finally {
    lock.releaseLock();
  }
}
