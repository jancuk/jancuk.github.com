/* Quiet motion: content rises and fades in once as it enters the view, and
   hovering a list dims its other items. Load it in <head>, before the content:
   <script src="/motion.js" data-motion-reveal=".a, .b" data-motion-dim=".list"></script> */
(function () {
  var tag = document.currentScript;
  var sel = tag && tag.dataset.motionReveal;
  if (!sel || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var root = document.documentElement;
  var DUR = 1200;
  var STEP = 120;
  var MAX = 6;

  var style = document.createElement('style');
  style.textContent =
    'html.m :where(' + sel + '):not(.in){opacity:0;transform:translateY(30px)}' +
    'html.m :where(' + sel + '):not(.done){transition:opacity ' + DUR + 'ms var(--glide,cubic-bezier(.22,1,.36,1)) var(--d,0ms),transform ' + DUR + 'ms var(--glide,cubic-bezier(.22,1,.36,1)) var(--d,0ms)}';
  document.head.appendChild(style);
  root.classList.add('m');

  var started = false;
  var failsafe = setTimeout(function () { if (!started) { style.remove(); root.classList.remove('m'); } }, 4000);

  function run() {
    started = true;
    clearTimeout(failsafe);
    var items = Array.prototype.slice.call(document.querySelectorAll(sel));
    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left; });
      batch.forEach(function (entry, i) {
        var el = entry.target;
        io.unobserve(el);
        el.style.setProperty('--d', Math.min(i, MAX) * STEP + 'ms');
        requestAnimationFrame(function () { el.classList.add('in'); });
        setTimeout(function () {
          el.classList.add('done');
          el.style.removeProperty('--d');
        }, DUR + MAX * STEP + 100);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    items.forEach(function (el) { io.observe(el); });

    (tag.dataset.motionDim || '').split(',').forEach(function (s) {
      s = s.trim();
      if (s) document.querySelectorAll(s).forEach(function (el) { el.setAttribute('data-dim', ''); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
