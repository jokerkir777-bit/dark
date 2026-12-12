// A single indexed mesh contains the liquid core and its orbiting satellites.
// The gradient of the radial displacement gives smooth normals even on small screens.
const vertex = `precision highp float;
attribute vec4 point;
uniform float time,bass;
uniform vec3 touch;
varying vec3 normal,local;
varying float core;
void wave(inout vec4 field,vec3 p,vec3 axis,float phase,float amount){
 float x=dot(p,axis)+phase;
 field+=amount*vec4(axis*cos(x),sin(x));
}
void main(){
 float t=time;
 vec3 p=point.xyz;
 float id=point.w;
 core=1.-step(.5,id);
 float pulse=touch.z;
 vec4 field=vec4(0.);
 wave(field,p,vec3(3.7,1.8,1.2),1.37*t,.052);
 wave(field,p,vec3(1.,-3.6,2.4),-1.6*t,.049);
 wave(field,p,vec3(3.,4.6,-2.),1.92*t,.034);
 wave(field,p,vec3(6.,-2.,3.4),-1.4*t,.022);
 wave(field,p,vec3(2.,6.1,4.),t*1.6,.017);
 wave(field,p,vec3(8.7,5.,-2.5),-t*1.9,.009);
 wave(field,p,vec3(2.,-3.,8.),t*4.,bass*.05+pulse*.04);
 field*=1.+bass*.82+pulse*.6;
 float r=.977+field.w+.072*bass;
 normal=normalize(p-(field.xyz-dot(p,field.xyz)*p)/r);
 vec3 pos=r*p;
 vec2 center=vec2(.048*sin(t*.92),.072*sin(t*1.39))+.095*touch.xy;
 local=p;
 if(id>.5){
   float a=id*2.4+t*(.16+.14*fract(17.79*id));
   float orbit=1.33+.14*sin(id*77.+.8*t)+.13*pulse;
   float z=sin(id*9.4+t*.6);
   float size=(.013+.09*pow(fract(id*.618),4.))*(1.+.26*z);
   pos=pos*size+vec3(orbit*vec2(cos(a),sin(a)*.78+.12*cos(a)),z*.65);
   center*=.4+z*.55;
 }
 pos.xy+=center;
 gl_Position=vec4(pos.xy/1.65,-pos.z*.6,1.);
}`;
const fragment = `precision highp float;
varying vec3 normal,local;
varying float core;
uniform float time,bass;
uniform vec3 touch;
float tube(float x,float w){return exp(-abs(x)*w);}
float shine(vec3 n,vec3 l,float k){return pow(max(0.,dot(n,normalize(l))),k);}
void main(){
 vec3 n=normalize(normal);
 vec3 p=normalize(local);
 float t=time;
 float z=max(0.,n.z);
 float f=1.-z;
 vec3 v=reflect(vec3(0.,0.,-1.),n);
 vec3 pink=vec3(1.,.026,.255);
 vec3 ice=vec3(.23,.48,1.);
 vec3 peach=vec3(1.,.38,.33);
 vec3 hot=vec3(1.,.83,.9);
 // A dark studio with ribbon lights reflected in the moving glass.
 float u=v.y+.23*v.x+.16*sin(4.*v.x+2.6*v.z+t*.75);
 float band=u-.54;
 float fine=.025*sin(29.*v.x+11.*v.z+t);
 float side=smoothstep(-.8,.6,v.x);
 vec3 color=vec3(.047,.012,.055)+vec3(.11,.006,.063)*(1.-p.y);
 color+=pink*(.48*tube(u+.68,5.)+.72*tube(u+.74,24.)+.4*tube(u+.78,100.))*(.25+side);
 color+=mix(pink,ice,side)*(.51*tube(band,5.)+.8*tube(band,47.)+.36*tube(band-.08,77.));
 color+=hot*tube(band+.015,105.)*(.2+.65*side);
 color+=pink*(.57*tube(v.x+.87,10.)+.95*tube(v.x+.84,48.));
 color+=ice*(.82*tube(v.x-.94,18.)+.31*tube(v.x-.87,94.));
 color+=peach*shine(v,vec3(-.6,.74,.1),15.)+hot*shine(v,vec3(-.6,.74,.1),76.)*1.6;
 color+=hot*shine(v,vec3(.96,.41,-.25),54.)*1.3;
 // Internal caustics and a colored grazing edge.
 float h=p.y+.33*sin(3.9*p.x+t+v.z)+v.x*.22+.09*sin(8.*p.y+t*.94);
 float caustic=tube(h+.37,6.)+tube(h+.43+fine,38.)+.55*tube(h+.32,62.);
 color+=pink*caustic*(.55+.45*sin(v.y*4.+t))*(.6+bass);
 color+=pink*(.22+.22*sin(h*12.+t)+.36*bass)*f;
 color+=mix(pink,ice,smoothstep(.15,.88,p.x+p.y*.46))*(1.9*f*f+.55*f);
 color+=hot*pow(f,6.);
 float vein=h*12.+u*2.+sin(15.*p.x-2.*t)*.28;
 color+=vec3(.6,.11,.29)*(.13+.12*sin(vein*6.))*tube(sin(vein),4.);
 color+=vec3(.9,.54,.79)*tube(band-.12-fine,140.)*.42;
 color+=vec3(.9,.38,.33)*tube(u+.84+fine,128.)*.37;
 color+=vec3(.05)*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
 if(core>.5){
   vec2 m=p.xy-vec2(.068*sin(.92*t),.046*cos(1.11*t))-.14*touch.xy;
   float a=.069*sin(.91*t)+touch.x*.14;
   m=mat2(cos(a),-sin(a),sin(a),cos(a))*m;
   m*=1.-.09*bass-.08*touch.z;
   float ring=abs(length(m+vec2(.436,0.))-.154);
   float box=abs(max(abs(m.x),abs(m.y))-.142);
   vec2 q=m-vec2(.453,-.05);
   float tri=abs(max(-q.y-.105,abs(q.x)*.866+q.y*.5-.105));
   float d=min(ring,min(box,tri));
   color*=.25+.75*smoothstep(.22,.91,length(m*vec2(.84,1.6)));
   color+=pink*(.84*tube(d,16.)+.75*tube(d,39.))*(1.+bass);
   color=mix(color,vec3(1.,.92,.91),1.-smoothstep(.013,.021,d));
 }
 gl_FragColor=vec4(color,1.);
}`;

function spheres(gl, program) {
  const points = [],
    indices = [];
  for (let id = 0; id <= 22; id++) {
    const rows = id ? 12 : 110,
      cols = rows * 2,
      base = points.length / 4;
    for (let j = 0; j <= rows; j++) {
      const y = (Math.PI * j) / rows;
      for (let i = 0; i <= cols; i++) {
        const x = (2 * Math.PI * i) / cols;
        points.push(Math.sin(y) * Math.cos(x), Math.cos(y), Math.sin(y) * Math.sin(x), id);
        if (i && j) {
          const k = base + j * (cols + 1) + i;
          indices.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
        }
      }
    }
  }
  const attr = gl.getAttribLocation(program, 'point');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.vertexAttribPointer(attr, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(attr);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  return indices.length;
}
export function setupOrb(readBass) {
  const canvas = document.querySelector('canvas'),
    freeze = document.querySelector('#freeze');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let failed = false,
    touch,
    count;
  const hero = document.querySelector('.hero');
  const mobile = matchMedia('(max-width: 700px)');
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, kick: 0 };
  function aim(event) {
    if (paused || still.matches || !event.isPrimary) return;
    if (!gl) return;
    const rect = canvas.getBoundingClientRect();
    const offset = mobile.matches
      ? 0
      : innerWidth <= 940
        ? innerWidth * 0.24
        : Math.min(innerWidth * 0.1955, 282);
    const clamp = (value) => Math.max(-1, Math.min(1, value));
    pointer.tx = clamp((3 * (event.clientX - rect.left - rect.width / 2 - offset)) / rect.height);
    pointer.ty = clamp(1.5 - (3 * (event.clientY - rect.top)) / rect.height);
  }
  hero.addEventListener('pointermove', aim);
  hero.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button,a,input') || paused || still.matches) return;
    aim(event);
    if (!gl) {
      // The WebGL fallback can still respond to a tap.
      const photo = hero.querySelector('img.art');
      photo.classList.add('pressed');
      return;
    }
    pointer.kick = 1;
  });
  const release = () => hero.querySelector('img.art').classList.remove('pressed');
  hero.addEventListener('pointerup', release);
  hero.addEventListener('pointercancel', release);
  hero.addEventListener('pointerleave', release);
  hero.addEventListener('pointerleave', () => {
    pointer.tx = pointer.ty = 0;
  });
  function resize() {
    canvas.width = canvas.height = mobile.matches ? 536 : 960;
    gl?.viewport(0, 0, canvas.width, canvas.height);
  }
  mobile.onchange = () => {
    if (!paused) resize();
  };
  let gl,
    clock,
    level,
    frame,
    last = 0,
    t = 0,
    beat = 0,
    paused = false,
    visible = false;
  function init() {
    gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) return;
    const program = gl.createProgram();
    function shader(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    shader(gl.VERTEX_SHADER, vertex);
    shader(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    resize();
    count = spheres(gl, program);
    touch = gl.getUniformLocation(program, 'touch');
    clock = gl.getUniformLocation(program, 'time');
    level = gl.getUniformLocation(program, 'bass');
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < (mobile.matches ? 32 : 15)) return;
    if (last && now - last > 95 && canvas.width > 730) {
      canvas.width = canvas.height = Math.round(canvas.width * 0.8);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    const dt = Math.min(0.09, (now - last) / 1000);
    last = now;
    t += dt * (1 + beat * 0.7 + pointer.kick);
    // Substeps keep the damping stable on slower GPUs.
    const steps = Math.ceil(dt * 120),
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      pointer.vx += ((pointer.tx - pointer.x) * 100 - pointer.vx * 10) * h;
      pointer.vy += ((pointer.ty - pointer.y) * 100 - pointer.vy * 10) * h;
      pointer.x += pointer.vx * h;
      pointer.y += pointer.vy * h;
    }
    pointer.kick *= Math.exp(-dt * 3);
    gl.uniform3f(touch, pointer.x, pointer.y, pointer.kick);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const target = readBass();
    beat += (target - beat) * (1 - Math.exp(-dt * (target > beat ? 11 : 3)));
    gl.uniform1f(clock, t);
    gl.uniform1f(level, beat);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!still.matches && !gl && !failed)
      try {
        init();
        failed = !gl;
      } catch (e) {
        console.warn(e);
        gl = null;
        failed = true;
      }
    const live = !!gl && !still.matches && !gl.isContextLost();
    canvas.hidden = !live;
    freeze.hidden = still.matches;
    hero.classList.toggle('fallback', !live);
    document.body.classList.toggle('paused', paused);
    document.querySelector('img.art').hidden = live;
    if (live && visible && !paused && !document.hidden) frame = requestAnimationFrame(draw);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    document.body.classList.toggle('offscreen', !visible);
    sync();
  }).observe(document.querySelector('.hero'));
  still.onchange = sync;
  document.addEventListener('visibilitychange', sync);
  canvas.onwebglcontextlost = (e) => {
    e.preventDefault();
    sync();
  };
  canvas.onwebglcontextrestored = () => {
    gl = null;
    sync();
  };
  freeze.onclick = () => {
    paused = !paused;
    freeze.setAttribute('aria-pressed', String(paused));
    freeze.querySelector('use').setAttribute('href', paused ? '#play' : '#pause');
    freeze.ariaLabel = freeze.title = paused ? 'Продолжить движение' : 'Остановить движение';
    sync();
  };
  sync();
}
