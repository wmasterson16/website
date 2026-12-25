/* The mountain, in WebGL. One unit is a kilometre: x is east, y is up, z is south. */
const TALL=1.7,V3=THREE.Vector3;
const NOISE=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
// how much of a point shows: a cut circle, or land that fades away
const EDGE=`uniform float uR,uFlat;float edge(vec2 p){float r=length(p);return mix(step(r,uR),1.-smoothstep(uR*.66,uR*1.,r),uFlat);}`;
const FAT=`attribute vec3 a,b;attribute vec4 ca,cb;attribute float w;uniform vec2 uPx;varying vec4 vC;varying vec3 vP;varying float vS;
void main(){vec4 A=projectionMatrix*viewMatrix*vec4(a,1.),B=projectionMatrix*viewMatrix*vec4(b,1.);vec2 d=normalize((B.xy/B.w-A.xy/A.w)*uPx+1e-5),n=vec2(-d.y,d.x);
vec4 P=position.x<.5?A:B;P.xy+=n*position.y*w/uPx*P.w;gl_Position=P;vC=position.x<.5?ca:cb;vP=position.x<.5?a:b;vS=position.y;}`;
class Scene{
  constructor(cv){this.r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});this.s=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(28,1,.05,60);this.cv=cv;
    this.view={yaw:0,pitch:.36,zoom:1};this.drift=0;this.t=0;
    this.u={uR:{value:3},uFlat:{value:0},uLand:{value:1},uT:{value:0},uBg:{value:new THREE.Color()},uInk:{value:new THREE.Color()},uGood:{value:new THREE.Color()},uIce:{value:new THREE.Color()},uWet:{value:new THREE.Color()},uPow:{value:new THREE.Color()},uV:{value:null},uD:{value:1},uB:{value:Array.from({length:16},()=>new THREE.Vector4())},uE:{value:new THREE.Vector2(500,1270)},uHl:{value:-1},uLayer:{value:0},uC:{value:[0,1,2,3].map(()=>new THREE.Color())},uPx:{value:new THREE.Vector2(1,1)},uDpr:{value:1},
      uWind:{value:new THREE.Vector2()},uLine:{value:0},uRain:{value:0},uSnow:{value:0},uTop:{value:2.6}};
    this.vis=new Uint8Array(1024).map((_,i)=>i%4?128:255);const V=this.u.uV.value=new THREE.DataTexture(this.vis,256,1,THREE.RGBAFormat);V.needsUpdate=true;this.weather()}
  show(f){let c=false;this.m.trails.forEach((t,i)=>{const v=f(t,i)?255:0,l=t.adj||[0,0,0],e=[v,...[l[0],l[1],l[2]/5].map(x=>Math.round(128+127*clamp(x,-1,1)))];for(let k=0;k<4;k++)if(this.vis[i*4+k]!==e[k]){this.vis[i*4+k]=e[k];c=true}});if(c)this.u.uV.value.needsUpdate=true}
  mat(o){return new THREE.ShaderMaterial(Object.assign({uniforms:this.u,transparent:true,depthWrite:false,extensions:{derivatives:true}},o))}
  fat(n){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,-1,0,1,-1,0,1,1,0,0,1,0]),3));g.setIndex([0,1,2,0,2,3]);
    for(const[k,s]of[['a',3],['b',3],['ca',4],['cb',4],['w',1]]){const x=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);x.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,x)}
    const m=new THREE.Mesh(g,this.mat({side:THREE.DoubleSide,vertexShader:FAT,fragmentShader:EDGE+`varying vec4 vC;varying vec3 vP;varying float vS;void main(){float e=edge(vP.xz);if(e<.01)discard;gl_FragColor=vec4(vC.rgb,vC.a*e*(1.-smoothstep(.55,1.,abs(vS))));}`}));m.frustumCulled=false;g.instanceCount=0;return m}
  /* load one mountain */
  load(m){if(this.g)this.s.remove(this.g),this.g.traverse(o=>{if(o.geometry)o.geometry.dispose()});const g=this.g=new THREE.Group();this.s.add(g);this.m=m;
    if(!m.H){const b=atob(m.h),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const q=new Uint16Array(u.buffer);m.H=Float32Array.from(q,v=>v/10);delete m.h}
    const N=m.N,L=m.half/1000;this.u.uR.value=m.R/1000;let lo=1e9,hi=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i/(N-1)*2-1)*L,y=(j/(N-1)*2-1)*L;if(x*x+y*y<this.u.uR.value**2){const h=m.H[j*N+i];lo=Math.min(lo,h);hi=Math.max(hi,h)}}this.lo=lo;this.hi=hi;
    this.u.uE.value.set(...m.el);this.u.uTop.value=(hi-lo)/1000*TALL+3.2;
    const p=new Float32Array(N*N*3),el=new Float32Array(N*N),ix=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;p[k*3]=(i/(N-1)*2-1)*L;p[k*3+1]=this.Y(m.H[k]);p[k*3+2]=-(j/(N-1)*2-1)*L;el[k]=m.H[k];if(i<N-1&&j<N-1){const r=Math.min(Math.hypot(p[k*3],p[k*3+2]));if(r<this.u.uR.value+.06)ix.push(k,k+1,k+N,k+1,k+N+1,k+N)}}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(p,3));G.setAttribute('el',new THREE.BufferAttribute(el,1));G.setIndex(ix);
    const land=new THREE.Mesh(G,this.mat({transparent:true,depthWrite:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:2,vertexShader:`attribute float el;varying float vE;varying vec3 vP;varying float vZ;void main(){vE=el;vP=position;vec4 q=viewMatrix*vec4(position,1.);vZ=-q.z;gl_Position=projectionMatrix*q;}`,
      fragmentShader:EDGE+`uniform vec3 uBg,uInk,uIce;uniform float uD,uDpr,uLand;uniform vec2 uE;varying float vE,vZ;varying vec3 vP;
float ln(float f,float w){float d=fwidth(f);float x=abs(fract(f-.5)-.5)/max(d,1e-5);return (1.-smoothstep(w*.5,w*.5+1.,x))*(1.-smoothstep(.22,.6,d));}
void main(){float r=length(vP.xz);float e=edge(vP.xz);if(e<.01)discard;vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(n.y<0.)n=-n;
float lit=dot(n,normalize(vec3(.55,.62,-.45)));float a=ln(vE/20.,.45*uDpr)*.24,b=ln(vE/100.,.7*uDpr)*.42;float up=smoothstep(uE.x-150.,uE.y,vE);
float k=max(a,b)*mix(.62,1.25,up)*mix(.75,1.15,clamp(lit,0.,1.));
vec3 base=mix(uBg,uInk,mix(.055,.10,uD)*clamp(lit*1.15-.1,0.,1.)*mix(.7,1.,up));if(uD<.5)base=mix(uBg,uInk,.075*(1.-clamp(lit,0.,1.)));
vec3 c=mix(base,uInk,k);float rim=(1.-uFlat)*(1.-smoothstep(0.,1.6*uDpr,abs(r-uR)/max(fwidth(r),1e-5)-.5));c=mix(c,uInk,rim*.5);
gl_FragColor=vec4(c,e*uLand);}`}));land.renderOrder=0;g.add(land);this.land=land;
    this.trails(m,g);this.lifts(m,g);this.seedWind()}
  Y(h){return(h-this.lo)/1000*TALL}
  h(x,z){const m=this.m,N=m.N,L=m.half/1000,u=clamp((x/L+1)/2*(N-1),0,N-1.001),v=clamp((-z/L+1)/2*(N-1),0,N-1.001),i=u|0,j=v|0,f=u-i,g=v-j,H=m.H,k=j*N+i;return(H[k]*(1-f)+H[k+1]*f)*(1-g)+(H[k+N]*(1-f)+H[k+N+1]*f)*g}
  trails(m,g){const curve=p=>{const q=p.map(a=>new V3(a[0]/1000,0,-a[1]/1000));const c=q.length>2?new THREE.CatmullRomCurve3(q,false,'centripetal'):new THREE.LineCurve3(q[0],q[1]);return c.getSpacedPoints(Math.max(3,Math.ceil(c.getLength()/.014)))};
    const mk=(half,lift,only)=>{const P=[],A=[],B=[],I=[];m.trails.forEach((t,id)=>{if(only!==t.o)return;const n=t.pts.length,W=only?half*(t.d==='x'?.8:1):half,C=4;const base=P.length/3;for(let i=0;i<n;i++){const p=t.pts[i],a=t.pts[Math.max(0,i-1)],b=t.pts[Math.min(n-1,i+1)],d=Math.hypot(b.x-a.x,b.z-a.z)||1,sx=-(b.z-a.z)/d,sz=(b.x-a.x)/d,cap=Math.min(1,.35+.65*Math.min(i,n-1-i)/2);for(let c=0;c<=C;c++){const u=c/C*2-1,x=p.x+sx*u*W*cap,z=p.z+sz*u*W*cap;P.push(x,this.Y(this.h(x,z))+lift,z);A.push(u,t.dist[i],t.S[i],t.K[i]);B.push(t.g,'gbkx'.indexOf(t.d),id,this.h(p.x,p.z));if(i<n-1&&c<C){const k=base+i*(C+1)+c;I.push(k,k+1,k+C+1,k+1,k+C+2,k+C+1)}}}});
      const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('A',new THREE.Float32BufferAttribute(A,4));G.setAttribute('B',new THREE.Float32BufferAttribute(B,4));G.setIndex(I);return G};
    m.trails.forEach(t=>{t.pts=curve(t.p);let P=t.pts;P.forEach(p=>p.e=this.h(p.x,p.z));if(P[0].e<P[P.length-1].e)P.reverse();const n=P.length;let d=0;t.dist=P.map((p,i)=>i?d+=Math.hypot(p.x-P[i-1].x,p.z-P[i-1].z)*1000:0);t.len=d;
      const at=i=>P[clamp(i,0,n-1)];t.S=P.map((p,i)=>{const a=at(i-4),b=at(i+4),l=Math.hypot(b.x-a.x,b.z-a.z)*1000||1;return clamp(((a.e-b.e)/l-.17)/.33)});
      t.K=P.map((p,i)=>{const a=at(i-5),b=at(i+5),x1=p.x-a.x,z1=p.z-a.z,x2=b.x-p.x,z2=b.z-p.z,c=Math.atan2(x1*z2-z1*x2,x1*x2+z1*z2);return clamp(c/.7,-1,1)});
      const av=a=>a.reduce((x,y)=>x+y,0)/n;t.st=av(t.S);t.tn=av(t.K.map(Math.abs));t.el=av(P.map(p=>p.e));t.max=Math.max(...P.map((p,i)=>{const a=at(i-3),b=at(i+3);return(a.e-b.e)/(Math.hypot(b.x-a.x,b.z-a.z)*1000||1)}))});
    const VS=`attribute vec4 A,B;uniform vec4 uB[16];uniform vec2 uE;uniform sampler2D uV;varying float vV;varying vec4 vA,vB,vS;varying vec3 vP;void main(){vec4 lr=texture2D(uV,vec2((B.z+.5)/256.,.5));vV=lr.r;vec3 ad=floor(lr.gba*255.+.5);ad=(ad-128.)/127.;vA=A;vB=B;vP=position;float k=clamp((B.w-uE.x)/(uE.y-uE.x),0.,1.)*7.;int o=B.x>.5?8:0;int i=int(floor(k));int j=i<7?i+1:7;vS=mix(uB[o+i],uB[o+j],fract(k));vS.xyz=clamp(vS.xyz+ad,0.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
    const ICE=`float icy(float u){float o=smoothstep(-.2,.9,u*sign(vA.w))*abs(vA.w);float n=ns(vec2(vA.y/38.,u*1.6+vB.z*7.));return clamp(vS.x*(.5+.85*vA.z+.6*o)*(.72+.56*n)+(.16*vA.z+.12*o)*(1.-vS.z),0.,1.);}
vec3 snowC(float I){vec3 firm=mix(uGood,uIce,.36);vec3 c=mix(uGood,firm,smoothstep(.16,.34,I));c=mix(c,uIce,smoothstep(.36,.62,I));c=mix(c,uPow,smoothstep(.45,.72,vS.z)*(1.-smoothstep(.2,.4,I)));return mix(c,uWet,smoothstep(.15,.7,vS.y)*(1.-smoothstep(.4,.7,I))*.85);}
vec3 diffC(){return vB.y<.5?uC[0]:vB.y<1.5?uC[1]:vB.y<2.5?uC[2]:uC[3];}`;
    const HD=NOISE+EDGE+`uniform vec3 uBg,uInk,uGood,uIce,uWet,uPow,uC[4];uniform float uD,uT,uHl,uLayer,uDpr;varying float vV;varying vec4 vA,vB,vS;varying vec3 vP;`+ICE;
    const add=(G,fs,o,x)=>{const q=new THREE.Mesh(G,this.mat(Object.assign({side:THREE.DoubleSide,vertexShader:VS,fragmentShader:HD+fs},x)));q.renderOrder=o;g.add(q)};
    add(mk(.0058,.006,0),`void main(){float e=edge(vP.xz);float h=step(abs(vB.z-uHl),.5);vec3 c=mix(uInk,diffC(),uLayer*.8);gl_FragColor=vec4(c,e*mix(mix(.5,.42,uD)*(1.-smoothstep(.5,.62,abs(fract(vA.y/34.)-.5)*2.)),.95,h)*(1.-smoothstep(.6,1.,abs(vA.x)))*mix(.25,1.,vV));}`,1);
    add(mk(.07,.03,1),`void main(){float e=edge(vP.xz);float I=icy(0.);vec3 c=mix(snowC(I),diffC(),uLayer);float g=1.-abs(vA.x);gl_FragColor=vec4(c,e*g*g*mix(0.,.20,uD)*vV);}`,2,{blending:THREE.AdditiveBlending});
    add(mk(.021,.009,1),`void main(){float e=edge(vP.xz),u=vA.x,I=icy(u),w=smoothstep(.2,.7,vS.y)*(1.-smoothstep(.4,.7,I)),fr=vS.z;vec3 c=snowC(I);float px=fwidth(u);
float vis=1.-smoothstep(.12,.34,px);
// groomed: fine even ridges
float cord=.5+.5*cos(u*22.);c=mix(c,mix(uBg,uInk,.5),vis*vB.x*(1.-smoothstep(.3,.6,I))*(1.-fr)*(1.-w)*.34*cord*mix(1.,.55,uD));
// granular: speckle
float sp=h1(floor(vec2(vA.y/3.2,u*5.)));c=mix(c,mix(uIce,uBg,.35),step(.72,sp)*vis*smoothstep(.2,.36,I)*(1.-smoothstep(.5,.7,I))*.55);
// ice: long sharp streaks, and glints that come and go
float s=ns(vec2(vA.y/90.+u*.7,u*7.+vB.z));c=mix(c,vec3(1.),smoothstep(.66,.78,s)*smoothstep(.42,.7,I)*.55);
vec2 cell=floor(vec2(vA.y/9.,u*2.5+vB.z*3.));float hh=h1(cell);float tw=step(.955,hh)*pow(.5+.5*sin(uT*1.7+hh*900.),14.);c+=tw*smoothstep(.36,.6,I)*1.1;
// wet: slow sagging blobs
float bl=ns(vec2(vA.y/16.-uT*.25,u*2.+vB.z));c=mix(c,mix(uWet,uInk,.35),w*smoothstep(.55,.75,bl)*.4);
// powder: soft and bright with a rough edge
float ed=mix(.86,.62+.4*ns(vec2(vA.y/11.,u*3.)),fr);float a=1.-smoothstep(ed-px*1.2,ed+px*.8+fr*.25,abs(u));
vec3 d=diffC();c=mix(c,d*(.85+.15*cord*vis),uLayer);
float rim=smoothstep(ed-.18-px,ed-px,abs(u))*(1.-uD)*.6;c=mix(c,uInk,rim);
float h=step(abs(vB.z-uHl),.5),any=step(-.5,uHl);a*=mix(1.,mix(.55,1.,h),any)*mix(.13,1.,vV);gl_FragColor=vec4(c,a*e);}`,3)}
  lifts(m,g){let n=0;m.lifts.forEach(l=>{let[a,b]=l.p.map(p=>new V3(p[0]/1000,0,-p[1]/1000));if(this.h(a.x,a.z)>this.h(b.x,b.z))[a,b]=[b,a];const L=a.distanceTo(b),k=Math.max(3,Math.ceil(L/.05));l.L=L;l.c=[];for(let i=0;i<=k;i++){const x=lerp(a.x,b.x,i/k),z=lerp(a.z,b.z,i/k);l.c.push(new V3(x,this.h(x,z),z))}
      // a cable is smoother than the ground under it
      for(let r=0;r<4;r++)for(let i=1;i<k;i++)l.c[i].y=Math.max(l.c[i].y,(l.c[i-1].y+l.c[i+1].y)/2);l.c.forEach((p,i)=>p.y=this.Y(p.y)+(i&&i<k?.022:.012));n+=k});
    this.cab=this.fat(n);this.cab.renderOrder=4;g.add(this.cab);const G=this.chG=new THREE.BufferGeometry();const M=Math.ceil(m.lifts.reduce((a,l)=>a+l.L/.075*2+2,0));G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(M*3),3));G.setAttribute('col',new THREE.BufferAttribute(new Float32Array(M*4),4));
    const c=new THREE.Points(G,this.mat({vertexShader:`attribute vec4 col;uniform float uDpr;varying vec4 vC;varying vec3 vP;void main(){vC=col;vP=position;vec4 q=viewMatrix*vec4(position,1.);gl_PointSize=uDpr*clamp(26./-q.z,2.2,7.);gl_Position=projectionMatrix*q;}`,fragmentShader:EDGE+`varying vec4 vC;varying vec3 vP;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC.rgb,vC.a*edge(vP.xz)*(1.-smoothstep(.32,.5,d)));}`}));c.frustumCulled=false;c.renderOrder=5;g.add(c)}
  setLifts(col){const G=this.cab.geometry,A=G.attributes;let k=0;this.m.lifts.forEach(l=>{const s=l.state,c=col[s],al=s==='run'?.95:s==='hold'?.9:s==='wait'?.6:.3;for(let i=0;i<l.c.length-1;i++,k++){l.c[i].toArray(A.a.array,k*3);l.c[i+1].toArray(A.b.array,k*3);for(const q of[A.ca,A.cb])q.array.set([c.r,c.g,c.b,al],k*4);A.w.array[k]=(s==='run'?1.2:1)*this.u.uDpr.value}l.col=c});for(const q in A)A[q].needsUpdate=true;G.instanceCount=k}
  chairs(){const p=this.chG.attributes.position,c=this.chG.attributes.col;let k=0;const off=.007;for(const l of this.m.lifts){if(l.state==='closed')continue;const n=l.c.length-1,sp=.075,go=l.state==='run'?this.t*.05:0,x0=l.c[0],x1=l.c[n],dx=(x1.x-x0.x)/l.L,dz=(x1.z-x0.z)/l.L;for(let s=0;s<2;s++)for(let q=0;q<Math.floor(l.L/sp);q++){let f=((q*sp+go)%l.L)/l.L;if(s)f=1-f;const i=Math.min(n-1,Math.floor(f*n)),g=f*n-i,a=l.c[i],b=l.c[i+1];if(k>=p.count)break;p.setXYZ(k,lerp(a.x,b.x,g)-dz*off*(s?1:-1),lerp(a.y,b.y,g)-.005,lerp(a.z,b.z,g)+dx*off*(s?1:-1));c.setXYZW(k,l.col.r,l.col.g,l.col.b,l.state==='run'?1:.45);k++}}this.chG.setDrawRange(0,k);p.needsUpdate=c.needsUpdate=true}
  /* wind: threads that follow the ground */
  seedWind(){const n=this.nw=230,H=this.nh=14;if(!this.windM){this.windM=this.fat(n*(H-1));this.windM.renderOrder=6;this.s.add(this.windM)}this.wp=Array.from({length:n},()=>this.born({},true))}
  born(p,any){const R=this.u.uR.value,r=Math.sqrt(Math.random())*R,a=Math.random()*6.283;p.x=Math.cos(a)*r;p.z=Math.sin(a)*r;p.up=.03+Math.random()**2*.4;p.y=this.Y(this.h(p.x,p.z))+p.up;p.life=any?Math.random()*4:0;p.max=2.5+Math.random()*3;p.s=.75+Math.random()*.5;p.h=[];return p}
  wind(dt){const w=this.wx;if(!w)return;const a=(w.D+180)*Math.PI/180,E=Math.sin(a),S=-Math.cos(a),v=(.6*w.W+.4*w.G)*.02+.02,k0=clamp((w.G-4)/30),R=this.u.uR.value,G=this.windM.geometry,A=G.attributes,c=this.u.uInk.value;let k=0;const show=Math.round(this.nw*lerp(.25,1,k0));
    for(let i=0;i<this.nw;i++){const p=this.wp[i];p.life+=dt;if(p.life>p.max||p.x*p.x+p.z*p.z>R*R*1.02)this.born(p);const hh=this.Y(this.h(p.x,p.z)),sp=v*p.s*lerp(.65,1.35,clamp(hh/(this.u.uTop.value-2.9))),wb=Math.sin(p.z*3+p.x*2+this.t*.4)*.16;p.x+=(E-S*wb)*sp*dt;p.z+=(S+E*wb)*sp*dt;const ty=this.Y(this.h(p.x,p.z))+p.up;p.y+=(ty-p.y)*Math.min(1,dt*3);if(p.y<ty-p.up+.02)p.y=ty-p.up+.02;
      p.acc=(p.acc||0)+dt;if(!p.h.length||p.acc>.045){p.h.unshift(p.x,p.y,p.z);p.acc=0;if(p.h.length>this.nh*3)p.h.length=this.nh*3}if(i>=show)continue;const f=Math.min(1,p.life*1.5,(p.max-p.life)*1.5),q=p.h.length/3,al=lerp(.14,.5,k0)*Math.max(0,f);
      for(let j=0;j<q-1;j++,k++){A.a.array.set(j?[p.h[j*3],p.h[j*3+1],p.h[j*3+2]]:[p.x,p.y,p.z],k*3);A.b.array.set([p.h[j*3+3],p.h[j*3+4],p.h[j*3+5]],k*3);A.ca.array.set([c.r,c.g,c.b,al*(1-j/q)],k*4);A.cb.array.set([c.r,c.g,c.b,al*(1-(j+1)/q)],k*4);A.w.array[k]=.95*this.u.uDpr.value}}
    for(const q in A)A[q].needsUpdate=true;G.instanceCount=k}
  /* rain below the line, snow above it */
  weather(){const mk=(n,two)=>{const s=[],e=[];for(let i=0;i<n;i++){const r=Math.sqrt(Math.random()),a=Math.random()*6.283,v=[Math.cos(a)*r,Math.random(),Math.sin(a)*r,(i+.5)/n];s.push(...v);e.push(0);if(two){s.push(...v);e.push(1)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(e.length*3),3));g.setAttribute('s',new THREE.Float32BufferAttribute(s,4));g.setAttribute('e',new THREE.Float32BufferAttribute(e,1));return g};
    const V=k=>`attribute vec4 s;attribute float e;uniform float uT,uR,uTop,uRain,uSnow,uLine,uDpr;uniform vec2 uWind;varying float vA;varying vec3 vP;void main(){float sp=${k?'1.5':'.16'}*(.8+.4*fract(s.w*91.));float y=fract(s.y-uT*sp/uTop);float fall=(1.-y)*uTop;vec2 p=s.xz*uR+uWind*${k?'.16':'.5'}*(fall-uTop*.6);${k?'':'p+=.03*vec2(sin(uT*.8+s.w*80.),cos(uT*.7+s.w*60.));'}
float Y=y*uTop;vec3 q=vec3(p.x,Y,p.y);${k?`q+=vec3(-uWind.x*.16,1.,-uWind.y*.16)*e*.13;`:''}float I=${k?'uRain':'uSnow'};vA=step(s.w,I)*${k?'(1.-smoothstep(uLine-.08,uLine+.08,Y))*(1.-e*.9)':'smoothstep(uLine-.08,uLine+.08,Y)'}*smoothstep(0.,.03,y)*(1.-smoothstep(.94,1.,y));vP=q;vec4 c=viewMatrix*vec4(q,1.);${k?'':'gl_PointSize=uDpr*clamp((9.+8.*fract(s.w*37.))/-c.z,1.4,5.);'}gl_Position=projectionMatrix*c;}`;
    const F=k=>EDGE+`uniform vec3 uInk,uGood,uIce;uniform float uD;varying float vA;varying vec3 vP;void main(){if(vA<.01)discard;float a=vA*edge(vP.xz);${k?'gl_FragColor=vec4(mix(uInk,uIce,.45),a*mix(.5,.55,uD));':'float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(mix(uInk,uIce,.4),uGood,uD),a*.85*(1.-smoothstep(.25,.5,d)));'}}`;
    this.rain=new THREE.LineSegments(mk(5200,1),this.mat({vertexShader:V(1),fragmentShader:F(1)}));this.snow=new THREE.Points(mk(6400),this.mat({vertexShader:V(0),fragmentShader:F(0)}));for(const o of[this.rain,this.snow]){o.frustumCulled=false;o.renderOrder=7;this.s.add(o)}}
  air(w){this.wx=w;const a=(w.D+180)*Math.PI/180,k=w.G/30,u=this.u;u.uWind.value.set(Math.sin(a)*k,-Math.cos(a)*k);u.uLine.value=clamp(this.Y(w.line),-9,9);const P=w.R+w.S/10;u.uRain.value=P>.0015?clamp(.06+P/.2):0;u.uSnow.value=P>.0015?clamp(.12+P/.07):0;this.rain.visible=w.line>this.lo&&P>.0015;this.snow.visible=w.line<this.hi+400&&P>.0015}
  size(){const w=this.cv.clientWidth,h=this.cv.clientHeight,d=Math.min(2,devicePixelRatio||1);if(this.w===w&&this.hh===h)return;this.w=w;this.hh=h;this.r.setPixelRatio(d);this.r.setSize(w,h,false);this.u.uPx.value.set(w*d/2,h*d/2);this.u.uDpr.value=d;this.cam.aspect=w/h;this.cam.updateProjectionMatrix();this.resized=true}
  place(){const R=this.u.uR.value,v=this.view,a=this.w/this.hh,yaw=v.yaw,top=(this.hi-this.lo)/1000*TALL;const fl=this.u.uFlat.value,need=a>1.25?lerp(1.5,1.2,fl):lerp(1.62,1.25,fl)/Math.max(.46,a*.86),d=R*need/Math.tan(14*Math.PI/180)*.62/v.zoom*(a>1.25?1:lerp(.78,1,this.u.uLand.value))*(1+.24*clamp((v.pitch-.8)/.7)),k=clamp((v.pitch-.3)/1.1);
    const T=new V3(0,lerp(top*.34,top*.2,k),0);this.cam.position.set(T.x+Math.sin(yaw)*Math.cos(v.pitch)*d,T.y+Math.sin(v.pitch)*d,T.z-Math.cos(yaw)*Math.cos(v.pitch)*d);this.cam.up.set(0,1,0);this.cam.lookAt(T);
    // sit a little right and low of centre, clear of the words
    const sx=a>1.25?-.075:0,sy=a>1.25?.02:a>.7?.05:-.05;this.cam.setViewOffset(this.w,this.hh,sx*this.w,sy*this.hh,this.w,this.hh);this.cam.updateMatrixWorld()}
  // the mountain can step aside and leave the trails and lifts hanging where they are
  ground(dt){const l=this.u.uLand,to=this.bare?0:1;l.value+=(to-l.value)*(dt?1-Math.exp(-dt*5):1);if(Math.abs(to-l.value)<.01)l.value=to;this.land.visible=l.value>0;this.land.material.depthWrite=!this.bare;this.windM.visible=!this.bare;}
  frame(dt){this.t+=dt;this.u.uT.value=this.t;this.size();if(!this.g)return;if(this.pack?.on){this.pack.frame(dt);return}this.ground(dt);if(!this.bare)this.wind(dt);this.chairs();this.place();this.r.render(this.s,this.cam)}
  to2(p){const q=new V3(p.x,p.y,p.z).project(this.cam);return[(q.x+1)/2*this.w,(1-q.y)/2*this.hh]}
  seen(p){if(this.bare)return true;const c=this.cam.position;for(let i=1;i<26;i++){const k=i/26*.35,x=lerp(p.x,c.x,k),y=lerp(p.y+.03,c.y,k),z=lerp(p.z,c.z,k);if(Math.abs(x)<this.m.half/1000&&Math.abs(z)<this.m.half/1000&&this.Y(this.h(x,z))>y+.004)return false}return true}
}
