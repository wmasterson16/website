// What the page says right now, at every beach, small enough to keep forever. update.mjs runs this each hour and writes now.json.
// The maths here is the same as parts(), windAt(), tideAt() and calc() in app.js. If one changes, change the other. snap.test.mjs compares them.
import {readFile} from 'node:fs/promises';import * as M from './surf.js';import {SPOTS} from './spots.js';
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),r=(v,n=2)=>v==null||!isFinite(v)?null:+v.toFixed(n);
export const LEADS=[0,24,72,120]; // also keep what we said would happen 1, 3 and 5 days out
export function look(D,tuning={},now=Date.now()/1e3){
  const T0=D.wind.north.t0,N=Math.min(...Object.values(D.wind).map(z=>z.s.length),Math.floor((Math.min(...Object.values(D.waves).map(z=>z.t0+(z.hs.length-1)*z.step))-T0)/3600)+1);
  const b=D.buoys?.['44007'],obsT=b?.t||0;let nudge=1;
  if(b?.hist?.length&&now-b.t<36e3){const z=D.waves.north;let o=0,m=0;for(const[tt,h]of b.hist.filter(q=>b.t-q[0]<21600)){const x=(tt-z.t0)/z.step,i=Math.floor(x);if(i<0||i>=z.hs.length-1)continue;o+=h;m+=z.hs[i]*(1-x+i)+z.hs[i+1]*(x-i)}if(m)nudge=cl(o/m,.75,1.3)}
  const parts=(zone,at)=>{const w=D.waves[zone],x=(at-w.t0)/w.step,i=cl(Math.floor(x),0,w.hs.length-2),f=cl(x-i,0,1),k=at<obsT?nudge:1+(nudge-1)*Math.max(0,1-(at-obsT)/86400),P=j=>w.parts.map(a=>({h:(a[0][j]||0)*k,p:a[1][j],d:a[2][j]})).filter(p=>p.h>0);return{A:P(i),B:P(i+1),f,near:P(f<.5?i:i+1),hs:w.hs[i]*(1-f)+w.hs[i+1]*f}};
  const windAt=(z,at)=>{const w=D.wind[z],i=cl(Math.round((at-w.t0)/3600),0,w.s.length-1),v=k=>{for(let j=0;j<4;j++)if(w[k]?.[i-j]!=null)return w[k][i-j];return null};return{s:v('s')??0,g:w.g[i],d:v('d')??0}};
  const tideAt=at=>{const L=D.tides,i=L.findIndex(x=>x[0]>at);if(i<1)return{ft:5,q:.5};const a=L[i-1],c=L[i],p=(1-Math.cos(Math.PI*(at-a[0])/(c[0]-a[0])))/2,ft=a[1]+(c[1]-a[1])*p;return{ft,q:cl((ft+.5)/10.5,0,1)}};
  const hour=(s,i)=>{const v=tuning[s.id]||{},fx={h:cl(+v.h||1,.6,1.6),s:cl(+v.s||0,-20,20),m:cl(+v.m||0,-1,1)},at=T0+i*3600,q=parts(s.zone,at),a=M.surf(s,q.A,fx.h),c=M.surf(s,q.B,fx.h),h={ft:a.ft*(1-q.f)+c.ft*q.f,T:a.T*(1-q.f)+c.T*q.f,sw:M.surf(s,q.near,fx.h).sw},w=windAt(s.zone,at),td=tideAt(at);h.ft=M.shore(s,h.ft,w,td.q);return{at,h,w,td,hs:q.hs,...M.rate(s,h,w,td.q,fx.s,fx.m)}};
  return{T0,N,hour}}
export function snap(D,tuning,model,now=Date.now()/1e3){const L=look(D,tuning,now),n=cl(Math.round((now-L.T0)/3600),0,L.N-1),rows=[];
  // the next eight hours go in too, because GitHub skips some hourly runs. The newest word on an hour replaces the older one, so this adds no extra rows in the end
  for(const s of SPOTS)for(const[lead,i]of[...LEADS.map(l=>[l,n+l]),...Array.from({length:8},(_,k)=>[0,n+1+k])]){if(i<0||i>=L.N)continue;const a=L.hour(s,i),p=a.h.sw[0];
    rows.push([s.id,a.at,lead,r(a.h.ft),r(a.score,0),r(a.hs*3.281,1),r(p?.p,1),r(p?.d,0),a.w.s,a.w.g??null,r(a.w.d,0),r(a.td.ft,1),model])}
  return{made:Math.round(now),cols:'beach at lead ft score sea period dir wind gust winddir tide model',rows}}
// what our approved changes were at the time, so the saved number is the one people saw
export async function run(D){const model=+(await readFile('app.js','utf8')).match(/\bMODEL=(\d+)/)[1],t=await fetch('https://lines-api.wilmasterson.com/tuning').then(x=>x.json()).then(x=>x.beaches);return snap(D,t,model)}
