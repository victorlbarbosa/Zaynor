// Vídeo de fundo: toca sozinho e em loop. Um arquivo só, para todas as telas.
(function(){
  var v = document.getElementById('yzVideo');
  if(!v) return;
  var VELOCIDADE = 1; // 1 = normal, .5 = metade
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){ v.removeAttribute('autoplay'); v.pause(); return; }
  v.setAttribute('src', 'assets/zaynor-background-lp-loop-infinito.mp4');
  v.defaultPlaybackRate = v.playbackRate = VELOCIDADE;
  var p = v.play(); if(p && p.catch) p.catch(function(){ document.addEventListener('touchstart', function(){ v.play(); }, {once:true}); });
})();
