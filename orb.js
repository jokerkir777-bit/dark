const fragment = `precision highp float;
varying vec2 uv;
uniform float time, bass;
float hash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float clouds(vec2 p){
 float s=0.,m=.5;
 for(int i=0;i<6;i++){s+=m*noise(p);p=mat2(1.63,-1.23,1.23,1.63)*p+13.2;m*=.51;}
 return s;
}
float triangle(vec2 p){
 p.y+=.054;
 return abs(max(-p.y-.0866,abs(p.x)*.866+p.y*.5-.0866));
}
void main(){
 vec2 p=uv*1.45;
 float t=time*.21;
 float a=atan(p.y,p.x);
 float k=sin(a*3.+t)*.024+cos(a*5.-t*1.55)*.018+sin(a*2.-t)*.035;
 float rad=.928+k*(1.+bass)+bass*.054+sin(t*2.)*.012;
 float d=length(p)-rad;
 float edge=abs(d);
 vec2 L=vec2(.735,.678);
 float light=dot(normalize(p+.00001),L);
 float glow=pow(max(0.,light),3.)+.35*pow(max(0.,-light),4.);
 vec3 ruby=vec3(1.,.026,.218);
 vec3 rose=vec3(1.,.32,.48);
 float dust=hash(uv*315.);
 float mist=clouds(p*3.+t*.18);
 vec3 c=ruby*(.24*exp(-edge*4.)+.36*exp(-edge*16.)+.42*exp(-edge*50.))*(.125+glow)*(.45+mist);
 c+=rose*(smoothstep(.992,1.,dust)*.77+pow(hash(floor(uv*280.)),230.)*.48)*(.13+glow)*exp(-edge*2.);
 if(d<.003){
  vec2 q=p/rad;
  float z=sqrt(max(0.,1.-dot(q,q)));
  vec3 n=normalize(vec3(q,z));
  vec2 st=q/(.48+z*.58);
  float w=clouds(st*2.6+t*.28);
  float f=clouds(st*3.4+vec2(w*2.8,w*1.7)-t*.14);
  float v=clouds(st*7.+f*4.+t*.2);
  float fil=clouds(st*19.+v*7.);
  float grit=noise(st*240.)*.28+hash(st*57.)*.72;
  float fog=.42*w+.3*f+.19*v+.09*fil;
  float nd=dot(n,normalize(vec3(L,-.25)));
  float sheen=pow(max(0.,nd+.06),3.);
  float fres=pow(1.-z,2.);
  float marble=smoothstep(.35,.8,fog)*.65+v*.18+fil*.17;
  float band=pow(1.-abs(2.*fil-1.),6.);
  vec3 body=vec3(.048,.019,.04)+vec3(.075,.019,.049)*marble;
  body+=ruby*(.065+2.25*sheen+.48*glow)*marble*marble;
  body+=rose*(.07*band+.08*grit+.035*dust)*(.23+2.*glow);
  body+=ruby*(.17+glow)*(.3+v)*exp(-edge*(5.+f*15.));
  body+=vec3(1.,.23,.37)*(.22+glow*1.4)*fres;
  body+=vec3(1.,.64,.58)*pow(max(0.,dot(n,normalize(vec3(.58,.8,.24)))),22.)*(.25+fil*.68);
  body+=rose*pow(max(0.,dot(n,normalize(vec3(-.84,-.48,.27)))),24.)*(.16+fil*.4);
  body+=vec3(.65,.39,.45)*pow(grit,17.)*(.35+glow);
  body+=ruby*pow(max(0.,sin(fog*30.+fil*2.)),7.)*.14*(1.-z+.3);
  vec2 m=p*1.01;
  float ring=abs(length(m+vec2(.417,0))-.146);
  float box=abs(max(abs(m.x),abs(m.y))-.133);
  float tri=triangle(m-vec2(.418,0));
  float s=min(ring,min(box,tri));
  float e=s-.015;
  body+=ruby*(.44*exp(-abs(e)*23.)+.19*exp(-abs(e)*6.))*(.78+.48*fil);
  body=mix(body,vec3(1.,.34,.49)+vec3(.3,.4,.32)*exp(-s*95.),1.-smoothstep(-.002,.002,e));
  body+=vec3(.045)*(dust-.5);
  c=mix(c,body,1.-smoothstep(-.003,.002,d));
 }
 c+=rose*(.12+glow)*exp(-edge*360.);
 gl_FragColor=vec4(c,1.)*(1.-smoothstep(1.12,1.45,length(p)));
}`;
export function setupOrb(readBass) {
  const canvas = document.querySelector('canvas'),
    freeze = document.querySelector('#freeze');
  const still = matchMedia('(prefers-reduced-motion: reduce), (max-width: 700px), (pointer:coarse)');
  let failed = false;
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
    gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    if (!gl) return;
    const program = gl.createProgram();
    function shader(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    shader(
      gl.VERTEX_SHADER,
      'attribute vec2 a; varying vec2 uv; void main(){uv=a;gl_Position=vec4(a,0.,1.);}',
    );
    shader(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const a = gl.getAttribLocation(program, 'a');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    clock = gl.getUniformLocation(program, 'time');
    level = gl.getUniformLocation(program, 'bass');
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 32) return;
    if (last && now - last > 95 && canvas.width > 420) {
      canvas.width = canvas.height = Math.round(canvas.width * 0.8);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    const dt = Math.min(0.09, (now - last) / 1000);
    last = now;
    t += dt;
    const target = readBass();
    beat += (target - beat) * (1 - Math.exp(-dt * (target > beat ? 11 : 3)));
    gl.uniform1f(clock, t);
    gl.uniform1f(level, beat);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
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
    canvas.hidden = freeze.hidden = !live;
    document.querySelector('img.art').hidden = live;
    if (live && visible && !paused && !document.hidden) frame = requestAnimationFrame(draw);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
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
