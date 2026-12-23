// The 3D ocean. One surface, drawn as lines by the graphics card. Ocean.shape() turns a forecast hour into the wave.
export const TAU=Math.PI*2,G=9.81,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smo=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)},mixn=(a,b,t)=>a+(b-a)*t;
/* How each beach breaks. peaks: [spot along the beach, how early it breaks, taper on the surfer's left, taper on the right].
   A small taper is a fast, sectiony wave. A big one is slow with a long shoulder. hollow: the most it will ever throw, 0 to 1. */
const OFF=[0,-9,1,1];
export const BREAKS={
 higgins:{kind:'slow sandbar peaks',say:'Slow and easy until about chest high. Holds size when other beaches close out.',peaks:[[.4,0,1,.95],[-.95,-.42,1,1.1],OFF],hollow:0.5,shift:.3,wedge:.12,shore:0,hold:8.5,best:0.2,tide:0.7,td:[0,.58]},
 scarborough:{kind:'quick beach break',say:'Short, fast peaks that break close to the beach.',peaks:[[.42,0,.74,.78],[-.9,-.34,.75,.7],OFF],hollow:0.66,shift:.35,wedge:.26,shore:-.24,hold:5.5,best:0.4,tide:0.3,td:[0,1]},
 pinepoint:{kind:'easy sandbar lefts',say:'Flat sand and gentle peaks at the rivermouth end of the bay. Mostly lefts, and it wants low tide.',peaks:[[.45,0,.95,1.35],[-1,-.45,1.05,1.2],OFF],hollow:0.36,shift:.3,wedge:.1,shore:-.02,hold:5.5,best:0.15,tide:0.6,td:[0,.5]},
 oob:{kind:'soft peaks by the pier',say:'Smaller than its neighbors. Lefts off the south side of the pier, rights off the north.',peaks:[[.35,0,.9,.95],[-.95,-.4,.95,1],OFF],hollow:0.5,shift:.4,wedge:.12,shore:-.05,hold:6,best:0.2,tide:0.5,td:[0,.55]},
 fortunes:{kind:'spread-out A-frames',say:'Lefts and rights along two miles of beach. The right is usually the better one.',peaks:[[.45,0,.66,.85],[-1,-.42,.7,.8],OFF],hollow:0.8,shift:.35,wedge:.24,shore:-.05,hold:7.5,best:0.3,tide:0.35,td:[0,1]},
 goochs:{kind:'steep and fast',say:'Quick drops and the best odds of a barrel on this list, on a south swell.',peaks:[[.5,0,.56,.6],[-1,-.36,.55,.55],OFF],hollow:0.95,shift:.25,wedge:.2,shore:-.08,hold:7.5,best:0.35,tide:0.45,td:[.08,.8]},
 ogunquit:{kind:'rivermouth',say:'A long right down the sandbar, with a fast left inside. At low tide it drains and barrels.',peaks:[[.3,.04,.6,1],OFF,OFF],hollow:0.97,shift:.08,wedge:.2,shore:.05,hold:9,best:0.05,tide:0.85,td:[0,.86]},
 shortsands:{kind:'A-frame wedge',say:'One peak that jumps up and breaks both ways. The left is steep, fast and hollow.',peaks:[[.34,.06,.62,1],OFF,OFF],hollow:0.92,shift:.16,wedge:.5,shore:-.12,hold:7.5,best:0.4,tide:0.25,td:[0,1]},
 longsands:{kind:'fat and mellow',say:'Lots of easy peaks for a longer board. Closes out once it gets big.',peaks:[[.4,0,1.05,1.15],[-.9,-.3,1.1,1.05],OFF],hollow:0.32,shift:.4,wedge:.08,shore:-.02,hold:4.8,best:0.3,tide:0.4,td:[.05,.7]}};
const RM=95; // metres in one patch radius, so the gap between waves is the real gap for that period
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
uniform vec4 uQ;     // break nearer the beach, how much peaks move wave to wave, wedge
uniform mat4 uVP;
const float TAU=6.2831853;
float hs(float n){return fract(sin(n*127.1+11.7)*43758.5453);}
float ns(float x,float k){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(hs(i+k*57.3),hs(i+1.+k*57.3),f);}
float inv(float p){float x=clamp((p-uP.x)*uP.y,0.,510.99);int i=int(x);return mix(texelFetch(uInv,ivec2(i,0),0).r,texelFetch(uInv,ivec2(i+1,0),0).r,x-float(i))+max(0.,(p-uP.x)*uP.y-511.)*.01+min(0.,(p-uP.x)*uP.y)*.01;}
float stg(float q){float o=mix(.42,.1,uW.w);/* the mouth: a hollow wave opens all at once, a soft one slowly */return q<-.6?0.:q<-.14?(q+.6)/.46:q<-.03?1.+(q+.14)/.11:q<-.03+o?2.+.72*(q+.03)/o:q<.46?2.72+.28*(q+.03-o)/(.49-o):q<.62?3.+(q-.46)/.16:4.;}
float bank(float z,float id,out float w){float m=-9.;w=0.;for(int i=0;i<3;i++){float d=z-uPk[i].x-uQ.y*(hs(id*1.7+float(i)*3.)-.5);if(uM.y<.5&&uPk[1].y>-5.)d=mod(d+1.1,2.2)-1.1;float s=d<0.?uPk[i].z:uPk[i].w,b=uPk[i].y-s*(sqrt(d*d+.045)-.212);m=max(m,b);w=max(w,exp(-d*d*7.)*step(-5.,uPk[i].y));}return max(m,-.95);}
vec4 crest(float i,float z){ // x, height, stage, q
 float id=i-uW.z,x=inv(uW.y+i*TAU-uP.z*z);
 float wd;float q=x+uQ.x+bank(z,id,wd)+uB.y*(ns(z*3.1+id*5.3,1.)+.6*ns(z*7.7+id*2.1,2.)-.8);
 float s=stg(q),h=uW.x*(.84+.16*hs(id))*(1.-uQ.z*.6+uQ.z*.75*wd)*(1.-uB.z*ns(z*mix(1.3,4.6,uB.w)+id*7.7+uC.w*.05,3.));
 h*=s<1.?mix(.66,1.,s):s<3.?1.:s<4.?mix(1.,.8,s-3.):.8*exp(-(q-.6)*1.5);
 return vec4(x,h,s,q);}
vec2 tp(int r,float m){float x=clamp(m,0.,float(${M-1})-.001);int i=int(x);return mix(texelFetch(uPose,ivec2(i,r),0).rg,texelFetch(uPose,ivec2(i+1,r),0).rg,x-float(i));}
vec2 pose(float s,float m){int i=int(min(3.,floor(s)));float f=s-float(i);vec2 p=mix(tp(i+5,m),tp(i+6,m),f);return uW.w<.5?mix(mix(tp(i+10,m),tp(i+11,m),f),p,smoothstep(.22,.42,uW.w)):mix(p,mix(tp(i,m),tp(i+1,m),f),smoothstep(.5,.85,uW.w));}
float chop(vec2 p,out float cap){float y=0.,a=1.;cap=0.;vec2 d=uC.xy;float k=26.;
 for(int j=0;j<5;j++){float r=(float(j)-2.)*.42*(j%2==0?1.:-1.);vec2 e=vec2(d.x*cos(r)-d.y*sin(r),d.x*sin(r)+d.y*cos(r));
  float w=dot(p,e)*k-uC.w*sqrt(k)*.62+float(j)*2.1+1.3*sin(dot(p,vec2(-e.y,e.x))*k*.31+float(j)*1.7);float c=.5+.5*sin(w);y+=a*(pow(c,1.7)-.38);a*=.78;k*=1.42;}
 cap=y;return y;}
struct V{vec3 p;float foam;float under;float cap;float wl;};
float water(float z){return uTd.x+uTd.z*sin(uW.y+z*.7)+.02*sin(z*5.+uC.w*.5)*sin(uW.y*.5+z*2.)+.008*sin(z*17.-uC.w*.35);}
V surf(float i,float f,float z){V v;vec4 a=crest(i,z);float gap;vec4 b=crest(i+1.,z);gap=max(.001,b.x-a.x);
 float wide=min(gap*.6,mix(gap*.5,pose(a.z,float(${M-1})).x*a.y,smoothstep(0.,1.,a.z)));float x,y;v.under=0.;
 if(f<.5){float m=f*2.*float(${M-1});vec2 q=pose(a.z,m);float w=pose(a.z,float(${M-1})).x;x=a.x+q.x/w*wide;y=q.y*a.y;
  y-=uTd.y*a.y*smoothstep(.62,1.,f*2.)*smoothstep(.5,1.4,a.z)*(1.-smoothstep(3.2,4.,a.z));
  float top=1.-smoothstep(.15,.8,f*2.);v.foam=mix(smoothstep(1.35,2.3,a.z)*top*1.1,0.,uW.w)+smoothstep(3.12,3.75,a.z)*(1.-.5*f*2.);
  v.under=smoothstep(1.9,2.4,a.z)*(1.-smoothstep(3.1,3.8,a.z))*smoothstep(.35,.7,uW.w)*smoothstep(.455,.5,f*2.)*(1.-smoothstep(.78,1.,f*2.));}
 else{float t=(f-.5)*2.;float ld=smoothstep(0.,1.,b.z)*.3,tt=clamp((t-ld)/(1.-ld),0.,1.);x=mix(a.x+wide,b.x,t);y=pow(.5-.5*cos(3.14159*tt),mix(1.1,1.9,smoothstep(0.,1.,b.z)))*b.y*pose(b.z,0.).y;
  y-=uTd.y*a.y*(1.-smoothstep(0.,.4,t))*smoothstep(.5,1.4,a.z)*(1.-smoothstep(3.2,4.,a.z));
  v.foam=smoothstep(3.2,4.,b.z)*smoothstep(.55,1.,t)*.8+smoothstep(3.6,4.,a.z)*(1.-smoothstep(.0,.35,t))*.7;}
 float c;float ch=chop(vec2(x,z),c);y+=ch*uC.z*(1.-.7*v.under);v.cap=c;
 float lump=ns(x*5.5+uC.w*.22,5.)*ns(z*5.+uC.w*.17,6.);y+=(lump-.28)*uC.z*2.2*uB.w;
 y+=uS.z*sin(dot(vec2(x,z),uS.xy)*uP.w-uS.w);
 y+=v.foam*(hs(floor(f*90.)+i*13.+floor(z*150.)*3.1+floor(uC.w*9.)*1.7)-.4)*uW.x*.16;
 for(int k=0;k<4;k++){float ag=uRp[k].z;if(ag<4.){float d=distance(vec2(x,z),uRp[k].xy),w=(d-ag*.3)*44.;y+=uRp[k].w*exp(-w*w*.07)*cos(w)*smoothstep(0.,.25,ag)*(1.-ag/4.);}}
 v.wl=water(z);y*=smoothstep(v.wl+.02,v.wl-.2,x);v.foam*=smoothstep(v.wl+.01,v.wl-.03,x);float dn=max(0.,x-v.wl);y+=dn*.05+smoothstep(0.,.16,dn)*(.016*sin(z*5.3+sin(x*4.)*1.7)+.009*sin(z*12.+x*7.)+.012);
 v.p=vec3(x,y,z);return v;}
float edge(vec2 p){return uM.y>.5?smoothstep(1.,.66,length(p)):1.;}
`;
const VS=HEAD+`
in vec2 aP;in float aZ;uniform float uN0;out vec3 vP;out float vZ,vFoam,vUnder,vCap,vWl;out vec2 vU;
void main(){float z=aZ*uM.x+uM.w,i=floor(aP.x)+uN0;V v=surf(i,aP.y,z);v.p.y*=edge(v.p.xz);if(uM.y>.5){float r=length(v.p.xz);float e=smoothstep(.8,1.,r);v.p.y-=.055*r*r*r*r+.06*e*e;v.under*=smoothstep(.95,.6,r);}vP=v.p;vZ=aZ;vFoam=v.foam;vUnder=v.under;vCap=v.cap;vWl=v.wl;vU=vec2((aP.x+uN0-uW.z)*1.+aP.y,aZ);gl_Position=uVP*vec4(v.p,1.);}`;
const SKYF=`uniform vec3 uTop,uMid,uBg,uOrb,uCloud;uniform float uHt;uniform vec4 uSun,uAir; // sun or moon: x, y, strength, moon phase (-1 for the sun). air: cloud, time, night, dark
float sh2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh2(i),sh2(i+vec2(1,0)),f.x),mix(sh2(i+vec2(0,1)),sh2(i+1.),f.x),f.y);}
vec3 sky(){vec2 p=gl_FragCoord.xy/uHt;float y=p.y;vec3 c=y>.5?mix(uMid,uTop,smoothstep(.5,1.,y)):mix(uBg,uMid,smoothstep(.14,.5,y));
 float up=smoothstep(.36,.6,y);
 if(uAir.z>.01){vec2 g=p*46.;vec2 i=floor(g);float s=sh2(i);vec2 q=fract(g)-vec2(.2+.6*sh2(i+7.),.2+.6*sh2(i+3.));c=mix(c,vec3(1.,.96,.9),step(.93,s)*smoothstep(.075,.0,length(q))*up*uAir.z*(1.-uAir.x)*(.55+.45*sin(uAir.y*(.6+s)+s*90.))*mix(.75,.9,uAir.w));}
 float d=distance(p,uSun.xy);vec2 q=(p-uSun.xy)/.042;float disc=1.-smoothstep(.95,1.03,length(q));
 if(uSun.w>=0.){float k=cos(6.28318*uSun.w)*sqrt(max(0.,1.-q.y*q.y));disc*=smoothstep(-.05,.05,(uSun.w<.5?q.x:-q.x)-k);}
 c=mix(c,uOrb,clamp(uSun.z*(.42*exp(-d*d*(uSun.w<0.?13.:60.))+disc*.9),0.,1.));
 vec2 w=vec2(p.x*1.15+uAir.y*.006,y*6.5);float n=.55*sn(w*1.3)+.28*sn(w*2.9+4.)+.17*sn(w*6.3+9.);
 float k=smoothstep(.78-.62*uAir.x,1.02-.5*uAir.x,n)*up*smoothstep(.02,.2,uAir.x);c=mix(c,uCloud,k*.62);
 return c;}
`;
const FS=`#version 300 es
precision highp float;in vec3 vP;in float vZ,vFoam,vUnder,vCap,vWl;in vec2 vU;out vec4 o;
${SKYF}uniform vec4 uM;uniform vec3 uC1,uC2,uC3,uInk,uSand,uShade;uniform float uLines,uPx,uCaps,uH,uT;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){float r=length(vP.xz);
 if(uM.y>.5?r>1.:(vP.x<uM.z))discard;
 float g=vZ*.5+.5;vec3 c=g<.5?mix(uC1,uC2,g*2.):mix(uC2,uC3,g*2.-1.);
 float hh=clamp(vP.y/max(uH,.03),0.,1.);
 float wash=clamp(vFoam*(.55+.6*h2(floor(vec2(vP.x+vP.y*.7,vP.z)*60.))),0.,1.);float cap=uCaps*smoothstep(.75,1.3,vCap);
 vec3 fill=mix(uBg,c,.05+.13*hh);fill=mix(fill,mix(c,uShade,.6),vUnder*.88);fill=mix(fill,mix(vec3(1.),mix(c,vec3(1.),.45),uAir.w),max(wash*.72,cap*.85)*(1.-.45*uAir.w));
 float l=vZ*uLines,fw=fwidth(l),d=abs(fract(l)-.5)/max(fw,1e-5),w=uPx*(.42+.3*hh);
 float line=1.-smoothstep(w-.5,w+.6,d);line=mix(line,clamp(w*2.*fw,0.,.8),smoothstep(.3,.75,fw));
 vec3 lc=mix(c,uInk,.12+.25*hh*(1.-wash));float al=mix(.95,.5,wash);
 vec3 col=mix(fill,lc,line*al);
 float dots=step(1.-.2*wash-.1*cap,h2(floor(vec2(vP.x+vP.y*.7,vP.z)*300.)+floor(uT*5.)*.37));col=mix(col,mix(c,uBg,.25),dots*.8*max(wash,cap));
 float bx=vP.x-vWl-(h2(vec2(floor(l),3.))-.5)*.045,t=clamp(bx/.45,0.,1.),dry=smoothstep(-.05,.0,bx);col=mix(col,mix(fill,mix(uBg,uSand,.1),smoothstep(-.1,.0,bx)),dry);float sl=1.-smoothstep(uPx*.42-.5,uPx*.42+.6,d);sl=mix(sl,clamp(uPx*.84*fw,0.,.8),smoothstep(.3,.75,fw));col=mix(col,uSand,sl*smoothstep(-.002,.02,bx)*mix(.95,.55,t));
 float a=uM.y>.5?1.:smoothstep(uM.z,uM.z+1.2,vP.x)*smoothstep(1.,.45,vZ);
 o=vec4(a<.999?mix(sky(),col,a):col,1.);}`;
const VS_P=HEAD+`
in vec4 aS;uniform float uN0,uNW,uDpr;uniform vec2 uSp;out float vA;out float vK;
void main(){float i=floor(aS.x*uNW)+uN0,z=(aS.y*2.-1.)*uM.x+uM.w;vec4 c=crest(i,z);float life=fract(uC.w*(.45+.5*aS.w)+aS.z*7.),s=c.z;
 float lip=smoothstep(.75,1.5,s)*(1.-smoothstep(3.1,3.8,s))*uSp.x,ww=smoothstep(2.5,3.3,s)*(1.-smoothstep(3.7,4.,s)*.45)*uSp.y;bool pl=aS.w<.55;
 vec2 q=pose(s,pl?${(M*.14).toFixed(1)}:${(M*.46).toFixed(1)});vec3 p=vec3(c.x+q.x*c.y,q.y*c.y,z);
 if(pl){p.xz+=uC.xy*life*(.1+.16*aS.z);p.y+=c.y*(.1+.45*aS.w)*life*(1.3-life);}
 else{p.x+=c.y*(aS.z-.45)*.9;p.y=c.y*(.1+ (.35+.9*aS.z)*4.*life*(1.-life)*.75);p.xz+=uC.xy*life*.03;}
 float k=pl?lip:ww;vA=k*(1.-life)*edge(p.xz)*step(.12,c.y/.3+.1);vK=pl?1.:0.;if(uM.y>.5&&length(p.xz)>.98||p.x>water(p.z)-.02)vA=0.;
 gl_Position=uVP*vec4(p,1.);gl_PointSize=vA<.02?0.:uDpr*(pl?1.3+1.5*aS.z:1.5+2.4*aS.z)*2.6/gl_Position.w;}`;
const FS_P=`#version 300 es
precision highp float;in float vA,vK;out vec4 o;uniform vec3 uC1;void main(){float d=length(gl_PointCoord-.5);if(d>.5||vA<.02)discard;o=vec4(mix(vec3(1.),mix(uC1,vec3(1.),.35),step(.5,fract(vA*17.))),min(1.,vA*1.3)*smoothstep(.5,.36,d));}`;
const VS_K=`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),1.,1.);}`;
const FS_K=`#version 300 es
precision highp float;${SKYF}out vec4 o;void main(){o=vec4(sky()+(sh2(gl_FragCoord.xy)-.5)/200.,1.);}`;
// the underside: every line rolls over the rim and curves back beneath, each fading at its own depth
const BN=64;
const VS_B=`#version 300 es
precision highp float;uniform mat4 uVP;uniform float uRows,uT;out vec3 vP;out float vZ,vD;
void main(){int q=gl_VertexID/6,c=gl_VertexID%6;int s=q%${BN},j=q/${BN};s+=(c==1||c==2||c==4)?1:0;j+=(c==2||c==4||c==5)?1:0;
 float z=sin((float(j)/uRows*2.-1.)*1.5707963),a=float(s)/float(${BN})*3.14159265,R=sqrt(max(0.,1.-z*z));vD=sin(a)*R;
 vP=vec3(R*cos(a)*(1.-.1*vD*vD),-.115-.42*vD+.012*vD*sin(uT*.5+z*3.),z);vZ=z;gl_Position=uVP*vec4(vP,1.);}`;
const FS_B=`#version 300 es
precision highp float;in vec3 vP;in float vZ,vD;out vec4 o;${SKYF}uniform vec3 uC1,uC2,uC3,uInk,uSand,uShade;uniform float uLines,uPx,uT,uWl;
void main(){float g=vZ*.5+.5;vec3 c=g<.5?mix(uC1,uC2,g*2.):mix(uC2,uC3,g*2.-1.);vec3 sk=sky();
 float l=vZ*uLines,n=floor(l),fw=fwidth(l),d=abs(fract(l)-.5)/max(fw,1e-5),e=.5+.5*sh2(vec2(n,5.))+.05*sin(uT*.45+n*.8);
 float beach=smoothstep(-.03,.03,vP.x-uWl-.1*vD);vec3 fill=mix(mix(uBg,c,.14),mix(uBg,uSand,.12),beach);fill=mix(fill,sk,smoothstep(.0,.8,vD));
 float w=uPx*.45*(1.-.45*vD),line=1.-smoothstep(w-.5,w+.6,d);line=mix(line,clamp(w*2.*fw,0.,.8),smoothstep(.3,.75,fw));
 vec3 lc=mix(mix(c,uInk,.12),uSand,beach);o=vec4(mix(fill,lc,line*.92*smoothstep(e,e-.55,vD)),1.);}`;
const VS_W=`#version 300 es
precision highp float;in vec4 aS;in vec2 aE;uniform mat4 uVP;uniform vec4 uM,uWd;uniform vec2 uRes;uniform float uT,uPx,uY;out float vA;
void main(){float n=step(aS.w,uWd.z);vec2 d=uWd.xy,s=vec2(-d.y,d.x);float R=uM.y>.5?.96:1.9,u=fract(aS.x+uT*uWd.w*(.8+.4*aS.y))*2.-1.;float off=(aS.z*2.-1.)*R,L=(.05+.2*uWd.w*3.);
 vec2 c=s*off+d*u*sqrt(max(0.,R*R-off*off));if(uM.y<.5)c.y+=.5;float y=uY+.16*aS.y;
 vec4 A=uVP*vec4(c.x-d.x*L*.5,y,c.y-d.y*L*.5,1.),B=uVP*vec4(c.x+d.x*L*.5,y,c.y+d.y*L*.5,1.),P=mix(A,B,aE.x);vec2 t=normalize((B.xy/B.w-A.xy/A.w)*uRes+1e-6);P.xy+=vec2(-t.y,t.x)*aE.y*uPx*mix(.3,1.,aE.x)/uRes*2.*P.w;
 vA=n*(1.-pow(abs(u),3.))*aE.x;gl_Position=P;}`;
const FS_W=`#version 300 es
precision highp float;in float vA;uniform vec3 uInk;out vec4 o;void main(){o=vec4(uInk,vA*.5);}`;

const m4=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
export class Ocean{
 constructor(cv){this.cv=cv;const gl=this.gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw new Error('webgl');
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x)+s.split('\n').length);return x};
  const pr=(v,f,at)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));at.forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k)}return{p,u}};
  this.S=pr(VS,FS,['aP','aZ']);this.P=pr(VS_P,FS_P,['aS']);this.A=pr(VS_W,FS_W,['aS','aE']);this.K=pr(VS_K,FS_K,[]);this.B=pr(VS_B,FS_B,[]);const P0=[244/255,237/255,229/255];this.sky={top:P0,mid:P0,orb:P0,cloud:[1,1,1],sun:[0,0,0,-1],air:[0,0,0]};this.bg=P0;this.dark=false;this.vk=gl.createVertexArray();
  const small=Math.min(innerWidth,innerHeight)<560;this.rows=small?120:210;this.lines=small?60:90;this.NW=18;this.F=small?84:136;
  // mesh: one strip per wave slot, so only the slots in view are drawn
  const F=this.F,Z=this.rows,vp=new Float32Array((F+1)*(Z+1)*this.NW*3);let k=0;for(let w=0;w<this.NW;w++)for(let j=0;j<=Z;j++)for(let i=0;i<=F;i++){vp[k++]=w;vp[k++]=Math.min(.99999,i/F);vp[k++]=j/Z*2-1}
  const id=new Uint32Array(F*Z*6*this.NW);k=0;for(let w=0;w<this.NW;w++)for(let j=0;j<Z;j++)for(let i=0;i<F;i++){const a=w*(F+1)*(Z+1)+j*(F+1)+i,b=a+F+1;id[k++]=a;id[k++]=b;id[k++]=a+1;id[k++]=a+1;id[k++]=b;id[k++]=b+1}
  this.va=gl.createVertexArray();gl.bindVertexArray(this.va);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vp,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,12,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,12,8);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,id,gl.STATIC_DRAW);
  let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;this.np=small?2600:6000;const sp=new Float32Array(this.np*4).map(rnd);this.vp=gl.createVertexArray();gl.bindVertexArray(this.vp);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,sp,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  this.nw=90;const wq=[];for(let i=0;i<this.nw;i++){const s=[rnd(),rnd(),rnd(),rnd()];for(const e of[[0,-1],[1,-1],[0,1],[0,1],[1,-1],[1,1]])wq.push(...s,...e)}this.vw=gl.createVertexArray();gl.bindVertexArray(this.vw);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(wq),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
  // wave shapes, smoothed into a small lookup picture
  const tx=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t};
  const ps=new Float32Array(M*15*2);[...THROW,...PITCH,...SPILL].forEach((q,r)=>{for(let m=0;m<M;m++){const x=m/(M-1)*13,i=Math.min(12,x|0),t=x-i,g=(o,d)=>q[2*clamp(i+o,0,13)+d],cr=d=>.5*(2*g(0,d)+(g(1,d)-g(-1,d))*t+(2*g(-1,d)-5*g(0,d)+4*g(1,d)-g(2,d))*t*t+(3*g(0,d)-g(-1,d)-3*g(1,d)+g(2,d))*t*t*t);ps[(r*M+m)*2]=cr(0);ps[(r*M+m)*2+1]=Math.max(0,cr(1))}});
  this.tp=tx();gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,M,15,0,gl.RG,gl.FLOAT,ps);this.ti=tx();
  this.phase=0;this.ph2=0;this.t=0;this.cur=null;this.cam={yaw:0,pitch:.4,dist:4,tx:0,ty:0};this.round=1;this.rip=[];this.size()}
 size(){const r=this.cv.getBoundingClientRect(),d=this.dpr=Math.min(2,devicePixelRatio||1);this.W=r.width;this.H=r.height;this.cv.width=Math.round(r.width*d);this.cv.height=Math.round(r.height*d)}
 set(s){this.to=s;if(!this.cur)this.cur=JSON.parse(JSON.stringify(s))}
 // how conditions become shape. Everything the wave does is decided here.
 static shape(c){ // ft, T, wind mph, windA (radians, heading; 0 = straight onshore), tide 0..1, swellA, ft2,T2,A2
  const off=-Math.cos(c.windA),v=c.wind,side=1-Math.abs(off),per=smo(5.5,12.5,c.T);
  const rough=off>0?mixn(.8,.13,smo(.05,.75,off)):mixn(.8,1,smo(0,.6,-off));
  const dirt=clamp(rough*smo(3,19,v)+(off>.3?.3*smo(20,36,v):0)),groom=Math.max(0,off)*smo(3,10,v)*(1-smo(24,36,v));
  const b=c.bk||BREAKS.fortunes,[,lo,hi]=c.size||[1,3,6.5],soft=clamp((c.tide-b.td[1])/.28),drain=smo(.45,.08,c.tide),shut=clamp(smo(b.hold,b.hold*1.55,c.ft)+.6*clamp((b.td[0]-c.tide)/.2));
  // a barrel needs all of it at once: the right beach, enough size, period, clean wind and the right tide
  const clean=v<4?.95:clamp(1.04-1.15*dirt+.1*groom),tideF=clamp(1-b.tide*Math.abs(c.tide-b.best)*1.4,.3,1);
  const hol=clamp((.5+.62*b.hollow)*smo(1.6,3.1,c.ft)*(.6+.4*smo(5,10,c.T))*clean*tideF*(1-.75*soft));
  return{off,dirt,hol,per,groom,shut,soft,drain,b,rag:.015+.42*dirt+.05*(1-per),peak:.035+.5*dirt+.1*(1-per),spray:smo(6,20,v)*Math.max(0,off),caps:smo(11,24,v)*(off>.3?.45:1)*Math.min(1,dirt*1.6+.2)}}
 step(dt){const c=this.cur,t=this.to,k=1-Math.exp(-dt*(this.fast>1?1.5:4));if(!c)return;for(const p in t){if(p==='bk'||p==='size'){c[p]=t[p];continue}if(p==='col'||p==='pk'){c[p]=c[p].map((q,i)=>q.map((v,j)=>v+(t[p][i][j]-v)*k));continue}if(p==='bz'){c.bz=c.bz.map((v,i)=>v+(t.bz[i]-v)*k);continue}if(p==='windA'||p==='swellA'||p==='A2'){c[p]+=Math.atan2(Math.sin(t[p]-c[p]),Math.cos(t[p]-c[p]))*k;continue}c[p]+=(t[p]-c[p])*k}
  this.t+=dt;this.phase+=dt*TAU/Math.max(3,c.T)*(this.fast||1);this.ph2+=dt*TAU/Math.max(3,c.T2||6)}
 table(xs){const c=this.cur,k0=TAU*TAU/(G*c.T*c.T)*RM,kz=k0*Math.sin(clamp(c.swellA,-1.2,1.2)),db=Math.max(.5,c.ft/3.28/.78),n=420,P=[0],X=[],lo=xs-.25,hi=2.1,dx=(hi-lo)/n;
  const kk=x=>{const q=x<.1?1+(.1-x)*1.5:Math.max(.35,1-(x-.1)*.75),d=db*q+.7+(c.tide-.4)*.8,k=k0/Math.sqrt(Math.tanh(k0/RM*Math.max(.4,d)));return Math.sqrt(Math.max(.2*k*k,k*k-kz*kz))};
  for(let i=0;i<=n;i++){X.push(lo+i*dx);if(i)P.push(P[i-1]+kk(lo+(i-.5)*dx)*dx)}
  const at=P[Math.round((.1-lo)/dx)],p0=P[0]-at,p1=P[n]-at,T=new Float32Array(512);let j=0;for(let i=0;i<512;i++){const p=p0+(p1-p0)*i/511+at;while(j<n-1&&P[j+1]<p)j++;T[i]=X[j]+(p-P[j])/(P[j+1]-P[j])*dx}
  return{T,p0,sc:511/(p1-p0),p1,kz}}
 view(){const c=this.cam,cy=Math.cos(c.yaw),sy=Math.sin(c.yaw),cp=Math.cos(c.pitch),sp=Math.sin(c.pitch),e=[c.tx+cy*cp*c.dist,c.ty+sp*c.dist,(c.tz||0)+sy*cp*c.dist],f=[-cy*cp,-sp,-sy*cp],r=[-f[2],0,f[0]];const l=Math.hypot(...r)||1;r[0]/=l;r[2]/=l;const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const V=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-d(r,e),-d(u,e),d(f,e),1]),as=this.W/this.H,fv=c.fov||.52,q=1/Math.tan(fv/2),n=.05,z=30,Pm=new Float32Array([q/as,0,0,0,0,q,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]);this.eye=e;this.fwd=f;this.rgt=r;this.upv=u;return this.VP=m4(Pm,V)}
 // drop a ripple where a point on the screen meets the water
 poke(px,py){const c=this.cam,f=this.fwd,r=this.rgt,u=this.upv,k=Math.tan((c.fov||.52)/2),a=(px/this.W*2-1)*k*this.W/this.H,b=(1-py/this.H*2)*k,d=[0,1,2].map(i=>f[i]+r[i]*a+u[i]*b);if(d[1]>-.01)return false;const t=(this.h*.3-this.eye[1])/d[1],x=this.eye[0]+d[0]*t,z=this.eye[2]+d[2]*t;if(this.round&&Math.hypot(x,z)>1)return false;this.rip.push([x,z,this.t]);if(this.rip.length>4)this.rip.shift();return true}
 project(x,y,z){const m=this.VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];return[(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5*this.W+this.W/2,this.H/2-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5*this.H,w]}
 draw(){const gl=this.gl,c=this.cur;if(!c||!this.W)return;const s=this.sh=Ocean.shape(c),open=!this.round,zh=open?2.7:1,zo=open?.95:0,xs=open?-3.2:-1,tb=this.table(xs),vp=this.view(),h=.0185*Math.pow(Math.max(.4,c.ft),1.31)*(1-.32*s.soft)*(1+.28*s.hol*smo(2,4,c.ft));this.h=h;
  gl.viewport(0,0,this.cv.width,this.cv.height);const bg=this.bg,ink=this.dark?[1,.95,.89]:[59/255,34/255,25/255],Y=this.sky;gl.clearColor(...bg,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);const paper=o=>{const u=o.u;gl.useProgram(o.p);gl.uniform3fv(u.uTop,Y.top);gl.uniform3fv(u.uMid,Y.mid);gl.uniform3fv(u.uBg,bg);gl.uniform3fv(u.uOrb,Y.orb);gl.uniform3fv(u.uCloud,Y.cloud);gl.uniform1f(u.uHt,this.cv.height);const cm=this.cam;gl.uniform4f(u.uSun,(Y.sun[0]-(cm.yaw+1.16)*.7)*(this.W/this.H),Y.sun[1]+(cm.pitch-.17)*.5,Y.sun[2]*(1-smo(.4,1,cm.pitch)),Y.sun[3]);gl.uniform4f(u.uAir,Y.air[0],this.t%4000,Y.air[1],this.dark?1:0);
   u.uInk&&gl.uniform3fv(u.uInk,ink);u.uSand&&gl.uniform3fv(u.uSand,this.dark?[.80,.61,.47]:[.725,.555,.425]);u.uShade&&gl.uniform3fv(u.uShade,this.dark?[.01,.015,.04]:[59/255,34/255,25/255])};
  paper(this.K);gl.bindVertexArray(this.vk);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);paper(this.S);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.ti);gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,512,1,0,gl.RED,gl.FLOAT,tb.T);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.tp);
  const ph=((this.phase%TAU)+TAU)%TAU,cyc=Math.floor(this.phase/TAU),kzm=Math.abs(tb.kz)*(zh+zo),n0=Math.floor((tb.p0-ph-kzm)/TAU),n1=Math.ceil((tb.p1-ph+kzm)/TAU),NW=Math.min(this.NW,n1-n0+1),w=[Math.cos(c.windA),Math.sin(c.windA)],wy=.2*h+.018*smo(4,30,c.wind)*s.dirt*1.5+.0012*smo(2,10,c.wind),k2=TAU*TAU/(G*Math.max(3,c.T2)**2)*RM*1.5;
  const uni=o=>{gl.useProgram(o.p);const u=o.u;u.uPose&&gl.uniform1i(u.uPose,0);u.uInv&&gl.uniform1i(u.uInv,1);gl.uniform4f(u.uW,h,ph,cyc%4096,s.hol);u.uB&&gl.uniform4f(u.uB,0,s.rag,s.peak,s.dirt);u.uC&&gl.uniform4f(u.uC,w[0],w[1],.0012*smo(2,10,c.wind)+.021*s.dirt,this.t%600);u.uS&&gl.uniform4f(u.uS,Math.cos(c.A2),Math.sin(c.A2),Math.min(.03,.0075*c.ft2),this.ph2%TAU);u.uP&&gl.uniform4f(u.uP,tb.p0,tb.sc,tb.kz,k2);gl.uniform4f(u.uM,zh,open?0:1,xs,zo);if(u['uRp[0]']){const o=[];for(let i=0;i<4;i++){const q=this.rip[i];o.push(q?q[0]:0,q?q[1]:0,q?this.t-q[2]:9,.015+h*.06)}gl.uniform4fv(u['uRp[0]'],o)}u.uTd&&gl.uniform4f(u.uTd,mixn(.62,.92,c.tide),.2*s.drain,.022+.03*smo(1,6,c.ft),0);gl.uniformMatrix4fv(u.uVP,false,vp);u.uN0&&gl.uniform1f(u.uN0,n0);const pk=u['uPk[0]'];if(pk){const o=[];for(let i=0;i<3;i++){const q=c.pk[i],m=mixn(1,.2,s.shut)*mixn(1,.72,s.dirt)*mixn(1,.84,s.drain)*mixn(1,1.35,s.soft);o.push(q[0],q[1]*mixn(1,.3,s.shut),q[2]*m,q[3]*m)}gl.uniform4fv(pk,o);gl.uniform4f(u.uQ,c.bz[0]+mixn(.1,-.16,c.tide)-.2*s.soft,c.bz[1]+.25*s.dirt,c.bz[2]*(1-.5*s.shut),0)}};
  uni(this.S);const u=this.S.u,C=c.col;gl.uniform3fv(u.uBg,bg);gl.uniform3fv(u.uC1,C[0]);gl.uniform3fv(u.uC2,C[1]);gl.uniform3fv(u.uC3,C[2]);gl.uniform1f(u.uLines,this.lines*(open?1.05:.5));gl.uniform1f(u.uPx,this.dpr);gl.uniform1f(u.uCaps,s.caps);gl.uniform1f(u.uH,h);gl.uniform1f(u.uT,this.t%600);
  gl.bindVertexArray(this.va);gl.drawElements(gl.TRIANGLES,NW*this.F*this.rows*6,gl.UNSIGNED_INT,0);
  if(!open){paper(this.B);const b=this.B.u;gl.uniformMatrix4fv(b.uVP,false,vp);gl.uniform1f(b.uRows,this.rows);gl.uniform1f(b.uT,this.t%4000);gl.uniform3fv(b.uC1,C[0]);gl.uniform3fv(b.uC2,C[1]);gl.uniform3fv(b.uC3,C[2]);gl.uniform1f(b.uLines,this.lines*.5);gl.uniform1f(b.uPx,this.dpr);gl.uniform1f(b.uWl,mixn(.62,.92,c.tide));gl.bindVertexArray(this.vk);gl.drawArrays(gl.TRIANGLES,0,this.rows*BN*6)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  uni(this.P);gl.uniform1f(this.P.u.uNW,NW);gl.uniform1f(this.P.u.uDpr,this.dpr);gl.uniform2f(this.P.u.uSp,s.spray,.35+.65*smo(1,5,c.ft));gl.uniform3fv(this.P.u.uC1,C[0]);gl.bindVertexArray(this.vp);gl.drawArrays(gl.POINTS,0,this.np);
  gl.useProgram(this.A.p);const a=this.A.u;gl.uniformMatrix4fv(a.uVP,false,vp);gl.uniform4f(a.uM,zh,open?0:1,xs,0);gl.uniform4f(a.uWd,w[0],w[1],smo(1,26,c.wind)*.95,.05+.011*c.wind);gl.uniform2f(a.uRes,this.cv.width,this.cv.height);gl.uniform1f(a.uT,this.t);gl.uniform1f(a.uPx,this.dpr*.9);gl.uniform1f(a.uY,h*1.25+.06);gl.uniform3fv(a.uInk,ink);gl.bindVertexArray(this.vw);if(c.wind>1.5)gl.drawArrays(gl.TRIANGLES,0,this.nw*6);gl.depthMask(true)}
}
