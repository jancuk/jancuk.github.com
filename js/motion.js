/* Quiet motion: content rises 8px and fades in once as it enters the view,
   and hovering a list dims its other items. Selectors come from the script tag:
   <script src="/motion.js" data-motion-reveal=".a, .b" data-motion-dim=".list"></script> */
(function () {
  var tag = document.currentScript;
  if (!tag || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var root = document.documentElement;
  var STEP = 70;
  var MAX = 6;

  function run() {
    var items = Array.prototype.slice.call(document.querySelectorAll(tag.dataset.motionReveal || ''));
    if (!items.length) return;
    items.forEach(function (el) { el.setAttribute('data-reveal', ''); });
    root.classList.add('m');

    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left; });
      batch.forEach(function (entry, i) {
        var el = entry.target;
        io.unobserve(el);
        el.style.setProperty('--d', Math.min(i, MAX) * STEP + 'ms');
        requestAnimationFrame(function () { el.classList.add('in'); });
        setTimeout(function () {
          el.removeAttribute('data-reveal');
          el.classList.remove('in');
          el.style.removeProperty('--d');
        }, 600 + MAX * STEP + 100);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });

    items.forEach(function (el) { io.observe(el); });
  }

  (tag.dataset.motionDim || '').split(',').forEach(function (sel) {
    sel = sel.trim();
    if (!sel) return;
    document.addEventListener('DOMContentLoaded', function () {
      document.querySelectorAll(sel).forEach(function (el) { el.setAttribute('data-dim', ''); });
    });
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
