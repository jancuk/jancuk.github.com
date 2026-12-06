/* Sitting characters: a small inline-SVG figure that sits on a page edge, loops
   gentle waves (legs, tail), blinks, breathes and looks toward the pointer.
   Each site registers one definition; the engine does the rest:
   <span class="character" data-character="cat" data-character-after=".row" aria-hidden="true"></span>
   Character.define('cat', def) mounts every matching host. See README, Motion. */
(function () {
  var defs = {};
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var TAU = Math.PI * 2;
  var cssDone = false;

  var CSS =
    '.character{position:absolute;z-index:1;pointer-events:none;user-select:none;opacity:0;transition:opacity .5s var(--glide,ease);transform:translateY(calc((1 - var(--seat)) * 100%))}' +
    '.character.is-ready{opacity:1}' +
    '.character svg{display:block;width:100%;height:100%;overflow:visible}' +
    '@media (prefers-reduced-motion:reduce){.character{transition:none}}' +
    '@media print{.character{display:none}}';

  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function r2(v) { return Math.round(v * 100) / 100; }
  function copy(o) { var c = {}, k; for (k in o) c[k] = o[k]; return c; }
  function hidden() { return document.hidden || document.visibilityState === 'hidden'; }

  function mount(host, name) {
    var def = defs[name];
    if (!def) return null;
    if (host.__character) return host.__character;
    if (!cssDone) {
      cssDone = true;
      var st = document.createElement('style');
      st.textContent = CSS;
      document.head.appendChild(st);
    }

    var vb = def.viewBox;
    host.classList.add('character');
    host.innerHTML = '<svg viewBox="0 0 ' + vb[0] + ' ' + vb[1] + '" focusable="false" aria-hidden="true">' + def.markup + '</svg>';
    host.style.aspectRatio = vb[0] + ' / ' + vb[1];
    host.style.setProperty('--seat', def.seat / vb[1]);
    host.style.transition = 'none';
    getComputedStyle(host).opacity;
    host.style.transition = '';

    var els = {}, seen = {};
    [].forEach.call(host.querySelectorAll('[data-part]'), function (el) { els[el.getAttribute('data-part')] = el; });
    var part = {
      n: r2,
      set: function (n, s) {
        if (els[n] && seen[n] !== s) { seen[n] = s; els[n].setAttribute('transform', s); }
      },
      rot: function (n, d, cx, cy) { part.set(n, 'rotate(' + r2(d) + ' ' + cx + ' ' + cy + ')'); },
      move: function (n, x, y) { part.set(n, 'translate(' + r2(x) + ' ' + r2(y) + ')'); }
    };

    var zero = { lookX: 0, lookY: 0, headX: 0, headY: 0, blink: 0 };
    var k;
    for (k in def.params) zero[k] = def.params[k];
    function full(pose) { var o = copy(zero), j; for (j in pose) o[j] = pose[j]; return o; }

    var jit = 1 + rnd(-0.08, 0.08), off = rnd(0, TAU), modOff = rnd(0, TAU);
    var base = full(def.poses[def.states[def.initial].pose]);
    var p = copy(base);
    var tw = null, waves = [], events = [], nexts = [], state = null, clock = 0, last = 0, raf = 0;
    var gx = 0, gy = 0, hx = 0, hy = 0, prevT = 0;
    var ptr = { x: 0, y: 0, at: -1e9, touch: false, away: false };
    var rect = null, dirty = true, visible = !('IntersectionObserver' in window);
    var ready = false, gated = false, listening = false, io = null, mo = null, failsafe = 0, destroyed = false;

    function setPose(n, ms) {
      var to = full(def.poses[n]);
      tw = { from: copy(base), to: to, t0: clock, ms: ms == null ? 450 : ms };
      if (!tw.ms) { base = to; tw = null; }
    }

    function setState(n, ms) {
      var s = def.states[n], i;
      if (!s) return;
      ms = ms == null ? 450 : ms;
      state = s;
      host.setAttribute('data-state', n);
      setPose(s.pose, ms);
      for (i = 0; i < waves.length; i++) {
        waves[i].k0 = wk(waves[i]);
        waves[i].k1 = 0;
        waves[i].t0 = clock;
        waves[i].ms = ms;
      }
      (s.waves || []).forEach(function (w) {
        waves.push({ s: w, mod: s.mod, k0: ms ? 0 : 1, k1: 1, t0: clock, ms: ms });
      });
      if (!ms) waves = waves.filter(function (w) { return w.k1 === 1; });
      var imp = s.impulses || [];
      nexts = imp.map(function (m) { return clock + rnd(m.every[0], m.every[1]); });
    }

    function wk(w) { return w.k0 + (w.k1 - w.k0) * ease(Math.min(1, w.ms ? (clock - w.t0) / w.ms : 1)); }

    function fire(m, at) {
      var target = m.p instanceof Array ? m.p[Math.floor(Math.random() * m.p.length)] : m.p;
      events.push({ p: target, t0: at, m: m });
    }

    function compute(dt) {
      var i, x, v, e, w, m, g = state.gaze || {}, reach = g.reach || 240, tx, ty, now = performance.now();
      if (tw) {
        x = Math.min(1, tw.ms ? (clock - tw.t0) / tw.ms : 1);
        e = ease(x);
        for (i in tw.to) base[i] = tw.from[i] + (tw.to[i] - tw.from[i]) * e;
        if (x >= 1) tw = null;
      }
      for (i in base) p[i] = base[i];
      for (i = waves.length - 1; i >= 0; i--) {
        w = waves[i];
        x = wk(w);
        if (w.k1 === 0 && clock - w.t0 >= w.ms) { waves.splice(i, 1); continue; }
        m = w.s.mod === false || !w.mod ? 1 : 1 - w.mod.depth * (0.5 + 0.5 * Math.sin(TAU * clock / (w.mod.period * jit) + modOff));
        p[w.s.p] += w.s.amp * Math.sin(TAU * clock / (w.s.period * jit) + (w.s.phase || 0) + off) * x * m;
      }
      (state.impulses || []).forEach(function (im, j) {
        if (clock >= nexts[j]) {
          fire(im, clock);
          if (Math.random() < (im.repeat || 0)) fire(im, clock + im.attack + im.hold + im.release + 60);
          nexts[j] = clock + rnd(im.every[0], im.every[1]);
        }
      });
      for (i = events.length - 1; i >= 0; i--) {
        e = clock - events[i].t0;
        m = events[i].m;
        if (e < 0) continue;
        if (e > m.attack + m.hold + m.release) { events.splice(i, 1); continue; }
        v = e < m.attack ? e / m.attack : e < m.attack + m.hold ? 1 : 1 - (e - m.attack - m.hold) / m.release;
        p[events[i].p] = Math.max(p[events[i].p], v);
      }

      if (dirty) { rect = host.getBoundingClientRect(); dirty = false; }
      if (!ptr.away && now - ptr.at < (ptr.touch ? 2500 : (g.idleAfter || 5000))) {
        var dx = ptr.x - (rect.left + def.head[0] / vb[0] * rect.width);
        var dy = ptr.y - (rect.top + def.head[1] / vb[1] * rect.height);
        tx = dx / (Math.abs(dx) + reach);
        ty = dy / (Math.abs(dy) + reach);
      } else {
        tx = base.lookX;
        ty = base.lookY;
      }
      if (Math.abs(tx - prevT) > 0.6 && Math.random() < 0.5) {
        (state.impulses || []).forEach(function (im) { if (im.p === 'blink') fire(im, clock); });
      }
      prevT = tx;
      var ke = 1 - Math.exp(-dt / (g.eye || 90)), kh = 1 - Math.exp(-dt / (g.head || 260));
      gx += (tx - gx) * ke; gy += (ty - gy) * ke;
      hx += (tx - hx) * kh; hy += (ty - hy) * kh;
      p.lookX = gx; p.lookY = gy; p.headX = hx; p.headY = hy;
    }

    function frame(t) {
      raf = requestAnimationFrame(frame);
      var dt = last ? Math.min(t - last, 50) : 16;
      last = t;
      clock += dt;
      compute(dt);
      def.draw(p, part);
    }

    function still() {
      var s = full(def.poses.still || def.poses[def.states[def.initial].pose]);
      s.blink = 0;
      def.draw(s, part);
    }

    function onMove(e) {
      ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now();
      ptr.touch = e.pointerType === 'touch'; ptr.away = false;
    }
    function onOut(e) { if (!e.relatedTarget && e.pointerType !== 'touch') ptr.away = true; }
    function onDirty() { dirty = true; }

    function listen(on) {
      if (on === listening) return;
      listening = on;
      var f = on ? 'addEventListener' : 'removeEventListener', o = { passive: true };
      window[f]('pointermove', onMove, o);
      window[f]('pointerdown', onMove, o);
      window[f]('pointerout', onOut, o);
      window[f]('scroll', onDirty, o);
      window[f]('resize', onDirty, o);
    }

    function update() {
      var run = ready && visible && !hidden() && !mq.matches && !destroyed;
      if (run && !raf) {
        last = 0; dirty = true;
        listen(true);
        raf = requestAnimationFrame(frame);
        host.setAttribute('data-running', '1');
      } else if (!run && (raf || host.getAttribute('data-running') !== '0')) {
        cancelAnimationFrame(raf); raf = 0;
        listen(false);
        host.setAttribute('data-running', '0');
      }
    }

    function go() {
      if (ready) return;
      ready = true;
      clearTimeout(failsafe);
      if (mo) mo.disconnect();
      if (after) after.removeEventListener('transitionend', onEnd);
      host.classList.add('is-ready');
      update();
    }

    var after = null;
    function onEnd(e) { if (e.target === after && e.propertyName === 'transform') go(); }
    function check() { if (!root.classList.contains('m') || (after && after.classList.contains('done'))) go(); }

    function begin() {
      if (gated) return;
      gated = true;
      after = host.getAttribute('data-character-after') ? document.querySelector(host.getAttribute('data-character-after')) : null;
      if (!after || !root.classList.contains('m')) { go(); return; }
      if (window.MutationObserver) {
        mo = new MutationObserver(check);
        mo.observe(root, { attributes: true, attributeFilter: ['class'] });
        mo.observe(after, { attributes: true, attributeFilter: ['class'] });
      }
      after.addEventListener('transitionend', onEnd);
      failsafe = setTimeout(go, 4500);
      check();
    }

    function onMq() {
      if (mq.matches) {
        host.classList.add('is-still', 'is-ready');
        update();
        still();
      } else {
        host.classList.remove('is-still');
        if (!gated) begin(); else update();
      }
    }

    var inst = {
      host: host, name: name,
      setState: setState, setPose: setPose,
      destroy: function () {
        destroyed = true;
        update();
        clearTimeout(failsafe);
        if (mo) mo.disconnect();
        if (io) io.disconnect();
        if (after) after.removeEventListener('transitionend', onEnd);
        document.removeEventListener('visibilitychange', update);
        if (mq.removeEventListener) mq.removeEventListener('change', onMq);
        host.innerHTML = '';
        host.__character = null;
        var at = instances.indexOf(inst);
        if (at > -1) instances.splice(at, 1);
      }
    };
    Object.defineProperty(inst, 'params', { get: function () { return copy(p); } });
    host.__character = inst;
    instances.push(inst);

    setState(def.initial, 0);
    def.draw(p, part);
    host.setAttribute('data-running', '0');
    document.addEventListener('visibilitychange', update);
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; update(); }, { rootMargin: '100px' });
      io.observe(host);
    }
    if (mq.matches) { host.classList.add('is-still', 'is-ready'); still(); } else begin();
    return inst;
  }

  var instances = [];

  function mountAll(name) {
    [].forEach.call(document.querySelectorAll('[data-character="' + name + '"]'), function (h) { mount(h, name); });
  }

  window.Character = {
    instances: instances,
    mount: mount,
    define: function (name, def) {
      defs[name] = def;
      mountAll(name);
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mountAll(name); });
    }
  };
})();
