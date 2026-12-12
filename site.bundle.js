(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // public/moments/lib.js
  var lib_exports = {};
  __export(lib_exports, {
    blocks: () => blocks,
    clamp: () => clamp,
    coarse: () => coarse,
    ease: () => ease,
    fontsReady: () => fontsReady,
    inCard: () => inCard,
    lerp: () => lerp,
    lines: () => lines,
    once: () => once,
    phone: () => phone,
    reduced: () => reduced,
    scrub: () => scrub,
    split: () => split,
    still: () => still,
    stillWhy: () => stillWhy
  });
  var rq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduced = () => !!(rq && rq.matches);
  var pq = typeof matchMedia === "function" ? [matchMedia("(max-width: 639px)"), matchMedia("(pointer: coarse) and (max-height: 499px) and (max-width: 959px)")] : [];
  var phone = () => pq.some((q) => q.matches);
  var still = () => reduced() || phone();
  var stillWhy = () => reduced() ? "reduced" : phone() ? "phone" : "";
  var inCard = (el) => !!(el && el.closest && el.closest(".card, .plan, .result, .knock, [data-card], .bento > *"));
  var coarse = () => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  var lerp = (a, b, t) => a + (b - a) * t;
  var ease = {
    out: (t) => 1 - Math.pow(1 - t, 3),
    quint: (t) => 1 - Math.pow(1 - t, 5),
    expo: (t) => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
    inOut: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    smooth: (a, b, x) => {
      const t = clamp((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    }
  };
  function scrub(el, fn, { mode = "hold", margin = "25% 0px" } = {}) {
    let on = true, raf = 0, last = -1;
    const tick = () => {
      raf = 0;
      if (!on) return;
      const r = el.getBoundingClientRect(), vh = innerHeight;
      let p = mode === "view" ? (vh - r.top) / (vh + r.height) : -r.top / Math.max(1, r.height - vh);
      p = clamp(p);
      if (p !== last) {
        last = p;
        fn(p, r);
      }
    };
    const req = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((es) => {
      on = es[es.length - 1].isIntersecting;
      removeEventListener("scroll", req);
      removeEventListener("resize", req);
      if (on) {
        addEventListener("scroll", req, { passive: true });
        addEventListener("resize", req);
        req();
      }
    }, { rootMargin: margin });
    io.observe(el);
    addEventListener("scroll", req, { passive: true });
    addEventListener("resize", req);
    req();
    return {
      update: () => {
        last = -1;
        req();
      },
      destroy() {
        io.disconnect();
        removeEventListener("scroll", req);
        removeEventListener("resize", req);
        if (raf) cancelAnimationFrame(raf);
      }
    };
  }
  function once(el, fn, { threshold = 0.35, margin = "0px", rescue = 3e3 } = {}) {
    let timer = 0, starve = 0, done = false;
    const go = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(starve);
      io.disconnect();
      fn();
    };
    const steps = [0];
    for (let t = 0.1; t < threshold - 1e-6; t += 0.1) steps.push(+t.toFixed(2));
    steps.push(threshold);
    const io = new IntersectionObserver((es) => {
      clearTimeout(starve);
      const e = es[es.length - 1];
      if (!e.isIntersecting) {
        clearTimeout(timer);
        timer = 0;
        return;
      }
      const vh = e.rootBounds ? e.rootBounds.height : innerHeight;
      if (e.intersectionRatio >= threshold || e.intersectionRect.height >= vh * threshold) return go();
      if (!timer) timer = setTimeout(go, rescue);
    }, { threshold: steps, rootMargin: margin });
    const wait = () => {
      starve = setTimeout(() => document.hidden ? wait() : go(), 1500);
    };
    wait();
    io.observe(el);
    return { destroy() {
      done = true;
      clearTimeout(timer);
      clearTimeout(starve);
      io.disconnect();
    } };
  }
  function split(el, unit = "words") {
    if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    const inners = [];
    const wrap = (text, cls) => {
      const s = document.createElement("span");
      s.className = cls;
      const i = document.createElement("span");
      i.className = "mo-i";
      i.textContent = text;
      s.append(i);
      inners.push(i);
      return s;
    };
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.append(" ");
              return;
            }
            if (unit === "chars") {
              const w = document.createElement("span");
              w.className = "mo-w";
              for (const ch of part) w.append(wrap(ch, "mo-c"));
              frag.append(w);
            } else frag.append(wrap(part, "mo-w"));
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains("mo-w")) {
          if (n.matches("a[href], button") && !n.getAttribute("aria-label") && n.textContent.trim()) n.setAttribute("aria-label", n.textContent.replace(/\s+/g, " ").trim());
          walk(n);
        }
      });
    };
    walk(el);
    el.querySelectorAll(".mo-w").forEach((w) => w.setAttribute("aria-hidden", "true"));
    return inners;
  }
  function lines(words) {
    const out = [];
    let top = null;
    for (const w of words) {
      const t = w.offsetTop;
      if (top === null || Math.abs(t - top) > 2) {
        out.push([]);
        top = t;
      }
      out[out.length - 1].push(w);
    }
    return out;
  }
  var fontsReady = (ms = 900) => Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, ms))]);
  var BLOCK = "h1,h2,h3,h4,h5,h6,p,li,dt,dd,blockquote,figcaption,label,a,button,img,picture,video,canvas,svg,table,figure,.frame,.dw,[data-moment-block]";
  function blocks(root, skip = []) {
    const list = [];
    const walk = (el) => {
      for (const c of el.children) {
        if (skip.includes(c) || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(c.tagName)) continue;
        const own = [...c.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (c.matches(BLOCK) || own) list.push({ el: c, was: c.style.opacity, l: 0, t: 0, r: 0, b: 0 });
        else walk(c);
      }
    };
    walk(root);
    const measure = () => {
      const rr = root.getBoundingClientRect();
      for (const b of list) {
        const r = b.el.getBoundingClientRect();
        b.l = r.left - rr.left;
        b.t = r.top - rr.top;
        b.r = r.right - rr.left;
        b.b = r.bottom - rr.top;
      }
    };
    measure();
    const set = (fn) => {
      for (const b of list) {
        const o = fn(b);
        b.el.style.opacity = o >= 0.999 ? b.was : o <= 0 ? "0" : o.toFixed(3);
      }
    };
    const release = () => {
      for (const b of list) b.el.style.opacity = b.was;
    };
    return { list, measure, set, release };
  }

  // public/moments/word-highlight/moment.js
  var moment_exports = {};
  __export(moment_exports, {
    default: () => moment_default,
    phone: () => phone2
  });
  var phone2 = true;
  function moment_default(root, opts, lib) {
    const text = root.matches("p, h2, h3, blockquote") ? root : root.querySelector(".mo-wh__text") || [...root.querySelectorAll("p, h2, h3, blockquote")].find((p) => !p.matches(".t-label, .t-small, .muted"));
    if (!text) return {};
    root.classList.add("mo-wh");
    const words = lib.split(text, "words").map((i) => i.parentElement);
    if (lib.reduced()) {
      words.forEach((w) => w.classList.add("is-on"));
      root.classList.add("is-done");
      return {};
    }
    const from = opts.from ?? 0.85, to = opts.to ?? 0.45;
    let n = -1;
    const s = lib.scrub(text, (p, r) => {
      const vh = innerHeight, start2 = vh * from, end = vh * to;
      const t = lib.clamp((start2 - r.top) / Math.max(1, start2 - end + r.height));
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const k = atEnd ? words.length : Math.round(t * words.length);
      if (k === n) return;
      n = k;
      words.forEach((w, i) => w.classList.toggle("is-on", i < k));
    }, { mode: "view" });
    return { destroy: s.destroy };
  }

  // public/moments/moments.js
  var modules = { "word-highlight": moment_exports };
  var BASE = new URL("public/moments/", document.baseURI);
  var html = document.documentElement;
  var linked = /* @__PURE__ */ new Map();
  function css(href) {
    if (!linked.has(href)) {
      const done = [...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === href);
      linked.set(href, done ? Promise.resolve() : new Promise((res) => {
        const l = document.createElement("link");
        l.rel = "stylesheet";
        l.href = href;
        l.onload = l.onerror = () => res();
        document.head.appendChild(l);
      }));
    }
    return linked.get(href);
  }
  function mount(el) {
    if (el.__momentP) return el.__momentP;
    const id = el.dataset.moment;
    if (!id) return Promise.resolve(null);
    el.__momentP = (async () => {
      let opts = {};
      try {
        opts = JSON.parse(el.dataset.momentOpts || "{}");
      } catch {
        console.warn(`moments: bad data-moment-opts on ${id}`);
      }
      const card = inCard(el);
      const [, mod] = await Promise.all([css(new URL(`${id}/moment.css`, BASE).href), Promise.resolve(modules[id])]);
      const onPhone = mod.phone === true;
      const why = onPhone ? reduced() ? "reduced" : "" : stillWhy();
      if (card) {
        el.dataset.momentStill = "card";
        html.dataset.momentsCard = [html.dataset.momentsCard, id].filter(Boolean).join(" ");
        console.warn(`moments: ${id} sits in a card; it stays still`);
      } else if (why) el.dataset.momentStill = why;
      const mlib = { ...lib_exports, reduced: () => card || (onPhone ? reduced() : still()) };
      const api = mod.default(el, opts, mlib) || {};
      el.__moment = api;
      el.dataset.momentMounted = "1";
      return api;
    })();
    return el.__momentP;
  }
  var docP = null;
  var resolveReady;
  var ready = new Promise((r) => {
    resolveReady = r;
  });
  function mountAll(root = document) {
    if (root === document && docP) return docP;
    const p = (async () => {
      html.classList.add("mo-js");
      const els = [...root.querySelectorAll("[data-moment]")].filter((el) => !el.parentElement?.closest("[data-moment]"));
      const ids = els.map((el) => el.dataset.moment);
      const repeat = ids.filter((id, i) => ids.indexOf(id) !== i);
      if (repeat.length) {
        html.dataset.momentsRepeat = [...new Set(repeat)].join(" ");
        console.warn(`moments: an id twice on one page: ${repeat.join(", ")}`);
      }
      if (ids.length > 2) {
        html.dataset.momentsOver = String(ids.length);
        console.warn(`moments: ${ids.length} moments on one page (one or two)`);
      }
      await Promise.all(els.map((el) => mount(el).catch((e) => {
        if (!el.dataset.momentFailed) console.warn(`moments: ${el.dataset.moment} failed: ${e.message}`);
        el.dataset.momentFailed = e.message;
        el.classList.add("mo-safe");
        el.classList.remove("is-live");
        el.classList.add("is-done");
      })));
      if (root === document) html.dataset.momentsReady = String(els.length);
      return els;
    })();
    if (root === document) {
      docP = p;
      p.then(resolveReady, () => resolveReady([]));
    }
    return p;
  }
  html.classList.add("mo-js");
  setTimeout(() => html.classList.add("mo-safe"), 2500);
  var start = () => {
    if (!window.__momentsManual) mountAll(document);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();

  // orb.js
  var fragment = `precision highp float;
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
  function setupOrb(readBass) {
    const canvas = document.querySelector("canvas"), freeze = document.querySelector("#freeze");
    const still2 = matchMedia("(prefers-reduced-motion: reduce), (max-width: 700px), (pointer:coarse)");
    let failed = false;
    let gl, clock, level, frame, last = 0, t = 0, beat = 0, paused = false, visible = false;
    function init() {
      gl = canvas.getContext("webgl", { alpha: true, antialias: false });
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
        "attribute vec2 a; varying vec2 uv; void main(){uv=a;gl_Position=vec4(a,0.,1.);}"
      );
      shader(gl.FRAGMENT_SHADER, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const a = gl.getAttribLocation(program, "a");
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      clock = gl.getUniformLocation(program, "time");
      level = gl.getUniformLocation(program, "bass");
    }
    function draw(now) {
      frame = requestAnimationFrame(draw);
      if (now - last < 32) return;
      if (last && now - last > 95 && canvas.width > 420) {
        canvas.width = canvas.height = Math.round(canvas.width * 0.8);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      const dt = Math.min(0.09, (now - last) / 1e3);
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
      if (!still2.matches && !gl && !failed)
        try {
          init();
          failed = !gl;
        } catch (e) {
          console.warn(e);
          gl = null;
          failed = true;
        }
      const live = !!gl && !still2.matches && !gl.isContextLost();
      canvas.hidden = freeze.hidden = !live;
      document.querySelector("img.art").hidden = live;
      if (live && visible && !paused && !document.hidden) frame = requestAnimationFrame(draw);
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(document.querySelector(".hero"));
    still2.onchange = sync;
    document.addEventListener("visibilitychange", sync);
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
      freeze.setAttribute("aria-pressed", String(paused));
      freeze.querySelector("use").setAttribute("href", paused ? "#play" : "#pause");
      freeze.ariaLabel = freeze.title = paused ? "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u0435" : "\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u0435";
      sync();
    };
    sync();
  }

  // feed.js
  var $ = (selector) => document.querySelector(selector);
  var key = "dark-game:posts:v1";
  var types = ["\u0421\u043D\u0438\u043A-\u043F\u0438\u043A", "\u041D\u043E\u0432\u043E\u0441\u0442\u044C", "\u041E\u0431\u044A\u044F\u0432\u043B\u0435\u043D\u0438\u0435"];
  var dialog = $("#editor");
  var form = $("#publish");
  var status = $("#storage");
  var preview = $("#preview");
  var banner = "public/media/banner.png";
  function validate(list) {
    if (!Array.isArray(list)) throw Error("\u041D\u0443\u0436\u0435\u043D \u043C\u0430\u0441\u0441\u0438\u0432 \u0437\u0430\u043F\u0438\u0441\u0435\u0439.");
    return list.map(({ type, author, title, text, date, image, demo }) => {
      if (!types.includes(type) || ![author, title, text].every((v) => typeof v === "string" && v.trim()) || author.length > 40 || title.length > 100 || text.length > 3e3)
        throw Error("\u041F\u0440\u043E\u0432\u0435\u0440\u044C \u0442\u0438\u043F, \u0430\u0432\u0442\u043E\u0440\u0430, \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u0438 \u0442\u0435\u043A\u0441\u0442 \u043A\u0430\u0436\u0434\u043E\u0439 \u0437\u0430\u043F\u0438\u0441\u0438.");
      if (!(date === null && demo === true) && !(typeof date === "string" && /^\d{4}-\d\d-\d\dT/.test(date) && Number.isFinite(Date.parse(date))))
        throw Error("\u0414\u0430\u0442\u0430 \u0434\u043E\u043B\u0436\u043D\u0430 \u0431\u044B\u0442\u044C \u0432 \u0444\u043E\u0440\u043C\u0430\u0442\u0435 ISO.");
      if (image && image !== banner && !(typeof image === "string" && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(image)))
        throw Error("\u041D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F.");
      return { type, author, title, text, date, image: image || void 0, demo: demo === true };
    });
  }
  async function compress(file) {
    if (!["image/jpeg", "image/webp", "image/png"].includes(file.type) || file.size > 20 * 1024 * 1024)
      throw Error("\u0412\u044B\u0431\u0435\u0440\u0438 PNG, JPEG \u0438\u043B\u0438 WebP \u0434\u043E 20 \u041C\u0411.");
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/webp", 0.77);
  }
  async function setupFeed(notify2) {
    let posts = [], initial, removed, photo, upload = 0;
    function message(text) {
      if (dialog.open) status.textContent = text;
      else notify2(text);
    }
    function usage() {
      const size = JSON.stringify(posts).length;
      status.textContent = size > 2e6 ? "\u041F\u0430\u043C\u044F\u0442\u044C \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0430 \u0431\u043B\u0438\u0437\u043A\u0430 \u043A \u0437\u0430\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044E. \u042D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0439 \u043B\u0435\u043D\u0442\u0443 \u0438 \u0443\u0434\u0430\u043B\u0438 \u0441\u0442\u0430\u0440\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438." : "";
    }
    const narrow = matchMedia("(max-width:940px)");
    let page = 0;
    function choosePage(number) {
      const limit = narrow.matches ? 1 : 3;
      const pages = Math.ceil(posts.length / limit);
      page = Math.max(0, Math.min(number, pages - 1));
      $("#pager").hidden = pages <= 1;
      $("#prev").disabled = !page;
      $("#next").disabled = page >= pages - 1;
      $("#pager span").textContent = page + 1 + " / " + pages;
      Array.from($("#posts").children).forEach((item, i) => item.hidden = Math.floor(i / limit) !== page);
    }
    narrow.onchange = () => choosePage(0);
    $("#prev").onclick = () => choosePage(page - 1);
    $("#next").onclick = () => choosePage(page + 1);
    function render() {
      const list = $("#posts");
      list.replaceChildren();
      if (!posts.length) list.textContent = "\u041F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0439 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442.";
      posts.forEach((post, index) => {
        const card = document.createElement("article");
        card.className = post.text.length > 150 || post.title.length > 36 || post.author.length > 18 ? "card long" : "card";
        card.innerHTML = '<span class="tag"></span><button class="delete"><svg><use href="#bin"/></svg></button><div class="meta"></div><h3></h3><p></p>';
        const [tag, del, meta, title, body] = card.children;
        tag.textContent = post.type + (post.demo ? " \xB7 \u0414\u0435\u043C\u043E" : "");
        meta.textContent = post.author + " \xB7 " + (post.date ? new Date(post.date).toLocaleDateString("ru-RU") : "\u0411\u0435\u0437 \u0434\u0430\u0442\u044B");
        title.textContent = post.title;
        body.textContent = post.text;
        if (post.image) {
          const img = new Image();
          img.loading = "lazy";
          img.src = post.image;
          img.alt = post.image === banner ? "\u0410\u0440\u0435\u043D\u0430 DARK GAME \u043D\u0430 \u0437\u0430\u043A\u0430\u0442\u0435" : post.title;
          card.append(img);
        }
        del.ariaLabel = "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C \xAB" + post.title + "\xBB";
        del.onclick = () => save(
          posts.filter((_, i) => i !== index),
          { post, index }
        );
        list.append(card);
      });
      choosePage(removed ? page : 0);
      $("#undo").hidden = !removed;
      $("#reset").disabled = !initial;
      usage();
    }
    function save(next, undo = null) {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        message("\u0417\u0430\u043F\u0438\u0441\u044C \u043D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430. \u041F\u0440\u043E\u0432\u0435\u0440\u044C \u0434\u043E\u0441\u0442\u0443\u043F \u043A \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0443 \u0438 \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u043E\u0435 \u043C\u0435\u0441\u0442\u043E \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435.");
        return false;
      }
      posts = next;
      removed = undo;
      render();
      if (status.textContent && !dialog.open) notify2(status.textContent);
      return true;
    }
    try {
      if (location.protocol === "file:") {
        initial = validate(window.DARK_GAME_LOCAL.posts);
      } else {
        const result = await fetch("posts.json", { cache: "no-cache" });
        if (!result.ok) throw Error();
        initial = validate(await result.json());
      }
      posts = initial;
    } catch {
      notify2("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C posts.json. \u041E\u0442\u043A\u0440\u043E\u0439 \u0441\u0430\u0439\u0442 \u0447\u0435\u0440\u0435\u0437 HTTP \u0438 \u043F\u0440\u043E\u0432\u0435\u0440\u044C \u0444\u0430\u0439\u043B.");
    }
    try {
      const local = localStorage.getItem(key);
      if (local !== null) posts = validate(JSON.parse(local));
    } catch {
      notify2("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u0443\u044E \u043B\u0435\u043D\u0442\u0443.");
    }
    render();
    $("#developer").onclick = () => {
      usage();
      dialog.showModal();
    };
    $("#undo").onclick = () => {
      const next = posts.slice();
      next.splice(removed.index, 0, removed.post);
      save(next);
    };
    $("#reset").onclick = () => {
      if (!initial || !confirm("\u0417\u0430\u043C\u0435\u043D\u0438\u0442\u044C \u043C\u0435\u0441\u0442\u043D\u044B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438 \u0437\u0430\u043F\u0438\u0441\u044F\u043C\u0438 \u0438\u0437 posts.json?")) return;
      try {
        localStorage.removeItem(key);
      } catch {
        notify2("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u0443\u044E \u043B\u0435\u043D\u0442\u0443.");
        return;
      }
      posts = initial;
      removed = null;
      render();
    };
    $("#photo").onchange = async (e) => {
      const id = ++upload, file = e.target.files[0];
      photo = void 0;
      preview.hidden = true;
      usage();
      const submit = form.querySelector("button");
      submit.disabled = !!file;
      if (!file) return;
      try {
        const data = await compress(file);
        if (id !== upload) return;
        preview.src = photo = data;
        preview.hidden = false;
        if (data.length + JSON.stringify(posts).length > 2e6)
          status.textContent = "\u041C\u0430\u043B\u043E \u043C\u0435\u0441\u0442\u0430. \u041F\u0435\u0440\u0435\u0434 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0435\u0439 \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0439 \u043B\u0435\u043D\u0442\u0443.";
      } catch (err) {
        if (id === upload) {
          e.target.value = "";
          status.textContent = "\u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043D\u0435 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043D\u0430. " + err.message;
        }
      } finally {
        if (id === upload) submit.disabled = false;
      }
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      const fields = Object.fromEntries(new FormData(form));
      for (const name in fields) fields[name] = fields[name].trim();
      if (!fields.author || !fields.title || !fields.text) {
        status.textContent = "\u0417\u0430\u043F\u043E\u043B\u043D\u0438 \u0432\u0441\u0435 \u0442\u0435\u043A\u0441\u0442\u043E\u0432\u044B\u0435 \u043F\u043E\u043B\u044F.";
        return;
      }
      if (!save([{ ...fields, date: (/* @__PURE__ */ new Date()).toISOString(), image: photo }, ...posts])) return;
      form.reset();
      preview.hidden = true;
      photo = void 0;
      dialog.close();
      $("#posts").scrollTop = 0;
      location.hash = "feed";
      $("#feed").scrollIntoView();
      notify2(status.textContent || "\u0417\u0430\u043F\u0438\u0441\u044C \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u0430 \u0432 \u044D\u0442\u043E\u043C \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435");
    };
    $("#export").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(posts, null, 2)], { type: "application/json" }));
      a.download = "posts.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
    };
    $("#import").onclick = () => $("#source").click();
    $("#source").onchange = async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      try {
        if (file.size > 8 * 1024 * 1024) throw Error("\u0424\u0430\u0439\u043B \u0431\u043E\u043B\u044C\u0448\u0435 8 \u041C\u0411.");
        const next = validate(JSON.parse(await file.text()));
        if (confirm("\u0417\u0430\u043C\u0435\u043D\u0438\u0442\u044C \u043B\u0435\u043D\u0442\u0443 \u0437\u0430\u043F\u0438\u0441\u044F\u043C\u0438 \u0438\u0437 \u0444\u0430\u0439\u043B\u0430 (" + next.length + ")?") && save(next))
          status.textContent = "\u041B\u0435\u043D\u0442\u0430 \u0438\u043C\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u0430. " + status.textContent;
      } catch (err) {
        status.textContent = "\u0418\u043C\u043F\u043E\u0440\u0442 \u043E\u0442\u043C\u0435\u043D\u0451\u043D. " + err.message;
      }
    };
  }

  // app.js
  var $2 = (selector) => document.querySelector(selector);
  var track = $2("#track");
  var sound = $2("#sound");
  var toggle = $2("#toggle");
  var seek = $2("#seek");
  if (location.protocol === "file:" && window.DARK_GAME_LOCAL) {
    track.src = window.DARK_GAME_LOCAL.audio;
  }
  var context;
  var analyser;
  var bins;
  var toastTimer;
  function notify(message) {
    const box = $2("#notice");
    box.textContent = message;
    box.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove("show"), 3500);
  }
  function connect() {
    if (!window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.65;
      bins = new Uint8Array(analyser.frequencyBinCount);
      context.createMediaElementSource(track).connect(analyser).connect(context.destination);
    }
    if (context.state === "suspended") context.resume();
  }
  function bass() {
    if (!analyser || track.paused || track.ended) return 0;
    analyser.getByteFrequencyData(bins);
    const end = Math.ceil(155 * analyser.fftSize / context.sampleRate);
    let total = 0;
    for (let i = 1; i < end; i++) total += bins[i];
    return Math.pow(total / ((end - 1) * 255), 2);
  }
  setupOrb(bass);
  function chime() {
    if (track.paused || !context) return;
    const tone = context.createOscillator(), gain = context.createGain(), now = context.currentTime;
    tone.frequency.value = 587;
    tone.frequency.setValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.42);
    tone.connect(gain).connect(context.destination);
    tone.start();
    tone.stop(now + 0.43);
  }
  var formatTime = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  var bars = [
    8,
    9,
    8,
    9,
    16,
    16,
    20,
    19,
    22,
    19,
    23,
    18,
    21,
    22,
    20,
    20,
    20,
    22,
    21,
    22,
    21,
    22,
    23,
    26,
    28,
    25,
    19,
    25,
    24,
    24,
    23,
    27,
    24,
    26,
    24,
    21,
    26,
    25,
    20,
    20,
    21,
    20,
    25,
    25,
    22,
    19,
    22,
    21,
    22,
    22,
    24,
    22,
    24,
    4
  ].map((height) => {
    const bar = document.createElement("i");
    bar.style.height = height + "px";
    $2(".wave div").append(bar);
    return bar;
  });
  function progress() {
    const duration = track.duration || 65.25;
    seek.max = duration;
    seek.value = track.currentTime;
    $2("#current").textContent = formatTime(track.currentTime);
    $2("#duration").textContent = formatTime(duration);
    bars.forEach((bar, i) => bar.classList.toggle("on", i / bars.length < track.currentTime / duration));
  }
  function playerState() {
    const playing = !track.paused && !track.ended;
    sound.ariaPressed = toggle.ariaPressed = String(playing);
    $2("#sound span").textContent = playing ? "\u041F\u0430\u0443\u0437\u0430" : track.ended ? "\u0421\u044B\u0433\u0440\u0430\u0442\u044C \u0441\u043D\u043E\u0432\u0430" : track.currentTime ? "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C" : "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A";
    toggle.ariaLabel = playing ? "\u041F\u0430\u0443\u0437\u0430" : "\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 \u0442\u0440\u0435\u043A";
    $2("#toggle use").setAttribute("href", playing ? "#pause" : "#play");
    progress();
  }
  async function play() {
    connect();
    try {
      await track.play();
    } catch (e) {
      if (e.name !== "AbortError") notify("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u044C \u0442\u0440\u0435\u043A. \u041F\u0440\u043E\u0432\u0435\u0440\u044C \u0434\u043E\u0441\u0442\u0443\u043F \u043A MP3.");
    }
  }
  seek.oninput = () => {
    track.currentTime = +seek.value;
    progress();
  };
  track.ontimeupdate = track.onloadedmetadata = progress;
  track.onpause = track.onended = playerState;
  track.onplaying = () => {
    connect();
    playerState();
  };
  track.onerror = () => notify("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C intro.mp3");
  toggle.onclick = sound.onclick = () => track.paused ? play() : track.pause();
  $2("#restart").onclick = () => {
    track.currentTime = 0;
    play();
  };
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) track.play().catch(() => playerState());
  var logo = $2(".logo");
  var menu = $2("#menu");
  var links = $2("#links");
  var clicks = 0;
  var expire;
  logo.onclick = () => {
    clearTimeout(expire);
    expire = setTimeout(() => clicks = 0, 1800);
    if (++clicks === 3) {
      clicks = 0;
      chime();
      $2("#dossier").showModal();
    }
  };
  function menuState(open) {
    menu.ariaExpanded = String(open);
    menu.ariaLabel = open ? "\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043C\u0435\u043D\u044E" : "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043C\u0435\u043D\u044E";
    links.classList.toggle("open", open);
  }
  menu.onclick = () => menuState(!links.classList.contains("open"));
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) menuState(false);
  });
  document.addEventListener("pointerdown", () => document.documentElement.classList.remove("keyboard"));
  document.addEventListener("keydown", (e) => {
    document.documentElement.classList.add("keyboard");
    if (e.key === "Escape" && links.classList.contains("open")) {
      menuState(false);
      menu.focus();
    }
    if (e.code === "KeyD" && e.shiftKey && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !$2("dialog[open]")) {
      e.preventDefault();
      $2("#developer").click();
    }
  });
  for (const dialog2 of document.querySelectorAll("dialog")) {
    dialog2.querySelector(".close").onclick = () => dialog2.close();
    dialog2.onclick = (e) => {
      const r = dialog2.getBoundingClientRect();
      if (e.target === dialog2 && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom))
        dialog2.close();
    };
  }
  $2(".filters").onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    for (const option of $2(".filters").children) option.setAttribute("aria-pressed", String(btn === option));
    for (const item of $2(".timeline").children)
      item.hidden = btn.textContent !== "\u0412\u0441\u0435" && btn.textContent !== item.firstElementChild.textContent;
  };
  var faq = [
    ["\u041A\u0430\u043A \u043F\u043E\u043F\u0430\u0441\u0442\u044C \u0432 DARK GAME?", "\u0421\u0441\u044B\u043B\u043A\u0438 \u043D\u0430 \u0438\u0433\u0440\u0443 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442. \u041F\u043E\u0441\u043B\u0435 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438 \u0438\u0449\u0438 \u0435\u0451 \u0432\u043D\u0438\u0437\u0443 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B."],
    [
      "\u0427\u0442\u043E \u043D\u0443\u0436\u043D\u043E \u0441\u0434\u0435\u043B\u0430\u0442\u044C, \u0447\u0442\u043E\u0431\u044B \u043F\u0440\u043E\u0439\u0442\u0438 \u0440\u0430\u0443\u043D\u0434?",
      "\u041F\u0440\u043E\u0447\u0438\u0442\u0430\u0439 \u0443\u0441\u043B\u043E\u0432\u0438\u0435 \u043F\u0435\u0440\u0435\u0434 \u0441\u0442\u0430\u0440\u0442\u043E\u043C. \u041F\u0440\u0438\u043C\u0435\u0440\u044B \u0435\u0441\u0442\u044C \u0432 \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \xAB\u0418\u0441\u043F\u044B\u0442\u0430\u043D\u0438\u044F\xBB."
    ],
    ["\u041D\u0430 \u043A\u0430\u043A\u0438\u0445 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0430\u0445 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0438\u0433\u0440\u0430?", "\u0421\u043F\u0438\u0441\u043E\u043A \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D."],
    [
      "\u041A\u0430\u043A \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u043E\u0439?",
      "\u041A\u043D\u043E\u043F\u043A\u0430 \u0437\u0432\u0443\u043A\u0430 \u0432 \u0448\u0430\u043F\u043A\u0435 \u0437\u0430\u043F\u0443\u0441\u043A\u0430\u0435\u0442 \u043C\u0443\u0437\u044B\u043A\u0443. \u0414\u043B\u044F \u043F\u0435\u0440\u0435\u043C\u043E\u0442\u043A\u0438 \u043D\u0430\u0436\u043C\u0438 \u043D\u0430 \u0437\u0432\u0443\u043A\u043E\u0432\u0443\u044E \u0432\u043E\u043B\u043D\u0443."
    ],
    ["\u0413\u0434\u0435 \u0441\u043B\u0435\u0434\u0438\u0442\u044C \u0437\u0430 \u043D\u043E\u0432\u043E\u0441\u0442\u044F\u043C\u0438?", "\u0427\u0438\u0442\u0430\u0439 \u043E\u0431\u044A\u044F\u0432\u043B\u0435\u043D\u0438\u044F \u0438 \u0441\u043D\u0438\u043A-\u043F\u0438\u043A\u0438 \u0432 \u043B\u0435\u043D\u0442\u0435, \u0430 \u0438\u0441\u0442\u043E\u0440\u0438\u044E \u0440\u0435\u043B\u0438\u0437\u043E\u0432 \u2014 \u0432 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F\u0445."]
  ];
  for (const [i, [q, a]] of faq.entries()) {
    const row = document.createElement("div");
    row.className = "question";
    row.innerHTML = '<button aria-expanded="false" aria-controls="a' + i + '">' + q + '</button><div class="answer" id="a' + i + '" aria-hidden="true"><p>' + a + "</p></div>";
    const [button, body] = row.children;
    button.onclick = () => {
      const open = button.ariaExpanded === "false";
      if (open) document.querySelector(".question button[aria-expanded=true]")?.click();
      button.ariaExpanded = String(open);
      body.ariaHidden = String(!open);
      body.style.height = open ? body.scrollHeight + "px" : "0px";
      body.style.opacity = open ? "1" : "0";
    };
    new ResizeObserver(() => {
      if (button.ariaExpanded === "true") body.style.height = body.scrollHeight + "px";
    }).observe(body.firstChild);
    $2("#questions").append(row);
  }
  Promise.all([setupFeed(notify), document.fonts.ready]).then(() => {
    document.documentElement.dataset.ready = "true";
  });
})();
