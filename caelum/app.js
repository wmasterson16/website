{
const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)').matches,TZ='America/New_York',HOUR=36e5,LAT=43.659,LON=-70.258;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('caelum-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('caelum-'+k,JSON.stringify(v))}catch{}}};
const PAL={light:{bg:'#f4ede5',ink:'#3b2219'},dark:{bg:'#0b0c10',ink:'#f1e7dc'}};
const F={wd:new Intl.DateTimeFormat('en-US',{timeZone:TZ,weekday:'long'}),h:new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'numeric',hourCycle:'h23'}),clock:new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'}),md:new Intl.DateTimeFormat('en-US',{timeZone:TZ,month:'numeric',day:'numeric'})};
const wd=t=>F.wd.format(t),md=t=>F.md.format(t),hourOf=t=>{const p=F.h.formatToParts(t);return +p.find(x=>x.type==='hour').value+ +p.find(x=>x.type==='minute').value/60},ck=t=>F.clock.format(t).toLowerCase().replace(/\s/g,''),h1=t=>{const h=Math.round(hourOf(t))%24;return h===12?'noon':h===0?'midnight':(h%12)+(h<12?'am':'pm')};
let S,L,i=0,now=0,end=0,playing=false,mode='all',dark=null,view='front',fly=null,last=0,lastText=0,flat=store.get('flat',0),wx=null,fieldT=0;
const at=j=>L.t0*1e3+j*HOUR,idx=t=>(t/1e3-L.t0)/3600,isNow=()=>Math.abs(i-now)<.02;
/* reading the forecast between its hours */
const get=(a,j)=>{j=clamp(j,0,a.length-1);const k=Math.min(a.length-2,j|0),f=j-k;return a[k]+(a[k+1]-a[k])*f},ang=(a,j)=>{j=clamp(j,0,a.length-1);const k=Math.min(a.length-2,j|0),d=((a[k+1]-a[k]+540)%360)-180;return(a[k]+d*(j-k)+360)%360},near8=['north','northeast','east','southeast','south','southwest','west','northwest'],from=d=>near8[Math.round(d/45)%8],abbr=d=>['N','NE','E','SE','S','SW','W','NW'][Math.round(d/45)%8];
function tide(j){const T=L.tide;for(let k=1;k<T.length;k++)if(j<=T[k][0]){const[a,u]=T[k-1],[b,v]=T[k],f=clamp((j-a)/(b-a));return{ft:u+(v-u)*(1-Math.cos(Math.PI*f))/2,up:v>u,next:T[k]}}return{ft:5,up:false,next:null}}
/* where the sun is, to within a fraction of a degree */
function sunAt(t){const r=Math.PI/180,d=t/864e5-10957.5,g=(357.529+.98560028*d)*r,q=280.459+.98564736*d,l=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*r,e=23.439*r,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),dc=Math.asin(Math.sin(e)*Math.sin(l)),lst=((18.697374558+24.06570982441908*d)*15+LON)*r,H=lst-ra,la=LAT*r,al=Math.asin(Math.sin(la)*Math.sin(dc)+Math.cos(la)*Math.cos(dc)*Math.cos(H)),az=Math.atan2(-Math.sin(H),Math.tan(dc)*Math.cos(la)-Math.sin(la)*Math.cos(H));return{alt:al/r,az}}
/* wet and icy left behind, and snow on the ground, worked out hour by hour once */
let trail=[];function settle(){trail=[];let wet=0,sn=L.sn0||0;for(let j=0;j<L.T.length;j++){const k=kindAt(j),r=L.P[j];wet=clamp(wet*.72+(r>0?.35+r*6:0));if(L.T[j]<30&&wet<.2)wet*=.6;sn+=L.S[j]*(L.T[j]<34?1:.35);sn=Math.max(0,sn-Math.max(0,L.T[j]-32)*.035-r*(k.rain>.6?1.5:0));trail.push([wet,sn])}}
function kindAt(j){const c=L.C[clamp(Math.round(j),0,L.C.length-1)],T=get(L.T,j);let snow=0,sleet=0;if(c>=71&&c<=77||c===85||c===86){snow=clamp((39-T)/5,.06,1)}else if(c===56||c===57||c===66||c===67){sleet=.7}return{snow,sleet,rain:Math.max(0,1-snow-sleet),ice:c===56||c===57||c===66||c===67?1:0,thunder:c>=95}}
function weather(j){const p=j+.5,k=kindAt(p>L.C.length-1?j:p),w={T:get(L.T,j),F:get(L.F,j),DP:get(L.DP,j),P:get(L.P,p),PP:get(L.PP,j),L:get(L.L,j),M:get(L.M,j),H:get(L.H,j),V:get(L.V,j),W:get(L.W,j),G:get(L.G,j),D:ang(L.D,j),PR:get(L.PR,j),R:get(L.R,p),k};w.E=j<L.E.length-1?get(L.E,j):w.T;w.dp=get(L.PR,j)-get(L.PR,Math.max(0,j-3));const a=trail[Math.min(trail.length-1,j|0)],b=trail[Math.min(trail.length-1,(j|0)+1)],f=j%1;w.wet=lerp(a[0],b[0],f);w.sn=lerp(a[1],b[1],f);w.tide=tide(j);return w}
/* where it is raining, on a 64 by 64 sheet over the city */
const hsh=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)},vn=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hsh(a,b),hsh(a+1,b),u),lerp(hsh(a,b+1),hsh(a+1,b+1),u),v)};
const rate=z=>z<7?0:Math.pow(Math.pow(10,z/10)/200,.625)/25.4;
function radar(x,z){const r=L.radar,lon=LON+x/80.4,lat=LAT-z/111.1,u=(lon-r.box[0])/(r.box[2]-r.box[0])*r.w-.5,v=(r.box[3]-lat)/(r.box[3]-r.box[1])*r.h-.5,a=clamp(u|0,0,r.w-2),b=clamp(v|0,0,r.h-2),f=clamp(u-a),g=clamp(v-b),q=r.z,k=b*r.w+a;return lerp(lerp(q[k],q[k+1],f),lerp(q[k+r.w],q[k+r.w+1],f),g)}
function local(j,x,z){const G=L.grid,n=G[0]?.length||0;if(j+.5>n-1)return null;const u=clamp(x/6.44+1,0,1.999),v=clamp(z/6.67+1,0,1.999),a=u|0,b=v|0,f=u-a,g=v-b,q=(s,t)=>get(G[t*3+s],j+.5);return lerp(lerp(q(a,b),q(a+1,b),f),lerp(q(a,b+1),q(a+1,b+1),f),g)}
function field(w){const n=S.fn,d=S.fd,ax=S.adv[0],az=S.adv[1],c=L.C[Math.min(L.C.length-1,Math.round(i+.5))],shower=c>=80&&c<=86?1:clamp((70-w.PP)/60)*.8,rk=L.radar&&!L.stale?clamp(1-(i-now)/.75):0,lo=Math.max(w.L,w.M*.82)/100;const base=w.P,mv=rk>0?((Date.now()/1e3-L.radar.t)+(i-now)*3600)*w.W*1.4*.000447:0,ha=(w.D+180)*Math.PI/180,mx=Math.sin(ha)*mv,mz=-Math.cos(ha)*mv;
  for(let b=0,o=0;b<n;b++)for(let a=0;a<n;a++,o+=4){const x=(a/(n-1)*2-1)*FH,z=(b/(n-1)*2-1)*FH,nn=vn(x*.75-ax*.75+40,z*.75-az*.75+40)*.62+vn(x*2.1-ax*2.1+9,z*2.1-az*2.1+9)*.38;let p=0;
    if(base>.0008){const l=local(i,x,z)??base;p=l*lerp(.55+.9*nn,smooth(.42,.68,nn)*2.6,shower)}
    if(rk>0){const zz=radar(x-mx,z-mz);p=lerp(p,rate(zz)*(.8+.4*nn),rk)}
    const cov=clamp(lo*lerp(.58+.66*nn,1.02+.1*nn,smooth(.80,1,lo))+Math.min(.35,p*3)*(1-lo));
    d[o]=clamp(Math.sqrt(p/1.6))*255;d[o+1]=(lo<.03&&p<.002?0:cov)*255;d[o+2]=0;d[o+3]=255}
  S.u.uF.value.needsUpdate=true}
/* how strongly it is really raining over town by radar, 0 to 1 */
let radarNear=0;function look(){L.stale=!L.radar||Date.now()/1e3-L.radar.t>1800;radarNear=0;if(L.stale)return;let n=0,s=0;for(let a=-2;a<=2;a+=.5)for(let b=-2;b<=2;b+=.5){s+=rate(radar(a,b));n++}radarNear=clamp(Math.sqrt(s/n)*3)}
/* colour: light, dark, or following the sun at the hour on screen */
const MODES=['light','dark','auto'];let theme=store.get('mode','auto');if(!MODES.includes(theme))theme='auto';
const FACE={light:'<circle cx="13" cy="10" r="3.6"/><path d="M13 2.200V4M13 16V17.800M5.200 10H7M19 10H20.800M7.500 4.500L8.800 5.800M17.200 14.200L18.500 15.500M7.500 15.500L8.800 14.200M17.200 5.800L18.500 4.500"/>',dark:'<path d="M14.500 2.600A7.600 7.600 0 1 0 20.600 13.200 8 8 0 0 1 14.500 2.600Z"/>',auto:'<circle cx="13" cy="10" r="7"/><path d="M13 3A7 7 0 0 1 13 17Z" style="fill:var(--ink)"/>'},SAY={light:'Light',dark:'Dark',auto:'Dynamic, follows the sun'};
const face=()=>{$('b-dark').innerHTML=`<svg viewBox="0 0 26 20">${FACE[theme]}</svg>`;$('b-dark').title=SAY[theme];$('b-dark').setAttribute('aria-label',`Theme: ${SAY[theme]}`)};
let D=1,goalD=1;const C=h=>new THREE.Color(h);
function dress(sun){let n=theme==='dark';if(theme==='auto')n=sun.alt<-3.5;goalD=n?1:0;if(n!==dark){dark=n;document.documentElement.toggleAttribute('data-dark',dark);strip()}}
/* one moment: set every dial in the scene */
const WANT={cloud:1,fall:1,wind:0,paint:0,dim:0,heat:0,sea:0,fog:1};const NOW={...WANT};
const SHOW={all:['everything',{}],temp:['temperature',{cloud:.0,fall:0,heat:1,fog:0}],rain:['rain and snow',{cloud:.30,paint:1,dim:.45}],wind:['wind',{cloud:0,fall:0,wind:1,dim:1,fog:0}],cloud:['clouds',{cloud:1.15,fall:0,dim:.8,fog:0}],fog:['fog',{cloud:.0,fall:0,dim:.2}],tide:['tide',{cloud:0,fall:0,dim:.7,sea:1,fog:0}]};
let dayG={};
function light(sun,w){const u=S.u,a=sun.alt,night=1-smooth(-7,3,a),gold=smooth(-8,1,a)*(1-smooth(4,16,a)),day=smooth(-2,14,a);const cl=clamp(w.L/100*.85+w.M/100*.45+w.H/100*.1),clear=1-clamp(cl);
  const al=Math.max(a,2.5)*Math.PI/180;u.uSun.value.set(Math.sin(sun.az)*Math.cos(al),Math.sin(al),-Math.cos(sun.az)*Math.cos(al));
  // direct sun comes straight from the forecast's own number, against what a clear sky would give
  const full=Math.max(30,1000*Math.sin(Math.max(.03,a*Math.PI/180)))*.72,dir=a>-1?clamp(w.R/full)*smooth(-1,4,a):0;
  const warm=C('#fff1dc').lerp(C('#ffb06a'),gold);u.uSunC.value.copy(warm).multiplyScalar(dir*lerp(.75,.95,D));
  const sky=C('#ffffff').lerp(C('#dfe4ec'),cl*.8).lerp(C('#f6cdb8'),gold*.35*(1-cl*.6));const lum=lerp(1.03-.07*cl-.24*dir,.62-.10*cl,D);u.uSky.value.copy(sky).multiplyScalar(lerp(lum,D>.5?.62:.78,night)).lerp(C('#a9bbe6').multiplyScalar(D>.5?.70:.85),night*.45);u.uNight.value=night;
  const p=D;u.uBg.value.copy(C(PAL.light.bg)).lerp(C(PAL.dark.bg),p);u.uInk.value.copy(C(PAL.light.ink)).lerp(C(PAL.dark.ink),p);u.uD.value=D;
  u.uMist.value.copy(C('#f1efec').lerp(C('#c9ced6'),cl*.5).lerp(C('#f6d6c2'),gold*.4)).lerp(C('#59627a'),night).lerp(C('#3c4356'),night*D);
  const storm=clamp(w.P*2.6);u.uCloudHi.value.copy(C('#ffffff').lerp(C('#ffe1cb'),gold*.6)).lerp(C('#c9d0da'),storm*.55).lerp(C('#76829c'),night*.92);
  u.uCloudLo.value.copy(C('#c9cfd8').lerp(C('#e2a59a'),gold*.5)).lerp(C('#87909f'),storm*.75).lerp(C('#1d2230'),night*.95);u.uGlow.value.copy(C('#e08a4a')).multiplyScalar(night*.20);
  // the sky behind: only a glow, orange at sunrise, pink at sunset
  const am=sun.az<Math.PI&&sun.az>0,g=am?'255,158,92':'244,128,150';$('sky').style.background=`radial-gradient(75% 62% at ${50+(am?18:-18)}% 46%,rgba(${g},${(gold*(.30-.16*cl)).toFixed(3)}),transparent 72%),radial-gradient(60% 55% at 50% 52%,${D>.5?`rgba(80,104,160,${(.20+.1*clear).toFixed(3)})`:`rgba(255,255,255,${(.55*clear+.1).toFixed(3)})`},transparent 75%)`}
function set(j,words=true){i=clamp(j,now,end);wx=weather(i);const w=wx,sun=sunAt(at(i)),u=S.u;S.sunNow=sun;dress(sun);light(sun,w);
  u.uTemp.value=w.T;u.uEast.value=w.E;u.uTide.value=(w.tide.ft-5.26)*.3048;u.uWet.value=w.wet;u.uSnowD.value=clamp(w.sn/1.2);u.uGust.value=w.G;u.uIce.value=w.k.ice;
  const a=(w.D+180)*Math.PI/180,k=w.G/30;u.uWind.value.set(Math.sin(a)*k,-Math.cos(a)*k);const v=clamp(w.V,.05,15);S.fog=clamp(1-Math.log(v/.12)/Math.log(9/.12))**1.9;
  const amt=w.P>.0008?clamp(.30+Math.sqrt(w.P)*1.15):0,rk=L.stale||!L.radar?0:clamp(1-(i-now)/.75)*radarNear;S.amt={rain:Math.max(amt,rk*.8)*w.k.rain,snow:amt*Math.min(1,w.k.snow*1.6),sleet:amt*w.k.sleet};
  const spread=clamp((w.T-w.DP)/22);u.uBase.value=lerp(.80,1.12,spread)+.22*clamp((w.M-w.L)/100);u.uTopC.value=u.uBase.value+.30+.14*Math.max(w.L,w.M*.5)/100+clamp(w.P*1.4)*.12;u.uMid.value=0;u.uHigh.value=w.H/100;S.thunder=w.k.thunder;const mo=+new Intl.DateTimeFormat('en-US',{timeZone:TZ,month:'numeric'}).format(at(i));u.uSeason.value=mo>=11||mo<=4?1:0;
  pin();if(words)text(w,at(i),sun)}
/* plain words */
const cap=s=>s[0].toUpperCase()+s.slice(1);
function fall(w){const p=w.P,k=w.k;if(p<.003)return'';const n=k.ice?'freezing rain':k.sleet>.3?'sleet':k.snow>.75?'snow':k.snow>.05?'rain mixing with snow':'rain';if(p<.012)return n==='rain'?'drizzle':n==='snow'?'flurries':'light '+n;return(p<.10?'light ':p<.30?'steady ':'heavy ')+n}
const gustW=g=>g<9?'barely any wind':g<20?'a light breeze':g<32?'breezy':g<45?'windy':g<58?'hard gusts':'damaging gusts';
function skyW(w,sun){const c=Math.max(w.L,w.M*.9,w.H*.55),d=sun.alt>-1;return w.V<.6?'thick fog':w.V<2.5&&w.P<.05?'foggy':c<18?(d?'clear and sunny':'clear'):c<45?(d?'mostly sunny':'mostly clear'):c<78?'partly cloudy':'cloudy'}
const soon=(t,ref)=>md(t)===md(ref)?h1(t):`${h1(t)} ${wd(t)}`;
const rainy=j=>L.P[j]>.008;
function next(j){let k=Math.floor(j)+1;const wet=rainy(Math.min(L.P.length-1,Math.ceil(j+.01)));if(wet){for(;k<L.P.length-3;k++)if(!rainy(k)&&!rainy(k+1)&&!rainy(k+2))return{wet,j:k-1};return{wet,j:null}}for(;k<L.P.length;k++)if(rainy(k))return{wet,j:k-1};return{wet,j:null}}
function text(w,t,sun){const W=$('when'),T=isNow()?Date.now():t;W.querySelector('span').textContent=isNow()?`${wd(T)} ${ck(T)}`:`${wd(t)} ${ck(Math.round(t/6e5)*6e5)}`;W.className=isNow()?'now':'';W.title=isNow()?'Right now':'Forecast';
  let f=fall(w);if(isNow()&&!L.stale){let m=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)m=Math.max(m,rate(radar(a,b)));if(!f&&m>.01)f='light rain'}
  const s=skyW(w,sun),fog=w.V<2.5&&f?' and fog':'',wind=gustW(w.G);$('l1').textContent=cap(f?f+fog:s)+(w.G<9?', '+wind:w.G<20?', '+wind+' from the '+from(w.D):w.G<45?', '+wind+' out of the '+from(w.D):', '+wind+' from the '+from(w.D))+'.';
  const n=next(i);let l2='';if(n.wet&&n.j!=null){let tot=0;for(let k=Math.ceil(i+.01);k<=n.j;k++)tot+=L.P[k];const sn=w.k.snow>.7;l2=n.j-i<.5?'Letting up now.':`${sn?'Snow':'Rain'} until about ${soon(at(n.j),t)}, ${tot<.1?'not much more':`${tot<1?tot.toFixed(1).replace(/^0/,''):tot.toFixed(1)} ${tot>=.95&&tot<1.05?'inch':'inches'} more`}.`}else if(f&&!n.wet)l2='Letting up now.';else if(!n.wet)l2=n.j!=null?`Dry until about ${soon(at(n.j),t)}, then ${kindAt(n.j+1).snow>.6?'snow':'rain'}.`:'Dry for the rest of the week.';$('l2').textContent=l2;
  const al=L.alerts.filter(a=>t/1e3>=a[1]&&t/1e3<a[2]),q=$('l3');let l3='';if(al.length)l3=al.map((a,k)=>`${k?a[0].toLowerCase():a[0]} until ${soon(a[2]*1e3,t)}`).join(', ')+'.';else if(w.sn>.3)l3=`About ${w.sn<1.5?'an inch':Math.round(w.sn)+' inches'} of snow on the ground.`;else if(w.T<=32&&w.wet>.25)l3='Wet streets are freezing.';else if(w.tide.next&&mode==='tide')l3=`${w.tide.up?'High':'Low'} tide ${w.tide.next[1].toFixed(1)} ft at ${ck(at(w.tide.next[0]))}.`;q.textContent=l3;q.classList.toggle('warn',!!al.length);
  $('w0').textContent=f||s;$('w1').textContent=Math.round(w.T)+'°';const pr=w.dp>1?'rising':w.dp<-1?'falling':'steady';
  $('w2').innerHTML=[['feels like',Math.round(w.F)+'°'],[`gusts<span>, ${from(w.D)}</span>`,Math.round(w.G)+' mph'],['<span>chance of </span>rain',Math.round(w.PP)+'%'],['visibility',w.V<1?w.V.toFixed(1)+' mi':w.V>=10?'10+ mi':Math.round(w.V)+' mi'],[`tide<span>, ${w.tide.up?'coming in':'going out'}</span>`,w.tide.ft.toFixed(1)+' ft'],[`pressure<span>, ${pr}</span>`,(w.PR*.02953).toFixed(1)+' in']].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');$('wx').hidden=false;
  if(S.signEl)S.signEl.textContent=(Math.floor(performance.now()/3200)%2&&!playing)?Math.round(w.T)+'°':isNow()?ck(T).replace(/[ap]m/,''):playing?Math.round(w.T)+'°':ck(t).replace(/[ap]m/,'');
  $('slide').value=i-now;$('slide').setAttribute('aria-valuetext',`${wd(t)} ${h1(t)}, ${Math.round(w.T)} degrees, ${f||s}`)}
/* the week along the bottom */
let base=null;const css=c=>'#'+c.getHexString();
function strip(){const cv=$('strip'),r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width||!L)return;const W=r.width,H=r.height,g=cv.getContext('2d'),ink=dark?'#f1e7dc':'#3b2219',soft=dark?'#a8a09c':'#75564a';cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);const b=H-33,n=Math.floor(W/4),x=j=>(j-now)/(end-now)*W;let lo=1e9,hi=-1e9;for(let j=Math.floor(now);j<=end;j++){lo=Math.min(lo,L.T[j]);hi=Math.max(hi,L.T[j])}lo-=4;
  const M={all:w=>[(w.T-lo)/(hi-lo),heat(w.T)],temp:w=>[(w.T-lo)/(hi-lo),heat(w.T)],rain:w=>[clamp(Math.sqrt(w.P/.45)),wetC(w.P)],wind:w=>[clamp(w.G/60),C(ink)],cloud:w=>[clamp(w.L/100*.6+w.M/100*.25+w.H/100*.15),C(dark?'#c3cbe0':'#7d8798')],fog:w=>[clamp(1-Math.log(clamp(w.V,.07,15)/.07)/Math.log(15/.07)),C(dark?'#b9c0d0':'#8b909c')],tide:w=>[clamp((w.tide.ft+2)/14),C(dark?'#7fb0e8':'#3f74b8')]}[mode];
  for(let k=0;k<n;k++){const j=lerp(now,end,k/(n-1)),w=weather(j),X=k*4+1.2,[v,c]=M(w),hh=3+clamp(v)*(b-(mode==='all'?26:8));if(!dark){g.strokeStyle=ink;g.lineWidth=3;g.globalAlpha=.16;g.beginPath();g.moveTo(X,b);g.lineTo(X,b-hh);g.stroke()}g.globalAlpha=1;g.strokeStyle=css(c);g.lineWidth=2;g.beginPath();g.moveTo(X,b);g.lineTo(X,b-hh);g.stroke();
    if(mode==='all'&&w.P>.004){const sn=w.k.snow>.5;g.globalAlpha=.9;g.strokeStyle=g.fillStyle=dark?'#a9c4f2':'#3d5c9c';const q=Math.ceil(clamp(w.P/.32)*4);for(let y=0;y<q;y++){if((k+y)%2)continue;if(sn){g.beginPath();g.arc(X,3+y*5,1.2,0,7);g.fill()}else{g.lineWidth=1;g.beginPath();g.moveTo(X+1,1+y*5);g.lineTo(X-.5,5+y*5);g.stroke()}}}}
  g.globalAlpha=1;const c=dark?'#6d7794':'#3a4260';let run=0;for(let k=0;k<W;k+=2){const s=sunAt(at(lerp(now,end,k/W))).alt>-.8;g.fillStyle=s?(dark?'#c3cbe0b8':c+'1c'):(dark?c+'30':c+'8c');g.fillRect(k,b+5,2,2.5)}
  g.fillStyle=soft;g.font='15px Jost,sans-serif';g.textAlign='center';const Q=[now];for(let j=Math.ceil(now);j<end;j++)if(hourOf(at(j))<.5)Q.push(j);Q.push(end);for(let k=0;k<Q.length-1;k++){const a=x(Q[k]),z=x(Q[k+1]),t=at((Q[k]+Q[k+1])/2);let u=-99,v=99;for(let j=Math.ceil(Q[k]);j<=Q[k+1];j++){u=Math.max(u,L.T[j]);v=Math.min(v,L.T[j])}const full=z-a>120;if(z-a>34)g.fillText(full?`${wd(t)}  ${Math.round(u)}° ${Math.round(v)}°`:wd(t).slice(0,3),(a+z)/2,H-5)}
  base=base||document.createElement('canvas');base.width=cv.width;base.height=cv.height;base.getContext('2d').drawImage(cv,0,0);base.b=b;pin()}
function pin(){const cv=$('strip');if(!base||base.width!==cv.width)return;const d=Math.min(2,devicePixelRatio||1),W=cv.width/d,g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.drawImage(base,0,0);g.setTransform(d,0,0,d,0,0);const X=clamp((i-now)/(end-now)*W,3.5,W-3.5);g.strokeStyle=g.fillStyle=dark?'#f1e7dc':'#3b2219';g.lineWidth=1.5;g.beginPath();g.moveTo(X,0);g.lineTo(X,base.b+3);g.stroke();g.beginPath();g.arc(X,3.5,3.5,0,7);g.fill()}
/* what to show, and the scale that goes with it */
function keys(){$('k-show').innerHTML=Object.keys(SHOW).map(k=>`<button data-k="${k}" aria-pressed="${mode===k}">${SHOW[k][0]}</button>`).join('');const grad=f=>`linear-gradient(90deg,${Array.from({length:12},(_,k)=>css(f(k/11))).join(',')})`,row=(a,g,b)=>`${a}<i style="background:${g}"></i>${b}`,ink=dark?'#f1e7dc':'#3b2219';
  $('leg').innerHTML=mode==='rain'?row('light',grad(k=>wetC(k*k*.9)),'heavy'):mode==='wind'?row('calm',`linear-gradient(90deg,transparent,${ink})`,'60 mph'):mode==='cloud'?row('clear',`linear-gradient(90deg,transparent,${dark?'#c3cbe0':'#7d8798'})`,'covered'):mode==='fog'?row('15 mi',`linear-gradient(90deg,transparent,${dark?'#b9c0d0':'#8b909c'})`,'can’t see'):mode==='tide'?row('low',`linear-gradient(90deg,transparent,${dark?'#7fb0e8':'#3f74b8'})`,'high'):row('0°',grad(k=>heat(k*95)),'95°')}
function pickMode(k){mode=k;Object.assign(WANT,{cloud:1,fall:1,wind:0,paint:0,dim:0,heat:0,sea:0,fog:1},SHOW[k][1]);keys();strip();set(i)}
$('k-show').onclick=e=>{const b=e.target.closest('button');if(b){pickMode(b.dataset.k);$('k-show').querySelector(`[data-k="${mode}"]`).focus({preventScroll:true})}};
/* names over the city */
const PLACES=[['East End',.93,-.93,.17],['West End',-1.05,.62,.17],['Old Port',.40,.30,.12],['Back Cove',-.55,-1.45,.03],['South Portland',1.35,1.35,.10],['Bayside',.05,-.55,.10]];let tagE=[];
function tags(){const e=$('tags');e.innerHTML='';const add=(c,t,p)=>{const s=document.createElement('span');s.className=c;s.textContent=t;e.append(s);tagE.push({s,p,c});return s};for(const[t,x,z,y]of PLACES)add('place',t.toLowerCase(),{x,y,z});add('n','N',{x:0,y:0,z:-R*1.045});S.signEl=add('sign','',S.sign)}
function moveTags(){for(const{s,p,c}of tagE){const[X,Y,z]=S.to2(p),w=s.offsetWidth,ok=z<1&&X>10&&X<S.w-w&&Y>20&&Y<S.hh-130;s.style.transform=`translate(${(X-w/2).toFixed(1)}px,${(Y-(c==='sign'?30:10)).toFixed(1)}px)`;s.style.opacity=!ok?0:c==='sign'?(S.view.zoom>1.35?.96:0):c==='n'?(flat?0:.8):mode==='wind'||S.view.zoom>4?0:clamp((mode==='all'?.55:.75)*(1-S.fog*.6))}}
/* moving around */
const LOCK={front:{yaw:.6,pitch:.36,zoom:1,x:0,z:0,lift:0},low:{yaw:.80,pitch:.085,zoom:2.5,x:.10,z:-.02,lift:.24},bird:{yaw:0,pitch:1.5,zoom:1,x:0,z:0,lift:0}};let drift=0;
const lock=v=>{view=v;for(const k of['front','low','bird'])$('b-'+k).setAttribute('aria-pressed',v===k)},settleYaw=()=>{S.view.yaw=Math.atan2(Math.sin(S.view.yaw+S.drift),Math.cos(S.view.yaw+S.drift));S.drift=0;drift=0};
const goto=v=>{settleYaw();fly={...LOCK[v]};lock(v);if(still){Object.assign(S.view,fly);fly=null}};
function clockIn(){now=clamp(idx(Date.now()),0,L.T.length-30);end=Math.min(L.T.length-1.01,now+168);$('slide').max=end-now}
const run=v=>{playing=v;$('b-play').classList.toggle('on',v);$('b-play').title=v?'Pause':'Play the week';$('b-play').setAttribute('aria-label',$('b-play').title)};
let flash=0,flashNext=3;
function step(dt){const u=S.u;S.t+=dt;const k=1-Math.exp(-dt*3.4);for(const q in WANT)NOW[q]+=(WANT[q]-NOW[q])*k;
  if(Math.abs(D-goalD)>.002){D+=(goalD-D)*(1-Math.exp(-dt*3.2));if(Math.abs(D-goalD)<=.002)D=goalD;light(S.sunNow,wx)}
  u.uVeil.value=NOW.cloud;u.uPaint.value=NOW.paint;u.uDim.value=NOW.dim;u.uHeat.value=NOW.heat;u.uSea.value=NOW.sea;u.uFog.value=S.fog*NOW.fog*(mode==='fog'?1.15:1);u.uRain.value=S.amt.rain*NOW.fall;u.uSnow.value=S.amt.snow*NOW.fall;u.uSleet.value=S.amt.sleet*NOW.fall;u.uCars.value=1;
  const a=(wx.D+180)*Math.PI/180,sp=(.010+wx.W*.0022)*(playing?3.2:1);S.adv[0]+=Math.sin(a)*sp*dt;S.adv[1]-=Math.cos(a)*sp*dt;u.uAdv.value.set(S.adv[0],S.adv[1]);
  if(S.thunder&&!still){flashNext-=dt;if(flashNext<0){flash=1;flashNext=2+Math.random()*7}}flash*=Math.exp(-dt*7);u.uFlash.value=flash;
  if((fieldT-=dt)<=0){fieldT=.06;field(wx)}
  const h=hourOf(at(i)),rush=clamp(.10+.75*Math.exp(-(((h-8)/1.7)**2))+.85*Math.exp(-(((h-17)/2)**2))+.45*smooth(6,9,h)*(1-smooth(19,23,h)));S.drive(dt*(playing?2:1),rush);S.wind(dt,wx,NOW.wind)}
let slow=0;function tick(ts){requestAnimationFrame(tick);const raw=ts-last;if(S?.ready&&!document.hidden&&raw<400){slow+=((raw>30?1:-.6));slow=Math.max(0,slow);if(slow>45){slow=0;const d=S.d||1;if(d>.9)S.q=Math.max(.85,d*.78)}}const dt=Math.min(.05,(ts-last)/1000||.016);last=ts;if(!L||!S.ready||document.hidden)return;
  if(playing){let j=i+dt*(end-now)/84;if(j>=end)j=now;const w=ts-lastText>180;if(w)lastText=ts;set(j,w)}else if(ts-lastText>1600){lastText=ts;text(wx,at(i),S.sunNow)}
  if(fly){const k=1-Math.exp(-dt*2.6),v=S.view;let d=0;for(const q in fly){v[q]+=(fly[q]-v[q])*k;d+=Math.abs(fly[q]-v[q])}if(d<.004)fly=null}else if((view==='front'||view==='low')&&!drag&&!still){drift+=dt;S.drift=.20*Math.sin(drift*.05)}
  const f=S.u.uFlat;f.value+=(flat-f.value)*(still?1:1-Math.exp(-dt*3));step(still?0:dt);S.frame();moveTags()}
let drag=null,moved=0;const gl=$('gl'),pts=new Map(),ZM=9;const inR=v=>{const r=Math.hypot(v.x,v.z);if(r>R*.9){v.x*=R*.9/r;v.z*=R*.9/r}};
gl.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY];moved=0;gl.setPointerCapture(e.pointerId)});
const pan=(dx,dy)=>{const v=S.view,k=2.6*R/v.zoom/S.w,s=Math.sin(v.yaw),c=Math.cos(v.yaw);v.x-=(dx*c+dy*s)*k;v.z-=(-dx*s+dy*c)*k;inR(v)};
gl.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];if(!moved&&Math.abs(dx)+Math.abs(dy)<6)return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(!moved)settleYaw();moved=1;fly=null;lock(null);
  if(pts.size===2){const o=[...pts].find(q=>q[0]!==e.pointerId)[1],a=Math.hypot(p[0]-o[0],p[1]-o[1]),b=Math.hypot(e.clientX-o[0],e.clientY-o[1]);S.view.zoom=clamp(S.view.zoom*b/a,.7,ZM);pan(dx/2,dy/2);return}
  if(e.shiftKey||e.buttons===2){pan(dx,dy);return}S.view.yaw-=dx*.005;S.view.pitch=clamp(S.view.pitch+dy*.004,.09,1.5)});
const up=e=>{pts.delete(e.pointerId);if(drag&&!moved&&e.type==='pointerup'){const p=S.pick(e.clientX,e.clientY);if(p&&Math.hypot(p.x,p.z)<R){settleYaw();fly={lift:0,x:p.x,z:p.z,zoom:Math.max(3.2,S.view.zoom),pitch:Math.min(S.view.pitch,.5)};lock(null)}else goto('front')}if(!pts.size)drag=null};gl.addEventListener('pointerup',up);gl.addEventListener('pointercancel',up);gl.addEventListener('contextmenu',e=>e.preventDefault());
gl.addEventListener('wheel',e=>{e.preventDefault();fly=null;const p=S.pick(e.clientX,e.clientY),v=S.view,z=clamp(v.zoom*Math.exp(-e.deltaY*.0012),.7,ZM);if(p&&z>v.zoom){const k=1-v.zoom/z;v.x+=(p.x-v.x)*k;v.z+=(p.z-v.z)*k;inR(v)}else if(z<1.2){v.x*=.9;v.z*=.9}v.zoom=z},{passive:false});
/* controls */
$('slide').oninput=e=>{run(false);set(now+ +e.target.value)};$('slide').onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:24,PageDown:-24}[e.key];if(d){e.preventDefault();run(false);set(i+d)}};
$('b-play').onclick=()=>run(!playing);$('b-now').onclick=()=>{run(false);clockIn();set(now)};$('b-next').onclick=()=>{run(false);const n=next(i+.6);set(n.j==null?now:n.j+.7)};
const shape=()=>$('b-shape').setAttribute('aria-pressed',!flat);$('b-shape').onclick=()=>{flat=flat?0:1;store.set('flat',flat);shape()};for(const k of['front','low','bird'])$('b-'+k).onclick=()=>goto(k);
$('b-dark').onclick=()=>{theme=MODES[(MODES.indexOf(theme)+1)%3];store.set('mode',theme);face();set(i);keys()};
$('b-info').onclick=()=>{$('info').hidden=!$('info').hidden;if(!$('info').hidden)$('b-close').focus({preventScroll:true})};$('b-close').onclick=()=>{$('info').hidden=true;$('b-info').focus()};
let wl;$('b-full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else{await $('stage').requestFullscreen();try{wl=await navigator.wakeLock.request('screen')}catch{}}}catch{}};
let rest;const wake=()=>{$('stage').classList.remove('idle');clearTimeout(rest);rest=setTimeout(()=>{if($('info').hidden&&!document.activeElement?.matches?.('#foot :focus-visible')&&matchMedia('(hover:hover)').matches)$('stage').classList.add('idle')},document.fullscreenElement?4e3:3e4)};for(const k of['pointermove','pointerdown','keydown'])addEventListener(k,wake,true);document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){wl?.release?.();wl=null}wake()});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('info').hidden)$('info').hidden=true;else goto('front')}if(e.key===' '&&!e.target.closest?.('button,input')){e.preventDefault();run(!playing)}});addEventListener('resize',strip);
setInterval(()=>{if(!L||!S?.ready||playing||!isNow())return;clockIn();set(now)},3e4);
const pull=async()=>{const r=await fetch('live.json?t='+Math.floor(Date.now()/3e5));if(!r.ok)throw 0;return r.json()};
function take(d){L=d;look();settle();clockIn();const old=Date.now()/1e3-L.at>43200,t=new Date(L.at*1e3).toLocaleString('en-US',{timeZone:TZ,weekday:'long',hour:'numeric',minute:'2-digit'});$('src').textContent=`Forecast from ${t}${old?', which is getting old':''}. ${L.stale?'The radar isn’t answering, so rain follows the forecast.':`Radar from ${ck(L.radar.t*1e3)}.`}`}
/* stay live: the radar and warnings every five minutes, the forecast every twenty */
let busy=false,tried=0;const redo=d=>{const here=isNow(),t=at(i);take(d);set(here?now:idx(t));strip()};
async function live(all){if(busy||document.hidden||!L)return;busy=true;try{if(all||Date.now()-tried>12e5){tried=Date.now();redo(await caelumFeed(L))}else{const[r,a]=await Promise.all([caelumRadar().catch(()=>null),caelumAlerts().catch(()=>null)]);redo({...L,radar:r||L.radar,alerts:a||L.alerts})}}catch{look()}finally{busy=false}}
setInterval(()=>S?.ready&&live(),3e5);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S?.ready&&L&&Date.now()/1e3-(L.radar?.t||0)>3e2)live()});
const img=s=>new Promise((y,n)=>{const m=new Image();m.onload=()=>y(m);m.onerror=n;m.src=s});
(async()=>{try{S=new Scene(gl)}catch(e){console.error(e);$('l1').textContent='This needs WebGL 2, which this browser doesn’t have on.';return}
  let d,c,m,a;try{[d,c,m,a]=await Promise.all([pull().then(o=>Promise.race([caelumFeed(o).then(n=>(tried=Date.now(),n)),new Promise(y=>setTimeout(()=>y(o),7e3))]).catch(()=>o)),fetch('city.json').then(r=>{if(!r.ok)throw 0;return r.json()}),img('map.webp'),img('shade.jpg')])}catch(e){$('l1').textContent='The city didn’t load. Try again in a minute.';return}
  await S.load(c,m,a);take(d);face();S.size();S.u.uFlat.value=flat;shape();lock('front');tags();D=goalD=0;set(now);D=goalD;set(now);keys();strip();S.ready=true;if(Date.now()-tried>3e5)live(1);$('stage').classList.remove('loading');gl.classList.add('on');document.fonts?.ready.then(strip);wake();
  window.CAEL={S,get L(){return L},settle,set:j=>{run(false);set(now+j);D=goalD;set(now+j)},abs:j=>{run(false);set(j);D=goalD;set(j)},mode:k=>{pickMode(k);Object.assign(NOW,WANT)},view:v=>{Object.assign(S.view,LOCK[v]||v);S.drift=0},step:n=>{for(let k=0;k<n;k++)step(.04)},draw:()=>{fieldT=0;step(.03);S.frame();moveTags()},get now(){return now},get tris(){return S.tris}};if(!location.search.includes('hold'))requestAnimationFrame(tick)})();
}
