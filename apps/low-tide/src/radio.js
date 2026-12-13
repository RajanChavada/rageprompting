function buildRadio(uniforms) {
  const model=new THREE.Group(), rand=randomStream(809)
  function attach(shape,material,x,y,z,parent=model) {
    const m=new THREE.Mesh(shape,material)
    m.position.set(x,y,z)
    parent.add(m)
    return m
  }
  function roundBox(w,h,d,r) {
    const g=new THREE.BoxGeometry(w,h,d,54,36,22)
    const {position,normal}=g.attributes, dir=new THREE.Vector3()
    for(let i=0;i<position.count;i++) {
      const [x,y,z]=[position.getX(i),position.getY(i),position.getZ(i)]
      const inner=(v,side)=>max(-side*.5+r,min(side*.5-r,v))
      const a=inner(x,w),b=inner(y,h),c=inner(z,d)
      dir.set(x-a,y-b,z-c).normalize()
      position.setXYZ(i,a+r*dir.x,b+r*dir.y,c+r*dir.z)
      normal.setXYZ(i,dir.x,dir.y,dir.z)
    }
    return g
  }
  const paint=document.createElement('canvas')
  paint.width=2048
  paint.height=968
  const ctx=paint.getContext('2d')
  ctx.fillStyle='#f66116'
  ctx.fillRect(0,0,paint.width,paint.height)
  for(let y=0;y<13;y++)for(let x=0;x<16;x++) {
    const X=192+x*46, Y=180+y*46
    const grad=ctx.createRadialGradient(X,Y,10,X,Y,16)
    grad.addColorStop(0,'#140e0a')
    grad.addColorStop(.25,'#c14113')
    grad.addColorStop(.5,'#ff8523')
    grad.addColorStop(1,'#f66116')
    ctx.fillStyle=grad
    ctx.beginPath()
    ctx.arc(X,Y,16,0,TAU)
    ctx.fill()
  }
  for(let i=0;i<13000;i++) {
    const x=rand()*2048,y=rand()*968
    ctx.fillStyle=rand()<.42?'rgba(255,235,203,.23)':'rgba(48,41,30,.25)'
    ctx.fillRect(x,y,rand()**8*8+.3,rand()*1.9)
  }
  ctx.fillStyle='#fff1d2'
  ctx.textAlign='center'
  ctx.font='bold 49px Helvetica'
  Array.from('LOW TIDE').forEach((c,i)=>ctx.fillText(c,321+61*i,870))
  const face=new THREE.CanvasTexture(paint)
  face.anisotropy=8
  const on={value:1}
  function finish(kind) {
    return new THREE.ShaderMaterial({
      defines:{KIND:kind},
      uniforms:{...uniforms,face:{value:face},on},
      transparent:kind===3,depthWrite:kind!==3,
      vertexShader:`varying vec3 pos,n,q;
        varying vec2 coord;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          q=position;
          coord=uv;
          n=normalMatrix*normal;
          pos=mv.xyz;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec3 pos,n,q;
        varying vec2 coord;
        uniform sampler2D face;
        uniform float clock,on;
        ${noiseGL}
        void main(){
          vec3 N=normalize(n),v=normalize(-pos);
          vec3 s=normalize(vec3(-.41,.92,.55));
          vec3 ref=reflect(-v,N);
          vec2 p=vec2(q.x+q.z*.67,q.y-q.z*.52);
          float wear=noise(p*152.);
          float edge=pow(1.-clamp(dot(N,v),0.,1.),3.);
          float strip=exp(-pow(abs(ref.x+.43*ref.y+.63)*9.,2.));
          float soft=pow(max(0.,ref.y),5.);
          float shine=pow(max(0.,dot(ref,s)),80.);
          float panel=exp(-pow(abs(ref.y-.74)*6.,2.));
          float light=clamp(dot(N,s),0.,1.);
          float wet=abs(noise(2.*p+clock*.2)-noise(4.*p-clock*.16));
          vec3 gleam=vec3(.64,.92,1.)*(.42*strip+soft+.45*panel+1.6*shine);
          vec3 c;
          float alpha=1.;
          #if KIND==0
            c=texture2D(face,coord).rgb;
            float dial=length(q.xy-vec2(1.53,-.207));
            float screen=length(q.xy-vec2(.53,-.041));
            float shadow=.39*exp(-max(0.,dial-.203)*14.)+.44*exp(-max(0.,screen-.624)*18.);
            c*=.62+.4*light+.083*q.y-shadow;
            c+=.06*noise(q.xy*2.1);
            float rim=max(abs(q.x)/1.9,abs(q.y)/.9);
            if(rim>.84 && noise(p*20.)*.6+wear*.4>.81)c=vec3(.32,.25,.21);
            c+=.39*gleam+.14*edge;
            c+=exp(-wet*14.)*light*vec3(.093,.128,.15);
            c+=vec3(.49,.21,.028)*on*exp(-length(q.xy-vec2(1.53,.30))*9.);
            c*=.85+.15*smoothstep(-.9,.52,q.y);
            vec3 side=vec3(.99,.325,.054)*(.61+.36*light)+.26*gleam+.20*edge;
            c=mix(c,side,smoothstep(.934,.991,rim));
          #elif KIND==1
            c=vec3(.19,.2,.22)+.26*light+gleam+.27*edge;
            c+=.11*sin(atan(q.x,q.y)*4.+ref.x)*vec3(.87,.79,.68);
            c*=.91+.28*wear;
          #elif KIND==2
            c=vec3(.015,.022,.025)+gleam*.065+.1*edge;
          #elif KIND==3
            c=vec3(.016,.141,.187)+gleam*.82+edge*.28;
            alpha=.13+edge*.48+length(gleam)*.21;
          #elif KIND==4
            c=vec3(1.,.296,.045)*(.19+on*1.47)+on*.39+gleam;
          #elif KIND==5
            c=vec3(.99,.325,.054)*(.61+.36*light)+.26*gleam+.20*edge;
          #endif
          c+=.027*(wear-.5);
          float haze=smoothstep(2.9,11.6,-pos.z);
          c=mix(c,vec3(.013,.20,.24),haze*.70);
          c.b+=.059*haze;
          gl_FragColor=vec4(c,alpha);
        }`
    })
  }
  const [enamel,silver,black,glass,led,edge]=[0,1,2,3,4,5].map(finish)
  const caseGeo=roundBox(3.8,1.80,.97,.152)
  attach(caseGeo,[edge,edge,edge,edge,enamel,edge],0,0,0)
  const seam=roundBox(3.804,1.804,.50,.152)
  seam.scale(1,1,.081)
  attach(seam,black,0,0,-.22)
  const disc=(r,h,material,x,y,z,parent,count=80)=>{
    const g=new THREE.CylinderGeometry(r,r,h,count)
    g.rotateX(PI/2)
    return attach(g,material,x,y,z,parent)
  }
  const box=(w,h,d,mat,...rest)=>attach(new THREE.BoxGeometry(w,h,d),mat,...rest)
  const ring=(r,w,x,y,z,material)=>attach(new THREE.TorusGeometry(r,w,12,120),material,x,y,z)
  for(let s of [-1,1]) {
    for(let b of [-1,1]){
      const x=1.703*s,y=.72*b
      disc(.072,.024,black,x,y,.484)
      disc(.059,.038,silver,x,y,.486)
      box(.093,.012,.006,black,x,y,.507).rotation.z=.6*s*b
    }
    box(.24,.054,.22,silver,s*.785,.923,0)
    box(.33,.064,.67,black,s*1.46,-.922,0)
  }
  const bar=new THREE.CurvePath()
  const vec=(x,y)=>new THREE.Vector3(x,y,0)
  const line=(a,b)=>bar.add(new THREE.LineCurve3(a,b))
  const turn=(a,b,c)=>bar.add(new THREE.QuadraticBezierCurve3(a,b,c))
  line(vec(-.788,.91),vec(-.788,1.1))
  turn(vec(-.788,1.1),vec(-.788,1.229),vec(-.65,1.229))
  line(vec(-.65,1.229),vec(.65,1.229))
  turn(vec(.65,1.229),vec(.788,1.229),vec(.788,1.1))
  line(vec(.788,1.1),vec(.788,.91))
  attach(new THREE.TubeGeometry(bar,80,.043,12),silver,0,0,0)

  const knob=new THREE.Group()
  knob.position.set(1.522,-.162,.484)
  model.add(knob)
  disc(.21,.072,black,0,0,.032,knob)
  disc(.196,.158,silver,0,0,.114,knob)
  disc(.18,.032,silver,0,0,.186,knob)
  box(.016,.149,.011,black,0,.1,.202,knob)
  const grip=new THREE.InstancedMesh(new THREE.BoxGeometry(.009,.014,.119),silver,64)
  for(let i=0;i<64;i++) {
    const a=TAU*i/64
    grip.setMatrixAt(i,new THREE.Matrix4().makeRotationZ(a).setPosition(.197*cos(a),.197*sin(a),.113))
  }
  knob.add(grip)
  disc(.073,.026,silver,1.522,.304,.494)
  disc(.057,.038,led,1.522,.304,.509)
  const X=.523,Y=.013
  disc(.631,.06,black,X,Y,.506)
  ring(.610,.039,X,Y,.541,silver)
  ring(.561,.013,X,Y,.536,silver)
  const lens=attach(new THREE.SphereGeometry(.566,80,48,0,TAU),glass,X,Y,.531)
  lens.scale.z=.26
  const scope=new THREE.Group()
  scope.position.set(X,Y,.55)
  model.add(scope)
  const glow=new THREE.LineBasicMaterial({color:0x93f1ff,transparent:true})
  const dots=new THREE.LineBasicMaterial({color:0x64bcd0,transparent:true})
  function path(points,ink) {
    const g=new THREE.BufferGeometry().setFromPoints(points)
    scope.add(new THREE.Line(g,ink))
  }
  for(let i=0;i<4;i++) {
    const r=.115+i*.123
    path(Array.from({length:114},(_,i)=>vec(r*cos(i*TAU/113),r*sin(i*TAU/113))),dots)
  }
  for(let i=0;i<48;i++) {
    const a=i*TAU/48, r=i%4===0?.424:.46
    path([vec(.48*sin(a),.48*cos(a)),vec(r*sin(a),r*cos(a))],dots)
  }
  const scan=vec(.47,0)
  path([vec(0,0),scan],glow)
  const sonar=scope.children.at(-1)
  const glyph=attach(new THREE.SphereGeometry(.021,16,10),new THREE.MeshBasicMaterial({color:0xd9fbff}),-.18,.186,.005,scope)
  return {model,pose(t,{tune=0,awake=1,roll=0}){
    model.position.set(0,0,0)
    model.rotation.set(.11+.06*sin(t*.74),.14*cos(t*.52),roll+.028*sin(t*.8))
    knob.rotation.z=-2.8*tune
    on.value=awake
    glow.opacity=awake
    dots.opacity=.38*awake
    scope.visible=awake>.01
    sonar.rotation.z=-t*2.75
    glyph.scale.setScalar((.83+.43*cos(t*2.75+2.35))*awake)
  }}
}
