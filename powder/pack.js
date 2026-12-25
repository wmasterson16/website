/* Up close: a cut disc of the snow on one trail, six metres across, tipped to the trail's real pitch, with a pair of skis running through it.
   The surface, the layers and how deep the skis sink all come from the same numbers that colour the map. */
const PACK=`uniform float uIceP,uWetP,uFr,uWear,uGr,uHead,uTr,uDeep,uSeed,uSkid;
float path(float z){return .85*sin(z*.95+.6);}
float iceMap(vec2 p){float n=ns(p*1.1+uSeed)*.6+ns(p*3.1+uSeed)*.4;return clamp(uIceP*(.45+1.1*n)+uWear*.35*(smoothstep(.35,.7,ns(p*vec2(.9,.35)+uSeed+4.))-.35),0.,1.);}
float top(vec2 p){float I=iceMap(p),soft=(1.-uIceP);float y=0.;
float cord=uGr*(1.-smoothstep(.1,.75,uWear))*(1.-smoothstep(.1,.6,uFr))*(1.-uWetP*.7);y+=cord*.026*cos(p.x*29.92);
y+=(1.-uGr*.75)*.09*(ns(p*1.5+uSeed)-.5)+uWear*.17*(ns(p*vec2(1.3,.9)+uSeed+2.)-.45)*(1.-uIceP*.45);
y+=.02*(ns(p*16.)-.5)*(1.-smoothstep(.3,.6,I))*(1.-cord)*(1.-uFr);
y-=.045*smoothstep(.4,.75,I);
y+=uWetP*(.07*(ns(p*vec2(3.2,1.2)+uSeed)-.5)+.02*sin(p.x*9.+3.*ns(p*1.4)));
y+=uFr*(.30+.17*(ns(p*1.15+uSeed+7.)-.4));
float z=p.y;float slope=.8075*cos(z*.95+.6);float w=mix(.026,.075,smoothstep(.05,.6,uDeep)),s=(p.x-path(z))/sqrt(1.+slope*slope);float gone=uTr*smoothstep(uHead+.75,uHead+.45,z);
float d=uDeep*.26*(1.-uSkid)+.006*(1.-uSkid);float a=exp(-pow((s-.17)/w,2.)*1.2),b=exp(-pow((s+.17)/w,2.)*1.2);y-=gone*d*max(a,b);float berm=exp(-pow((abs(s)-.36)/.09,2.));y+=gone*d*.35*berm*smoothstep(.1,.5,uDeep+.2);return y;}`;
class Pack{
  constructor(S){this.S=S;S.pack=this;this.on=false;this.s=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(26,1,.1,60);this.view={yaw:0,pitch:0};const f=v=>({value:v});
    this.u={uIceP:f(0),uWetP:f(0),uFr:f(0),uWear:f(0),uGr:f(1),uHead:f(-4),uTr:f(0),uDeep:f(.1),uSeed:f(0),uCrust:f(0),uKick:f(.3),uSkid:f(0)};for(const k of['uBg','uInk','uGood','uIce','uWet','uPow','uD','uT','uDpr'])this.u[k]=S.u[k];
    const g=this.g=new THREE.Group();this.s.add(g);const R=3,N=230,mat=o=>new THREE.ShaderMaterial(Object.assign({uniforms:this.u,extensions:{derivatives:true},side:THREE.DoubleSide},o));
    const COL=`uniform vec3 uBg,uInk,uGood,uIce,uWet,uPow;uniform float uD,uT,uDpr,uCrust;varying vec3 vP;
vec3 snowC(float I){vec3 c=mix(uGood,mix(uGood,uIce,.36),smoothstep(.16,.34,I));c=mix(c,uIce,smoothstep(.36,.62,I));c=mix(c,mix(uGood,uPow,.2),smoothstep(.45,.72,uFr)*(1.-smoothstep(.2,.4,I)));return mix(c,uWet,smoothstep(.15,.7,uWetP)*(1.-smoothstep(.4,.7,I))*.85);}
float ln(float f,float w){float d=fwidth(f);return (1.-smoothstep(w*.5,w*.5+1.,abs(fract(f-.5)-.5)/max(d,1e-5)))*(1.-smoothstep(.3,.7,d));}`;
    const P=new THREE.PlaneBufferGeometry(R*2.02,R*2.02,N,N);P.rotateX(-Math.PI/2);
    g.add(new THREE.Mesh(P,mat({vertexShader:NOISE+PACK+`varying vec3 vP;void main(){vec3 p=position;p.y=top(p.xz);vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:NOISE+PACK+COL+`void main(){float r=length(vP.xz);if(r>3.)discard;vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(n.y<0.)n=-n;float I=iceMap(vP.xz),lit=dot(n,normalize(vec3(.6,.55,.35)));vec3 c=snowC(I);
float ice=smoothstep(.4,.62,I);
vec3 base=uD>.5?mix(uBg,c,(.10+.34*smoothstep(.2,.95,lit))*mix(1.,.75,ice)):mix(mix(uBg,c,.75),uInk,.16*(1.-smoothstep(.2,.85,lit)));
// the same drawn lines as the mountain, running across the hill
float l=ln(vP.z/.15,.8*uDpr);vec3 pen=uD>.5?c:mix(uInk,c,ice*.5+.15);c=mix(base,pen,l*mix(.42,.72,uD)*mix(.7,1.15,clamp(lit,0.,1.)));
// on ice the skis leave no groove, just a smear of scratches where they slid
{float q=(vP.x-path(vP.z));float on=uTr*smoothstep(uHead+.55,uHead+.25,vP.z)*uSkid;float band=smoothstep(.62,.42,abs(q));float sc=smoothstep(.55,.72,ns(vec2((q+vP.z*.55*sign(sin(vP.z*.95+.6)))*34.,(vP.z-q*.5)*2.2)));c=mix(c,vec3(1.),on*band*sc*.6);}
// on softer snow each edge leaves a clean line, wider and darker the deeper it sinks
{float sl2=.8075*cos(vP.z*.95+.6),q=(vP.x-path(vP.z))/sqrt(1.+sl2*sl2),on=uTr*smoothstep(uHead+.6,uHead+.35,vP.z)*(1.-uSkid);float wd=mix(.02,.05,smoothstep(.05,.6,uDeep)),l1=exp(-pow((abs(q)-.17)/wd,2.));c=mix(c,mix(uInk,uBg,uD*.9),on*l1*mix(.62,.5,uD));}
// ice: a glassy sheen that slides as you turn, and long scratches
float sh=pow(clamp(dot(normalize(cameraPosition-vP),reflect(-normalize(vec3(-.5,.8,-.6)),normalize(mix(n,vec3(0,1,0),.6)))),0.,1.),26.);c=mix(c,vec3(1.),ice*(sh*.65+.35*smoothstep(.70,.8,ns(vec2(vP.x*9.,vP.z*1.1)+4.))));
// loose grains
float gr=step(.86,h1(floor(vP.xz*46.)));c=mix(c,uD>.5?vec3(1.):uInk,gr*(1.-ice)*(.10+.25*smoothstep(.2,.4,I))*(1.-uFr));
// sparkle
vec2 ce=floor(vP.xz*30.);float hh=h1(ce+.5);c+=step(.982,hh)*pow(.5+.5*sin(uT*1.6+hh*800.),18.)*mix(.35,1.,uD)*(ice+uFr*.9+.25*(1.-uWetP));
// wet: dark pooling
c=mix(c,mix(uWet,uInk,.45),uWetP*.4*smoothstep(.55,.75,ns(vP.xz*2.6+uSeed)));
float rim=1.-smoothstep(0.,1.5*uDpr,(3.-r)/fwidth(r));c=mix(c,uInk,rim*.6);gl_FragColor=vec4(c,1.);}`})));
    // the cut side, with the layers in it
    const seg=420,row=26,W=new THREE.BufferGeometry(),p=[],ix=[];for(let j=0;j<=row;j++)for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2;p.push(Math.cos(a)*R,j/row,Math.sin(a)*R);if(i<seg&&j<row){const k=j*(seg+1)+i;ix.push(k,k+1,k+seg+1,k+1,k+seg+2,k+seg+1)}}W.setAttribute('position',new THREE.Float32BufferAttribute(p,3));W.setIndex(ix);
    g.add(new THREE.Mesh(W,mat({vertexShader:NOISE+PACK+`varying vec3 vP;varying float vT;void main(){vec3 p=position;float t=top(p.xz);vT=t;p.y=mix(-1.15,t,position.y);vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:NOISE+PACK+COL+`varying float vT;void main(){float a=atan(vP.z,vP.x),y=vP.y,wob=.05*(ns(vec2(a*5.,1.))-.5)+.02*(ns(vec2(a*17.,3.))-.5);float cr=-.03-uCrust+wob*.5,gd=-.98+wob*1.6;
float fresh=smoothstep(-.02,.02,y-(-.02+wob*.4))*step(.06,uFr),crust=step(cr,y)*(1.-fresh)*step(.02,uCrust),earth=step(y,gd);float I=iceMap(vP.xz);
vec3 c=mix(uGood,uIce,.10);float fill=mix(.42,.10,uD);vec3 b=uD>.5?mix(uBg,c,.13):mix(uBg,vec3(1.),.5);float n=ns(vec2(a*60.,y*50.));
// old, packed snow: flat bands
float l=ln((y+wob*(1.2-y))/.075,.7*uDpr)*.42;vec3 pen=uD>.5?c:uInk;vec3 o=mix(b,pen,l*(.65+.5*n));
o=mix(o,pen,step(.80,h1(floor(vec2(a*70.,y*42.))))*.10);
// ice: solid, bright, with bubbles and cracks
vec3 ic=mix(uIce,uGood,.12+.35*smoothstep(.45,.75,ns(vec2(a*26.,y*9.))));o=mix(o,mix(b,ic,uD>.5?.82:.85),crust);o=mix(o,uGood,crust*ln((y-cr)/.05+ns(vec2(a*9.,y*4.))*1.4,.6*uDpr)*.5);
// new snow: airy dots
float d=step(.62,h1(floor(vec2(a*95.,y*60.))));vec3 fc=mix(uGood,uPow,.45*smoothstep(.45,.72,uFr));o=mix(o,mix(mix(b,fc,uD>.5?.28:.6),fc,d*.75),fresh);
// surface skin, coloured by what you'd ski
o=mix(o,snowC(I),smoothstep(.055,.03,vT-y)*(1.-fresh)*.9);
// water finding its way down
o=mix(o,uWet,uWetP*(1.-earth)*smoothstep(.62,.8,ns(vec2(a*34.,y*1.5-uT*.05)))*smoothstep(-1.,.1,y)*.75);
o=mix(o,mix(uBg,uInk,mix(.32,.20,uD)*(.6+.6*ns(vec2(a*30.,y*30.)))),earth);
float e=1.-smoothstep(0.,1.4*uDpr,min(vT-y,y+1.15)/fwidth(y));o=mix(o,uInk,e*.55);gl_FragColor=vec4(o,1.);}`})));
    // skis
    const sk=()=>{const q=[],id=[],n=26,L=1.72;for(let i=0;i<=n;i++){const t=i/n,z=(t-.5)*L,w=(.066-.02*Math.sin(t*Math.PI))*(t>.88?Math.sqrt(Math.max(.02,1-((t-.88)/.12)**2)):t<.03?.8:1),y=(t>.8?((t-.8)/.2)**2*.17:0);q.push(-w,y,z,w,y,z,-w,y+.024,z,w,y+.024,z);if(i<n){const k=i*4;id.push(k+2,k+3,k+6,k+3,k+7,k+6,k,k+2,k+4,k+2,k+6,k+4,k+1,k+5,k+3,k+3,k+5,k+7)}}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(q,3));G.setIndex(id);return G};
    this.sk=[0,1].map(()=>{const m=new THREE.Mesh(sk(),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true}));g.add(m);return m});
    // what they kick up
    const K=520,kp=new Float32Array(K*3),ks=new Float32Array(K*4);for(let i=0;i<K;i++)for(let j=0;j<4;j++)ks[i*4+j]=Math.random();const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.BufferAttribute(kp,3));kg.setAttribute('s',new THREE.BufferAttribute(ks,4));
    this.kick=new THREE.Points(kg,mat({transparent:true,depthWrite:false,vertexShader:PACK.split('float iceMap')[0]+`attribute vec4 s;uniform float uKick,uDpr;varying float vA;void main(){float z0=-3.+s.x*6.2,age=(uHead-z0)/1.7;float sd=sin(z0*.95+.6)>0.?1.:-1.;vec3 v=vec3(sd*(.35+1.3*s.y),.5+1.7*s.z,.35+.5*s.w)*mix(.45,1.,uKick);vec3 p=vec3(path(z0)+sd*.15,.04+uFr*.25,z0)+v*age;p.y-=2.2*age*age;vA=step(0.,age)*(1.-smoothstep(.45,1.05,age))*step(s.w,uKick)*step(length(p.xz),3.3);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=uDpr*(9.+16.*s.y)/-q.z*mix(.6,1.25,uKick)*1.6;gl_Position=projectionMatrix*q;}`,
      fragmentShader:`uniform vec3 uGood,uPow,uInk,uIce;uniform float uD,uFr;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5||vA<.01)discard;gl_FragColor=vec4(mix(mix(uInk,uIce,.35),mix(uGood,uPow,smoothstep(.45,.72,uFr)),uD),vA*.85*(1.-smoothstep(.2,.5,d)));}`}));this.kick.frustumCulled=false;g.add(this.kick);this.t=0}
  // the trail and its snow, ready to draw
  set(t,s,snap){this.trail=t;const w=this.want={uIceP:s.ice,uWetP:clamp(s.wet*1.1),uFr:clamp(s.fresh/6),uWear:clamp(s.wear*1.05),uGr:t.g?1:0,uCrust:s.frozen>.2||s.ice>.42?.05+.17*Math.max(s.frozen,s.ice*.7):0,uKick:clamp(.16+.75*clamp(s.fresh/4)+.3*(1-s.ice)*(1-s.wet)+.15*s.wet)};w.uSkid=clamp((s.ice-.38)/.2)*(1-clamp(s.wet*2))*(1-clamp(s.fresh/2));w.uKick*=1-.55*w.uSkid;w.uDeep=clamp(.8*clamp(s.fresh/6)+.42*s.wet*(1-s.ice)+.11*clamp(1-s.ice*2.2)*(1-s.wet)+.02*(1-s.ice));this.tilt=Math.atan(clamp(t.max,.05,.75));this.u.uSeed.value=(t.len%97)/7;if(snap)for(const k in w)this.u[k].value=w[k]}
  open(){this.on=true;this.t=0;this.view.yaw=0;this.view.pitch=0}
  frame(dt){const S=this.S,u=this.u;if(!this.trail)return;for(const k in this.want)u[k].value+=(this.want[k]-u[k].value)*Math.min(1,dt*5);
    // a run every few seconds: skis pass, the track stays a while, then the snow is clean again
    const T=6.6,p=(this.t+=dt)%T,z=-4.3+p*2.15;u.uHead.value=Math.min(z,4.5);u.uTr.value=p<4.6?1:clamp(1-(p-4.6)/1.4);if(dt===0){u.uHead.value=.7;u.uTr.value=1}const h=u.uHead.value,zz=h,sl=.8075*Math.cos(zz*.95+.6),a=Math.atan(sl),x=.85*Math.sin(zz*.95+.6),fade=clamp((3.15-Math.hypot(x,zz))/.5),sk=u.uSkid.value,sd=Math.sin(zz*.95+.6),slip=sk*sd*(.62+.10*Math.sin(this.t*31)+.05*Math.sin(this.t*53)),chat=sk*(.010*Math.abs(Math.sin(this.t*47))),lean=-sd*.32*(1-sk*.6);
    this.sk.forEach((m,i)=>{const o=(i?.17:-.17);const r=a-slip;m.position.set(x+Math.cos(r)*o+sk*sd*.16,u.uFr.value*.30-u.uDeep.value*.17+.05+chat,zz-Math.sin(r)*o);m.rotation.set(0,r+(i?1:-1)*sk*.05*Math.sin(this.t*23+i),lean);m.material.color.copy(S.col?.run||u.uInk.value);m.material.opacity=fade;m.visible=fade>.01});
    this.place();S.fall(dt);S.draw(this.s,this.cam)}
  place(){const S=this.S,a=S.w/S.hh,v=this.view;this.g.rotation.x=this.tilt||.3;const d=a>1.25?Math.max(16.2,25/a):(S.small?Math.max(18.5/Math.max(.42,a),11*S.hh/Math.max(160,S.hh-S.pad.t-S.pad.b)):16.5/Math.max(.42,a))*.80,yaw=.95+v.yaw,pi=clamp(.30+v.pitch,.05,1.35);this.cam.aspect=a;this.cam.position.set(Math.sin(yaw)*Math.cos(pi)*d,Math.sin(pi)*d-.2,Math.cos(yaw)*Math.cos(pi)*d);this.cam.lookAt(0,-.35,0);this.cam.setViewOffset(S.w,S.hh,(a>1.25?-.06:0)*S.w,(S.small?-(S.pad.t-S.pad.b)/2/S.hh:a>1.25?.055:.015)*S.hh,S.w,S.hh);this.cam.updateMatrixWorld();this.g.updateMatrixWorld()}
  // where a layer meets the cut edge on the near side, on screen
  mark(y){const c=this.cam.position.clone();this.g.worldToLocal(c);const a=Math.atan2(c.z,c.x)+1.0,p=new V3(Math.cos(a)*3,y,Math.sin(a)*3);this.g.localToWorld(p);p.project(this.cam);return[(p.x+1)/2*this.S.w,(1-p.y)/2*this.S.hh]}
}
