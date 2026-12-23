// The top of the page: the 3D ocean and everything you touch around it. app.js owns the forecast and the clock.
import {Ocean,BREAKS,clamp} from './ocean.js?v=9';
import * as M from './surf.js?v=9';
const $=i=>document.getElementById(i),low=s=>s.toLowerCase(),rad=Math.PI/180,still=matchMedia('(prefers-reduced-motion:reduce)').matches,hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
// the water wears the rating: the same five colours as the week, the spot names and the list below
const RAMP={flat:['#a99684','#bba896','#c9b9a8'],poor:['#6f4433','#93604a','#ab7a63'],fair:['#cf7f3f','#e59a5c','#eab07d'],good:['#6479c4','#7d91d6','#98a9e0'],great:['#22387f','#2c469f','#5169b8']};
const tideQ=ft=>clamp((ft+.5)/10.5),tideName=v=>v<.28?'low tide':v>.72?'high tide':'mid tide';
// the sky: a light wash for the hour. Blue when clear, grey under cloud and rain, orange and pink around sunrise and sunset, violet at night
const mx=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),ez=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
// each sky is top then horizon, for the light page and the dark one
const SKY={light:{blue:['#b4d1e9','#e4ebe9'],grey:['#c6c9cf','#e0deda'],rain:['#aeb7c4','#d0d1d3'],night:['#a9aed6','#d8cfe0'],set:['#e2a3c1','#ffbd8c'],rise:['#dcb6d8','#ffcda6'],dull:['#cdb6c0','#eacdbb']},
 dark:{blue:['#1a3552','#33505f'],grey:['#1e232d','#31353e'],rain:['#161c27','#28303c'],night:['#080c1c','#1a2040'],set:['#3a1f49','#a5513c'],rise:['#2c2450','#8a5145'],dull:['#28222f','#4b3834']}};for(const m in SKY)for(const k in SKY[m])SKY[m][k]=SKY[m][k].map(hex);
export function skyAt(at,sun,cloud,rain,dark){const[u,d]=sun,K=SKY[dark?'dark':'light'],c=clamp((cloud??35)/100),w=clamp(((rain??0)-35)/50),up=ez(u-3000,u+600,at)*(1-ez(d-300,d+4200,at)),g=t=>Math.exp(-(((at-t)/2900)**2)),mute=clamp(ez(.8,1,c)*.7+w*.6),a=g(d),b=g(u);
  const L=[0,1].map(i=>{let x=mx(K.blue[i],K.grey[i],ez(.45,.95,c));x=mx(x,K.rain[i],w);x=mx(K.night[i],x,up);x=mx(x,mx(K.set[i],K.dull[i],mute),a);return mx(x,mx(K.rise[i],K.dull[i],mute),b)});
  // the sun comes up over the water, on the right, and goes down behind the land. After dark it is the moon, in its real phase
  const day=at>u-1500&&at<d+1500,f=day?(at-u)/(d-u):at>=d?(at-d)/(86400-(d-u)):(at-d+86400)/(86400-(d-u)),low=Math.max(a,b),moon=((at-947182440)/2551442.9)%1,show=(1-ez(.7,1,c)*.85)*(1-w*.9);
  return{top:L[0],mid:L[1],orb:day?mx(dark?[1,.86,.62]:[1,.95,.78],dark?[1,.56,.36]:[1,.47,.34],low):dark?[.98,.95,.88]:[1,.99,.95],cloud:mx(mx(dark?[.36,.4,.48]:[1,1,1],dark?[.75,.38,.36]:[1,.78,.74],low*(1-mute)),dark?[.13,.16,.21]:[.66,.69,.74],Math.max(w,(1-up)*(1-low)*(dark?.7:.25))),
   sun:[.88-.76*f,.53+.3*Math.sin(Math.PI*clamp(f)),show*(day?1:.95),day?-1:moon],air:[c,(1-up)*(1-.7*low)]}}
const extra=(s,c)=>c.ft<.8?'':s.shut>.5?', closing out':s.soft>.45?', too much tide':'';
// the stoke meter, shrunk to an underline. Hover for the word
const mini=k=>{const d='M0 6'+Array.from({length:6},(_,i)=>{const x=i*5,h=1+i*.95;return `C${x+2.3} 6 ${x+1.5} ${6-h} ${x+2.7} ${6-h}S${x+3} 6 ${x+5} 6`}).join(''),p=o=>`<path d="${d}" fill="none" stroke="currentColor" ${o}/>`;return `<svg viewBox="0 0 30 6" role="img" aria-label="Stoke: ${k.word}"><title>${k.word}</title><clipPath id="sk"><rect y="-2" width="${(k.n+1)*5}" height="10"/></clipPath>${p('stroke-width=".7" stroke-opacity=".25"')}${p('stroke-width="1.1" clip-path="url(#sk)"')}<rect y="-6" width="30" height="16" fill="transparent"/></svg>`};

/* A = {spots, spot, hour(s), week(s), N, T0, t, setT, nowI, best, pick, play, playing, mine, setMine, wind(o,s), wd, h1, hN} */
export function stage(A){
  let O=null;try{O=new Ocean($('gl'))}catch(e){return null}
  const VIEW={barrel:{yaw:-1.16,pitch:.17},bird:{yaw:-Math.PI/2,pitch:1.5}};let flying=null,view='barrel',live=true,S={},sky=null;
  const heaven=()=>{const D=M.INK.dark;O.bg=hex(M.INK.bg);O.dark=D;sky=A.sky(A.spot(),live&&!A.mine()&&A.t()===A.nowI());if(still||!O.sky.set||O.wasDark!==D){O.sky=structuredClone(sky);O.sky.set=1;O.wasDark=D}$('stage').style.setProperty('--sky',`rgb(${sky.top.map(x=>x*255|0)})`)};
  const frameCam=()=>{const a=O.W/O.H;if(!O.round)return{dist:a<1?2.2:1.85,ty:.07,sx:.2};return a<.8?{dist:3.5,ty:.05,sx:.34}:a<1.3?{dist:2.9,ty:.06,sx:.12}:{dist:Math.max(2.25,5.45/a),ty:-.075-.065*clamp((820-O.H)/130)}};
  function target(){const s=A.spot(),a=A.hour(s),b=BREAKS[s.id]||BREAKS.fortunes,p=a.h.sw[0],q=a.h.sw[1],w=a.w,wind=.7*w.s+.3*Math.max(w.g||0,w.s),o=a.off;
    return{a,c:{ft:a.h.ft,T:a.h.T||8,wind,windA:M.ang(w.d,s.facing)*rad,tide:tideQ(a.td.ft),swellA:p?clamp(M.ang(p.d,s.facing),-65,65)*rad:0,ft2:q?Math.min(q.ft,a.h.ft):0,T2:q?q.p:7,A2:q?M.ang(q.d,s.facing)*rad:0,bk:b,size:s.size,pk:b.peaks,bz:[b.shore,b.shift,b.wedge],col:M.INK.dark?(c=>[mx(c,[0,0,.1],.2),c,mx(c,[1,1,1],.14)])(hex(M.COLOR[a.word])):RAMP[a.word].map(hex)}}}
  function paint(){const s=A.spot(),{a,c}=target();O.set(c);heaven();S={a,c,s,sw:a.h.sw.filter((p,i)=>p.h>.15&&p.k>.15&&(!i||p.p>=4&&p.ft>a.h.ft*.16)).slice(0,3)};const sh=Ocean.shape(c),mine=!!A.mine(),miss=mine&&a.h.sw[0]&&a.h.sw[0].k<.3;
    $('nm').textContent=s.name;$('ds').innerHTML=`${a.h.ft<.5?'flat':`${M.range(a.h.ft)} ft, ${M.body(a.h.ft)}`}${extra(sh,c)}${miss?', swell misses it':''}<br>${A.wind(a.off,a.w.s)}, ${tideName(c.tide)}`;
    if(!mine){$('when').textContent=`${A.wd(a.at)} ${A.h1(a.at)}`;$('slide').value=A.t();$('slide').setAttribute('aria-valuetext',$('when').textContent)}
    $('try').hidden=!mine;$('slidew').hidden=mine;$('ctl').style.visibility=mine?'hidden':'';$('mode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.m==='try')===mine));
    for(const b of $('spots').children){const z=A.spots().find(x=>'s-'+x.id===b.id),on=z===s;on?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current');b.querySelector('svg,i')?.remove();b.insertAdjacentHTML('beforeend',on?mini(M.stoke(s,a)):`<i style="--c:${M.COLOR[A.hour(z).word]}"></i>`)}
    if(!mine)strip();if(still){O.cur=null;O.set(c);O.step(2);draw()}}
  function build(){$('spots').innerHTML=A.spots().map(s=>`<button class="q" id="s-${s.id}" title="${s.name}">${s.short||s.name}</button>`).join('');$('slide').max=A.N()-1}
  /* the week: bar height is surf height, colour is the rating */
  function strip(){const cv=$('strip'),r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;const W=r.width,H=r.height;cv.width=W*d;cv.height=H*d;const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);
    const N=A.N(),a=A.week(A.spot()),b=H-21,x=i=>i/(N-1)*W,mx=Math.max(6,...a.map(p=>p.h.ft)),y=v=>Math.max(1.5,v/mx*(b-6)),n=Math.floor(W/3.2);for(let k=0;k<=n;k++){const i=k/n*(N-1),j=Math.floor(i),f=i-j,p=a[j],q=a[Math.min(N-1,j+1)];g.strokeStyle=M.COLOR[p.word];g.lineWidth=1.7;g.beginPath();g.moveTo(k*3.2+.8,b);g.lineTo(k*3.2+.8,b-y(p.h.ft*(1-f)+q.h.ft*f));g.stroke()}
    g.fillStyle=M.INK.soft;g.font='15px Jost,sans-serif';g.textAlign='center';const m=[0];for(let i=1;i<N;i++)if(+A.hN(A.T0()+i*3600)%24===0)m.push(i);m.push(N-1);for(let k=0;k<m.length-1;k++)if(x(m[k+1])-x(m[k])>30)g.fillText(A.wd(A.T0()+(m[k]+1)*3600),(x(m[k])+x(m[k+1]))/2,H-4);
    const X=clamp(x(A.t()),1,W-1);g.strokeStyle=g.fillStyle=M.INK.ink;g.lineWidth=1.5;g.beginPath();g.moveTo(X,0);g.lineTo(X,b+2);g.stroke();g.beginPath();g.arc(X,3.5,3.5,0,7);g.fill()}
  $('spots').onclick=e=>{const b=e.target.closest('button');if(b)A.pick(b.id.slice(2))};
  $('slide').oninput=e=>{live=false;A.setT(+e.target.value)};
  $('play').onclick=()=>{live=false;A.play(!A.playing())};$('now').onclick=()=>{A.play(false);A.setT(A.nowI());live=true};$('best').onclick=()=>{live=false;A.play(false);A.setT(A.best(A.spot()))};
  /* your own conditions: one swell, wind and tide, run through the same model as the forecast, everywhere on the page */
  let Y=null;const DIAL=[['h','swell',0,20,.5,v=>v+' ft'],['T','period',4,18,1,v=>v+' s'],['sd','swell from',30,215,5,M.card],['wind','wind',0,35,1,v=>v+' mph'],['wd','wind from',0,355,5,M.card],['tide','tide',0,1,.05,v=>tideName(v).replace(' tide','')]];
  $('try').innerHTML=DIAL.map(([k,n,a,b,s])=>`<div><label for="d-${k}"><span>${n}</span><output id="o-${k}"></output></label><input type="range" id="d-${k}" min="${a}" max="${b}" step="${s}"></div>`).join('');
  const dial=()=>{for(const[k,,,,,f]of DIAL){$('d-'+k).value=Y[k];$('o-'+k).textContent=f(Y[k])}};
  $('try').oninput=e=>{Y[e.target.id.slice(2)]=+e.target.value;dial();A.setMine({...Y})};
  $('mode').onclick=e=>{const b=e.target.closest('button');if(!b)return;live=false;A.play(false);if(b.dataset.m==='try'){if(A.mine())return;const a=A.hour(A.spot()),p=a.h.sw[0];Y={h:Math.round(clamp((p?.h||.3)*3.28,0,20)*2)/2,T:Math.round(clamp(p?.p||8,4,18)),sd:Math.round((p?.d??130)/5)*5,wind:Math.round(a.w.s),wd:Math.round(a.w.d/5)*5%360,tide:Math.round(tideQ(a.td.ft)*20)/20};dial();A.setMine({...Y})}else A.setMine(null)};
  /* turning it: only a drag or the two locks move the view */
  const lock=v=>{view=v;document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))},fly=k=>{const v=VIEW[k],a=O.cam;a.yaw=v.yaw+Math.atan2(Math.sin(a.yaw-v.yaw),Math.cos(a.yaw-v.yaw));flying={...v};lock(k);if(still){Object.assign(a,v);draw()}};lock('barrel');
  document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>fly(b.dataset.v));
  const gl=$('gl');let pt=null,moved=0;gl.addEventListener('pointerdown',e=>{pt=[e.clientX,e.clientY];moved=0;gl.setPointerCapture(e.pointerId)});
  gl.addEventListener('pointermove',e=>{if(!pt)return;const a=O.cam,dx=e.clientX-pt[0],dy=e.clientY-pt[1];if(!moved&&Math.abs(dx)+Math.abs(dy)<5)return;moved=1;flying=null;a.yaw+=dx*.006;if(e.pointerType==='mouse'||Math.abs(dy)<Math.abs(dx)*3)a.pitch=clamp(a.pitch+dy*.004,.08,1.5);pt=[e.clientX,e.clientY];if(view)lock(null);if(still)draw()});
  gl.addEventListener('pointerup',e=>{if(pt&&!moved){const r=gl.getBoundingClientRect();O.poke(e.clientX-r.left,e.clientY-r.top)}pt=null});gl.addEventListener('pointercancel',()=>pt=null);
  /* full screen: no circle, just water. The words step back when the mouse rests, and the screen stays awake */
  const st=$('stage');let rest,wl;const wake=()=>{st.classList.remove('idle');clearTimeout(rest);if(st.classList.contains('full'))rest=setTimeout(()=>st.classList.add('idle'),3200)};
  const awake=async on=>{try{if(on)wl=await navigator.wakeLock?.request('screen');else{await wl?.release();wl=null}}catch{}};
  const wide=on=>{if(on===st.classList.contains('full'))return;st.classList.toggle('full',on);st.classList.toggle('pin',on&&!document.fullscreenElement);O.round=on?0:1;Object.assign(O.cam,frameCam());$('full').title=on?'Leave full screen':'Full screen';if(on){scrollTo(0,0);fly('barrel')}awake(on);wake()};
  $('full').onclick=async()=>{if(st.classList.contains('full')){if(document.fullscreenElement)await document.exitFullscreen();wide(false)}else{try{await document.documentElement.requestFullscreen()}catch{}wide(true)}};
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)wide(false)});addEventListener('keydown',e=>{if(e.key==='Escape'&&st.classList.contains('pin'))wide(false)});for(const k of['pointermove','pointerdown','keydown'])st.addEventListener(k,wake);
  const big=()=>innerHeight>=screen.height-1&&innerWidth>=screen.width-1&&screen.width>900;let was=big();addEventListener('resize',()=>{const b=big();if(b!==was){was=b;if(!document.fullscreenElement)wide(b)}});
  setInterval(()=>{if(S.a)heaven();if(live&&!A.mine()&&!A.playing()&&A.t()!==A.nowI())A.setT(A.nowI())},6e4);
  /* the rim: where the wind and each swell come from */
  const ov=$('ov'),g=ov.getContext('2d');
  function ring(){const d=O.dpr,W=O.W,H=O.H;if(ov.width!==gl.width||ov.height!==gl.height){ov.width=gl.width;ov.height=gl.height}g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);if(!O.round||!S.a)return;const c=O.cur,w=S.a.w;g.lineCap=g.lineJoin='round';
    const P=(a,r)=>O.project(Math.cos(a)*r,0,Math.sin(a)*r),bot=H-$('foot').offsetHeight+4,done=[];
    const poly=(q,col,l)=>{g.beginPath();q.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]));g.strokeStyle=col;g.lineWidth=l;g.stroke()};
    const mark=(h,col,l,s)=>{const a=h+Math.PI;let R=1.03;while(R>.45&&P(a,R+.17)[1]>bot-14)R-=.04;const p=P(a,R+.12),B=P(a,R),C=P(a,R+.16),L=Math.hypot(B[0]-p[0],B[1]-p[1])||1,u=(B[0]-p[0])/L,v=(B[1]-p[1])/L;poly([p,B],col,l);poly([[B[0]-u*8-v*4.5,B[1]-v*8+u*4.5],B,[B[0]-u*8+v*4.5,B[1]-v*8-u*4.5]],col,l);
      g.font='400 15px Jost,sans-serif';const bw=g.measureText(s).width,x0=C[0]-u*bw*.5;let x=clamp(x0,bw/2+14,W-bw/2-14),y=clamp(C[1]-v*12+(Math.abs(x-x0)>12?22:0),W<800?150:40,bot-12);for(const e of done)if(Math.abs(e[0]-x)<(e[2]+bw)/2+10&&Math.abs(e[1]-y)<21)y=e[1]>bot-60?e[1]-22:e[1]+22;done.push([x,y,bw]);
      g.textAlign='center';g.lineWidth=5;g.strokeStyle=sky?`rgba(${mx(sky.mid,O.bg,.35).map(v=>v*255|0)},.85)`:'#f4ede5e6';g.strokeText(s,x,y+5);g.fillStyle=M.INK.ink;g.fillText(s,x,y+5)};
    S.sw.forEach((p,i)=>mark(i?clamp(M.ang(p.d,S.s.facing),-100,100)*rad:c.swellA,M.INK.land,[2.2,1.6,1.1][i],`${(p.h*3.28).toFixed(1)} ft ${Math.round(p.p)}s ${M.card(p.d)}`));if(w.s>1)mark(c.windA,M.INK.ink,1.6,`${w.s}${w.g?`–${w.g}`:''} mph ${M.card(w.d)}`)}
  function draw(){if(O.cur){O.draw();ring()}}
  let last=0,seen=true,dr=0,dw=0;new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(st);
  function frame(n){const dt=Math.min(.05,(n-last)/1e3||.016);last=n;if(seen&&!document.hidden){const a=O.cam,f=frameCam();if(flying){const k=1-Math.exp(-dt*5);a.yaw+=(flying.yaw-a.yaw)*k;a.pitch+=(flying.pitch-a.pitch)*k;if(Math.abs(flying.yaw-a.yaw)+Math.abs(flying.pitch-a.pitch)<.002)flying=null}
    const up=O.round?.17*clamp((a.pitch-.4)/1):0;a.tx=Math.cos(a.yaw)*up+(f.sx||0)*clamp((1-a.pitch)/.6);a.tz=Math.sin(a.yaw)*up;a.fov+=((O.round?.52:.74)-a.fov)*.12;a.dist+=(f.dist*(1+(O.round?1.05+.22*clamp((820-O.H)/130):.3)*clamp((a.pitch-.3)/1.1))-a.dist)*.12;a.ty+=(f.ty*(1-clamp((a.pitch-.3)/.8))-a.ty)*.12;
    if(!O.round&&st.classList.contains('idle')&&!flying){dr+=dt;const w=Math.sin(dr*.045)*.14;a.yaw+=w-dw;dw=w}O.fast=A.playing()?2.2:1;if(sky){const q=1-Math.exp(-dt*2.5),Y=O.sky,moon=sky.sun[3];for(const k of['top','mid','orb','cloud','air'])Y[k]=mx(Y[k],sky[k],q);if((Y.sun[3]<0)!==(moon<0))Y.sun=[sky.sun[0],sky.sun[1],0,moon];Y.sun=mx(Y.sun,sky.sun,q);Y.sun[3]=moon}O.step(dt);draw()}if(!still)requestAnimationFrame(frame)}
  Object.assign(O.cam,VIEW.barrel,frameCam(),{tx:0,tz:0,fov:.52});new ResizeObserver(()=>{O.size();if(S.a){strip();if(still)draw()}}).observe(st);document.fonts?.load('15px Jost').then(()=>S.a&&!A.mine()&&strip());
  if(!still)requestAnimationFrame(frame);window.__O=O;return{paint,build}}
