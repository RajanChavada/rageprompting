(() => {
'use strict'
const canvas = document.querySelector('canvas')
const renderer = new THREE.WebGLRenderer({canvas, preserveDrawingBuffer:true})
const scene = new THREE.Scene()
const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,10)
camera.position.z = 4
const jelly = new THREE.Group()
scene.add(jelly)
jelly.scale.setScalar(1.03)
const tau = Math.PI * 2
const uniforms = {
  time: { value: 0 },
  pixel: { value: 0 },
  aspect: { value: new THREE.Vector2() }
}
let randSeed = 34227
function random() {
  randSeed = Math.imul(randSeed, 1664525) + 1013904223 | 0
  return (randSeed >>> 0) / 4294967296
}

// One parameter grid per piece. Its coordinates stay fixed as the tissue deforms.
function surface(nx, ny, copies, vertex, fragment, seeds) {
  const points = [], indices = [], attrs = []
  for (let k=0; k<copies; k++) {
    for (let y=0; y<=ny; y++) {
      for (let x=0; x<=nx; x++) {
        const i = points.length / 3
        points.push(x/nx, y/ny, k)
        if (seeds) attrs.push(...seeds[k])
        if (x && y) indices.push(i-nx-2,i-nx-1,i, i-nx-2,i,i-1)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points,3))
  if (seeds) geo.setAttribute('seed', new THREE.Float32BufferAttribute(attrs,4))
  geo.setIndex(indices)
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: common + anatomy + vertex,
    fragmentShader: common + fragment,
    side: THREE.DoubleSide, transparent:true, forceSinglePass:true,
    depthTest:false, depthWrite:false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor,
    blendDst:THREE.OneMinusSrcAlphaFactor
  })
  const mesh = new THREE.Mesh(geo,mat)
  mesh.frustumCulled = false
  mesh.renderOrder = jelly.children.length
  jelly.add(mesh)
}

const common = `
const float PI=3.14159265359, TAU=6.28318530718;
uniform float time, pixel;
centroid varying vec3 vP, vN, coord;
centroid varying vec4 info;
vec2 polar(float a) { return vec2(cos(a),sin(a)); }
float sq(float a) { return a*a; }
float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`

const anatomy = `
attribute vec4 seed;
float beatPhase(float t) { return 3.*t+.25*sin(t)+.11*sin(2.*t); }
float lift(float t) {
  float p=beatPhase(t)-.59;
  return -.097*cos(p-.24*cos(p));
}
float stroke(float t) {
  float s=fract(beatPhase(t)/TAU);
  return smoothstep(.03,.36,s)*(1.-smoothstep(.36,.98,s))*(.961+.039*cos(t+.7));
}

// The margin curls under the crown. A traveling delay breaks radial symmetry.
vec3 bell(float u, float a, float t) {
  float s=stroke(t + .034*sin(2.*a+t) - .065*u);
  float lip=smoothstep(.58,1.,u);
  float fold=sin(8.*a+.28*sin(3.*a))+.34*sin(16.*a+1.)+.18*sin(31.*a+2.*t);
  float cleft=pow(.5+.5*cos(8.*a),13.);
  float r=mix(.742*sin(1.72*u), .556*sin(1.88*u)-.076*smoothstep(.77,1.,u),s);
  float h=mix(.398*cos(1.72*u),.444+.555*(cos(1.97*u)-1.),s);
  r*=1.+u*(.019*sin(3.*a+t)+.013*sin(a-2.*t)+.012*sin(5.*a-t));
  r+=lip*(.013*fold-.017*cleft+.012*sin(4.*a-3.*t));
  h+=lip*(.018*fold+.021*cleft+.027*cos(3.*a+t)+.012*sin(6.*a-2.*t));
  h+=.012*u*sin(2.*a-t);
  return vec3(r*cos(a),h,r*sin(a));
}

void place(vec3 p, vec3 along, vec3 across) {
  vP=(modelViewMatrix*vec4(p,1.)).xyz;
  vN=normalMatrix*normalize(cross(along-p,across-p));
  gl_Position=projectionMatrix*vec4(vP,1.);
}

// Project the thin strands as ribbons. Preserve their energy below pixel width.
void strand(vec3 p, vec3 next, float width) {
  vP=(modelViewMatrix*vec4(p,1.)).xyz;
  vec2 d=(normalMatrix*(next-p)).xy;
  float size=max(1.22*pixel,width);
  info.x=width/size;
  vP.xy+=coord.y*size*vec2(-d.y,d.x)/max(length(d),1e-7);
  gl_Position=projectionMatrix*vec4(vP,1.);
}
`

// The four oral arms each have a folded, ruffled membrane on either side of a canal.
const oral = `
vec3 arm(float u,float v,float k) {
  float a=k*PI*.5+.4;
  float lag=time-u*(1.12+.13*cos(a));
  float s=stroke(lag);
  float turn=a+.55*sin(u*4.2+a+lag)+u*(1.5+.75*sin(k*4.));
  float radius=.035+.158*sin(u*1.77)+.037*u*sin(8.*u+3.*lag+a);
  radius+=.054*(s-.55)*sin(PI*u);
  vec2 axis=polar(turn)*radius;
  axis+=u*(vec2(.132*sin(lag+1.3),.116*cos(lag*2.))+
           u*vec2(.119*sin(2.*lag+a+u*6.),.114*cos(2.*lag-a+u*5.)));
  // The arms trail more vertically as the animal pitches forward.
  axis.y+=u*u*.116*(1.+cos(time+.32));
  float h=.24-u*(1.242+.105*sin(2.3*k+1.)+.066*sin(lag+a))+.021*s;
  // Water drag delays the distal tissue through each thrust and recovery.
  h+=.56*(lift(mix(time,lag,.64))-lift(time));
  axis.x+=.072*u*(sin(lag-.42)-sin(time-.42));
  float tip=smoothstep(.59,1.,u);
  float curl=9.8*u+lag*2.+k;
  axis+=tip*.069*vec2(sin(curl),cos(curl));
  h+=tip*(.105+.029*sin(curl+.5));
  float taper=1.-smoothstep(.69,1.,u);
  float width=(.060+.088*sin(PI*u))*(.075+.925*sqrt(taper));
  float twist=turn+.65+4.3*u+.94*sin(8.*u+lag+3.*k);
  float edge=v*width;
  float wave=u*42.+1.25*sin(12.*u+lag)+.65*sin(23.*u-k)+k*2.6;
  float coiling=wave+2.*v+lag*2.;
  float frill=wave*2.75-4.*v+lag*3.;
  float ruffle=sin(coiling)+.35*sin(frill)+.14*sin(5.*wave+v+lag*4.);
  vec2 pos=axis+edge*(polar(twist)+v*.72*ruffle*polar(twist+1.57));
  h+=edge*(.40*cos(coiling)+.145*cos(frill)+.042*cos(5.*wave+v+lag*4.));
  return vec3(pos.x,h,pos.y);
}
`
surface(500,34,4,oral+`
void main() {
  float u=position.x, v=position.y*2.-1., k=position.z;
  coord=vec3(u,v,k);
  vec3 p=arm(u,v,k);
  place(p,arm(u+.0005,v,k),arm(u,v+.003,k));
}
`,`
void main() {
  float u=coord.x, v=abs(coord.y);
  vec3 n=normalize(vN);
  float grazing=1.-abs(n.z);
  float rim=pow(v,9.);
  float core=exp(-sq(v*13.))*(.54+.42*noise(coord.xy*vec2(56.,4.)));
  float veins=pow(.5+.5*cos(55.*v+1.8*sin(u*43.+coord.z)),7.);
  float glint=pow(abs(dot(n,normalize(vec3(-.6,.45,.66)))),9.);
  float film=noise(coord.xy*vec2(77.,6.)+coord.z);
  float d=.39+.68*smoothstep(-4.73,-3.57,vP.z);
  float light=(.044+.12*film+.17*sq(grazing)+.21*glint+.09*veins+
               rim*(.21+1.03*film)+core*.42)*d;
  vec3 color=mix(vec3(.18,.31,.86),vec3(.50,.92,1.),rim+.47*glint);
  color=mix(color,vec3(1.,.43,.34),core*.74+.42*film);
  float fade=1.-.57*smoothstep(.84,1.,u);
  gl_FragColor=vec4(color*light*fade, (.234+.18*rim+.16*core)*fade);
}
`)

surface(568,1,8,oral+`
void main() {
  float u=position.x, side=mod(position.z,2.)*2.-1., k=floor(position.z*.5);
  coord=vec3(u,position.y*2.-1.,position.z);
  float width=.0013*(1.+.3*sin(u*120.+k+time));
  strand(arm(u,side,k),arm(u+.0005,side,k),width);
}
`,`
void main() {
  float fleck=noise(vec2(coord.x*160.,coord.z));
  float d=.48+.52*smoothstep(-4.7,-3.67,vP.z);
  float w=info.x*(1.-coord.y*coord.y)*(.10+fleck*.7)*d;
  vec3 hue=mix(vec3(.32,.76,1.),vec3(1.,.72,.68),fleck);
  gl_FragColor=vec4(w*hue,w*.1);
}
`)

// Trailing filaments start at the moving rim and carry its earlier positions downstream.
const fringeSeeds=Array.from({length:256},(_,i)=>[
  (i+.57*random())*tau/256, .084+.223*random()**1.61+(i%9===0 ? .19 : 0),
  random()*tau, .00087+.00149*random()
])
surface(40,1,fringeSeeds.length,`
vec3 hair(float u) {
  float a=seed.x, len=seed.y, phase=seed.z;
  float t=time-u*(.14+.53*len);
  vec3 root=bell(1.,a,t);
  float s=stroke(t);
  vec2 radial=polar(a);
  vec2 drift=radial*(.014-.105*s+.155*sin(phase+2.*t)-.285*u)+
             vec2(.12*sin(t+1.4),.09*cos(2.*t));
  float ripple=sin(phase+12.*len*u+3.*t)+.37*cos(phase*3.+29.*len*u+2.*t);
  root.xz+=u*len*(drift+.12*ripple*polar(phase+a));
  root.y-=len*u*(.89+.08*sin(phase+t)+.06*cos(10.*len*u+t));
  return root;
}
void main() {
  float u=position.x;
  coord=vec3(u,position.y*2.-1.,seed.z);
  strand(hair(u),hair(u+.002),seed.w*(1.-.70*u));
}
`,`
void main() {
  float f=1.22*(1.-smoothstep(.06,1.,abs(coord.y)))*info.x*(1.-.64*coord.x);
  float d=.30+.70*smoothstep(-4.72,-3.5,vP.z);
  float lit=.67+.31*sin(10.*coord.x+coord.z+2.*time);
  vec3 col=mix(vec3(.23,.39,.85),vec3(.31,.91,1.),lit);
  gl_FragColor=vec4(col*d*f*(.60+.44*lit),.09*f);
}
`,fringeSeeds)

const cap = layer => `
vec3 skin(float u, float a, float layer) {
  vec3 p=bell(u,a,time);
  p.y-=layer*(.008+.137*(1.-u)*(1.-u));
  p.xz*=1.-layer*.034;
  return p;
}
void main() {
  float u=max(.00001,position.y),a=position.x*TAU,k=${layer}.0;
  coord=vec3(u,a,k);
  vec3 p=skin(u,a,k);
  info=vec4(u*polar(a),0.,0.);
  place(p,skin(u+.0008,a,k),skin(u,a+.001,k));
}
`
surface(320,90,1,cap(1),`
void main() {
  float u=coord.x,a=coord.y;
  float ribs=pow(.5+.5*sin(64.*a+sin(8.*a)+3.*u),6.);
  float glaze=sq(1.-abs(normalize(vN).z));
  float band=exp(-sq((u-.86)*21.));
  float muscle=smoothstep(.66,.95,u)*(.4+.6*ribs);
  float light=.010+.09*glaze+.042*band+muscle*.17;
  gl_FragColor=vec4(vec3(.13,.33,.81)*light,.09+.06*muscle);
}
`)

// The stomach extends from the oral arms into four pockets in the inner bell.
surface(240,42,1,`
vec3 stomach(float u,float a) {
  float s=stroke(time-.018);
  float r=u*(.321+.062*cos(4.*a)+.007*sin(11.*a+time))*(1.-.144*s);
  float h=.265+.048*s-r*r*(.46+.28*s);
  h+=.019*sin(u*PI)*cos(4.*a)-.038*pow(max(0.,1.-u),5.);
  return vec3(r*cos(a),h,r*sin(a));
}
void main() {
  float u=max(.00001,position.y),a=position.x*TAU;
  vec3 p=stomach(u,a);
  coord=vec3(u,a,0.);
  info.xy=polar(a)*u;
  place(p,stomach(u+.0008,a),stomach(u,a+.001));
}
`,`
void main() {
  float u=coord.x,a=coord.y;
  float fold=.5-.5*cos(4.*a);
  float fibre=noise(info.xy*vec2(23.,22.));
  float veins=pow(abs(cos(12.*a+fibre)),7.);
  float light=.046+.073*fibre+.11*veins+.17*pow(fold,6.)+.19*pow(u,23.);
  light*=1.-.58*smoothstep(.86,1.,u);
  vec3 tint=mix(vec3(.85,.42,.48),vec3(.42,.79,1.),fold);
  gl_FragColor=vec4(tint*light*(.6+.4*sqrt(u)),.14+.10*fibre);
}
`)

// Four open, corrugated horseshoes just under the transparent dome.
surface(260,32,4,`
vec3 pouch(float u,float v,float k) {
  float a=PI*.5*k+.06*sin(k+time);
  float t=(u-.5)*(5.12+.12*sin(k+time));
  float s=stroke(time-.018);
  vec2 axis=polar(a);
  vec2 side=vec2(-axis.y,axis.x);
  vec2 radial=cos(t)*axis+sin(t)*side;
  float frond=sin(48.*t+2.8*sin(8.*t+k)+.8*sin(27.*t+2.*k)+.5*cos(3.*v-4.*t));
  frond+=.32*sin(82.*t-.54*sin(2.*v)+k);
  float size=(.025+.0037*frond+.003*sin(13.*t+k)+.004*sin(4.*t+time+k))*
             sqrt(max(0.,1.-pow(abs(2.*u-1.),24.)));
  vec2 p=(.219*axis+(.106+.006*sin(4.*t+k)+size*cos(v))*radial)*(1.-.144*s);
  float y=.294+.051*s-dot(p,p)*(.48+.28*s)+size*.73*sin(v)+.008*sin(t*7.+k);
  return vec3(p.x,y,p.y);
}
void main() {
  float u=clamp(position.x,.0001,.9999),v=position.y*TAU,k=position.z;
  coord=vec3(u,v,k);
  vec3 p=pouch(u,v,k);
  place(p,pouch(u+.00004,v,k),pouch(u,v+.002,k));
}
`,`
void main() {
  vec3 n=normalize(vN);
  float fres=sq(1.-abs(n.z));
  float stuff=noise(vec2(coord.x*58.,4.*cos(coord.y)+coord.z));
  float eggs=pow(noise(vec2(coord.x*143.,11.*sin(coord.y))),4.);
  float border=pow(abs(cos(coord.y)),7.);
  float spec=pow(abs(dot(n,normalize(vec3(.4,.72,.6)))),7.);
  float f=.13+.42*stuff+.42*fres+.41*spec+.41*border+.65*eggs;
  vec3 col=mix(vec3(1.,.079,.057),vec3(1.,.53,.24),stuff*.52+spec*.38+border*.23+eggs*.51);
  gl_FragColor=vec4(f*col,.29+.21*stuff);
}
`)

// Start with alternating simple and branched canals. Daughter tubes share the parent's tip.
const vessels = []
function fork(a,b,start,end,level) {
  vessels.push([a,b,start,end])
  if (!level) return
  const spread = .139/Math.pow(2,3-level)
  for (const sign of [-1,1]) {
    fork(b,b+sign*spread*(.68+random()*.49),end,
      level===1 ? .993 : end+.11+random()*.065, level-1)
  }
}
for (let i=0;i<16;i++) {
  const a=i*tau/16
  fork(a,a+.055*(random()-.5),.083+random()*.064, i%2 ? .993 : .434+random()*.104, i%2 ? 0 : 3)
}
surface(104,1,vessels.length,`
vec3 canal(float t) {
  float u=mix(seed.z,seed.w,t);
  float a=mix(seed.x,seed.y,mix(t,smoothstep(0.,1.,t),.62));
  a+=sq(sin(t*PI))*(.029*sin(16.*u+seed.x*11.)+.009*sin(38.*u+seed.x*3.)+
                .004*sin(86.*u-seed.x*7.));
  vec3 p=bell(u,a,time);
  p.y-=.006+.058*(1.-u);
  return p;
}
void main() {
  float u=position.x;
  coord=vec3(u,position.y*2.-1.,mix(seed.z,seed.w,u));
  strand(canal(u),canal(u+.001),(.0018+.0026*(1.-coord.z))*(1.+.19*sin(coord.z*63.+seed.x*9.)));
}
`,`
void main() {
  float w=(1.-coord.y*coord.y)*info.x*smoothstep(.10,.29,coord.z);
  float f=.25+.78*sq(coord.y)+.40*(1.-coord.z)+.17*noise(vec2(coord.z*93.,coord.x*4.));
  float d=.29+.69*smoothstep(-4.64,-3.45,vP.z);
  gl_FragColor=vec4(mix(vec3(.94,.53,.37),vec3(.18,.84,.98),coord.z)*w*f*d,.10*w);
}
`,vessels)

surface(416,104,1,cap(0),`
void main() {
  float u=coord.x, a=coord.y;
  vec3 n=-normalize(vN);
  float f=max(0.,1.-abs(n.z));
  float front=smoothstep(-.23,.3,n.z);
  float rim=pow(u,29.);
  float rings=exp(-sq((u-.966)*147.))+.38*exp(-sq((u-.914)*137.));
  float grain=noise(info.xy*91.);
  float pattern=noise(info.xy*8.)+.50*noise(info.xy*27.);
  float cilia=pow(.5+.5*cos(a*256.+1.2*sin(8.*a)),4.);
  vec3 key=normalize(vec3(-.60,.75,.41));
  float h=max(0.,dot(n,key));
  float wet=pow(h,20.)*sq(.43+.54*pattern);
  float glint=pow(max(0.,dot(n,normalize(vec3(.91,.37,.27)))),19.);
  float edge=.08*sq(f)+(.40+.37*h)*pow(f,7.);
  float frost=pow(h,57.)*(.35+.6*grain);
  float axial=pow(.5+.5*cos(137.*a+1.2*sin(17.*a)-1.5*u+.61*pattern),6.);
  float fines=axial*smoothstep(.57,.95,u);
  float tint=.026+.024*pattern+.052*h+.015*grain;
  vec3 col=mix(vec3(.059,.18,.59),vec3(.023,.60,.70),h)*tint;
  col+=vec3(.055,.68,1.)*edge;
  col+=vec3(.45,.9,1.)*frost*.56;
  col+=vec3(.14,.79,1.)*fines*(.015+.023*front);
  col+=vec3(.22,.94,1.)*(rim*(.57+1.19*cilia)+rings*.52)*(.21+.79*front);
  col+=vec3(.16,.75,1.)*wet*.61+vec3(.55,.41,1.)*glint*.38;
  float eye=exp(-sq(13.*sin(4.*a))-sq(116.*(u-.974)));
  float flecks=pow(noise(info.xy*194.),15.)+pow(grain,17.);
  col+=vec3(.73,.94,1.)*flecks*.28*(.22+smoothstep(.16,1.,u));
  col+=vec3(1.,.62,.28)*eye*(.38+1.15*front);
  gl_FragColor=vec4(col,.14+.22*f+.093*rim+.08*wet);
}
`)

// Keep the light in a square around the animal. Diffuse it over several
// distances before composing with the sea, even in a very wide window.
const full = new THREE.PlaneGeometry(2,2)
function post(fragmentShader, extra) {
  return new THREE.Mesh(full, new THREE.ShaderMaterial({
    uniforms:{...uniforms, ...extra},
    vertexShader:`
      varying vec2 st;
      void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader:common+`varying vec2 st;\n`+fragmentShader,
    depthTest:false, depthWrite:false
  }))
}
const hdr = renderer.extensions.has('EXT_color_buffer_float')
const target = () => new THREE.WebGLRenderTarget(1,1,{
  type:hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer:false
})
const image = target()
image.samples=4
const glow = Array.from({length:5},target)
const blur = post(`
uniform sampler2D source;
uniform vec2 stepUV;
void main(){
  vec2 d=stepUV;
  vec3 c=texture2D(source,st).rgb*4.;
  c+=texture2D(source,st+d).rgb+texture2D(source,st-d).rgb;
  c+=texture2D(source,st+vec2(d.x,-d.y)).rgb+texture2D(source,st+vec2(-d.x,d.y)).rgb;
  c+=texture2D(source,st+vec2(d.x,0.)).rgb+texture2D(source,st-vec2(d.x,0.)).rgb;
  c+=texture2D(source,st+vec2(0.,d.y)).rgb+texture2D(source,st-vec2(0.,d.y)).rgb;
  gl_FragColor=vec4(c/12.,1.);
}
`, {source:{value:null},stepUV:{value:new THREE.Vector2()}})
const final = post(`
uniform sampler2D original, blur0, blur1, blur2, blur3, blur4;
uniform vec2 aspect;
float mote(vec2 p,float scale,float phase){
  vec2 g=p*scale;
  vec2 cell=floor(g);
  float id=hash(cell+phase);
  vec2 center=.5+.27*polar(time+512.*id+phase);
  float r=length(fract(g)-center)*mix(54.,13.,id);
  return smoothstep(.78,.99,id)*exp(-r*r)*(.58+.35*sin(18.*id+time+phase));
}
void main() {
  vec2 p=(2.*st-1.)*aspect;
  vec2 uv=p*.5+.5;
  vec3 color=texture2D(original,uv).rgb;
  vec3 bloom=.18*texture2D(blur0,uv).rgb+.16*texture2D(blur1,uv).rgb+
             .16*texture2D(blur2,uv).rgb+.19*texture2D(blur3,uv).rgb+
             .28*texture2D(blur4,uv).rgb;
  color+=bloom*vec3(.86,.95,1.)*(1.-smoothstep(.81,1.,max(abs(p.x),abs(p.y))));
  float sea=exp(-2.2*dot(p-vec2(-.14,.26),p-vec2(-.14,.26)));
  float ray=noise(vec2(4.*(p.x+.23*p.y),p.y*.7+.06*sin(time)));
  vec3 base=vec3(.003,.009,.025)+sea*vec3(.0,.053,.093);
  base+=vec3(.0,.040,.061)*ray*ray*smoothstep(-.36,1.3,p.y)*exp(-p.x*p.x*1.8);
  base+=vec3(.12,.46,.66)*(.53*mote(p,16.,.8)+.26*mote(p,6.,6.2))*(.22+sea);
  vec3 lit=pow(max(vec3(0.),1.-exp(-color*1.47)),vec3(.76));
  vec3 outColor=mix(base,vec3(1.),lit);
  gl_FragColor=vec4(outColor+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}
`,{original:{value:image.texture}, ...Object.fromEntries(glow.map((g,i)=>['blur'+i,{value:g.texture}]))})

function draw(seconds) {
  const t = ((seconds%6+6)%6)/6*tau
  uniforms.time.value=t
  const beat=3*t+.25*Math.sin(t)+.11*Math.sin(2*t)
  jelly.rotation.set(.52+.19*Math.cos(t+.32)+.058*Math.sin(beat-.94),
                     .40*Math.sin(t+.4)+.14,
                     .23*Math.sin(t-.42)-.12, 'ZXY')
  const glide=beat-.59
  const lift=-.097*Math.cos(glide-.24*Math.cos(glide))
  jelly.position.set(.067*Math.sin(t+1.41)-.17*lift*Math.sin(t-.42),.247+lift+.017*Math.sin(2*t),0)
  renderer.setRenderTarget(image)
  renderer.render(scene,camera)
  let src=image
  for (const dest of glow) {
    blur.material.uniforms.source.value=src.texture
    blur.material.uniforms.stepUV.value.setScalar(.65/dest.width)
    renderer.setRenderTarget(dest)
    renderer.render(blur,camera)
    src=dest
  }
  renderer.setRenderTarget(null)
  renderer.render(final,camera)
}

let seconds=0
let start, frame
function play(now) {
  start ??= now
  seconds=(now-start)/1000
  draw(seconds)
  frame=requestAnimationFrame(play)
}
window.seek = value => {
  cancelAnimationFrame(frame)
  seconds=value
  draw(seconds)
}
function resize() {
  const w=Math.round(innerWidth*devicePixelRatio), h=Math.round(innerHeight*devicePixelRatio)
  const short=Math.min(w,h), size=Math.max(short,640)
  renderer.setSize(w,h,false)
  uniforms.pixel.value=2/size
  uniforms.aspect.value.set(w/short,h/short)
  image.setSize(size,size)
  // The same 640px target is reused at every smaller porthole size.
  image.texture.generateMipmaps = size === 640
  image.texture.minFilter = size === 640 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter
  const glowSize = Math.min(size,1024)
  glow.forEach((level,i)=>level.setSize(glowSize>>(i+1),glowSize>>(i+1)))
  draw(seconds)
}
addEventListener('resize',resize)
resize()
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) frame=requestAnimationFrame(play)
})()
