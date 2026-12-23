// Draws working surf in lines. The camera never moves,
// so only the waves grow. Swell slows and bunches as the bottom comes up (linear dispersion). When a wave
// reaches 0.78 of the water depth it pitches, throws a lip, barrels and collapses into whitewater.
const G=9.81,TAU=Math.PI*2,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},lp=(a,b,t)=>a+(b-a)*t;
export const FAST=6;
export const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=(c,a=1)=>`rgba(${c.map(v=>v|0)},${a})`;
const hash=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)};
let BG=rgb('#f4ede5'),INK=rgb('#3b2219');
export const paper=(bg,ink)=>{BG=rgb(bg);INK=rgb(ink)};
// The front of a wave, crest to trough, at five moments. x runs toward the beach, both axes in wave heights.
// Points 0-6 are the top of the lip out to its tip, 7-10 its underside, 11-13 the face and the trough ahead.
// Three families, the same ones the 3D ocean uses: throwing, pitching and spilling. How hollow the hour is picks between them.
// front of a wave from crest to trough, x toward the beach, in wave heights
const SWELL=[0,1,.2,.98,.4,.93,.58,.86,.75,.77,.9,.68,1.05,.58,1.18,.5,1.32,.41,1.47,.32,1.65,.23,1.9,.13,2.25,.05,2.7,0],FOAM=[0,.8,.16,.83,.32,.82,.48,.77,.62,.7,.75,.61,.86,.51,.95,.42,1.02,.33,1.09,.25,1.16,.17,1.24,.1,1.34,.04,1.5,0];
/* three ways a wave can go, each at five moments: swell, steep, lip out, lip down, whitewater */
const THROW=[SWELL,
[0,1,.13,1,.26,.98,.37,.94,.46,.88,.52,.8,.55,.71,.555,.62,.56,.52,.58,.41,.63,.3,.75,.17,1.02,.06,1.55,0],
[0,1,.18,1.04,.4,1.06,.62,1.03,.82,.95,.99,.84,1.1,.7,.95,.81,.76,.88,.54,.85,.36,.68,.33,.4,.56,.13,1.3,0],
[0,.98,.22,1.04,.5,1.06,.8,.98,1.07,.8,1.26,.5,1.34,.12,1.18,.48,.97,.75,.7,.87,.4,.74,.27,.42,.45,.12,1.32,.0],
FOAM],
PITCH=[SWELL,
[0,1,.14,1,.28,.97,.4,.92,.5,.85,.57,.77,.62,.68,.65,.59,.68,.5,.72,.4,.79,.29,.93,.17,1.2,.06,1.7,0],
[0,1,.16,1.02,.32,1.01,.47,.97,.6,.9,.7,.81,.76,.71,.69,.75,.61,.74,.54,.67,.5,.54,.54,.33,.76,.12,1.4,0],
[0,.96,.18,.99,.37,.98,.56,.9,.72,.76,.83,.58,.88,.4,.8,.54,.7,.63,.58,.62,.49,.49,.49,.3,.67,.11,1.3,0],
FOAM],
SPILL=[SWELL,
[0,1,.15,.99,.3,.955,.44,.895,.57,.82,.68,.735,.79,.645,.89,.55,1,.45,1.13,.34,1.29,.23,1.5,.125,1.78,.05,2.1,0],
[0,.95,.15,.955,.3,.93,.45,.88,.58,.81,.7,.73,.81,.64,.92,.54,1.03,.44,1.16,.33,1.32,.225,1.52,.12,1.78,.045,2.1,0],
[0,.87,.15,.885,.3,.87,.45,.825,.58,.76,.7,.68,.81,.59,.92,.49,1.02,.4,1.14,.3,1.28,.2,1.46,.11,1.68,.04,1.95,0],
FOAM];

const lerpA=(a,b,t)=>t<=0?a:t>=1?b:a.map((v,i)=>v+(b[i]-v)*t);
const poses=h=>[0,1,2,3,4].map(i=>h<.5?lerpA(SPILL[i],PITCH[i],sm(.22,.42,h)):lerpA(PITCH[i],THROW[i],sm(.5,.85,h)));
// water depth over breaking depth, to how far through the break the wave is
const STAGE=[[2.4,0],[1.18,1],[1,2],[.8,3],[.64,4]];
const stage=r=>{if(r>=2.4)return 0;for(let i=1;i<5;i++)if(r>=STAGE[i][0])return i-(r-STAGE[i][0])/(STAGE[i-1][0]-STAGE[i][0]);return 4};
export class Sea{
  constructor(cv,o={}){this.cv=cv;this.g=cv.getContext('2d');this.o={rows:7,n:90,big:false,...o};this.cur=null;this.to=null;this.seen=true;this.phase=hash(o.seed||1)*50;this.waves=new Map();this.lat=this.o.big?.105:.3;this.size()}
  size(){const r=this.cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);this.W=r.width;this.H=r.height;this.cv.width=r.width*d;this.cv.height=r.height*d;this.g.setTransform(d,0,0,d,0,0);this.sig='';
    // pixels per foot: fixed by the window, never by the surf
    this.px=this.o.big?Math.min(r.height*.045,r.width*.062):r.height*.05;this.span=r.width/Math.max(this.px*.4,3.6)}
  // ft surf height, T seconds, wind mph, off 1 offshore … -1 onshore, tide ft, color of the lines
  set(s){this.to={hol:.5,...s,col:rgb(s.color)};if(!this.cur)this.cur={...this.to}}
  // Normal: real time, every wave settles to the chosen hour. Timelapse (ahead is set): waves run FAST times quicker
  // and each keeps the size it was born with at the back, read from the hour at which it will reach the break.
  step(dt){
    const c=this.cur,t=this.to,k=1-Math.exp(-dt*(this.ahead?3:5));for(const p of['ft','T','wind','off','tide','hol'])c[p]+=(t[p]-c[p])*k;c.col=mix(c.col,t.col,k);
    this.sp=(this.sp||1)+((this.ahead?FAST:1)-(this.sp||1))*(1-Math.exp(-dt*2.5));this.phase+=dt*TAU/Math.max(3,c.T||8)*this.sp;
    // wind reaches the whole sea at once, so every wave changes color together
    for(const w of this.waves.values())w.col=c.col;
    if(!this.ahead)for(const w of this.waves.values()){w.ft+=(t.ft-w.ft)*k;w.run=0}
    else for(const [n,w] of this.waves)if(!w.run)this.born(n,w);
  }
  born(n,w={}){const psi=this.phase+n*TAU+Math.PI,s=this.ahead?this.ahead(Math.max(0,(this.brk||9)-psi)/(TAU/Math.max(3,this.cur.T)*FAST)):null;if(s){w.ft=s.ft;w.col=this.cur.col;w.run=1}else{w.ft=this.cur.ft;w.col=this.cur.col.slice();w.run=0}return w}
  wave(n){let w=this.waves.get(n);if(!w){this.waves.set(n,w=this.born(n));if(this.waves.size>40)for(const k of this.waves.keys())if(k>n+25)this.waves.delete(k)}return w}
  depth(u){const s=.94+(this.cur.tide-5)*.007;return 7*Math.max(0,1-u/s)**1.5}
  tank(){
    const {n}=this.o,c=this.cur,T=Math.max(3,c.T||8),sig=[T.toFixed(3),c.tide.toFixed(2),n].join();if(sig===this.sig)return;this.sig=sig;
    const k0=TAU*TAU/(G*T*T),was=this.P?.[n>>1],P=this.P=[0];
    for(let i=1;i<=n;i++)P.push(P[i-1]+k0/Math.sqrt(Math.tanh(k0*Math.max(.3,this.depth(i/n))))*this.span/n);
    // keep the crests where they are when the swell changes, so waves carry through instead of restarting
    if(was!==undefined)this.phase+=P[n>>1]-was;this.brk=P[Math.round(n*.45)]+this.o.rows*this.lat*.5;
  }
  // where along the bottom (0 to 1) the swell has turned through a given phase
  at(ph){const P=this.P,n=P.length-1;if(ph<=0)return ph/(P[1]*n);if(ph>=P[n])return 1+(ph-P[n])/((P[n]-P[n-1])*n);let a=0,b=n;while(b-a>1){const m=a+b>>1;P[m]<=ph?a=m:b=m}return(a+(ph-P[a])/(P[b]-P[a]))/n}
  draw(time){
    if(this.cur&&(!this.ps||Math.abs(this.ph0-this.cur.hol)>.01)){this.ph0=this.cur.hol;this.ps=poses(this.ph0)}const POSE=this.ps,WIDE=POSE?.map(p=>p[26]);
    const {g,W,H:HH,o,px}=this,c=this.cur;if(!W||!c)return;this.tank();const R=o.rows,big=o.big,P=this.P,PN=P.at(-1);
    // worked out sea to beach, left to right, then mirrored: on this coast the ocean is to the east, on the right
    g.clearRect(0,0,W,HH);g.save();g.translate(W,0);g.scale(-1,1);g.lineJoin='round';
    const y0=HH*(big?.64:.6),yR=HH*(big?.28:.32),skew=W*(big?.1:.07),X0=-skew-W*.03,XW=W*1.06+skew*.4,flick=Math.floor(time*9);
    const rip=cl(c.wind/22,0,1.5)*(c.off<0?1:.42)*(big?4.6:1.3),foam=mix(c.col,[255,255,255],.82),fleck=mix(c.col,BG,.25);
    for(let j=0;j<R;j++){
      const v=R>1?j/(R-1):1,yb=y0+yR*v**1.12,xs=X0+skew*(1-v)*1.5,sc=.62+.38*v,lat=j*this.lat+Math.sin(j*.55)*.1,pts=[],tint=[],dots=[],sp=[];
      // the crests crossing this row, sea to beach
      const first=Math.floor((-this.phase+lat-Math.PI)/TAU)-1,last=Math.ceil((PN-this.phase+lat-Math.PI)/TAU)+1,K=[];
      for(let n=first;n<=last;n++){const u=this.at(this.phase+Math.PI+n*TAU-lat),w=this.wave(n),hm=Math.max(.08,w.ft/3.28*(.88+.12*hash(n))),r=this.depth(u)/(hm/.78),s=stage(r);
        K.push({x:xs+u*XW,h:this.hpx(hm*3.28)*sc*(r>1?.68+.32*sm(2.6,1.05,r):s<4?lp(.78,1,sm(.64,.8,r)):.78*Math.pow(Math.max(0,r)/.64,.75)),s,r,w,n})}
      const add=(x,y,f=0)=>{if(rip>.2)y+=(Math.sin(x*(big?.085:.3)+j*2.3+time*3.1)*.5+Math.sin(x*(big?.19:.7)-j+time*4.7)*.36)*rip*sc;if(f)y+=(hash(pts.length*3+j*17+flick)-.4)*f;pts.push(x,yb-y)};
      for(let e=0;e<K.length-1;e++){
        const a=K[e],b=K[e+1],gap=b.x-a.x,i=Math.min(3,a.s|0),f=a.s-i,A=POSE[i],B=POSE[i+1],wd=lp(WIDE[i],WIDE[i+1],f);
        // far out a swell is as long in front as behind; near the break the front pulls in to its true shape
        const wide=Math.min(gap*.56,lp(gap*.5,wd*a.h,sm(3.4,1.15,a.r))),kx=wide/wd,white=sm(3.1,4,a.s),jit=white*Math.min(a.h*.13,big?17:4),q=[];
        tint.push([a.x,a.w.col]);
        for(let m=0;m<14;m++)q.push(a.x+lp(A[2*m],B[2*m],f)*kx,lp(A[2*m+1],B[2*m+1],f)*a.h);
        const sub=big?4:2;
        for(let m=0;m<13;m++)for(let z=0;z<sub;z++){const t=z/sub,t2=t*t,t3=t2*t,o0=2*Math.max(0,m-1),o1=2*m,o2=o1+2,o3=2*Math.min(13,m+2),cr=d=>.5*(2*q[o1+d]+(q[o2+d]-q[o0+d])*t+(2*q[o0+d]-5*q[o1+d]+4*q[o2+d]-q[o3+d])*t2+(3*q[o1+d]-q[o0+d]-3*q[o2+d]+q[o3+d])*t3);add(cr(0),cr(1),jit)}
        // lip landing, then whitewater
        if(a.h>3&&a.s>2.5){const tx=q[12],N=big?20:4,pow=sm(2.5,3.3,a.s)*(1-.7*sm(3.6,4,a.s))+white*.55;for(let m=0;m<N*2;m++){const r1=hash(m*7+j*31+a.n*3+flick),r2=hash(m*13+j*5+flick*3);if(r1<pow)dots.push(m<N&&a.s<3.8?tx+(r1-.45)*a.h*.5:a.x+(r2*1.35-.3)*kx,m<N&&a.s<3.8?r2*r2*a.h*.75*pow:(.35+r1*.75)*a.h*(r2>.85?.55:1),.7+r2)}}
        if(c.off>.25&&c.wind>5&&a.s>.7&&a.s<3.3)sp.push(a.x,a.h);
        // flat water, then the back of the next wave
        const x1=a.x+wide,back=b.x-x1,pw=lp(1.15,1.9,sm(3,1,b.r)),nb=big?22:11,lead=sm(3,1,b.r)*.35;
        for(let m=1;m<nb;m++){const t=m/nb,tt=cl((t-lead)/(1-lead));add(x1+back*t,Math.pow((1-Math.cos(Math.PI*tt))/2,pw)*b.h*lp(1,POSE[Math.min(4,Math.round(b.s))][1],1),b.s>3.4&&tt>.6?Math.min(b.h*.05,6):0);if(b.s>3.6&&b.h>3&&tt>.3&&hash(m*5+j*11+b.n)<(big?.4:.15))dots.push(x1+back*t,Math.pow((1-Math.cos(Math.PI*tt))/2,pw)*b.h*.92,.6)}
      }
      const line=()=>{g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])};
      line();g.lineTo(pts.at(-2),HH+4);g.lineTo(pts[0],HH+4);g.closePath();g.fillStyle=css(mix(BG,c.col,.05+.10*v),.94);g.fill();
      const ton=q=>css(mix(mix(INK,q,.35+.65*v),BG,.34*(1-v)),.92);g.lineWidth=big?1+.7*v:.9+.5*v;g.strokeStyle=ton(c.col);
      if(tint.some(q=>q[1].some((z,m)=>Math.abs(z-tint[0][1][m])>6))){const a=pts[0],b=Math.max(a+1,pts.at(-2)),G2=g.createLinearGradient(a,0,b,0);for(const [x,q] of tint)G2.addColorStop(cl((x-a)/(b-a)),ton(q));g.strokeStyle=G2}
      line();g.stroke();
      if(dots.length)for(const k of[0,1]){g.fillStyle=css(k?fleck:foam,.95);g.beginPath();for(let e=k*3;e<dots.length;e+=k?9:3){const s=dots[e+2]*(big?(k?1:2):(k?.6:.8)),X=dots[e],Y=yb-dots[e+1];g.moveTo(X+s,Y);g.arc(X,Y,s,0,TAU)}g.fill()}
      // offshore wind blows the tops back out to sea
      if(sp.length){g.strokeStyle=css(mix(c.col,BG,.3),.6);g.lineWidth=.8;g.beginPath();const L=cl(c.wind/20)*(big?52:14);for(let i=0;i<sp.length;i+=2)for(let m=0;m<(big?3:1);m++){const r=hash(m*9+j*5+flick),X=sp[i]+(m-1)*6,Y=yb-sp[i+1];g.moveTo(X,Y);g.quadraticCurveTo(X-L*.5,Y-3-r*6,X-L*(.5+r),Y-2-r*(big?15:5))}g.stroke()}
    }
    if(big)this.ruler(y0+yR,c);g.restore();
  }
  // drawn height of a wave: grows faster than its size, so a big day really looks big and a small one looks small
  hpx(ft){return this.px*.6*Math.pow(cl(ft,0,14),1.14)}
  // surf height, measured against the nearest line
  ruler(y,c){const {g,W}=this,F=this.hpx(c.ft),X=W-Math.max(18,W*.03);if(F<4)return;g.save();g.strokeStyle=css(INK);g.lineWidth=1.3;g.beginPath();g.moveTo(X-5,y);g.lineTo(X+5,y);g.moveTo(X,y);g.lineTo(X,y-F);g.moveTo(X-5,y-F);g.lineTo(X+5,y-F);g.stroke();
    const s=(c.ft<9.5?c.ft.toFixed(1):Math.round(c.ft))+' ft';g.font='500 17px Jost,sans-serif';g.textAlign='left';const tw=g.measureText(s).width,Y=y-F/2;g.scale(-1,1);g.fillStyle=css(BG,.9);g.fillRect(6-X,Y-11,tw+9,22);g.fillStyle=css(INK);g.fillText(s,10-X,Y+5);g.restore()}
}
