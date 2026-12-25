/* The snow, hour by hour. It starts from the mountain's own report, then the weather and the skiers work on it.
   Eight bands from base to summit, with groomed and ungroomed trails kept apart. */
const BANDS=8,HOUR=36e5,TZ='America/New_York',clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
// what a report's words mean: how icy, how wet
const WORDS=[[/powder/i,.06,0],[/frozen/i,.62,0],[/ic[ey]|hard/i,.8,0],[/wet|spring|corn/i,.1,.6],[/loose/i,.34,0],[/variable/i,.4,.15],[/groomed/i,.2,0]];
const says=s=>{const w=WORDS.find(x=>x[0].test(s||''));return w?[w[1],w[2]]:null};
const fmt=o=>new Intl.DateTimeFormat('en-US',{timeZone:TZ,...o}),F={hm:fmt({hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),wd:fmt({weekday:'short'}),md:fmt({month:'numeric',day:'numeric'}),clock:fmt({hour:'numeric',minute:'2-digit'})};
const hourOf=t=>{const[h,m]=F.hm.format(t).split(':');return+h+m/60},wd=t=>F.wd.format(t).toLowerCase(),md=t=>F.md.format(t);
// how busy it is: weekends and holiday weeks are twice a normal day
const busy=t=>{const[m,d]=md(t).split('/').map(Number),w=wd(t);return m===12&&d>=26||m===1&&d<=1||m===2&&d>=14&&d<=22||w==='sat'||w==='sun'?1:m===1&&d>=15&&d<=21&&w==='mon'?1:.45};
const windChill=(T,w)=>T<=50&&w>3?35.74+.6215*T-35.75*w**.16+.4275*T*w**.16:T;
function weather(m,i){const w=m.wx,n=w.T.length,a=Math.floor(clamp(i,0,n-1)),b=Math.min(n-1,a+1),f=clamp(i,0,n-1)-a,g=k=>lerp(w[k][a],w[k][b],f),dd=((w.D[b]-w.D[a]+540)%360)-180,T=g('T'),B=g('B');
  // the height, in metres, where rain turns to snow
  const line=B<=34?-1e4:T>=34?1e4:m.el[0]+(B-34)/(B-T)*(m.el[1]-m.el[0]);
  return{T,B,R:g('R'),S:g('S'),W:g('W'),G:g('G'),D:(w.D[a]+dd*f+360)%360,C:g('C')/100,line}}
function simulate(m){const w=m.wx,n=w.T.length,t0=Date.parse(w.t0),out=[],st=[0,1].map(()=>Array.from({length:BANDS},()=>({ice:.3,wear:0,wet:0,n:0})));let soak=null;m.soaked=[];
  for(let i=0;i<n;i++){const t=t0+i*HOUR,h=hourOf(t),open=h>=8.5&&h<16,crowd=busy(t),row=[];if(w.R[i]>.02)soak=t;m.soaked.push(soak);
    for(let g=0;g<2;g++)for(let k=0;k<BANDS;k++){const s=st[g][k],T=lerp(w.B[i],w.T[i],k/(BANDS-1)),fs=clamp((35.5-T)/3),rain=w.R[i]*(1-fs),snow=(fs>0?w.S[i]:0)+w.R[i]*fs*2,G=w.G[i];
      s.wet=clamp(s.wet+rain*1.8+Math.max(0,T-33)*.006-(T<33?.01:0));const warm=Math.max(0,T-33)*.007+rain*.2;s.ice=Math.max(0,s.ice-warm);s.wear=Math.max(0,s.wear-warm*1.5);
      if(T<31){const z=Math.min(s.wet,(31-T)*.02+.017);s.wet-=z;s.ice=clamp(s.ice+z*.95)}
      s.n=(s.n+snow)*(T>33?.89:.995)*(G>25?.98:1);if(rain>.01)s.n*=.7;if(G>35&&T<30)s.ice=clamp(s.ice+.004*k/BANDS);
      // skiers scrape the good snow off, fastest on a busy day, and pack down whatever is new
      if(open){s.wear=clamp(s.wear+crowd*(g?.075:.045)*(T>33?.4:1),0,g?1:.42);s.n*=1-.13*crowd}
      // the groomers go out at night
      if(g&&(h>=17||h<6)&&T<32&&s.wet<.4){s.ice*=.935;s.wear*=.78;s.n*=.97}if(!g)s.ice*=.998;
      row.push([s.ice,s.wet,s.n,s.wear])}out.push(row)}
  // lean on the report: full weight when it was made, fading over the next day of weather
  const now=clamp((Date.parse(m.rep.at)-t0)/HOUR,0,n-1),rep=[says(m.rep.s)||[.36,.1],says(m.rep.p)||[.2,0]],at=out[Math.round(now)];
  const d=[0,1].map(g=>{const a=at.slice(g*BANDS,(g+1)*BANDS);return rep[g][0]-a.reduce((p,q)=>p+q[0],0)/BANDS});
  return out.map((row,i)=>row.map((s,j)=>{const ice=clamp(s[0]+d[j<BANDS?0:1]*.6*Math.exp(-Math.abs(i-now)/24)),bare=1-clamp(s[2]/4)*.9,rub=.72*(1+(m.learn?.all?.wear||0));return[clamp(ice+s[3]*rub*(1-ice*.5))*bare,s[1],clamp(s[2]/5),s[2],s[3]*bare,ice*bare]}))}
/* what approved reports taught it. dials: small lasting nudges per trail and per mountain. now: what someone just saw,
   full strength on that trail and lighter on others groomed the same way, halving every ten hours */
function learned(m,t,i){const o=[0,0,0],L=m.learn;if(L){const a=L.all||{},b=L.trails?.[t.n]||{};o[0]=(a.ice||0)+(b.ice||0);o[1]=(a.wet||0)+(b.wet||0)}
  for(const x of[...(L?.now||[]),...(m.mine||[])]){const h=i-(x.t-Date.parse(m.wx.t0))/HOUR;if(h<-3||h>36)continue;const k=(x.trail===t.n?1:x.g===t.g&&!(L?.now||[]).some(y=>y.trail===t.n)?.35:0)*.5**(Math.max(0,h)/10)*clamp((h+3)/2);if(k){o[0]+=(x.d.ice||0)*k;o[1]+=(x.d.wet||0)*k;o[2]+=(x.d.fresh||0)*k}}return o}
function snowAt(m,i){const S=m.sim,a=Math.floor(clamp(i,0,S.length-1)),b=Math.min(S.length-1,a+1),f=clamp(i,0,S.length-1)-a;const B=S[a].map((r,j)=>r.map((v,k)=>lerp(v,S[b][j][k],f)));B.i=i;return B}
// one trail at one moment. q is how well it skis, 0 to 1
function trailSnow(m,t,B,plain){const k=clamp((t.el-m.el[0])/(m.el[1]-m.el[0]))*(BANDS-1),a=Math.floor(k),b=Math.min(BANDS-1,a+1),f=k-a,o=t.g?BANDS:0,v=B[o+a].map((x,j)=>lerp(x,B[o+b][j],f));
  const l=plain?[0,0,0]:learned(m,t,B.i),wet=clamp(v[1]+l[1]),fresh=Math.max(0,v[3]+l[2]),ice=clamp(v[0]*(.5+.85*t.st+.4*t.tn)+.16*t.st*(1-v[2])+l[0]);return{ice,wet,fresh,wear:v[4],frozen:v[5],q:clamp(.84-.8*ice-.5*wet+.05*Math.min(4,fresh))}}
/* the terms ski areas report with, best to worst. Epic is powder too deep to argue with */
const KINDS=['powder','good','firm','wet','icy'],TERM={epic:'epic',powder:'powder',good:'packed powder',firm:'hardpack',wet:'wet snow',icy:'ice'},isEpic=s=>s.fresh>=8&&s.wet<.2,kind=s=>s.fresh>3.5&&s.wet<.3?'powder':s.wet>.28?'wet':s.ice>.42?'icy':s.ice>.24?'firm':'good',term=s=>isEpic(s)?'epic':TERM[kind(s)];
function word(s){const k=kind(s);return isEpic(s)?'epic, deep powder':k==='powder'?'powder':k==='wet'?(s.wet>.55?'wet and heavy':'soft and wet'):k==='icy'?'icy':s.fresh>1.5?`${k==='firm'?'hardpack':'packed powder'} with fresh snow on top`:TERM[k]}
// is it a good day to go? Snow first, then rain, wind and cold
function dayScore(m,i,s){const w=weather(m,i),f=windChill(w.T,w.W);return clamp(s.q-clamp(w.line>m.el[0]+150?w.R*4:0,0,.4)-clamp((w.G-28)/40)*.35-clamp((-5-f)/25)*.25+(w.S>.1&&w.line<m.el[0]?.06:0))}
const RATE=[[.34,'poor'],[.52,'fair'],[.68,'good'],[2,'great']],rate=q=>RATE.find(r=>q<r[0])[1];
