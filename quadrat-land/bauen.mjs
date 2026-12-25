// Baut das Spiel zu einer einzigen HTML-Datei. Aufruf: node bauen.mjs [--test]
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
const hier = new URL('.', import.meta.url).pathname, test = process.argv.includes('--test');
const packe = async (datei, define) => (await build({ entryPoints: [hier + 'spiel/' + datei], bundle: true, format: 'iife', minify: !test, write: false, target: 'chrome100', charset: 'utf8', define })).outputFiles[0].text;
const arbeiter = await packe('arbeiter.js', {});
const js = (await packe('spiel.js', { __ARBEITER__: JSON.stringify(arbeiter), __TEST__: String(test) })).replace(/<\/script/gi, '<\\/script');
const html = readFileSync(hier + 'spiel/vorlage.html', 'utf8').replace('/*SPIEL*/', () => js).replace(/BILD([1-4])/g, (_, n) => 'data:image/webp;base64,' + readFileSync(hier + 'spiel/bilder/menue' + n + '.webp', 'base64')).replace(/SCHRIFT-(\w+)/g, (_, n) => 'data:font/woff2;base64,' + readFileSync(hier + 'spiel/schrift/inter-' + n + '.woff2', 'base64'));
const ziel = test ? process.env.ZIEL : hier + 'exe/quadrat-land.html';
writeFileSync(ziel, html); console.log(ziel, (html.length / 1024).toFixed(0) + ' KB');
