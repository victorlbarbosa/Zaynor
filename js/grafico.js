// Gráfico que sobe, chega ao topo e recomeça
(function(){
  // Ajustes rápidos, em segundos
  var SUBIDA = 3.6, PAUSA = 1.4, SUMIR = .5;
  var svg = document.getElementById('yzGrafico');
  if(!svg) return;
  var corte = svg.querySelector('#yzCorte rect'), ponta = svg.querySelector('.yz-ponta'), onda = svg.querySelector('.yz-onda');
  var grupo = svg.querySelector('g');
  // números que sobem junto com a linha; o valor final é o que está escrito no HTML
  var contas = Array.prototype.map.call(document.querySelectorAll('.yz-conta'), function(el){
    var m = el.textContent.trim().match(/^([\d,]+)(.*)$/);
    el.style.fontVariantNumeric = 'tabular-nums';
    return {el: el, fim: parseFloat(m[1].replace(',', '.')), casas: (m[1].split(',')[1] || '').length, sufixo: m[2]};
  });
  var pts = svg.querySelector('polyline').getAttribute('points').trim().split(/\s+/).map(function(p){ return p.split(',').map(Number); });
  var x0 = pts[0][0], x1 = pts[pts.length - 1][0];
  function altura(x){
    for(var i = 1; i < pts.length; i++) if(x <= pts[i][0]){
      var a = pts[i - 1], b = pts[i];
      return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    }
    return pts[pts.length - 1][1];
  }
  function desenhar(s){
    var total = SUBIDA + PAUSA + SUMIR; s = s % total;
    var q = Math.min(1, s / SUBIDA); q = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
    var x = x0 + (x1 - x0) * q, y = altura(x), esticado = svg.clientWidth / 300 || 1;
    var some = Math.max(0, (s - SUBIDA - PAUSA) / SUMIR), op = Math.min(1 - some, Math.min(1, s / .25));
    contas.forEach(function(n){
      var txt = (n.fim * q * (1 - some)).toFixed(n.casas).replace('.', ',') + n.sufixo;
      if(n.el.textContent !== txt) n.el.textContent = txt;
    });
    corte.setAttribute('width', x + 10 + (q >= 1 ? 20 : 0));
    var pulso = s > SUBIDA ? (s - SUBIDA) / .7 % 1 : s * 1.2 % 1, ro = 7 + pulso * 9;
    [[ponta, 5.5], [onda, ro]].forEach(function(e){
      e[0].setAttribute('cx', x); e[0].setAttribute('cy', y);
      e[0].setAttribute('rx', e[1] / esticado); e[0].setAttribute('ry', e[1]); // compensa o esticado: bolinha redonda
    });
    grupo.style.opacity = ponta.style.opacity = op;
    onda.style.opacity = op * (1 - pulso);
  }
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){ desenhar(SUBIDA); return; }
  var visivel = false, pedido = 0, inicio = 0;
  function ciclo(ms){
    pedido = 0;
    if(!visivel) return;
    if(!inicio) inicio = ms;
    desenhar((ms - inicio) / 1000);
    pedido = requestAnimationFrame(ciclo);
  }
  // Começa do zero sempre que o gráfico entra na tela
  new IntersectionObserver(function(e){
    var v = e[e.length - 1].isIntersecting;
    if(v && !visivel) inicio = 0;
    visivel = v;
    if(v && !pedido) pedido = requestAnimationFrame(ciclo);
  }, {threshold: .3}).observe(svg);
})();
