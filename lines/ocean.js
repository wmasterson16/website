// The 3D ocean. One surface, drawn as lines by the graphics card. Ocean.shape() turns a forecast hour into the wave.
export const TAU=Math.PI*2,G=9.81,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smo=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)},mixn=(a,b,t)=>a+(b-a)*t;
/* How each beach breaks. peaks: [spot along the beach, how early it breaks, taper on the surfer's left, taper on the right].
   A small taper is a fast, sectiony wave. A big one is slow with a long shoulder. slope: how steep the bar is where waves hit it, rise over run. trough: deep water behind the bar, where whitewater fades and waves stand up again. */
const OFF=[0,-9,1,1];
export const BREAKS={
 higgins:{kind:'slow sandbar peaks',say:'Slow and easy until about chest high. Holds size when other beaches close out.',peaks:[[.4,0,1,.95],[-1.62,-.42,1,1.1],OFF],slope:0.034,trough:0.35,shift:.3,wedge:.12,shore:0,hold:8.5,best:0.2,tide:0.7,td:[0,.58]},
 scarborough:{kind:'quick beach break',say:'Short, fast peaks that break close to the beach.',peaks:[[.42,0,.74,.78],[-1.62,-.34,.75,.7],OFF],slope:0.046,trough:0.2,shift:.35,wedge:.26,shore:-.24,hold:5.5,best:0.4,tide:0.3,td:[0,1]},
 pinepoint:{kind:'easy sandbar lefts',say:'Flat sand and gentle peaks at the rivermouth end of the bay. Mostly lefts, and it wants low tide.',peaks:[[.45,0,.95,1.35],[-1.62,-.45,1.05,1.2],OFF],slope:0.024,trough:0.15,shift:.3,wedge:.1,shore:-.02,hold:5.5,best:0.15,tide:0.6,td:[0,.5]},
 oob:{kind:'soft peaks by the pier',say:'Smaller than its neighbors. Lefts off the south side of the pier, rights off the north.',peaks:[[.35,0,.9,.95],[-1.62,-.4,.95,1],OFF],slope:0.031,trough:0.3,shift:.4,wedge:.12,shore:-.05,hold:6,best:0.2,tide:0.5,td:[0,.55]},
 fortunes:{kind:'spread-out A-frames',say:'Lefts and rights along two miles of beach. The right is usually the better one.',peaks:[[.45,0,.66,.85],[-1.62,-.42,.7,.8],OFF],slope:0.062,trough:0.3,shift:.35,wedge:.24,shore:-.05,hold:7.5,best:0.3,tide:0.35,td:[0,1]},
 goochs:{kind:'steep and fast',say:'Quick drops and the best odds of a barrel on this list, on a south swell.',peaks:[[.5,0,.56,.6],[-1.62,-.36,.55,.55],OFF],slope:0.078,trough:0.25,shift:.25,wedge:.2,shore:-.08,hold:7.5,best:0.35,tide:0.45,td:[.08,.8]},
 ogunquit:{kind:'rivermouth',say:'A long right down the sandbar, with a fast left inside. At low tide it drains and barrels.',peaks:[[.3,.04,.6,1],OFF,OFF],slope:0.086,trough:0.55,shift:.08,wedge:.2,shore:.05,hold:9,best:0.05,tide:0.85,td:[0,.86]},
 shortsands:{kind:'A-frame wedge',say:'One peak that jumps up and breaks both ways. The left is steep, fast and hollow.',peaks:[[.34,.06,.62,1],OFF,OFF],slope:0.074,trough:0.2,shift:.16,wedge:.5,shore:-.12,hold:7.5,best:0.4,tide:0.25,td:[0,1]},
 longsands:{kind:'fat and mellow',say:'Lots of easy peaks for a longer board. Closes out once it gets big.',peaks:[[.4,0,1.05,1.15],[-1.62,-.3,1.1,1.05],OFF],slope:0.022,trough:0.4,shift:.4,wedge:.08,shore:-.02,hold:4.8,best:0.3,tide:0.4,td:[.05,.7]}};
const RM=80; // metres in one patch radius, so the gap between waves is the real gap for that period
// The front of a wave from crest to trough, x toward the beach, in wave heights. Sharp thin crest, hollow curved face, and a lip
// that starts to fall the moment it leaves, along the arc gravity gives it.
const SWELL=[0,1,.16,.975,.33,.92,.5,.84,.67,.75,.84,.65,1.01,.55,1.18,.45,1.36,.35,1.55,.26,1.77,.17,2.02,.09,2.35,.03,2.8,0],FOAM=[0,.62,.13,.61,.27,.575,.41,.525,.55,.465,.69,.4,.82,.33,.95,.265,1.07,.205,1.19,.15,1.31,.1,1.44,.06,1.6,.025,1.85,0];
/* three ways a wave can go, each at five moments: swell, steep, lip out, lip down, whitewater */
export const THROW=[SWELL,
[0,1,.092,.992,.185,.962,.263,.912,.325,.845,.37,.762,.4,.672,.42,.58,.448,.478,.495,.367,.58,.255,.74,.138,1.05,.045,1.6,0],
[0,1,.135,1.018,.295,1.015,.46,.973,.615,.89,.745,.782,.83,.655,.71,.745,.555,.79,.385,.735,.265,.57,.27,.335,.5,.11,1.325,0],
[0,.97,.175,.998,.39,.985,.62,.897,.835,.733,1,.48,1.09,.12,.955,.43,.775,.655,.55,.745,.315,.63,.22,.37,.395,.105,1.335,0],
FOAM],
PITCH=[SWELL,
[0,1,.1,.992,.2,.958,.287,.903,.36,.83,.415,.748,.46,.657,.5,.565,.545,.468,.61,.363,.71,.253,.885,.14,1.19,.045,1.725,0],
[0,.992,.12,1,.245,.98,.365,.932,.47,.857,.55,.765,.595,.667,.532,.703,.465,.682,.417,.605,.407,.475,.48,.29,.73,.1,1.475,0],
[0,.93,.15,.94,.31,.91,.47,.825,.61,.69,.71,.525,.76,.355,.685,.475,.6,.537,.517,.51,.473,.39,.515,.235,.735,.085,1.425,0],
FOAM],
SPILL=[SWELL,
[0,1,.11,.985,.222,.943,.333,.877,.438,.797,.532,.71,.628,.62,.72,.525,.825,.425,.952,.32,1.115,.215,1.33,.117,1.63,.043,2.025,0],
[0,.945,.12,.94,.242,.903,.365,.843,.475,.768,.58,.685,.68,.595,.782,.5,.89,.402,1.02,.3,1.18,.203,1.385,.107,1.66,.037,2.025,0],
[0,.83,.135,.83,.275,.797,.41,.74,.535,.667,.65,.585,.76,.5,.87,.41,.98,.325,1.105,.24,1.25,.158,1.43,.085,1.655,.03,1.95,0],
FOAM];
const M=66;
const HEAD=`#version 300 es
precision highp float;precision highp int;
uniform highp sampler2D uPose,uInv;
uniform vec4 uW;   // wave height, phase, crossing number, hollowness
uniform vec4 uB;   // peel, raggedness, peakiness, dirt
uniform vec4 uC;   // wind heading xz, chop height, time
uniform vec4 uS;   // second swell: heading xz, height, phase
uniform vec4 uP;   // inverse table start, scale, along-shore wavenumber, second swell wavenumber
uniform vec4 uM;   // z half width, round?, sea edge x, height fade
uniform vec4 uPk[3]; // sandbar peaks: where along the beach, how early it breaks, taper on the surfer's left, taper on the right
uniform vec4 uRp[4];  // ripples: where, how old, how strong
uniform vec4 uTd;    // waterline, how drained, swash, flat front
uniform vec4 uQ;     // trough behind the bar, how much peaks move wave to wave, wedge, bend over the bar
uniform vec4 uWv[28]; // each wave: its height against the average, where it meets water too shallow for it, how hollow
uniform vec4 uG;     // wind: how offshore (-1 to 1), gustiness, drift speed, whitewater drift
uniform float uWn;
uniform vec2 uMs; // how disorganised the sea is, and its own clock
uniform mat4 uVP;
const float TAU=6.2831853;
float hs(float n){return fract(sin(n*127.1+11.7)*43758.5453);}
float ns(float x,float k){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(hs(i+k*57.3),hs(i+1.+k*57.3),f);}
float inv(float p){float x=clamp((p-uP.x)*uP.y,0.,510.99);int i=int(x);return mix(texelFetch(uInv,ivec2(i,0),0).r,texelFetch(uInv,ivec2(i+1,0),0).r,x-float(i))+max(0.,(p-uP.x)*uP.y-511.)*.01+min(0.,(p-uP.x)*uP.y)*.01;}
vec4 wv(float i){return uWv[int(clamp(i-uWn,0.,27.))];}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);float a=i.x+i.y*57.;return mix(mix(hs(a),hs(a+1.),f.x),mix(hs(a+57.),hs(a+58.),f.x),f.y);}
float stg(float q,float hol){float o=mix(.42,.1,hol);return q<-.6?0.:q<-.12?pow((q+.6)/.48,1.2):q<-.03?1.+(q+.12)/.09:q<-.03+o?2.+.72*(q+.03)/o:q<.46?2.72+.28*(q+.03-o)/(.49-o):q<.62?3.+(q-.46)/.16:4.;}
float bank(float z,float id,out float w){float m=-9.;w=0.;for(int i=0;i<3;i++){float d=z-uPk[i].x-uQ.y*(hs(id*1.7+float(i)*3.)-.5);if(uM.y<.5&&uPk[1].y>-5.)d=mod(d+1.1,2.2)-1.1;float s=d<0.?uPk[i].z:uPk[i].w,b=uPk[i].y-s*(sqrt(d*d+.045)-.212);m=max(m,b);w=max(w,exp(-d*d*5.5)*step(-5.,uPk[i].y));}return mix(m,max(m,-.44),.85)-.0;}
float gB; // how much the sandbar brings the break forward here
vec4 crest(float i,float z){ // x, height, stage, q
 float id=i-uW.z,x=inv(uW.y+i*TAU-uP.z*z);vec4 w=wv(i);
 float wd;gB=bank(z,id,wd);
 // over the bar the water is shallow, so that part of the wave slows and the rest swings around it
 x-=uQ.w*(wd-.35)*smoothstep(-.95,-.25,x)*(1.-smoothstep(.1,.6,x));
 x+=uMs.x*.13*(ns(z*2.6+id*3.1,7.)+.5*ns(z*6.1+id*8.3,9.)-.75);
 float q=x-w.y+gB+uB.y*(ns(z*3.1+id*5.3,1.)+.6*ns(z*7.7+id*2.1,2.)-.8);q+=.03*smoothstep(.3,.5,q)*(ns(z*11.+id*3.7,4.)-.5);
 float s=stg(q,w.z),h=uW.x*w.x*mix(1.,mix(.84,1.04,wd),clamp(.2+uQ.z*1.2,0.,1.))*(1.-uB.z*ns(z*mix(1.3,4.6,uB.w)+id*7.7+uC.w*.05,3.));
 // shoaling lifts it, breaking takes it down fast, then the whitewater rolls in losing height slowly
 h*=s<1.?mix(.64,1.,s*s*(3.-2.*s)):s<3.?1.:s<4.?mix(1.,.8,s-3.):.2+.6*exp(-(q-.62)*3.2);
 h*=1.-.55*uQ.x*smoothstep(.55,.85,q)*(1.-smoothstep(1.,1.3,q));
 h*=1.-uMs.x*(.3+.68*smoothstep(.25,.8,ns(z*3.9+id*5.9+uMs.y*.05,8.)));
 h*=1.-.72*smoothstep(.12,.72,x-w.y);
 return vec4(x,h,s,q);}
vec2 tp(int r,float m){float x=clamp(m,0.,float(${M-1})-.001);int i=int(x);return mix(texelFetch(uPose,ivec2(i,r),0).rg,texelFetch(uPose,ivec2(i+1,r),0).rg,x-float(i));}
vec2 pose(float s,float m,float hol){int i=int(min(3.,floor(s)));float f=s-float(i);vec2 p=mix(tp(i+5,m),tp(i+6,m),f);return hol<.5?mix(mix(tp(i+10,m),tp(i+11,m),f),p,smoothstep(.22,.42,hol)):mix(p,mix(tp(i,m),tp(i+1,m),f),smoothstep(.5,.8,hol));}
// wind sea: short steep waves crossing at wide angles, in patches that rise and fade. This is what onshore wind turns a swell into
float seas(vec2 p,vec2 d){float y=0.;for(int j=0;j<5;j++){float r=j==0?.12:j==1?.78:j==2?-.62:j==3?1.25:-1.15,k=j==0?15.:j==1?20.:j==2?25.:j==3?17.5:31.;vec2 e=vec2(d.x*cos(r)-d.y*sin(r),d.x*sin(r)+d.y*cos(r)),n=vec2(-e.y,e.x);
  float w=dot(p,e)*k-uMs.y*sqrt(k*.123)+float(j)*2.3+1.5*sin(dot(p,n)*k*.27+float(j)*1.9),g=vn(vec2(dot(p,e)*1.7-uMs.y*.16,dot(p,n)*3.1)+float(j)*7.3);y+=(pow(.5+.5*sin(w),2.3)-.29)*mix(.38,1.,smoothstep(.15,.75,g))*(k<19.?1.:.78);}return y;}
uniform vec4 uWd; // the next wind heading, how far along the change is, how far gusts have travelled
float chop1(vec2 p,vec2 d){float y=0.,a=1.,k=33.;
 for(int j=0;j<5;j++){float r=(float(j)-2.)*.42*(j%2==0?1.:-1.);vec2 e=vec2(d.x*cos(r)-d.y*sin(r),d.x*sin(r)+d.y*cos(r));
  float w=dot(p,e)*k-uC.w*sqrt(k)*.62+float(j)*2.1+1.3*sin(dot(p,vec2(-e.y,e.x))*k*.31+float(j)*1.7);float c=.5+.5*sin(w);y+=a*(pow(c,1.7)-.38);a*=.78;k*=1.4;}
 return y;}
float chop(vec2 p,out float cap){float y=chop1(p,uC.xy);if(uWd.z>0.){float m=uWd.z;y=(y*(1.-m)+chop1(p,uWd.xy)*m)/sqrt((1.-m)*(1.-m)+m*m);}cap=y;return y;}
float gust(vec2 p,vec2 d){return smoothstep(.4,.72,vn(vec2(dot(p,d)*1.9-uWd.w,dot(p,vec2(-d.y,d.x))*3.4)+9.));}
struct V{vec3 p;float foam;float under;float cap;float wl;float trail;float paw;};
float water(float z){return uTd.x+uTd.z*sin(uW.y+z*.7)+.02*sin(z*5.+uC.w*.5)*sin(uW.y*.5+z*2.)+.008*sin(z*17.-uC.w*.35);}
float thr(float i,vec4 a,float z){return wv(i).z*smoothstep(.22,.5,a.y/max(uW.x,.001))*smoothstep(water(z)-.04,water(z)-.3,a.x);}
V surf(float i,float f,float z){V v;vec4 a=crest(i,z);float gap,ha=thr(i,a,z);vec4 b=crest(i+1.,z);float hb=thr(i+1.,b,z);gap=max(.001,b.x-a.x);
 float wide=min(gap*.6,mix(gap*.5,pose(a.z,float(${M-1}),ha).x*a.y,smoothstep(0.,1.,a.z)));float x,y;v.under=0.;
 if(f<.5){float m=f*2.*float(${M-1});vec2 q=pose(a.z,m,ha);float w=pose(a.z,float(${M-1}),ha).x;x=a.x+q.x/w*wide;y=q.y*a.y;
  y-=uTd.y*a.y*smoothstep(.62,1.,f*2.)*smoothstep(.5,1.4,a.z)*(1.-smoothstep(3.2,4.,a.z));
  float top=1.-smoothstep(.15,.8,f*2.);v.foam=mix(smoothstep(1.35,2.3,a.z)*top*1.1,0.,smoothstep(.3,.6,ha))+smoothstep(3.12,3.75,a.z)*(1.-.5*f*2.);
  v.under=smoothstep(1.9,2.4,a.z)*(1.-smoothstep(3.1,3.8,a.z))*smoothstep(.35,.7,ha)*smoothstep(.455,.5,f*2.)*(1.-smoothstep(.78,1.,f*2.));}
 else{float t=(f-.5)*2.;float ld=smoothstep(0.,1.,b.z)*.3,tt=clamp((t-ld)/(1.-ld),0.,1.);x=mix(a.x+wide,b.x,t);y=pow(.5-.5*cos(3.14159*tt),mix(1.15,2.3,smoothstep(0.,1.1,b.z)))*b.y*pose(b.z,0.,hb).y;
  y-=uTd.y*a.y*(1.-smoothstep(0.,.4,t))*smoothstep(.5,1.4,a.z)*(1.-smoothstep(3.2,4.,a.z));
  v.foam=smoothstep(3.2,4.,b.z)*smoothstep(.55,1.,t)*.8+smoothstep(3.6,4.,a.z)*(1.-smoothstep(.0,.35,t))*.7;}
 // whitewater leaves a sheet of foam that thins out as the wave runs away from it
 v.trail=smoothstep(.36,.62,x-wv(i+1.).y+gB)*exp(-max(0.,b.x-x)*2.6)*(1.-.5*uQ.x);
 // offshore wind has only just left the beach, so it's glassy inside and ruffled further out. Gusts cross as dark patches
 float fe=mix(1.,.1+1.1*smoothstep(.6,-.8,x),max(0.,uG.x)),pw=uWd.z>0.?mix(gust(vec2(x,z),uC.xy),gust(vec2(x,z),uWd.xy),uWd.z):gust(vec2(x,z),uC.xy);v.paw=pw*fe;
 float c;float ch=chop(vec2(x,z),c);y+=ch*uC.z*(1.-.7*v.under)*fe*mix(1.,.45+1.2*pw,uG.y)*(1.-.65*max(0.,uG.x)*smoothstep(.6,1.4,a.z)*step(f,.5));if(uMs.x>.01){float m=seas(vec2(x,z),uC.xy);if(uWd.z>0.)m=mix(m,seas(vec2(x,z),uWd.xy),uWd.z);y+=m*uMs.x*.6*(min(uW.x,.055)+.16*max(0.,uW.x-.055))*(1.-.35*smoothstep(-.1,.6,x));}v.cap=c*mix(1.,.6+.6*pw,uG.y);
 float lump=ns(x*5.5+uC.w*.22,5.)*ns(z*5.+uC.w*.17,6.);y+=(lump-.28)*uC.z*2.2*uB.w;
 y+=uS.z*sin(dot(vec2(x,z),uS.xy)*uP.w-uS.w);
 y+=v.foam*(vn(vec2(x*46.-uC.w*1.5,z*46.+i*7.))+.3*vn(vec2(x*70.+uC.w*2.3,z*70.))-.6)*min(uW.x,.2)*.02;
 for(int k=0;k<4;k++){float ag=uRp[k].z;if(ag<4.){float d=distance(vec2(x,z),uRp[k].xy),w=(d-ag*.3)*44.;y+=uRp[k].w*exp(-w*w*.07)*cos(w)*smoothstep(0.,.25,ag)*(1.-ag/4.);}}
 v.wl=water(z);y*=smoothstep(v.wl+.02,v.wl-.2,x);v.foam*=smoothstep(v.wl+.01,v.wl-.03,x);float dn=max(0.,x-v.wl);y+=.006*smoothstep(0.,.12,dn);
 v.p=vec3(x,y,z);return v;}
float edge(vec2 p){return uM.y>.5?smoothstep(1.,.8,length(p)):1.;}
// full screen: past the detailed waves the same swell rolls on to the horizon
uniform vec3 uEye;uniform vec2 uPix;uniform float uSpan;
float rungs(vec2 p){vec4 A=uVP*vec4(p.x,0.,p.y,1.),B=A+uVP[2]*.01,X=A+uVP[0]*.01;if(min(A.w,min(B.w,X.w))<.02)return 0.;vec2 a=A.xy/A.w*uPix,b=B.xy/B.w*uPix-a,x=X.xy/X.w*uPix-a;return abs(b.x*x.y-b.y*x.x)/max(length(x),1e-5)*100.;}
uniform vec3 uFar; // where the phase table starts, steps per unit, phase per unit beyond it
float faz(float x){float s=(x-uFar.x)*uFar.y,c=clamp(s,0.,510.99);int i=int(c);return mix(texelFetch(uInv,ivec2(i,1),0).r,texelFetch(uInv,ivec2(i+1,1),0).r,c-float(i))+min(0.,x-uFar.x)*uFar.z;}
float roll(vec2 p){float s=.5+.5*(1.-.7*uMs.x)*cos(faz(p.x)+uP.z*p.y-uW.y);return uW.x*.55*s*s*clamp(uEye.y/distance(p,uEye.xz)*1.5,0.,1.)*smoothstep(water(p.y),water(p.y)-.9,p.x);}

`;
const VS=HEAD+`
in vec2 aP;in float aZ;uniform float uN0;out vec3 vP;out float vPx;out float vZ,vFoam,vUnder,vCap,vWl,vTr,vPaw;out vec2 vU;
void main(){float az=aZ+(uSpan-1.)*aZ*aZ*aZ*aZ*aZ,z=az*uM.x+uM.w,i=floor(aP.x)+uN0;V v=surf(i,aP.y,z);v.p.y*=edge(v.p.xz);if(uM.y<.5)v.p.y=mix(roll(v.p.xz),v.p.y,smoothstep(uM.z+.5,uM.z+1.7,v.p.x)*smoothstep(.97,.8,abs(aZ)));vP=v.p;vZ=az;vPx=uM.y>.5?1e5:rungs(v.p.xz)*uM.x;vFoam=v.foam;vUnder=v.under;vCap=v.cap;vWl=v.wl;vTr=v.trail;vPaw=v.paw;vU=vec2((aP.x+uN0-uW.z)*1.+aP.y,aZ);gl_Position=uVP*vec4(v.p,1.);}`;
const SKYF=`uniform vec3 uBg,uHue,uHue2,uDeep;uniform float uHt,uAsp,uGlow,uDark,uHz;
float sh2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// By day: plain paper, with one glow behind the water at sunrise and sunset.
// By night: near black, with the last light lying along the horizon behind the water. The glow lies down with it.
vec3 sky(){vec2 p=gl_FragCoord.xy/uHt;float foot=smoothstep(.1,.42,p.y);vec2 q=(p-vec2(uAsp*.5,.56))*vec2(1./max(.8,uAsp*.72),1.);float d=dot(q,q);
 vec3 c=uBg;c=mix(c,uHue2,uGlow*.36*exp(-d*4.2)*foot);c=mix(c,uHue,uGlow*.44*exp(-dot(q*vec2(1.,1.7),q*vec2(1.,1.7))*11.)*foot);
 if(uDark>.003){float y=p.y-uHz,x=q.x,up=y>0.?exp(-y*4.6):exp(-y*y*26.);float side=1./(1.+x*x*1.5);
  vec3 n=mix(uBg,uBg*.62,smoothstep(0.,.45,y));n=mix(n,uDeep,up*side*.95);
  n=mix(n,uHue2,uGlow*.75*(y>0.?exp(-y*7.):exp(-y*y*50.))*side);n=mix(n,uHue,uGlow*.6*(y>0.?exp(-y*15.):exp(-y*y*110.))/(1.+x*x*3.));
  c=mix(c,n,uDark);}
 return c;}
`;
const FS=`#version 300 es
precision highp float;in vec3 vP;in float vPx;in float vZ,vFoam,vUnder,vCap,vWl,vTr,vPaw;in vec2 vU;out vec4 o;
${SKYF}uniform float uSpan;uniform vec4 uM;uniform vec3 uEye,uC1,uC2,uC3,uInk,uSand,uShade;uniform vec3 uGreen;uniform vec4 uGr;uniform float uLines,uPx,uCaps,uH,uT,uBird;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
// foam lace: thin walls between bubbles, which is how foam really tears apart
float lace(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),k=g+vec2(h2(i+g),h2(i+g+31.7))*.9-f;float d=dot(k,k);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(b)-sqrt(a);}
// a line every so many pixels: as the water recedes every other one fades away, so it never closes up into a solid colour
vec2 rule(float l,float fw,float px,float gap){float L=l+.5,n=clamp(log2(max(gap/max(px,1e-3),1.)),0.,12.),i=floor(n),s=exp2(i);return vec2(s,n-i);}
float ink1(float l,float s,float fw,float w){float d=abs(fract((l+.5)/s+.5)-.5)*s/max(fw,1e-5),f=fw/s;return mix(1.-smoothstep(w-.5,w+.6,d),clamp(w*2.*f,0.,.8),smoothstep(.3,.75,f));}
float ink(float l,float fw,float w,vec2 r){return mix(ink1(l,r.x,fw,w),ink1(l,r.x*2.,fw,w),r.y);}
void main(){float r=length(vP.xz);
 if(uM.y>.5?r>1.:(vP.x<uM.z))discard;
 float g=clamp(vZ*.5+.5,0.,1.);vec3 c=g<.5?mix(uC1,uC2,g*2.):mix(uC2,uC3,g*2.-1.);
 float hh=clamp(vP.y/max(uH,.03),0.,1.);
 float wash=0.;float cap=uCaps*smoothstep(.75,1.3,vCap);
 vec3 fill=mix(uBg,c,.05+.13*hh);fill=mix(fill,mix(c,uShade,.6),vUnder*.88);fill=mix(fill,mix(vec3(1.),mix(c,vec3(1.),.45),uDark),0.);
 float l=vZ*uLines,fw=fwidth(l),d=abs(fract(l)-.5)/max(fw,1e-5),w=uPx*(.42+.3*hh);
 vec2 R=rule(l,fw,vPx/uLines,4.6*uPx);float away=uM.y>.5?0.:1.-exp(-max(0.,distance(uEye,vP)-2.)*.42),line=ink(l,fw,w,R)*(1.-away);
 // far off you stop seeing lines and see the shape of the water: pale troughs, darker faces
 fill=mix(fill,mix(uBg,c,.09+mix(.42,.34,uDark)*hh*sqrt(hh)),away);
 vec3 lc=mix(c,uInk,.12+.25*hh*(1.-wash));vec3 white=mix(vec3(1.),mix(c,vec3(1.),.72),uDark);
 // the wind, in green: it comes in over one edge and reaches further, and deeper in colour, the harder it blows. Gusts carry it on ahead
 float gd=dot(vP.xz,uGr.xy),gr=uGr.z*(smoothstep(1.-uGr.w,1.08,gd)*.9+vPaw*.34*smoothstep(.75-uGr.w*1.5,1.-uGr.w*.4,gd));gr=min(gr,1.);
 // light raking in from the sea, so the shape reads from straight above
 vec3 nn=normalize(cross(dFdx(vP),dFdy(vP)));nn*=sign(nn.y+1e-5);float lit=clamp(-nn.x*1.25,-1.,1.);fill=mix(fill,mix(uBg,c,mix(.26,.15,uDark)),uBird*(1.-wash));fill=mix(fill,lit>0.?mix(uBg,c,mix(.0,.5,uDark)):c,uBird*(1.-wash)*(lit>0.?.45*lit:-.6*lit));lc=mix(lc,uInk,uBird*.35*max(0.,-lit)*(1.-wash));float al=mix(.95,mix(.5,.22,uBird),wash);
 vec3 col=mix(fill,lc,line*al);
 

 float bx=vP.x-vWl-(h2(vec2(floor(l),3.))-.5)*.045,t=clamp(bx/.45,0.,1.),dry=smoothstep(-.05,.0,bx);col=mix(col,mix(fill,mix(uBg,uSand,.1),smoothstep(-.1,.0,bx)),dry);float sl=ink(l,fw,uPx*.42,R)*(1.-away);col=mix(col,uSand,sl*smoothstep(-.002,.02,bx)*mix(.95,.55,t));
 col=mix(col,uGreen,(1.-dry)*gr*mix(.14,.72,line));
 float a=uM.y>.5?1.:smoothstep(uM.z+.05,uM.z+.45,vP.x)*smoothstep(.98,.8,abs(vZ)/uSpan);
 if(uM.y<.5)col=mix(sky(),col,exp(-max(0.,distance(uEye,vP)-3.)*.07)*(1.-smoothstep(.15,1.25,bx)));o=vec4(col,a);}`;
// the rest of the sea, one flat sheet to the horizon. Each pixel finds its spot on the water, so it costs next to nothing
const FS_F=HEAD+SKYF+`uniform vec3 uC1,uC2,uC3,uInk,uSand,uGreen,uF,uR,uU;uniform vec4 uGr;uniform vec2 uTan,uRes;uniform float uLines,uPx,uBird;out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// a line every so many pixels: as the water recedes every other one fades away, so it never closes up into a solid colour
vec2 rule(float l,float fw,float px,float gap){float L=l+.5,n=clamp(log2(max(gap/max(px,1e-3),1.)),0.,12.),i=floor(n),s=exp2(i);return vec2(s,n-i);}
float ink1(float l,float s,float fw,float w){float d=abs(fract((l+.5)/s+.5)-.5)*s/max(fw,1e-5),f=fw/s;return mix(1.-smoothstep(w-.5,w+.6,d),clamp(w*2.*f,0.,.8),smoothstep(.3,.75,f));}
float ink(float l,float fw,float w,vec2 r){return mix(ink1(l,r.x,fw,w),ink1(l,r.x*2.,fw,w),r.y);}
void main(){vec2 n=gl_FragCoord.xy/uRes*2.-1.;vec3 d=normalize(uF+uR*n.x*uTan.x+uU*n.y*uTan.y);float down=min(d.y,-1e-4),t=-uEye.y/down;vec2 p=uEye.xz+d.xz*t;float y=0.;
 for(int i=0;i<4;i++){y=mix(y,roll(p),.8);t=(y-uEye.y)/down;p=uEye.xz+d.xz*t;}
 float vz=(p.y-uM.w)/uM.x,g=clamp(vz*.5+.5,0.,1.);vec3 c=g<.5?mix(uC1,uC2,g*2.):mix(uC2,uC3,g*2.-1.);float hh=clamp(y/max(uW.x,.03),0.,1.);
 float l=vz*uLines,fw=max(fwidth(l),1e-5),w=uPx*(.42+.3*hh);vec2 R=rule(l,fw,rungs(p)*uM.x/uLines,4.6*uPx);float line=ink(l,fw,w,R),sl=ink(l,fw,uPx*.42,R),away=1.-exp(-max(0.,t-2.)*.42);line*=1.-away;sl*=1.-away;
 vec3 fill=mix(uBg,c,.05+.13*hh);fill=mix(fill,mix(uBg,c,mix(.26,.15,uDark)),uBird);fill=mix(fill,mix(uBg,c,.09+mix(.42,.34,uDark)*hh*sqrt(hh)),away);vec3 col=mix(fill,mix(c,uInk,.12+.25*hh),line*.95);
 float gr=uGr.z*smoothstep(1.-uGr.w,1.08,dot(p,uGr.xy))*.9,bx=p.x-water(p.y)-(h2(vec2(floor(l),3.))-.5)*.045,dry=smoothstep(-.05,0.,bx),k=clamp(bx/.45,0.,1.);
 col=mix(col,mix(fill,mix(uBg,uSand,.1),smoothstep(-.1,0.,bx)),dry);col=mix(col,uSand,sl*smoothstep(-.002,.02,bx)*mix(.95,.55,k));col=mix(col,uGreen,(1.-dry)*gr*mix(.14,.72,line));
 o=vec4(mix(sky(),col,d.y<-1e-4?exp(-max(0.,t-3.)*.07)*(1.-smoothstep(.15,1.25,bx)):0.),1.);}`;
const VS_P=HEAD+`
in vec4 aS;uniform float uN0,uNW,uDpr;uniform vec2 uSp;out float vA;out float vK;
void main(){float i=floor(aS.x*uNW)+uN0,z=(aS.y*2.-1.)*uM.x+uM.w;vec4 c=crest(i,z);float life=fract(uC.w*(.45+.5*aS.w)+aS.z*7.),s=c.z;
 float lip=smoothstep(.75,1.5,s)*(1.-smoothstep(3.1,3.8,s))*uSp.x,ww=smoothstep(2.5,3.3,s)*(1.-smoothstep(3.7,4.,s)*.45)*uSp.y;bool pl=aS.w<.55;
 vec2 q=pose(s,pl?${(M*.14).toFixed(1)}:${(M*.46).toFixed(1)},wv(i).z);vec3 p=vec3(c.x+q.x*c.y,q.y*c.y,z);
 if(pl){p.xz+=uC.xy*life*(.1+.16*aS.z);p.y+=c.y*(.1+.45*aS.w)*life*(1.3-life);}
 else{p.x+=c.y*(aS.z-.45)*.9;p.y=c.y*(.1+ (.35+.9*aS.z)*4.*life*(1.-life)*.75);p.xz+=uC.xy*life*.03;}
 float k=pl?lip:ww;vA=.62*k*(1.-life)*edge(p.xz)*step(.12,c.y/.3+.1);vK=pl?1.:0.;if(uM.y>.5&&length(p.xz)>.98||p.x>water(p.z)-.02)vA=0.;
 gl_Position=uVP*vec4(p,1.);gl_PointSize=vA<.02?0.:uDpr*(pl?1.+.9*aS.z:1.1+1.1*aS.z)*2.6/gl_Position.w;}`;
const FS_P=`#version 300 es
precision highp float;in float vA,vK;out vec4 o;uniform vec3 uC1;void main(){float d=length(gl_PointCoord-.5);if(d>.5||vA<.02)discard;o=vec4(mix(vec3(1.),mix(uC1,vec3(1.),.35),step(.5,fract(vA*17.))),min(1.,vA*1.3)*smoothstep(.5,.36,d));}`;
const VS_K=`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),1.,1.);}`;
const FS_K=`#version 300 es
precision highp float;${SKYF}out vec4 o;void main(){o=vec4(sky()+(sh2(gl_FragCoord.xy)-.5)/200.,1.);}`;
// the rim, drawn in the scene so the water hides whatever is behind it
const VS_R=`#version 300 es
precision highp float;uniform mat4 uVP;uniform vec2 uRes;uniform float uPx;
void main(){float a=float(gl_VertexID/2)/180.*6.2831853,s=gl_VertexID%2==0?-1.:1.;vec4 A=uVP*vec4(cos(a),0.,sin(a),1.),B=uVP*vec4(cos(a+.02),0.,sin(a+.02),1.);vec2 t=normalize((B.xy/B.w-A.xy/A.w)*uRes+1e-6);A.xy+=vec2(-t.y,t.x)*s*uPx*.55/uRes*2.*A.w;A.z-=.0006*A.w;gl_Position=A;}`;
const FS_R=`#version 300 es
precision highp float;uniform vec3 uInk;out vec4 o;void main(){o=vec4(uInk,.26);}`;

const m4=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
export class Ocean{
 constructor(cv){this.cv=cv;const gl=this.gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw new Error('webgl');
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x)+s.split('\n').length);return x};
  const pr=(v,f,at)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));at.forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k)}return{p,u}};
  this.S=pr(VS,FS,['aP','aZ']);this.P=pr(VS_P,FS_P,['aS']);this.K=pr(VS_K,FS_K,[]);this.Fr=pr(VS_K,FS_F,[]);this.R=pr(VS_R,FS_R,[]);const P0=[244/255,237/255,229/255];this.sky={hue:P0,hue2:P0,deep:P0,glow:0};this.bg=P0;this.dk=0;this.vk=gl.createVertexArray();
  const small=Math.min(innerWidth,innerHeight)<560;this.rows=small?120:210;this.lines=small?60:90;this.NW=24;this.F=small?84:136;
  // mesh: one strip per wave slot, so only the slots in view are drawn
  const F=this.F,Z=this.rows,vp=new Float32Array((F+1)*(Z+1)*this.NW*3);let k=0;for(let w=0;w<this.NW;w++)for(let j=0;j<=Z;j++)for(let i=0;i<=F;i++){vp[k++]=w;vp[k++]=Math.min(.99999,i/F);vp[k++]=j/Z*2-1}
  const id=new Uint32Array(F*Z*6*this.NW);k=0;for(let w=0;w<this.NW;w++)for(let j=0;j<Z;j++)for(let i=0;i<F;i++){const a=w*(F+1)*(Z+1)+j*(F+1)+i,b=a+F+1;id[k++]=a;id[k++]=b;id[k++]=a+1;id[k++]=a+1;id[k++]=b;id[k++]=b+1}
  this.va=gl.createVertexArray();gl.bindVertexArray(this.va);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vp,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,12,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,12,8);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,id,gl.STATIC_DRAW);
  let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;this.np=small?2600:6000;const sp=new Float32Array(this.np*4).map(rnd);this.vp=gl.createVertexArray();gl.bindVertexArray(this.vp);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,sp,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  // wave shapes, smoothed into a small lookup picture
  const tx=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t};
  const ps=new Float32Array(M*15*2);[...THROW,...PITCH,...SPILL].forEach((q,r)=>{for(let m=0;m<M;m++){const x=m/(M-1)*13,i=Math.min(12,x|0),t=x-i,g=(o,d)=>q[2*clamp(i+o,0,13)+d],cr=d=>.5*(2*g(0,d)+(g(1,d)-g(-1,d))*t+(2*g(-1,d)-5*g(0,d)+4*g(1,d)-g(2,d))*t*t+(3*g(0,d)-g(-1,d)-3*g(1,d)+g(2,d))*t*t*t);ps[(r*M+m)*2]=cr(0);ps[(r*M+m)*2+1]=Math.max(0,cr(1))}});
  this.tp=tx();gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,M,15,0,gl.RG,gl.FLOAT,ps);this.ti=tx();
  this.phase=0;this.ph2=0;this.t=0;this.cur=null;this.cam={yaw:0,pitch:.4,dist:4,tx:0,ty:0};this.round=1;this.rip=[];this.size()}
 size(){const r=this.cv.getBoundingClientRect(),d=this.dpr=Math.min(2,devicePixelRatio||1);this.W=r.width;this.H=r.height;this.cv.width=Math.round(r.width*d);this.cv.height=Math.round(r.height*d)}
 set(s){this.to=s;if(!this.cur)this.cur=JSON.parse(JSON.stringify(s))}
 // how conditions become shape. Everything the wave does is decided here.
 static shape(c){ // ft, T, wind mph, windA (radians, heading; 0 = straight onshore), tide 0..1, swellA, ft2,T2,A2
  const off=-Math.cos(c.windA),v=c.wind,side=1-Math.abs(off),per=smo(5.5,12.5,c.T),D={b:0,m:0,c:0,p:0,...c.dl},vb=v*(1+.6*D.m); // D: what reports from this beach have taught it
  const rough=off>0?mixn(.8,.13,smo(.05,.75,off)):mixn(.8,1,smo(0,.6,-off));
  const dirt=clamp(rough*smo(3,19,vb)+(off>.3?.3*smo(20,36,v):0)),groom=Math.max(0,off)*smo(3,10,v)*(1-smo(24,36,v));
  const b=c.bk||BREAKS.fortunes,soft=clamp((c.tide-b.td[1])/.28),drain=smo(.45,.08,c.tide),shut=clamp(smo(b.hold*(1-.3*D.c),b.hold*(1.55-.45*D.c),c.ft)+.35*D.c*smo(1.2,3,c.ft)+.6*clamp((b.td[0]-c.tide)/.2));
  // Iribarren number: bottom slope against wave steepness. Under about 0.4 a wave spills, above it the lip throws (Battjes 1974).
  // Wind shifts that line. Offshore holds the face up so it breaks late and hollow, onshore knocks it over early and soft (Douglass 1990).
  const H=Math.max(.15,c.ft/3.28),L0=G*c.T*c.T/TAU,push=clamp(off,-1,1)*smo(3,15,v),bar=b.slope*(1+.5*D.b)*(1+.35*drain)*(1-.45*soft)*clamp(1-b.tide*Math.abs(c.tide-b.best)*1.1,.45,1);
  const xi=bar/Math.sqrt(H/L0)*(1+.28*push),size=smo(1.5,3,c.ft),clean=v<4?1:clamp(1.05-1.2*dirt);
  // A barrel means prime: wind, period and tide all right at once. Surf rated great always throws one, wider where the bottom is steep.
  // Small days can too, when everything but the size is perfect and the beach is steep enough. Good surf pitches a little, the rest crumbles.
  const raw=clamp(smo(.12,.6,xi)*.62+.46*smo(.5,1.05,xi))*size*clean,sc=c.q??100*raw,big=smo(77.5,79,sc),wee=smo(80,86,c.pr??sc)*smo(.042,.06,b.slope*(1+.5*D.b))*smo(.4,.55,xi)*smo(.75,.95,c.ft)*(1-smo(2.6,3.4,c.ft)),great=Math.max(big,wee),
   tube=mixn(.7,.84,smo(.3,.55,xi))+.16*smo(.5,.95,xi),hol=mixn(clamp(.2*D.b*smo(1,2,c.ft)+Math.min(.36+.12*Math.max(0,D.b),raw*.3+.3*smo(45,74,sc))*smo(1.2,2.2,c.ft)),tube,great);
  return{off,dirt,wee,mess:smo(.16,.62,dirt)*(1-great)*mixn(1,.8,smo(8,13,c.T))*mixn(1,.45,smo(4.5,10,c.ft)),great,hol,xi,push,per,groom,shut,soft,drain,b,rag:(.012+.34*dirt+.04*(1-per))*(1-.75*great),peak:(.03+.5*dirt+.13*(1-per))*(1-.75*great),spray:smo(6,20,v)*Math.max(0,off),caps:smo(11,24,v)*(off>.3?.45:1)*Math.min(1,dirt*1.6+.2)}}
 // Sets and lulls. Waves of slightly different periods drift in and out of step, so their sum rises and falls:
 // long clean groundswell in slow, distinct sets, short wind swell all jumbled. Height of wave n against the average.
 static group(n,T,s=n*TAU*mixn(.16,.055,smo(6,14,T))){let a=0,b=0;for(let j=0;j<7;j++){const w=(j-3)/3,g=Math.exp(-w*w*1.6),p=s*w*(1+.07*Math.sin(j*5.1))+j*j*2.4+j*1.3;a+=g*Math.cos(p);b+=g*Math.sin(p)}return clamp(.5+.29*Math.hypot(a,b),.5,1.36)}
 // a wave keeps the height it arrived with, even while the forecast plays
 env(n){const m=this.sets||(this.sets=new Map()),T=this.cur.T,st=TAU*mixn(.16,.055,smo(6,14,T));let o=m.get(n);if(!o){const a=m.get(n-1),b=m.get(n+1),s=a?a.s+st:b?b.s-st:n*st;o={s,e:Ocean.group(n,T,s)};m.set(n,o);if(m.size>90)for(const k of m.keys())if(k<n-45||k>n+45)m.delete(k)}return o.e}
 // start as a good one is about to break
 seek(id=0){const c=this.cur,T=c?.T||9;let best=0,m=0;for(let n=3;n<40;n++){const e=Ocean.group(n,T);if(e>m+.02){m=e;best=n}}this.sets=null;this.phase=(best+id)*TAU-1.1}

 // While the forecast plays, the ocean has weight. Period and direction can only drift as fast as leaves every crest still moving in,
 // and a wave that is about to break keeps the shape it has until it is done. New conditions arrive with the waves behind it.
 step(dt){const c=this.cur,t=this.to,run=this.fast>1&&!(this.settle>0),k=1-Math.exp(-dt*(run?1.6:4));if(!c)return;this.settle=this.fast>1?Math.max(0,(this.settle||0)-dt):.9;this.pace=(this.pace??1)+((this.fast||1)-(this.pace??1))*(1-Math.exp(-dt*1.6));const ease=a=>1-Math.exp(-dt*a),om=TAU/Math.max(3,c.T)*this.pace,k0=TAU*TAU/(G*c.T*c.T)*RM;
  for(const p in t){if(run&&p==='T'){const m=.16*om*dt*c.T/(2*k0);c.T+=clamp((t.T-c.T)*k,-m,m);continue}if(run&&p==='swellA'){const m=.22*om*dt/(k0*Math.max(.35,Math.cos(c.swellA)));c.swellA+=clamp(Math.atan2(Math.sin(t.swellA-c.swellA),Math.cos(t.swellA-c.swellA))*k,-m,m);continue}if(p==='A2'||p==='T2'||p==='ft2')continue;if(p==='bk'||p==='size'||p==='dl'){c[p]=t[p];continue}if(p==='col'||p==='pk'){c[p]=c[p].map((q,i)=>q.map((v,j)=>v+(t[p][i][j]-v)*k));continue}if(p==='bz'){c.bz=c.bz.map((v,i)=>v+(t.bz[i]-v)*k);continue}if(p==='windA'||p==='swellA'||p==='A2'){c[p]+=Math.atan2(Math.sin(t[p]-c[p]),Math.cos(t[p]-c[p]))*k;continue}c[p]+=(t[p]-c[p])*k}
  // the crossing swell fades out before it changes direction, rather than swinging round
  {const h=this.x2||(this.x2={A:t.A2,T:t.T2,ft:0}),far=Math.abs(Math.atan2(Math.sin(t.A2-h.A),Math.cos(t.A2-h.A)))>.14||Math.abs(t.T2-h.T)>.7;h.ft+=((far?0:t.ft2)-h.ft)*ease(far?3:1.2);if(far&&h.ft<.05){h.A=t.A2;h.T=t.T2}c.A2=h.A;c.T2=h.T;c.ft2=h.ft}
  // the chop does the same between two wind directions, and gusts travel a distance instead of jumping when the wind picks up
  {const w=this.wd||(this.wd={a:c.windA,b:c.windA,m:0});if(w.m>0){w.m+=dt/1.8;if(w.m>=1){w.a=w.b;w.m=0}}else if(Math.abs(Math.atan2(Math.sin(c.windA-w.a),Math.cos(c.windA-w.a)))>.12){w.b=c.windA;w.m=1e-4}this.gone=(this.gone||0)+dt*(.05+.022*c.wind)}
  this.run=run;this.dt=dt;if(!this.sought){this.sought=1;this.seek()}this.t+=dt;this.tm=(this.tm||0)+dt*(1+(this.pace-1)*.6);this.phase+=dt*TAU/Math.max(3,c.T)*this.pace;this.ph2+=dt*TAU/Math.max(3,c.T2||6)}
 table(xs){const c=this.cur,X0=this.X0,k0=TAU*TAU/(G*c.T*c.T)*RM,kz=k0*Math.sin(clamp(c.swellA,-1.2,1.2)),db=Math.max(.5,this.slow.ft/3.28/.78),n=420,P=[0],X=[],lo=xs-.25,hi=2.1,dx=(hi-lo)/n;
  const kk=x=>{const q=x<X0?1+(X0-x)*1.6:Math.max(.3,1-(x-X0)*.62),d=db*q+.5+(this.slow.tide-.4)*.6,k=k0/Math.sqrt(Math.tanh(k0/RM*Math.max(.4,d)));return Math.sqrt(Math.max(.2*k*k,k*k-kz*kz))};
  for(let i=0;i<=n;i++){X.push(lo+i*dx);if(i)P.push(P[i-1]+kk(lo+(i-.5)*dx)*dx)}
  const iX=clamp((X0-lo)/dx,0,n-1.001),jX=iX|0,at=P[jX]+(P[jX+1]-P[jX])*(iX-jX),p0=P[0]-at,p1=P[n]-at,T=new Float32Array(512);let j=0;for(let i=0;i<512;i++){const p=p0+(p1-p0)*i/511+at;while(j<n-1&&P[j+1]<p)j++;T[i]=X[j]+(p-P[j])/(P[j+1]-P[j])*dx}
  const T2=new Float32Array(1024);T2.set(T);for(let i=0;i<512;i++){const s=i/511*n,a=Math.min(n-1,s|0);T2[512+i]=P[a]+(P[a+1]-P[a])*(s-a)-at}
  return{T:T2,p0,sc:511/(p1-p0),p1,kz,far:[lo,511/(hi-lo),P[1]/dx]}}
 view(){const c=this.cam,cy=Math.cos(c.yaw),sy=Math.sin(c.yaw),cp=Math.cos(c.pitch),sp=Math.sin(c.pitch),e=[c.tx+cy*cp*c.dist,c.ty+sp*c.dist,(c.tz||0)+sy*cp*c.dist],f=[-cy*cp,-sp,-sy*cp],r=[-f[2],0,f[0]];const l=Math.hypot(...r)||1;r[0]/=l;r[2]/=l;const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const V=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-d(r,e),-d(u,e),d(f,e),1]),as=this.W/this.H,fv=c.fov||.52,q=1/Math.tan(fv/2),n=.05,z=30,Pm=new Float32Array([q/as,0,0,0,0,q,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]);this.eye=e;this.fwd=f;this.rgt=r;this.upv=u;Pm[9]-=this.lift||0;return this.VP=m4(Pm,V)}
 // drop a ripple where a point on the screen meets the water
 poke(px,py){const c=this.cam,f=this.fwd,r=this.rgt,u=this.upv,k=Math.tan((c.fov||.52)/2),a=(px/this.W*2-1)*k*this.W/this.H,b=(1-py/this.H*2-(this.lift||0))*k,d=[0,1,2].map(i=>f[i]+r[i]*a+u[i]*b);if(d[1]>-.01)return false;const t=(this.h*.3-this.eye[1])/d[1],x=this.eye[0]+d[0]*t,z=this.eye[2]+d[2]*t;if(this.round&&Math.hypot(x,z)>1)return false;this.rip.push([x,z,this.t]);if(this.rip.length>4)this.rip.shift();return true}
 project(x,y,z){const m=this.VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];return[(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5*this.W+this.W/2,this.H/2-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5*this.H,w]}
 draw(){const gl=this.gl,c=this.cur;if(!c||!this.W)return;const s=this.sh=Ocean.shape(c),open=!this.round,zh=open?2.7:1,zo=open?.95:0,xs0=open?-6.5:-1,sz=Math.max(.6,c.ft),XB=clamp(-.1-.19*Math.log(sz/2),-.5,.1)+c.bz[0]*.6+mixn(-.13,.16,c.tide)+.16*s.soft+.07*s.push,vp=this.view(),h1=(.0185*Math.pow(Math.max(.4,Math.min(8,c.ft)),1.31)+.016*Math.max(0,c.ft-8))*(1-.3*s.soft*(1-s.great))*(1+.24*s.hol*smo(2,4,c.ft)+.45*s.wee);const L=this.slow,ek=this.run&&L?1-Math.exp(-(this.dt||0)*.45):1;if(!L||ek===1)this.slow={ft:c.ft,tide:c.tide,X:XB,h:h1};else{L.ft+=(c.ft-L.ft)*ek;L.tide+=(c.tide-L.tide)*ek;{const m=.028*(this.dt||0);L.X+=clamp((XB-L.X)*ek,-m,m)}L.h+=(h1-L.h)*(1-Math.exp(-this.dt*1.1))}this.X0=this.slow.X;const h=this.h=this.slow.h;
  let xs=xs0,span=open?2.8:1,tb,kzm;const ph=((this.phase%TAU)+TAU)%TAU;for(let i=0;;i++){tb=this.table(xs);kzm=Math.abs(tb.kz)*(zh*span+zo);if(!open||i>11||Math.ceil((tb.p1-ph+kzm)/TAU)-Math.floor((tb.p0-ph-kzm)/TAU)<this.NW)break;span=Math.max(1,span*.86);xs=Math.min(-2.6,xs*.9)}
  gl.viewport(0,0,this.cv.width,this.cv.height);const bg=this.bg,dk=this.dk,mxx=(a,b)=>a.map((v,i)=>v+(b[i]-v)*dk),ink=mxx([59/255,34/255,25/255],[1,.95,.89]),Y=this.sky;gl.clearColor(...bg,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);const paper=o=>{const u=o.u;gl.useProgram(o.p);gl.uniform3fv(u.uBg,bg);gl.uniform3fv(u.uHue,Y.hue);gl.uniform3fv(u.uHue2,Y.hue2);gl.uniform3fv(u.uDeep,Y.deep);gl.uniform1f(u.uGlow,Y.glow);gl.uniform1f(u.uHt,this.cv.height);gl.uniform1f(u.uAsp,this.W/this.H);gl.uniform1f(u.uDark,dk);{const q=this.project(-Math.cos(this.cam.yaw)*.9,0,-Math.sin(this.cam.yaw)*.9);gl.uniform1f(u.uHz,clamp(1-q[1]/this.H,.3,.72))}
   u.uInk&&gl.uniform3fv(u.uInk,ink);u.uSand&&gl.uniform3fv(u.uSand,mxx([.76,.69,.58],[.70,.665,.60]));u.uShade&&gl.uniform3fv(u.uShade,mxx([59/255,34/255,25/255],[.005,.007,.015]))};
  paper(this.K);gl.bindVertexArray(this.vk);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);paper(this.S);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.ti);gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,512,2,0,gl.RED,gl.FLOAT,tb.T);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.tp);
  const cyc=Math.floor(this.phase/TAU),n0=Math.floor((tb.p0-ph-kzm)/TAU),n1=Math.ceil((tb.p1-ph+kzm)/TAU),NW=Math.min(this.NW,n1-n0+1),w=[Math.cos(c.windA),Math.sin(c.windA)],wy=.2*h+.018*smo(4,30,c.wind)*s.dirt*1.5+.0012*smo(2,10,c.wind),k2=TAU*TAU/(G*Math.max(3,c.T2)**2)*RM*1.5;
  const wv=[];for(let i=0;i<28;i++){const n=n0+i-cyc,e=this.env(n),w=this.sets.get(n);let H=h*e,X=XB-.5*Math.log(e),Q=clamp(s.hol*mixn(.8+.24*e,1,s.great));
   if(this.run){if(!w.k){const p=Math.max(0,Math.min(510.99,(ph+(n0+i)*TAU-tb.p0)*tb.sc)),j=p|0,x=tb.T[j]+(tb.T[j+1]-tb.T[j])*(p-j);if(x-X>-.8)w.k={H,X,Q,m:1}}else w.k.m=1}else if(w.k){w.k.m-=(this.dt||.016)/.9;if(w.k.m<=0)w.k=null}
   if(w.k){const m=w.k.m*w.k.m*(3-2*w.k.m);H=mixn(H,w.k.H,m);X=mixn(X,w.k.X,m);Q=mixn(Q,w.k.Q,m)}wv.push(H/Math.max(h,1e-4),X,Q,0)}
  const W2=this.wd||{a:c.windA,b:c.windA,m:0};
  const uni=o=>{gl.useProgram(o.p);const u=o.u;u.uMs&&gl.uniform2f(u.uMs,s.mess,(this.tm||0)%3600);u['uWv[0]']&&gl.uniform4fv(u['uWv[0]'],wv);u.uFar&&gl.uniform3fv(u.uFar,tb.far);u.uEye&&gl.uniform3fv(u.uEye,this.eye);u.uSpan&&gl.uniform1f(u.uSpan,span);u.uPix&&gl.uniform2f(u.uPix,this.cv.width/2,this.cv.height/2);u.uWn&&gl.uniform1f(u.uWn,n0);u.uG&&gl.uniform4f(u.uG,s.off,smo(2,10,c.wind)*.9,.05+.022*c.wind,0);u.uPose&&gl.uniform1i(u.uPose,0);u.uInv&&gl.uniform1i(u.uInv,1);gl.uniform4f(u.uW,h,ph,cyc%4096,s.hol);u.uB&&gl.uniform4f(u.uB,0,s.rag,s.peak,s.dirt);u.uWd&&gl.uniform4f(u.uWd,Math.cos(W2.b),Math.sin(W2.b),W2.m*W2.m*(3-2*W2.m),(this.gone||0)%4096);u.uC&&gl.uniform4f(u.uC,Math.cos(W2.a),Math.sin(W2.a),.0012*smo(2,10,c.wind)+.021*s.dirt*(1-.6*s.great),this.t%600);u.uS&&gl.uniform4f(u.uS,Math.cos(c.A2),Math.sin(c.A2),Math.min(.03,.0075*c.ft2),this.ph2%TAU);u.uP&&gl.uniform4f(u.uP,tb.p0,tb.sc,tb.kz,k2);gl.uniform4f(u.uM,zh,open?0:1,xs,zo);if(u['uRp[0]']){const o=[];for(let i=0;i<4;i++){const q=this.rip[i];o.push(q?q[0]:0,q?q[1]:0,q?this.t-q[2]:9,.015+h*.06)}gl.uniform4fv(u['uRp[0]'],o)}u.uTd&&gl.uniform4f(u.uTd,mixn(.62,.92,c.tide),.09+.2*s.drain,.022+.03*smo(1,6,c.ft),0);gl.uniformMatrix4fv(u.uVP,false,vp);u.uN0&&gl.uniform1f(u.uN0,n0);const pk=u['uPk[0]'];if(pk){const o=[];for(let i=0;i<3;i++){const q=c.pk[i],m=(1+.45*(c.dl?.p||0))*mixn(1,.2,s.shut)*mixn(1,.72,s.dirt)*mixn(1,.84,s.drain)*mixn(1,1.35,s.soft*(1-s.great));o.push(q[0],q[1]*mixn(1,.3,s.shut),q[2]*m,q[3]*m)}gl.uniform4fv(pk,o);gl.uniform4f(u.uQ,s.b.trough*smo(.15,.7,c.tide),c.bz[1]+.25*s.dirt,c.bz[2]*(1-.5*s.shut),.12*(1-.6*s.shut))}};
  const C=c.col,look=u=>{gl.uniform3fv(u.uC1,C[0]);gl.uniform3fv(u.uC2,C[1]);gl.uniform3fv(u.uC3,C[2]);gl.uniform1f(u.uLines,this.lines*(open?1.05:.5));gl.uniform1f(u.uPx,this.dpr);gl.uniform3fv(u.uGreen,mxx([.16,.56,.36],[.36,.90,.62]));gl.uniform4f(u.uGr,-w[0],-w[1],mixn(.3,1,smo(2,24,c.wind))*smo(.5,2,c.wind),mixn(.12,1.45,Math.pow(smo(0,34,c.wind),.8)));gl.uniform1f(u.uBird,smo(.55,1.35,this.cam.pitch))};
  if(open){const q=this.Fr.u,k=Math.tan((this.cam.fov||.52)/2);paper(this.Fr);uni(this.Fr);look(q);gl.uniform3fv(q.uF,this.fwd);gl.uniform3fv(q.uR,this.rgt);gl.uniform3fv(q.uU,this.upv);gl.uniform2f(q.uTan,k*this.W/this.H,k);gl.uniform2f(q.uRes,this.cv.width,this.cv.height);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(this.vk);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
  uni(this.S);const u=this.S.u;look(u);gl.uniform1f(u.uCaps,s.caps);gl.uniform1f(u.uH,h);gl.uniform1f(u.uT,this.t%600);
  gl.bindVertexArray(this.va);gl.drawElements(gl.TRIANGLES,NW*this.F*this.rows*6,gl.UNSIGNED_INT,0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  if(!open){const q=this.R.u;gl.useProgram(this.R.p);gl.uniformMatrix4fv(q.uVP,false,vp);gl.uniform2f(q.uRes,this.cv.width,this.cv.height);gl.uniform1f(q.uPx,this.dpr);gl.uniform3fv(q.uInk,ink);gl.bindVertexArray(this.vk);gl.drawArrays(gl.TRIANGLE_STRIP,0,362)}
  gl.depthMask(true)}
}
