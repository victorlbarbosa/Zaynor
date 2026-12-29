// "Você se reconhece?" (desktop): a tela fica parada no bloco e, conforme você rola, os 3 cards entram de lados
// diferentes (esquerda, de baixo, direita) e se encaixam; a linha de luz se enche e as frases finais aparecem.
// Tudo ligado à rolagem, sem canvas. Celular: a seção usa os cards empilhados (processo.js); aqui só as frases.
(function(){
  var site = document.getElementById('zaynor-site'), grid = document.getElementById('yzFunil');
  var wrap = document.querySelector('.yz-pinprob');
  if(!site || !grid || !wrap) return;
  var reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desk = window.matchMedia('(min-width:761px)');
  var cards = [].slice.call(grid.children), frases = [].slice.call(document.querySelectorAll('.yz-rev')), tick = false, io = null;

  /* brilho no mouse */
  cards.forEach(function(c){
    c.addEventListener('pointermove', function(e){
      var b = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - b.left) + 'px'); c.style.setProperty('--my', (e.clientY - b.top) + 'px');
    });
  });

  function clamp(x){ return Math.min(1, Math.max(0, x)); }
  function suave(t){ return t * t * (3 - 2 * t); }
  function sair(t){ return 1 - Math.pow(1 - t, 3); }   // desacelera no fim, como se "assentasse"

  function limpar(){
    grid.style.removeProperty('--fn');
    cards.forEach(function(c){ c.style.transform = c.style.opacity = ''; c.classList.remove('acesa'); });
    frases.forEach(function(f){ f.style.opacity = f.style.transform = f.style.filter = ''; });
  }
  function atualizar(){
    tick = false;
    if(!site.classList.contains('yz-pin')){ return; }
    var vw = window.innerWidth, vh = window.innerHeight;
    var total = wrap.offsetHeight - vh, p = clamp(-wrap.getBoundingClientRect().top / total);
    // cada card tem a sua janela de rolagem
    var j = [[.04,.26],[.22,.44],[.40,.62]];
    cards.forEach(function(c, k){
      var t = sair(clamp((p - j[k][0]) / (j[k][1] - j[k][0]))), u = 1 - t, tr;
      if(k === 0)      tr = 'translate3d(' + (-u * vw * .6).toFixed(1) + 'px,0,0) rotate(' + (-u * 10).toFixed(2) + 'deg)';
      else if(k === 1) tr = 'translate3d(0,' + (u * vh * .75).toFixed(1) + 'px,0) scale(' + (.88 + .12 * t).toFixed(3) + ')';
      else             tr = 'translate3d(' + (u * vw * .6).toFixed(1) + 'px,0,0) rotate(' + (u * 10).toFixed(2) + 'deg)';
      c.style.transform = tr; c.style.opacity = clamp(t * 1.4).toFixed(3);
      c.classList.toggle('acesa', t > .98);
    });
    grid.style.setProperty('--fn', clamp((p - .04) / .6).toFixed(3));
    // frases finais, uma depois da outra
    var f0 = clamp((p - .66) / .14), f1 = clamp((p - .76) / .14);
    [f0, f1].forEach(function(v, k){ var f = frases[k]; if(!f) return;
      f.style.opacity = v.toFixed(3); f.style.transform = 'translateY(' + ((1 - v) * 16).toFixed(1) + 'px)'; f.style.filter = v < 1 ? 'blur(' + ((1 - v) * 4).toFixed(1) + 'px)' : ''; });
  }
  function pedir(){ if(!tick){ tick = true; requestAnimationFrame(atualizar); } }

  function modo(){
    var ligar = desk.matches && !reduzir;
    var estava = site.classList.contains('yz-pin');
    site.classList.toggle('yz-pin', ligar);
    if(!ligar){
      if(estava) limpar();
      // sem o efeito fixo: frases entram em fade ao aparecer (celular) ou ficam visíveis (movimento reduzido)
      if(!reduzir && frases.length && 'IntersectionObserver' in window){
        site.classList.add('yz-fx');
        if(!io){ io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, {threshold:.4}); frases.forEach(function(f){ io.observe(f); }); }
      } else frases.forEach(function(f){ f.classList.add('in'); });
    } else { site.classList.remove('yz-fx'); pedir(); }
  }
  window.addEventListener('scroll', pedir, {passive:true});
  window.addEventListener('resize', pedir);
  if(desk.addEventListener) desk.addEventListener('change', modo);
  modo();
})();
