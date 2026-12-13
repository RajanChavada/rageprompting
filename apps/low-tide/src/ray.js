function buildRay(uniforms) {
  const model = new THREE.Group()
  const pos=[],param=[],idx=[]
  function surface(nx,ny,fn,kind) {
    for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++) {
      const q=pos.length/3,u=i/nx,v=j/ny
      pos.push(...fn(u,v))
      param.push(u,v,kind)
      if(i*j)idx.push(q-ny-2,q-ny-1,q,q-ny-2,q,q-1)
    }
  }
  for(let side of [1,-1]) {
    surface(144,60,(u,v)=>{
      const x=2*u-1,a=abs(x),core=exp(-24*x*x)
      const front=.995-.065*(1-core)-1.28*pow(a,1.64)-.16*smooth((a-.13)/.12)
      const back=-1.13+.62*a+.15*sin(a*PI*1.2)-.16*core
      const curve=sin(PI*v)**.59, cross=.1*(1-a)+.15*core
      const y=cross*curve*side+.056*(1-a)*sin(PI*v)+.042*core
      return [2.46*x,y,front*(1-v)+back*v]
    },side)
    surface(32,32,(a,w)=>{
      const r=(.115-.035*a)*sqrt(1-a**8)
      const ang=w*TAU
      return [side*(.345+.074*sin(PI*a)-a*.10+cos(ang)*r),
        .049-.13*sin(a*PI)+a**4*.074+r*.69*sin(ang),
        .76+.64*a+.02*cos(ang)]
    },2)
    surface(24,16,(u,v)=>{
      const theta=u*TAU, d=sin(v*PI)
      return [side*(.427+cos(theta)*d*.062),.079+sin(theta)*d*.060,.737+cos(v*PI)*.075]
    },3)
    surface(24,9,(u,v)=>{
      const ang=u*PI
      return [side*(.041+.083*sin(ang))*(1-v),.149+v*.27*sin(ang),-.31-.66*u-v*.21]
    },4)
  }
  surface(94,10,(u,v)=>{
    const r=.046*(1-u)**.66
    return [r*cos(TAU*v),r*sin(TAU*v),-.91-u*2.62]
  },5)
  surface(40,8,(u,v)=>[(u-.5)*.641,.014+.063*cos((u-.5)*PI)*(v-.5)-.04*sin(PI*u),
    1.003-.056*pow(2*u-1,2)],6)
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  geometry.setAttribute('skin',new THREE.Float32BufferAttribute(param,3))
  geometry.setIndex(idx)
  const mat=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,uniforms,
    vertexShader:`
      attribute vec3 skin;
      uniform float clock,pulse;
      varying vec3 local,p,st;
      void main(){
        vec3 q=position;
        float reach=abs(q.x)/2.46;
        float stroke=clock*1.60+q.z*.94-reach*1.5;
        float a=.76*sin(stroke)+.04+.18*pulse;
        q.y+=reach*reach*(a*1.92+.32*reach)+.036*sin(stroke)*q.z;
        q.x*=1.-reach*reach*a*a*.31;
        if(skin.z==5.){
          q.x+=.31*skin.x*skin.x*sin(clock*1.6+q.z*1.8);
          q.y-=.3*skin.x*skin.x;
        }
        st=skin;
        local=position;
        vec4 mv=modelViewMatrix*vec4(q,1.);
        p=mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float clock,pulse;
      varying vec3 local,p,st;
      ${noiseGL}
      float fleck(vec2 uv, float scale, float chance) {
        vec2 grid=uv*scale, seed=floor(grid);
        float w=hash(seed);
        vec2 offset=vec2(hash(seed+3.67),hash(seed+32.76));
        float d=length(fract(grid)-.30-offset*.40);
        float edge=.027+.124*hash(seed+56.);
        return step(w,chance)*(1.-smoothstep(edge,edge+min(.137,1.05*fwidth(d)),d));
      }
      void main(){
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        vec3 v=normalize(-p);
        vec3 sun=normalize(vec3(-.26,.86,.30));
        float a=abs(local.x);
        vec2 uv=vec2(a,local.z);
        float boundary=min(st.y,1.-st.y);
        float veins=noise(uv*vec2(15.,4.));
        float s=sin(uv.x*3.+clock*1.6-uv.y)*.5+.5;
        float crest=abs(noise(uv*4.+clock*.4)-noise(uv*6.-.32*clock));
        float caustic=exp(-crest*17.)*.32+veins*.14;
        float rim=pow(1.-max(dot(n,v),0.),3.);
        float light=.29+.70*max(0.,dot(n,sun));
        vec3 blue=vec3(.092,.24,.31), white=vec3(.78,.90,.87);
        vec3 color=vec3(.029,.088,.162);
        vec2 pattern=local.xz+vec2(.039*veins,.022*noise(uv*9.));
        float spots=fleck(pattern,11.,.39)+fleck(pattern,29.,.29)*.51;
        spots*=.42+.58*smoothstep(.21,.66,noise(uv*3.));
        if(st.z<1.5){
          float stripe=smoothstep(.58,.85,veins+.11*s);
          if(st.z>0.){
            float arch=exp(-90.*pow(abs(local.z-.59+.24*a*a),2.));
            float marking=arch*smoothstep(.30,.56,a)*(1.-smoothstep(.91,1.31,a));
            color=mix(color,blue,.22+.36*veins);
            color=mix(color,white,marking*.85);
            color+=spots*vec3(.41,.67,.73)*smoothstep(.025,.18,boundary);
            color+=stripe*.042;
          }else{
            float bib=1.-smoothstep(.35,.9,a-.07*sin(5.*local.z));
            color=mix(blue,white,.27+.69*bib);
            color*=1.-spots*bib*.63;
            for(int i=0;i<5;i++){
              float z=.46-.146*float(i)+.8*(a-.33)*(a-.33);
              float gill=1.-smoothstep(.006,.024,abs(local.z-z));
              color*=1.-.78*gill*smoothstep(.16,.23,a)*(1.-smoothstep(.44,.53,a));
            }
          }
          float trim=(1.-smoothstep(.0,.022,boundary))+.22*smoothstep(1.82,2.46,a);
          color+=vec3(.27,.77,.87)*trim;
          color+=vec3(.34,.71,.9)*pow(s,6.)*pulse*veins;
        }else if(st.z<2.5){
          color=mix(blue,white,.15+.45*sin(st.y*6.28+3.));
        }else if(st.z<3.5){
          color=mix(vec3(.01),vec3(.84,.66,.29),.58*smoothstep(.72,.794,local.z));
        }else if(st.z>5.5){color=vec3(.004);}
        vec3 lit=color*(light+caustic);
        lit+=vec3(.23,.72,.83)*rim*(.5+caustic);
        if(st.z<1.5)lit+=max(0.,spots)*(.22+.54*s*s+pulse*.68)*mix(vec3(.28,.86,1.),vec3(1.,.65,.22),pulse);
        lit+=pow(max(dot(n,normalize(sun+v)),0.),48.)*vec3(.31,.51,.56);
        lit=mix(lit,vec3(.011,.098,.14),smoothstep(4.,13.,-p.z));
        gl_FragColor=vec4(lit,1.);
      }`
  })
  model.add(new THREE.Mesh(geometry,mat))
  return {model,pose(t) {
    model.position.set(0,.075*sin(t*1.6-.9),0)
    model.rotation.set(.32+.16*sin(t*.78),.12*sin(.43*t),.13*cos(t*.65))
  }}
}
