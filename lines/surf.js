// The surf model: open-ocean swell in, surf height and rating out. No libraries.
export const FACE=.55;            // Komar-Gaughan breaker height to the surf height a surfer would call. Hawaiian scale is .5 of the face
// Swell height is not surf height. Short-period chop is steep and lumpy: it spills its energy on the way in and stands up as a small,
// broken wave, so three feet at five seconds can be one foot at the beach. Long-period swell carries nearly all of it, then grows on the sand.
export const carry=T=>lin([3,4,5,6,7,8,9,10.5,13,16],[.1,.19,.32,.5,.68,.82,.92,1,1.07,1.12],T);
// What the bottom does with it: wide flat beaches wear waves down, steep bars and river mouths focus long periods. s.lift is [short, long].
export const bottom=(s,T)=>s.lift[0]+(s.lift[1]-s.lift[0])*sm(6,12,T);
// The last step, at the water's edge: too much tide fattens a wave, hard onshore wind knocks it down, offshore holds it up a little.
export function shore(s,ft,w,tide){const v=.7*w.s+.3*Math.max(w.g||0,w.s),off=Math.cos(ang(w.d,s.facing+180)*Math.PI/180),fat=cl((tide-s.tide[1])/.35)*(s.tide[1]<.75?.2:.1);return ft*(1-fat)*(off<0?1+.16*off*sm(7,24,v):1+.05*off*sm(4,14,v))}
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),G=9.81,FT=3.28084;
export const ang=(a,b)=>((a-b+540)%360)-180;
const sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
const lin=(xs,ys,v)=>{if(v<=xs[0])return ys[0];for(let i=1;i<xs.length;i++)if(v<=xs[i])return ys[i-1]+(ys[i]-ys[i-1])*(v-xs[i-1])/(xs[i]-xs[i-1]);return ys.at(-1)};
// How much of a swell from `dir` reaches the spot. Long periods bend further around corners.
export function exposure(s,dir,T){
  const mid=(s.open[0]+s.open[1])/2,half=(s.open[1]-s.open[0])/2,out=Math.max(0,Math.abs(ang(dir,mid))-half);
  return (out?Math.exp(-((out/(14+2*T))**2)):1)*(.8+.2*Math.max(0,Math.cos(ang(dir,s.facing)*Math.PI/180)));
}
// Komar & Gaughan (1972): breaker height from deep-water height (m) and period (s).
export const breaker=(H,T)=>.39*G**.2*(T*H*H)**.4;
export function surf(s,parts,tune=1){
  let e=0,te=0;const sw=[];
  for(const p of parts){if(p.h<.05)continue;const k=exposure(s,p.d,p.p),b=breaker(p.h*k,p.p)*FT*FACE*carry(p.p)*bottom(s,p.p)*tune;e+=b*b;te+=b*b*p.p;sw.push({...p,k,ft:b})}
  sw.sort((a,b)=>b.ft-a.ft);
  return {ft:Math.sqrt(e),T:e?te/e:0,sw};
}
export const FLAT=.7;
// mush: how much harder than usual a bad wind hits this beach, -1 to 1, learned from reports
export function rate(s,h,w,tide,shift=0,mush=0){
  const [a,b,c,d]=s.size,f=h.ft;
  const raw=f<b*1.3?sm(a*.55,b*1.3,f):f<=c?1:1-.42*sm(c,d*1.5,f);
  const off=Math.cos(ang(w.d,s.facing+180)*Math.PI/180),v=.7*w.s+.3*Math.max(w.g||0,w.s),vb=v*(1+.6*mush);
  const good=lin([0,4,16,24,34],[.93,.97,1,.8,.4],v),bad=lin([0,3,7,12,18,26],[.93,.9,.66,.36,.16,.06],vb),side=lin([0,4,10,18,28],[.93,.92,.7,.42,.15],vb);
  const wind=off>0?side+(good-side)*sm(0,.65,off):side+(bad-side)*sm(0,.7,-off);
  const period=lin([3,5,7,9,11,13],[.15,.35,.58,.8,.95,1],h.T);
  const td=tide<s.tide[0]?s.tide[0]-tide:tide>s.tide[1]?tide-s.tide[1]:0,tq=1-.45*cl(td/.35);
  // prime: everything but the size. A one foot wave with perfect wind, period and tide is small, not bad
  const prime=wind*(.35+.65*period)*tq,size=Math.max(raw,.47*sm(.7,1.05,f)*sm(.72,.88,prime));
  const score=cl(100*size*prime+(f<FLAT?0:shift),0,100);
  const word=f<FLAT?'flat':score<25?'poor':score<50?'fair':score<78?'good':'great';
  return {score:f<FLAT?score*.3:score,word,prime:f<FLAT?0:100*prime,heavy:f>d,size,wind,period,tide:tq,off};
}
export const COLOR={flat:'#c9b9a8',poor:'#93604a',fair:'#e59a5c',good:'#7d91d6',great:'#2c469f'};
export const INK={};
const LIGHT=[{flat:'#c9b9a8',poor:'#93604a',fair:'#e59a5c',good:'#7d91d6',great:'#2c469f'},{ink:'#3b2219',soft:'#75564a',bg:'#f4ede5',pink:'#b8305a',water:'#7d91d6',tide:'#6b80c2',land:'#93604a',deep:'#2c469f',chip:'#2a1710'}];
const DARK=[{flat:'#7d7270',poor:'#b9785c',fair:'#f2a766',good:'#a9b8f2',great:'#5f8bff'},{ink:'#f1e7dc',soft:'#a8a09c',bg:'#0b0c10',pink:'#ff8fb0',water:'#a9b8f2',tide:'#8fa3e6',land:'#d0906f',deep:'#8fadff',chip:'#141019'}];
export function theme(dark){INK.dark=dark;Object.assign(COLOR,(dark?DARK:LIGHT)[0]);Object.assign(INK,(dark?DARK:LIGHT)[1])}
theme(false);
export const range=f=>{if(f<.5)return'flat';if(f<FLAT)return'0–1';if(f<1.35)return'1';const lo=Math.round(f*.85),hi=Math.max(lo+1,Math.round(f*1.18));return lo+'–'+hi};
export const body=f=>f<.5?'nothing to ride':f<1.3?'ankle to shin':f<2.2?'knee high':f<3.2?'thigh to waist':f<4.2?'waist to chest':f<5.3?'chest to head':f<7?'head high plus':f<10?'well overhead':'double overhead or more';
export const card=d=>['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(d/22.5)%16];
// Sunrise and sunset, unix seconds, to about two minutes.
export function sun(lat,lon,t){
  const r=Math.PI/180,n=Math.round(t/86400-10957.5+lon/360),J=n-lon/360,M=(357.5291+.98560028*J)%360,C=1.9148*Math.sin(M*r)+.02*Math.sin(2*M*r),L=(M+C+282.9372)%360,tr=J+.0053*Math.sin(M*r)-.0069*Math.sin(2*L*r),dl=Math.asin(Math.sin(L*r)*Math.sin(23.4397*r)),w=Math.acos((Math.sin(-.833*r)-Math.sin(lat*r)*Math.sin(dl))/(Math.cos(lat*r)*Math.cos(dl)))/r;
  const u=j=>(j+10957.5)*86400;return[u(tr-w/360),u(tr+w/360)];
}
export const rubber=f=>f<43?'6/5 hooded suit, 7 mm boots and mitts':f<50?'5/4 hooded suit, 7 mm boots, 5 mm gloves':f<56?'4/3 with boots and gloves':f<62?'3/2 or 4/3, boots if you run cold':f<68?'3/2':'spring suit or trunks';
// Stoke: the same score as the rating (size, wind, period and tide multiplied together), said the way surfers say it.
// The cuts at 25, 50 and 78 match poor, fair, good and great, so the two never disagree.
export const STOKE=['skunked','bummed','keen','psyched','stoked','firing'];
export function stoke(s,a){
  const n=a.word==='flat'?0:a.score<25?1:a.score<50?2:a.score<64?3:a.score<78?4:5;
  const [k,v]=[['size',a.size],['wind',a.wind],['period',.35+.65*a.period],['tide',a.tide]].sort((x,y)=>x[1]-y[1])[0];
  const why=n===0?'nothing to ride':a.heavy?'but heavy':v>.86?'it all lines up':k==='size'?(a.h.ft<s.size[1]?'could be bigger':'a bit much'):k==='wind'?(a.off<-.2?'blown out':'wind’s on it'):k==='period'?'short period':a.td.q>s.tide[1]?'tide’s too high':'tide’s too low';
  return {n,word:STOKE[n],why};
}
