/* Spielstände für Gabsi's Hub – in die Google-Tabelle unter Erweiterungen → Apps Script einfügen.
   Jede Zeile im Blatt „Spielstände“ ist ein Wert eines Spiels für eine Person:
   Profil | Schlüssel | Wert | Zeit (Millisekunden seit 1970, neuerer Wert gewinnt) */

var BLATT = 'Spielstände';

function blatt_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(BLATT);
  if (!s) {
    s = ss.insertSheet(BLATT);
    s.appendRow(['Profil', 'Schlüssel', 'Wert', 'Zeit']);
    s.setFrozenRows(1);
  }
  // Werte immer als Text speichern, sonst macht Google aus „2026-11-30“ ein Datum
  s.getRange('C:C').setNumberFormat('@');
  return s;
}

function zeilen_(s) {
  var n = s.getLastRow();
  return n < 2 ? [] : s.getRange(2, 1, n - 1, 4).getValues();
}

function antwort_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* Lesen: ?action=profiles  → alle Namen
          ?action=load&name=Gabsi → alle Werte dieser Person */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var z = zeilen_(blatt_());
  if (p.action === 'profiles') {
    var namen = {};
    z.forEach(function (r) { if (r[0]) namen[r[0]] = 1; });
    return antwort_({ ok: true, profiles: Object.keys(namen) });
  }
  if (p.action === 'load') {
    var name = String(p.name || ''), data = {};
    z.forEach(function (r) { if (r[0] === name) data[r[1]] = { v: String(r[2]), t: Number(r[3]) || 0 }; });
    return antwort_({ ok: true, data: data });
  }
  return antwort_({ ok: true, info: "Gabsi's Hub Spielstände" });
}

/* Schreiben: { name: 'Gabsi', changes: { schlüssel: { v: 'wert', t: 1732960000000 } } } */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var b = JSON.parse(e.postData.contents);
    var name = String(b.name || '').trim();
    if (!name) return antwort_({ ok: false, error: 'Kein Name' });
    var s = blatt_(), z = zeilen_(s), idx = {};
    z.forEach(function (r, i) { if (r[0] === name) idx[r[1]] = i; });
    var neu = [], ch = b.changes || {};
    Object.keys(ch).forEach(function (k) {
      var c = ch[k], v = c.v == null ? '' : String(c.v), t = Number(c.t) || Date.now();
      var i = idx[k];
      if (i != null) {
        if ((Number(z[i][3]) || 0) <= t) s.getRange(i + 2, 3, 1, 2).setValues([[v, t]]);
      } else {
        neu.push([name, k, v, t]);
      }
    });
    if (neu.length) s.getRange(s.getLastRow() + 1, 1, neu.length, 4).setValues(neu);
    return antwort_({ ok: true, saved: Object.keys(ch).length });
  } finally {
    lock.releaseLock();
  }
}
