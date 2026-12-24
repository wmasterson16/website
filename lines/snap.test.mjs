// node snap.test.mjs → runs the page's own calc() beside look() on the same data and compares every hour at every beach
import {readFile,writeFile,rm} from 'node:fs/promises';import {look} from './snap.mjs';import {SPOTS} from './spots.js';
const src=await readFile('app.js','utf8'),cut=(a,b)=>{const i=src.indexOf(a);return src.slice(i,src.indexOf(b,i))},D0=JSON.parse(await readFile(process.argv[2]||'data.json','utf8')),tune={longsands:{h:.9681,s:0},higgins:{h:1.1,s:-6,m:.4}};
const ready=cut('function ready(d){','\n}').replace(/\n[^\n]*(\$\(|build\(\))[^\n]*/g,'');
await writeFile('.t.mjs',`import * as M from './surf.js';import {SPOTS} from './spots.js';const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),tune={},fix=${JSON.stringify(tune)};let D,T0,N,nudge=1,obsT=0,F_={},my_={};const fx=s=>({h:1,s:0,b:0,m:0,c:0,p:0,...fix[s.id]});
${cut('function parts(','function calc(')}${cut('function calc(only)','\n  if(only)return')}}
export default d=>{D=d;const w=D.wind.north;T0=w.t0;${cut('N=Math.min(...Object','\n')}${cut("const b=D.buoys?.['44007'];nudge=1;",'\n')};calc();return{F_,N,nudge}}`);
const page=(await import('./.t.mjs')).default(D0),L=look(D0,tune);let n=0,worst=0;if(page.N!==L.N)throw Error('hours differ '+page.N+' '+L.N);
for(const s of SPOTS)for(let i=0;i<L.N;i++){const a=page.F_[s.id][i],b=L.hour(s,i);worst=Math.max(worst,Math.abs(a.h.ft-b.h.ft),Math.abs(a.score-b.score));n++}await rm('.t.mjs');
console.log(n,'hours compared, buoy nudge',page.nudge.toFixed(3),', biggest difference',worst);if(worst>1e-9)throw Error('snap.mjs and app.js no longer agree');
