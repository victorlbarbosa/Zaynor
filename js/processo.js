/* Seções em passos no celular (Você se reconhece? e Processo): o scroll vertical troca os passos, um por vez (igual ao portfólio). */
[].slice.call(document.querySelectorAll('.yz-proc-sec')).forEach(function (sec) {
  var grid = sec.querySelector('.yz-proc'), cards = [].slice.call(grid.children), n = cards.length;
  var mq = window.matchMedia('(max-width:760px)'), reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var bar = document.createElement('div'); bar.className = 'yz-proc-bar'; bar.innerHTML = '<span></span>';
  grid.parentNode.appendChild(bar);
  sec.style.setProperty('--pr-n', n - 1);
  var tick = false, PICO = 20; // px que cada passo anterior aparece acima do atual

  function limpar() { cards.forEach(function (c) { c.style.transform = c.style.opacity = c.style.visibility = c.style.filter = c.style.zIndex = ''; }); }
  function update() {
    tick = false;
    if (!mq.matches || reduce.matches) { limpar(); return; }
    var r = sec.getBoundingClientRect(), total = sec.offsetHeight - window.innerHeight;
    var p = Math.min(1, Math.max(0, -r.top / total));
    // "degraus": cada passo segura um pouco antes de trocar
    var f = p * (n - 1), i = Math.floor(f), t = f - i;
    t = t < .25 ? 0 : t > .75 ? 1 : (t - .25) / .5;
    t = t * t * (3 - 2 * t);
    f = Math.min(n - 1, i + t);
    for (var k = 0; k < n; k++) {
      var o = k - f, c = cards[k], y, s, op, esc;
      if (o > 0) { // ainda não chegou: sobe de baixo e cobre os anteriores
        var q = Math.min(1, o);
        y = q * 190; s = 1; op = Math.min(1, (1 - q) * 3); esc = 1;
      } else { // já passou: fica na pilha, um pouco acima e menor, como abas de pasta
        y = o * PICO; s = 1 + o * .045; op = 1; esc = Math.max(.55, 1 + o * .16);
      }
      c.style.opacity = op.toFixed(3);
      c.style.visibility = op <= 0 ? 'hidden' : 'visible';
      c.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(3) + ')';
      c.style.filter = esc < 1 ? 'brightness(' + esc.toFixed(3) + ')' : '';
      c.style.zIndex = k + 1;
    }
    bar.firstChild.style.transform = 'scaleX(' + p.toFixed(3) + ')';
  }
  function req() { if (!tick) { tick = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  update();
});
