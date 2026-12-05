import {writeFile} from 'node:fs/promises';
import {createCreek} from '../apps/web/creek.js';
const project=(x,z)=>({x:600+x*528*(1+z*.09),y:235+z*216});
const network=createCreek(project,480);
const polygon=(points,fill)=>`<polygon points="${points.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="${fill}"/>`;
const body=network.channels.map(c=>polygon(c.banks,'#E5D6B8')).join('')+[...network.channels].reverse().map(c=>polygon(c.water,'#F6BD06')).join('');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 480"><title>Illustrative branching creek network</title><defs><pattern id="sand" width="17" height="19" patternUnits="userSpaceOnUse"><circle cx="3" cy="5" r="1.1" fill="#BD6044"/><circle cx="13" cy="16" r=".8" fill="#181D22"/></pattern></defs><ellipse cx="600" cy="240" rx="640" ry="200" fill="url(#sand)"/>${body}</svg>`;
await writeFile(new URL('../apps/web/public/assets/creek-study.svg',import.meta.url),svg);
console.log(`Exported ${network.channels.length} connected creek channels for the static fallback.`);
