const PI=Math.PI, TAU=2*PI
const {sin,cos,abs,pow,max,min,sqrt,exp} = Math
const clamp = t=>max(0,min(1,t))
const smooth = t=>clamp(t)**2*(3-2*clamp(t))
function randomStream(seed) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}

const noiseGL = `
  float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
      mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
`

function openWater(scene, uniforms) {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms, depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,.99999,1.);}`,
    fragmentShader:`varying vec2 vUv;
    uniform float clock,aspect,day,pulse;
    uniform vec2 look;
    ${noiseGL}
    void main(){
      vec2 p=(vUv-.5)*vec2(aspect,1.)+.05*look;
      vec2 sun=vec2(.25*sin(clock*.108),.54+.14*sin(clock*.26));
      vec2 v=p-sun;
      float a=atan(v.x,-v.y);
      float r=length(v);
      float shaft=noise(vec2(a*6.+sin(clock*.13),clock*.25));
      shaft=pow(.48*shaft+.34*noise(vec2(a*33.,clock*.35))+.18*noise(vec2(a*146.,clock*.23)),2.);
      float ripple=noise(vec2(p.x*8.+clock*.18,p.y*64.+clock*.5));
      float lux=exp(-r*2.96)*(1.+1.4*shaft);
      float rim=exp(-r*10.)*(1.+ripple);
      vec3 deep=mix(vec3(.003,.014,.037),vec3(.008,.063,.097),day);
      vec3 high=mix(vec3(.025,.18,.30),vec3(.05,.51,.63),day);
      vec3 c=deep + lux*high+rim*vec3(.57,.76,.8)*day;
      c+=vec3(.024,.15,.20)*shaft*exp(-2.*r);
      c*=.9+.16*noise(p*6.+vec2(clock*.08,0.));
      c+=.045*pulse*vec3(.0,.65,1.);
      c*=1.-.56*smoothstep(.36,1.2,length(vUv-.5)*1.36);
      c+=(hash(gl_FragCoord.xy+floor(clock*24.))-.5)*.019;
      gl_FragColor=vec4(c,1.);
    }`
  }))
  sky.renderOrder=-100
  sky.frustumCulled=false
  scene.add(sky)

  const r=randomStream(511)
  const g=new THREE.BufferGeometry(), points=[]
  for(let i=0;i<3700;i++) points.push((r()-.5)*19,(r()-.5)*13,r()*12-8)
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  const snow=new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader:`uniform float clock,pixels,day;
      varying float intensity,blur;
      void main(){
        float seed=fract(position.x*734.512+position.z);
        vec3 p=position;
        p.x+=.24*sin(p.z+clock*.51)+.14*cos(p.y+clock*.3);
        p.y=mod(p.y+6.5+clock*(seed*.084-.04),13.)-6.5;
        p.z+=sin(p.y+clock*.6)*.15;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float z=max(-mv.z,.1);
        blur=smoothstep(2.25,5.,abs(z-6.));
        float glow=.7+.3*sin(1.7*clock+seed*197.);
        intensity=(.065+.55*pow(seed,4.))*glow*(1.-.87*blur);
        gl_PointSize=clamp((.003+seed*seed*.013+blur*.032)*pixels/z,1.,36.);
      }`,
    fragmentShader:`varying float intensity,blur;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float a=(1.-smoothstep(.0,1.,r))+.36*blur*exp(-300.*(r-.7)*(r-.7));
        gl_FragColor=vec4(.80,.94,1.,intensity*a);
      }`
  }))
  snow.frustumCulled=false
  snow.renderOrder=7
  scene.add(snow)
}

function initOcean(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  const camera = new THREE.PerspectiveCamera(38,1,.03,80)
  const world = new THREE.Scene()
  const uniforms = {
    clock:{value:0}, aspect:{value:1}, pixels:{value:720}, day:{value:.65},
    look:{value:new THREE.Vector2()}, pulse:{value:0}
  }
  openWater(world,uniforms)
  const subjects = {}
  const builders = {shoal:buildShoal, ray:buildRay, radio:buildRadio}
  function paint(name,t,opts={}) {
    let {yaw=0, pitch=0, zoom=1, shift=0, lift=0, pulse=0, day=.9}=opts
    if (!subjects[name]) {
      const part=subjects[name]=builders[name](uniforms)
      world.add(part.model)
    }
    for(const key of Object.keys(subjects)) subjects[key].model.visible=(key===name)
    const {model,pose}=subjects[name]
    uniforms.clock.value=t
    uniforms.day.value=day
    uniforms.pulse.value=pulse
    uniforms.look.value.set(yaw,pitch)
    pose(t,opts)
    model.rotation.order='YXZ'
    model.rotation.y+=yaw
    model.rotation.x+=pitch
    model.position.x+=shift
    model.position.y+=lift
    camera.position.set(0,0,6)
    camera.zoom=zoom*min(1,camera.aspect)
    camera.updateProjectionMatrix()
    renderer.render(world,camera)
  }
  function size(w,h) {
    if(w<1||h<1)return
    renderer.setSize(w,h,false)
    uniforms.aspect.value=camera.aspect=w/h
    uniforms.pixels.value=h
  }
  return {size,paint,renderer}
}
