// The bedazzled shiesty. mountShiesty(element, {finish:'black'|'rose'}) puts one
// floating mask in any element, on a transparent background.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import DATA from './shiesty-data.js?v=2';

export const FINISHES = {
  // body: colour of light that travels through the stone. inner: how much of it gets out.
  black: { body:[.34,.36,.42], alt:[.95,.97,1.05], altMix:.045, inner:.42, refl:1.05, floor:.002, foil:0,
           cloth:[.006,.006,.008], sheen:[.07,.072,.09], trim:[.10,.10,.115], metal:.55, cord:[.012,.012,.015], lining:[.016,.015,.019], fire:.05 },
  rose:  { body:[1.12,.72,.665], alt:[1.18,.90,.76], altMix:.30, inner:1.75, refl:1.0, floor:.085, foil:.75,
           cloth:[.50,.235,.225], sheen:[.95,.60,.55], trim:[1.0,.50,.40], metal:1., cord:[.33,.115,.11], lining:[.17,.062,.066], fire:.05 },
};

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const i16 = (s, k) => Float32Array.from(new Int16Array(bytes(s)), v => v / 32767 * k);
const i8 = (s, k) => Float32Array.from(new Int8Array(bytes(s)), v => v / 127 * k);
const u8 = (s, k) => Float32Array.from(new Uint8Array(bytes(s)), v => v / 255 * k);

let shared;
function parts() {
  if (shared) return shared;
  // One brilliant-cut flatback: eight-sided table, 24 crown facets.
  const T = [], G = [], tri = [];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; T.push([Math.cos(a) * .56, Math.sin(a) * .56, .56]); }
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; G.push([Math.cos(a), Math.sin(a), .1]); }
  for (let i = 1; i < 7; i++) tri.push(T[0], T[i], T[i + 1]);
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8, g = 2 * i;
    tri.push(T[i], G[g + 1], T[n], T[i], G[g], G[g + 1], T[n], G[g + 1], G[(g + 2) % 16]);
  }
  const pos = [], nor = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < tri.length; i += 3) {
    a.set(...tri[i]); b.set(...tri[i + 1]); c.set(...tri[i + 2]);
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
  }
  const sp = i16(DATA.sp, 3), sn = i8(DATA.sn, 1), sr = u8(DATA.sr, .05), sa = u8(DATA.sa, 1), se = u8(DATA.se, 1);
  const count = sr.length, sd = new Float32Array(count * 4);
  let s = 11; const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
  for (let i = 0; i < count * 4; i++) sd[i] = rnd();
  const inst = g => {
    const I = (n, d, k) => g.setAttribute(n, new THREE.InstancedBufferAttribute(d, k));
    I('sp', sp, 3); I('sn', sn, 3); I('sr', sr, 1); I('sa', sa, 1); I('se', se, 1); I('sd', sd, 4);
    g.instanceCount = count; return g;
  };
  const stone = new THREE.InstancedBufferGeometry();
  stone.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  stone.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  inst(stone);
  const glint = new THREE.InstancedBufferGeometry();
  glint.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,-1,0, 1,1,0, -1,1,0], 3));
  inst(glint);
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.BufferAttribute(i16(DATA.vp, 3), 3));
  cloth.setAttribute('normal', new THREE.BufferAttribute(i8(DATA.vn, 1), 3));
  cloth.setAttribute('edge', new THREE.BufferAttribute(i8(DATA.ve, .3), 1));
  cloth.setAttribute('ao', new THREE.BufferAttribute(u8(DATA.va, 1), 1));
  cloth.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(DATA.vi)), 1));
  const lining = cloth.clone(); // same panels, smooth inside, tucked up to the trim
  lining.setAttribute('position', new THREE.BufferAttribute(i16(DATA.vl, 3), 3));
  lining.setAttribute('normal', new THREE.BufferAttribute(i8(DATA.vm, 1), 3));
  const rim = (d, r, closed = true) => {
    const p = i16(d, 3), v = []; for (let i = 0; i < p.length; i += 3) v.push(new THREE.Vector3(p[i], p[i + 1], p[i + 2]));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, closed), 440, r, 10, closed);
  };
  return shared = { stone, glint, cloth, lining, rims: [rim(DATA.ro, .025), rim(DATA.rh, .018)],
    seams: Object.keys(DATA).filter(k => /^rs/.test(k)).map(k => rim(DATA[k], .0135, false)) };
}

// A photo studio written as a function: overhead softbox, two strips, a rim, a low fill,
// and a scatter of small bulbs, which is what makes crystals fire.
const STUDIO = `
float box(vec3 d, vec3 c, vec3 u, vec2 s, float e){
  vec3 w=normalize(c); float z=dot(d,w); if(z<=0.) return 0.;
  vec3 r=normalize(u-w*dot(u,w)), v=cross(w,r); vec2 p=vec2(dot(d,r),dot(d,v))/z;
  vec2 q=abs(p)-s; return smoothstep(e,-e,max(q.x,q.y)); }
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 studio(vec3 d){
  float up=d.y*.5+.5;
  vec3 c=mix(vec3(.035,.037,.045),vec3(.26,.27,.30),up*up);
  c+=vec3(3.4,3.35,3.25)*box(d,vec3(-.25,1.,.35),vec3(1,0,0),vec2(.62,.34),.05);
  c+=vec3(3.0,3.1,3.35)*box(d,vec3(-1.,.25,.55),vec3(0,1,0),vec2(.95,.17),.04);
  c+=vec3(2.3,2.2,2.1)*box(d,vec3(1.,.15,.35),vec3(0,1,0),vec2(1.1,.10),.03);
  c+=vec3(1.3,1.3,1.4)*box(d,vec3(.35,.25,1.),vec3(1,0,0),vec2(.16,.30),.05);
  c+=vec3(1.6)*box(d,vec3(.2,.5,-1.),vec3(1,0,0),vec2(1.3,.12),.05);
  c+=vec3(.42,.38,.36)*box(d,vec3(.1,-1.,.7),vec3(1,0,0),vec2(.8,.4),.2);
  vec3 g=d*5.5, id=floor(g); float k=h31(id+7.); vec3 f=fract(g)-.5;
  c+=step(.80,k)*vec3(7.,6.8,6.4)*smoothstep(.34,.12,length(f))*(.35+.65*up);
  return c; }
vec3 tone(vec3 x){ x=max(x,0.); x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return pow(clamp(x,0.,1.),vec3(1./2.2)); }
`;
const PLACE = `
attribute vec3 sp,sn; attribute float sr,sa,se; attribute vec4 sd;
mat3 seat(){ // each stone sits a hair crooked, as hand-set stones do
  vec3 n=normalize(sn+(sd.xyz-.5)*.17);
  vec3 t=normalize(cross(abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0),n)), b=cross(n,t);
  float a=sd.w*6.2832, c=cos(a), s=sin(a); return mat3(t*c+b*s, b*c-t*s, n); }
`;

export function mountShiesty(el, opts = {}) {
  const F = { ...FINISHES[opts.finish || 'black'], ...opts.custom };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = parts(), phase = opts.phase || 0, turn = opts.turn || 0;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // shaders write final sRGB themselves
  const cv = renderer.domElement;
  cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  el.appendChild(cv);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 1, 40), rig = new THREE.Group(), g = new THREE.Group();
  rig.add(g); scene.add(rig); g.position.y = .30;

  const v3 = a => new THREE.Vector3(...a);
  const U = { body: { value: v3(F.body) }, alt: { value: v3(F.alt) }, altMix: { value: F.altMix }, inner: { value: F.inner },
    refl: { value: F.refl }, floorv: { value: F.floor }, fire: { value: F.fire }, foil: { value: F.foil }, cloth: { value: v3(F.cloth) },
    sheen: { value: v3(F.sheen) }, lining: { value: v3(F.lining) }, trim: { value: v3(F.trim) }, metal: { value: F.metal }, cord: { value: v3(F.cord) }, px: { value: 1 }, asp: { value: 1 } };

  const stones = new THREE.Mesh(P.stone, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: PLACE + `
      varying vec3 vL,vE,vNl,vSn; varying vec4 vD; varying float vA; varying mat3 vM;
      void main(){ mat3 m=seat(); vec3 p=sp+sn*.003+m*(position*sr); vec4 w=modelMatrix*vec4(p,1.);
        mat3 W=mat3(modelMatrix)*m; vec3 e=w.xyz-cameraPosition;
        vSn=mat3(modelMatrix)*sn; vec3 o=(modelMatrix*vec4(sp,1.)).xyz-cameraPosition;
        if(dot(vSn,o)>.35*length(o)){ gl_Position=vec4(2.,2.,2.,1.); return; }
        vL=position; vNl=normal; vE=e*W; vM=W; vD=sd; vA=sa; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: STUDIO + `
      uniform vec3 body,alt; uniform float altMix,inner,refl,floorv,fire,foil;
      varying vec3 vL,vE,vNl,vSn; varying vec4 vD; varying float vA; varying mat3 vM;
      // Follow light into the stone, off its foiled back twice, and out again.
      vec3 inside(vec3 e, vec3 n, float ior){
        vec3 r=refract(e,n,1./ior), p=vL; 
        float t=(p.z+.15)/max(-r.z,.05); p+=r*t;
        float a=atan(p.y,p.x), s=(floor(a/.7854)+.5)*.7854;
        vec3 b=normalize(vec3(-cos(s)*.66,-sin(s)*.66,.75)); r=reflect(r,b);
        a=s+3.1416+(step(.5,fract(a/.7854))-.5)*.7854;
        b=normalize(vec3(-cos(a)*.62,-sin(a)*.62,.78)); if(dot(r,b)<0.) r=reflect(r,b);
        r.z=abs(r.z); vec3 o=refract(r,vec3(0,0,-1),ior); if(dot(o,o)<.01) o=reflect(r,vec3(0,0,-1))*vec3(1,1,-1);
        return studio(normalize(vM*o)); }
      void main(){
        vec3 e=normalize(vE), n=normalize(vNl); float c=max(-dot(e,n),0.);
        if(dot(e,n)>-.02) n=normalize(n-e*(dot(e,n)+.03));
        float fr=.06+.94*pow(1.-c,5.);
        vec3 R=studio(normalize(vM*reflect(e,n)));
        vec3 I; I.g=inside(e,n,1.60).g; I.r=inside(e,n,1.60-fire).r; I.b=inside(e,n,1.60+fire).b;
        vec3 tint=vD.x<altMix?alt:body*(.86+.28*vD.y);
        vec3 col=I*tint*tint*inner*.42 + R*mix(vec3(1.),tint,foil)*(fr+.10)*refl + tint*floorv;
        // the overall form: soft key from upper left, shade below the jaw
        vec3 N=normalize(vSn); float k=.5+.5*dot(N,normalize(vec3(-.45,.62,.64)));
        col*=mix(.30,1.22,k*k)*mix(.25,1.,vA);
        col*=smoothstep(1.06,.86,length(vL.xy))*.55+.45;
        gl_FragColor=vec4(tone(col*1.15),1.); }` }));

  const clothV = `attribute float edge,ao; varying vec3 vN,vW; varying float vEd,vAo;
    void main(){ vEd=edge; vAo=ao; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position+normal*OFF,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const clothF = `uniform vec3 cloth,sheen,lining; varying vec3 vN,vW; varying float vEd,vAo;
    void main(){ if(vEd<-.010) discard; vec3 n=normalize(vN), v=normalize(cameraPosition-vW);
      #ifdef INSIDE
        n=-n; float l=.35+.65*max(dot(n,normalize(vec3(-.2,.5,.8))),0.);
        float knit=.86+.14*sin(vW.y*150.)*sin(vW.x*110.); vec3 c=lining*l*l*1.5*knit*(.35+.65*smoothstep(-.5,.45,vW.y));
      #else
        float l=.5+.5*dot(n,normalize(vec3(-.45,.62,.64))), f=pow(1.-max(dot(n,v),0.),3.);
        vec3 c=(cloth*(.15+.85*l*l)+sheen*f*.25)*vAo;
      #endif
      c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;
  const outer = new THREE.Mesh(P.cloth, new THREE.ShaderMaterial({ uniforms: U, vertexShader: '#define OFF 0.\n' + clothV, fragmentShader: clothF }));
  const inner = new THREE.Mesh(P.lining, new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, vertexShader: '#define OFF 0.\n' + clothV, fragmentShader: '#define INSIDE\n' + clothF }));
  const tubeV = `varying vec3 vN,vW; varying vec2 vU; void main(){ vU=uv; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  // polished edge: a smooth rod that mirrors the studio
  const rimM = new THREE.ShaderMaterial({ uniforms: U, vertexShader: tubeV,
    fragmentShader: STUDIO + `uniform vec3 trim; uniform float metal; varying vec3 vN,vW; varying vec2 vU;
      void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); float f=pow(1.-max(dot(n,v),0.),5.);
        vec3 r=reflect(-v,n), c=min(studio(r),3.)*mix(trim,vec3(1.),f*.6)*metal;
        c+=trim*(.05+.26*pow(.5+.5*dot(n,normalize(vec3(-.45,.62,.64))),2.))*metal;
        gl_FragColor=vec4(tone(c),1.); }` });
  // seam cord: twisted thread
  const cordM = new THREE.ShaderMaterial({ uniforms: U, vertexShader: tubeV,
    fragmentShader: STUDIO + `uniform vec3 cord,sheen; varying vec3 vN,vW; varying vec2 vU;
      void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); float l=.5+.5*dot(n,normalize(vec3(-.45,.62,.64)));
        float tw=.7+.3*sin(vU.x*1500.+vU.y*6.28); vec3 c=(cord*1.6*l*l+sheen*.10*pow(l,8.))*tw; gl_FragColor=vec4(tone(c),1.); }` });
  g.add(inner, outer, stones, ...P.rims.map(r => new THREE.Mesh(r, rimM)), ...P.seams.map(r => new THREE.Mesh(r, cordM)));

  const glints = new THREE.Mesh(P.glint, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: PLACE + `uniform float px,asp; varying vec2 vP; varying float vI,vH;
      void main(){ mat3 m=mat3(modelMatrix)*seat(); vec3 c=(modelMatrix*vec4(sp+sn*(sr*.8),1.)).xyz, v=normalize(cameraPosition-c);
        // one crown facet per stone is on watch for a lamp
        float a=floor(sd.x*8.)*.7854+.3927; vec3 n=normalize(m*vec3(cos(a)*.42,sin(a)*.42,.9)); vec3 r=reflect(-v,n);
        float I=0.; I=max(I,smoothstep(.9945,.9997,dot(r,normalize(vec3(-.5,.8,.6)))));
        I=max(I,smoothstep(.9945,.9997,dot(r,normalize(vec3(.75,.35,.7))))*.8);
        I=max(I,smoothstep(.9950,.9997,dot(r,normalize(vec3(-.85,.05,.6))))*.8);
        I=max(I,smoothstep(.9950,.9997,dot(r,normalize(vec3(.1,-.15,1.))))*.7);
        I*=step(0.05,dot(mat3(modelMatrix)*sn,v))*step(.35,sa);
        if(I<.02){ gl_Position=vec4(2.,2.,2.,1.); return; }
        vI=I; vH=sd.y; vP=position.xy; vec4 q=projectionMatrix*viewMatrix*vec4(c+v*.04,1.);
        float s=(.055+.13*sd.z*sd.z+.04*se)*(.5+.5*I)*projectionMatrix[1][1]; q.xy+=position.xy*vec2(s/asp,s); gl_Position=q; }`,
    fragmentShader: `varying vec2 vP; varying float vI,vH;
      void main(){ vec2 p=abs(vP); float r=length(vP), fall=pow(max(1.-r,0.),2.);
        float ray=(.010/(p.x+.010)+.010/(p.y+.010))*fall, core=exp(-r*r*90.);
        float a=clamp((ray*.95+core*1.1+.10*pow(fall,3.))*vI,0.,1.);
        vec3 h=.5+.5*cos(6.2832*(vH+r*.9+vec3(0.,.33,.67))); 
        gl_FragColor=vec4(mix(vec3(1.),h,.35*smoothstep(.08,.5,r))*a,a); }` }));
  glints.renderOrder = 5; g.add(glints);
  for (const m of g.children) m.frustumCulled = false;

  // drag to spin; let go and it drifts back to facing you
  let yaw = 0, vel = 0, held = false, lx = 0, mx = 0, my = 0, tx = 0, ty = 0, seen = true, raf = 0;
  const down = e => { held = true; lx = e.clientX; cv.style.cursor = 'grabbing'; try { cv.setPointerCapture(e.pointerId); } catch {} };
  const move = e => { if (held) { const d = (e.clientX - lx) * .009; lx = e.clientX; yaw += d; vel = d; if (still) draw(0); } };
  const up = () => { held = false; cv.style.cursor = 'grab'; };
  const look = e => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); addEventListener('pointermove', look);

  function pose(t) {
    if (!held && !still) { yaw += vel; vel *= .95; const home = Math.round(yaw / 6.28318) * 6.28318; yaw += (home - yaw) * .006; }
    mx += (tx - mx) * .04; my += (ty - my) * .04;
    const s = t * .001 + phase;
    g.rotation.y = turn + yaw + Math.sin(s * .42) * .42 + mx * .5;
    rig.rotation.x = .035 + Math.sin(s * .55 + 1) * .04 + my * .22;
    rig.rotation.z = Math.sin(s * .37 + 2) * .035;
    rig.position.y = Math.sin(s * .8) * .055;
  }
  function draw(t) { pose(t); renderer.render(scene, cam); }
  function size() {
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    renderer.setPixelRatio(opts.dpr || Math.min(devicePixelRatio || 1, w < 500 ? 2.5 : 2)); renderer.setSize(w, h, false);
    cam.aspect = w / h; U.asp.value = w / h;
    const need = Math.max(3.72, 2.7 / cam.aspect); cam.position.set(0, .0, need / 2 / Math.tan(11 * Math.PI / 180) + .6);
    cam.updateProjectionMatrix(); if (still || opts.manual) draw(0);
  }
  const ro = new ResizeObserver(size); ro.observe(el); size();
  const loop = t => { raf = 0; if (!seen || document.hidden) return; draw(t); raf = requestAnimationFrame(loop); };
  const go = () => { if (!raf && !still && !opts.manual) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) go(); }); io.observe(el);
  document.addEventListener('visibilitychange', go); go();
  return { draw, canvas: cv, scene, group: g, camera: cam, set yaw(v) { yaw = v; vel = 0; },
    destroy() { cancelAnimationFrame(raf); raf = -1; ro.disconnect(); io.disconnect(); removeEventListener('pointermove', look);
      document.removeEventListener('visibilitychange', go); renderer.dispose(); cv.remove(); } };
}
