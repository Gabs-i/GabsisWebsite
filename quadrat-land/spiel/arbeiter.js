// Web Worker: erzeugt Chunks und Netze.
import { Generator } from './welt-gen.js';
import { vernetzen } from './netz.js';

let gen = null;
onmessage = e => {
  const m = e.data;
  if (m.t === 'seed') gen = new Generator(m.seed, m.fassung);
  else if (m.t === 'gen') {
    gen.chunk(m.cx, m.cz, new Uint8Array(m.buf));
    postMessage(m, [m.buf]);
  } else if (m.t === 'netz') {
    const aus = vernetzen(m.buf);
    if (aus !== m.buf) { m.alt = m.buf; m.buf = aus; postMessage(m, [m.buf, m.alt]); } else postMessage(m, [m.buf]);
  }
};
