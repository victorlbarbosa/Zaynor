function yzToggleMenu(){
  var p = document.getElementById('yzMobilePanel');
  var open = p.style.display === 'flex';
  p.style.display = open ? 'none' : 'flex';
  document.querySelectorAll('.yz-burger-l').forEach(function(l,i){
    if(!open){
      if(i===0) l.style.transform='translateY(7px) rotate(45deg)';
      if(i===1) l.style.opacity='0';
      if(i===2) l.style.transform='translateY(-7px) rotate(-45deg)';
    } else {
      l.style.transform=''; l.style.opacity='1';
    }
  });
}

// Carrossel dos cards de serviço (só age no celular; no desktop a lista não rola)
(function(){
  var lista = document.getElementById('yzCards'), dots = document.getElementById('yzDots');
  if(!lista || !dots) return;
  var cards = Array.prototype.slice.call(lista.children), atual = 1; // começa em Criação de Sites
  function irPara(i, suave){
    var c = cards[i];
    lista.scrollTo({left: c.offsetLeft - lista.offsetLeft - (lista.clientWidth - c.offsetWidth) / 2, behavior: suave ? 'smooth' : 'instant'});
  }
  function marcar(i){
    atual = i;
    botoes.forEach(function(b, n){ b.setAttribute('aria-current', n === i ? 'true' : 'false'); });
  }
  var botoes = cards.map(function(c, i){
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Ver ' + c.querySelector('h3').textContent);
    b.onclick = function(){ irPara(i, true); };
    dots.appendChild(b);
    return b;
  });
  lista.addEventListener('scroll', function(){
    var meio = lista.getBoundingClientRect().left + lista.clientWidth / 2, melhor = 0, menor = Infinity;
    cards.forEach(function(c, i){
      var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - meio);
      if(d < menor){ menor = d; melhor = i; }
    });
    if(melhor !== atual) marcar(melhor);
  }, {passive: true});
  var largura = window.innerWidth;
  window.addEventListener('resize', function(){
    if(window.innerWidth !== largura){ largura = window.innerWidth; irPara(atual, false); }
  });
  marcar(1);
  irPara(1, false);
})();

// Menu: acende o item da seção que está na tela e fecha o painel do celular ao tocar
(function(){
  var links = Array.prototype.slice.call(document.querySelectorAll('.yz-nav-links a, .yz-mobile-panel a[href^="#"]'));
  var secoes = [];
  document.querySelectorAll('.yz-nav-links a').forEach(function(a){ var s = document.querySelector(a.getAttribute('href')); if(s) secoes.push(s); });
  var atual = '', pedido = 0;
  function atualizar(){
    pedido = 0;
    var linha = window.innerHeight * .4, id = secoes[0].id;
    secoes.forEach(function(s){ if(s.getBoundingClientRect().top <= linha) id = s.id; });
    if(id === atual) return;
    atual = id;
    links.forEach(function(a){
      var sim = a.getAttribute('href') === '#' + id;
      a.classList.toggle('yz-ativo', sim);
      if(sim) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', function(){ if(!pedido) pedido = requestAnimationFrame(atualizar); }, {passive: true});
  atualizar();
  document.querySelectorAll('.yz-mobile-panel a').forEach(function(a){ a.addEventListener('click', function(){ yzToggleMenu(); }); });
})();
