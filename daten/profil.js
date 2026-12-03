/* Profile für Gabsi's Hub: Wer spielt? Ohne Passwort.
   Alle Spiele speichern ihren Stand im localStorage. Der Hub merkt sich, welche Werte sich geändert haben
   (das storage-Ereignis meldet Änderungen aus den Quiz-iframes), und gleicht sie mit der Google-Tabelle ab.
   Neuerer Wert gewinnt; Tagesrunden-Verläufe (Datum → Ergebnis) werden zusammengeführt. */
(function () {
  'use strict';
  var URL = window.HUB_SYNC_URL || '';
  var INTERNAL = /^(hubProfil$|hubMeta$|hubSnap:|hubProfiles$|hubSyncAt$|trWikiImg$|appTipClosed$|appTip2Closed$)/;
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
  var saveMeta = function () { ls.set('hubMeta', JSON.stringify(meta)); };
  var gameKeys = function () { return ls.keys().filter(function (k) { return k && !INTERNAL.test(k); }); };
  function emit(st) { if (st) state.status = st; listeners.forEach(function (fn) { try { fn(state); } catch (e) {} }); }

  /* Verläufe mit Datum als Schlüssel ({"2026-11-29": …}) aus zwei Geräten vereinen */
  function isHist(o) { return o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length && Object.keys(o).every(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); }); }
  function mergeHist(a, b) {
    var A = json(a, null), B = json(b, null);
    if (!isHist(A) || !isHist(B)) return null;
    var out = {}; Object.keys(B).forEach(function (k) { out[k] = B[k]; }); Object.keys(A).forEach(function (k) { if (!(k in out)) out[k] = A[k]; });
    return JSON.stringify(out);
  }

  /* Änderungen aus den Spielen mitbekommen */
  window.addEventListener('storage', function (e) {
    if (!profile || !e.key || INTERNAL.test(e.key)) return;
    meta[e.key] = Date.now(); saveMeta();
    pending[e.key] = 1; schedule();
  });
  function schedule() { clearTimeout(timer); timer = setTimeout(push, 2500); }

  function push() {
    var keys = Object.keys(pending);
    if (!URL || !profile || !keys.length) return Promise.resolve();
    var ch = {};
    keys.forEach(function (k) { var v = ls.get(k); ch[k] = { v: v == null ? '' : v, t: meta[k] || Date.now() }; delete pending[k]; });
    emit('saving');
    return fetch(URL, { method: 'POST', body: JSON.stringify({ name: profile, changes: ch }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error('save'); state.at = Date.now(); ls.set('hubSyncAt', String(state.at)); emit('ok'); })
      .catch(function () { keys.forEach(function (k) { pending[k] = 1; }); emit('offline'); });
  }

  /* Stand der Person holen und mit dem Gerät zusammenführen */
  function pull() {
    if (!URL || !profile) return Promise.resolve();
    emit('loading');
    return fetch(URL + (URL.indexOf('?') < 0 ? '?' : '&') + 'action=load&name=' + encodeURIComponent(profile))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var srv = (j && j.data) || {};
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
      .catch(function () { emit('offline'); });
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
    if (!URL) return Promise.resolve(profiles());
    return fetch(URL + (URL.indexOf('?') < 0 ? '?' : '&') + 'action=profiles').then(function (r) { return r.json(); })
      .then(function (j) { state.remote = (j && j.profiles) || []; emit(); return profiles(); })
      .catch(function () { return profiles(); });
  }

  /* beim Verlassen und beim Zurückkommen abgleichen */
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') push();
    else if (profile && URL && Date.now() - state.at > 60000) pull();
  });
  window.addEventListener('pagehide', function () {
    var keys = Object.keys(pending); if (!URL || !profile || !keys.length || !navigator.sendBeacon) return;
    var ch = {}; keys.forEach(function (k) { var v = ls.get(k); ch[k] = { v: v == null ? '' : v, t: meta[k] || Date.now() }; });
    try { navigator.sendBeacon(URL, new Blob([JSON.stringify({ name: profile, changes: ch })], { type: 'text/plain' })); } catch (e) {}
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
    state: function () { return state; },
    on: function (fn) { listeners.push(fn); },
    syncNow: function () { return pull(); }
  };
})();
