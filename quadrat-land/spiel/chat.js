// Chat: Verlauf über der Schnellleiste und Eingabezeile. Befehle beginnen mit einem Schrägstrich.
const HOECHSTENS = 80;

// Zerlegt eine Eingabe in Befehl und Werte; null, wenn es kein Befehl ist
export function deute(text) {
  const t = text.trim(); if (t[0] !== '/') return null;
  const w = t.slice(1).trim().split(/\s+/); return { name: w[0] || '', werte: w.slice(1) };
}

export class Chat {
  constructor() { this.e = document.getElementById('chat'); this.liste = document.getElementById('chatListe'); this.eingabe = document.getElementById('chatEingabe'); this.zeilen = []; }
  leeren() { this.zeilen.length = 0; this.liste.textContent = ''; }
  zeile(text, dauer = 8, fehler = false) {
    const e = document.createElement('div'); e.textContent = text; if (fehler) e.className = 'falsch';
    this.liste.append(e); this.zeilen.push({ e, rest: dauer });
    if (this.zeilen.length > HOECHSTENS) this.zeilen.shift().e.remove();
    this.liste.scrollTop = this.liste.scrollHeight;
  }
  schritt(dt) { for (let i = this.zeilen.length - 1; i >= 0; i--) { const z = this.zeilen[i]; if (z.rest > 0 && (z.rest -= dt) <= 0) z.e.classList.add('alt'); } }
  auf() { this.e.classList.add('offen'); this.eingabe.value = ''; this.eingabe.focus(); this.liste.scrollTop = this.liste.scrollHeight; }
  zu() { this.e.classList.remove('offen'); this.eingabe.blur(); this.liste.scrollTop = this.liste.scrollHeight; }
}
