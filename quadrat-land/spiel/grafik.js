// WebGL2-Renderer: Chunks, Himmel, Kreaturen, Blockauswahl.
import * as D from './daten.js';
import { baueKacheln, baueFelle, FELLE, T } from './texturen.js';
import { NETZ_AB, QUAD, K_ENDE } from './netz.js';
import { FX, FY, FZ, DURCHLASS } from './farblicht.js';

// Himmel und Nebel nutzen dieselbe Funktion, deshalb geht die Landschaft nahtlos in den Himmel über
const HIMMEL = `
uniform vec3 uZenit, uHorizont, uGlut, uSonne;
uniform float uTauch; uniform highp float uVib, uHimSatt;
vec3 himmel(vec3 d) {
  float h = clamp(d.y, 0., 1.);
  vec3 c = mix(uHorizont, uZenit, 1. - pow(1. - h, 3.2));
  float r = max(dot(normalize(vec3(d.x, .0001, d.z)), normalize(vec3(uSonne.x, 0., uSonne.z + .0001))), 0.);
  c += uGlut * (r * r * .75 + .25) * pow(1. - h, 6.);
  if (uVib > .5 && uTauch < .5) c = max(mix(vec3(dot(c, vec3(.25, .6, .15))), c, uHimSatt), vec3(0.)) * .97;
  return mix(c, uHorizont, uTauch);
}
// Dunst nach Entfernung: ohne Fernsicht zwischen zwei Grenzen, mit Fernsicht (y < 0) nimmt die klare Luft langsam zu
float dunst(float w, vec2 n) { if (n.y < 0.) return 1. - exp(min(0., n.x - w) / -n.y); float f = clamp((w - n.x) / (n.y - n.x), 0., 1.); return f * f * (3. - 2. * f); }
// Leuchtkraft-Modus: mit linearem Licht über 1 hinaus rechnen; die Farbabstimmung am Ende holt es ins Bild zurück
vec3 linear(vec3 c) { return uVib < .5 ? c : pow(max(c, vec3(0.)), vec3(2.2)); }`;
// Lichtstile: Kraft der Sonne, Farbe von Sonne und Himmelslicht, Belichtung, Sättigung, Kontrast, Leuchten, Strahlen, Randabdunklung, Tönung von Schatten und Lichtern, Farbkraft des Himmels, Mondlicht, Dämmerungsglut, Beginn des Dunstes, Farbe der Luft
export const STILE = [
  { name: 'Standard' },
  { name: 'Natürlich', kraft: 2.7, sonne: [1, 0.98, 0.93], kuehl: [1.2, 1.28, 1.42], hell: 0.74, satt: 0.84, kontrast: 1.0, blum: 0.2, strahl: 0.5, rand: 0.1, tief: [1, 1, 1], hoch: [1, 1, 1], himmel: 1.18, nacht: 1, glut: 1.1, dunst: 0.5, luftweite: 1050, luft: [1, 1, 1] },
  { name: 'Kräftig', kraft: 3.7, sonne: [1.04, 0.98, 0.86], kuehl: [1.02, 1.2, 1.52], hell: 0.66, satt: 1.02, kontrast: 1.06, blum: 0.26, strahl: 1, rand: 0.2, tief: [0.97, 1, 1.05], hoch: [1.02, 1, 0.97], himmel: 1.42, nacht: 1.25, glut: 1.5, dunst: 0.66, luftweite: 1500, luft: [0.94, 1.01, 1.06] },
  { name: 'Stimmungsvoll', kraft: 3.9, sonne: [1.2, 0.95, 0.68], kuehl: [0.8, 0.98, 1.4], hell: 0.68, satt: 0.94, kontrast: 1.12, blum: 0.34, strahl: 1.7, rand: 0.36, tief: [0.88, 1, 1.18], hoch: [1.1, 1, 0.85], himmel: 1.08, nacht: 0.95, glut: 2.1, dunst: 0.18, luftweite: 600, luft: [1.09, 1, 0.86] }];
const SONNENKRAFT = 'uKraft';
// Licht: Himmelslicht von überall (vL), dazu Sonne oder Mond aus einer Richtung (vD), die der Schatten abschneidet
const LICHT = `
uniform vec3 uTagLicht, uDirekt, uRichtung, uSOrt; uniform float uMin, uVoll, uGamma; uniform mat4 uSMat; uniform highp float uSchatten; uniform vec3 uFOrt;
out vec3 vL, vD; out highp vec3 vSch, vFar;
vec3 umlicht(float h, float g, float himmel, float flaeche) {
  vec3 t = uTagLicht * (h < .5 ? 0. : pow(.83, 15. - h)) * himmel;
  vec3 f = vec3(1., .89, .72) * (g < .5 ? 0. : 1.08 * pow(.84, 14. - g)) * flaeche;
  vec3 l = t + f * (1. - min(t, 1.) * .85) + uMin * flaeche; vec3 d = 1. - min(l, vec3(1.));   // Helligkeit hebt vor allem dunkle Stufen
  return mix(l, max(l, 1. - d * d * d * d), uGamma);
}
// n·l bereits ausgerechnet; ohne Schattenkarte gilt nur als besonnt, was unter freiem Himmel liegt
vec3 direkt(vec3 r, vec3 n, float h, float nl) {
  vSch = (uSMat * vec4(r + uSOrt + n * .09, 1.)).xyz * .5 + .5; vFar = ((r + uFOrt + n * .5) / vec3(${FX}, ${FY}, ${FZ})).xzy;
  float fern = uSchatten < .5 ? 1. : smoothstep(.40, .47, max(abs(vSch.x - .5), abs(vSch.y - .5)));
  return uDirekt * max(nl, 0.) * mix(smoothstep(5., 12., h), smoothstep(12.5, 15., h), fern);
}`;
const FLAECHE = `const float FL[6] = float[6](.80, .80, 1., .55, .68, .68);
const float FH[6] = float[6](.66, .66, .74, .5, .61, .61);
const vec3 NO[6] = vec3[6](vec3(1,0,0), vec3(-1,0,0), vec3(0,1,0), vec3(0,-1,0), vec3(0,0,1), vec3(0,0,-1));`;
// Buntes Glas in der Schattenkarte: Farbe und Tiefe der obersten Scheibe; getönt wird nur, was dahinter liegt
const BUNT = `uniform highp sampler2D uBuntTex; uniform highp float uBunt;
vec3 glasfarbe(highp vec3 p) { highp vec4 g = texture(uBuntTex, p.xy); return (p.z * 2. - 1.) * 300. > g.a + .14 ? g.rgb : vec3(1.); }`;
const SCHATTEN = `
uniform highp sampler2DShadow uSTex; uniform highp float uSchatten; in vec3 vL, vD; in highp vec3 vSch, vFar; uniform mediump sampler3D uFarbTex; uniform highp float uFarbe;
${BUNT}
vec3 raumlicht() { if (uFarbe < .5) return vL; vec4 t = texture(uFarbTex, vFar); return vL * (1. - t.a + t.rgb); }   // Himmel und Fackeln hinter buntem Glas
float relD = 1., relA = 1., relG = 0.;              // Relief der Fläche: Anteil am Sonnenlicht, am Umlicht und Glanz
vec3 glas = vec3(1.);                               // Farbe des Glases über der Fläche, gefüllt von besonnt()
vec3 besonnt() {
  if (uSchatten < .5) return vec3(1.); vec3 f = vec3(1.);
  float rand = max(abs(vSch.x - .5), abs(vSch.y - .5)); if (rand > .49) return vec3(1.);
  float s = 0.;
  if (uVib < .5) { const highp float e = .75 / 2048.; s = .25 * (texture(uSTex, vSch + vec3(-e, -e, 0.)) + texture(uSTex, vSch + vec3(e, -e, 0.)) + texture(uSTex, vSch + vec3(-e, e, 0.)) + texture(uSTex, vSch + vec3(e, e, 0.)));
    if (uBunt > .5 && s > 0.) { const highp float w = .6 / 1024.; f = .25 * (glasfarbe(vSch + vec3(-w, -w, 0.)) + glasfarbe(vSch + vec3(w, -w, 0.)) + glasfarbe(vSch + vec3(-w, w, 0.)) + glasfarbe(vSch + vec3(w, w, 0.))); } }
  else {                                            // weicher Rand: acht Proben auf einer Spirale, je Bildpunkt anders gedreht
    highp float d = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853;
    for (int i = 0; i < 8; i++) { highp float w = float(i) * 2.3999632 + d, q = sqrt((float(i) + .5) / 8.) * 2.3 / 2048.; s += texture(uSTex, vSch + vec3(cos(w) * q, sin(w) * q, 0.)); } s *= .125;
    if (uBunt > .5 && s > 0.) { f = vec3(0.); for (int i = 0; i < 6; i++) { highp float w = float(i) * 2.3999632 + d, q = sqrt((float(i) + .5) / 6.) * 1.5 / 1024.; f += glasfarbe(vSch + vec3(cos(w) * q, sin(w) * q, 0.)); } f /= 6.; }
  }
  if (uVib > .5 && uBunt > .5) f = pow(f, vec3(1.7)); glas = mix(vec3(1.), f, s * (1. - smoothstep(.42, .48, rand))); return mix(s * f, vec3(1.), smoothstep(.42, .48, rand));
}
// Farbe der Fläche mal Licht; im Leuchtkraft-Modus kräftige warme Sonne gegen kühlen Himmel
vec3 beleuchte(vec3 c) {
  vec3 g = vec3(0.);
  if (uVib < .5) { vec3 l = raumlicht() * relA; if (vD.r > .004) { vec3 q = vD * besonnt(); g = q * relG * .5; l = l * mix(vec3(1.), glas, .45) + q * relD; } return c * min(l, vec3(1.1)) + g; }
  vec3 l = pow(raumlicht(), vec3(2.2)) * uKuehl * relA; if (vD.r > .004) { vec3 q = vD * uSonnig * uKraft * besonnt(); g = q * relG * .5; l = l * mix(vec3(1.), glas, .4) + q * relD; }
  return pow(c, vec3(2.2)) * l + g;
}`;

// Fernsicht: große Säulen in Einheitsfarben; wo schon ein Chunk steht, wird nichts gezeichnet
const VS_FERN = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in ivec4 aP; layout(location=1) in vec4 aF; uniform mat4 uVP; uniform vec3 uOrt, uFeld; uniform vec2 uNebel; uniform float uRand;
${HIMMEL}${LICHT}${FLAECHE}
flat out vec3 vF; out vec4 vN; out highp vec3 vW; out highp vec2 vC; flat out float vArt;
void main() {
  vec3 p = vec3(aP.xyz) / 8., r = p + uOrt; int n = aP.w; float weit = length(r); vF = aF.rgb; vArt = floor(aF.a * 255. + .5); vC = (p.xz + uFeld.xz - NO[n].xz * .5) / 16.; vW = r;
  float k = vArt > 1.5 ? .84 : 1.; vL = umlicht(15., 0., FH[n], FL[n]) * k; vD = direkt(r, NO[n], 15., dot(NO[n], uRichtung)) * k; vSch = vec3(9.); if (uVoll > .5) { vL = vec3(FL[n]); vD = vec3(0.); }
  float w = length(r.xz); vN = vec4(himmel(r / weit), max(dunst(w, uNebel), smoothstep(uRand * .78, uRand, w))); gl_Position = uVP * vec4(r, 1.);
}`;
const FS_FERN = `#version 300 es
precision highp float; precision highp int;
flat in vec3 vF; in vec4 vN; in highp vec3 vW; in highp vec2 vC; flat in float vArt; out vec4 aus; uniform highp float uVib, uTauch, uHimSatt; uniform vec3 uKuehl, uSonnig, uRichtung, uDirekt, uZenit, uHorizont, uTagLicht; uniform float uKraft; uniform sampler2D uMaske;${SCHATTEN}
void main() {
  ivec2 c = ivec2(floor(vC)) & 127; if (texelFetch(uMaske, c, 0).r > .5) discard;
  vec3 f, nebel = uVib < .5 ? vN.rgb : pow(vN.rgb, vec3(2.2));
  if (vArt > .5 && vArt < 1.5) {                    // Wasser spiegelt den Himmel, flach gesehen stärker
    vec3 v = normalize(vW); float fr = .05 + .95 * pow(1. - max(-v.y, 0.), 5.); vec3 h = mix(uHorizont, uZenit, clamp(-v.y * 2., 0., 1.)); if (uVib > .5) h = pow(h, vec3(2.2));
    f = mix(beleuchte(uVib > .5 ? vec3(.12, .34, .42) : vF * .8), h, min(fr, .62));
  } else f = beleuchte(vF);
  aus = vec4(mix(f, nebel, vN.a), 1.);
}`;
const VS_CHUNK = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in uvec2 aD;
uniform mat4 uVP; uniform vec3 uOrt, uKam; uniform vec2 uNebel; uniform float uZeit, uDehn, uWeich, uBuschWeit;
${HIMMEL}${LICHT}${FLAECHE}
const vec3 U[6] = vec3[6](vec3(0,0,-1), vec3(0,0,1), vec3(1,0,0), vec3(1,0,0), vec3(1,0,0), vec3(-1,0,0));
const vec3 V[6] = vec3[6](vec3(0,1,0), vec3(0,1,0), vec3(0,0,-1), vec3(0,0,1), vec3(0,1,0), vec3(0,1,0));
out vec2 vUV; flat out float vS; out vec4 vN; out highp vec3 vW; flat out vec3 vArt; flat out float vG; flat out vec4 vFluss;   // vFluss: Richtung, 1 = Oberseite, 2 = Seite, Reserve; vW: Ort zur Kamera; vArt: Wasser?, Seite, Himmelslicht; vG: 2 Gras, 3 Laub
void main() {
  uint a = aD.x, b = aD.y; vG = float(b >> 27 & 3u); bool busch = (b >> 24 & 1u) == 1u && vG > 2.5;
  bool nass = (b >> 22 & 1u) == 1u; vFluss = vec4(0.);
  vec3 p = vec3(a & 31u, a >> 10 & 255u, a >> 5 & 31u) + (nass ? vec3(0., b >> 12 & 15u, 0.) : vec3(b >> 8 & 15u, b >> 12 & 15u, b >> 16 & 15u)) / 16.;
  int n = int(a >> 18 & 7u); uint e = b >> 20 & 3u;
  float su = e == 1u || e == 2u ? 1. : -1., sv = e >= 2u ? 1. : -1.;
  if (busch) {                                      // Laubbüschel: schräge Fläche um die Mitte des Laubblocks
    uint w = b >> 8 & 255u; p = vec3(a & 31u, a >> 10 & 255u, a >> 5 & 31u); float dreh = float(w & 7u) * .3927 + float(b >> 16 & 1u) * 1.5708, kipp = (float(w >> 3 & 7u) / 7. - .5) * 1.1; vec3 m = p + .5 + uOrt;
    uint hin = a >> 18 & 31u; p += (vec3(hin % 3u, hin / 3u % 3u, hin / 9u) - 1.) * .3; float g = (.86 + .08 * float(w >> 6 & 3u)) * smoothstep(uBuschWeit, uBuschWeit * .82, length(m.xz)) * smoothstep(.7, 1.9, length(m));
    p += .5 + (vec3(cos(dreh), 0., sin(dreh)) * su + vec3(-sin(dreh) * sin(kipp), cos(kipp), cos(dreh) * sin(kipp)) * sv) * g;
  }
  vec3 r = p + uOrt;
  float weit = length(r); vArt = vec3(float(b >> 22 & 1u), float(n), float(a >> 23 & 15u) / 15.);
  if (busch) {
    vUV = vec2(.5 + su * .5, .5 - sv * .498); float h = float(a >> 23 & 15u); vL = umlicht(h, float(a >> 27 & 15u), .69, .95); vD = direkt(r, vec3(0., 1., 0.), h, .3 + .5 * uRichtung.y);
    if (uVoll > .5) { vL = vec3(.95); vD = vec3(0.); }
    if (uVib > .5) { vec3 w = p + uOrt + uKam; r += vec3(sin(uZeit * 1.3 + w.x * .5 + w.y * .4 + w.z * .3), sin(uZeit * 1.1 + w.x * .4 + w.z * .5) * .6, cos(uZeit * 1.2 + w.z * .5 + w.y * .35)) * .05 * min(1., h / 8.); }
  } else if ((b >> 24 & 1u) == 1u) {                // Pflanze
    vUV = vec2(.5 + su * .5, .5 - sv * .498);
    float h = float(a >> 23 & 15u); vL = umlicht(h, float(a >> 27 & 15u), .74, 1.); vD = direkt(r, vec3(0., 1., 0.), h, .35 + .55 * uRichtung.y);
    if (uVoll > .5) { vL = vec3(1.); vD = vec3(0.); }
    if (uVib > .5) { vec3 w = p + uOrt + uKam; float k = sv > 0. ? 1. : 0.; r.xz += k * vec2(sin(uZeit * 1.7 + w.x * .6 + w.z * .35) + .5 * sin(uZeit * 3.1 + w.z * 1.7), cos(uZeit * 1.4 + w.z * .55 + w.x * .3)) * .055 * min(1., h / 8.); }   // Wind
  } else if ((b >> 23 & 1u) == 1u) {                // Fackel
    vUV = vec2(.5 + su * .0625, n == 2 ? .4 : sv > 0. ? .375 : 1.);
    vL = vec3(uVib > .5 ? 2. : 1.05); vD = vec3(0.); vSch = vec3(9.); vFar = vec3(-1.);
  } else {
    vUV = vec2(dot(p, U[n]), -dot(p, V[n]));
    if (nass) {
      if ((b >> 16 & 1u) == 0u) vUV += vec2(uZeit * .035, uZeit * .02);
      else if (n == 2) { float w = float(b >> 8 & 15u) * .3926991; vFluss = vec4(cos(w), sin(w), 1., 0.); vUV = vec2(dot(p.xz, vec2(-vFluss.y, vFluss.x)), dot(p.xz, vFluss.xy) - uZeit * .8); }
      else { vFluss.z = 2.; vUV.y -= uZeit * 1.9; }
    }
    float h = float(a >> 23 & 15u), ecke = mix(1., .46 + .18 * float(a >> 21 & 3u), uWeich); if ((b >> 29 & 1u) == 1u) { vUV = vUV.yx; vFluss.w = 1.; }
    vL = umlicht(h, float(a >> 27 & 15u), FH[n], FL[n]) * ecke; vD = direkt(r, NO[n], h, dot(NO[n], uRichtung)) * (.4 + .6 * ecke);
    if (uVoll > .5) { vL = vec3(FL[n] * (.3 + .7 * ecke)); vD = vec3(0.); }
    if (uVib > .5) {
      vec3 w = r + uKam;
      if (vG > 2.5) r += vec3(sin(uZeit * 1.3 + w.x * .5 + w.y * .4 + w.z * .3), sin(uZeit * 1.1 + w.x * .4 + w.z * .5) * .6, cos(uZeit * 1.2 + w.z * .5 + w.y * .35)) * .032 * min(1., h / 8.);
      else if (vArt.x > .5 && (n == 2 || (n != 3 && sv > 0.))) r.y += (sin(uZeit * 1.6 + w.x * .8 + w.z * .4) + sin(uZeit * 1.1 - w.x * .35 + w.z * .7)) * .022 - .03;
    }
    r += (U[n] * su + V[n] * sv) * weit * (vArt.x > .5 && uVib > .5 && uTauch < .5 ? .0004 : uDehn);    // schließt Haarrisse zwischen verschmolzenen Flächen
  }
  vS = float(b & 255u | (b >> 25 & 3u) << 8); vW = r;
  vN = vec4(himmel(r / max(weit, .001)), dunst(max(length(r.xz), weit * uTauch), uNebel));
  gl_Position = uVP * vec4(r, 1.);
}`;
const FS_CHUNK = `#version 300 es
precision highp float; precision mediump sampler2DArray;
uniform sampler2DArray uTex; uniform highp float uVib; uniform vec3 uKuehl, uSonnig; uniform float uKraft;
in highp vec2 vUV; flat in float vS; in vec4 vN; out vec4 aus;${SCHATTEN}
void main() { vec4 c = texture(uTex, vec3(vUV, vS), -.6);/*TON*/ vec3 nebel = uVib < .5 ? vN.rgb : pow(vN.rgb, vec3(2.2)); aus = vec4(mix(beleuchte(c.rgb), nebel, vN.a), mix(c.a, 1., vN.a)); }`;
// wie FS_CHUNK, aber mit ausgestanzten Stellen: Pflanzen und liegende Gegenstände
// Grünton der Gegend: weiche Übergänge zwischen den Biomen, dazu leichte Flecken, damit Wiesen und Kronen nicht gleichförmig wirken
const TONKOPF = `flat in float vG; in highp vec3 vW; uniform sampler2D uGruen; uniform highp vec3 uKam;
vec3 toene(vec3 c) {
  if (vG < 1.5) return c; highp vec2 w = vW.xz + uKam.xz; vec4 t = texture(uGruen, w / 512.); float f = texture(uGruen, w.yx / 73.).a - .5;
  float an = vG > 2.5 ? .5 : clamp((c.g - max(c.r, c.b) * .94) * 9., 0., 1.); return c * mix(vec3(1.), t.rgb * 2., an) * (1. + f * (vG > 2.5 ? .22 : .30) * an);
}`;
const mitTon = q => q.replace('void main()', TONKOPF + '\nvoid main()').replace('/*TON*/', ' c.rgb = toene(c.rgb);');
// Modernes Texturpaket: Relief im Licht, Glanz, und auf natürlichem Boden gegeneinander verschobene Ausschnitte, damit sich nichts sichtbar wiederholt
const FS_MODERN = mitTon(FS_CHUNK).replace('void main()', `uniform sampler2DArray uRelief; uniform highp uvec4 uFrei[4]; uniform vec3 uRichtung; flat in vec3 vArt; flat in vec4 vFluss;
${FLAECHE.split('\n')[2]}
const vec3 U[6] = vec3[6](vec3(0,0,-1), vec3(0,0,1), vec3(1,0,0), vec3(1,0,0), vec3(1,0,0), vec3(-1,0,0));
const vec3 V[6] = vec3[6](vec3(0,1,0), vec3(0,1,0), vec3(0,0,-1), vec3(0,0,1), vec3(0,1,0), vec3(0,1,0));
void main()`).replace('vec4 c = texture(uTex, vec3(vUV, vS), -.6);', `highp vec2 dx = dFdx(vUV) * .75, dy = dFdy(vUV) * .75; uint s = uint(vS + .5); vec4 c, r;
  float ferne = smoothstep(64., 88., length(vW)); bool nah = ferne < 1.; r = vec4(.5, .5, .72, 0.);   // weit weg ist das Relief nicht mehr zu sehen
  if ((uFrei[s >> 7][s >> 5 & 3u] >> (s & 31u) & 1u) == 1u) {
    highp vec3 w = vW + uKam; float k = textureLod(uGruen, (w.xz + w.y * vec2(.71, .37)) / 512., 0.).a * 8., i = floor(k), f = k - i, q = smoothstep(.36, .64, f); highp vec2 a = vUV + sin(vec2(3., 7.) * i) * .5, b = vUV + sin(vec2(3., 7.) * (i + 1.)) * .5;
    if (q <= 0. || q >= 1.) { if (q > .5) a = b; c = textureGrad(uTex, vec3(a, vS), dx, dy); if (nah) r = mix(textureGrad(uRelief, vec3(a, vS), dx, dy), r, ferne); }
    else {
      vec4 c1 = textureGrad(uTex, vec3(a, vS), dx, dy), c2 = textureGrad(uTex, vec3(b, vS), dx, dy); c = mix(c1, c2, q);
      if (nah) { vec4 r1 = textureGrad(uRelief, vec3(a, vS), dx, dy), r2 = textureGrad(uRelief, vec3(b, vS), dx, dy); q = clamp(q + (r2.b - r1.b) * 4. * q * (1. - q), 0., 1.); c = mix(c1, c2, q); r = mix(mix(r1, r2, q), r, ferne); }
    }
  } else { c = textureGrad(uTex, vec3(vUV, vS), dx, dy); if (nah) r = mix(textureGrad(uRelief, vec3(vUV, vS), dx, dy), r, ferne); }
  int n = int(vArt.y); vec2 h = r.rg * 2. - 1.; vec3 N = NO[n], T = U[n], B = -V[n]; if (vFluss.w > .5) { vec3 t = T; T = B; B = t; }
  vec3 nor = normalize(N * sqrt(max(.05, 1. - dot(h, h))) + T * h.x + B * h.y);
  relD = clamp(max(dot(nor, uRichtung), 0.) / max(dot(N, uRichtung), .14), 0., 1.8); relA = mix(1., r.b * 1.18, .5) * (1. + .2 * (nor.y - N.y) + .1 * dot(nor - N, vec3(.6, 0., .4)));
  vec3 blick = -normalize(vW); relG = r.a * r.a * pow(max(dot(nor, normalize(blick + uRichtung)), 0.), 52.) * 1.6;`);
const LOCHDICHTE = 'highp vec2 dx = dFdx(vUV) * 128., dy = dFdy(vUV) * 128.; c.a *= 1. + .32 * max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)) + 1e-6));';   // dünne Halme bleiben auch weit weg sichtbar
const FS_LOCH = FS_CHUNK.replace('aus = vec4(', 'if (c.a < .4) discard; aus = vec4(').replace('mix(c.a, 1., vN.a)', '1.');
// Wasser im Leuchtkraft-Modus: Wellen, Brechung, Trübung mit der Tiefe, Spiegelung von Himmel und Ufer, Sonnenglitzern
const FS_WASSER = `#version 300 es
precision highp float; precision mediump sampler2DArray;
uniform sampler2DArray uTex; uniform highp sampler2D uSzene, uTiefe; uniform mat4 uVP; uniform vec3 uKam, uRichtung, uDirekt, uKuehl, uSonnig, uTagLicht; uniform vec4 uBild; uniform float uZeit, uVoll, uKraft;
in highp vec2 vUV; flat in float vS; in vec4 vN; in highp vec3 vW; flat in vec3 vArt; flat in vec4 vFluss; out vec4 aus;
${HIMMEL}${SCHATTEN}
float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
float fern(float d) { float z = d * 2. - 1.; return 2. * uBild.z * uBild.w / (uBild.w + uBild.z - z * (uBild.w - uBild.z)); }
vec3 wellen(vec2 p, float w) {
  vec2 g = vec2(0.); float a = 1.;
  for (int i = 0; i < 6; i++) { float k = float(i), t = k * 2.4 + .6; vec2 d = vec2(cos(t), sin(t)); float f = .75 * pow(1.55, k); g += d * cos(dot(d, p) * f + uZeit * (1. + .32 * k) + k * 1.9) * a * f; a *= .56; }
  return normalize(vec3(-g.x, 1. / (.055 * w), -g.y));
}
void main() {
  vec4 c = texture(uTex, vec3(vUV, vS), -.6); vec3 nebel = pow(vN.rgb, vec3(2.2));
  if (vArt.x < .5) { aus = vec4(mix(beleuchte(c.rgb), nebel, vN.a), mix(c.a, 1., vN.a)); return; }
  float weit = length(vW); vec3 v = vW / weit, licht = pow(vL, vec3(2.2)) * uKuehl;
  if (uTauch > .5) { aus = vec4(mix(vec3(.05, .2, .27) * (licht + .1), nebel, vN.a), .45); return; }
  float ob = vArt.y > 1.5 && vArt.y < 2.5 ? 1. : 0.; vec3 n = vec3(0., 1., 0.); vec2 ort = (vW + uKam).xz; float weiss = 0.;
  if (vFluss.z > .5) {                               // Strömung: das Wellenmuster wandert mit, dazu helle Schlieren
    float ph = fract(uZeit * .7), q = abs(ph * 2. - 1.); vec2 z = vFluss.xy * 1.5;
    if (ob > .5) { n = normalize(mix(wellen(ort - z * ph, 1.5), wellen(ort - z * fract(ph + .5) + 3.7, 1.5), q)); vec2 a = vec2(dot(ort, vec2(-vFluss.y, vFluss.x)) * 5., dot(ort, vFluss.xy) * 1.4 - uZeit * 2.2); weiss = smoothstep(.62, .95, rausch(a) * .65 + rausch(a * 2.3 + 7.) * .35) * .45; }
    else { vec2 a = vec2(vUV.x * 7., vUV.y * 1.1); weiss = smoothstep(.45, .9, rausch(a) * .6 + rausch(a * vec2(2.1, 1.7) + 4.) * .4) * .75 + .06; n = normalize(vec3(rausch(a * 1.3) - .5, 1.4, rausch(a * 1.3 + 9.) - .5)); }
  } else if (ob > .5) n = wellen(ort, 1. / (1. + weit * .02));
  vec2 b = gl_FragCoord.xy * uBild.xy; float hier = fern(gl_FragCoord.z), t = fern(texture(uTiefe, b).r); vec2 b2 = b + n.xz * .11 * clamp((t - hier) * .5, 0., 1.) / (1. + hier * .06); float t2 = fern(texture(uTiefe, b2).r); if (t2 < hier) { b2 = b; t2 = t; }
  float tief = max(t2 - hier, 0.); vec3 sonne = vD.r > .004 ? besonnt() : vec3(0.), S = vD * uSonnig * uKraft * sonne;
  vec3 unten = texture(uSzene, b2).rgb * exp(-tief * vec3(.36, .10, .065)) + vec3(.012, .115, .15) * (licht * .9 + S * .16) * (1. - exp(-tief * .2));
  unten *= .94 + .12 * c.g; if (vFluss.z > .5) unten = mix(unten, vec3(.05, .24, .34) * (licht * .9 + S * .4), .3);
  float frei = smoothstep(.35, .95, vArt.z), fr = .025 + .975 * pow(1. - clamp(dot(-v, n), 0., 1.), 5.); vec3 r = reflect(v, n); r.y = abs(r.y) + .01;
  vec3 spiegel = linear(himmel(normalize(r))) * mix(.04, 1., frei) * (uVoll > .5 ? .6 : 1.);
  if (ob > .5 && weit < 110.) {                     // Ufer und Bäume im Bild suchen
    vec3 q = vW; float st = .3 + weit * .012; 
    for (int i = 0; i < 18; i++) {
      q += r * st; vec4 k = uVP * vec4(q, 1.); if (k.w < .1) break; vec2 o = k.xy / k.w * .5 + .5; if (min(o.x, o.y) < 0. || max(o.x, o.y) > 1.) break;
      float z = fern(texture(uTiefe, o).r); if (k.w > z + .02 && k.w < z + st * 1.6 + .5) { vec2 e = smoothstep(vec2(0.), vec2(.08), min(o, 1. - o)); spiegel = mix(spiegel, texture(uSzene, o).rgb, e.x * e.y); break; }
      st *= 1.24;
    }
  }
  vec3 f = mix(unten, spiegel, ob > .5 ? fr : fr * .5);
  f += uDirekt * (uSonne.y < 0. ? vec3(.055, .065, .08) : uSonnig) * uKraft * sonne * ob * (pow(max(dot(r, uRichtung), 0.), 420.) * 12. + pow(max(dot(r, uRichtung), 0.), 40.) * .25);
  f += vec3(.55, .65, .7) * (licht + S * .4) * .35 * ob * (1. - smoothstep(0., .22, t - hier)) * step(t, hier + .5);   // heller Saum am Ufer
  f = mix(f, vec3(.72, .84, .9) * (licht * .9 + S * .45), weiss);
  aus = vec4(mix(f, nebel, vN.a), 1.);
}`;

const VS_HIMMEL = `#version 300 es
precision highp float;
uniform mat4 uInv; out vec3 vR;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vec4 q = uInv * vec4(p, 1., 1.); vR = q.xyz / q.w; gl_Position = vec4(p, 1., 1.); }`;
const FS_HIMMEL = `#version 300 es
precision highp float;
in vec3 vR; out vec4 aus; uniform float uSterne, uKlar, uGlanz; uniform mat3 uDreh;
${HIMMEL}
float zz(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
void main() {
  vec3 d = normalize(vR), c = himmel(d), hell = vec3(0.);
  if (uTauch < .5) {
    vec3 q = uDreh * d;                              // mitgedrehter Himmel: Sonne liegt auf +x, Mond auf -x
    float hz = smoothstep(-.06, .04, d.y) * uKlar;
    if (uSterne > .01 && d.y > -.05) {
      vec3 a = abs(q); float m = max(a.x, max(a.y, a.z)); vec3 k = q / m * 70.;
      vec3 z = floor(k); float s = zz(z + 17.);
      vec3 l = abs(fract(k) - .5);
      if (a.x == m) l.x = 0.; else if (a.y == m) l.y = 0.; else l.z = 0.;
      if (s > .986) c += vec3(.95, .97, 1.) * uSterne * hz * (s - .986) * 65. * step(max(l.x, max(l.y, l.z)), .16 + (s - .986) * 8.);
    }
    if (q.x > .5) {
      float k = length(q.yz / q.x), scheibe = smoothstep(.07, .064, k);
      c += vec3(1., .8, .45) * exp(-k * 9.) * .35 * hz;
      if (uVib > .5) { hell += vec3(1., .72, .42) * (exp(-k * 5.) * .4 + scheibe * 9.) * hz * uGlanz * uKlar; }
      c = mix(c, vec3(1., .97, .84), scheibe * hz);
    } else if (q.x < -.5) {
      vec2 s = q.yz / q.x / .052; float k = length(s); c += vec3(.5, .6, .8) * exp(-k * 1.6) * .22 * hz * uSterne;
      if (k < 1.) {                                  // Mond mit Meeren und einem Rand, der zur Kugel abfällt
        float m = smoothstep(.62, .2, length(s - vec2(.28, .3))) * .8 + smoothstep(.5, .15, length(s - vec2(-.22, .42))) * .6 + smoothstep(.42, .1, length(s - vec2(-.1, -.12))) * .7 + smoothstep(.2, .1, length(s - vec2(.42, -.4))) * .5 - smoothstep(.12, .04, length(s - vec2(-.3, -.62))) * .5;
        c = mix(c, vec3(.9, .92, .96) * (1. - .22 * min(m, 1.2)) * (.72 + .28 * sqrt(1. - k * k)), smoothstep(1., .94, k) * hz * .97 * max(uSterne, .22));
      }
    }
  }
  aus = vec4(linear(c) + hell, 1.);
}`;

const VS_WESEN = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aUV; layout(location=2) in vec4 aI;
uniform mat4 uVP; uniform mat4 uK[10]; uniform vec2 uNebel; uniform vec2 uHell; uniform vec4 uTon;
${HIMMEL}${LICHT}
out vec2 vUV; flat out float vS; out vec4 vN;
const vec3 N[6] = vec3[6](vec3(1,0,0), vec3(-1,0,0), vec3(0,1,0), vec3(0,-1,0), vec3(0,0,1), vec3(0,0,-1));
void main() {
  mat4 k = uK[int(aI.y)]; vec4 r = k * vec4(aP, 1.); vec3 n = normalize(mat3(k) * N[int(aI.z)]);
  vUV = aUV; vS = aI.x;
  vL = umlicht(uHell.x, uHell.y, .63 + .11 * n.y, .76 + .24 * n.y - .06 * abs(n.z)); vD = direkt(r.xyz, n * .7, uHell.x, dot(n, uRichtung));
  if (uVoll > .5) { vL = vec3(.8 + .2 * n.y - .06 * abs(n.z)); vD = vec3(0.); }
  vL = mix(vL, uTon.rgb, uTon.a); vD *= 1. - uTon.a; vL *= 1. - aI.w; vD *= 1. - aI.w * .6;
  float f = dunst(max(length(r.xz), length(r.xyz) * uTauch), uNebel);
  vN = vec4(himmel(normalize(r.xyz)), f);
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

// Schattenkarte: dieselben Netze aus Sicht der Sonne, nur Tiefe
const VS_SCHATTENCHUNK = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in uvec2 aD; uniform mat4 uVP; uniform vec3 uOrt;
void main() { uint a = aD.x, b = aD.y; gl_Position = uVP * vec4(vec3(a & 31u, a >> 10 & 255u, a >> 5 & 31u) + vec3(b >> 8 & 15u, b >> 12 & 15u, b >> 16 & 15u) / 16. + uOrt, 1.); }`;
// nur die großen Flächen bunten Glases, alles andere fällt weg; von ganzen Blöcken zählt die Seite zur Sonne, sonst färbte ein Block doppelt
const VS_BUNT = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in uvec2 aD; uniform mat4 uVP; uniform vec3 uOrt, uRichtung, uFarben[16]; uniform int uErste; flat out vec3 vF; out float vT;
const vec3 NO[6] = vec3[6](vec3(1,0,0), vec3(-1,0,0), vec3(0,1,0), vec3(0,-1,0), vec3(0,0,1), vec3(0,0,-1));
void main() {
  uint a = aD.x, b = aD.y; int f = int(b & 255u | (b >> 25 & 3u) << 8) - uErste; vec3 n = NO[int(a >> 18 & 7u) % 6]; uvec3 fein = uvec3(b >> 8 & 15u, b >> 12 & 15u, b >> 16 & 15u);
  bool duenn = dot(vec3(fein), abs(n)) > .5;
  if (f < 0 || f > 15 || (!duenn && dot(n, uRichtung) <= 0.)) { gl_Position = vec4(2., 2., 2., 1.); vF = vec3(1.); vT = 0.; return; }
  gl_Position = uVP * vec4(vec3(a & 31u, a >> 10 & 255u, a >> 5 & 31u) + vec3(fein) / 16. + uOrt, 1.); vF = uFarben[f]; vT = gl_Position.z * 300.;
}`;
const FS_BUNT = `#version 300 es
precision highp float; flat in vec3 vF; in float vT; out vec4 aus; void main() { aus = vec4(vF, vT); }`;
const VS_SCHATTENWESEN = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=2) in vec4 aI; uniform mat4 uVP; uniform mat4 uK[10];
void main() { gl_Position = uVP * (uK[int(aI.y)] * vec4(aP, 1.)); }`;
const FS_LEER = `#version 300 es
precision mediump float;
void main() {}`;
// Weiche Wolken: durch eine Schicht hoch über den Bergen wird in kleinen Schritten geschaut, Licht fällt von der Sonnenseite hinein
const FS_WOLKE = `#version 300 es
precision highp float;
in vec3 vR; out vec4 aus; uniform sampler2D uWolkTex; uniform vec3 uTagLicht, uDirekt, uRichtung, uSonnig; uniform vec4 uLage; uniform float uTruebe, uKraft;   // uLage: x, z der Kamera, Höhe der Unter- und Oberseite über ihr
${HIMMEL}
float stufe = 0.;                                   // Verkleinerungsstufe nach Entfernung; ohne Ableitungen, damit jede Grafikkarte die Schleife gut übersetzt
float dichte(vec3 p) { float f = textureLod(uWolkTex, p.xz / 2900., stufe).r * .74 - mix(.53, .36, uTruebe) - p.y * p.y * .15 - smoothstep(.16, 0., p.y) * .07; if (f < -.2) return 0.; return clamp((f + textureLod(uWolkTex, p.xz / 640. + .37, stufe + 2.2).g * .26) * 5.5, 0., 1.); }
void main() {
  vec3 d = normalize(vR); if (d.y < .02) discard; float dick = uLage.w - uLage.z, t = uLage.z / d.y, st = min(dick / d.y, dick * 3.4) / 15., A = 0., L = 0.; if (t > 9000.) discard; stufe = max(0., log2(t * .0013 / d.y / 11.3));
  t += st * (.25 + .5 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))));
  for (int i = 0; i < 15; i++) {
    vec3 p = vec3(uLage.x + d.x * t, (d.y * t - uLage.z) / dick, uLage.y + d.z * t); t += st; float f = dichte(p); if (f < .01) continue;
    float g = dichte(p + vec3(uRichtung.x * 26., max(uRichtung.y, .2) * 26. / dick, uRichtung.z * 26.)), a = (1. - A) * (1. - exp(-f * st * .05)); L += a * exp(-g * 1.7) * (.55 + .45 * p.y); A += a; if (A > .97) break;
  }
  if (A < .004) discard; L /= A; float s = max(dot(d, uRichtung), 0.), rand = 1. + 1.3 * pow(s, 10.) * (1. - A * .7);
  vec3 c = uVib > .5 ? pow(uTagLicht * mix(.86, .6, uTruebe), vec3(2.2)) * vec3(.9, .98, 1.1) + uDirekt * uSonnig * uKraft * L * 1.15 * rand : min(uTagLicht * mix(.8, .62, uTruebe) + uDirekt * L * .95 * rand, vec3(1.08));
  float weit = 1. - exp(-uLage.z / d.y / 3600.); aus = vec4(mix(c, linear(himmel(d)), weit), A * smoothstep(.02, .15, d.y) * .96);
}`;
// Regen und Schnee: je Spalte ein senkrechtes, zur Kamera gedrehtes Blatt
const VS_WETTER = `#version 300 es
precision highp float;
layout(location=0) in vec4 aO; layout(location=1) in vec3 aA; uniform mat4 uVP; uniform vec3 uTagLicht; uniform float uVoll;
out vec2 vU; flat out vec2 vA; out float vH; out vec3 vL;
void main() {                                       // aO: x, z, unten, oben; aA: Schnee?, Zufall, Himmelslicht
  float s = gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? .5 : -.5, o = gl_VertexID == 2 || gl_VertexID == 4 || gl_VertexID == 5 ? 1. : 0.;
  vec2 q = normalize(vec2(-aO.y, aO.x) + vec2(1e-4)); float y = mix(aO.z, aO.w, o), w = length(aO.xy);
  vU = vec2(s + .5, y); vA = aA.xy; vH = smoothstep(11., 6., w) * smoothstep(1.3, 4., w); vL = uVoll > .5 ? vec3(1.) : uTagLicht * (.4 + .6 * aA.z) + .06;
  gl_Position = uVP * vec4(aO.x + q.x * s * 1.3, y, aO.y + q.y * s * 1.3, 1.);
}`;
const FS_WETTER = `#version 300 es
precision highp float;
in vec2 vU; flat in vec2 vA; in float vH; in vec3 vL; out vec4 aus; uniform float uZeit, uStaerke, uKy, uVib, uDicht;
float zz(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  float y = vU.y + uKy, a = 0.;
  if (vA.x < .5) { float q = vU.x * 12., k = floor(q), t = y * .5 + uZeit * 8.5 + zz(vec2(k, vA.y * 91.)) * 9., f = fract(t); float z = zz(vec2(k + vA.y * 57., floor(t))); a = z > 1. - .085 * uDicht ? smoothstep(.52, .3, f) * smoothstep(0., .12, f) * smoothstep(.24, .05, abs(fract(q) - .5)) : 0.; aus = vec4(vec3(.7, .78, .88) * vL, a * vH * uStaerke * .34); }   // wenige feine Fäden, damit man weit sieht
  else { vec2 p = vec2(vU.x * 5. + sin(uZeit * .9 + vA.y * 40. + y * .5) * .5, y * 5. + uZeit * 7. + vA.y * 33.), g = floor(p), f = fract(p) - .5; float z = zz(g + floor(vA.y * 77.)); f += (vec2(fract(z * 17.), fract(z * 31.)) - .5) * .5; a = z > 1. - .2 * uDicht && max(abs(f.x), abs(f.y)) < .06 + .06 * fract(z * 7.) ? .95 : 0.; aus = vec4(vec3(.97, .98, 1.) * vL, a * vH * uStaerke); }
  if (aus.a < .02) discard; if (uVib > .5) aus.rgb = pow(aus.rgb, vec3(2.2));
}`;
// Splitter: kleine, zur Kamera gedrehte Stückchen einer Blocktextur
const VS_SPLITTER = `#version 300 es
precision highp float;
layout(location=0) in vec4 aO; layout(location=1) in vec4 aA; layout(location=2) in vec2 aH; uniform mat4 uVP; uniform vec3 uRechts, uHoch; uniform vec2 uNebel;
${HIMMEL}${LICHT}
out vec2 vUV; flat out float vS; out vec4 vN;
void main() {
  float s = gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? 1. : 0., o = gl_VertexID == 2 || gl_VertexID == 4 || gl_VertexID == 5 ? 1. : 0.;
  vec3 r = aO.xyz + (uRechts * (s - .5) + uHoch * (o - .5)) * aO.w; vUV = aA.xy + vec2(s, 1. - o) * aA.w; vS = aA.z;
  vL = umlicht(aH.x, aH.y, .7, .85); vD = direkt(r, vec3(0.), aH.x, .55); if (uVoll > .5) { vL = vec3(.9); vD = vec3(0.); }
  vN = vec4(0.); gl_Position = uVP * vec4(r, 1.);
}`;
const VS_KREUZ = `#version 300 es
uniform vec2 uMass[2], uMitte;
void main() { vec2 p = vec2(gl_VertexID % 6 == 1 || gl_VertexID % 6 == 2 || gl_VertexID % 6 == 4 ? 1. : -1., gl_VertexID % 6 == 2 || gl_VertexID % 6 >= 4 ? 1. : -1.); gl_Position = vec4(p * uMass[gl_VertexID / 6] + uMitte, 0., 1.); }`;
const FS_WEISS = `#version 300 es
precision mediump float;
out vec4 aus; void main() { aus = vec4(1.); }`;
// Nachbearbeitung im Leuchtkraft-Modus
const VS_BILD = `#version 300 es
precision highp float; uniform mat4 uInv; out vec2 vB; out vec3 vR;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vB = p * .5 + .5; vec4 q = uInv * vec4(p, 1., 1.); vR = q.xyz / q.w; gl_Position = vec4(p, 0., 1.); }`;
const FS_KLEINER = `#version 300 es
precision highp float; in vec2 vB; out vec4 aus; uniform sampler2D uBildT; uniform vec2 uSchritt; uniform float uErste;
void main() {
  vec3 c = texture(uBildT, vB).rgb * 4.; for (int i = 0; i < 4; i++) c += min(texture(uBildT, vB + vec2(i & 1, i >> 1) * 2. * uSchritt - uSchritt).rgb, vec3(12.)); c /= 8.;
  if (uErste > .5) { c = min(c, vec3(12.)); float h = dot(c, vec3(.3, .55, .15)); c *= .02 + smoothstep(1., 4., h) * .8; }
  aus = vec4(c, 1.);
}`;
const FS_GROESSER = `#version 300 es
precision highp float; in vec2 vB; out vec4 aus; uniform sampler2D uBildT; uniform vec2 uSchritt;
void main() { vec3 c = vec3(0.); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) c += texture(uBildT, vB + vec2(i, j) * uSchritt).rgb * float((2 - abs(i)) * (2 - abs(j))); aus = vec4(c / 16., 1.); }`;
// Lichtstrahlen: entlang des Blicks zählen, wie viel Luft in der Sonne liegt
const FS_STRAHL = `#version 300 es
precision highp float; in vec2 vB; in vec3 vR; out vec4 aus; uniform highp sampler2D uTiefe; uniform highp sampler2DShadow uSTex; uniform mat4 uSMat; uniform vec3 uSOrt, uRichtung, uDirekt; uniform vec2 uNF; uniform float uReich;
${BUNT}
void main() {
  float z = texture(uTiefe, vB).r * 2. - 1.; z = 2. * uNF.x * uNF.y / (uNF.y + uNF.x - z * (uNF.y - uNF.x));
  float l = length(vR), w = min(z * l, uReich); vec3 d = vR / l, s = vec3(0.); float v = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int i = 0; i < 14; i++) { vec3 p = (uSMat * vec4(d * w * (float(i) + v) / 14. + uSOrt, 1.)).xyz * .5 + .5; float h = texture(uSTex, p); s += uBunt > .5 && h > 0. ? h * glasfarbe(p) : vec3(h); }
  float m = max(dot(d, uRichtung), 0.); aus = vec4(uDirekt * s / 14. * w * (.0004 + .0045 * pow(m, 5.) + .013 * pow(m, 24.)), 1.);
}`;
const FS_FERTIG = `#version 300 es
precision highp float; in vec2 vB; out vec4 aus; uniform sampler2D uBildT, uBlum, uStrahl; uniform vec2 uSchritt; uniform float uTauch, uKraft; uniform vec4 uBildwerte, uMehr; uniform vec3 uTief, uHoch;   // Belichtung, Sättigung, Kontrast, Leuchten; Strahlen, Rand
vec3 film(vec3 x) { return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec3 c = texture(uBildT, vB).rgb, s = vec3(0.); for (int i = 0; i < 4; i++) s += texture(uStrahl, vB + (vec2(i & 1, i >> 1) * 2. - 1.) * uSchritt).rgb;
  c += texture(uBlum, vB).rgb * uBildwerte.w + s * .25 * uKraft * uMehr.x;
  c = film(c * uBildwerte.x); float g = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(g), c, uBildwerte.y); c *= mix(uTief, uHoch, smoothstep(.02, .55, g)); c = pow(max(c, vec3(0.)), vec3(1. / 2.2));
  c = mix(vec3(.5), c, uBildwerte.z); vec2 q = vB - .5; c *= 1. - dot(q, q) * uMehr.y;
  aus = vec4(c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255., 1.);
}`;
const LEERGLAS = new Float32Array([1, 1, 1, 4000]);
const EINHEIT = { uTex: 0, uSTex: 1, uSzene: 2, uTiefe: 3, uBildT: 4, uBlum: 5, uStrahl: 6, uGruen: 7, uMaske: 7, uFarbTex: 8, uBuntTex: 9, uRelief: 10, uWolkTex: 11 };   // feste Textureinheiten
export const SKARTE = 2048, BKARTE = 1024, SPLITTERZAHL = 900, WETTERZAHL = 600;

export class Grafik {
  constructor(leinwand) {
    this.leinwand = leinwand;
    const gl = this.gl = leinwand.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    if (!gl) throw new Error('WebGL2 wird von diesem Gerät nicht unterstützt.');
    this.pChunk = this.programm(VS_CHUNK, mitTon(FS_CHUNK));
    this.pFern = this.programm(VS_FERN, FS_FERN); this.maske = new Uint8Array(16384); this.maskeNeu = true; this.tMaske = gl.createTexture(); this.fernRand = 0;
    this.pPflanze = this.programm(VS_CHUNK, mitTon(FS_LOCH));
    this.pDing = this.programm(VS_WESEN, FS_LOCH);
    this.pHimmel = this.programm(VS_HIMMEL, FS_HIMMEL);
    this.pWesen = this.programm(VS_WESEN, FS_CHUNK);
    this.pKante = this.programm(VS_KANTE, FS_KANTE);
    this.pBunt = this.programm(VS_BUNT, FS_BUNT); this.pSChunk = this.programm(VS_SCHATTENCHUNK, FS_LEER); this.pSWesen = this.programm(VS_SCHATTENWESEN, FS_LEER);
    this.pWolke = this.programm(VS_HIMMEL, FS_WOLKE); this.pWetter = this.programm(VS_WETTER, FS_WETTER);
    this.pSplitter = this.programm(VS_SPLITTER, FS_LOCH); this.pKreuz = this.programm(VS_KREUZ, FS_WEISS);
    this.bauSchatten(); this.bauGruen(); this.stil = 1; this.weich = 1; this.gamma = 0; this.buschig = true; this.vib = false; this.ziele = null; this.kannVib = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); this.bauBunt();
    if (this.kannVib) { this.pWasser = this.programm(VS_CHUNK, FS_WASSER); this.pKleiner = this.programm(VS_BILD, FS_KLEINER); this.pGroesser = this.programm(VS_BILD, FS_GROESSER); this.pStrahl = this.programm(VS_BILD, FS_STRAHL); this.pFertig = this.programm(VS_BILD, FS_FERTIG); }
    this.kacheln = baueKacheln(); this.klassisch = { block: this.array(this.kacheln, D.KACHELN.length), fell: this.array(baueFelle(), FELLE.length) }; this.neu = null; this.modern = false;
    const info = gl.getExtension('WEBGL_debug_renderer_info'), name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER)), kern = /^ANGLE \([^,]*, *(.*?)(?: Direct3D| \(0x|, |\)$)/.exec(name);
    this.karte = (kern ? kern[1] : name).trim();   // für die Anzeige mit F3
    this.leer = gl.createVertexArray();
    // gemeinsamer Indexpuffer für alle Netze
    this.ibo = gl.createBuffer(); this.indexQuads = 0;
    this.indizes(16384);
    this.bauKante();
    this.proj = new Float32Array(16); this.blick = new Float32Array(16); this.vp = new Float32Array(16); this.inv = new Float32Array(16);
    this.ebenen = new Float32Array(20); this.dreh = new Float32Array(9);
    this.zenit = new Float32Array(3); this.horizont = new Float32Array(3); this.glut = new Float32Array(3); this.sonne = new Float32Array(3); this.tag = new Float32Array(3);
    this.nebel0 = 0; this.nebel1 = 1; this.tauch = 0; this.sterne = 0; this.zeit = 0;
    this.auto = 1; this.schaerfe = 1; this.pflanzenWeit = 8; this.mindest = 0.028;   // Einstellungen: Auflösung, Sichtweite der Pflanzen in Chunks, Grundhelligkeit
    this.handSicht = new Float32Array(16);
    this.direkt = new Float32Array(3); this.richtung = new Float32Array([0, 1, 0]); this.voll = 0; this.schattenWeit = 64; this.klar = 1; this.truebe = 0;
    this.bauWolken(); this.vSplitter = this.instanzen(SPLITTERZAHL, [4, 4, 2]); this.vWetter = this.instanzen(WETTERZAHL, [4, 3]);
    this.draws = 0; this.sDraws = 0; this.nSicht = 0;
    this.sicht = new Array(3400).fill(null);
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
    const u = { p }; gl.useProgram(p);
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); if (EINHEIT[name] !== undefined) gl.uniform1i(u[name], EINHEIT[name]); }
    return u;
  }
  get tBlock() { return this.modern ? this.neu.block : this.klassisch.block; }
  get tBau() { return this.modern ? this.neu.bau : this.klassisch.block; }   // Blöcke in der Hand und am Boden: Relief fest eingerechnet
  get tFell() { return this.modern ? this.neu.fell : this.klassisch.fell; }
  // --- Modernes Texturpaket: wird im Hintergrund gerechnet und hier Stück für Stück hochgeladen ---
  neuesPaket(mass, frei) {
    const gl = this.gl, stufen = Math.log2(mass) + 1, leer = n => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, stufen, gl.RGBA8, mass, mass, n); return t; };
    this.neu = { mass, block: leer(D.KACHELN.length), relief: leer(D.KACHELN.length), fell: leer(FELLE.length), frei: new Uint32Array(16) }; for (const i of frei) this.neu.frei[i >> 5] |= 1 << (i & 31);
    this.pModern = this.programm(VS_CHUNK, FS_MODERN); this.pPflanzeM = this.programm(VS_CHUNK, mitTon(FS_LOCH).replace('c.rgb = toene(c.rgb);', 'c.rgb = toene(c.rgb); ' + LOCHDICHTE).replace(', -.6)', ', -.3)'));
  }
  paketTeil(ziel, ab, zahl, daten) { const gl = this.gl, m = this.neu.mass; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.neu[ziel]); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, ab, m, m, zahl, gl.RGBA, gl.UNSIGNED_BYTE, daten); }
  paketFertig() {
    const gl = this.gl, ext = gl.getExtension('EXT_texture_filter_anisotropic');
    for (const z of ['block', 'relief', 'fell']) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.neu[z]); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (ext && z === 'block') gl.texParameterf(gl.TEXTURE_2D_ARRAY, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.neu.relief); gl.activeTexture(gl.TEXTURE0);
  }
  modellWeg(m) { const gl = this.gl; gl.deleteVertexArray(m.vao); if (m.vbo) gl.deleteBuffer(m.vbo); }
  array(daten, n, T = 32, glatt = false) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, T, T, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, daten);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, glatt ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, glatt ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST_MIPMAP_LINEAR);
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
  netzLaden(c, puffer, nOpak, nKlar, nPflanz, nLaub) {
    this.netzFrei(c);
    const gl = this.gl, n = nOpak + nKlar + nPflanz + nLaub;
    c.nOpak = nOpak; c.nKlar = nKlar; c.nPflanz = nPflanz; c.nLaub = nLaub;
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
    c.nOpak = c.nKlar = c.nPflanz = c.nLaub = 0;
  }

  // --- Fernsicht ---
  deckt(cx, cz, an) { this.maske[(cz & 127) << 7 | cx & 127] = an ? 255 : 0; this.maskeNeu = true; }
  fernLaden(f, puffer, n) {
    const gl = this.gl; this.indizes(n); f.vao = gl.createVertexArray(); f.vbo = gl.createBuffer(); gl.bindVertexArray(f.vao); gl.bindBuffer(gl.ARRAY_BUFFER, f.vbo); gl.bufferData(gl.ARRAY_BUFFER, puffer, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 4, gl.SHORT, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 12, 8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bindVertexArray(null);
  }
  fern(liste, rand) {
    if (!liste.length || this.tauch) return; const gl = this.gl, u = this.pFern; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.tMaske);
    if (this.maskeNeu) { this.maskeNeu = false; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 128, 128, 0, gl.RED, gl.UNSIGNED_BYTE, this.maske); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
    gl.useProgram(u.p); this.himmelUniforms(u); gl.uniformMatrix4fv(u.uVP, false, this.vp); gl.uniform2f(u.uNebel, this.nebel0, this.nebel1); gl.uniform1f(u.uRand, rand);
    for (const f of liste) {
      if (!f.vao) continue; const B = f.s * 16, x = f.x * B - this.kx, z = f.z * B - this.kz; if (!this.imBild(x, f.unten - this.ky, z, x + B, f.oben - this.ky, z + B)) continue;
      gl.uniform3f(u.uOrt, x, -this.ky, z); gl.uniform3f(u.uFeld, ((f.x * B) % 2048 + 2048) % 2048, 0, ((f.z * B) % 2048 + 2048) % 2048); gl.bindVertexArray(f.vao); gl.drawElements(gl.TRIANGLES, f.n * 6, gl.UNSIGNED_INT, 0); this.draws++;
    }
    gl.bindTexture(gl.TEXTURE_2D, this.tGruen); gl.activeTexture(gl.TEXTURE0);
  }

  // --- Bild ---
  groesse() {
    const l = this.leinwand, d = Math.min(window.devicePixelRatio || 1, 1.5) * this.schaerfe * this.auto, b = Math.max(1, Math.round(l.clientWidth * d)), h = Math.max(1, Math.round(l.clientHeight * d));
    if (l.width !== b || l.height !== h) { l.width = b; l.height = h; }
    this.vib = this.stil > 0 && this.kannVib && this.zieleBauen();
  }
  kamera(x, y, z, gier, nick, fov, weite) {
    this.kx = x; this.ky = y; this.kz = z; this.nah = 0.06; this.weite = weite;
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
    gl.uniform3fv(u.uTagLicht, this.tag); gl.uniform3fv(u.uDirekt, this.direkt); gl.uniform3fv(u.uRichtung, this.richtung); gl.uniform1f(u.uVoll, this.voll);
    const S = STILE[this.vib ? this.stil : 1]; gl.uniform1f(u.uVib, this.vib ? 1 : 0); const W = this.tauch; gl.uniform3f(u.uKuehl, S.kuehl[0] * (W ? .5 : 1), S.kuehl[1] * (W ? .92 : 1), S.kuehl[2] * (W ? 1.15 : 1)); gl.uniform3f(u.uSonnig, S.sonne[0] * (W ? .42 : 1), S.sonne[1] * (W ? .85 : 1), S.sonne[2] * (W ? 1.05 : 1)); gl.uniform1f(u.uKraft, S.kraft); gl.uniform1f(u.uHimSatt, S.himmel); gl.uniform1f(u.uGlanz, S.blum * 2.2); gl.uniform1f(u.uGamma, this.gamma); gl.uniform1f(u.uWeich, this.weich);
    gl.uniform1f(u.uSchatten, this.schattenDa ? 1 : 0); gl.uniformMatrix4fv(u.uSMat, false, this.sMat); gl.uniform3f(u.uSOrt, this.kx - this.sx, this.ky - this.sy, this.kz - this.sz);
    gl.uniform1f(u.uBunt, this.schattenDa && this.buntDa ? 1 : 0); gl.uniform1f(u.uFarbe, this.farbDa ? 1 : 0); gl.uniform3f(u.uFOrt, this.kx - this.fox, this.ky - this.foy, this.kz - this.foz);
  }

  // --- Grüntöne: 128x128 Felder zu 4 Blöcken, wiederholt sich alle 512 Blöcke; wird rund um die Kamera nachgeführt ---
  bauGruen() {
    const gl = this.gl; this.tGruen = gl.createTexture(); this.gruenOrt = new Int32Array(128 * 128 * 2).fill(1e9); this.gruenWerte = new Uint8Array(128 * 128 * 4).fill(128); this.gruenNeu = false; this.gruenReihe = 0; this.gruenVoll = false;
    let s = 5; const wert = () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return (s >>> 16 & 255); }; for (let i = 3; i < 128 * 128 * 4; i += 4) this.gruenWerte[i] = wert();
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.tGruen); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 128, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.gruenWerte);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0);
  }
  gruenLeeren() { this.gruenOrt.fill(1e9); this.gruenVoll = false; }
  // ton(x, z, aus) schreibt drei Faktoren (1 = unverändert); je Aufruf wird nur eine begrenzte Zahl Felder gerechnet
  gruenen(ton, zahl) {
    const mx = Math.floor(this.kx / 4) - 64, mz = Math.floor(this.kz / 4) - 64, o = this.gruenOrt, w = this.gruenWerte, aus = [1, 1, 1]; let rest = zahl, lauf = 0;
    if (this.gruenVoll && mx === this.gmx && mz === this.gmz) return; if (mx !== this.gmx || mz !== this.gmz) { this.gmx = mx; this.gmz = mz; this.gruenVoll = false; }
    for (; lauf < 16384 && rest > 0; lauf++) {
      const q = this.gruenReihe = this.gruenReihe + 1 & 16383, a = q & 127, b = q >> 7, fx = mx + ((a - mx) % 128 + 128) % 128, fz = mz + ((b - mz) % 128 + 128) % 128; if (o[q * 2] === fx && o[q * 2 + 1] === fz) continue;
      o[q * 2] = fx; o[q * 2 + 1] = fz; ton(fx * 4 + 2, fz * 4 + 2, aus); for (let k = 0; k < 3; k++) w[q * 4 + k] = Math.max(0, Math.min(255, aus[k] * 127.5)); rest--; this.gruenNeu = true;
    }
    if (lauf >= 16384) this.gruenVoll = true;
    if (this.gruenNeu) { this.gruenNeu = false; const gl = this.gl; gl.activeTexture(gl.TEXTURE7); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 128, gl.RGBA, gl.UNSIGNED_BYTE, w); gl.activeTexture(gl.TEXTURE0); }
  }

  // --- Farbiges Licht ---
  bauBunt() {
    const gl = this.gl; this.farbDa = this.buntDa = false; this.fox = this.foy = this.foz = 0;
    gl.activeTexture(gl.TEXTURE8); this.tFarbe = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, this.tFarbe); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, FX, FZ, FY);   // Reihenfolge x, z, y
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
    gl.activeTexture(gl.TEXTURE9); this.tBunt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tBunt); gl.texStorage2D(gl.TEXTURE_2D, 1, this.kannVib ? gl.RGBA16F : gl.RGBA8, BKARTE, BKARTE);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.activeTexture(gl.TEXTURE0); this.fBunt = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fBunt); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tBunt, 0);
    this.kannBunt = this.kannVib && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const u = this.pBunt; gl.useProgram(u.p); gl.uniform1i(u.uErste, D.KACHEL['glas_' + D.FARBEN[0][1]]); gl.uniform3fv(u.uFarben, DURCHLASS.flat());
  }
  // Raster des Raumlichts übernehmen (farblicht.js); ox, oy, oz: seine Ecke in der Welt
  farbraum(werte, ox, oy, oz) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE8); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, FX, FZ, FY, gl.RGBA, gl.UNSIGNED_BYTE, werte); gl.activeTexture(gl.TEXTURE0);
    this.fox = ox; this.foy = oy; this.foz = oz; this.farbDa = true;
  }
  buntglas(welt, m) {                               // Glas aus Sicht der Sonne: Farben malnehmen, kleinste Tiefe behalten
    const gl = this.gl, u = this.pBunt; let an = false; this.buntDa = false; if (!this.kannBunt) return;
    const R = this.schattenWeit + 24;
    for (let i = 0; i < welt.nNetz; i++) {
      const c = welt.chunkBei(welt.mx + welt.sx[i], welt.mz + welt.sz[i]); if (c === null || c.vao === null || c.bunt === null || c.nKlar === 0) continue;
      const x = c.cx * 16 - this.kx, z = c.cz * 16 - this.kz; if (Math.abs(x + 8) > R || Math.abs(z + 8) > R) continue;
      if (!an) {
        an = this.buntDa = true; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fBunt); gl.viewport(0, 0, BKARTE, BKARTE); gl.clearBufferfv(gl.COLOR, 0, LEERGLAS); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND);
        gl.blendEquationSeparate(gl.FUNC_ADD, gl.MIN); gl.blendFuncSeparate(gl.DST_COLOR, gl.ZERO, gl.ONE, gl.ONE); gl.useProgram(u.p); gl.uniformMatrix4fv(u.uVP, false, m); gl.uniform3fv(u.uRichtung, this.richtung);
      }
      gl.uniform3f(u.uOrt, x, -this.ky, z); gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.nKlar * 6, gl.UNSIGNED_INT, c.nOpak * 24); this.sDraws++;
    }
    if (an) { gl.blendEquation(gl.FUNC_ADD); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); }
  }

  // --- Schatten ---
  bauSchatten() {
    const gl = this.gl; this.tSchatten = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tSchatten);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SKARTE, SKARTE);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.activeTexture(gl.TEXTURE0);
    this.fSchatten = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fSchatten); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tSchatten, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.sMat = new Float32Array(16); this.schattenDa = false; this.sx = this.sy = this.sz = 0; this.sUhr = 0; this.imSchatten = false;
  }
  // Zeichnet die Schattenkarte neu; wesen() ruft die Zeichner von Tieren und Figur auf
  schatten(welt, dt, wesen) {
    const gl = this.gl, R = this.schattenWeit, stark = this.direkt[0] + this.direkt[1] + this.direkt[2];
    if (R <= 0 || stark < 0.012 || this.voll) { this.schattenDa = false; return; }
    this.sUhr -= dt; if (this.schattenDa && this.sUhr > 0 && Math.abs(this.kx - this.sx) + Math.abs(this.kz - this.sz) < 6) return;
    this.sUhr = 1 / 32; this.sDraws = 0; this.sx = this.kx; this.sy = this.ky; this.sz = this.kz; this.schattenDa = true;
    const L = this.richtung, m = this.sMat, l = Math.hypot(L[0], L[2]) || 1, rx = L[2] / l, rz = -L[0] / l, ux = L[1] * rz, uy = L[2] * rx - L[0] * rz, uz = -L[1] * rx, T1 = 2 * R / SKARTE, TIEFE = 300;
    const rest = v => v - Math.floor(v / T1) * T1, vx = rest(this.kx * rx + this.kz * rz), vy = rest(this.kx * ux + this.ky * uy + this.kz * uz);   // am Kartenraster einrasten, sonst flimmern die Ränder
    m.fill(0); m[0] = rx / R; m[8] = rz / R; m[12] = vx / R; m[1] = ux / R; m[5] = uy / R; m[9] = uz / R; m[13] = vy / R; m[2] = -L[0] / TIEFE; m[6] = -L[1] / TIEFE; m[10] = -L[2] / TIEFE; m[15] = 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fSchatten); gl.viewport(0, 0, SKARTE, SKARTE); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    const u = this.pSChunk; gl.useProgram(u.p); gl.uniformMatrix4fv(u.uVP, false, m);
    const ab = this.ky > 50 ? 2 : 0, eben = 8 * (Math.abs(rx) + Math.abs(rz)) + R, hoch = 8 * (Math.abs(ux) + Math.abs(uz)) + D.CH / 2 * Math.abs(uy) + R;
    for (let i = 0; i < welt.nNetz; i++) {
      const c = welt.chunkBei(welt.mx + welt.sx[i], welt.mz + welt.sz[i]); if (c === null || c.vao === null) continue;
      const x = c.cx * 16 - this.kx, z = c.cz * 16 - this.kz, qx = x + 8, qz = z + 8;
      if (Math.abs(qx * rx + qz * rz) > eben || Math.abs(qx * ux + (D.CH / 2 - this.ky) * uy + qz * uz) > hoch) continue;
      const a = c.kopf[2 + ab], n = c.kopf[K_ENDE] - a; if (n <= 0) continue;
      gl.uniform3f(u.uOrt, x, -this.ky, z); gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_INT, a * 24); this.sDraws++;
    }
    this.imSchatten = true; gl.disable(gl.CULL_FACE); gl.useProgram(this.pSWesen.p); gl.uniformMatrix4fv(this.pSWesen.uVP, false, m); wesen(); gl.enable(gl.CULL_FACE); this.imSchatten = false;
    gl.disable(gl.POLYGON_OFFSET_FILL); this.buntglas(welt, m); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  schattenModell(modell, knochen) { const gl = this.gl; gl.uniformMatrix4fv(this.pSWesen.uK, false, knochen); gl.bindVertexArray(modell.vao); gl.drawElements(gl.TRIANGLES, modell.n * 6, gl.UNSIGNED_INT, 0); this.sDraws++; }

  // --- Wolken: nahtloses Rauschen in zwei Stufen, die Schicht zieht über das Land ---
  bauWolken() {
    const N = 256, gl = this.gl, d = new Uint8Array(N * N * 4), zz = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
    const lage = (o, p, g, s) => { for (let y = 0, i = 0; y < N; y++) { const v = y / N * p, y0 = Math.floor(v), b0 = v - y0, b = b0 * b0 * (3 - 2 * b0), y1 = (y0 + 1) % p; for (let x = 0; x < N; x++, i++) { const u = x / N * p, x0 = Math.floor(u), a0 = u - x0, a = a0 * a0 * (3 - 2 * a0), x1 = (x0 + 1) % p; o[i] += g * ((zz(x0 + s, y0 + s) * (1 - a) + zz(x1 + s, y0 + s) * a) * (1 - b) + (zz(x0 + s, y1 + s) * (1 - a) + zz(x1 + s, y1 + s) * a) * b); } } };
    [[[6, 0.4], [12, 0.28], [24, 0.17], [48, 0.1], [96, 0.05]], [[10, 0.36], [20, 0.28], [40, 0.2], [80, 0.16]]].forEach((stufen, k) => { const o = new Float32Array(N * N); stufen.forEach(([p, g], i) => lage(o, p, g, 40 * k + i * 113)); for (let i = 0; i < N * N; i++) d[i * 4 + k] = o[i] * 255; });
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.activeTexture(gl.TEXTURE0);
  }
  wolken(zug) {
    if (this.tauch) return; const gl = this.gl, u = this.pWolke; gl.useProgram(u.p); this.himmelUniforms(u); gl.uniformMatrix4fv(u.uInv, false, this.inv); gl.uniform1f(u.uTruebe, this.truebe); gl.uniform4f(u.uLage, (this.kx - zug) % 185600, this.kz % 185600, 292 - this.ky, 356 - this.ky);
    gl.depthMask(false); gl.enable(gl.BLEND); gl.bindVertexArray(this.leer); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.depthMask(true); this.draws++;
  }

  // --- Leuchtkraft-Modus: Bild mit großem Helligkeitsumfang, danach Leuchten, Strahlen und Farbabstimmung ---
  zieleBauen() {
    const gl = this.gl, b = this.leinwand.width, h = this.leinwand.height; if (this.ziele && this.ziele.b === b && this.ziele.h === h) return true;
    if (this.ziele) for (const t of this.ziele.alle) { gl.deleteTexture(t.t); if (t.d) gl.deleteTexture(t.d); gl.deleteFramebuffer(t.f); }
    const alle = [], neu = (b, h, tiefe) => {
      const z = { b: Math.max(1, b), h: Math.max(1, h), t: gl.createTexture(), d: null, f: gl.createFramebuffer() }, art = f => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, z.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, z.b, z.h); art(gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, z.t, 0);
      if (tiefe) { z.d = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, z.d); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, z.b, z.h); art(gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z.d, 0); }
      alle.push(z); return z;
    };
    const z = this.ziele = { b, h, alle, bild: neu(b, h, true), kopie: neu(b, h, true), strahl: neu(b >> 2, h >> 2, false), blum: [] }; for (let i = 1; i < 6; i++) z.blum.push(neu(b >> i, h >> i, false));
    const gut = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); if (!gut) this.kannVib = false; return gut;
  }
  kopiere() {                                       // Bild und Tiefe ohne Wasser festhalten, damit das Wasser sie spiegeln und brechen kann
    const gl = this.gl, z = this.ziele; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, z.bild.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, z.kopie.f); gl.blitFramebuffer(0, 0, z.b, z.h, 0, 0, z.b, z.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, z.bild.f);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, z.kopie.t); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, z.kopie.d); gl.activeTexture(gl.TEXTURE0);
  }
  fertig() {
    if (!this.vib) return; const gl = this.gl, z = this.ziele, B = z.blum; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.bindVertexArray(this.leer);
    const lauf = (u, ziel, quelle) => { gl.bindFramebuffer(gl.FRAMEBUFFER, ziel ? ziel.f : null); gl.viewport(0, 0, ziel ? ziel.b : z.b, ziel ? ziel.h : z.h); if (quelle) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, quelle.t); gl.uniform2f(u.uSchritt, 1 / quelle.b, 1 / quelle.h); } gl.drawArrays(gl.TRIANGLES, 0, 3); this.draws++; };
    let u = this.pKleiner; gl.useProgram(u.p); for (let i = 0; i < 5; i++) { gl.uniform1f(u.uErste, i ? 0 : 1); lauf(u, B[i], i ? B[i - 1] : z.bild); }
    u = this.pGroesser; gl.useProgram(u.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = 4; i > 0; i--) lauf(u, B[i - 1], B[i]); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.disable(gl.BLEND);
    if (this.schattenDa && !this.tauch) { u = this.pStrahl; gl.useProgram(u.p); gl.uniform1f(u.uBunt, this.buntDa ? 1 : 0); gl.uniformMatrix4fv(u.uInv, false, this.inv); gl.uniformMatrix4fv(u.uSMat, false, this.sMat); gl.uniform3f(u.uSOrt, this.kx - this.sx, this.ky - this.sy, this.kz - this.sz); gl.uniform3fv(u.uRichtung, this.richtung); gl.uniform3fv(u.uDirekt, this.direkt); gl.uniform2f(u.uNF, this.nah, this.weite); gl.uniform1f(u.uReich, this.schattenWeit * 0.92); lauf(u, z.strahl, null); }
    else { gl.bindFramebuffer(gl.FRAMEBUFFER, z.strahl.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    const S = STILE[this.stil]; u = this.pFertig; gl.useProgram(u.p); gl.uniform4f(u.uBildwerte, S.hell, S.satt, S.kontrast, S.blum); gl.uniform4f(u.uMehr, S.strahl * (this.sonne[1] < 0 ? 0.22 : 1), S.rand, 0, 0); gl.uniform3fv(u.uTief, S.tief); gl.uniform3fv(u.uHoch, S.hoch); gl.uniform1f(u.uKraft, S.kraft); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, B[0].t); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, z.strahl.t); gl.uniform2f(u.uSchritt, 1 / z.strahl.b, 1 / z.strahl.h); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, z.bild.t); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, z.b, z.h); gl.drawArrays(gl.TRIANGLES, 0, 3); this.draws++;
    gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true);
  }

  // --- Splitter, Regen, Schnee ---
  instanzen(n, teile) {
    const gl = this.gl, v = gl.createVertexArray(), b = gl.createBuffer(), breit = teile.reduce((a, c) => a + c, 0); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, n * breit * 4, gl.DYNAMIC_DRAW);
    let o = 0; teile.forEach((t, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, t, gl.FLOAT, false, breit * 4, o); gl.vertexAttribDivisor(i, 1); o += t * 4; }); gl.bindVertexArray(null);
    return { v, b, breit };
  }
  splitter(daten, n) {
    if (n === 0) return; const gl = this.gl, u = this.pSplitter, q = this.vSplitter, b = this.blick;
    gl.useProgram(u.p); this.himmelUniforms(u); gl.uniformMatrix4fv(u.uVP, false, this.vp); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tBlock); gl.uniform3f(u.uRechts, b[0], b[4], b[8]); gl.uniform3f(u.uHoch, b[1], b[5], b[9]);
    gl.bindVertexArray(q.v); gl.bindBuffer(gl.ARRAY_BUFFER, q.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, daten, 0, n * q.breit); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); gl.enable(gl.CULL_FACE); this.draws++;
  }
  wetter(daten, n, staerke, zeit, dicht) {
    if (n === 0) return; const gl = this.gl, u = this.pWetter, q = this.vWetter;
    gl.useProgram(u.p); gl.uniformMatrix4fv(u.uVP, false, this.vp); gl.uniform3fv(u.uTagLicht, this.tag); gl.uniform1f(u.uVoll, this.voll); gl.uniform1f(u.uZeit, zeit); gl.uniform1f(u.uStaerke, staerke); gl.uniform1f(u.uDicht, dicht); gl.uniform1f(u.uKy, this.ky % 64); gl.uniform1f(u.uVib, this.vib ? 1 : 0);
    gl.bindVertexArray(q.v); gl.bindBuffer(gl.ARRAY_BUFFER, q.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, daten, 0, n * q.breit); gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE); this.draws++;
  }
  kreuz() {                                         // Fadenkreuz: kehrt die Farben darunter um und bleibt so überall sichtbar
    const gl = this.gl, u = this.pKreuz, l = this.leinwand, f = l.height / Math.max(1, l.clientHeight), d = Math.max(1, Math.round(f)), lang = Math.round(9 * f), mx = l.width & 1 ? 1 / l.width : 0, my = l.height & 1 ? 1 / l.height : 0;
    gl.useProgram(u.p); gl.uniform2fv(u.uMass, [2 * lang / l.width, 2 * d / l.height, 2 * d / l.width, 2 * lang / l.height]); gl.uniform2f(u.uMitte, mx, my); gl.bindVertexArray(this.leer); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE_MINUS_SRC_COLOR);
    gl.drawArrays(gl.TRIANGLES, 0, 12); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); this.draws++;
  }

  chunkUniforms(u) { const gl = this.gl; gl.uniform1f(u.uZeit, this.zeit); gl.uniform3f(u.uKam, (this.kx % 1024 + 1024) % 1024, this.ky, (this.kz % 1024 + 1024) % 1024); gl.uniform1f(u.uBuschWeit, this.pflanzenWeit * 16); }
  beginne(welt) {
    const gl = this.gl;
    this.nSicht = 0; this.draws = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, this.vib ? this.ziele.bild.f : null);
    gl.viewport(0, 0, this.leinwand.width, this.leinwand.height);
    gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    const u = this.modern ? this.pModern : this.pChunk;
    gl.useProgram(u.p); if (this.modern) gl.uniform4uiv(u.uFrei, this.neu.frei); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tBlock);
    gl.uniformMatrix4fv(u.uVP, false, this.vp); this.himmelUniforms(u);
    gl.uniform2f(u.uNebel, this.nebel0, this.nebel1); this.chunkUniforms(u); gl.uniform1f(u.uDehn, 0.0004);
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
    const gl = this.gl, u = this.modern ? this.pPflanzeM : this.pPflanze, weit = this.pflanzenWeit * 16; let an = false;
    for (let i = 0; i < this.nSicht; i++) {
      const c = this.sicht[i], n = c.nPflanz + (this.buschig ? c.nLaub : 0); if (n === 0) continue;
      const x = c.cx * 16 - this.kx, z = c.cz * 16 - this.kz; if ((x + 8) * (x + 8) + (z + 8) * (z + 8) > weit * weit) continue;
      if (!an) {
        an = true; gl.useProgram(u.p); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tBlock); gl.disable(gl.CULL_FACE);
        gl.uniformMatrix4fv(u.uVP, false, this.vp); this.himmelUniforms(u); this.chunkUniforms(u); gl.uniform2f(u.uNebel, this.nebel0, this.nebel1);
      }
      gl.uniform3f(u.uOrt, x, -this.ky, z); gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_INT, (c.nOpak + c.nKlar) * 24); this.draws++;
    }
    if (an) gl.enable(gl.CULL_FACE);
  }
  himmel() {
    const gl = this.gl, u = this.pHimmel;
    gl.useProgram(u.p); this.himmelUniforms(u);
    gl.uniformMatrix4fv(u.uInv, false, this.inv); gl.uniform1f(u.uSterne, this.sterne * this.klar); gl.uniform1f(u.uKlar, this.klar); gl.uniformMatrix3fv(u.uDreh, false, this.dreh);
    gl.depthMask(false); gl.bindVertexArray(this.leer); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); this.draws++;
  }
  durchsichtig() {
    const gl = this.gl, u = this.vib ? this.pWasser : this.pChunk;
    let an = false; if (this.vib) this.kopiere();
    for (let i = this.nSicht - 1; i >= 0; i--) {
      const c = this.sicht[i];
      if (c.nKlar > 0) {
        if (!an) { an = true; gl.useProgram(u.p); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tBlock); if (this.vib || this.modern) { gl.uniformMatrix4fv(u.uVP, false, this.vp); this.himmelUniforms(u); this.chunkUniforms(u); gl.uniform2f(u.uNebel, this.nebel0, this.nebel1); if (this.vib) gl.uniform4f(u.uBild, 1 / this.ziele.b, 1 / this.ziele.h, this.nah, this.weite); } gl.uniform1f(u.uDehn, 0); gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(false); }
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
    const vbo = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, ecken, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bindVertexArray(null);
    return { vao: v, vbo, n: anzahl };
  }
  wesenBeginn() {
    if (this.imSchatten) return;
    const gl = this.gl, u = this.pWesen;
    gl.useProgram(u.p); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tFell);
    gl.uniformMatrix4fv(u.uVP, false, this.vp); this.himmelUniforms(u); gl.uniform2f(u.uNebel, this.nebel0, this.nebel1);
  }
  // Liegende Gegenstände: Blöcke als kleine Würfel (Blocktexturen), alles andere als Bild (tDing)
  dingBilder(s) { if (this.tDing) this.gl.deleteTexture(this.tDing); this.tDing = this.array(s.bilder, s.zahl, s.mass, s.mass > 32); }
  dingBeginn() {
    if (this.imSchatten) return;
    const gl = this.gl, u = this.pDing;
    gl.useProgram(u.p); gl.disable(gl.CULL_FACE); gl.uniform4f(u.uTon, 0, 0, 0, 0);
    gl.uniformMatrix4fv(u.uVP, false, this.vp); this.himmelUniforms(u); gl.uniform2f(u.uNebel, this.nebel0, this.nebel1);
  }
  ding(modell, knochen, himmel, glut, textur) {
    if (this.imSchatten) { this.schattenModell(modell, knochen); return; }
    const gl = this.gl, u = this.pDing;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, textur); gl.uniformMatrix4fv(u.uK, false, knochen); gl.uniform2f(u.uHell, himmel, glut);
    gl.bindVertexArray(modell.vao); gl.drawElements(gl.TRIANGLES, modell.n * 6, gl.UNSIGNED_INT, 0); this.draws++;
  }
  dingTon(r, g, b, a) { if (!this.imSchatten) this.gl.uniform4f(this.pDing.uTon, r, g, b, a); }
  handBeginn() {                                    // vor allem anderen, mit eigener Linse, damit die Hand nie in Wänden steckt
    const gl = this.gl, m = this.handSicht, f = 1 / Math.tan(0.61), n = 0.05, w = 8;
    m.fill(0); m[0] = f * this.leinwand.height / this.leinwand.width; m[5] = f; m[10] = -(w + n) / (w - n); m[11] = -1; m[14] = -2 * w * n / (w - n);
    gl.clear(gl.DEPTH_BUFFER_BIT); this.dingBeginn(); gl.uniformMatrix4fv(this.pDing.uVP, false, m); gl.uniform1f(this.pDing.uSchatten, 0); gl.uniform1f(this.pDing.uFarbe, 0); gl.uniform1f(this.pDing.uBunt, 0);
  }
  dingEnde() { if (!this.imSchatten) this.gl.enable(this.gl.CULL_FACE); }
  wesen(modell, knochen, himmel, glut, getroffen, ton = null) {   // ton: Einfärbung von Jungtieren [r, g, b, Anteil]
    if (this.imSchatten) { this.schattenModell(modell, knochen); return; }
    const gl = this.gl, u = this.pWesen;
    gl.uniformMatrix4fv(u.uK, false, knochen); gl.uniform2f(u.uHell, himmel, glut); if (ton && !getroffen) gl.uniform4f(u.uTon, ton[0], ton[1], ton[2], ton[3]); else gl.uniform4f(u.uTon, 1, 0.25, 0.2, getroffen ? 0.55 : 0);
    gl.bindVertexArray(modell.vao); gl.drawElements(gl.TRIANGLES, modell.n * 6, gl.UNSIGNED_INT, 0); this.draws++;
  }
}
