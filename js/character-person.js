/* A small person sitting on the header line, legs dangling, reading a book. */
(function () {
  if (!window.Character) return;
  var G = '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">';

  var markup = G +
    '<g data-part="shinL" opacity=".55"><path d="M16.6 39.2L17.2 55.4L12.2 56.6"/></g>' +
    '<g data-part="torso"><path d="M20.8 19.4C19.4 27.4 21.2 34 25.6 39.2H14" />' +
    '<path d="M25.4 20.4C27.4 26.6 27 33.4 25.6 39.2" />' +
    '</g>' +
    '<g data-part="book">' +
    '<path d="M15.4 30L8.4 27.6L8.2 21.8L15.4 24.4Z" fill="var(--char-fill,#fff)"/>' +
    '<path d="M15.4 30L22.4 27.4L22.6 21.6L15.4 24.4Z" fill="var(--char-fill,#fff)"/>' +
    '<path d="M9.8 24L13.8 25.5M9.8 25.6L13.8 27.1M17 25.4L21 23.9M17 27L21 25.5" stroke-width=".6" opacity=".45"/>' +
    '<g data-part="page"><path d="M15.4 30L22.4 27.4L22.6 21.6L15.4 24.4Z" fill="var(--char-fill,#fff)" stroke-width="1"/></g></g>' +
    '<g data-part="arms">' +
    '<path d="M25 22.2L23.4 29.6L21.2 27.6" opacity=".55"/>' +
    '<path d="M24.4 22.4L18.6 31.4L9.4 28"/></g>' +
    '<g data-part="shinR"><path d="M14 39.2L14.6 55.6L9.4 56.8"/></g>' +
    '<g data-part="head"><circle cx="22.6" cy="12.6" r="6.6" fill="var(--char-fill,#fff)"/>' +
    '<path d="M16.4 11.2C16.6 7 19.6 5.6 22.6 5.8C25.8 6 28.2 8 28.4 11.4C26.4 9.4 24 8.8 21.8 9C19.8 9.2 17.8 10 16.4 11.2Z" fill="currentColor"/>' +
    '<g data-part="face"><g data-part="eyeL"><circle cx="20" cy="13.4" r=".9" fill="currentColor" stroke="none"/></g>' +
    '<g data-part="eyeR"><circle cx="25.4" cy="13.4" r=".9" fill="currentColor" stroke="none"/></g>' +
    '<path d="M21.6 17.2Q22.7 18 23.8 17.2" stroke-width="1"/></g></g></g>';

  window.Character.define('person', {
    viewBox: [48, 64],
    seat: 40,
    head: [22.6, 12.6],
    markup: markup,
    params: { breathe: 0, shinL: 0, shinR: 0, page: 0 },
    poses: { sit: { lookX: -0.35, lookY: 0.6 }, still: { shinL: -0.24, shinR: -0.24, lookX: -0.35, lookY: 0.6 } },
    states: {
      sit: {
        pose: 'sit',
        waves: [
          { p: 'shinL', period: 2400, amp: 1, phase: 0.55 * Math.PI },
          { p: 'shinR', period: 2400, amp: 0.75, phase: 0 },
          { p: 'breathe', period: 4200, amp: 1, phase: 0, mod: false }
        ],
        mod: { period: 13000, depth: 0.2 },
        impulses: [
          { p: 'blink', every: [2800, 6500], attack: 70, hold: 50, release: 120, repeat: 0.15 },
          { p: 'page', every: [5000, 9000], attack: 700, hold: 0, release: 1 }
        ],
        gaze: { eye: 90, head: 260, reach: 240, idleAfter: 5000 }
      }
    },
    initial: 'sit',
    draw: function (p, part) {
      var b = (p.breathe + 1) / 2;
      part.rot('shinL', -2.5 + 38 * p.shinL, 16.6, 39.2);
      part.rot('shinR', -2.5 + 38 * p.shinR, 14, 39.2);
      part.set('torso', 'translate(0 39.2) scale(1 ' + part.n(1 + 0.012 * p.breathe) + ') translate(0 -39.2)');
      part.set('head', 'translate(0 ' + part.n(-0.5 * b) + ') rotate(' + part.n(p.headX * 12 - p.headY * 14) + ' 23 19)');
      var t = p.page, sx = Math.cos(Math.PI * t * t * (3 - 2 * t));
      var lift = -0.9 * Math.sin(Math.PI * t);
      part.set('page', 'matrix(' + part.n(sx) + ' ' + part.n(lift) + ' 0 1 ' + part.n(15.4 - 15.4 * sx) + ' ' + part.n(-15.4 * lift) + ')');
      part.set('book', 'translate(0 ' + part.n(0.3 * p.breathe) + ')');
      part.set('arms', 'translate(0 ' + part.n(0.3 * p.breathe) + ')');
      part.move('face', p.lookX * 2, p.lookY * 1.2);
      var sy = part.n(Math.max(0.1, 1 - 0.9 * p.blink));
      part.set('eyeL', 'translate(20 13.4) scale(1 ' + sy + ') translate(-20 -13.4)');
      part.set('eyeR', 'translate(25.4 13.4) scale(1 ' + sy + ') translate(-25.4 -13.4)');
    }
  });
})();
