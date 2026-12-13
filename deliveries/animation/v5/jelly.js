(() => {
  'use strict';
  const canvas = document.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true });
  const animal = new THREE.Scene();
  const sea = new THREE.Scene();
  const camera = new THREE.Camera();
  const phase = { value: 0 };
  const pixel = { value: 0 };
  const extent = { value: new THREE.Vector2() };
  const light = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter
  });

  const shared = `
    uniform float phase, pixel;
    const float tau = 6.28318530718;
    varying vec3 p, slope;
    varying vec2 st;
    varying float id;
    mat2 turn(float a) {
      float s = sin(a), c = cos(a);
      return mat2(c,s,-s,c);
    }
    float stroke(float t) {
      return 2.*t + .28*sin(t-.9);
    }
    float squeeze(float t) {
      float a = stroke(t);
      return pow(max(0.,.5-.5*cos(a + .43*(1.-cos(a)))), 1.25);
    }
    vec3 pose(vec3 q, float t) {
      float jet = stroke(t) - 3.9;
      q.xz = turn(.25 + .34*sin(t-.25))*q.xz;
      q.y -= .15;
      q.yz = turn(.51 + .14*cos(t+.4))*q.yz;
      q.xy = turn(.26*cos(t-.5) - .06*sin(jet) + .025*sin(3.*t))*q.xy;
      q.xy += vec2(.041*sin(t+.68), .618 + .098*cos(jet) + .027*sin(t+.5));
      return q;
    }

    // The contraction travels out to the lip, which continues curling after the crown releases.
    vec3 bell(float a, float v, float t) {
      float lobes = cos(8.*a + .33*sin(a*3.));
      float flex = .026*sin(2.*a+t) + .012*cos(5.*a-t);
      float muscle = squeeze(t - .21*v*v + .06*cos(a*3.)+flex);
      float curl = squeeze(t - .49 + .029*cos(4.*a));
      float margin = pow(v, 5.);
      float b = 1.49*v + .34*muscle*v + .33*curl*margin;
      float r = (.713-.163*muscle)*sin(b);
      r *= 1. + .63*flex*v*v + margin*(.026*lobes + .006*sin(16.*a) + .009*sin(3.*a+t));
      float h = (.335+.05*muscle)*(1.-cos(b));
      h += .64*flex*v*v + margin*(.018*lobes+.006*sin(24.*a + t)+.003*cos(48.*a));
      return vec3(r*cos(a), -h, r*sin(a));
    }
  `;

  const tissue = `
    float grain(vec2 cell) {
      vec3 h = fract(vec3(cell.xyx)*vec3(.1031,.1099,.0973));
      h += dot(h,h.yzx+33.33);
      return fract((h.x+h.y)*h.z);
    }
    float noise2(vec2 xy) {
      vec2 c = floor(xy);
      vec2 f = fract(xy);
      f *= f*(3.-2.*f);
      return mix(mix(grain(c),grain(c+vec2(1,0)),f.x),
                 mix(grain(c+vec2(0,1)),grain(c+1.),f.x),f.y);
    }
    float line(float d, float width, float scale) {
      float aa = pixel*scale;
      return (1.-smoothstep(width-aa*.55, width+aa*.55, abs(d)))*min(1., 2.*width/aa);
    }
    float facing() {
      return abs(slope.z)/max(length(slope),1.e-12);
    }
  `;

  // Surface tangents give stable highlights even on folds narrower than a screen pixel.
  const shaded = `
    vec3 point(float u,float v) {
      vec3 center = samplePoint(u,v);
      slope = cross(samplePoint(u+.0004,v)-center, samplePoint(u,v+.0004)-center);
      return center;
    }
  `;

  const finish = `
    void main() {
      st = uv;
      id = float(gl_InstanceID);
      p = point(uv.x,uv.y);
      gl_Position = vec4(p.xy/1.125, -p.z*.3, 1.);
    }
  `;

  // A sampled surface per instance. The mesh stays on the GPU, even while scrubbing.
  function surface(cols, rows, count, vertex, fragment) {
    const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1,cols,rows));
    geometry.instanceCount = count;
    const material = new THREE.ShaderMaterial({
      uniforms: { phase, pixel },
      vertexShader: shared + vertex + finish,
      fragmentShader: shared + tissue + fragment,
      side: THREE.DoubleSide, depthTest: false, depthWrite: false,
      transparent: true, blending: THREE.AdditiveBlending, forceSinglePass: true
    });
    const mesh = new THREE.Mesh(geometry,material);
    mesh.frustumCulled = false;
    mesh.renderOrder = animal.children.length;
    animal.add(mesh);
  }

  surface(384, 92, 1, `
    vec3 samplePoint(float u, float v) {
      return pose(bell(u*tau,v,phase),phase);
    }
  ` + shaded, `
    void main() {
      float v = st.y, a = st.x*tau;
      vec2 q = v*vec2(cos(a),sin(a));
      float folds = noise2(q*10. + .23*vec2(cos(phase),sin(phase)));
      float cells = noise2(q*39.);
      float dust = noise2(q*171.);
      float specks = smoothstep(.85,.98,dust) * smoothstep(.25,.7,cells);
      vec3 n = normalize(normalize(slope) + .09*(vec3(folds,cells,dust)-.5));
      float edge = pow(max(0.,1.-abs(n.z)),2.3);
      float key = max(0.,dot(n,normalize(vec3(-.64,.71,.3))));
      float glint = pow(key,12.);
      float scatter = .29+.5*folds+.24*cells+.25*dust;
      vec3 blue = mix(vec3(.047,.11,.36),vec3(.035,.52,.82),key);
      vec3 ice = mix(vec3(.23,.45,1.2),vec3(.49,1.25,1.34),key);
      vec3 body = blue*(.18+.245*v + .29*glint)*scatter;
      body += ice*edge*(1.12+.42*scatter) + vec3(.3,.52,.6)*glint*folds;
      body += ice*(specks*.79+.48*smoothstep(.81,.99,noise2(q*379.))*folds);

      // Alternate canals split as they approach the rim.
      float channel = st.x*16. + .195*folds+.038*cells + .006*dust;
      float d = fract(channel+.5)-.5;
      float spread = mod(floor(channel+.5),2.);
      float variation = noise2(vec2(floor(channel+.5),1.));
      float fork = .295+.122*variation;
      float v1 = smoothstep(fork,fork+.13,v)*spread;
      float v2 = smoothstep(fork+.16,fork+.3,v)*spread;
      float v3 = smoothstep(fork+.35,fork+.48,v)*spread;
      float branches = abs(d)-.264*v1;
      branches = abs(branches)-(.117+.045*folds)*v2;
      branches = abs(branches)-(.05+.025*cells)*v3;
      float spacing = 4.8/max(.35,v);
      float thread = line(branches,.009+.003*spread-.003*v2,spacing);
      float halo = line(branches,.043-.016*v2,spacing);
      float veins = (.64*thread+.135*halo)*smoothstep(.15,.32,v)*(1.-.27*v3);
      body += ice*veins*(.28+.53*scatter);

      float fluting = .5+.5*cos(216.*a + 12.*v + cells*1.4);
      float torus = smoothstep(.85,1.,v);
      body += ice*(.15+.38*fluting+.4*specks)*torus;
      body += vec3(.47,.76,1.04)*(line(v-.952,.003,2.2)+.38*line(v-.928,.002,2.2));
      body += vec3(.82,.32,.15)*torus*smoothstep(.95,1.,cos(8.*a+.25*sin(3.*a)))*(.3+cells);
      body += vec3(.47,.5,.69)*smoothstep(.977,.999,v);
      gl_FragColor = vec4(body, .67+.37*p.z);
    }
  `);

  surface(224, 56, 1, `
    vec3 samplePoint(float u, float v) {
      float a = tau*u;
      vec3 q = bell(a,v,phase);
      q.y -= (.106+.013*sin(a*8.)*v)*(1.-v*v);
      q.xz *= .879+.11*v*v+.016*sin(8.*a)*sin(3.14*v);
      return pose(q,phase);
    }
  ` + shaded, `
    void main() {
      float a = tau*st.x, v = st.y;
      vec2 q = v*vec2(cos(a),sin(a));
      float pearl = noise2(q*17.);
      float phaseShift = .06*pearl + .013*cos(a*13.+v*14.);
      float rib = abs(fract(st.x*16.+.5+phaseShift)-.5);
      float ridge = 1.-facing();
      vec3 blue = mix(vec3(.26,.44,.98),vec3(.22,.76,1.),st.y);
      float stripe = line(rib,.026,8.)*.23 + line(rib,.155,8.)*.07;
      vec3 c = blue*(.075+.23*pearl+stripe)*(.17+ridge*ridge*1.08);
      c += vec3(.68,.43,.66)*smoothstep(.78,.98,v)*(.13+.21*pearl);
      c += vec3(.17,.25,.34)*exp(-121.*(v-.42)*(v-.42))*(.13+.26*cos(8.*a)*cos(8.*a));
      c += vec3(.7,.54,.76)*(1.-smoothstep(.02,.18,v))*(.28+pearl+.22*cos(4.*a));
      gl_FragColor = vec4(c,.74+.33*p.z);
    }
  `);

  // Four gastric pouches and the folded horseshoes on their walls.
  surface(96, 28, 4, `
    vec3 point(float u, float v) {
      float press = squeeze(phase);
      float a = u*tau;
      float r = v*(1.+.04*sin(4.*a+id));
      vec3 q = vec3(.187+.171*r*cos(a),-.087-.051*(1.-v*v),.145*r*sin(a));
      q.xz *= 1.-.15*press;
      q.y -= dot(q.xz,q.xz)*(.4+.28*press);
      q.xz = turn(id*tau*.25)*q.xz;
      return pose(q,phase);
    }
  `, `
    void main() {
      float v = st.y;
      float folds = noise2(vec2(st.x*82.,v*5.));
      float rib = .5+.5*cos(st.x*43.*tau+4.*v+folds*4.);
      float border = smoothstep(.7,1.,v);
      vec3 c = mix(vec3(.22,.19,.52),vec3(.55,.43,.72),border);
      c += vec3(.83,.21,.12)*(.5+.5*cos(st.x*tau*13.+folds))*smoothstep(.26,1.,v);
      gl_FragColor = vec4(c,.28+.34*folds*border+.24*rib*border);
    }
  `);

  surface(184, 22, 4, `
    vec3 samplePoint(float u, float v) {
      float press = squeeze(phase);
      float a = (u-.5)*5.05;
      float b = v*tau;
      float r = .027*pow(max(0.,sin(u*3.14159)),.44);
      r *= 1.+.18*sin(26.*u+id)+.09*cos(11.*a+id)+.054*cos(167.*u+2.*b);
      float d = .133 + cos(b)*r+.006*sin(a*3.+id);
      vec3 q = vec3(.198 + d*cos(a), -.094 + r*sin(b)*.68, .785*d*sin(a));
      q.xz *= 1.-.15*press;
      q.y -= dot(q.xz,q.xz)*(.4+.28*press);
      q.xz = turn(id*tau*.25)*q.xz;
      return pose(q,phase);
    }
  ` + shaded, `
    void main() {
      float ridge = 1.-facing();
      float cell = noise2(st*vec2(137.,14.)+id);
      float stripe = noise2(st*vec2(52.,2.)+id);
      vec3 color = mix(vec3(1.02,.11,.14),vec3(1.57,.61,.36),cell);
      gl_FragColor = vec4(color*(.12+.64*stripe+1.65*ridge*ridge),.59);
    }
  `);

  // Two pleated lips share a central rib. Their bases move now and their tips follow the earlier stroke.
  surface(30, 536, 4, `
    vec3 samplePoint(float u, float v) {
      float t = phase - 1.18*v;
      float a = id*tau*.25;
      float side = 2.*u-1., w = abs(side);
      float flow = 4.3*v - stroke(t) + a;
      float radius = .019+.164*smoothstep(0.,.83,v)+.046*sin(flow)*v;
      float height = .103 + (1.077+.058*cos(3.8*id))*v + (.012+.063*v)*squeeze(t);
      float twist = a + .78*v + .51*sin(flow)*v+.09*sin(15.*v-2.*phase+a)*v;
      float size = (.23+.77*smoothstep(0.,.17,v))*(1.-.98*v*v*v*v*v);
      float width = size*(.099+.013*sin(14.*v+id)+.013*cos(flow));
      float fold = 73.*v + 1.8*sin(13.*v-id-phase) + 1.05*cos(24.*v+a) - phase + id;
      float lace = 178.*v + 2.2*cos(35.*v+side*3.-phase) - phase + 3.*a;
      float frill = 308.*v + 1.55*sin(66.*v+side+id) - 2.*phase + id;
      vec2 flap = vec2(.54*w,side)*width;
      flap.x += w*w*size*(.035*sin(fold+side)+.012*cos(lace)+.0045*sin(frill));
      flap.y += w*w*size*(.017*cos(fold-side)+.012*sin(lace)+.004*cos(frill));
      vec3 q = vec3(radius, -height, 0.);
      q.xz += turn(3.2*v + .87*cos(flow)+.51*sin(12.*v-phase+.5*id))*flap;
      q.y += w*w*size*(.023*cos(fold+side)+.01*sin(lace)+.003*sin(frill));
      q.x += .032*v*v*cos(14.*v + id - phase);
      q.xz = turn(twist)*q.xz;
      q.x += v*.09*sin(phase-6.*v)+.025*v*v*sin(3.*phase-13.*v+a);
      q.z += .079*v*v;
      return pose(q,t);
    }
  ` + shaded, `
    void main() {
      float w = abs(2.*st.x-1.), v = st.y;
      float rim = 1.-facing();
      float cells = noise2(st*vec2(17.,132.)+id*2.);
      float fold = noise2(st*vec2(5.,65.)+id*3.);
      float trim = smoothstep(.74,1.,w)*(.15+.39*cells)+.43*line(w-.965,.028,15.);
      float rib = .55*exp(-16.*w)+.34*line(w-.18,.024,15.);
      float threads = noise2(vec2(w*53.+fold,v*9.));
      vec3 c = mix(vec3(.22,.47,.83),vec3(.64,.38,.73),v);
      c *= .35+.72*fold+.36*cells;
      c *= .09+.32*rim*rim+.105*threads+rib;
      c += vec3(.89,.78,.84)*trim;
      gl_FragColor = vec4(c,(.23+1.12*smoothstep(.14,.78,v))*(1.16+.21*p.z));
    }
  `);

  surface(1296, 8, 1, `
    vec3 point(float u, float v) {
      float a = tau*u, b = tau*v;
      float r = .0038+.0022*cos(a*216.);
      r += .006*pow(max(0.,cos(8.*a+.33*sin(3.*a))),31.);
      vec3 q = bell(a,1.,phase) + r*vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b));
      return pose(q,phase);
    }
  `, `
    void main() {
      float a = tau*st.x;
      float node = smoothstep(.963,.999,cos(8.*a+.33*sin(3.*a)));
      vec3 c = mix(vec3(.28,.62,1.),vec3(1.16,.55,.44),node);
      gl_FragColor = vec4(c, (.51+.38*p.z)*(.83+.27*cos(a*216.)));
    }
  `);

  surface(1, 40, 216, `
    varying float fade;
    vec3 strand(float v) {
      float a = id*tau/216.+.004*cos(42.*id);
      float t = phase-.37*v;
      float len = .121+.03*cos(a*8.)+.053*sin(198.8*id)+.019*cos(7.*id);
      vec3 q = bell(a,1.,t);
      float x = .036*sin(phase+a*3.+v*5.) + .018*cos(id*34.)+.007*sin(v*8.+id-2.*phase);
      q.xz += v*turn(a)*vec2(.014+x, .011*sin(phase*2.+id+7.*v)+.018*sin(phase+3.*a));
      q.y -= len*v;
      return pose(q,t);
    }
    vec3 point(float u,float v) {
      vec3 pos = strand(v);
      vec2 dir = strand(v+.002).xy - pos.xy;
      float w = .0032*(1.-.72*v)+.003*exp(-164.*v*v);
      float span = w+1.9*pixel;
      fade = w/span;
      pos.xy += (u-.5)*span*normalize(vec2(dir.y,-dir.x));
      return pos;
    }
  `, `
    varying float fade;
    void main() {
      vec3 c = mix(vec3(.4,.78,.97),vec3(.65,.53,.82),st.y);
      float alpha = 1.-smoothstep(max(0.,2.*fade-1.),1.,abs(2.*st.x-1.));
      gl_FragColor = vec4(c,alpha*min(1.,2.*fade)*(.8+.52*p.z)*(1.-st.y*.91));
    }
  `);

  const water = new THREE.ShaderMaterial({
    uniforms: { light: {value: light.texture}, extent },
    vertexShader: `
      varying vec2 xy;
      uniform vec2 extent;
      void main() {
        xy = position.xy*extent;
        gl_Position = vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader: `
      varying vec2 xy;
      uniform sampler2D light;
      void main() {
        vec2 uv = .5 + xy/2.25;
        float lod = log2(float(textureSize(light,0).x));
        vec3 c = texture2D(light,uv).rgb;
        c += .3*textureLod(light,uv,lod-7.).rgb;
        c += .2*textureLod(light,uv,lod-4.).rgb;
        c += .12*textureLod(light,uv,lod-2.).rgb;
        vec2 up = xy-vec2(-.3,.68);
        vec3 sea = vec3(.002,.008,.027)+vec3(.004,.043,.068)*exp(-dot(up,up));
        sea += (fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))))-.5)*.005;
        gl_FragColor = vec4(sea + 1.-exp(-c),1.);
      }
    `
  });
  sea.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),water));

  const duration = 6;
  let start;
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seconds = 0;

  function draw() {
    phase.value = Math.PI * 2 * seconds / duration;
    renderer.setRenderTarget(light);
    renderer.render(animal,camera);
    renderer.setRenderTarget(null);
    renderer.render(sea,camera);
  }

  function resize() {
    const w = Math.max(1, Math.round(innerWidth * devicePixelRatio));
    const h = Math.max(1, Math.round(innerHeight * devicePixelRatio));
    const m = Math.min(w,h);
    renderer.setSize(w,h,false);
    extent.value.set(w/m,h/m);
    const n = Math.max(480,Math.min(3072,Math.round(m*1.5)));
    light.setSize(n,n);
    pixel.value = 2.25/n;
    draw();
  }

  function frame(now) {
    if (paused) return;
    start ??= now;
    seconds = (now - start) / 1000 % duration;
    draw();
    requestAnimationFrame(frame);
  }
  window.seek = time => {
    paused = true;
    seconds = ((time % duration) + duration) % duration;
    draw();
  };
  window.addEventListener('resize',resize);
  resize();
  if (!paused) requestAnimationFrame(frame);
})();
