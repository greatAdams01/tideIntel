import { createRequire } from 'node:module';
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const brand = path.join(root, 'brand');
let sharp;
try { sharp = createRequire(import.meta.url)('sharp'); }
catch {
  const modules = process.env.TIDEINTEL_NODE_MODULES || '/Users/greatadams/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules';
  sharp = createRequire(path.join(modules, 'package.json'))('sharp');
}

async function files(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await files(p));
    else result.push(p);
  }
  return result.sort();
}

for (const dir of ['assets/logos', 'assets/patterns', 'templates']) {
  for (const file of await files(path.join(brand, dir))) {
    if (!file.endsWith('.svg')) continue;
    const w = dir === 'assets/logos' ? 2400 : dir === 'templates' ? 1800 : 1440;
    await sharp(file).resize({ width: w }).png().toFile(file.replace(/\.svg$/, '.png'));
  }
}
const icon = path.join(brand, 'assets/icons/tideintel-compact.svg');
for (const size of [16, 32, 48, 64, 128, 180, 192, 512]) {
  await sharp(icon).resize(size, size).png().toFile(path.join(brand, `assets/icons/tideintel-${size}.png`));
}
// A multi-resolution Windows icon, containing PNG payloads permitted by ICO.
const buffers = await Promise.all([16, 32, 48].map(n => sharp(icon).resize(n,n).png().toBuffer()));
const head = Buffer.alloc(6 + 16 * buffers.length);
head.writeUInt16LE(1,2); head.writeUInt16LE(buffers.length,4);
let offset = head.length;
buffers.forEach((b,i) => {
  const n=[16,32,48][i], p=6+16*i;
  head[p]=n;head[p+1]=n;head.writeUInt16LE(1,p+4);head.writeUInt16LE(32,p+6);
  head.writeUInt32LE(b.length,p+8);head.writeUInt32LE(offset,p+12);offset+=b.length;
});
await writeFile(path.join(brand,'assets/icons/favicon.ico'), Buffer.concat([head,...buffers]));

// Neutral preview backgrounds are separate from transparent production assets.
await sharp(path.join(brand,'assets/logos/tideintel-primary.svg')).resize(1600).flatten({background:'#F2EBDD'}).png().toFile(path.join(brand,'previews/wordmark-review.png'));
for (const size of [160,120,96]) {
  const file = path.join(brand,`assets/logos/tideintel-${size<160?'primary-small':'primary'}.svg`);
  await sharp(file).resize(size).png().toFile(path.join(brand,`previews/wordmark-${size}px.png`));
}
// Guides are rendered independently through Poppler for PDF proofing.
for (let i=1;i<=12;i++) {
  const num=String(i).padStart(2,'0');
  await sharp(path.join(brand,`previews/guide-${num}.svg`)).resize(1440).png().toFile(path.join(brand,`previews/guide-${num}.png`));
}
const items=[];
for (const p of await files(brand)) {
  if (p.endsWith('manifest.json')) continue;
  const data=await readFile(p);
  items.push({path:path.relative(brand,p),bytes:(await stat(p)).size,sha256:createHash('sha256').update(data).digest('hex')});
}
await writeFile(path.join(brand,'manifest.json'),JSON.stringify({version:'1.0',files:items},null,2)+'\n');
console.log(`Exported transparent PNGs, icons and 12 guide previews; manifest covers ${items.length} files.`);
