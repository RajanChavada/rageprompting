function buildShoal(uniforms) {
  const r=randomStream(333)
  const geom=new THREE.InstancedBufferGeometry(), pos=[], indices=[], seed=[]
  const ring=10, steps=15
  for(let i=0;i<=steps;i++) {
    const u=i/steps, curve=sin(PI*pow(u,.72))
    for(let j=0;j<ring;j++) {
      const a=j*TAU/ring
      pos.push(.44-u, .112*curve*cos(a)+.01*curve,.062*curve*sin(a))
      const n=i*ring+j, k=i*ring+(j+1)%ring
      if(i<steps)indices.push(n,k,k+ring,n,k+ring,n+ring)
    }
  }
  function fin(x,y,tx,ty,h,z=.005) {
    const i=pos.length/3
    pos.push(x,y,0,tx,ty,z,x-h,y,.0)
    indices.push(i,i+1,i+2)
  }
  fin(-.437,.014,-.697,.143,.165)
  fin(-.437,-.014,-.697,-.143,.165)
  fin(.057,.097,-.16,.185,.227)
  fin(.13,-.06,-.023,-.124,.17,.07)
  fin(.13,-.06,-.023,-.124,.17,-.07)
  geom.setIndex(indices)
  geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  for(let i=0;i<1450;i++)seed.push(r(),r(),r(),r())
  geom.instanceCount=seed.length/4
  geom.setAttribute('school',new THREE.InstancedBufferAttribute(new Float32Array(seed),4))
  const mat=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,uniforms,
    vertexShader:`
      attribute vec4 school;
      uniform float clock,pulse;
      varying vec3 point,local;
      varying float tone;
      vec3 path(float a,float r){
        float h=sin(a*2.+clock*.38+school.z*.7);
        return vec3((1.15+.2*h)*r*cos(a),r*sin(a)+.34*h,
          (school.w-.52)*2.15+.82*sin(a+.54*clock)+.32*h);
      }
      void main(){
        float t=clock;
        float a=school.x*6.2831853+t*(.58+.29*school.z)+.22*sin(t*.8+school.z);
        float r=.76+school.y*1.04+.23*sin(3.*a+school.z+clock*.42);
        r+=.44*pulse*(1.-school.z*.5);
        vec3 center=path(a,r), d=normalize(path(a+.025,r)-center);
        vec3 s=normalize(cross(d,vec3(0.,0.,1.)));
        vec3 b=cross(s,d);
        float roll=.48*sin(a+2.*t+school.x*35.)+.46*cos(t*1.83+school.z*20.);
        local=position;
        vec3 p=position;
        float stroke=sin(t*(13.+school.z*6.)+p.x*5.+25.*school.x);
        p.z+=pow(max(.29-p.x,0.),1.58)*stroke*.22;
        float scale=.082+school.y*.093+.048*school.z;
        float c=cos(roll),z=sin(roll);
        vec3 world=center+scale*(d*p.x+s*(c*p.y-z*p.z)+b*(z*p.y+c*p.z));
        point=world;
        tone=school.w;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 point,local;
      varying float tone;
      void main(){
        vec3 n=normalize(cross(dFdx(point),dFdy(point)));
        vec3 v=normalize(cameraPosition-point);
        vec3 light=normalize(vec3(.23,.8,.5));
        float gleam=pow(abs(dot(n,normalize(light+v))),20.);
        float d=.22+.70*abs(dot(n,light));
        vec3 silver=mix(vec3(.35,.61,.67),vec3(.92,.92,.78),tone);
        vec3 color=d*silver+gleam*vec3(1.,.9,.65);
        color*=.73+.23*smoothstep(-.03,.06,local.y);
        if(length(local.xy-vec2(.306,.02))<.024)color*=.21;
        color=mix(vec3(.01,.17,.216),color,smoothstep(-2.85,1.16,point.z));
        gl_FragColor=vec4(color,1.);
      }`
  })
  const model=new THREE.Mesh(geom,mat)
  model.frustumCulled=false
  return {model,pose(t){
    model.rotation.set(-.26+.18*cos(t*.59),.31*sin(t*.49),.2*sin(t*.31))
    model.position.set(0,0,0)
  }}
}
