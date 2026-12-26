import {SPOTS,FEED} from './spots.js?v=15';
import * as M from './surf.js?v=32';
import {Sea,rgb,mix,css,paper} from './sea.js?v=32';
import {pull} from './feed.js?v=11';
import {stage,skyAt,shapeOf} from './stage.js?v=39';
const $=i=>document.getElementById(i),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('lines-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('lines-'+k,JSON.stringify(v))}catch{}}};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,TZ='America/New_York';
const F=o=>{const f=new Intl.DateTimeFormat('en-US',{timeZone:TZ,...o});return t=>f.format(t*1e3)};
const wd=F({weekday:'short'}),wl=F({weekday:'long'}),hr=F({hour:'numeric'}),hm=F({hour:'numeric',minute:'2-digit'}),hN=F({hour:'numeric',hourCycle:'h23'}),low=s=>s.toLowerCase();
const h1=t=>low(hr(t)).replace(' ',''),ink=w=>['good','fair','flat',M.INK.dark&&'great'].includes(w)?M.INK.chip:'#fff';
// corrections that came out of reports from the beach, each one approved by hand: h scales the height, s shifts the score. MODEL.md has the whole story
const API='https://lines-api.wilmasterson.com/';let fix={};const base=s=>({h:1,s:0,b:0,m:0,c:0,p:0,...fix[s.id]}),MODEL=2; // bump MODEL when the math changes, so old reports stop counting
let D,T0,N,t=0,easy=null,best=null,open=null,mine=null,F_={},hidden=store.get('hidden',[]),tune=store.get('tune',{}),sort=store.get('sort','north'),playing=false,acc=0,nudge=1,obsT=0;
const spots=()=>SPOTS.filter(s=>!hidden.includes(s.id));
// Someone at the beach said what they see. Their own page takes it on right away, and lets go of it over six hours.
// Everyone else only gets it once it is approved. saw is what they said, my_ is how far that moves each dial
let saw=store.get('saw',{}),my_={};const HOLD=21600;
const fx=(s,at)=>{const f=base(s),m=my_[s.id],k=m&&at!=null?Math.max(0,1-Math.abs(at-m.t)/HOLD):0;if(!k)return f;f.h*=m.h**k;f.s+=m.s*k;for(const d in m.d)f[d]=cl(f[d]+m.d[d]*k,-1,1);return f};
function lean(s){const v=saw[s.id];delete my_[s.id];if(!v)return;if(Date.now()/1e3-v.t>HOLD||v.t<T0-HOLD){delete saw[s.id];store.set('saw',saw);return}
  const f=base(s),m=my_[s.id]={t:v.t,h:1,s:0,d:{}},i=cl(Math.round((v.t-T0)/3600),0,N-1);for(const k in v.d||{})m.d[k]=v.d[k]-f[k];
  for(let n=0;n<5;n++){calc(s);const a=F_[s.id][i];if(v.ft!=null)m.h=cl(m.h*cl(Math.max(v.ft,.2)/Math.max(a.h.ft,.1),.3,3),.15,6);const to=v.sc??(v.cap!=null&&a.score>v.cap?v.cap:null);if(to!=null&&n>2)m.s=cl(m.s+to-a.score,-70,70)}calc(s)}
// ---------- one spot, one hour ----------
function parts(zone,at){const w=D.waves[zone],x=(at-w.t0)/w.step,n=w.hs.length-1,i=cl(Math.floor(x),0,n-1),f=cl(x-i,0,1);
  const b=at<obsT?nudge:1+(nudge-1)*Math.max(0,1-(at-obsT)/86400),P=k=>w.parts.map(a=>({h:(a[0][k]||0)*b,p:a[1][k],d:a[2][k]})).filter(p=>p.h>0);
  return {A:P(i),B:P(i+1),f,near:P(f<.5?i:i+1),hs:(w.hs[i]*(1-f)+w.hs[i+1]*f)}}
function windAt(z,at){const w=D.wind[z],i=cl(Math.round((at-w.t0)/3600),0,w.s.length-1),v=k=>{if(!w[k])return null;for(let j=0;j<4;j++){if(w[k][i-j]!=null)return w[k][i-j]}return null};return{s:v('s')??0,g:w.g[i],d:v('d')??0,f:v('f'),c:v('c'),r:v('r')}}
function tideAt(at){const L=D.tides,i=L.findIndex(x=>x[0]>at);if(i<1)return{ft:5,q:.5,next:null};const a=L[i-1],b=L[i],p=(1-Math.cos(Math.PI*(at-a[0])/(b[0]-a[0])))/2,ft=a[1]+(b[1]-a[1])*p;return{ft,q:cl((ft+.5)/10.5,0,1),next:b,up:b[2]==='H'}}
function calc(only){if(!only)my_={};for(const s of only?[only]:SPOTS){const own=tune[s.id]||1;F_[s.id]=Array.from({length:N},(_,i)=>{const at=T0+i*3600,f=fx(s,at),k=own*f.h,q=parts(s.zone,at),a=M.surf(s,q.A,k),b=M.surf(s,q.B,k),h={ft:a.ft*(1-q.f)+b.ft*q.f,T:a.T*(1-q.f)+b.T*q.f,sw:M.surf(s,q.near,k).sw},w=windAt(s.zone,at),td=tideAt(at);h.sea=h.ft;h.ft=M.shore(s,h.ft,w,td.q);return{at,h,w,td,hs:q.hs,dl:f,...M.rate(s,h,w,td.q,f.s,f.m)}})}
  if(only)return;for(const s of SPOTS)if(saw[s.id])lean(s);
  best=easy=null;for(const s of spots()){const a=F_[s.id],w=pickBest(s);if(w.v<0)continue;if(!best||w.v>best.v)best={...w,s};const e=pickBest(s,i=>a[i].h.ft<4.5);if(e.v>=0&&(!easy||e.v>easy.v))easy={...e,s}}}
// One rule for the best time at a beach, used by the sentence, the best button and the week list, so they always agree:
// the best three daylight hours in a row, leaning a little toward sooner. Skips official surf warnings and heavy surf unless there is nothing else.
const warned=at=>(D.alerts||[]).some(a=>/surf|rip|hurricane|tropical/i.test(a.event)&&at>=a.from&&at<=a.to);
function pickBest(s,ok=()=>true,from=nowI(),to=N,any=false){const a=F_[s.id];let v=-1,at=from;
  for(let i=Math.max(from,0);i<to;i++){const p=a[Math.max(0,i-1)],q=a[Math.min(N-1,i+1)];if(!any&&([p,a[i],q].some(x=>x.heavy)||warned(a[i].at)||warned(q.at))||!ok(i))continue;
    const[u,d]=M.sun(s.lat,s.lon,a[i].at);if(p.at<u-1200||q.at>d+1200)continue;const k=(p.score+a[i].score+q.score)/3*(1-.12*i/N);if(k>v){v=k;at=i}}
  return{v,i:at}}
// one swell, wind and tide of your own, run through the same model for every beach
const made=s=>{const y=mine,h=M.surf(s,[{h:y.h/3.28,p:y.T,d:y.sd}],(tune[s.id]||1)*fx(s).h),w={s:y.wind,g:null,d:y.wd,f:null};h.ft=M.shore(s,h.ft,w,y.tide);return{at:T0+t*3600,h:{...h,T:y.T},w,td:{ft:y.tide*10.5-.5,q:y.tide,next:null,up:null},hs:y.h/3.28,dl:fx(s),...M.rate(s,{...h,T:y.T},w,y.tide,fx(s).s,fx(s).m)}};
const H_=s=>mine?made(s):F_[s.id][t];
const nowI=()=>cl(Math.round((Date.now()/1e3-T0)/3600),0,N-1);
const part=at=>{const h=+hN(at);return h<11?'morning':h<14?'midday':h<17?'afternoon':'evening'};
const dayWord=at=>{const d=F({dateStyle:'short'}),n=Date.now()/1e3;return d(at)===d(n)?'today':d(at)===d(n+86400)?'tomorrow':low(wl(at))};
// a day and its part, the way you'd say it: this afternoon, tomorrow morning, saturday afternoon
const whenWord=at=>{const d=dayWord(at),p=part(at);return d!=='today'?`${d} ${p}`:p==='midday'?'today around noon':`this ${p}`};
const windWord=(o,s)=>s<4?'barely any wind':(s>24?'strong ':s<9?'light ':'')+(o>.6?'offshore':o<-.6?'onshore':o>.2?'side-offshore':o<-.2?'side-onshore':'side-shore')+' wind';
// ---------- top ----------
let rows=[],top=null,flat=null;
const lead=()=>open||pickd||spots()[0]||SPOTS[0];// opens on the beach you were last looking at, on this device. First time here, or if you have since hidden that one, it opens on Higgins as before
let pickd=SPOTS.find(s=>s.id===store.get('spot',''))||null;if(pickd&&hidden.includes(pickd.id))pickd=null;const choose=s=>{pickd=s;if(s)store.set('spot',s.id)};
const bestAt=s=>{const w=pickBest(s);return(w.v<0?pickBest(s,undefined,undefined,undefined,true):w).i};
const best2=()=>best.v<25?'No daylight hours rate above poor this week. Check back as the forecast moves.':(b=>`Best bet this week: <a href="#${best.s.id}" data-at="${best.i}">${best.s.name}</a> ${whenWord(b.at)}, ${M.range(b.h.ft)} ft at ${Math.round(b.h.T)} seconds with ${windWord(b.off,b.w.s)}.${b.h.ft>5.5&&easy?` That’s solid, experienced-surfer size. Mellower: <a href="#${easy.s.id}" data-at="${easy.i}">${easy.s.name}</a>, ${whenWord(T0+easy.i*3600)}, ${M.range(F_[easy.s.id][easy.i].h.ft)} ft.`:''}`)(F_[best.s.id][best.i]);
function warn(){
  const n=nowI();let top=0,ti=0;for(let i=n;i<N;i++){const h=Math.max(...Object.keys(D.waves).map(z=>parts(z,T0+i*3600).hs));if(h>top){top=h;ti=i}}
  const big=[];for(let i=n;i<N;i++)if(spots().some(s=>F_[s.id][i].heavy))big.push(i);
  const now=Date.now()/1e3,al=(D.alerts||[]).filter(a=>a.to>now&&/surf|rip|flood|wind|gale|storm|hurricane|tropical|marine|winter|chill|cold|beach/i.test(a.event)),out=[];
  if(big.length)out.push(`Heavy surf ${low(wl(T0+big[0]*3600))}${wl(T0+big[0]*3600)===wl(T0+big.at(-1)*3600)?'':' into '+wl(T0+big.at(-1)*3600)}. NOAA has seas peaking near ${Math.round(top*3.28)} ft offshore around ${h1(T0+ti*3600)} ${wl(T0+ti*3600)}.`.replace(/surf (\w)/,(m,c)=>'surf '+c.toUpperCase()));
  if(al.length)out.push(`In effect or coming, from the National Weather Service: ${al.map(a=>`${esc(a.event.toLowerCase())} ${wd(a.from)} ${h1(a.from)} to ${wd(a.to)} ${h1(a.to)}`).join('; ')}.${al.some(a=>/flood/i.test(a.event))?' Heavy rain flushes runoff into the surf, so give river mouths a couple of days after.':''}`);
  $('warn').hidden=!out.length;$('warn').innerHTML=out.map(x=>`<p>${x.replace(/^[^.:]*/,'<b>$&</b>')}</p>`).join('');
}
// ---------- rows ----------
function build(){
  $('sort').textContent=sort==='north'?'sort by best right now':'sort north to south';
  const L=[...spots()];if(sort!=='north')L.sort((a,b)=>F_[b.id][t].score-F_[a.id][t].score);
  rows.forEach(r=>io.unobserve(r.sea.cv));
  $('rows').innerHTML=L.map(s=>`<div class="row" data-id="${s.id}"><div><a class="n" href="#${s.id}">${s.name}</a><span class="rt"></span><span class="hv" hidden>heavy</span></div><canvas class="w" aria-hidden="true"></canvas><div><div class="ft"></div><div class="dt"></div></div><canvas class="s" aria-hidden="true"></canvas></div>`).join('')||'<p>No spots picked. Turn some on under choose spots.</p>';
  rows=L.map((s,k)=>{const el=$('rows').querySelector(`[data-id="${s.id}"]`),r={s,el,sea:new Sea(el.querySelector('.w'),{rows:7,n:84,seed:k+7}),strip:el.querySelector('.s'),rt:el.querySelector('.rt'),hv:el.querySelector('.hv'),ft:el.querySelector('.ft'),dt:el.querySelector('.dt')};r.sea.cv._sea=r.sea;io.observe(r.sea.cv);drag(r.strip,0);return r});
  under();if(playing)aim()}
const heading=()=>$('allh').textContent=`${open?'everywhere else':'every spot'}, ${mine?'your conditions':`${low(wd(T0+t*3600))} ${h1(T0+t*3600)}`}`;
function under(){for(const r of rows)r.el.hidden=r.s===open;heading()}
const io=new IntersectionObserver(e=>e.forEach(x=>{if(x.target._sea)x.target._sea.seen=x.isIntersecting}),{rootMargin:'60px'});
function fit(cv){const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return null;cv.width=r.width*d;cv.height=r.height*d;const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);return{g,W:r.width,H:r.height}}
function drag(cv,padL){let on=false;const go=e=>{const r=cv.getBoundingClientRect();setT(Math.round((e.clientX-r.left-padL)/(r.width-padL)*(N-1)))};cv.style.touchAction='pan-y';cv.addEventListener('pointerdown',e=>{on=true;try{cv.setPointerCapture(e.pointerId)}catch{}go(e)});cv.addEventListener('pointermove',e=>on&&go(e));for(const x of['pointerup','pointercancel'])cv.addEventListener(x,()=>on=false)}
const nights=s=>{const o=[];for(let d=-1;d<9;d++){const a=M.sun(s.lat,s.lon,T0+d*86400),b=M.sun(s.lat,s.lon,T0+(d+1)*86400);o.push(M.INK.dark?a:[a[1],b[0]])}return o};
const midnights=()=>{const o=[];for(let i=0;i<N;i++)if(+hN(T0+i*3600)%24===0)o.push(i);return o};
// the green dots on each strip: this beach's best time, the same one the best button goes to, and the blue daylight hours around it.
// Only ever over good or great. If the best this week is less than that, there is no green
const blue=p=>p.word==='good'||p.word==='great';
function zone(s){const w=pickBest(s),a=F_[s.id];if(w.v<0)return null;const ok=i=>{if(i<0||i>=N||!blue(a[i]))return false;const[u,d]=M.sun(s.lat,s.lon,a[i].at);return a[i].at>=u-1200&&a[i].at<=d+1200},m=[w.i,w.i-1,w.i+1].find(ok);if(m==null)return null;
  let p=m,q=m;while(ok(p-1)&&a[p-1].score>=a[m].score*.85)p--;while(ok(q+1)&&a[q+1].score>=a[m].score*.85)q++;return[p,q]}
function strip(r){const c=fit(r.strip);if(!c)return;const{g,W,H}=c,a=F_[r.s.id],b=H-20,x=i=>i/(N-1)*W,S=(b-2)/10;
  g.fillStyle=M.INK.ink+'0d';for(const [u,d] of nights(r.s)){const A=cl(x((u-T0)/3600),0,W),B=cl(x((d-T0)/3600),0,W);g.fillRect(A,0,B-A,b)}
  const st=3,n=Math.floor(W/st);g.lineWidth=1.7;for(let k=0;k<=n;k++){const i=k/n*(N-1),j=Math.floor(i),f=i-j,p=a[j],q=a[Math.min(N-1,j+1)],h=p.h.ft*(1-f)+q.h.ft*f;g.strokeStyle=M.COLOR[p.word];g.beginPath();g.moveTo(k*st+.8,b);g.lineTo(k*st+.8,b-Math.max(1.5,Math.min(10,h)*S));g.stroke();}
  const z=zone(r.s);if(z){g.fillStyle=M.INK.dark?'#74d08f':'#2f8f55';for(let k=0;k<=n;k++){const j=Math.floor(k/n*(N-1));if(j>=z[0]&&j<=z[1])g.fillRect(k*st,0,2,3)}}
  g.fillStyle=M.INK.soft;g.font='14px Jost,sans-serif';g.textAlign='center';const m=midnights(),e=[0,...m,N-1];for(let k=0;k<e.length-1;k++){const w=x(e[k+1])-x(e[k]);if(w<34)continue;g.fillText(low(wd(T0+(e[k]+1)*3600)),(x(e[k])+x(e[k+1]))/2,H-4)}
  g.strokeStyle=M.INK.ink;g.lineWidth=1.5;g.beginPath();g.moveTo(cl(x(t),1,W-1),0);g.lineTo(cl(x(t),1,W-1),b);g.stroke()}
const blow=(d,c,z=15)=>`<svg width="${z}" height="${z}" viewBox="-10 -10 20 20" style="display:inline-block;vertical-align:-2px" aria-hidden="true"><g transform="rotate(${d})" stroke="${c}" fill="${c}" stroke-width="2"><path d="M0-9V3"/><path d="M0 9L-5 0H5Z" stroke="none"/></g></svg>`;
const state=(a,s)=>({hol:shapeOf(s,a).hol,ft:a.h.ft,T:a.h.T||8,wind:a.w.s,off:a.off,tide:a.td.ft,color:M.COLOR[a.word]});
function paint(){
  dress();
  heading();
  for(const r of rows){if(playing&&!r.sea.seen)continue;const a=H_(r.s),m=a.h.sw[0];r.sea.set(state(a,r.s));r.rt.textContent=a.word;r.rt.style.setProperty('--c',M.COLOR[a.word]);r.rt.style.setProperty('--k',ink(a.word));r.hv.hidden=!a.heavy;
    r.ft.innerHTML=a.h.ft<.5?'flat':`${M.range(a.h.ft)} <small>ft</small>`;r.dt.innerHTML=`${m?`${Math.round(m.p)}s from ${M.card(m.d)}`:'no swell'}<br>${blow(a.w.d,M.INK.soft)} ${M.card(a.w.d)} ${a.w.s}${a.w.g?'–'+a.w.g:''} mph<br>tide ${a.td.ft.toFixed(1)} ft${a.td.up==null?'':a.td.up?' rising':' falling'}`;strip(r)}
  if(!playing&&!$('tt').value&&$('ts').value!==lead().id&&document.activeElement!==$('ts')){$('ts').value=lead().id;ask()}
  if(top)top.paint();else if(flat){flat.set(state(H_(lead()),lead()));$('nm').textContent=lead().name;$('ds').textContent=`${M.range(H_(lead()).h.ft)} ft`}
  if(open)spot();if(still)frame(0)}
// ---------- timelapse: one hour of forecast every HOUR seconds ----------
const HOUR=1.35;
const aheadOf=s=>sec=>{const a=F_[s.id],x=cl(t+(acc+sec)/HOUR,0,N-1),i=Math.floor(x),f=x-i,p=a[i],q=a[Math.min(N-1,i+1)];return{ft:p.h.ft*(1-f)+q.h.ft*f,color:M.COLOR[a[t].word]}};
let slow;
function setPlay(on){playing=on;acc=0;document.documentElement.toggleAttribute('data-roll',on);for(const b of document.querySelectorAll('.pl')){b.setAttribute('aria-label',on?'Pause':'Play');b.title=on?'Pause':'Play';b.classList.toggle('on',on)}if(on&&t>=N-1)t=nowI();
  aim();clearInterval(slow);if(on&&still)slow=setInterval(tickPlay,HOUR*1e3);paint()}
function aim(){for(const r of rows)r.sea.ahead=playing?aheadOf(r.s):null}
function tickPlay(){setT(t>=N-1?nowI():t+1)} // at the end of the week it starts over, until someone stops it
function setT(v){t=cl(v,0,N-1);if(!paint.q){paint.q=1;requestAnimationFrame(()=>{paint.q=0;paint()})}}
// ---------- one spot ----------
function spot(){const s=open,a=H_(s),C=M.COLOR[a.word],b=D.buoys?.['44007'],wf=b?.water!=null?b.water*1.8+32:null,[u,d]=M.sun(s.lat,s.lon,T0+t*3600);
  $('on').textContent=s.name;$('ot').textContent=`${s.town}. ${s.note}`;$('or').textContent=a.word;$('or').style.cssText+=`;--c:${C};--k:${ink(a.word)}`;
  const X=(k,v,n)=>`<div><p>${k}</p><b>${v}</b><p class="soft">${n}</p></div>`;
  $('nums').innerHTML=X('surf',a.h.ft<.5?'flat':M.range(a.h.ft)+' ft',M.body(a.h.ft)+(a.heavy?'. Heavy, experts only':''))+X('wind',`${a.w.s} mph ${M.card(a.w.d)}`,windWord(a.off,a.w.s)+(a.w.g?`, gusts ${a.w.g}`:''))+X('tide',`${a.td.ft.toFixed(1)} ft`,a.td.next?`${a.td.up?'high':'low'} at ${low(hm(a.td.next[0]))}, ${a.td.next[1].toFixed(1)} ft`:'')+X('water',wf?Math.round(wf)+'°':'no reading',wf?M.rubber(wf):'')
   +a.h.sw.slice(0,3).map((p,i)=>X(['main swell','second swell','third swell'][i],`${(p.h*3.28).toFixed(1)} ft, ${Math.round(p.p)}s`,`from ${M.card(p.d)} ${Math.round(p.d)}°, ${p.k>.85?'straight in':p.k>.5?'most of it gets in':p.k>.15?'mostly blocked':'blocked'}`)).join('')+X('light',`${hm(u).slice(0,-3)} to ${hm(d).slice(0,-3)}`,`sunrise to sunset, air ${a.w.f??'?'}°`);
  rose(s,a);
  const R=[['size',a.size,a.h.ft>s.size[2]?`Past the ${s.size[1]} to ${s.size[2]} ft this beach likes`:a.h.ft<s.size[1]?`Under the ${s.size[1]} to ${s.size[2]} ft this beach likes`:`Inside the ${s.size[1]} to ${s.size[2]} ft this beach likes`],['wind',a.wind,`${windWord(a.off,a.w.s)}. Straight offshore here is ${M.card((s.facing+180)%360)}`],['period',a.period,`${a.h.T.toFixed(0)} seconds. ${a.h.T>=10.5?'Real groundswell':a.h.T>=8?'Decent push':'Short and weak'}`],['tide',a.tide,a.tide>.97?'In the good part of the tide':a.td.q>s.tide[1]?'Higher than this beach likes':'Lower than this beach likes']];
  $('why').innerHTML=R.map(([k,v,n])=>`<div style="--c:${C};--w:${Math.round(v*100)}%"><b style="font-weight:500">${k}</b><i role="img" aria-label="${Math.round(v*100)} out of 100"></i><span>${n[0].toUpperCase()+n.slice(1)}.</span></div>`).join('');
  chart(s);days(s);
  const k=tune[s.id]||1;$('tq').textContent=`Surfed it? Tell the model how it did${k===1?'':` (now running ${Math.round(k*100)}% here)`}:`;$('treset').hidden=k===1}
function rose(s,a){const cx=220,cy=200,R=140,P=(d,r)=>[cx+Math.sin(d*Math.PI/180)*r,cy-Math.cos(d*Math.PI/180)*r].map(v=>v.toFixed(1)),arc=(a0,a1,r)=>`M${cx} ${cy}L${P(a0,r)}A${r} ${r} 0 ${(a1-a0+360)%360>180?1:0} 1 ${P(a1,r)}Z`,f=s.facing,C=M.COLOR[a.word];let o='';
  o+=`<path d="${arc(s.open[0],s.open[1],R)}" fill="${M.INK.water}" opacity=".2"/>`;for(let r=28;r<=R;r+=16){const [x1,y1]=P(f-90,r),[x2,y2]=P(f+90,r);o+=`<path d="M${x1} ${y1}A${r} ${r} 0 0 0 ${x2} ${y2}" fill="none" stroke="${M.INK.land}" stroke-opacity="${.16+.3*r/R}"/>`}
  o+=`<path d="M${P(f-90,R+8)}L${P(f+90,R+8)}" stroke="${M.INK.ink}" stroke-width="2"/>`;
  for(const [d,n] of [[0,'N'],[90,'E'],[180,'S'],[270,'W']]){const [x,y]=P(d,R+22);o+=`<text x="${x}" y="${+y+5}" text-anchor="middle">${n}</text>`}
  const mx=Math.max(...a.h.sw.map(p=>p.ft),.1);
  a.h.sw.slice(0,3).reverse().forEach(p=>{const w=2+8*p.ft/mx,[x1,y1]=P(p.d,R+2),[x2,y2]=P(p.d,34);o+=`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${C}" stroke-width="${w.toFixed(1)}" opacity="${(.35+.65*p.k).toFixed(2)}"/><path d="M${P(p.d,16)}L${P(p.d-22,40)}L${P(p.d+22,40)}Z" fill="${C}"/>`});
  if(a.w.s>0){const [x1,y1]=P(a.w.d,R-4),[x2,y2]=P(a.w.d,58);o+=`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${M.INK.ink}" stroke-width="1.8" stroke-dasharray="7 5"/><path d="M${P(a.w.d,46)}L${P(a.w.d-7,63)}L${P(a.w.d+7,63)}Z" fill="${M.INK.ink}"/>`}
  o+=`<path d="M14 398h26" stroke="${C}" stroke-width="7"/><text x="48" y="403">swell</text><path d="M112 398h28" stroke="${M.INK.ink}" stroke-width="1.8" stroke-dasharray="7 5"/><text x="148" y="403">wind</text><rect x="206" y="391" width="26" height="14" fill="${M.INK.water}" opacity=".3"/><text x="240" y="403">ocean this beach can see</text>`;$('rose').innerHTML=o}
function chart(s){const c=fit($('chart'));if(!c)return;const{g,W,H}=c,a=F_[s.id],L=34,x=i=>L+i/(N-1)*(W-L),b=H-132,mx=Math.max(6,...a.map(p=>p.h.ft))*1.12,y=v=>b-v/mx*(b-26),tb=H-14,th=48;
  g.font='14px Jost,sans-serif';g.fillStyle=M.INK.ink+'0d';for(const[u,d]of nights(s)){const A=cl(x((u-T0)/3600),L,W),B=cl(x((d-T0)/3600),L,W);g.fillRect(A,20,B-A,H-34)}
  g.fillStyle=M.INK.soft;g.textAlign='right';const stp=mx>12?5:2;for(let v=stp;v<mx;v+=stp){g.fillText(v,L-9,y(v)+5);g.strokeStyle=M.INK.ink+'18';g.beginPath();g.moveTo(L,y(v));g.lineTo(W,y(v));g.stroke()}g.fillText('ft',L-9,b+4);
  const m=[0,...midnights(),N-1];g.textAlign='center';for(let k=0;k<m.length-1;k++){const A=x(m[k]),B=x(m[k+1]);if(B-A>30)g.fillText(low(wd(T0+(m[k]+1)*3600)),(A+B)/2,14)}
  const st=4,n=Math.floor((W-L)/st);g.lineWidth=2.3;for(let k=0;k<=n;k++){const i=k/n*(N-1),j=Math.floor(i),f=i-j,p=a[j],q=a[Math.min(N-1,j+1)];g.strokeStyle=M.COLOR[p.word];g.beginPath();g.moveTo(L+k*st+1,b);g.lineTo(L+k*st+1,y(Math.max(.12,p.h.ft*(1-f)+q.h.ft*f)));g.stroke();if(p.heavy){g.fillStyle=M.INK.pink;g.fillRect(L+k*st,20,3,3)}}
  const every=W<640?12:W<1000?6:4;for(let i=every/2;i<N-2;i+=every){const p=a[i|0],X=x(i|0),Y=b+22,r=p.w.d*Math.PI/180,l=8;g.save();g.translate(X,Y);g.rotate(r);g.strokeStyle=g.fillStyle=M.INK.soft;g.lineWidth=1.5;g.beginPath();g.moveTo(0,-l);g.lineTo(0,l-3);g.stroke();g.beginPath();g.moveTo(0,l);g.lineTo(-3.6,l-7);g.lineTo(3.6,l-7);g.fill();g.restore();g.fillStyle=M.INK.ink;g.fillText(p.w.s,X,b+48)}
  g.beginPath();for(let i=0;i<N;i+=.5){const f=tideAt(T0+i*3600).ft,Y=tb-(f+2)/14*th;g[i?'lineTo':'moveTo'](x(i),Y)}g.strokeStyle=M.INK.tide;g.lineWidth=1.6;g.stroke();
  g.fillStyle=M.INK.soft;g.textAlign='left';if(W>640)for(const p of D.tides){const i=(p[0]-T0)/3600;if(p[2]==='H'&&i>2&&i<N-4){g.textAlign='center';g.fillText(h1(p[0]),x(i),tb-(p[1]+2)/14*th-5)}}
  g.textAlign='right';g.fillText('mph',L-5,b+48);g.fillText('tide',L-5,tb-18);
  g.strokeStyle=M.INK.ink;g.lineWidth=1.5;g.beginPath();g.moveTo(x(t),20);g.lineTo(x(t),H-14);g.stroke()}
function days(s){const m=[0,...midnights(),N],a=F_[s.id];let o='';for(let k=0;k<m.length-1;k++){let w=pickBest(s,undefined,Math.max(m[k],nowI()),m[k+1]);if(w.v<0)w=pickBest(s,undefined,m[k],m[k+1],true);const b=w.v<0?null:w.i;if(b===null)continue;const p=a[b];o+=`<button data-i="${b}"><small>${low(wd(p.at))}</small><b>${M.range(p.h.ft)}</b><small><span class="rt" style="--c:${M.COLOR[p.word]};--k:${ink(p.word)};margin:0 0 3px">${p.word}</span> best near ${h1(p.at)}</small></button>`}$('days').innerHTML=o}
// ---------- buoy ----------
function buoy(){const b=D.buoys?.['44007'];if(!b?.hist?.length){$('buoy').hidden=true;return}
  const ratio=nudge,j=D.buoys['44098'];$('bt').textContent=`Buoy 44007 measured ${(b.h*3.28).toFixed(1)} ft at ${b.p} seconds at ${low(hm(b.t))} ${wl(b.t)}. ${Math.abs(ratio-1)<.06?'The model agrees, so nothing is adjusted.':`The model is running ${ratio>1?'small':'big'}, so the next day is nudged ${ratio>1?'up':'down'} ${Math.round(Math.abs(ratio-1)*100)}%.`}`;
  $('bn').textContent=`Water ${b.water!=null?Math.round(b.water*1.8+32)+'°':'not reported'}.`+(j?.h?` Farther out at Jeffreys Ledge: ${(j.h*3.28).toFixed(1)} ft at ${j.p} seconds.`:'');
  const c=fit($('bc'));if(!c)return;const{g,W,H}=c,w=D.waves.north,t0=b.hist[0][0],t1=b.t+48*3600,L=30,B=H-26,md=w.hs.map((h,i)=>[w.t0+i*w.step,h]).filter(p=>p[0]>=t0-w.step&&p[0]<=t1),mx=Math.max(1,...b.hist.map(p=>p[1]),...md.map(p=>p[1]))*3.28*1.15,x=v=>L+(v-t0)/(t1-t0)*(W-L),y=h=>B-h*3.28/mx*(B-24);
  g.font='14px Jost,sans-serif';g.fillStyle=M.INK.soft;g.textAlign='right';const s=mx>12?4:2;for(let v=s;v<mx;v+=s){g.fillText(v,L-8,y(v/3.28)+5);g.strokeStyle=M.INK.ink+'18';g.beginPath();g.moveTo(L,y(v/3.28));g.lineTo(W,y(v/3.28));g.stroke()}g.fillText('ft',L-8,B+4);
  g.textAlign='center';for(let d=Math.ceil(t0/3600)*3600;d<t1;d+=3600)if(+hN(d)===12)g.fillText(low(wd(d)),x(d),H-5);
  const Y=h=>y(Math.max(0,h));g.lineWidth=1.8;g.strokeStyle=M.INK.water;for(let k=x(t0);k<x(b.t);k+=4){const tt=t0+(k-L)/(W-L)*(t1-t0);let p=b.hist[0];for(const q of b.hist)if(q[0]<=tt)p=q;g.beginPath();g.moveTo(k,B);g.lineTo(k,Y(p[1]));g.stroke()}
  g.strokeStyle=M.INK.land;g.lineWidth=2.4;g.beginPath();md.forEach((p,i)=>g[i?'lineTo':'moveTo'](Math.max(L,x(p[0])),y(p[1])));g.stroke();
  g.fillStyle=M.INK.land;g.textAlign='right';g.fillText('NOAA forecast',W-4-Math.min(120,W*.2),y(md.at(-1)[1])+4);g.fillStyle=M.INK.deep;g.textAlign='left';g.fillText('buoy, measured',L+6,16)}
// ---------- run ----------
function ready(d){D=d;const w=D.wind.north;T0=w.t0;N=Math.min(...Object.values(D.wind).map(z=>z.s.length),Math.floor((Math.min(...Object.values(D.waves).map(z=>z.t0+(z.hs.length-1)*z.step))-T0)/3600)+1);
  while(N>24&&Object.values(D.wind).some(z=>z.s[N-1]==null))N--;
  const b=D.buoys?.['44007'];nudge=1;obsT=b?.t||0;if(b?.hist?.length&&Date.now()/1e3-b.t<10*3600){const z=D.waves.north;let o=0,m=0;for(const[tt,h]of b.hist.filter(q=>b.t-q[0]<6*3600)){const x=(tt-z.t0)/z.step,i=Math.floor(x);if(i<0||i>=z.hs.length-1)continue;o+=h;m+=z.hs[i]*(1-x+i)+z.hs[i+1]*(x-i)}if(m)nudge=cl(o/m,.75,1.3)}
  t=nowI();calc();
  const age=(Date.now()/1e3-D.at.waves)/3600;$('fresh').textContent=`NOAA data from ${low(wd(D.at.waves))} ${h1(D.at.waves)}${age>14?', getting old':''}`;
  $('sub').innerHTML=best2();picks();places();if(top)top.build();build();warn();buoy();route()}
function picks(){$('pick').innerHTML=SPOTS.map(s=>`<label><input type="checkbox" id="p-${s.id}" value="${s.id}" ${hidden.includes(s.id)?'':'checked'}>${s.name}</label>`).join('')}
function route(){const s=SPOTS.find(x=>'#'+x.id===location.hash)||null,ch=s!==open;open=s;if(s)choose(s);$('one').hidden=!s;under();if(playing)aim();$('buoy').hidden=!D.buoys?.['44007']?.hist?.length;rows.forEach(r=>r.sea.size());paint();if(ch)scrollTo(0,0)}
const key=()=>{$('key').innerHTML='<b>rating</b>'+Object.entries(M.COLOR).map(([k,c])=>`<span style="--c:${c}">${k}</span>`).join('')+`<span style="--c:${M.INK.dark?'#74d08f':'#2f8f55'}" class="hk">best</span>`;};
// light, dark, or dynamic: dark whenever it is dark out at the hour on screen
const MODES=['light','dark','auto'];let mode=store.get('mode','auto'),dark=null;if(!MODES.includes(mode))mode='auto';
const FACE={light:'<circle cx="13" cy="10" r="3.6"/><path d="M13 2.200V4M13 16V17.800M5.200 10H7M19 10H20.800M7.500 4.500L8.800 5.800M17.200 14.200L18.500 15.500M7.500 15.500L8.800 14.200M17.200 5.800L18.500 4.500"/>',dark:'<path d="M14.500 2.600A7.600 7.600 0 1 0 20.600 13.200 8 8 0 0 1 14.500 2.600Z"/>',auto:'<circle cx="13" cy="10" r="7"/><path d="M13 3A7 7 0 0 1 13 17Z" style="fill:var(--ink)"/>'},SAY={light:'Light',dark:'Dark',auto:'Dynamic, follows the sun'};
function night(){if(mode!=='auto')return mode==='dark';if(!D)return document.documentElement.hasAttribute('data-dark');const s=lead(),at=t===nowI()&&!mine?Date.now()/1e3:T0+t*3600,[u,d]=M.sun(s.lat,s.lon,at);return at<u-1800||at>d+1800}
// in a timelapse the sun comes up and goes down too. data-roll slows the change to about two hours of forecast, so it drifts like dawn instead of flashing
function dress(){const n=night();if(n===dark)return;dark=n;M.theme(dark);paper(M.INK.bg,M.INK.ink);document.documentElement.toggleAttribute('data-dark',dark);key();if(D)buoy()}
const face=()=>{$('dark').innerHTML=`<svg viewBox="0 0 26 20">${FACE[mode]}</svg>`;$('dark').title=SAY[mode];$('dark').setAttribute('aria-label',`Theme: ${SAY[mode]}`)};
face();dress();$('dark').onclick=()=>{mode=MODES[(MODES.indexOf(mode)+1)%3];store.set('mode',mode);face();if(D)paint();else dress()};setInterval(()=>D&&mode==='auto'&&paint(),6e4);
$('back').onclick=()=>{location.hash='top'};
$('sort').onclick=()=>{sort=sort==='north'?'best':'north';store.set('sort',sort);build();paint()};
$('choose').onclick=()=>{const h=$('pick').hidden=!$('pick').hidden;$('choose').setAttribute('aria-expanded',!h)};
$('pick').onchange=()=>{hidden=[...$('pick').querySelectorAll('input')].filter(i=>!i.checked).map(i=>i.value);store.set('hidden',hidden);calc();$('sub').innerHTML=best2();if(top)top.build();build();warn();paint()};
$('days').onclick=e=>{const b=e.target.closest('[data-i]');if(b)setT(+b.dataset.i)};
document.querySelector('.tune').onclick=e=>{const k=e.target.dataset?.k;if(!k&&e.target.id!=='treset')return;if(k)tune[open.id]=cl((tune[open.id]||1)*+k,.5,1.8);else delete tune[open.id];store.set('tune',tune);calc();$('sub').innerHTML=best2();build();warn();paint();if(k==='1')$('tq').textContent='Good, leaving it alone:'};
// ---------- how close is it? An email to Wil: what someone saw, next to everything the model used for that hour ----------
// One "name: value" per line, so it reads easily and a script can pull it apart. MODEL.md explains every line. Change the version if the lines change
const say=$('tell'),REPORT=2;
const places=()=>{const k=$('ts').value||lead().id;$('ts').innerHTML=SPOTS.map(s=>`<option value="${s.id}">${s.name}</option>`).join('');$('ts').value=k;ask()};
function report(s,note){const now=Date.now()/1e3,i=nowI(),a=F_[s.id][i],z=shapeOf(s,a),n=(v,d=1)=>v==null||!isFinite(v)?'none':(+v).toFixed(d),ago=x=>x?Math.round((now-x)/60)+' min old':'none',wind=w=>`${w.s} gust ${w.g??'none'} from ${w.d}`,back=h=>i>=h?wind(F_[s.id][i-h].w):'none',[u,d]=M.sun(s.lat,s.lon,now);
  const buoy=k=>{const b=D.buoys?.[k];return b?`${n(b.h*3.28)} ft ${b.p??'none'}s from ${b.d??'none'}, water ${b.water==null?'none':n(b.water*1.8+32,0)}, ${ago(b.t)}`:'none'};
  return [...(note?[`they saw: ${note}`,'']:[]),`lines report: ${REPORT}`,`beach: ${s.id}`,`time: ${new Date(now*1e3).toISOString().slice(0,16)}Z`,`local: ${low(wd(now))} ${low(hm(now))}`,
   `rating: ${a.word}`,`score: ${n(a.score)}`,`parts: size ${n(a.size,2)}, wind ${n(a.wind,2)}, period ${n(a.period,2)}, tide ${n(a.tide,2)}`,`surf ft: ${n(a.h.ft,2)}`,`shown as: ${M.range(a.h.ft)} ft`,`period: ${n(a.h.T)}`,`offshore seas ft: ${n(a.hs*3.28)}`,
   ...a.h.sw.slice(0,4).map((p,k)=>`swell ${k+1}: ${n(p.h*3.28)} ft ${n(p.p)}s from ${Math.round(p.d)}, reaches ${n(p.k,2)}, makes ${n(p.ft,2)} ft`),
   `wind: ${wind(a.w)}`,`offshore: ${n(a.off,2)}`,`wind 3h ago: ${back(3)}`,`wind 6h ago: ${back(6)}`,`air: ${a.w.f??'none'}, cloud ${a.w.c??'none'}`,
   `tide: ${n(a.td.ft)} ft ${a.td.up?'rising':'falling'}, ${n(a.td.q,2)} of range`,`shape: hollow ${n(z.hol,2)}, closing ${n(z.shut,2)}, mess ${n(z.dirt,2)}, iribarren ${n(z.xi,2)}`,
   `buoy 44007: ${buoy('44007')}`,`buoy 44098: ${buoy('44098')}`,`buoy nudge: ${n(nudge,3)}`,`own setting: ${n(tune[s.id]||1,2)}`,`our changes: height x${n(fx(s).h,3)}, rating ${n(fx(s).s)}, hollow ${n(fx(s).b,2)}, mush ${n(fx(s).m,2)}, closeouts ${n(fx(s).c,2)}, shoulders ${n(fx(s).p,2)}`,`light: ${now>u&&now<d?'day':'dark'}`,`forecast: waves ${ago(D.at?.waves)}, wind ${ago(D.at?.wind)}`].join('\n')}
// One line to fill in. Tapping a word just writes it into the line, so what gets sent is always what they can see
const TAPS=[['spot on',0],['smaller',1],['bigger',1],['cleaner',2],['messier',2]],SPOT=/^\W*spot on\W*$/i;
const there=()=>SPOTS.find(x=>x.id===$('ts').value),tell=x=>{$('td').textContent=x;$('tw').hidden=!!x};
$('tw').innerHTML=TAPS.map(([w])=>`<button type="button" class="q">${w}</button>`).join('');
const words=()=>$('tt').value.split(',').map(x=>x.trim()).filter(Boolean);
function ask(){const s=there();if(!s||!D)return;const own=!!(saw[s.id]&&my_[s.id]);$('tq1').hidden=own;$('tq2').hidden=!own;const L=words();for(const b of $('tw').children)b.setAttribute('aria-pressed',L.includes(b.textContent))}
$('tw').onclick=e=>{const w=e.target.closest('button')?.textContent;if(!w)return;const k=TAPS.find(x=>x[0]===w)[1],L=words(),had=L.includes(w),out=L.filter(x=>{const t=TAPS.find(y=>y[0]===x);return!t||(k&&t[1]&&t[1]!==k)});$('tt').value=(had?out:[...out,w]).join(', ');ask()};
$('tt').oninput=()=>{tell('');ask()};$('tz').onclick=()=>{delete saw[there().id];store.set('saw',saw);again();ask()};
$('ts').onchange=()=>{tell('');ask()};
const again=()=>{calc();$('sub').innerHTML=best2();build();warn();paint();if(top?.paint)top.paint()};
say.onsubmit=async e=>{e.preventDefault();const s=there(),note=$('tt').value.trim(),b=$('tb'),right=SPOT.test(note);
  if(!note){$('tt').focus();return}b.disabled=true;
  const i=nowI(),a=F_[s.id][i],z=shapeOf(s,a);
  try{const r=await fetch(API+'report',{method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout?.(12000),body:JSON.stringify({beach:s.id,note,site:$('tx').value,ft:a.h.ft,score:a.score,own:tune[s.id]||1,model:MODEL,shape:{b:cl(z.hol,0,1),m:cl(z.dirt,0,1),c:cl(z.shut,0,1)},facts:report(s,'')})});
    if(r.status===429)tell('That’s plenty for now. Try again in an hour.');else if(!r.ok)throw 0;else{const y=(await r.json().catch(()=>({}))).saw;$('tt').value='';
      if(y&&(y.ft!=null||y.sc!=null||Object.keys(y.d||{}).length)&&!right){tell('');saw[s.id]={t:T0+i*3600,ft:y.ft,sc:y.sc,cap:y.cap,d:y.d||{}};store.set('saw',saw);
        if(mine)$('mode').querySelector('[data-m=cast]').click();if(open&&open!==s)location.hash=s.id;else choose(s);setPlay(false);t=nowI();again();ask();scrollTo({top:0,behavior:still?'auto':'smooth'})}
      else{ask();tell(right?'Good to know, thank you.':'Got it, thank you.')}}}
  catch{const q=x=>encodeURIComponent(x).replace(/%(2C|3A|2F|3B|40)/g,decodeURIComponent),now=Date.now()/1e3; // no service: their own email app does the job
    location.href=`mailto:hello@wilmasterson.com?subject=${q(`lines report: ${s.name}, ${low(wd(now))} ${low(hm(now)).replace(' ','')}`)}&body=${q(report(s,note))}`;tell('Your email should be open and filled in. Just hit send.')}b.disabled=false};
drag($('chart'),34);addEventListener('hashchange',()=>D&&route());
// a beach named in the best bet opens at that hour, not at now
$('sub').addEventListener('click',e=>{const l=e.target.closest('[data-at]');if(!l||!D)return;const i=+l.dataset.at;if(top?.at)top.at(i);else setT(i);if(l.getAttribute('href')===location.hash)scrollTo(0,0)});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{flat?.size();rows.forEach(r=>r.sea.size());if(D){buoy();paint()}},120)});
addEventListener('claude:export',e=>D&&e.detail.setRows('#rows',SPOTS.map(s=>{const a=H_(s);return{spot:s.name,time:wd(a.at)+' '+h1(a.at),surf:M.range(a.h.ft)+' ft',rating:a.word,wind:`${a.w.s} mph ${M.card(a.w.d)}`}})));
let last=0,vis=true;new IntersectionObserver(e=>vis=e.at(-1).isIntersecting).observe($('stage'));
function frame(n){const dt=still?9:Math.min(.05,(n-last)/1e3||.016);last=n;if(D){if(playing){acc+=dt;if(acc>HOUR){acc-=HOUR;tickPlay()}}const T=still?1:n/1e3;if(vis&&flat?.cur){flat.step(dt);flat.draw(T)}for(const r of rows)if(r.s!==open&&r.sea.seen&&r.sea.cur){r.sea.step(dt);r.sea.draw(T)}}if(!still)requestAnimationFrame(frame)}
const learned=fetch(API+'tuning',{signal:AbortSignal.timeout?.(2500)}).then(r=>r.ok?r.json():null).catch(()=>null),data=await(await fetch('data.json')).json();{const x=(await learned)?.beaches||{};for(const s of SPOTS){const v=x[s.id];if(v){fix[s.id]={h:cl(+v.h||1,.6,1.6),s:cl(+v.s||0,-20,20)};for(const k of 'bmcp')fix[s.id][k]=cl(+v[k]||0,-1,1)}}}await document.fonts?.load('16px Jost').catch(()=>{});
top=stage({spots:()=>{const l=spots();return open&&!l.includes(open)?[...l,open]:l.length?l:[SPOTS[0]]},spot:lead,hour:H_,week:s=>F_[s.id],N:()=>N,T0:()=>T0,t:()=>t,setT,nowI,best:bestAt,pick:id=>{choose(SPOTS.find(s=>s.id===id));if(open)location.hash=id;else paint()},play:setPlay,playing:()=>playing,part:()=>playing?cl(acc/HOUR,0,1):0,mine:()=>mine,yours:(s,i)=>{const m=my_[s.id];return!!m&&Math.abs(T0+i*3600-m.t)<HOLD},setMine:m=>{mine=m;paint()},wind:windWord,source:()=>{const b=D.buoys?.['44007'];return `NOAA${b?.t?` buoy ${hm(b.t)}`:''}${D.at?.waves?`${b?.t?', ':' '}forecast ${hm(D.at.waves)}`:''}`},sky:(s,real)=>{const at=real?Date.now()/1e3:T0+t*3600,w=windAt(s.zone,at);return skyAt(at,M.sun(s.lat,s.lon,at),w.c,M.INK.dark)},wd:x=>low(wd(x)),h1,hN});
// no 3D on this machine: the flat drawing takes its place
if(!top){$('stage').classList.add('flat');flat=new Sea($('gl2'),{rows:24,n:180,big:true,seed:3})}
ready(data);frame(0);
// On its own website the page refreshes itself; inside Claude outside calls are blocked, so it keeps the saved pull.
async function refresh(){if(Date.now()/1e3-Math.min(...['waves','wind','tides','alerts'].map(k=>D.at[k]||0))<3000)return;const d=await pull(D).catch(()=>null);if(d){const at=T0+t*3600,wasNow=t===nowI();ready(d);if(!wasNow)setT(Math.round((at-T0)/3600))}}
if(!/claude/.test(location.hostname)){refresh();setInterval(refresh,6e5);document.addEventListener('visibilitychange',()=>document.hidden||refresh())}
