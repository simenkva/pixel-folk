// Draws characters to a PNG contact sheet, so changes can be looked at without a browser. Plain Node, no packages.
//   node tools/snap.cjs <who> [animations] [options]
//   who:   a name from any cast (santa, krag, yeti, wolf, magpie, spider ...), or random:alien:seed, random:kid:seed,
//          random:person:seed, random:critter:seed, random:animal:seed, random:bird:seed
//          several, comma separated: santa,krag,yeti
//   animations: comma separated (default: every one), e.g. idle,walk
//   --giant 2.5   size for people and aliens        --set mood=angry,hat=none   change options
//   --zoom 3      pixels per pixel (default 3)      --left                        face left too
//   --out file.png (default snap.png)
'use strict';
const P = require('../pixelfolk.js'), fs = require('fs'), zlib = require('zlib');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const pos = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !(i && all[i - 1].startsWith('--') && !['--left'].includes(all[i - 1])));
const zoom = +arg('zoom', 3), out = arg('out', 'snap.png'), giant = arg('giant'), left = process.argv.includes('--left');
const set = Object.fromEntries((arg('set', '') || '').split(',').filter(Boolean).map(s => { const [k, v] = s.split('='); return [k, isNaN(+v) ? v : +v]; }));

function find(name) {
  const [r, kind, seed = 'snap'] = name.split(':');
  if (r === 'random') return { person: P.random, kid: P.randomKid, alien: P.randomAlien, critter: P.randomCritter, animal: P.randomAnimal, bird: P.randomBird }[kind](seed);
  for (const cast of [P.presets, P.aliens, P.critters, P.animals, P.birds]) if (cast[name]) return cast[name];
  throw new Error('no character called ' + name);
}
function kit(c) {
  if (c.kin === 'bird') return { anims: P.BIRD.ANIMS, draw: (a, f, d) => P.birdPixels(c, a, f, d, 48, a === 'hang' ? P.BIRD.HANG : 72), skip: a => a === 'hang' && c.wings !== 'skin' };
  if (c.kin === 'animal') { const n = P.animalCell(c); return { anims: P.ANIMAL.ANIMS, draw: (a, f, d) => P.animalPixels(c, a, f, d, n / 2, n * .75, 0, null, n) }; }
  if (c.plan) return { anims: P.CRITTER.ANIMS, draw: (a, f, d) => P.critterPixels(c, a, f, d, 48, 72) };
  return { anims: P.ANIMS, draw: (a, f, d) => P.renderPixels(c, a, f, d) };
}
const rows = [];
for (const who of (pos[0] || 'santa').split(',')) {
  const c = { ...find(who), ...set, ...(giant ? { giant: +giant } : {}) }, K = kit(c), want = pos[1] ? pos[1].split(',') : Object.keys(K.anims);
  for (const a of want) { if (!K.anims[a]) throw new Error(`${who} has no animation ${a}; it has ${Object.keys(K.anims).join(', ')}`); if (K.skip && K.skip(a)) continue;
    for (const d of left ? [1, -1] : [1]) { const row = []; for (let f = 0; f < K.anims[a].frames; f++) row.push(K.draw(a, f, d)); rows.push(row); } }
}
const N = Math.max(...rows.flat().map(px => Math.round(Math.sqrt(px.length / 4)))), cols = Math.max(...rows.map(r => r.length)), W = cols * N * zoom, H = rows.length * N * zoom;
const img = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) { img[y * (W * 4 + 1)] = 0; for (let x = 0; x < W; x++) { const o = y * (W * 4 + 1) + 1 + x * 4; img[o] = 247; img[o + 1] = 201; img[o + 2] = 72; img[o + 3] = 255; } }
rows.forEach((row, r) => row.forEach((px, c) => {
  const n = Math.round(Math.sqrt(px.length / 4)), ox = c * N + (N - n) / 2, oy = r * N + (N - n);   // frames share their bottom edge
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; if (!px[i + 3]) continue;
    for (let j = 0; j < zoom; j++) for (let k = 0; k < zoom; k++) { const o = ((oy + y) * zoom + j) * (W * 4 + 1) + 1 + ((ox + x) * zoom + k) * 4; img[o] = px[i]; img[o + 1] = px[i + 1]; img[o + 2] = px[i + 2]; } }
}));
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const hd = Buffer.alloc(13); hd.writeUInt32BE(W, 0); hd.writeUInt32BE(H, 4); hd[8] = 8; hd[9] = 6;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(img)), chunk('IEND', Buffer.alloc(0))]));
console.log(`${out}: ${rows.length} rows, ${W} x ${H}`);
