// WebGL2-Renderer: Chunks, Himmel, Kreaturen, Blockauswahl.
import * as D from './daten.js';
import { baueKacheln, baueFelle, FELLE, T } from './texturen.js';
import { NETZ_AB, QUAD } from './netz.js';

// Himmel und Nebel nutzen dieselbe Funktion, deshalb geht die Landschaft nahtlos in den Himmel über
const HIMMEL = `
uniform vec3 uZenit, uHorizont, uGlut, uSonne;
uniform float uTauch;
vec3 himmel(vec3 d) {
  float h = clamp(d.y, 0., 1.);
  vec3 c = mix(uHorizont, uZenit, 1. - pow(1. - h, 3.2));
  float r = max(dot(normalize(vec3(d.x, .0001, d.z)), normalize(vec3(uSonne.x, 0., uSonne.z + .0001))), 0.);
  c += uGlut * (r * r * .75 + .25) * pow(1. - h, 6.);
  return mix(c, uHorizont, uTauch);
}`;
const LICHT = `
uniform vec3 uTagLicht; uniform float uMin;
vec3 beleuchte(float h, float g) {
  vec3 t = uTagLicht * (h < .5 ? 0. : pow(.83, 15. - h));
  vec3 f = vec3(1., .89, .72) * (g < .5 ? 0. : 1.08 * pow(.84, 14. - g));
  return min(t + f * (1. - t * .85) + uMin, vec3(1.08));
}`;
const FLAECHE = 'const float FL[6] = float[6](.80, .80, 1., .55, .68, .68);';

const VS_CHUNK = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in uvec2 aD;
uniform mat4 uVP; uniform vec3 uOrt; uniform vec2 uNebel; uniform float uZeit, uDehn;
${HIMMEL}${LICHT}${FLAECHE}
const vec3 U[6] = vec3[6](vec3(0,0,-1), vec3(0,0,1), vec3(1,0,0), vec3(1,0,0), vec3(1,0,0), vec3(-1,0,0));
const vec3 V[6] = vec3[6](vec3(0,1,0), vec3(0,1,0), vec3(0,0,-1), vec3(0,0,1), vec3(0,1,0), vec3(0,1,0));
out vec2 vUV; flat out float vS; out vec3 vL; out vec4 vN;
void main() {
  uint a = aD.x, b = aD.y;
  vec3 p = vec3(a & 31u, a >> 10 & 255u, a >> 5 & 31u) + vec3(b >> 8 & 15u, b >> 12 & 15u, b >> 16 & 15u) / 16.;
  int n = int(a >> 18 & 7u); uint e = b >> 20 & 3u;
  float su = e == 1u || e == 2u ? 1. : -1., sv = e >= 2u ? 1. : -1.;
  vec3 r = p + uOrt;
  float weit = length(r);
  if ((b >> 24 & 1u) == 1u) {                       // Pflanze
    vUV = vec2(.5 + su * .5, .5 - sv * .498);
    vL = beleuchte(float(a >> 23 & 15u), float(a >> 27 & 15u));
  } else if ((b >> 23 & 1u) == 1u) {                // Fackel
    vUV = vec2(.5 + su * .0625, n == 2 ? .4 : sv > 0. ? .375 : 1.);
    vL = vec3(1.05);
  } else {
    vUV = vec2(dot(p, U[n]), -dot(p, V[n]));
    if ((b >> 22 & 1u) == 1u) vUV += vec2(uZeit * .035, uZeit * .02);
    vL = beleuchte(float(a >> 23 & 15u), float(a >> 27 & 15u)) * FL[n] * (.46 + .18 * float(a >> 21 & 3u));
    r += (U[n] * su + V[n] * sv) * weit * uDehn;    // schließt Haarrisse zwischen verschmolzenen Flächen
  }
  vS = float(b & 255u);
  float f = clamp((max(length(r.xz), weit * uTauch) - uNebel.x) / (uNebel.y - uNebel.x), 0., 1.);
  vN = vec4(himmel(r / max(weit, .001)), f * f * (3. - 2. * f));
  gl_Position = uVP * vec4(r, 1.);
}`;
const FS_CHUNK = `#version 300 es
precision mediump float; precision mediump sampler2DArray;
uniform sampler2DArray uTex;
in highp vec2 vUV; flat in float vS; in vec3 vL; in vec4 vN; out vec4 aus;
void main() { vec4 c = texture(uTex, vec3(vUV, vS), -.6); aus = vec4(mix(c.rgb * vL, vN.rgb, vN.a), mix(c.a, 1., vN.a)); }`;
// wie FS_CHUNK, aber mit ausgestanzten Stellen: Pflanzen und liegende Gegenstände
const FS_LOCH = FS_CHUNK.replace('aus = vec4(', 'if (c.a < .4) discard; aus = vec4(').replace('mix(c.a, 1., vN.a)', '1.');

const VS_HIMMEL = `#version 300 es
precision highp float;
uniform mat4 uInv; out vec3 vR;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vec4 q = uInv * vec4(p, 1., 1.); vR = q.xyz / q.w; gl_Position = vec4(p, 1., 1.); }`;
const FS_HIMMEL = `#version 300 es
precision highp float;
in vec3 vR; out vec4 aus; uniform float uSterne; uniform mat3 uDreh;
${HIMMEL}
float zz(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
void main() {
  vec3 d = normalize(vR), c = himmel(d);
  if (uTauch < .5) {
    vec3 q = uDreh * d;                              // mitgedrehter Himmel: Sonne liegt auf +x, Mond auf -x
    float hz = smoothstep(-.06, .04, d.y);
    if (uSterne > .01 && d.y > -.05) {
      vec3 a = abs(q); float m = max(a.x, max(a.y, a.z)); vec3 k = q / m * 70.;
      vec3 z = floor(k); float s = zz(z + 17.);
      vec3 l = abs(fract(k) - .5);
      if (a.x == m) l.x = 0.; else if (a.y == m) l.y = 0.; else l.z = 0.;
      if (s > .986) c += vec3(.95, .97, 1.) * uSterne * hz * (s - .986) * 65. * step(max(l.x, max(l.y, l.z)), .16 + (s - .986) * 8.);
    }
    if (q.x > .5) {
      vec2 s = abs(q.yz / q.x); float k = max(s.x, s.y);
      c += vec3(1., .8, .45) * exp(-k * 9.) * .35 * hz;
      if (k < .075) c = mix(c, vec3(1., .97, .8), hz); else if (k < .088) c = mix(c, vec3(1., .88, .55), .8 * hz);
    } else if (q.x < -.5) {
      vec2 s = q.yz / q.x; float k = max(abs(s.x), abs(s.y));
      if (k < .06) { vec2 g = floor((s + .06) / .12 * 12.); float f = zz(vec3(g, 3.)); c = mix(c, vec3(.86, .89, .95) * (f > .72 ? .8 : f > .55 ? .9 : 1.), hz * .97 * max(uSterne, .22)); }
    }
  }
  aus = vec4(c, 1.);
}`;

const VS_WESEN = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aUV; layout(location=2) in vec4 aI;
uniform mat4 uVP; uniform mat4 uK[10]; uniform vec2 uNebel; uniform vec2 uHell; uniform vec4 uTon;
${HIMMEL}${LICHT}
out vec2 vUV; flat out float vS; out vec3 vL; out vec4 vN;
const vec3 N[6] = vec3[6](vec3(1,0,0), vec3(-1,0,0), vec3(0,1,0), vec3(0,-1,0), vec3(0,0,1), vec3(0,0,-1));
void main() {
  mat4 k = uK[int(aI.y)]; vec4 r = k * vec4(aP, 1.); vec3 n = normalize(mat3(k) * N[int(aI.z)]);
  vUV = aUV; vS = aI.x;
  vL = mix(beleuchte(uHell.x, uHell.y) * (.76 + .24 * n.y - .06 * abs(n.z)), uTon.rgb, uTon.a);
  float f = clamp((max(length(r.xz), length(r.xyz) * uTauch) - uNebel.x) / (uNebel.y - uNebel.x), 0., 1.);
  vN = vec4(himmel(normalize(r.xyz)), f * f * (3. - 2. * f));
  gl_Position = uVP * r;
}`;
const VS_KANTE = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; uniform mat4 uVP; uniform vec3 uOrt, uMass; uniform float uSchicht; out vec3 vUV;
void main() {
  int f = gl_VertexID / 6; vec3 q = aP;
  vUV = vec3(f < 2 ? aP.z : aP.x, f < 2 || f > 3 ? 1. - aP.y : aP.z, uSchicht);
  gl_Position = uVP * vec4(uOrt + q * uMass, 1.); gl_Position.z -= .0004 * gl_Position.w;
}`;
const FS_KANTE = `#version 300 es
precision highp float; precision mediump sampler2DArray;
uniform sampler2DArray uTex; uniform float uSchicht; in vec3 vUV; out vec4 aus;
void main() { aus = uSchicht < 0. ? vec4(.05, .05, .06, .75) : texture(uTex, vUV); }`;

export class Grafik {
  constructor(leinwand) {
    this.leinwand = leinwand;
    const gl = this.gl = leinwand.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    if (!gl) throw new Error('WebGL2 wird von diesem Gerät nicht unterstützt.');
    this.pChunk = this.programm(VS_CHUNK, FS_CHUNK);
    this.pPflanze = this.programm(VS_CHUNK, FS_LOCH);
    this.pDing = this.programm(VS_WESEN, FS_LOCH);
    this.pHimmel = this.programm(VS_HIMMEL, FS_HIMMEL);
    this.pWesen = this.programm(VS_WESEN, FS_CHUNK);
    this.pKante = this.programm(VS_KANTE, FS_KANTE);
    this.kacheln = baueKacheln();
    this.tBlock = this.array(this.kacheln, D.KACHELN.length);
    this.tFell = this.array(baueFelle(), FELLE.length);
    this.leer = gl.createVertexArray();
    // gemeinsamer Indexpuffer für alle Netze
    this.ibo = gl.createBuffer(); this.indexQuads = 0;
    this.indizes(16384);
    this.bauKante();
    this.proj = new Float32Array(16); this.blick = new Float32Array(16); this.vp = new Float32Array(16); this.inv = new Float32Array(16);
    this.ebenen = new Float32Array(20); this.dreh = new Float32Array(9);
    this.zenit = new Float32Array(3); this.horizont = new Float32Array(3); this.glut = new Float32Array(3); this.sonne = new Float32Array(3); this.tag = new Float32Array(3);
    this.nebel0 = 0; this.nebel1 = 1; this.tauch = 0; this.sterne = 0; this.zeit = 0;
    this.schaerfe = 1; this.pflanzenWeit = 8; this.mindest = 0.028;   // Einstellungen: Auflösung, Sichtweite der Pflanzen in Chunks, Grundhelligkeit
    this.handSicht = new Float32Array(16);
    this.draws = 0; this.nSicht = 0;
    this.sicht = new Array(1200).fill(null);
    this.kx = this.ky = this.kz = 0;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  }
  programm(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [art, q] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(art); gl.shaderSource(s, q); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s); gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Shader: ' + gl.getProgramInfoLog(p));
    const u = { p };
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
    return u;
  }
  array(daten, n) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, T, T, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, daten);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
    // kein anisotroper Filter: viele Treiber zeichnen nahe Texturen damit verwaschen
    return t;
  }
  indizes(quads) {
    const gl = this.gl;
    if (quads <= this.indexQuads) return;
    const n = Math.max(quads, this.indexQuads * 2), d = new Uint32Array(n * 6);
    for (let i = 0, o = 0; i < n; i++) { const v = i * 4; d[o++] = v; d[o++] = v + 1; d[o++] = v + 2; d[o++] = v; d[o++] = v + 2; d[o++] = v + 3; }
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW);
    this.indexQuads = n;
  }
  bauKante() {
    const gl = this.gl;
    const w = [], l = [], e = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (let f = 0; f < 6; f++) for (const [a, b] of e) {
      const s = f & 1 ? 0 : 1;
      w.push(...(f < 2 ? [s, b, a] : f < 4 ? [a, s, b] : [a, b, s]));
    }
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) l.push(0, a, b, 1, a, b, a, 0, b, a, 1, b, a, b, 0, a, b, 1);
    this.vWuerfel = gl.createVertexArray(); gl.bindVertexArray(this.vWuerfel);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(w.concat(l)), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  // --- Chunknetze ---
  netzLaden(c, puffer, nOpak, nKlar, nPflanz) {
    this.netzFrei(c);
    const gl = this.gl, n = nOpak + nKlar + nPflanz;
    c.nOpak = nOpak; c.nKlar = nKlar; c.nPflanz = nPflanz;
    if (n === 0) return;
    this.indizes(n);
    c.vao = gl.createVertexArray(); c.vbo = gl.createBuffer();
    gl.bindVertexArray(c.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, c.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(puffer, NETZ_AB, n * QUAD), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 2, gl.UNSIGNED_INT, 8, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bindVertexArray(null);
  }
  netzFrei(c) {
    if (c.vao) { this.gl.deleteVertexArray(c.vao); this.gl.deleteBuffer(c.vbo); c.vao = c.vbo = null; }
    c.nOpak = c.nKlar = c.nPflanz = 0;
  }

  // --- Bild ---
  groesse() {
    const l = this.leinwand, d = Math.min(window.devicePixelRatio || 1, 1.5) * this.schaerfe, b = Math.max(1, Math.round(l.clientWidth * d)), h = Math.max(1, Math.round(l.clientHeight * d));
    if (l.width !== b || l.height !== h) { l.width = b; l.height = h; }
  }
  kamera(x, y, z, gier, nick, fov, weite) {
    this.kx = x; this.ky = y; this.kz = z;
    const p = this.proj, v = this.blick, m = this.vp, a = this.leinwand.width / this.leinwand.height, f = 1 / Math.tan(fov / 2), n = 0.06;
    p.fill(0); p[0] = f / a; p[5] = f; p[10] = -(weite + n) / (weite - n); p[11] = -1; p[14] = -2 * weite * n / (weite - n);
    const cg = Math.cos(gier), sg = Math.sin(gier), cn = Math.cos(nick), sn = Math.sin(nick);
    // rechts (cg,0,-sg), vorn (-sg*cn, sn, -cg*cn), oben (sg*sn, cn, cg*sn)
    v[0] = cg; v[4] = 0; v[8] = -sg; v[1] = sg * sn; v[5] = cn; v[9] = cg * sn; v[2] = sg * cn; v[6] = -sn; v[10] = cg * cn; v[3] = v[7] = v[11] = v[12] = v[13] = v[14] = 0; v[15] = 1;
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) m[c * 4 + r] = p[r] * v[c * 4] + p[4 + r] * v[c * 4 + 1] + p[8 + r] * v[c * 4 + 2] + p[12 + r] * v[c * 4 + 3];
    // Umkehrung nur für Blickstrahlen: Drehung transponiert, Skalierung geteilt
    const i = this.inv; i.fill(0);
    for (let k = 0; k < 3; k++) { i[k] = v[k * 4] * a / f; i[4 + k] = v[k * 4 + 1] / f; i[12 + k] = -v[k * 4 + 2]; } i[15] = 1;
    const e = this.ebenen;
    for (let k = 0; k < 5; k++) {                   // links, rechts, unten, oben, nah
      const achse = k >> 1, s = k & 1 ? -1 : 1;
      let A = m[3] + s * m[achse], B = m[7] + s * m[4 + achse], C = m[11] + s * m[8 + achse], Dd = m[15] + s * m[12 + achse];
      const l = Math.hypot(A, B, C); e[k * 4] = A / l; e[k * 4 + 1] = B / l; e[k * 4 + 2] = C / l; e[k * 4 + 3] = Dd / l;
    }
  }
  imBild(x0, y0, z0, x1, y1, z1) {                  // Quader relativ zur Kamera
    const e = this.ebenen;
    for (let i = 0; i < 20; i += 4) {
      const a = e[i], b = e[i + 1], c = e[i + 2];
      if (a * (a > 0 ? x1 : x0) + b * (b > 0 ? y1 : y0) + c * (c > 0 ? z1 : z0) + e[i + 3] < 0) return false;
    }
    return true;
  }
  himmelUniforms(u) {
    const gl = this.gl;
    gl.uniform3fv(u.uZenit, this.zenit); gl.uniform3fv(u.uHorizont, this.horizont); gl.uniform3fv(u.uGlut, this.glut); gl.uniform3fv(u.uSonne, this.sonne); gl.uniform1f(u.uTauch, this.tauch); gl.uniform1f(u.uMin, this.mindest);
  }

  beginne(welt) {
    const gl = this.gl;
    this.draws = 0; this.nSicht = 0;
    gl.viewport(0, 0, this.leinwand.width, this.leinwand.height);
    gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    const u = this.pChunk;
    gl.useProgram(u.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tBlock);
    gl.uniformMatrix4fv(u.uVP, false, this.vp); this.himmelUniforms(u);
    gl.uniform3fv(u.uTagLicht, this.tag); gl.uniform2f(u.uNebel, this.nebel0, this.nebel1); gl.uniform1f(u.uZeit, this.zeit); gl.uniform1f(u.uDehn, 0.0004);
    // von nah nach fern, der Abstand ergibt sich aus der Ladereihenfolge
    for (let i = 0; i < welt.nNetz; i++) {
      const c = welt.chunkBei(welt.mx + welt.sx[i], welt.mz + welt.sz[i]);
      if (c === null || c.vao === null || c.sichtStempel !== welt.sichtStempel) continue;
      const x = c.cx * 16 - this.kx, z = c.cz * 16 - this.kz;
      if (!this.imBild(x, c.sMin * 16 - this.ky, z, x + 16, c.sMax * 16 + 16 - this.ky, z + 16)) continue;
      this.sicht[this.nSicht++] = c;
      const a = c.kopf[2 + c.sMin], n = c.kopf[3 + c.sMax] - a;
      if (n > 0) {
        gl.uniform3f(u.uOrt, x, -this.ky, z); gl.bindVertexArray(c.vao);
        gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_INT, a * 24); this.draws++;
      }
    }
  }
  pflanzen() {
    const gl = this.gl, u = this.pPflanze, weit = this.pflanzenWeit * 16; let an = false;
    for (let i = 0; i < this.nSicht; i++) {
      const c = this.sicht[i]; if (c.nPflanz === 0) continue;
      const x = c.cx * 16 - this.kx, z = c.cz * 16 - this.kz; if ((x + 8) * (x + 8) + (z + 8) * (z + 8) > weit * weit) continue;
      if (!an) {
        an = true; gl.useProgram(u.p); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tBlock); gl.disable(gl.CULL_FACE);
        gl.uniformMatrix4fv(u.uVP, false, this.vp); this.himmelUniforms(u); gl.uniform3fv(u.uTagLicht, this.tag); gl.uniform2f(u.uNebel, this.nebel0, this.nebel1);
      }
      gl.uniform3f(u.uOrt, x, -this.ky, z); gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.nPflanz * 6, gl.UNSIGNED_INT, (c.nOpak + c.nKlar) * 24); this.draws++;
    }
    if (an) gl.enable(gl.CULL_FACE);
  }
  himmel() {
    const gl = this.gl, u = this.pHimmel;
    gl.useProgram(u.p); this.himmelUniforms(u);
    gl.uniformMatrix4fv(u.uInv, false, this.inv); gl.uniform1f(u.uSterne, this.sterne); gl.uniformMatrix3fv(u.uDreh, false, this.dreh);
    gl.depthMask(false); gl.bindVertexArray(this.leer); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); this.draws++;
  }
  durchsichtig() {
    const gl = this.gl, u = this.pChunk;
    let an = false;
    for (let i = this.nSicht - 1; i >= 0; i--) {
      const c = this.sicht[i];
      if (c.nKlar > 0) {
        if (!an) { an = true; gl.useProgram(u.p); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tBlock); gl.uniform1f(u.uDehn, 0); gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(false); }
        gl.uniform3f(u.uOrt, c.cx * 16 - this.kx, -this.ky, c.cz * 16 - this.kz); gl.bindVertexArray(c.vao);
        gl.drawElements(gl.TRIANGLES, c.nKlar * 6, gl.UNSIGNED_INT, c.nOpak * 24); this.draws++;
      }
      this.sicht[i] = null;
    }
    if (an) { gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.depthMask(true); }
  }
  auswahl(x, y, z, bx, by, bz, riss) {              // Rahmen um den anvisierten Block, dazu Risse beim Abbauen
    const gl = this.gl, u = this.pKante;
    gl.useProgram(u.p); gl.bindVertexArray(this.vWuerfel); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tBlock);
    gl.uniformMatrix4fv(u.uVP, false, this.vp); gl.uniform3f(u.uOrt, x - this.kx, y - this.ky, z - this.kz); gl.uniform3f(u.uMass, bx, by, bz);
    gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    if (riss >= 0) { gl.uniform1f(u.uSchicht, D.RISSE[riss]); gl.drawArrays(gl.TRIANGLES, 0, 36); this.draws++; }
    gl.uniform1f(u.uSchicht, -1); gl.drawArrays(gl.LINES, 36, 24); this.draws++;
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
  }

  // --- Kreaturen ---
  modell(ecken, anzahl) {                          // ecken: Float32Array mit 9 Werten je Ecke (Ort, uv, Schicht, Knochen, Seite, 0)
    const gl = this.gl, v = gl.createVertexArray();
    gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, ecken, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bindVertexArray(null);
    return { vao: v, n: anzahl };
  }
  wesenBeginn() {
    const gl = this.gl, u = this.pWesen;
    gl.useProgram(u.p); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tFell);
    gl.uniformMatrix4fv(u.uVP, false, this.vp); this.himmelUniforms(u); gl.uniform3fv(u.uTagLicht, this.tag); gl.uniform2f(u.uNebel, this.nebel0, this.nebel1);
  }
  // Liegende Gegenstände: Blöcke als kleine Würfel (Blocktexturen), alles andere als Bild (tDing)
  dingBilder(daten, n) { this.tDing = this.array(daten, n); }
  dingBeginn() {
    const gl = this.gl, u = this.pDing;
    gl.useProgram(u.p); gl.disable(gl.CULL_FACE); gl.uniform4f(u.uTon, 0, 0, 0, 0);
    gl.uniformMatrix4fv(u.uVP, false, this.vp); this.himmelUniforms(u); gl.uniform3fv(u.uTagLicht, this.tag); gl.uniform2f(u.uNebel, this.nebel0, this.nebel1);
  }
  ding(modell, knochen, himmel, glut, textur) {
    const gl = this.gl, u = this.pDing;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, textur); gl.uniformMatrix4fv(u.uK, false, knochen); gl.uniform2f(u.uHell, himmel, glut);
    gl.bindVertexArray(modell.vao); gl.drawElements(gl.TRIANGLES, modell.n * 6, gl.UNSIGNED_INT, 0); this.draws++;
  }
  dingTon(r, g, b, a) { this.gl.uniform4f(this.pDing.uTon, r, g, b, a); }
  handBeginn() {                                    // vor allem anderen, mit eigener Linse, damit die Hand nie in Wänden steckt
    const gl = this.gl, m = this.handSicht, f = 1 / Math.tan(0.61), n = 0.05, w = 8;
    m.fill(0); m[0] = f * this.leinwand.height / this.leinwand.width; m[5] = f; m[10] = -(w + n) / (w - n); m[11] = -1; m[14] = -2 * w * n / (w - n);
    gl.clear(gl.DEPTH_BUFFER_BIT); this.dingBeginn(); gl.uniformMatrix4fv(this.pDing.uVP, false, m);
  }
  dingEnde() { this.gl.enable(this.gl.CULL_FACE); }
  wesen(modell, knochen, himmel, glut, getroffen) {
    const gl = this.gl, u = this.pWesen;
    gl.uniformMatrix4fv(u.uK, false, knochen); gl.uniform2f(u.uHell, himmel, glut); gl.uniform4f(u.uTon, 1, 0.25, 0.2, getroffen ? 0.55 : 0);
    gl.bindVertexArray(modell.vao); gl.drawElements(gl.TRIANGLES, modell.n * 6, gl.UNSIGNED_INT, 0); this.draws++;
  }
}
