// Writes every look for every camera type straight into DaVinci Resolve's LUT folder.
// Run: node build.js
const fs = require('fs');
const path = require('path');

// Read the film print LUTs that ship with Resolve, for the app and the engine
const lutRoot = path.join(process.env.ProgramData, 'Blackmagic Design', 'DaVinci Resolve', 'Support', 'LUT');
const FILMS = {};
for (const stock of ['Kodak 2383', 'Fujifilm 3513DI'])
  for (const white of ['D55', 'D60', 'D65']) {
    const text = fs.readFileSync(path.join(lutRoot, 'Film Looks', 'Rec709 ' + stock + ' ' + white + '.cube'), 'utf8');
    const size = +text.match(/LUT_3D_SIZE\s+(\d+)/)[1];
    const data = text.split(/\r?\n/).filter(l => /^\s*-?[\d.]/.test(l)).flatMap(l => l.trim().split(/\s+/).map(Number));
    if (data.length !== size ** 3 * 3) throw new Error('Unexpected film LUT: ' + stock + ' ' + white);
    FILMS[stock + ' ' + white] = { size, data };
  }
fs.writeFileSync(path.join(__dirname, 'films.js'), 'var FILMS = ' + JSON.stringify(FILMS) + ';\n');
globalThis.FILMS = FILMS;
const G = require('./engine.js');

const dest = path.join(process.env.ProgramData, 'Blackmagic Design', 'DaVinci Resolve', 'Support', 'LUT', 'ColorGrader');
const folders = { flog: 'Fuji XT2 FLog', rec709: 'Normal Rec709', slog3: 'Sony SLog3', applelog: 'Apple Log', dlog: 'DJI DLog', vlog: 'Panasonic VLog' };
let count = 0, bad = 0;

for (const key in G.INPUTS) {
  const dir = path.join(dest, folders[key]);
  fs.mkdirSync(dir, { recursive: true });
  Object.keys(G.LOOKS).forEach((name, i) => {
    const lut = G.makeLUT(G.params(G.LOOKS[name]), key, 1, 33);
    bad += lut.filter(v => !Number.isFinite(v)).length;
    const title = String(i + 1).padStart(2, '0') + ' ' + name;
    fs.writeFileSync(path.join(dir, title + '.cube'), G.toCube(lut, 33, title));
    count++;
  });
}

// Separate pieces for building a switchable node tree
function write(dir, title, p, input) {
  fs.mkdirSync(path.join(dest, dir), { recursive: true });
  const lut = G.makeLUT(p, input, 1, 33);
  bad += lut.filter(v => !Number.isFinite(v)).length;
  fs.writeFileSync(path.join(dest, dir, title + '.cube'), G.toCube(lut, 33, title));
  count++;
}
write('Node Tree/1 Camera', 'XT2 FLog to Rec709', G.params(), 'flog');
for (const name in G.LOOKS)
  if (name.startsWith('Summit')) write('Node Tree/2 Look', name, G.params({ ...G.LOOKS[name], filmMix: 0 }), 'rec709');
for (const film in FILMS) write('Node Tree/3 Film Print', film, G.params({ film, filmMix: 0.8 }), 'rec709');

// Sanity check: black, 18% grey and white through each camera profile
const greys = { flog: [0.0929, 0.459, 0.9], rec709: [0, 0.489, 1], slog3: [95 / 1023, 420 / 1023, 0.9], applelog: [0.15, 0.488, 0.9], dlog: [0.093, 0.399, 0.85], vlog: [0.125, 0.423, 0.85] };
for (const key in greys) {
  const f = G.makeGrade(G.params(), key, 1);
  console.log(key.padEnd(9), greys[key].map(v => f(v, v, v).map(x => x.toFixed(2)).join('/')).join('   '));
}
console.log(`Wrote ${count} LUTs to ${dest} (invalid values: ${bad})`);

const fx = path.join(process.env.APPDATA, 'Blackmagic Design', 'DaVinci Resolve', 'Support', 'Fusion', 'Templates', 'Edit', 'Effects', 'ColorGrader');
fs.mkdirSync(fx, { recursive: true });
fs.copyFileSync(path.join(__dirname, 'Summit Finish.setting'), path.join(fx, 'Summit Finish.setting'));
console.log('Effect installed to ' + fx);
