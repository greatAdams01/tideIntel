import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=path.dirname(fileURLToPath(import.meta.url));
const html=await readFile(path.join(root,'index.html'),'utf8');
const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const links=[...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
for(const ref of links){
  if(ref==='#')continue;
  if(ref.startsWith('#'))assert(ids.has(ref.slice(1)),`Broken page anchor ${ref}`);
  else if(!/^(https?:|data:|mailto:)/.test(ref))await access(ref.startsWith('/assets/')?path.join(root,'public',ref):path.resolve(root,ref.replace(/^\//,'')));
}
assert.equal(ids.size,[...html.matchAll(/\bid="([^"]+)"/g)].length,'Duplicate HTML ids');
for(const file of ['main.js','motion.js','signals.js','creek.js','vite.config.js','server.mjs','build.mjs']){
  const r=spawnSync(process.execPath,['--check',path.join(root,file)],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);
}
console.log(`Checked ${links.length} local resources and anchors, unique IDs and JavaScript syntax.`);
