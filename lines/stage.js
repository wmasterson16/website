// The top of the page: the 3D ocean and everything you touch around it. app.js owns the forecast and the clock.
import {Ocean,BREAKS,clamp} from './ocean.js?v=32';
import * as M from './surf.js?v=32';
const $=i=>document.getElementById(i),low=s=>s.toLowerCase(),rad=Math.PI/180,still=matchMedia('(prefers-reduced-motion:reduce)').matches,hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
// the water wears the rating: the same five colours as the week, the spot names and the list below
const RAMP={flat:['#a99684','#bba896','#c9b9a8'],poor:['#6f4433','#93604a','#ab7a63'],fair:['#cf7f3f','#e59a5c','#eab07d'],good:['#6479c4','#7d91d6','#98a9e0'],great:['#22387f','#2c469f','#5169b8']};
const tideQ=ft=>clamp((ft+.5)/10.5),tideName=v=>v<.28?'low tide':v>.72?'high tide':'mid tide';
// the sky: nothing but paper, until the sun comes up (orange) or goes down (pink)
const mx=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),ez=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const HUE={light:{set:['#e2688f','#f3a9b4'],rise:['#ee8a3a','#f7bd84']},dark:{set:['#b03a68','#5a2348'],rise:['#c8642a','#5c301f']}};for(const m in HUE)for(const k in HUE[m])HUE[m][k]=HUE[m][k].map(hex);
export function skyAt(at,[u,d],cloud,dark){const g=t=>Math.exp(-(((at-t)/3000)**2)),a=g(d),b=g(u),[hue,hue2]=HUE[dark?'dark':'light'][a>b?'set':'rise'];
  return{hue,hue2,deep:dark?[.115,.135,.18]:[.957,.929,.898],glow:Math.max(a,b)*(1-.4*ez(.85,1,(cloud??35)/100))}}
const extra=(s,c)=>c.ft<.8?'':s.shut>.5?', closing out':s.soft>.45?', too much tide':'';
// the stoke meter, shrunk to an underline. Hover for the word
const mini=k=>{const d='M0 6'+Array.from({length:6},(_,i)=>{const x=i*5,h=1+i*.95;return `C${x+2.3} 6 ${x+1.5} ${6-h} ${x+2.7} ${6-h}S${x+3} 6 ${x+5} 6`}).join(''),p=o=>`<path d="${d}" fill="none" stroke="currentColor" ${o}/>`;return `<svg viewBox="0 0 30 6" role="img" aria-label="Stoke: ${k.word}"><title>${k.word}</title><clipPath id="sk"><rect y="-2" width="${(k.n+1)*5}" height="10"/></clipPath>${p('stroke-width=".7" stroke-opacity=".25"')}${p('stroke-width="1.1" clip-path="url(#sk)"')}<rect y="-6" width="30" height="16" fill="transparent"/></svg>`};

/* A = {spots, spot, hour(s), week(s), N, T0, t, setT, nowI, best, pick, play, playing, mine, setMine, wind(o,s), wd, h1, hN} */
// one beach at one hour, as the ocean wants it
export const cond=(s,a)=>{const b=BREAKS[s.id]||BREAKS.fortunes,p=a.h.sw[0],q=a.h.sw[1],w=a.w,wind=.7*w.s+.3*Math.max(w.g||0,w.s),o=a.off;return{dl:a.dl||{},q:a.score,pr:a.prime??a.score,ft:a.h.ft,T:a.h.T||8,wind,gust:Math.max(w.g||0,w.s),windA:M.ang(w.d,s.facing)*rad,tide:tideQ(a.td.ft),swellA:p?clamp(M.ang(p.d,s.facing),-65,65)*rad:0,ft2:q?Math.min(q.ft,a.h.ft):0,T2:q?q.p:7,A2:q?M.ang(q.d,s.facing)*rad:0,bk:b,size:s.size,pk:b.peaks,bz:[b.shore,b.shift,b.wedge],col:M.INK.dark?(c=>[mx(c,[0,0,.1],.2),c,mx(c,[1,1,1],.14)])(hex(M.COLOR[a.word])):RAMP[a.word].map(hex)}};
// between two hours, everything part way
const mixc=(a,b,f)=>{const o={};for(const k in a){const x=a[k],y=b[k];o[k]=typeof x==='number'?(k==='windA'||k==='swellA'||k==='A2'?x+Math.atan2(Math.sin(y-x),Math.cos(y-x))*f:x+(y-x)*f):k==='col'?x.map((q,i)=>q.map((v,j)=>v+(y[i][j]-v)*f)):x}return o};
export const shapeOf=(s,a)=>Ocean.shape(cond(s,a));
export function stage(A){
  let O=null;try{O=new Ocean($('gl'))}catch(e){return null}
  const VIEW={barrel:{yaw:-1.16,pitch:.17},bird:{yaw:-Math.PI/2,pitch:1.5}};let flying=null,view='barrel',live=true,S={},sky=null;
  // The water takes its paper from the page while the page is changing colour, so sky, sea and controls all turn together
  let turn=0;const paperNow=()=>{if(performance.now()>turn){O.bg=O.bgTo;O.dk=O.dkTo;if(turn){turn=0;pin()}return}pin();const c=getComputedStyle(document.documentElement).getPropertyValue('--bg').match(/^rgb\D+([\d.]+)\D+([\d.]+)\D+([\d.]+)/);if(!c)return;O.bg=[c[1]/255,c[2]/255,c[3]/255];O.dk=clamp((244-c[1])/233)};
  const heaven=()=>{const D=M.INK.dark;if(O.dkTo!=null&&O.dkTo!==(D?1:0))turn=performance.now()+(A.playing()?2800:1100);O.bgTo=hex(M.INK.bg);O.dkTo=D?1:0;sky=A.sky(A.spot(),live&&!A.mine()&&A.t()===A.nowI());if(still||!O.sky.set){O.sky=structuredClone(sky);O.sky.set=1;O.bg=O.bgTo;O.dk=O.dkTo}};
  const frameCam=()=>{const a=O.W/O.H;if(!O.round)return{dist:a<1?2.2:1.85,ty:.07,sx:.2};return a<.8?{dist:5.2,ty:.05,sx:.07}:a<1.3?{dist:2.9,ty:.06,sx:.12}:{dist:Math.max(2.05,4.95/a),ty:.06-.12*clamp((820-O.H)/130)}};
  const target=()=>{const s=A.spot(),a=A.hour(s);return{a,c:cond(s,a)}};
  function paint(){const s=A.spot(),{a,c}=target();if(!A.playing()||!O.cur)O.set(c);heaven();st.classList.toggle('rolling',A.playing());S={a,c,s,sw:a.h.sw.filter((p,i)=>p.h>.15&&p.k>.15&&(!i||p.p>=4&&p.ft>a.h.ft*.16)).slice(0,3)};const sh=Ocean.shape(c),mine=!!A.mine(),miss=mine&&a.h.sw[0]&&a.h.sw[0].k<.3;
    $('nm').textContent=s.name;$('ds').innerHTML=`${a.h.ft<.5?'flat':`${M.range(a.h.ft)} ft, ${M.body(a.h.ft)}`}${extra(sh,c)}${miss?', swell misses it':''}<br>${A.wind(a.off,a.w.s)}, ${tideName(c.tide)}`;$('src').textContent=mine?'':(A.yours?.(s,A.t())?'With what you saw. ':'')+A.source();
    // a red dot is right now, an open ring is the forecast, a diamond is made up
    const T=Date.now()/1e3,now=!mine&&A.t()===A.nowI()&&Math.abs(a.at-T)<5400,wt=mine?'your conditions':now?`${A.wd(T)} ${new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'}).toLowerCase().replace(/\s/g,'')}`:`${A.wd(a.at)} ${A.h1(a.at)}`,wn=$('when');wn.className=mine?'mine':now?'now':'';wn.title=mine?'Made up by you':now?'Right now':'Forecast';wn.querySelector('span').textContent=wt;wn.setAttribute('aria-label',mine?wt:`${now?'Now':'Forecast for'} ${wt}`);if(!mine){$('slide').value=A.t();$('slide').setAttribute('aria-valuetext',wt)}
    {const W=A.week(s),i=Math.round(A.t()),f=a.td.ft,n=W?.[i+1]?.td?.ft,p=W?.[i-1]?.td?.ft,up=n!=null?n>f:p!=null?f>p:null,t=`${f<0?'−':'+'}${Math.abs(f).toFixed(1)} ft`,ar=mine||up==null?'':up?' ↑':' ↓';$('tide').style.setProperty('--t',c.tide.toFixed(3));$('tide').querySelector('span').textContent=t+ar;$('tide').setAttribute('aria-label',`Tide ${t}${ar?up?', rising':', falling':''}`)}
    $('try').hidden=!mine;$('slidew').hidden=mine;$('ctl').style.visibility=mine?'hidden':'';$('mode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.m==='try')===mine));
    for(const b of $('spots').children){const z=A.spots().find(x=>'s-'+x.id===b.id),on=z===s;on?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current');b.querySelector('svg,i')?.remove();b.insertAdjacentHTML('beforeend',on?mini(M.stoke(s,a)):`<i style="--c:${M.COLOR[A.hour(z).word]}"></i>`)}
    if(!mine)strip();if(north&&faced!==s.facing)fly(view||'barrel');if(still){O.cur=null;O.set(c);O.step(2);draw()}}
  function build(){$('spots').innerHTML=A.spots().map(s=>`<button class="q" id="s-${s.id}" title="${s.name}">${s.short||s.name}</button>`).join('');$('slide').max=A.N()-1}
  /* the week: bar height is surf height, colour is the rating */
  // colours for night and day are different, so when the sun turns during play the old strip fades out over the new one
  let wasDark=null,base=null;const now=()=>`rgb(${mx([59,34,25],[241,231,220],O.dk??(M.INK.dark?1:0)).map(Math.round)})`;
  function strip(){const cv=$('strip'),r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;
    if(wasDark!==null&&wasDark!==M.INK.dark&&base&&A.playing()){$('ghost')?.remove();const o=document.createElement('canvas');o.id='ghost';o.width=base.width;o.height=base.height;o.getContext('2d').drawImage(base,0,0);cv.style.cssText='transition:none;opacity:0';cv.after(o);cv.offsetWidth;requestAnimationFrame(()=>{cv.style.cssText='transition:opacity 2.4s ease-in-out;opacity:1';o.style.opacity=0});setTimeout(()=>o.remove(),2600)}wasDark=M.INK.dark;const W=r.width,H=r.height;cv.width=W*d;cv.height=H*d;const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);
    const N=A.N(),a=A.week(A.spot()),b=H-31,x=i=>i/(N-1)*W,mx=Math.max(6,...a.map(p=>p.h.ft)),y=v=>Math.max(1.5,v/mx*(b-6)),n=Math.floor(W/3.2);for(let k=0;k<=n;k++){const i=k/n*(N-1),j=Math.floor(i),f=i-j,p=a[j],q=a[Math.min(N-1,j+1)];g.strokeStyle=M.COLOR[p.word];g.lineWidth=1.7;g.beginPath();g.moveTo(k*3.2+.8,b);g.lineTo(k*3.2+.8,b-y(p.h.ft*(1-f)+q.h.ft*f));g.stroke()}
    g.fillStyle=M.INK.soft;g.textAlign='center';
    g.font='15px Jost,sans-serif';const m=[0];for(let i=1;i<N;i++)if(+A.hN(A.T0()+i*3600)%24===0)m.push(i);m.push(N-1);for(let k=0;k<m.length-1;k++)if(x(m[k+1])-x(m[k])>30)g.fillText(A.wd(A.T0()+(m[k]+1)*3600),(x(m[k])+x(m[k+1]))/2,H-4);
    night(g,b+5,x,W);base=base||document.createElement('canvas');base.width=cv.width;base.height=cv.height;base.getContext('2d').drawImage(cv,0,0);base.b=b;pin()}
  // the marker glides, so it's drawn on its own over a kept copy of the week
  function pin(){const cv=$('strip');if(!base||base.width!==cv.width)return;const d=Math.min(2,devicePixelRatio||1),W=cv.width/d,b=base.b,g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.drawImage(base,0,0);g.setTransform(d,0,0,d,0,0);const X=clamp(Math.min(A.N()-1,A.t()+A.part())/(A.N()-1)*W,1,W-1);g.strokeStyle=g.fillStyle=now();g.lineWidth=1.5;g.beginPath();g.moveTo(X,0);g.lineTo(X,b+2);g.stroke();g.beginPath();g.arc(X,3.5,3.5,0,7);g.fill()}
  // day and night: one thin bar under the heights. The dark stretch is always night, so on a dark page day is the bright one. It blends through dawn and dusk
  function night(g,y,x,W){const s=A.spot(),T=A.T0(),D=M.INK.dark,X=t=>x((t-T)/3600),c=D?'#6d7794':'#3a4260',n=D?c+'30':c+'8c',d=D?'#c3cbe0b8':c+'1c',q=g.createLinearGradient(0,0,W,0),at=(t,v)=>{const p=X(t)/W;if(p>0&&p<1)q.addColorStop(p,v)},e=3000;let dark0=true;
    for(let i=-1;i<A.N()/24+1;i++){const[u,w]=M.sun(s.lat,s.lon,T+i*86400);if(u<T&&w>T)dark0=false;at(u-e,n);at(u+e,d);at(w-e,d);at(w+e,n)}
    q.addColorStop(0,dark0?n:d);{const E=T+(A.N()-1)*3600;let dk=true;for(let i=-1;i<2;i++){const[u,w]=M.sun(s.lat,s.lon,E+i*86400);if(u<E&&w>E)dk=false}q.addColorStop(1,dk?n:d)}
    g.fillStyle=q;g.beginPath();g.roundRect?g.roundRect(0,y,W,2.5,1.25):g.rect(0,y,W,2.5);g.fill()}
  $('spots').onclick=e=>{const b=e.target.closest('button');if(b)A.pick(b.id.slice(2))};
  $('slide').oninput=e=>{live=false;A.setT(+e.target.value)};
  document.querySelectorAll('.pl').forEach(b=>b.onclick=()=>{live=false;A.play(!A.playing())});addEventListener('keydown',e=>{if(e.key!==' '||e.repeat||A.mine())return;const f=document.activeElement;if(f?.closest?.('textarea,select,input:not([type=range]),a[href]')||f?.matches?.('button:focus-visible')&&!f.matches('.pl'))return;if(!A.playing()&&st.getBoundingClientRect().bottom<120)return;e.preventDefault();if(f?.tagName==='BUTTON')f.blur();live=false;A.play(!A.playing())});$('now').onclick=()=>{A.play(false);A.setT(A.nowI());live=true};$('best').onclick=()=>{live=false;A.play(false);A.setT(A.best(A.spot()))};
  /* your own conditions: one swell, wind and tide, run through the same model as the forecast, everywhere on the page */
  let Y=null;const DIAL=[['h','swell',0,20,.5,v=>v+' ft'],['T','period',4,18,1,v=>v+' s'],['sd','swell from',30,215,5,M.card],['wind','wind',0,35,1,v=>v+' mph'],['wd','wind from',0,355,5,M.card],['tide','tide',0,1,.05,v=>tideName(v).replace(' tide','')]];
  $('try').innerHTML=DIAL.map(([k,n,a,b,s])=>`<div><label for="d-${k}"><span>${n}</span><output id="o-${k}"></output></label><input type="range" id="d-${k}" min="${a}" max="${b}" step="${s}"></div>`).join('');
  const dial=()=>{for(const[k,,,,,f]of DIAL){$('d-'+k).value=Y[k];$('o-'+k).textContent=f(Y[k])}};
  $('try').oninput=e=>{Y[e.target.id.slice(2)]=+e.target.value;dial();A.setMine({...Y})};
  $('mode').onclick=e=>{const b=e.target.closest('button');if(!b)return;live=false;A.play(false);if(b.dataset.m==='try'){if(A.mine())return;const a=A.hour(A.spot()),p=a.h.sw[0];Y={h:Math.round(clamp((p?.h||.3)*3.28,0,20)*2)/2,T:Math.round(clamp(p?.p||8,4,18)),sd:Math.round((p?.d??130)/5)*5,wind:Math.round(a.w.s),wd:Math.round(a.w.d/5)*5%360,tide:Math.round(tideQ(a.td.ft)*20)/20};dial();A.setMine({...Y})}else A.setMine(null)};
  /* turning it: only a drag, the two locks or the north button move the view. North works with either lock: up on the page from above, in the background from the side */
  let north=false,faced=0,needle=1e9;const yawOf=k=>north?-A.spot().facing*rad:VIEW[k].yaw;
  const setNorth=on=>{north=on;$('north').setAttribute('aria-pressed',on)};
  // the needle always points to true north, however the view is turned
  const point=()=>{const h=-(O.cam.yaw+A.spot().facing*rad);if(Math.abs(h-needle)<.003)return;needle=h;const v=$('north').firstElementChild;v.children[0].setAttribute('transform',`rotate(${(h/rad).toFixed(1)} 13 13)`);v.children[1].setAttribute('x',(13+Math.sin(h)*9.5).toFixed(1));v.children[1].setAttribute('y',(13-Math.cos(h)*9.5).toFixed(1))};
  const lock=v=>{view=v;document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))},fly=k=>{const v={yaw:yawOf(k),pitch:VIEW[k].pitch},a=O.cam;faced=A.spot().facing;a.yaw=v.yaw+Math.atan2(Math.sin(a.yaw-v.yaw),Math.cos(a.yaw-v.yaw));flying={...v};lock(k);if(still){Object.assign(a,v);draw()}};lock('barrel');
  document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>fly(b.dataset.v));
  $('north').onclick=()=>{setNorth(!north);fly(view||(O.cam.pitch>.8?'bird':'barrel'))};
  const gl=$('gl');let pt=null,moved=0;gl.addEventListener('pointerdown',e=>{pt=[e.clientX,e.clientY];moved=0;gl.setPointerCapture(e.pointerId)});
  gl.addEventListener('pointermove',e=>{if(!pt)return;const a=O.cam,dx=e.clientX-pt[0],dy=e.clientY-pt[1];if(!moved&&Math.abs(dx)+Math.abs(dy)<5)return;moved=1;flying=null;a.yaw+=dx*.006;if(e.pointerType==='mouse'||Math.abs(dy)<Math.abs(dx)*3)a.pitch=clamp(a.pitch+dy*.004,.03,1.5);pt=[e.clientX,e.clientY];if(view)lock(null);if(north)setNorth(false);if(still)draw()});
  gl.addEventListener('pointerup',e=>{if(pt&&!moved){const r=gl.getBoundingClientRect();O.poke(e.clientX-r.left,e.clientY-r.top)}pt=null});gl.addEventListener('pointercancel',()=>pt=null);
  /* the circle, or open water to the horizon. Its own button, so full screen keeps whichever one is showing. The words step back when the mouse rests, and the screen stays awake */
  const st=$('stage');let rest,wl;const PAUSE=4500,mouse=matchMedia('(hover:hover)').matches,hush=()=>{if(mouse&&$('ics').matches(':hover')){rest=setTimeout(hush,PAUSE);return}st.classList.add('rest');if(st.classList.contains('full'))st.classList.add('idle')},wake=()=>{st.classList.remove('idle','rest');clearTimeout(rest);rest=setTimeout(hush,PAUSE)};
  const awake=async on=>{try{if(on)wl=await navigator.wakeLock?.request('screen');else{await wl?.release();wl=null}}catch{}};
  const wide=on=>{if(on===st.classList.contains('full'))return;st.classList.toggle('full',on);st.classList.toggle('pin',on&&!document.fullscreenElement);Object.assign(O.cam,frameCam());$('full').title=on?'Leave full screen':'Full screen';$('full').setAttribute('aria-pressed',on);if(on)scrollTo(0,0);awake(on);wake()};
  const SHAPE=['<svg viewBox="0 0 26 20"><ellipse cx="13" cy="10" rx="11.500" ry="5.500"/></svg>','<svg viewBox="0 0 26 20"><path d="M1.500 5.500H24.500M1.500 10.500C5 8.700 8 8.700 11 10.300S19 12.200 24.500 10M1.500 15.500C6 13.700 9 13.900 13 15.300S20 16.700 24.500 15"/></svg>'];
  let want=1;const face=()=>{const b=$('shape'),n=want?'Open water':'Circle';b.innerHTML=SHAPE[want];b.title=n;b.setAttribute('aria-label',n+' view')};
  const shape=(r,quick)=>{want=r;face();const go=()=>{O.round=want;st.classList.toggle('open',!want);Object.assign(O.cam,frameCam());if(still&&S.a)draw()};if(quick||still)return go();for(const c of[gl,ov])c.style.cssText+=';transition:opacity .22s;opacity:0';setTimeout(()=>{go();for(const c of[gl,ov])c.style.opacity=''},230)};
  {let f=0;try{f=localStorage.getItem('lines-open')==='1'}catch{}shape(f?0:1,true)}
  $('shape').onclick=()=>{const r=want?0:1;shape(r);try{localStorage.setItem('lines-open',r?'0':'1')}catch{}};
  $('full').onclick=async()=>{if(st.classList.contains('full')){if(document.fullscreenElement)await document.exitFullscreen();wide(false)}else{try{await document.documentElement.requestFullscreen()}catch{}wide(true)}};
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)wide(false)});addEventListener('keydown',e=>{if(e.key==='Escape'&&st.classList.contains('pin'))wide(false)});for(const k of['pointermove','pointerdown','keydown','focusin'])st.addEventListener(k,wake);wake();
  setInterval(()=>{if(S.a)heaven();if(live&&!A.mine()&&!A.playing()&&A.t()!==A.nowI())A.setT(A.nowI());else if(S.a&&!A.mine()&&!A.playing()&&A.t()===A.nowI())paint()},6e4);
  /* the rim: where the wind and each swell come from */
  const ov=$('ov'),g=ov.getContext('2d');
  const at={};function ring(){const d=O.dpr,W=O.W,H=O.H;if(ov.width!==gl.width||ov.height!==gl.height){ov.width=gl.width;ov.height=gl.height}g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);if(!O.round||!S.a)return;const c=O.cur,w=S.a.w;g.lineCap=g.lineJoin='round';
    const P=(a,r)=>O.project(Math.cos(a)*r,0,Math.sin(a)*r),bot=H-$('foot').offsetHeight+4,done=[];
    const mark=(h,s,id)=>{const a=h+Math.PI;let R=1.03;while(R>.45&&P(a,R+.17)[1]>bot-14)R-=.04;const C=P(a,R+.05),D0=P(a,R-.05),L=Math.hypot(D0[0]-C[0],D0[1]-C[1])||1,u=(D0[0]-C[0])/L,v=(D0[1]-C[1])/L;
      g.font='400 15px Jost,sans-serif';const bw=g.measureText(s).width,x0=C[0]-u*bw*.5;let x=clamp(x0,bw/2+14,W-bw/2-14),y=clamp(C[1]-v*12+(Math.abs(x-x0)>12?22:0),W<800?150:40,bot-12);if(ty&&x-bw/2<$('tide').offsetLeft+72&&Math.abs(y-ty)<46)y=ty+46;for(const e of done)if(Math.abs(e[0]-x)<(e[2]+bw)/2+10&&Math.abs(e[1]-y)<21)y=e[1]>bot-60?e[1]-22:e[1]+22;{const K=A.playing()?1-Math.exp(-(O.dt||.016)*3.5):1,q=at[id]&&K<1?at[id]:at[id]=[x,y];x=q[0]+=(x-q[0])*K;y=q[1]+=(y-q[1])*K}done.push([x,y,bw]);
      g.textAlign='center';g.lineWidth=5;g.strokeStyle=`rgba(${mx(O.bg,O.sky.hue2,O.sky.glow*.5).map(v=>v*255|0)},.85)`;g.strokeText(s,x,y+5);g.fillStyle=now();g.fillText(s,x,y+5)};
    S.sw.forEach((p,i)=>mark(i?clamp(M.ang(p.d,S.s.facing),-100,100)*rad:clamp(M.ang(p.d,S.s.facing),-65,65)*rad,`${(p.h*3.28).toFixed(1)} ft ${Math.round(p.p)}s ${M.card(p.d)}`,i));if(w.s>1)mark(c.windA,`${w.s}${w.g?`–${w.g}`:''} mph ${M.card(w.d)}`,'w')}
  // the tide mark sits level with the sand, at the left tip of the circle
  let ty=0;function level(){const el=$('tide');let y=0;if(O.round&&O.W>800){let m=1e9;for(let i=0;i<72;i++){const q=i/72*6.2832,p=O.project(Math.cos(q),0,Math.sin(q));if(p[0]<m){m=p[0];y=p[1]}}}if(Math.abs(y-ty)>.4){ty=y;el.style.top=y?y.toFixed(1)+'px':''}}
  // keep the whole circle clear of the forecast, whatever the screen
  function clear(k){let v=0;if(O.round){O.view();const c=Math.cos(O.cam.yaw),z=Math.sin(O.cam.yaw),up=(O.lift||0)*O.H/2,lo=O.project(c,0,z)[1]+up,hi=O.project(-c,0,-z)[1]+up,f=$('foot').offsetTop,top=O.W<800?$('say').offsetTop+$('say').offsetHeight+4:70;v=Math.max(0,Math.min(Math.max(lo-f-8,Math.min(26,(lo-f+90)*.5)),hi-top-O.H*.05))*2/O.H}O.lift=(O.lift||0)+(v-(O.lift||0))*k}
  function draw(){if(O.cur){clear(still?1:O.lift==null?1:.12);O.draw();level();ring();point()}}
  // while it plays, conditions flow from one hour into the next instead of stepping
  let hourKey='',from=null,next=null,tint=null,spotWas=null;function glide(){const s=A.spot(),i=A.t(),w=A.week(s),key=s.id+i+M.INK.dark;if(key!==hourKey){if(from&&s!==spotWas){O.settle=.9;tint=null}spotWas=s;hourKey=key;from=cond(s,w[i]);next=cond(s,w[Math.min(w.length-1,i+1)])}O.to=mixc(from,next,A.part());const e=1-Math.exp(-(O.dt||.016)*(O.settle>0?5:1.6));tint=tint?tint.map((c,k)=>mx(c,O.to.col[k],e)):O.cur.col;O.to.col=tint;pin()}
  let last=0,seen=true,dr=0,dw=0;new IntersectionObserver(e=>seen=e.at(-1).isIntersecting).observe(st);
  function frame(n){const dt=Math.min(.05,(n-last)/1e3||.016);last=n;if(seen&&!document.hidden){const a=O.cam,f=frameCam();if(flying){const k=1-Math.exp(-dt*5);a.yaw+=(flying.yaw-a.yaw)*k;a.pitch+=(flying.pitch-a.pitch)*k;if(Math.abs(flying.yaw-a.yaw)+Math.abs(flying.pitch-a.pitch)<.002)flying=null}
    const up=O.round?.17*clamp((a.pitch-.4)/1):0;a.tx=Math.cos(a.yaw)*up+(f.sx||0)*clamp((1-a.pitch)/.6);a.tz=Math.sin(a.yaw)*up;a.fov+=((O.round?.52:.74)-a.fov)*.12;a.dist+=(f.dist*(1+(O.round?(O.W<O.H*.8?1.36:1.08)+.22*clamp((820-O.H)/130):.3)*clamp((a.pitch-.3)/1.1))-a.dist)*.12;a.ty+=(f.ty*(1-clamp((a.pitch-.3)/.8))-a.ty)*.12;
    if(!O.round&&st.classList.contains('idle')&&!flying){dr+=dt;const w=Math.sin(dr*.045)*.14;a.yaw+=w-dw;dw=w}O.fast=A.playing()?2.5:1;if(A.playing()&&!A.mine())glide();else tint=null;if(sky){const q=1-Math.exp(-dt*(A.playing()?1.1:5)),Y=O.sky;paperNow();for(const k of['hue','hue2','deep'])Y[k]=mx(Y[k],sky[k],Y.glow<.02?1:q);Y.glow+=(sky.glow-Y.glow)*q}O.step(dt);draw()}if(!still)requestAnimationFrame(frame)}
  Object.assign(O.cam,VIEW.barrel,frameCam(),{tx:0,tz:0,fov:.52});new ResizeObserver(()=>{O.size();if(S.a){strip();if(still)draw()}}).observe(st);document.fonts?.load('15px Jost').then(()=>S.a&&!A.mine()&&strip());
  if(!still)requestAnimationFrame(frame);window.__O=O;return{paint,build,at:i=>{live=false;A.play(false);if(A.mine())$('mode').querySelector('[data-m=cast]').click();A.setT(i)}}}
