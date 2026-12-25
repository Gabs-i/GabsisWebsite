// Weltenspeicher in IndexedDB. Ein Speichervorgang ist eine einzige Transaktion: ganz oder gar nicht.
import { schluessel, ausSchluessel } from './welt.js';

const versprechen = r => new Promise((ja, nein) => { r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); });
const abschluss = t => new Promise((ja, nein) => { t.oncomplete = () => ja(); t.onerror = () => nein(t.error); t.onabort = () => nein(t.error || new Error('Speichern abgebrochen')); });
const bereich = id => IDBKeyRange.bound([id], [id, []]);

export class Speicher {
  async oeffne() {
    const r = indexedDB.open('quadrat-land', 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      db.createObjectStore('welten', { keyPath: 'id' });
      db.createObjectStore('chunks');              // [Welt, cx, cz] -> Uint32Array (Index << 8 | Block; ist das oberste Byte 1, der Zusatz des Bauteils davor)
      db.createObjectStore('behaelter');           // [Welt, x, y, z] -> Truhen- und Ofeninhalt
    };
    this.db = await versprechen(r);
  }
  async liste() { const w = await versprechen(this.db.transaction('welten').objectStore('welten').getAll()); return w.sort((a, b) => b.gespielt - a.gespielt); }
  async anlegen(welt) { const t = this.db.transaction('welten', 'readwrite'); t.objectStore('welten').add(welt); await abschluss(t); }
  async lade(id) {
    const t = this.db.transaction(['welten', 'chunks', 'behaelter']), c = t.objectStore('chunks'), b = t.objectStore('behaelter');
    const [welt, ck, cv, bv] = await Promise.all([versprechen(t.objectStore('welten').get(id)), versprechen(c.getAllKeys(bereich(id))), versprechen(c.getAll(bereich(id))), versprechen(b.getAll(bereich(id)))]);
    const aenderungen = new Map();
    ck.forEach((k, i) => { const m = new Map(); let o = 0; for (const v of cv[i]) if (v >>> 24) m.set(o, m.get(o) & 255 | (v & 0xffff) << 8); else m.set(o = v >>> 8, v & 255); aenderungen.set(schluessel(k[1], k[2]), m); });
    return { welt, aenderungen, behaelter: bv };
  }
  // welt: Weltdatensatz; chunks: Set geänderter Schlüssel; behaelter: Map Schlüssel -> Behälter; weg: gelöschte Behälter
  async sichere(welt, aenderungen, chunks, behaelter, weg) {
    const t = this.db.transaction(['welten', 'chunks', 'behaelter'], 'readwrite'), c = t.objectStore('chunks'), b = t.objectStore('behaelter');
    const fertig = abschluss(t);
    t.objectStore('welten').put(welt);
    for (const k of chunks) { const m = aenderungen.get(k); let n = m.size; for (const v of m.values()) if (v > 255) n++; const d = new Uint32Array(n); let i = 0; for (const [o, v] of m) { d[i++] = o << 8 | v & 255; if (v > 255) d[i++] = 1 << 24 | v >> 8; } c.put(d, [welt.id, ...ausSchluessel(k)]); }
    for (const [x, y, z] of weg) b.delete([welt.id, x, y, z]);
    for (const v of behaelter.values()) b.put(v.daten(), [welt.id, v.x, v.y, v.z]);
    if (t.commit) t.commit();
    await fertig;
  }
  async loesche(id) {
    const t = this.db.transaction(['welten', 'chunks', 'behaelter'], 'readwrite');
    t.objectStore('welten').delete(id); t.objectStore('chunks').delete(bereich(id)); t.objectStore('behaelter').delete(bereich(id));
    await abschluss(t);
  }
}
