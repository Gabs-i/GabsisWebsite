// Web Worker: erzeugt Chunks und Netze.
import { neuerGenerator } from './landschaft.js';
import { vernetzen } from './netz.js';

import { fernfeld } from './fernsicht.js';
import { berechne } from './instrumente.js';
import { baueStoff, baueFellfein, S } from './stoffe.js';

let gen = null, farben = null;
onmessage = e => {
  const m = e.data;
  if (m.t === 'seed') gen = neuerGenerator(m.seed, m.fassung);
  else if (m.t === 'farben') farben = m.farben;
  else if (m.t === 'fern') { const f = fernfeld(gen, m.s, m.x, m.z, farben); Object.assign(m, f); postMessage(m, [m.buf]); }
  else if (m.t === 'instrument') { m.d = berechne(m.n, m.m); postMessage(m, [m.d.buffer]); }
  else if (m.t === 'stoffe') {                      // modernes Texturpaket: Kacheln (Farbe und Relief) oder Felle ab Nummer m.ab
    const n = m.zahl * S * S * 4, a = new Uint8Array(n), b = m.fell ? null : new Uint8Array(n);
    for (let i = 0; i < m.zahl; i++) if (m.fell) baueFellfein(m.ab + i, a, i * S * S * 4); else baueStoff(m.ab + i, a, b, i * S * S * 4);
    m.farbe = a.buffer; m.relief = b && b.buffer; postMessage(m, b ? [m.farbe, m.relief] : [m.farbe]);
  }
  else if (m.t === 'gen') {
    gen.chunk(m.cx, m.cz, new Uint8Array(m.buf));
    postMessage(m, [m.buf]);
  } else if (m.t === 'netz') {
    const aus = vernetzen(m.buf, m.bau);
    if (aus !== m.buf) { m.alt = m.buf; m.buf = aus; postMessage(m, [m.buf, m.alt]); } else postMessage(m, [m.buf]);
  }
};
