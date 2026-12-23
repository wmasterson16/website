import {SPOTS,FEED} from './spots.js?v=3';
import * as M from './surf.js?v=2';
import {Sea,rgb,mix,css} from './sea.js?v=2';
import {pull} from './feed.js?v=3';
const $=i=>document.getElementById(i),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('lines-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('lines-'+k,JSON.stringify(v))}catch{}}};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,TZ='America/New_York';
const F=o=>{const f=new Intl.DateTimeFormat('en-US',{timeZone:TZ,...o});return t=>f.format(t*1e3)};
const wd=F({weekday:'short'}),wl=F({weekday:'long'}),hr=F({hour:'numeric'}),hm=F({hour:'numeric',minute:'2-digit'}),hN=F({hour:'numeric',hourCycle:'h23'}),low=s=>s.toLowerCase();
const h1=t=>low(hr(t)).replace(' ',''),ink=w=>['good','fair','flat'].includes(w)?'#2a1710':'#fff';
let D,T0,N,t=0,easy=null,best=null,open=null,F_={},hidden=store.get('hidden',[]),tune=store.get('tune',{}),sort=store.get('sort','north'),playing=false,acc=0,nudge=1,obsT=0;
const spots=()=>SPOTS.filter(s=>!hidden.includes(s.id));
// ---------- one spot, one hour ----------
function parts(zone,at){const w=D.waves[zone],x=(at-w.t0)/w.step,n=w.hs.length-1,i=cl(Math.floor(x),0,n-1),f=cl(x-i,0,1);
  const b=at<obsT?nudge:1+(nudge-1)*Math.max(0,1-(at-obsT)/86400),P=k=>w.parts.map(a=>({h:(a[0][k]||0)*b,p:a[1][k],d:a[2][k]})).filter(p=>p.h>0);
  return {A:P(i),B:P(i+1),f,near:P(f<.5?i:i+1),hs:(w.hs[i]*(1-f)+w.hs[i+1]*f)}}
function windAt(z,at){const w=D.wind[z],i=cl(Math.round((at-w.t0)/3600),0,w.s.length-1),v=k=>{for(let j=0;j<4;j++){if(w[k][i-j]!=null)return w[k][i-j]}return null};return{s:v('s')??0,g:w.g[i],d:v('d')??0,f:v('f')}}
function tideAt(at){const L=D.tides,i=L.findIndex(x=>x[0]>at);if(i<1)return{ft:5,q:.5,next:null};const a=L[i-1],b=L[i],p=(1-Math.cos(Math.PI*(at-a[0])/(b[0]-a[0])))/2,ft=a[1]+(b[1]-a[1])*p;return{ft,q:cl((ft+.5)/10.5,0,1),next:b,up:b[2]==='H'}}
function calc(){for(const s of SPOTS){const k=tune[s.id]||1;F_[s.id]=Array.from({length:N},(_,i)=>{const at=T0+i*3600,q=parts(s.zone,at),a=M.surf(s,q.A,k),b=M.surf(s,q.B,k),h={ft:a.ft*(1-q.f)+b.ft*q.f,T:a.T*(1-q.f)+b.T*q.f,sw:M.surf(s,q.near,k).sw},w=windAt(s.zone,at),td=tideAt(at);return{at,h,w,td,hs:q.hs,...M.rate(s,h,w,td.q)}})}
  // the pick skips official surf warnings and hours that are heavy at that spot
  const no=Array.from({length:N},(_,i)=>{const at=T0+i*3600;return(D.alerts||[]).some(a=>/surf|rip|hurricane|tropical/i.test(a.event)&&at>=a.from&&at<=a.to)});easy=null;
  best=null;for(const s of spots()){const a=F_[s.id];for(let i=nowI();i<N-2;i++){if(no[i]||no[i+2]||a[i].heavy||a[i+2].heavy)continue;const [u,d]=M.sun(s.lat,s.lon,a[i].at);if(a[i].at<u-1200||a[i+2].at>d+1200)continue;const v=(a[i].score+a[i+1].score+a[i+2].score)/3*(1-.12*(i/N));if(!best||v>best.v)best={v,s,i:i+1};if(a[i].h.ft<4.5&&(!easy||v>easy.v))easy={v,s,i:i+1}}}}
const nowI=()=>cl(Math.round((Date.now()/1e3-T0)/3600),0,N-1);
const part=at=>{const h=+hN(at);return h<11?'morning':h<14?'midday':h<17?'afternoon':'evening'};
const dayWord=at=>{const d=F({dateStyle:'short'}),n=Date.now()/1e3;return d(at)===d(n)?'today':d(at)===d(n+86400)?'tomorrow':low(wl(at))};
const windWord=(o,s)=>s<4?'barely any wind':(s>24?'strong ':s<9?'light ':'')+(o>.6?'offshore':o<-.6?'onshore':o>.2?'side-offshore':o<-.2?'side-onshore':'side-shore')+' wind';
// ---------- top ----------
const hero=new Sea($('sea'),{rows:innerWidth<700?17:24,n:innerWidth<700?110:190,big:true,seed:3});let rows=[];
function head(){
  const s=open||best?.s;if(!s)return;
  if(open||playing||t!==nowI()){$('h1').textContent=s.name;const a=F_[s.id][t];$('sub').textContent=`${M.range(a.h.ft)}${a.h.ft<.5?'':' ft'}, ${M.body(a.h.ft)}, ${windWord(a.off,a.w.s)}.`;$('jump').hidden=true;return}
  const b=F_[best.s.id][best.i],n=F_[best.s.id][nowI()],same=best.i-nowI()<3;
  $('h1').textContent=best.v<25?'nothing worth it this week.':`${best.s.name}, ${dayWord(b.at)}${same?', now':' '+part(b.at)}.`;
  $('sub').textContent=best.v<25?'No daylight hours rate above poor at your spots. Check back as the forecast moves.':`Best bet of the next seven days: ${M.range(b.h.ft)} ft at ${Math.round(b.h.T)} seconds with ${windWord(b.off,b.w.s)}.${b.h.ft>5.5&&easy?` That’s solid, experienced-surfer size. Mellower: ${easy.s.name}, ${dayWord(T0+easy.i*3600)} ${part(T0+easy.i*3600)}, ${M.range(F_[easy.s.id][easy.i].h.ft)} ft.`:''}${same?'':` Right now it’s ${n.h.ft<.5?'flat':M.range(n.h.ft)+' ft'} there.`}`;
  $('jump').hidden=best.v<25||same;$('jump').textContent=`show me ${low(wd(b.at))} ${h1(b.at)}`;
}
function warn(){
  const n=nowI();let top=0,ti=0;for(let i=n;i<N;i++){const h=Math.max(...Object.keys(D.waves).map(z=>parts(z,T0+i*3600).hs));if(h>top){top=h;ti=i}}
  const big=[];for(let i=n;i<N;i++)if(spots().some(s=>F_[s.id][i].heavy))big.push(i);
  const now=Date.now()/1e3,al=(D.alerts||[]).filter(a=>a.to>now&&/surf|rip|flood|wind|gale|storm|hurricane|tropical|marine|winter|chill|cold|beach/i.test(a.event)),out=[];
  if(big.length)out.push(`Heavy surf ${low(wl(T0+big[0]*3600))}${wl(T0+big[0]*3600)===wl(T0+big.at(-1)*3600)?'':' into '+wl(T0+big.at(-1)*3600)}. NOAA has seas peaking near ${Math.round(top*3.28)} ft offshore around ${h1(T0+ti*3600)} ${wl(T0+ti*3600)}. Clean or not, that’s for people who already surf this size. Everyone else, watch from well back of the rocks.`.replace(/surf (\w)/,(m,c)=>'surf '+c.toUpperCase()));
  if(al.length)out.push(`In effect or coming, from the National Weather Service: ${al.map(a=>`${esc(a.event.toLowerCase())} ${wd(a.from)} ${h1(a.from)} to ${wd(a.to)} ${h1(a.to)}`).join('; ')}.${al.some(a=>/flood/i.test(a.event))?' Heavy rain flushes runoff into the surf, so give river mouths a couple of days after.':''}`);
  $('warn').hidden=!out.length;$('warn').innerHTML=out.map(x=>`<p>${x}</p>`).join('');
}
// ---------- rows ----------
function build(){
  $('sort').textContent=sort==='north'?'sort by best right now':'sort north to south';
  const L=[...spots()];if(sort!=='north')L.sort((a,b)=>F_[b.id][t].score-F_[a.id][t].score);
  rows.forEach(r=>io.unobserve(r.sea.cv));
  $('rows').innerHTML=L.map(s=>`<div class="row" data-id="${s.id}"><div><a class="n" href="#${s.id}">${s.name}</a><span class="rt"></span><span class="hv" hidden>heavy</span></div><canvas class="w" aria-hidden="true"></canvas><div><div class="ft"></div><div class="dt"></div></div><canvas class="s" aria-hidden="true"></canvas></div>`).join('')||'<p>No spots picked. Turn some on under choose spots.</p>';
  rows=L.map((s,k)=>{const el=$('rows').querySelector(`[data-id="${s.id}"]`),r={s,el,sea:new Sea(el.querySelector('.w'),{rows:7,n:84,seed:k+7}),strip:el.querySelector('.s'),rt:el.querySelector('.rt'),hv:el.querySelector('.hv'),ft:el.querySelector('.ft'),dt:el.querySelector('.dt')};r.sea.cv._sea=r.sea;io.observe(r.sea.cv);drag(r.strip,0);return r});
  under();if(playing)aim()}
function under(){for(const r of rows)r.el.hidden=r.s===open;$('allh').textContent=open?'everywhere else':'every spot, same moment';$('hop').innerHTML=[...SPOTS].filter(s=>s===open||!hidden.includes(s.id)).map(s=>`<a href="#${s.id}"${s===open?' aria-current="page"':''}>${s.name}</a>`).join('')}
const io=new IntersectionObserver(e=>e.forEach(x=>{if(x.target._sea)x.target._sea.seen=x.isIntersecting}),{rootMargin:'60px'});
function fit(cv){const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return null;cv.width=r.width*d;cv.height=r.height*d;const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);return{g,W:r.width,H:r.height}}
function drag(cv,padL){let on=false;const go=e=>{const r=cv.getBoundingClientRect();setT(Math.round((e.clientX-r.left-padL)/(r.width-padL)*(N-1)))};cv.style.touchAction='pan-y';cv.addEventListener('pointerdown',e=>{on=true;try{cv.setPointerCapture(e.pointerId)}catch{}go(e)});cv.addEventListener('pointermove',e=>on&&go(e));for(const x of['pointerup','pointercancel'])cv.addEventListener(x,()=>on=false)}
const nights=s=>{const o=[];for(let d=-1;d<9;d++){const a=M.sun(s.lat,s.lon,T0+d*86400),b=M.sun(s.lat,s.lon,T0+(d+1)*86400);o.push([a[1],b[0]])}return o};
const midnights=()=>{const o=[];for(let i=0;i<N;i++)if(+hN(T0+i*3600)%24===0)o.push(i);return o};
function strip(r){const c=fit(r.strip);if(!c)return;const{g,W,H}=c,a=F_[r.s.id],b=H-20,x=i=>i/(N-1)*W,S=(b-2)/10;
  g.fillStyle='#3b22190d';for(const [u,d] of nights(r.s)){const A=cl(x((u-T0)/3600),0,W),B=cl(x((d-T0)/3600),0,W);g.fillRect(A,0,B-A,b)}
  const st=3,n=Math.floor(W/st);g.lineWidth=1.7;for(let k=0;k<=n;k++){const i=k/n*(N-1),j=Math.floor(i),f=i-j,p=a[j],q=a[Math.min(N-1,j+1)],h=p.h.ft*(1-f)+q.h.ft*f;g.strokeStyle=M.COLOR[p.word];g.beginPath();g.moveTo(k*st+.8,b);g.lineTo(k*st+.8,b-Math.max(1.5,Math.min(10,h)*S));g.stroke();if(p.heavy){g.fillStyle='#b8305a';g.fillRect(k*st,0,2,2.5)}}
  g.fillStyle='#75564a';g.font='14px Jost,sans-serif';g.textAlign='center';const m=midnights(),e=[0,...m,N-1];for(let k=0;k<e.length-1;k++){const w=x(e[k+1])-x(e[k]);if(w<34)continue;let hi=0;for(let i=e[k];i<e[k+1];i++)hi=Math.max(hi,a[i].h.ft);g.fillText(M.range(hi),(x(e[k])+x(e[k+1]))/2,H-4)}
  g.strokeStyle='#3b2219';g.lineWidth=1.5;g.beginPath();g.moveTo(cl(x(t),1,W-1),0);g.lineTo(cl(x(t),1,W-1),b);g.stroke()}
const blow=(d,c,z=15)=>`<svg width="${z}" height="${z}" viewBox="-10 -10 20 20" style="display:inline-block;vertical-align:-2px" aria-hidden="true"><g transform="rotate(${d})" stroke="${c}" fill="${c}" stroke-width="2"><path d="M0-9V3"/><path d="M0 9L-5 0H5Z" stroke="none"/></g></svg>`;
// wind on the same scale as the ratings: onshore poor, side-shore fair, side-offshore or calm good, offshore great
const windK=(o,s)=>s<4?'good':o>.6?'great':o>.2?'good':o>=-.2?'fair':'poor',windC=(o,s=9)=>M.COLOR[windK(o,s)];
function windDial(s,a){const f=s.facing,o=Math.max(0,a.w.s);$('wind').innerHTML=`<svg viewBox="-50 -50 100 100" aria-hidden="true"><g transform="rotate(${f})"><path d="M-38 0A38 38 0 0 0 38 0Z" fill="#93604a" opacity=".2"/><path d="M-38 0H38" stroke="#93604a" stroke-width="2"/></g><circle r="38" fill="none" stroke="#3b2219" stroke-opacity=".35"/><path d="M0-38V-44" stroke="#3b2219" stroke-width="2"/>${o?`<g transform="rotate(${a.w.d})" stroke="${windC(a.off,o)}" fill="${windC(a.off,o)}"><path d="M0-31V12" stroke-width="${(2+Math.min(5,o/6)).toFixed(1)}"/><path d="M0 32L-10 10H10Z" stroke="none"/></g>`:''}</svg><p><b>${o?`${M.card(a.w.d)} ${a.w.s} mph`:'no wind'}</b>${a.w.g?`gusts ${a.w.g}<br>`:''}<span class="sw" style="--c:${windC(a.off,o)}">${o?windWord(a.off,o).replace(' wind','').replace('barely any','barely any wind'):'calm'}</span></p>`}
// a swell that builds across six waves, inked in as far as the stoke goes
const BUILD=Array.from({length:6},(_,i)=>{const x=i*15.3,h=3.5+i*3.7;return `C${x+7} 25 ${x+4.5} ${25-h} ${x+8.4} ${25-h}S${x+9} 25 ${x+15.3} 25`}).join('');
function stokeMeter(s,a){const k=M.stoke(s,a),p=o=>`<path d="M0 25${BUILD}" fill="none" stroke="#3b2219" ${o}/>`;
  $('stoke').innerHTML=`<svg viewBox="0 0 92 27" role="img" aria-label="Stoke meter: ${k.n+1} of 6"><clipPath id="sk"><rect width="${(k.n+1)*15.3}" height="27"/></clipPath>${p('stroke-opacity=".28"')}${p('stroke-width="1.7" clip-path="url(#sk)"')}</svg><p><b>${k.word}</b><span class="soft">${k.why}</span></p>`;
  $('stoke').title=`Stoke, from size, wind, period and tide: ${M.STOKE.join(', ')}`}
const state=a=>({ft:a.h.ft,T:a.h.T||8,wind:a.w.s,off:a.off,tide:a.td.ft,color:windC(a.off,a.w.s)});
function paint(){
  const at=T0+t*3600;$('when').textContent=`${wd(at)} ${h1(at)}`+(t===nowI()?', now':'');$('slide').value=t;$('slide').setAttribute('aria-valuetext',`${wl(at)} ${hr(at)}`);
  for(const r of rows){const a=F_[r.s.id][t],m=a.h.sw[0];r.sea.set(state(a));r.rt.textContent=a.word;r.rt.style.setProperty('--c',M.COLOR[a.word]);r.rt.style.setProperty('--k',ink(a.word));r.hv.hidden=!a.heavy;
    r.ft.innerHTML=a.h.ft<.5?'flat':`${M.range(a.h.ft)} <small>ft</small>`;r.dt.innerHTML=`${m?`${Math.round(m.p)}s from ${M.card(m.d)}`:'no swell'}<br>${blow(a.w.d,windC(a.off,a.w.s))} ${M.card(a.w.d)} ${a.w.s}${a.w.g?'–'+a.w.g:''} mph<br>tide ${a.td.ft.toFixed(1)} ft ${a.td.up?'rising':'falling'}`;strip(r)}
  const s=open||best?.s||spots()[0];if(s){const a=F_[s.id][t];hero.set(state(a));windDial(s,a);stokeMeter(s,a);$('who').innerHTML=`${s.name}, ${wd(at)} ${h1(at)}: ${a.word}.<span> Line color shows the wind. ${playing?'The week in about a minute':'Moving in real time'}.</span>`}
  head();if(open)spot();if(still)frame(0)}
// ---------- timelapse: one hour of forecast every HOUR seconds ----------
const HOUR=.42;
const aheadOf=s=>sec=>{const a=F_[s.id],x=cl(t+(acc+sec)/HOUR,0,N-1),i=Math.floor(x),f=x-i,p=a[i],q=a[Math.min(N-1,i+1)];return{ft:p.h.ft*(1-f)+q.h.ft*f,color:windC(a[t].off,a[t].w.s)}};
let slow;
function setPlay(on){playing=on;acc=0;$('play').textContent=on?'pause':'play';if(on&&t>=N-1)t=nowI();
  aim();clearInterval(slow);if(on&&still)slow=setInterval(tickPlay,HOUR*1e3);paint()}
function aim(){hero.ahead=playing?aheadOf(open||best?.s||spots()[0]||SPOTS[0]):null;for(const r of rows)r.sea.ahead=playing?aheadOf(r.s):null}
function tickPlay(){if(t>=N-1)setPlay(false);else setT(t+1)}
function setT(v){t=cl(v,0,N-1);if(!paint.q){paint.q=1;requestAnimationFrame(()=>{paint.q=0;paint()})}}
// ---------- one spot ----------
function spot(){const s=open,a=F_[s.id][t],C=M.COLOR[a.word],b=D.buoys?.['44007'],wf=b?.water!=null?b.water*1.8+32:null,[u,d]=M.sun(s.lat,s.lon,T0+t*3600);
  $('on').textContent=s.name;$('ot').textContent=`${s.town}. ${s.note}`;$('or').textContent=a.word;$('or').style.cssText+=`;--c:${C};--k:${ink(a.word)}`;
  const X=(k,v,n)=>`<div><p>${k}</p><b>${v}</b><p class="soft">${n}</p></div>`;
  $('nums').innerHTML=X('surf',a.h.ft<.5?'flat':M.range(a.h.ft)+' ft',M.body(a.h.ft)+(a.heavy?'. Heavy, experts only':''))+X('wind',`${a.w.s} mph ${M.card(a.w.d)}`,windWord(a.off,a.w.s)+(a.w.g?`, gusts ${a.w.g}`:''))+X('tide',`${a.td.ft.toFixed(1)} ft`,a.td.next?`${a.td.up?'high':'low'} at ${low(hm(a.td.next[0]))}, ${a.td.next[1].toFixed(1)} ft`:'')+X('water',wf?Math.round(wf)+'°':'no reading',wf?M.rubber(wf):'')
   +a.h.sw.slice(0,3).map((p,i)=>X(['biggest swell','second swell','third swell'][i],`${(p.h*3.28).toFixed(1)} ft, ${Math.round(p.p)}s`,`from ${M.card(p.d)} ${Math.round(p.d)}°, ${p.k>.85?'straight in':p.k>.5?'most of it gets in':p.k>.15?'mostly blocked':'blocked'}`)).join('')+X('light',`${hm(u).slice(0,-3)} to ${hm(d).slice(0,-3)}`,`sunrise to sunset, air ${a.w.f??'?'}°`);
  rose(s,a);
  const R=[['size',a.size,a.h.ft>s.size[2]?`Past the ${s.size[1]} to ${s.size[2]} ft this beach likes`:a.h.ft<s.size[1]?`Under the ${s.size[1]} to ${s.size[2]} ft this beach likes`:`Inside the ${s.size[1]} to ${s.size[2]} ft this beach likes`],['wind',a.wind,`${windWord(a.off,a.w.s)}. Straight offshore here is ${M.card((s.facing+180)%360)}`],['period',a.period,`${a.h.T.toFixed(0)} seconds. ${a.h.T>=10.5?'Real groundswell':a.h.T>=8?'Decent push':'Short and weak'}`],['tide',a.tide,a.tide>.97?'In the good part of the tide':a.td.q>s.tide[1]?'Higher than this beach likes':'Lower than this beach likes']];
  $('why').innerHTML=R.map(([k,v,n])=>`<div style="--c:${C};--w:${Math.round(v*100)}%"><b style="font-weight:500">${k}</b><i role="img" aria-label="${Math.round(v*100)} out of 100"></i><span>${n[0].toUpperCase()+n.slice(1)}.</span></div>`).join('');
  chart(s);days(s);
  const k=tune[s.id]||1;$('tq').textContent=`Surfed it? Tell the model how it did${k===1?'':` (now running ${Math.round(k*100)}% here)`}:`;$('treset').hidden=k===1}
function rose(s,a){const cx=220,cy=200,R=140,P=(d,r)=>[cx+Math.sin(d*Math.PI/180)*r,cy-Math.cos(d*Math.PI/180)*r].map(v=>v.toFixed(1)),arc=(a0,a1,r)=>`M${cx} ${cy}L${P(a0,r)}A${r} ${r} 0 ${(a1-a0+360)%360>180?1:0} 1 ${P(a1,r)}Z`,f=s.facing,C=M.COLOR[a.word];let o='';
  o+=`<path d="${arc(s.open[0],s.open[1],R)}" fill="#7d91d6" opacity=".2"/>`;for(let r=28;r<=R;r+=16){const [x1,y1]=P(f-90,r),[x2,y2]=P(f+90,r);o+=`<path d="M${x1} ${y1}A${r} ${r} 0 0 0 ${x2} ${y2}" fill="none" stroke="#93604a" stroke-opacity="${.16+.3*r/R}"/>`}
  o+=`<path d="M${P(f-90,R+8)}L${P(f+90,R+8)}" stroke="#3b2219" stroke-width="2"/>`;
  for(const [d,n] of [[0,'N'],[90,'E'],[180,'S'],[270,'W']]){const [x,y]=P(d,R+22);o+=`<text x="${x}" y="${+y+5}" text-anchor="middle">${n}</text>`}
  const mx=Math.max(...a.h.sw.map(p=>p.ft),.1);
  a.h.sw.slice(0,3).reverse().forEach(p=>{const w=2+8*p.ft/mx,[x1,y1]=P(p.d,R+2),[x2,y2]=P(p.d,34);o+=`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${C}" stroke-width="${w.toFixed(1)}" opacity="${(.35+.65*p.k).toFixed(2)}"/><path d="M${P(p.d,16)}L${P(p.d-22,40)}L${P(p.d+22,40)}Z" fill="${C}"/>`});
  if(a.w.s>0){const [x1,y1]=P(a.w.d,R-4),[x2,y2]=P(a.w.d,58);o+=`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#3b2219" stroke-width="1.8" stroke-dasharray="7 5"/><path d="M${P(a.w.d,46)}L${P(a.w.d-7,63)}L${P(a.w.d+7,63)}Z" fill="#3b2219"/>`}
  o+=`<path d="M14 398h26" stroke="${C}" stroke-width="7"/><text x="48" y="403">swell</text><path d="M112 398h28" stroke="#3b2219" stroke-width="1.8" stroke-dasharray="7 5"/><text x="148" y="403">wind</text><rect x="206" y="391" width="26" height="14" fill="#7d91d6" opacity=".3"/><text x="240" y="403">ocean this beach can see</text>`;$('rose').innerHTML=o}
function chart(s){const c=fit($('chart'));if(!c)return;const{g,W,H}=c,a=F_[s.id],L=34,x=i=>L+i/(N-1)*(W-L),b=H-132,mx=Math.max(6,...a.map(p=>p.h.ft))*1.12,y=v=>b-v/mx*(b-26),tb=H-14,th=48;
  g.font='14px Jost,sans-serif';g.fillStyle='#3b22190d';for(const[u,d]of nights(s)){const A=cl(x((u-T0)/3600),L,W),B=cl(x((d-T0)/3600),L,W);g.fillRect(A,20,B-A,H-34)}
  g.fillStyle='#75564a';g.textAlign='right';const stp=mx>12?5:2;for(let v=stp;v<mx;v+=stp){g.fillText(v,L-9,y(v)+5);g.strokeStyle='#3b221918';g.beginPath();g.moveTo(L,y(v));g.lineTo(W,y(v));g.stroke()}g.fillText('ft',L-9,b+4);
  const m=[0,...midnights(),N-1];g.textAlign='center';for(let k=0;k<m.length-1;k++){const A=x(m[k]),B=x(m[k+1]);if(B-A>30)g.fillText(low(wd(T0+(m[k]+1)*3600)),(A+B)/2,14)}
  const st=4,n=Math.floor((W-L)/st);g.lineWidth=2.3;for(let k=0;k<=n;k++){const i=k/n*(N-1),j=Math.floor(i),f=i-j,p=a[j],q=a[Math.min(N-1,j+1)];g.strokeStyle=M.COLOR[p.word];g.beginPath();g.moveTo(L+k*st+1,b);g.lineTo(L+k*st+1,y(Math.max(.12,p.h.ft*(1-f)+q.h.ft*f)));g.stroke();if(p.heavy){g.fillStyle='#b8305a';g.fillRect(L+k*st,20,3,3)}}
  const every=W<640?12:W<1000?6:4;for(let i=every/2;i<N-2;i+=every){const p=a[i|0],X=x(i|0),Y=b+22,r=p.w.d*Math.PI/180,l=8;g.save();g.translate(X,Y);g.rotate(r);g.strokeStyle=g.fillStyle=windC(p.off,p.w.s);g.lineWidth=1.5;g.beginPath();g.moveTo(0,-l);g.lineTo(0,l-3);g.stroke();g.beginPath();g.moveTo(0,l);g.lineTo(-3.6,l-7);g.lineTo(3.6,l-7);g.fill();g.restore();g.fillStyle='#3b2219';g.fillText(p.w.s,X,b+48)}
  g.beginPath();for(let i=0;i<N;i+=.5){const f=tideAt(T0+i*3600).ft,Y=tb-(f+2)/14*th;g[i?'lineTo':'moveTo'](x(i),Y)}g.strokeStyle='#6b80c2';g.lineWidth=1.6;g.stroke();
  g.fillStyle='#75564a';g.textAlign='left';if(W>640)for(const p of D.tides){const i=(p[0]-T0)/3600;if(p[2]==='H'&&i>2&&i<N-4){g.textAlign='center';g.fillText(h1(p[0]),x(i),tb-(p[1]+2)/14*th-5)}}
  g.textAlign='right';g.fillText('mph',L-5,b+48);g.fillText('tide',L-5,tb-18);
  g.strokeStyle='#3b2219';g.lineWidth=1.5;g.beginPath();g.moveTo(x(t),20);g.lineTo(x(t),H-14);g.stroke()}
function days(s){const m=[0,...midnights(),N],a=F_[s.id];let o='';for(let k=0;k<m.length-1;k++){let b=null;for(let i=m[k];i<m[k+1];i++){const[u,d]=M.sun(s.lat,s.lon,a[i].at);if(a[i].at<u-1200||a[i].at>d+1200)continue;if(!b||a[i].score>a[b].score)b=i}if(b===null)continue;const p=a[b];o+=`<button data-i="${b}"><small>${low(wd(p.at))}</small><b>${M.range(p.h.ft)}</b><small><span class="rt" style="--c:${M.COLOR[p.word]};--k:${ink(p.word)};margin:0 0 3px">${p.word}</span> best near ${h1(p.at)}</small></button>`}$('days').innerHTML=o}
// ---------- buoy ----------
function buoy(){const b=D.buoys?.['44007'];if(!b?.hist?.length){$('buoy').hidden=true;return}
  const ratio=nudge,j=D.buoys['44098'];$('bt').textContent=`Buoy 44007 measured ${(b.h*3.28).toFixed(1)} ft at ${b.p} seconds at ${low(hm(b.t))} ${wl(b.t)}. ${Math.abs(ratio-1)<.06?'The model agrees, so nothing is adjusted.':`The model is running ${ratio>1?'small':'big'}, so the next day is nudged ${ratio>1?'up':'down'} ${Math.round(Math.abs(ratio-1)*100)}%.`}`;
  $('bn').textContent=`Water ${b.water!=null?Math.round(b.water*1.8+32)+'°':'not reported'}.`+(j?.h?` Farther out at Jeffreys Ledge: ${(j.h*3.28).toFixed(1)} ft at ${j.p} seconds.`:'');
  const c=fit($('bc'));if(!c)return;const{g,W,H}=c,w=D.waves.north,t0=b.hist[0][0],t1=b.t+48*3600,L=30,B=H-26,md=w.hs.map((h,i)=>[w.t0+i*w.step,h]).filter(p=>p[0]>=t0-w.step&&p[0]<=t1),mx=Math.max(1,...b.hist.map(p=>p[1]),...md.map(p=>p[1]))*3.28*1.15,x=v=>L+(v-t0)/(t1-t0)*(W-L),y=h=>B-h*3.28/mx*(B-24);
  g.font='14px Jost,sans-serif';g.fillStyle='#75564a';g.textAlign='right';const s=mx>12?4:2;for(let v=s;v<mx;v+=s){g.fillText(v,L-8,y(v/3.28)+5);g.strokeStyle='#3b221918';g.beginPath();g.moveTo(L,y(v/3.28));g.lineTo(W,y(v/3.28));g.stroke()}g.fillText('ft',L-8,B+4);
  g.textAlign='center';for(let d=Math.ceil(t0/3600)*3600;d<t1;d+=3600)if(+hN(d)===12)g.fillText(low(wd(d)),x(d),H-5);
  const Y=h=>y(Math.max(0,h));g.lineWidth=1.8;g.strokeStyle='#7d91d6';for(let k=x(t0);k<x(b.t);k+=4){const tt=t0+(k-L)/(W-L)*(t1-t0);let p=b.hist[0];for(const q of b.hist)if(q[0]<=tt)p=q;g.beginPath();g.moveTo(k,B);g.lineTo(k,Y(p[1]));g.stroke()}
  g.strokeStyle='#93604a';g.lineWidth=2.4;g.beginPath();md.forEach((p,i)=>g[i?'lineTo':'moveTo'](Math.max(L,x(p[0])),y(p[1])));g.stroke();
  g.fillStyle='#93604a';g.textAlign='right';g.fillText('NOAA forecast',W-4-Math.min(120,W*.2),y(md.at(-1)[1])+4);g.fillStyle='#2c469f';g.textAlign='left';g.fillText('buoy, measured',L+6,16)}
// ---------- run ----------
function ready(d){D=d;const w=D.wind.north;T0=w.t0;N=Math.min(...Object.values(D.wind).map(z=>z.s.length),Math.floor((Math.min(...Object.values(D.waves).map(z=>z.t0+(z.hs.length-1)*z.step))-T0)/3600)+1);
  while(N>24&&Object.values(D.wind).some(z=>z.s[N-1]==null))N--;
  const b=D.buoys?.['44007'];nudge=1;obsT=b?.t||0;if(b?.hist?.length&&Date.now()/1e3-b.t<10*3600){const z=D.waves.north;let o=0,m=0;for(const[tt,h]of b.hist.filter(q=>b.t-q[0]<6*3600)){const x=(tt-z.t0)/z.step,i=Math.floor(x);if(i<0||i>=z.hs.length-1)continue;o+=h;m+=z.hs[i]*(1-x+i)+z.hs[i+1]*(x-i)}if(m)nudge=cl(o/m,.75,1.3)}
  $('slide').max=N-1;t=nowI();calc();
  const end=T0+(N-1)*3600;$('track').querySelectorAll('i,span').forEach(e=>e.remove());for(const[u,d_]of nights(SPOTS[0])){const p=v=>cl((v-T0)/(end-T0)*100,0,100);if(p(d_)>p(u))$('track').insertAdjacentHTML('afterbegin',`<i style="left:${p(u)}%;width:${p(d_)-p(u)}%"></i>`)}
  const m=[0,...midnights(),N-1];for(let k=0;k<m.length-1;k++)if(m[k+1]-m[k]>11)$('track').insertAdjacentHTML('beforeend',`<span style="left:${(m[k]+m[k+1])/2/(N-1)*100}%">${low(wd(T0+(m[k]+1)*3600))}</span>`);
  const age=(Date.now()/1e3-D.at.waves)/3600;$('fresh').textContent=`NOAA data from ${low(wd(D.at.waves))} ${h1(D.at.waves)}${age>14?', getting old':''}`;
  picks();build();warn();buoy();route()}
function picks(){$('pick').innerHTML=SPOTS.map(s=>`<label><input type="checkbox" id="p-${s.id}" value="${s.id}" ${hidden.includes(s.id)?'':'checked'}>${s.name}</label>`).join('')}
function route(){const s=SPOTS.find(x=>'#'+x.id===location.hash)||null,ch=s!==open;open=s;$('one').hidden=!s;under();if(playing)aim();$('buoy').hidden=!D.buoys?.['44007']?.hist?.length;rows.forEach(r=>r.sea.size());paint();if(ch){scrollTo(0,0);if(s)$('back').focus({preventScroll:true})}}
$('key').innerHTML='<b>rating</b>'+Object.entries(M.COLOR).map(([k,c])=>`<span style="--c:${c}">${k}</span>`).join('')+'<span style="--c:#b8305a" class="hk">heavy</span>';$('key2').innerHTML='<b>wave lines, wind</b>'+[['poor','onshore'],['fair','side-shore'],['good','side-offshore or calm'],['great','offshore']].map(([k,n])=>`<span style="--c:${M.COLOR[k]}">${n}</span>`).join('');
$('slide').oninput=e=>setT(+e.target.value);$('now').onclick=()=>setT(nowI());$('jump').onclick=()=>setT(best.i);$('back').onclick=()=>{location.hash='top'};
$('play').onclick=()=>setPlay(!playing);
$('sort').onclick=()=>{sort=sort==='north'?'best':'north';store.set('sort',sort);build();paint()};
$('choose').onclick=()=>{const h=$('pick').hidden=!$('pick').hidden;$('choose').setAttribute('aria-expanded',!h)};
$('pick').onchange=()=>{hidden=[...$('pick').querySelectorAll('input')].filter(i=>!i.checked).map(i=>i.value);store.set('hidden',hidden);calc();build();warn();paint()};
$('days').onclick=e=>{const b=e.target.closest('[data-i]');if(b)setT(+b.dataset.i)};
document.querySelector('.tune').onclick=e=>{const k=e.target.dataset?.k;if(!k&&e.target.id!=='treset')return;if(k)tune[open.id]=cl((tune[open.id]||1)*+k,.5,1.8);else delete tune[open.id];store.set('tune',tune);calc();build();warn();paint();if(k==='1')$('tq').textContent='Good, leaving it alone:'};
drag($('chart'),34);addEventListener('hashchange',()=>D&&route());
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{hero.size();rows.forEach(r=>r.sea.size());if(D){buoy();paint()}},120)});
addEventListener('claude:export',e=>D&&e.detail.setRows('#rows',SPOTS.map(s=>{const a=F_[s.id][t];return{spot:s.name,time:wd(a.at)+' '+h1(a.at),surf:M.range(a.h.ft)+' ft',rating:a.word,wind:`${a.w.s} mph ${M.card(a.w.d)}`}})));
let last=0,vis=true;new IntersectionObserver(e=>vis=e[0].isIntersecting).observe($('sea'));
function frame(n){const dt=still?9:Math.min(.05,(n-last)/1e3||.016);last=n;if(D){if(playing){acc+=dt;if(acc>HOUR){acc-=HOUR;tickPlay()}}const T=still?1:n/1e3;if(vis&&hero.cur){hero.step(dt);hero.draw(T)}for(const r of rows)if(r.s!==open&&r.sea.seen&&r.sea.cur){r.sea.step(dt);r.sea.draw(T)}}if(!still)requestAnimationFrame(frame)}
const data=await(await fetch('../lines/data.json')).json();await document.fonts?.load('16px Jost').catch(()=>{});ready(data);frame(0);
// On its own website the page refreshes itself; inside Claude outside calls are blocked, so it keeps the saved pull.
async function refresh(){if(Date.now()/1e3-Math.min(...['waves','wind','tides','alerts'].map(k=>D.at[k]||0))<3000)return;const d=await pull(D).catch(()=>null);if(d){const at=T0+t*3600,wasNow=t===nowI();ready(d);if(!wasNow)setT(Math.round((at-T0)/3600))}}
if(!/claude/.test(location.hostname)){refresh();setInterval(refresh,36e5)}
