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
  function scrub(el, fn, { mode: mode2 = "hold", margin = "25% 0px" } = {}) {
    let on = true, raf = 0, last = -1;
    const tick = () => {
      raf = 0;
      if (!on) return;
      const r = el.getBoundingClientRect(), vh = innerHeight;
      let p = mode2 === "view" ? (vh - r.top) / (vh + r.height) : -r.top / Math.max(1, r.height - vh);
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
    let timer2 = 0, starve = 0, done = false;
    const go = () => {
      if (done) return;
      done = true;
      clearTimeout(timer2);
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
        clearTimeout(timer2);
        timer2 = 0;
        return;
      }
      const vh = e.rootBounds ? e.rootBounds.height : innerHeight;
      if (e.intersectionRatio >= threshold || e.intersectionRect.height >= vh * threshold) return go();
      if (!timer2) timer2 = setTimeout(go, rescue);
    }, { threshold: steps, rootMargin: margin });
    const wait = () => {
      starve = setTimeout(() => document.hidden ? wait() : go(), 1500);
    };
    wait();
    io.observe(el);
    return { destroy() {
      done = true;
      clearTimeout(timer2);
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
      const vh = innerHeight, start3 = vh * from, end = vh * to;
      const t = lib.clamp((start3 - r.top) / Math.max(1, start3 - end + r.height));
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

  // training.js
  var dialog = document.querySelector("#training");
  var board = dialog.querySelector("#board");
  var hint = dialog.querySelector("#hint");
  var start2 = dialog.querySelector("#start");
  var reduced2 = matchMedia("(prefers-reduced-motion: reduce)");
  var mode;
  var timer;
  var frame;
  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  }
  function finish(message) {
    stop();
    hint.textContent = message;
    start2.textContent = "\u0415\u0449\u0451 \u0440\u0430\u0437";
    start2.hidden = false;
    start2.focus({ preventScroll: true });
    for (const button of board.querySelectorAll("button")) button.disabled = true;
  }
  function control(label) {
    const button = document.createElement("button");
    button.textContent = label;
    board.append(button);
    return button;
  }
  function reaction() {
    const target = control("\u0416\u0434\u0438");
    target.focus();
    hint.textContent = "\u041D\u0430\u0436\u043C\u0438, \u043A\u043E\u0433\u0434\u0430 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F \xAB\u0421\u0435\u0439\u0447\u0430\u0441\xBB.";
    let signal;
    timer = setTimeout(
      () => {
        target.textContent = "\u0421\u0435\u0439\u0447\u0430\u0441";
        target.classList.add("go");
        signal = performance.now();
      },
      1400 + Math.random() * 2450
    );
    target.onclick = () => {
      if (!signal) return finish("\u0424\u0430\u043B\u044C\u0441\u0442\u0430\u0440\u0442. \u0414\u043E\u0436\u0434\u0438\u0441\u044C \u0437\u0435\u043B\u0451\u043D\u043E\u0433\u043E \u0441\u0438\u0433\u043D\u0430\u043B\u0430.");
      finish("\u0422\u0432\u043E\u044F \u0440\u0435\u0430\u043A\u0446\u0438\u044F \u2014 " + Math.round(performance.now() - signal) + " \u043C\u0441.");
    };
  }
  function memory() {
    const tiles = Array.from({ length: 6 }, (_, i) => control(String(i + 1)));
    const sequence = Array.from({ length: 4 }, () => Math.floor(6 * Math.random()));
    hint.textContent = "\u0417\u0430\u043F\u043E\u043C\u043D\u0438 \u0447\u0435\u0442\u044B\u0440\u0435 \u0448\u0430\u0433\u0430.";
    let step = 0;
    function show() {
      const tile = tiles[sequence[step]];
      tile.classList.add("lit");
      hint.textContent = "\u0428\u0430\u0433 " + (step + 1) + " \u2014 \u043F\u043B\u0438\u0442\u0430 " + tile.textContent;
      timer = setTimeout(() => {
        tile.classList.remove("lit");
        if (++step < sequence.length) timer = setTimeout(show, 200);
        else {
          hint.textContent = "\u0422\u0435\u043F\u0435\u0440\u044C \u043F\u043E\u0432\u0442\u043E\u0440\u0438 \u043C\u0430\u0440\u0448\u0440\u0443\u0442.";
          let index = 0;
          for (const [i, tile2] of tiles.entries()) {
            tile2.disabled = false;
            tile2.onclick = () => {
              if (i !== sequence[index]) {
                finish("\u041C\u0430\u0440\u0448\u0440\u0443\u0442 \u043F\u0440\u0435\u0440\u0432\u0430\u043D. \u0412\u0435\u0440\u043D\u044B\u0439 \u043F\u0443\u0442\u044C \u2014 " + sequence.map((n) => n + 1).join(" \u2192 "));
                return;
              }
              index++;
              if (index === sequence.length) finish("\u0412\u0441\u0435 \u0447\u0435\u0442\u044B\u0440\u0435 \u0448\u0430\u0433\u0430 \u0432\u0435\u0440\u043D\u044B. \u0422\u044B \u043D\u0430 \u0444\u0438\u043D\u0438\u0448\u0435!");
              else hint.textContent = "\u0412\u0435\u0440\u043D\u043E. \u041E\u0441\u0442\u0430\u043B\u043E\u0441\u044C \u0448\u0430\u0433\u043E\u0432 \u2014 " + (sequence.length - index) + ".";
            };
          }
          tiles[0].focus({ preventScroll: true });
        }
      }, 650);
    }
    for (const tile of tiles) tile.disabled = true;
    timer = setTimeout(show, 400);
  }
  function timing() {
    hint.textContent = "\u041D\u0430\u0436\u043C\u0438 \xAB\u0421\u0442\u043E\u043F\xBB, \u043A\u043E\u0433\u0434\u0430 \u043C\u0435\u0442\u043A\u0430 \u0432 \u0441\u0432\u0435\u0442\u043B\u043E\u0439 \u0437\u043E\u043D\u0435.";
    const rail = document.createElement("div"), marker = document.createElement("i");
    rail.append(marker);
    board.append(rail);
    const target = control("\u0421\u0442\u043E\u043F");
    target.focus();
    let position = 0;
    const begin = performance.now();
    const margin = 6 / rail.clientWidth;
    function move(now) {
      position = 0.5 - 0.5 * Math.cos((now - begin) * 32e-4);
      if (reduced2.matches) position = Math.round(position * 8) / 8;
      marker.style.transform = "translateX(" + position * 100 + "%)";
      frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
    target.onclick = () => finish(
      Math.abs(position - 0.5) * (1 - 2 * margin) <= 0.115 ? "\u0422\u043E\u0447\u043D\u043E \u0432 \u0446\u0435\u043B\u044C!" : "\u041C\u0435\u0442\u043A\u0430 \u0437\u0430 \u0433\u0440\u0430\u043D\u0438\u0446\u0435\u0439 \u0437\u043E\u043D\u044B. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439 \u0435\u0449\u0451 \u0440\u0430\u0437."
    );
  }
  for (const button of document.querySelectorAll(".practice")) {
    const card = button.closest("article");
    card.addEventListener("click", (event) => {
      if (!button.contains(event.target) && !window.getSelection()?.toString()) button.click();
    });
    const picture = card.querySelector("img");
    const fine = matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)");
    card.addEventListener("pointermove", (event) => {
      if (!fine.matches) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      picture.style.transform = "scale(1.09) translate(" + -x * 7 + "%," + -y * 7 + "%)";
    });
    const reset = () => picture.style.removeProperty("transform");
    card.addEventListener("pointerleave", reset);
    fine.onchange = reset;
    button.setAttribute("aria-label", "\u041D\u0430\u0447\u0430\u0442\u044C \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0443 \xAB" + card.querySelector("h3").textContent + "\xBB");
    button.onclick = () => {
      mode = Number(button.dataset.game);
      dialog.dataset.game = mode;
      dialog.querySelector("h2").textContent = card.querySelector("h3").textContent;
      hint.textContent = card.querySelector("p").textContent;
      board.replaceChildren();
      start2.hidden = false;
      start2.textContent = "\u041D\u0430\u0447\u0430\u0442\u044C";
      dialog.showModal();
      start2.focus();
    };
  }
  start2.onclick = () => {
    board.replaceChildren();
    start2.hidden = true;
    [reaction, memory, timing][mode]();
  };
  dialog.addEventListener("close", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && dialog.open && start2.hidden) finish("\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0430 \u043F\u0440\u0435\u0440\u0432\u0430\u043D\u0430. \u041C\u043E\u0436\u043D\u043E \u043D\u0430\u0447\u0430\u0442\u044C \u0437\u0430\u043D\u043E\u0432\u043E.");
  });

  // orb.js
  var vertex = `precision highp float;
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
  var fragment = `precision highp float;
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
    const points = [], indices = [];
    for (let id = 0; id <= 22; id++) {
      const rows = id ? 12 : 110, cols = rows * 2, base = points.length / 4;
      for (let j = 0; j <= rows; j++) {
        const y = Math.PI * j / rows;
        for (let i = 0; i <= cols; i++) {
          const x = 2 * Math.PI * i / cols;
          points.push(Math.sin(y) * Math.cos(x), Math.cos(y), Math.sin(y) * Math.sin(x), id);
          if (i && j) {
            const k = base + j * (cols + 1) + i;
            indices.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
          }
        }
      }
    }
    const attr = gl.getAttribLocation(program, "point");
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
  function setupOrb(readBass) {
    const canvas = document.querySelector("canvas"), freeze = document.querySelector("#freeze");
    const still2 = matchMedia("(prefers-reduced-motion: reduce)");
    let failed = false, touch, count;
    const hero = document.querySelector(".hero");
    const mobile = matchMedia("(max-width: 700px)");
    const pointer = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, kick: 0 };
    function aim(event) {
      if (paused || still2.matches || !event.isPrimary) return;
      if (!gl) return;
      const rect = canvas.getBoundingClientRect();
      const offset = mobile.matches ? 0 : innerWidth <= 940 ? innerWidth * 0.24 : Math.min(innerWidth * 0.1955, 282);
      const clamp2 = (value) => Math.max(-1, Math.min(1, value));
      pointer.tx = clamp2(3 * (event.clientX - rect.left - rect.width / 2 - offset) / rect.height);
      pointer.ty = clamp2(1.5 - 3 * (event.clientY - rect.top) / rect.height);
    }
    hero.addEventListener("pointermove", aim);
    hero.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button,a,input") || paused || still2.matches) return;
      aim(event);
      if (!gl) {
        const photo = hero.querySelector("img.art");
        photo.classList.add("pressed");
        return;
      }
      pointer.kick = 1;
    });
    const release = () => hero.querySelector("img.art").classList.remove("pressed");
    hero.addEventListener("pointerup", release);
    hero.addEventListener("pointercancel", release);
    hero.addEventListener("pointerleave", release);
    hero.addEventListener("pointerleave", () => {
      pointer.tx = pointer.ty = 0;
    });
    function resize() {
      canvas.width = canvas.height = mobile.matches ? 536 : 960;
      gl?.viewport(0, 0, canvas.width, canvas.height);
    }
    mobile.onchange = () => {
      if (!paused) resize();
    };
    let gl, clock, level, frame2, last = 0, t = 0, beat = 0, paused = false, visible = false;
    function init() {
      gl = canvas.getContext("webgl", { alpha: true, antialias: true });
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
      touch = gl.getUniformLocation(program, "touch");
      clock = gl.getUniformLocation(program, "time");
      level = gl.getUniformLocation(program, "bass");
    }
    function draw(now) {
      frame2 = requestAnimationFrame(draw);
      if (now - last < (mobile.matches ? 32 : 15)) return;
      if (last && now - last > 95 && canvas.width > 730) {
        canvas.width = canvas.height = Math.round(canvas.width * 0.8);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      const dt = Math.min(0.09, (now - last) / 1e3);
      last = now;
      t += dt * (1 + beat * 0.7 + pointer.kick);
      const steps = Math.ceil(dt * 120), h = dt / steps;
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
      cancelAnimationFrame(frame2);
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
      canvas.hidden = !live;
      freeze.hidden = still2.matches;
      hero.classList.toggle("fallback", !live);
      document.body.classList.toggle("paused", paused);
      document.querySelector("img.art").hidden = live;
      if (live && visible && !paused && !document.hidden) frame2 = requestAnimationFrame(draw);
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      document.body.classList.toggle("offscreen", !visible);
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
  var dialog2 = $("#editor");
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
      if (image && ![banner, "public/media/orb.webp", "public/media/path.webp"].includes(image) && !(typeof image === "string" && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(image)))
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
      if (dialog2.open) status.textContent = text;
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
          if (post.image === banner) {
            img.width = 1280;
            img.height = 508;
          } else if (post.image.endsWith("orb.webp")) {
            img.width = img.height = 1080;
            img.className = "vinyl";
          } else if (post.image.endsWith("path.webp")) {
            img.width = 840;
            img.height = 380;
          }
          img.src = post.image.startsWith("public/media/") ? post.image.replace(/\.(png|webp)$/, "-small.webp") : post.image;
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
      if (status.textContent && !dialog2.open) notify2(status.textContent);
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
      dialog2.showModal();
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
      dialog2.close();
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
    $2("#sound span:last-child").textContent = playing ? "\u041F\u0430\u0443\u0437\u0430" : track.ended ? "\u0421\u044B\u0433\u0440\u0430\u0442\u044C \u0441\u043D\u043E\u0432\u0430" : track.currentTime ? "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C" : "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A";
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
  playerState();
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
    if (e.detail && e.target.closest('a[href^="#"]')) {
      document.documentElement.classList.add("follow-link");
      requestAnimationFrame(() => document.documentElement.classList.remove("follow-link"));
    }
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
  for (const dialog3 of document.querySelectorAll("dialog")) {
    dialog3.querySelector(".close").onclick = () => dialog3.close();
    dialog3.onclick = (e) => {
      const r = dialog3.getBoundingClientRect();
      if (e.target === dialog3 && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom))
        dialog3.close();
    };
  }
  $2(".filters").onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    for (const option of $2(".filters").children) option.setAttribute("aria-pressed", String(btn === option));
    const rows = [...$2(".timeline").children];
    const before = rows.map((row) => ({
      top: row.getBoundingClientRect().top,
      opacity: Number(getComputedStyle(row).opacity),
      hidden: row.hidden
    }));
    for (const row of rows) {
      row.getAnimations().forEach((animation) => animation.cancel());
      row.hidden = btn.textContent !== "\u0412\u0441\u0435" && btn.textContent !== row.firstElementChild.textContent;
    }
    if (!e.detail || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    rows.forEach((row, i) => {
      if (row.hidden) return;
      const dy = before[i].hidden ? 12 : before[i].top - row.getBoundingClientRect().top;
      const opacity = before[i].hidden ? 0 : before[i].opacity;
      if (dy || opacity < 1)
        row.animate(
          [
            { transform: "translateY(" + dy + "px)", opacity },
            { transform: "translateY(0)", opacity: 1 }
          ],
          { duration: 220, easing: "cubic-bezier(.23,1,.32,1)" }
        );
    });
  };
  var faq = [
    [
      "\u041A\u0430\u043A \u043F\u043E\u043F\u0430\u0441\u0442\u044C \u0432 DARK GAME?",
      "\u041F\u043E\u043B\u043D\u0430\u044F \u0438\u0433\u0440\u0430 \u043F\u043E\u043A\u0430 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430. \u0412 \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \xAB\u0418\u0441\u043F\u044B\u0442\u0430\u043D\u0438\u044F\xBB \u043C\u043E\u0436\u043D\u043E \u043F\u0440\u043E\u0439\u0442\u0438 \u0442\u0440\u0438 \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438 \u0431\u0435\u0437 \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u0438."
    ],
    [
      "\u0427\u0442\u043E \u043D\u0443\u0436\u043D\u043E \u0441\u0434\u0435\u043B\u0430\u0442\u044C, \u0447\u0442\u043E\u0431\u044B \u043F\u0440\u043E\u0439\u0442\u0438 \u0440\u0430\u0443\u043D\u0434?",
      "\u041F\u0440\u043E\u0447\u0438\u0442\u0430\u0439 \u0443\u0441\u043B\u043E\u0432\u0438\u0435 \u043F\u0435\u0440\u0435\u0434 \u0441\u0442\u0430\u0440\u0442\u043E\u043C. \u041D\u0430 \u0441\u0430\u0439\u0442\u0435 \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u0430\u0442\u044C\u0441\u044F \u043F\u0435\u0440\u0435\u0434 \u0438\u0433\u0440\u043E\u0439."
    ],
    ["\u041D\u0430 \u043A\u0430\u043A\u0438\u0445 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0430\u0445 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0438\u0433\u0440\u0430?", "\u0421\u043F\u0438\u0441\u043E\u043A \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D."],
    ["\u041A\u0430\u043A \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u043E\u0439?", "\u041A\u043D\u043E\u043F\u043A\u0430 \u0437\u0432\u0443\u043A\u0430 \u0432 \u0448\u0430\u043F\u043A\u0435 \u0437\u0430\u043F\u0443\u0441\u043A\u0430\u0435\u0442 \u043C\u0443\u0437\u044B\u043A\u0443. \u0414\u043B\u044F \u043F\u0435\u0440\u0435\u043C\u043E\u0442\u043A\u0438 \u043D\u0430\u0436\u043C\u0438 \u043D\u0430 \u0437\u0432\u0443\u043A\u043E\u0432\u0443\u044E \u0432\u043E\u043B\u043D\u0443."],
    [
      "\u0413\u0434\u0435 \u0441\u043B\u0435\u0434\u0438\u0442\u044C \u0437\u0430 \u043D\u043E\u0432\u043E\u0441\u0442\u044F\u043C\u0438?",
      "\u0427\u0438\u0442\u0430\u0439 \u043E\u0431\u044A\u044F\u0432\u043B\u0435\u043D\u0438\u044F \u0438 \u0441\u043D\u0438\u043A-\u043F\u0438\u043A\u0438 \u0432 \u043B\u0435\u043D\u0442\u0435, \u0430 \u0438\u0441\u0442\u043E\u0440\u0438\u044E \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0439 \u0441\u0430\u0439\u0442\u0430 \u2014 \u0432 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F\u0445."
    ]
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
