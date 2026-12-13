function buildJelly(canvas) {
  'use strict';
  const renderer = new THREE.WebGLRenderer({canvas, preserveDrawingBuffer:true});
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2*Math.atan(.2)), 1, .1, 10);
  camera.position.z = 5;
  const scene = new THREE.Scene();
  const animal = new THREE.Group();
  scene.add(animal);
  animal.scale.setScalar(1.032);
  const t = {value:0};
  const phase = {value:0};
  const resolution = {value:1};
  const TAU = Math.PI * 2;
  const math = `
    uniform float t, phase, resolution;
    centroid varying vec2 v;
    varying vec3 n, view;
    varying float id;
    const float pi = 3.14159265;
    const float tau = 6.28318531;
    float sq(float x) { return x*x; }
    vec2 dir(float x) { return vec2(cos(x),sin(x)); }
    float pulse(float lag) {
      float p = phase - lag;
      return pow(max(0., .5-.5*cos(p+.56*(1.-cos(p)))), 1.42);
    }
    vec3 bell(float a, float u, float lag) {
      u = max(u,.00001);
      float beat = pulse(lag+.79*u*u+.17*sin(2.*a+t)*u)*(.935+.065*cos(t-.83));
      float angle = u * (1.575+.52*beat);
      float r = (.695-.184*beat)*sin(angle);
      float rim = pow(u,6.);
      float lobes = cos(16.*a+.22*sin(8.*a));
      r *= 1.+u*(.011*sin(3.*a+t)+.014*cos(5.*a-2.*t)+.008*cos(8.*a));
      r += rim*(.009*lobes-.003*cos(32.*a)+.012*sin(4.*a-2.*t));
      float y = (.344+.103*beat)*cos(angle);
      y += .018*sin(3.*a+2.*t)*u*u + rim*(.013*lobes-.006*cos(32.*a)+.004*sin(48.*a));
      return vec3(r*cos(a),y,r*sin(a));
    }
  `;
  const tissue = `
    float hash(vec2 p) {
      vec3 q = fract(p.xyx*vec3(.1031,.11369,.13787));
      q += dot(q,q.yzx+19.19);
      return fract((q.x+q.y)*q.z);
    }
    float noise2(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x), f.y);
    }
    float marble(vec2 p) {
      return .58*noise2(p)+.28*noise2(p*2.43)+.14*noise2(p*5.6);
    }
    float line(float distance, float width) {
      float aa = max(.0001,.7*fwidth(distance));
      return (1.-smoothstep(max(0.,width-aa),width+aa,abs(distance))) * min(1.,width/aa);
    }
    const vec3 ice = vec3(.37,1.04,1.26);
    const vec3 orchid = vec3(.81,.28,1.);
    const vec3 peach = vec3(1.45,.44,.16);
  `;
  // Each sheet uses its own 3D surface, sampled at the requested time.
  function surface(count, nx, ny, point, shade) {
    const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1,nx,ny));
    geometry.instanceCount = count;
    const material = new THREE.ShaderMaterial({
      uniforms: {t,phase,resolution},
      transparent:true, depthTest:false, side:THREE.DoubleSide, forceSinglePass:true,
      blending:THREE.AdditiveBlending,
      vertexShader:math + point + `
        void main(){
          v = uv;
          id = float(gl_InstanceID);
          vec3 xyz = pos(uv.x,uv.y);
          vec3 du = pos(uv.x+.0004,uv.y)-xyz;
          vec3 dv = pos(uv.x,uv.y+.0004)-xyz;
          n = normalMatrix*normalize(cross(du,dv));
          view = -(modelViewMatrix*vec4(xyz,1.)).xyz;
          gl_Position = projectionMatrix*vec4(-view,1.);
        }`,
      fragmentShader:math + tissue + `
        void main() {
          vec3 N = normalize(n);
          float edge = max(0.,1.-abs(dot(N,normalize(view))));
          float light = dot(N,normalize(vec3(-.52,.79,.36)));
          float depth = clamp(.5+.75*(length(cameraPosition)-view.z),0.,1.);
          ${shade}
          gl_FragColor = vec4(max(color,vec3(0.)),1.);
        }`
    });
    const mesh = new THREE.Mesh(geometry,material);
    mesh.frustumCulled = false;
    animal.add(mesh);
  }

  // The radial canals fork twice between the stomach and the bell margin.
  surface(2, 480, 52, `
    vec3 pos(float x, float u) {
      vec3 p = bell(x*tau, u, 0.);
      p.xz *= 1.-.035*id;
      p.y -= id*(.097-.084*u*u);
      return p;
    }
  `,`
    float a = tau*v.x, u = v.y;
    vec2 q = dir(a)*u;
    float mist = marble(q*8.);
    vec2 grid = 179.*q+13.77*id+1.41*mist+vec2(.86*sin(33.*q.y),.78*sin(42.*q.x));
    vec2 key = floor(grid);
    float cells = noise2(grid);
    vec2 dust = fract(grid)-.5+.61*(vec2(hash(key),hash(key+17.))-.5);
    float spot = .013+.013*mist;
    float spread = spot+.058*dot(fwidth(grid),fwidth(grid));
    float motes = exp(-dot(dust,dust)/spread)*(spot/spread)*smoothstep(.51,.96,hash(key-9.));
    vec3 color;
    if (id < .5) {
      float zone = clamp(.46+.71*light+.92*(mist-.5),0.,1.);
      vec3 tint = mix(vec3(.41,.086,.8),vec3(.028,.76,.95),zone);
      float sheen = pow(edge,2.75)*(.33+.73*mist);
      float streak = pow(max(0.,dot(N,normalize(vec3(-.31,.61,.72)))),20.);
      float rim = pow(edge,12.)*(.41+1.28*zone);
      color = tint*(.016+.104*mist+.042*cells+sheen+.31*streak);
      float glint = abs(N.x+.44*N.y+.24*sin(t)+.15*(mist-.5));
      color += ice*(rim+.42*motes+.27*streak*mist+.74*sheen*exp(-18.*glint));
      color *= .84+.33*depth;
      color += tint*.06*sq(sin(59.*u+4.*mist))*smoothstep(.47,.93,u);
      color += ice*line(u-.996,.004)*(.35+.4*sq(cos(a*48.)));
      color += mix(orchid,ice,zone)*(.22+.095*cos(144.*a))*smoothstep(.91,1.,u);
      float bud = exp(-5.2*abs(sin(8.*a))-sq((u-.951)*53.));
      color += vec3(.88,.91,1.)*bud*(.65+.46*pulse(.73));
      color *= mix(1.,.4+depth,smoothstep(.7,.96,u));
    } else {
      float bend = .014*sin(17.*u+13.*a)+.021*sin(8.*u-9.*a)+.053*(mist-.5)+.003*sin(49.*u+23.*a);
      float d = mod(a+.392699+bend,.785398)-.392699;
      float fork1 = smoothstep(.254+.05*sin(3.*a),.5+.017*cos(5.*a),u);
      float fork2 = smoothstep(.47+.04*cos(5.*a),.78,u);
      float branch = abs(abs(d)-.172*fork1)-.093*fork2;
      float dist = min(abs(branch),.392699-abs(d))*u;
      float canal = line(dist,.0027)+.21*exp(-dist*93.);
      float ribs = sq(sin(131.*u+.29*sin(a*32.)+2.7*mist));
      float glow = .41+.52*mist+.14*cos(8.*a-6.*u);
      color = mix(orchid,ice,u)*glow*(.51*canal*smoothstep(.15,.26,u)+.025);
      color += ice*(.094*ribs+.38*motes+.062)*smoothstep(.62,.97,u);
      color += ice*line(u-.965,.005)*.71;
      color *= .27+depth;
      float chamber = u - (.236+.055*cos(4.*a-.48)+.028*mist);
      float network = pow(abs(sin(24.*a+7.*mist+u*28.)),6.);
      float stomach = (1.-smoothstep(-.054,.014,chamber))*(.056+.121*network+.072*mist);
      color += mix(peach,orchid,mist)*stomach + vec3(.38,.3,.18)*exp(-abs(chamber)*86.);
    }
  `);

  // Four folded horseshoes of reproductive tissue sit against the inner wall.
  surface(4,24,160,`
    vec3 pos(float x, float y) {
      float a = id*pi*.5+.12;
      float b = (y-.5)*5.03;
      float end = sin(pi*clamp(y,0.,1.));
      float d = (.004+.022*pow(max(0.,end),.65))*(1.+.11*sin(17.*b+id)+.13*sin(29.*b+.91*id)+.06*cos(51.*b));
      vec2 q = vec2(.164+.105*cos(b),.096*sin(b)*(1.+.17*cos(b)))+d*cos(tau*x)*dir(b);
      q *= 1.-.218*pulse(.44);
      float up = .255-.53*dot(q,q)+.85*d*sin(tau*x)+.093*pulse(.3)+.005*cos(13.*b+.36*id)+.003*sin(8.*b+id);
      return vec3(q.x*cos(a)-q.y*sin(a),up,q.x*sin(a)+q.y*cos(a));
    }
  `,`
    float folds = sin(v.y*121.+2.*v.x+id+3.*sin(v.y*53.));
    float seed = noise2(vec2(v.x*12.,v.y*59.));
    vec3 color = mix(peach,vec3(1.44,.035,.36),.55+.4*folds);
    color *= .17+.31*edge+.19*seed+.08*folds;
    color += vec3(1.,.67,.38)*pow(seed,5.)*.91;
  `);

  // Each oral arm is a twisting ribbon with two independently frilled edges.
  surface(4,24,512,`
    vec3 pos(float x, float y) {
      float a = id*.5*pi-.41;
      float k = pulse(.83+y*3.24);
      float b = a+.72*sin(4.*y-2.*t+a*.45)*y + .53*y;
      float r = .028+.114*smoothstep(.0,.42,y)+.041*y+.038*sin(5.*y-t+a)*y+.078*k*y;
      float fold = y*(74.+9.*sin(a))+2.25*sin(y*15.+a-t)+a+4.*x;
      float w = (x-.5)*(.159+.04*sin(7.*y+a-t))*pow(max(0.,sin(pi*(.13+.87*y))),.56);
      float twist = b+5.*y+1.4*sin(6.*y+t+a);
      float fringe = w*abs(2.*x-1.);
      vec2 q = dir(b)*r+w*dir(twist)+fringe*(.51*dir(fold)+.17*dir(2.02*fold)+.05*dir(3.19*fold));
      q.x += .099*y*sin(5.*y-2.*t)+.084*y*y*cos(t);
      float drag = .127*y*(pulse(1.18)-pulse(1.18+1.8*y));
      float h = .242+.075*pulse(.47)*(1.-y)-y*(1.086+.082*sin(a+3.)+.057*k)-drag;
      h += fringe*(.42*cos(fold)+.116*sin(2.3*fold));
      return vec3(q.x,h,q.y);
    }
  `,`
    float rim = clamp(abs(2.*v.x-1.),0.,1.);
    float grain = marble(vec2(16.*v.x,114.*v.y));
    float strands = sq(cos(21.*v.x+3.*grain));
    float lobe = smoothstep(.76,.985,rim);
    vec3 color = mix(ice,orchid,.54*v.y+.22*sin(12.*v.y+id));
    color *= (.023+.133*edge+.127*lobe+.055*strands+.123*pow(1.-rim,12.))*(.44+.91*grain);
    color += mix(ice,vec3(1.,.41,.23),v.y)*(.43*pow(rim,17.)+.17*pow(1.-rim,18.));
    color *= .43+.69*depth+1.21*v.y*v.y;
    color += vec3(.81,.93,1.)*smoothstep(.73,.94,grain)*.33;
  `);

  // A hair bends from the past position of its root. Its tip trails the
  // contraction, and its width in screen space survives the small dial.
  surface(192,1,60,`
    vec3 filament(float y) {
      float a = tau*(id+.17*sin(id*3.7)+.13*cos(id*.86))/192.;
      float k = pulse(.68+y*1.97);
      float gap = pow(.5+.5*cos(16.*a),6.);
      float r = y*(.021-.057*k+.051*cos(a*9.+y*3.+t))-.066*y*y*(1.-k);
      float l = .234+.033*cos(a*8.)+.048*sin(a*5.-1.)+.048*k+.032*cos(id*1.94)+.124*gap;
      float drift = y*(.049*sin(5.*y-2.*t+3.*a)+.012*sin(9.*y-t+id)+.043*cos(t-y));
      vec2 q = dir(a)*r + .028*y*dir(7.*y-2.*t+4.*a+sin(id));
      return bell(a,.995,.77*y)+vec3(q.x+drift,-y*l,q.y);
    }
    vec3 pos(float x,float y) {
      vec3 p = filament(y);
      vec3 side = cross(filament(y+.001)-p,transpose(normalMatrix)[2]);
      float width = max(.0031-.002*y,2.4/resolution);
      return p+(x-.5)*width*normalize(side);
    }
  `,`
    float width = .0031-.002*v.y;
    float strength = min(1.,width*resolution/2.4);
    strength *= mix(1.,.52+.75*sin(pi*v.x),smoothstep(680.,1780.,resolution));
    vec3 color = mix(ice,orchid,.33+.29*cos(id*.4));
    color *= strength*(.44+.87*depth)*(1.-v.y*v.y)*(.3+.13*cos(id*1.62)+.1*sq(cos(id*.2618)));
  `);

  // The bell and threads share one exposure. Lower mip levels scatter
  // bright light over the nearby water even at porthole size.
  const target = new THREE.WebGLRenderTarget(1,1,{
    type: renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType,
    samples:4, depthBuffer:false, generateMipmaps:true,
    minFilter:THREE.LinearMipmapLinearFilter
  });
  const display = new THREE.Scene();
  const flash={value:0},cinema={value:0};
  display.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms:{image:{value:target.texture}, t,flash,cinema,resolution},
    vertexShader:`
      varying vec2 p;
      void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}
    `,
    fragmentShader:`
      uniform sampler2D image;
      uniform float t,flash,cinema;
      uniform float resolution;
      varying vec2 p;
      // Cubic interpolation keeps the halo smooth at the coarsest mip.
      vec3 diffuse(vec2 uv, float radius) {
        float lod = round(log2(resolution*radius));
        vec2 side = vec2(textureSize(image,int(lod)));
        vec2 p = uv*side-.5;
        vec2 f = fract(p), g = 1.-f;
        vec2 w0 = g*g*g/6.;
        vec2 w3 = f*f*f/6.;
        vec2 left = w0 + (4.-6.*f*f+3.*f*f*f)/6.;
        vec2 a = (floor(p)+.5-w0/left)/side;
        vec2 b = (floor(p)+1.5+w3/(1.-left))/side;
        vec3 c0 = mix(textureLod(image,vec2(b.x,a.y),lod).rgb,textureLod(image,a,lod).rgb,left.x);
        vec3 c1 = mix(textureLod(image,b,lod).rgb,textureLod(image,vec2(a.x,b.y),lod).rgb,left.x);
        return mix(c1,c0,left.y);
      }
      void main(){
        vec2 q = p;
        vec2 uv = .5+.5*q;
        vec3 color = texture2D(image,uv).rgb;
        color += .131*diffuse(uv,.007)+.161*diffuse(uv,.027)+.195*diffuse(uv,.076);
        color = pow(1.-exp(-color*1.23),vec3(.82));
        vec3 sea = vec3(.002,.01,.026)+vec3(.002,.016,.029)*exp(-dot(q,q));
        float column=pow(abs(sin(q.x*7.+sin(t)*.3)),6.);
        sea+=vec3(.018,.112,.15)*(.7+.30*column)*exp(-length(q-vec2(.20,1.1))*1.55);
        color+=vec3(.8,.29,.16)*flash*exp(-abs(length(q)-1.35*(1.-flash))*17.);
        gl_FragColor=vec4(color*(1.+.48*flash)+sea*(1.-cinema),1.);
      }
    `
  })));

  function paint(seconds, yaw=0, pitch=0, pulse=0, options={}) {
    const {zoom=.83, shift=0, lift:offset=.04}=options
    const s=((seconds%6)+6)%6
    t.value = TAU*s/6;
    const a = t.value;
    phase.value = 3*a+.36*Math.sin(a)+.22*Math.sin(2*a-.3);
    const p = phase.value-1.21;
    const lift = (.5-.5*Math.cos(p+.35*(1-Math.cos(p))))**1.2;
    const tilt = .527+.128*Math.sin(a+.42)+.038*Math.sin(p);
    const roll = -.036+.346*Math.cos(a+2.25);
    animal.rotation.set(tilt+pitch, .38*Math.cos(a-.3)+yaw, roll, 'ZXY');
    animal.scale.setScalar(zoom*1.032*(1+.13*pulse));
    flash.value=pulse;
    cinema.value=options.zoom!==undefined?1:0;
    animal.position.set(shift+zoom*(.089*Math.sin(a-.28)-.163*lift*Math.sin(roll)),
                        offset+zoom*(.05+.15*lift+.014*Math.cos(a)),0);
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(display,camera);
  }
  function size(w,h) {
    const side = Math.min(w,h);
    renderer.setSize(w,h,false);
    camera.aspect = w/h;
    camera.fov = THREE.MathUtils.radToDeg(2*Math.atan(.2*h/side));
    camera.updateProjectionMatrix();
    resolution.value = side;
    target.setSize(w,h);
  }
  return {paint,size,renderer}
}
