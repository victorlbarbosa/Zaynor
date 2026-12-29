/* Portfólio: o scroll vertical da seção move os cards na horizontal, um por vez. */
(function () {
  var sec = document.getElementById('portfolio');
  if (!sec) return;
  var track = sec.querySelector('.yz-pf-track');
  var cards = [].slice.call(track.children);
  var bar = sec.querySelector('.yz-pf-prog span');
  var n = cards.length, tick = false;
  sec.style.setProperty('--pf-n', n);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function update() {
    tick = false;
    if (reduce) return;
    var r = sec.getBoundingClientRect();
    var total = sec.offsetHeight - window.innerHeight;
    var p = Math.min(1, Math.max(0, -r.top / total));
    var first = cards[0], last = cards[n - 1];
    var dist = (last.offsetLeft + last.offsetWidth / 2) - (first.offsetLeft + first.offsetWidth / 2);
    // "degraus": cada card segura um pouco no centro antes de passar ao próximo
    var f = p * (n - 1), i = Math.floor(f), t = f - i;
    t = t < .25 ? 0 : t > .75 ? 1 : (t - .25) / .5;
    t = t * t * (3 - 2 * t);
    var pos = Math.min(n - 1, i + t) / (n - 1);
    track.style.transform = 'translate3d(' + (-dist * pos).toFixed(1) + 'px,0,0)';
    var ativo = Math.round(Math.min(n - 1, i + t));
    for (var k = 0; k < n; k++) cards[k].classList.toggle('on', k === ativo);
    bar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
  }
  function req() { if (!tick) { tick = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  update();
})();
