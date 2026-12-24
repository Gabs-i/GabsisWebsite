/* Profile für Gabsi's Hub: Wer spielt?
   Für den Abgleich braucht jedes Gerät einmal das gemeinsame Passwort (steht nur im Google-Script, nie hier).
   Alle Spiele speichern ihren Stand im localStorage. Der Hub merkt sich, welche Werte sich geändert haben
   (das storage-Ereignis meldet Änderungen aus den Quiz-iframes), und gleicht sie mit der Google-Tabelle ab.
   Neuerer Wert gewinnt; Tagesrunden-Verläufe (Datum → Ergebnis) werden zusammengeführt. */
(function () {
  'use strict';
  var URL = window.HUB_SYNC_URL || '';
  var INTERNAL = /^(hubProfil$|hubMeta$|hubSnap:|hubProfiles$|hubSyncAt$|hubSyncPw$|trWikiImg$|appTipClosed$|appTip2Closed$)/;
  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} },
    keys: function () { var a = []; try { for (var i = 0; i < localStorage.length; i++) a.push(localStorage.key(i)); } catch (e) {} return a; }
  };
  var json = function (s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } };
  var profile = ls.get('hubProfil') || '';
  var meta = json(ls.get('hubMeta'), {});           // Schlüssel → Zeitpunkt der letzten Änderung
  var pending = {}, timer = null, listeners = [], state = { status: URL ? 'idle' : 'local', at: +ls.get('hubSyncAt') || 0 };
  var pw = ls.get('hubSyncPw') || '';               // bleibt auf dem Gerät, wird nie als Spielstand abgeglichen (INTERNAL)
  if (URL && !pw) state.status = 'locked';
  var saveMeta = function () { ls.set('hubMeta', JSON.stringify(meta)); };
  var gameKeys = function () { return ls.keys().filter(function (k) { return k && !INTERNAL.test(k); }); };
  function emit(st) { if (st) state.status = st; listeners.forEach(function (fn) { try { fn(state); } catch (e) {} }); }

  /* Nur echte Spielstände (Zahlen, Namen, Datumswerte, Emojis) abgleichen. Alles mit HTML-Zeichen könnte
     eingeschleuster Code sein und wird weder übernommen noch hochgeladen. Gleiche Regel wie im Google-Script. */
  var BAD = /[<>"`\\\u0000]|javascript:/i;
  function clean(k, v, re) {
    re = re || BAD;
    var ok = function (x, d) {
      if (typeof x === 'string') return !re.test(x);
      if (x === null || typeof x !== 'object') return true;
      if (d > 20) return false;
      return Object.keys(x).every(function (n) { return !re.test(n) && n !== '__proto__' && ok(x[n], d + 1); });
    };
    return !re.test(k) && ok(json(v, v), 0);
  }
  /* was früher schon mit HTML auf dieses Gerät gekommen ist, vor dem Spielen entfernen */
  gameKeys().forEach(function (k) { if (!clean(k, ls.get(k), /</)) { ls.del(k); delete meta[k]; } });

  /* Verläufe mit Datum als Schlüssel ({"2026-11-29": …}) aus zwei Geräten vereinen */
  function isHist(o) { return o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length && Object.keys(o).every(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); }); }
  function mergeHist(a, b) {
    var A = json(a, null), B = json(b, null);
    if (!isHist(A) || !isHist(B)) return null;
    var out = {}; Object.keys(B).forEach(function (k) { out[k] = B[k]; }); Object.keys(A).forEach(function (k) { if (!(k in out)) out[k] = A[k]; });
    return JSON.stringify(out);
  }

  /* Anfrage an das Google-Script. Das Passwort geht im Text der Anfrage mit, nicht in der Adresse. */
  function call(o, p) {
    o.pw = p || pw;
    return fetch(URL, { method: 'POST', body: JSON.stringify(o) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) return j;
        var err = new Error((j && j.error) || 'sync'); err.locked = !!j && j.error === 'passwort'; throw err;
      });
  }
  function failed(e) {
    if (e && e.locked) { pw = ''; ls.del('hubSyncPw'); emit('locked'); }
    else emit('offline');
  }

  /* Änderungen aus den Spielen mitbekommen */
  window.addEventListener('storage', function (e) {
    if (!profile || !e.key || INTERNAL.test(e.key)) return;
    meta[e.key] = Date.now(); saveMeta();
    pending[e.key] = 1; schedule();
  });
  function schedule() { clearTimeout(timer); timer = setTimeout(push, 2500); }

  function push() {
    var keys = Object.keys(pending).filter(function (k) { return clean(k, ls.get(k)); });
    if (!URL || !pw || !profile || !keys.length) return Promise.resolve();
    var ch = {};
    keys.forEach(function (k) { var v = ls.get(k); ch[k] = { v: v == null ? '' : v, t: meta[k] || Date.now() }; delete pending[k]; });
    emit('saving');
    return call({ action: 'save', name: profile, changes: ch })
      .then(function () { state.at = Date.now(); ls.set('hubSyncAt', String(state.at)); emit('ok'); })
      .catch(function (e) { keys.forEach(function (k) { pending[k] = 1; }); failed(e); });
  }

  /* Stand der Person holen und mit dem Gerät zusammenführen */
  function pull() {
    if (!URL || !pw || !profile) return Promise.resolve();
    emit('loading');
    return call({ action: 'load', name: profile })
      .then(function (j) {
        if (!j.data) throw new Error('load');       // altes Script ohne Passwortschutz
        var srv = {};
        Object.keys(j.data).forEach(function (k) {
          var s = j.data[k];
          if (s && typeof s.v === 'string' && clean(k, s.v)) srv[k] = { v: s.v, t: Number(s.t) || 0 };
          else if (ls.get(k) != null && !INTERNAL.test(k)) meta[k] = Date.now();   // guter Stand vom Gerät ersetzt den schlechten in der Tabelle
        });
        Object.keys(srv).forEach(function (k) {
          if (INTERNAL.test(k)) return;
          var s = srv[k], lv = ls.get(k), lt = meta[k] || 0;
          var m = lv && s.v ? mergeHist(lv, s.v) : null;
          if (m != null) {
            if (m !== lv) ls.set(k, m);
            meta[k] = Math.max(lt, s.t);
            if (m !== s.v) { meta[k] = Date.now(); pending[k] = 1; }
            return;
          }
          if (s.t > lt) { if (s.v === '') ls.del(k); else ls.set(k, s.v); meta[k] = s.t; }
          else if (lt > s.t) pending[k] = 1;
        });
        gameKeys().forEach(function (k) { if (!(k in srv)) { if (!meta[k]) meta[k] = 1; pending[k] = 1; } });
        saveMeta(); state.at = Date.now(); ls.set('hubSyncAt', String(state.at)); emit('ok');
        return push();
      })
      .catch(failed);
  }

  /* Profil wechseln: Stand der bisherigen Person auf dem Gerät sichern, die neue laden */
  function choose(name) {
    name = String(name || '').trim();
    if (name === profile) return;
    var done = function () {
      var keys = gameKeys();
      if (profile) {
        var snap = {}; keys.forEach(function (k) { snap[k] = ls.get(k); });
        ls.set('hubSnap:' + profile, JSON.stringify({ d: snap, m: meta }));
        keys.forEach(function (k) { ls.del(k); });
        meta = {};
      } else {
        /* bisher ohne Profil gespielt: dieser Stand gehört ab jetzt zur gewählten Person (ältere Werte verlieren gegen die Tabelle) */
        keys.forEach(function (k) { if (!meta[k]) meta[k] = 1; });
      }
      if (name) {
        var s = json(ls.get('hubSnap:' + name), null);
        if (s && profile) { Object.keys(s.d || {}).forEach(function (k) { if (s.d[k] != null) ls.set(k, s.d[k]); }); meta = s.m || {}; }
        ls.set('hubProfil', name);
      } else ls.del('hubProfil');
      saveMeta();
      location.reload();
    };
    push().then(done, done);
  }

  function addProfile(name) {
    name = String(name || '').trim().slice(0, 24); if (!name) return;
    var list = json(ls.get('hubProfiles'), []); if (list.indexOf(name) < 0) list.push(name);
    ls.set('hubProfiles', JSON.stringify(list));
  }
  function profiles() {
    var list = (window.HUB_PROFILES || []).slice();
    json(ls.get('hubProfiles'), []).concat(state.remote || []).forEach(function (n) { if (n && list.indexOf(n) < 0) list.push(n); });
    if (profile && list.indexOf(profile) < 0) list.push(profile);
    return list;
  }
  function loadProfiles() {
    if (!URL || !pw) return Promise.resolve(profiles());
    return call({ action: 'profiles' })
      .then(function (j) { state.remote = j.profiles || []; emit(); return profiles(); })
      .catch(function (e) { if (e && e.locked) failed(e); return profiles(); });
  }

  /* Passwort prüfen und erst bei Erfolg auf dem Gerät merken → 'ok' | 'wrong' | 'error' */
  function unlock(p) {
    p = String(p || '').trim();
    if (!URL || !p) return Promise.resolve('wrong');
    return call({ action: 'profiles' }, p).then(function (j) {
      if (!j.profiles) return 'error';              // altes Script ohne Passwortschutz
      pw = p; ls.set('hubSyncPw', p); state.remote = j.profiles; emit('idle');
      return pull().then(function () { return 'ok'; });
    }).catch(function (e) { return e && e.locked ? 'wrong' : 'error'; });
  }

  /* beim Verlassen und beim Zurückkommen abgleichen */
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') push();
    else if (profile && URL && Date.now() - state.at > 60000) pull();
  });
  window.addEventListener('pagehide', function () {
    var keys = Object.keys(pending).filter(function (k) { return clean(k, ls.get(k)); }); if (!URL || !pw || !profile || !keys.length || !navigator.sendBeacon) return;
    var ch = {}; keys.forEach(function (k) { var v = ls.get(k); ch[k] = { v: v == null ? '' : v, t: meta[k] || Date.now() }; });
    try { navigator.sendBeacon(URL, new Blob([JSON.stringify({ action: 'save', pw: pw, name: profile, changes: ch })], { type: 'text/plain' })); } catch (e) {}
  });

  var ready = pull();
  window.HubProfile = {
    name: function () { return profile; },
    synced: !!URL,
    ready: ready,
    choose: choose,
    add: addProfile,
    list: profiles,
    loadProfiles: loadProfiles,
    unlock: unlock,
    state: function () { return state; },
    on: function (fn) { listeners.push(fn); },
    syncNow: function () { return pull(); }
  };
})();
