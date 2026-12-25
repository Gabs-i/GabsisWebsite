// Web Worker: erzeugt Chunks und Netze.
import { neuerGenerator } from './landschaft.js';
import { vernetzen } from './netz.js';

import { fernfeld } from './fernsicht.js';

let gen = null, farben = null;
onmessage = e => {
  const m = e.data;
  if (m.t === 'seed') gen = neuerGenerator(m.seed, m.fassung);
  else if (m.t === 'farben') farben = m.farben;
  else if (m.t === 'fern') { const f = fernfeld(gen, m.s, m.x, m.z, farben); Object.assign(m, f); postMessage(m, [m.buf]); }
  else if (m.t === 'gen') {
    gen.chunk(m.cx, m.cz, new Uint8Array(m.buf));
    postMessage(m, [m.buf]);
  } else if (m.t === 'netz') {
    const aus = vernetzen(m.buf);
    if (aus !== m.buf) { m.alt = m.buf; m.buf = aus; postMessage(m, [m.buf, m.alt]); } else postMessage(m, [m.buf]);
  }
};
