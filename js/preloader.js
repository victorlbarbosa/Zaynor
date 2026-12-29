/*
 * Preloader da Zaynor — logo "Z" em 3 peças que convergem para o centro.
 *
 * Como funciona:
 *  - render(p) desenha o quadro para um progresso p de 0 a 100 (scrub, sem tempo fixo).
 *  - Um loop com requestAnimationFrame calcula o alvo do progresso (simulado até ~90%,
 *    100% quando a página carrega) e suaviza o valor exibido com lerp.
 *  - 0–80%   : as peças saem de "estouradas" (grandes, borradas, fora do centro) e convergem.
 *  - 80–100% : pulso de glow, depois scale up + fade out do overlay.
 *
 * Markup e CSS críticos ficam inline no <head>/<body> do index.html (sem depender deste arquivo
 * para pintar o overlay). Sem GSAP: o scrub é simples o bastante para JS puro.
 *
 * Debug: abra a página com ?preloader=debug para controlar o progresso com um slider
 * (opcional: &p=80 para começar num ponto). No modo debug o storage de sessão é ignorado.
 */
(function () {
  'use strict';

  /* ================= AJUSTES (mexa aqui) ================= */
  var CFG = {
    // --- tempo (ms, contados do início do preloader) ---
    simMs: 2200,        // tempo para a simulação chegar a ~90%
    simTarget: 90,      // % máxima antes do evento load
    minMs: 1700,        // mais cedo que isso não libera o 100% (total real ≈ minMs + ~0,5s)
    maxMs: 2900,        // libera o 100% mesmo sem load (total real ≈ maxMs + ~0,5s)
    lerpSim: 6,         // suavização do contador enquanto sobe (maior = mais colado ao alvo)
    lerpFinish: 8,      // suavização no trecho final 90→100

    convergeAt: 70,     // % em que a logo está completa e centralizada
    exitAt: 90,         // % em que o pulso de glow termina; o contador segue até 100
    flyMs: 1400,        // duração do voo da logo até o navbar, depois do 100% (ms)
    revealMs: 900,      // duração do 'desfoque → nítido' que revela a página ao pousar (ms)

    // --- visual da convergência ---
    blur: 6,            // desfoque inicial em unidades do SVG (o efeito real é × escala)
    minOpacity: 0.1,    // opacidade das peças em 0%
    glowBase: 4.5,       // intensidade do glow com a logo pronta
    glowPulse: 6,        // quanto o glow cresce no pulso (80–100%)

    // --- peças: escala inicial e deslocamento inicial (unidades do SVG, viewBox 210×140) ---
    // delay (0–0.4) escalona a chegada; todas terminam em 80%.
    pieces: {
      top:    { scale: 5.0, dx: -280, dy: -190, delay: 0    },
      diag:   { scale: 4.2, dx:  240, dy:  -70, delay: 0.08 },
      bottom: { scale: 5.8, dx:  260, dy:  200, delay: 0.16 }
    }
    // Cores: variáveis CSS --pl-* no <style> do index.html.
  };

  var STORAGE_KEY = 'yzPreloader';
  var root = document.documentElement;
  var overlay = document.getElementById('yzPreloader');
  if (!overlay) { root.classList.remove('yz-pl-lock'); return; }

  var params = new URLSearchParams(location.search);
  var DEBUG = params.get('preloader') === 'debug';
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Já mostrou nesta sessão? (o script inline do <head> também checa, para evitar flash)
  if (!DEBUG && root.classList.contains('yz-pl-off')) return;
  try { if (!DEBUG) sessionStorage.setItem(STORAGE_KEY, '1'); } catch (e) {}

  var logo = overlay.querySelector('#yzplLogo');
  var counter = overlay.querySelector('#yzplCount');
  var CX = 105, CY = 70; // centro do viewBox

  // Referências por peça: grupo (transform) + nós de blur/glow do filtro
  var pieces = Object.keys(CFG.pieces).map(function (name) {
    var g = overlay.querySelector('[data-piece="' + name + '"]');
    return {
      cfg: CFG.pieces[name],
      g: g,
      blur: overlay.querySelector('#yzplBlur-' + name),
      glow: overlay.querySelector('#yzplGlow-' + name)
    };
  });

  /* ---------- utilidades ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOut3(x) { return 1 - Math.pow(1 - x, 3); }        // power3.out
  function easeInOut(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function setLock(on) { root.classList.toggle('yz-pl-lock', on); }

  /* ---------- quadro para um progresso p (0–100) ---------- */
  var lastShownInt = -1;
  function render(p) {
    p = clamp(p, 0, 100);
    var t = clamp(p / CFG.convergeAt, 0, 1);   // fase de convergência
    var pulse = Math.sin(clamp((p - CFG.convergeAt) / (CFG.exitAt - CFG.convergeAt), 0, 1) * Math.PI); // 0→1→0

    pieces.forEach(function (pc) {
      var c = pc.cfg;
      var lt = clamp((t - c.delay) / (1 - c.delay), 0, 1);
      var e = easeOut3(lt), inv = 1 - e;
      var s = 1 + (c.scale - 1) * inv;
      var x = CX + c.dx * inv, y = CY + c.dy * inv;
      pc.g.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') scale(' + s.toFixed(3) + ') translate(' + (-CX) + ' ' + (-CY) + ')');
      pc.g.setAttribute('opacity', (CFG.minOpacity + (1 - CFG.minOpacity) * e).toFixed(3));
      pc.blur.setAttribute('stdDeviation', (CFG.blur * inv).toFixed(2));
      pc.glow.setAttribute('stdDeviation', (CFG.glowBase * e + CFG.glowPulse * pulse).toFixed(2));
    });

    // Contador (texto só muda quando o inteiro muda)
    var n = Math.round(p);
    if (n !== lastShownInt) { counter.textContent = n + '%'; lastShownInt = n; }
  }

  /* ---------- voo: a logo flutua do centro até o lugar dela no navbar ---------- */
  var svg = overlay.querySelector('svg');
  var BBOX_CY = 75 / 140;          // centro vertical do desenho dentro do viewBox
  function fly(done) {
    var target = document.querySelector('.yz-nav-logo');
    var r = svg.getBoundingClientRect();
    if (!target || !r.width) { overlay.classList.add('yz-pl-flying', 'yz-pl-landing'); setTimeout(done, CFG.revealMs); return; }
    var n = target.getBoundingClientRect();
    // O "Z" ocupa o canto esquerdo da imagem do navbar (~22% da largura, centro em ~12%/47%)
    var tw = n.height * 1.05, tcx = n.left + n.width * 0.058 + tw / 2 - n.height * 0.0, tcy = n.top + n.height * 0.47;
    var scale = tw / (r.width * 198 / 210);              // 198 = largura do Z no viewBox
    var dx = tcx - (r.left + r.width / 2), dy = tcy - (r.top + r.height * BBOX_CY);
    svg.style.transformOrigin = '50% ' + (BBOX_CY * 100) + '%';
    svg.style.transition = 'transform ' + CFG.flyMs + 'ms cubic-bezier(.45,.05,.2,1)';
    overlay.style.setProperty('--pl-fly', CFG.flyMs + 'ms');
    overlay.classList.add('yz-pl-flying');                // some o contador; o fundo segue opaco
    requestAnimationFrame(function () {
      svg.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + scale.toFixed(4) + ')';
    });
    setTimeout(function () {                              // pousou: a página é revelada (blur → nítido) e a logo se funde com a do navbar
      root.classList.add('yz-pl-landed');
      overlay.classList.add('yz-pl-landing');
      setTimeout(done, CFG.revealMs);
    }, CFG.flyMs);
  }
  function resetFly() {                                   // só usado no debug
    svg.style.transition = 'none'; svg.style.transform = '';
    overlay.classList.remove('yz-pl-flying', 'yz-pl-landing');
    root.classList.remove('yz-pl-landed');
  }

  function finish() {
    overlay.style.display = 'none';
    setLock(false);
    window.dispatchEvent(new Event('preloader:done'));
  }

  /* ---------- gate de carregamento: window load + fontes ---------- */
  var ready = false;
  var loaded = document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise(function (r) { window.addEventListener('load', r, { once: true }); });
  var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.all([loaded, fonts]).then(function () { ready = true; }, function () { ready = true; });

  /* ---------- modo debug: slider manual ---------- */
  if (DEBUG) {
    var start = clamp(parseFloat(params.get('p')) || 0, 0, 100);
    var panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:12px;padding:10px 16px;border-radius:12px;background:rgba(20,18,48,.92);border:1px solid rgba(255,255,255,.18);font:12px ui-monospace,Menlo,Consolas,monospace;color:#fff;';
    panel.innerHTML = '<span>progresso</span><input type="range" min="0" max="100" step="0.1" style="width:min(60vw,420px)"><output style="min-width:46px;text-align:right"></output><button type="button" style="padding:4px 10px;font:inherit;color:#fff;background:#1d2bff;border:0;border-radius:8px;cursor:pointer">▶ voo</button>';
    document.body.appendChild(panel);
    var range = panel.querySelector('input'), out = panel.querySelector('output');
    var apply = function (v) {
      render(v);
      out.textContent = v.toFixed(1) + '%';
      resetFly();
    };
    panel.querySelector('button').onclick = function () {
      range.value = 100; apply(100);
      setTimeout(function () { fly(function () {}); }, 50); // testa o voo (mexa no slider para voltar)
    };
    range.value = start;
    range.addEventListener('input', function () { apply(parseFloat(range.value)); });
    apply(start);
    return;
  }

  /* ---------- prefers-reduced-motion: só um fade simples ---------- */
  if (reduced) {
    render(CFG.convergeAt);
    counter.style.display = 'none';
    var t0 = performance.now();
    (function wait() {
      if ((ready && performance.now() - t0 > 500) || performance.now() - t0 > 1500) {
        overlay.style.transition = 'opacity .3s linear';
        overlay.style.opacity = '0';
        setTimeout(finish, 320);
      } else { requestAnimationFrame(wait); }
    })();
    return;
  }

  /* ---------- loop normal ---------- */
  var startT = performance.now(), last = startT, shown = 0;
  render(0);

  function tick(now) {
    var elapsed = now - startT;
    var dt = Math.min((now - last) / 1000, 0.05); last = now;

    // Alvo: sobe de forma contínua até ~90%; só libera o 100% após load + fontes
    var releasing = (ready && elapsed >= CFG.minMs) || elapsed >= CFG.maxMs;
    var sim = CFG.simTarget * Math.sin(Math.min(elapsed / CFG.simMs, 1) * Math.PI / 2);
    var target = releasing ? 100 : sim;

    // Lerp: o valor exibido persegue o alvo sem saltos (e nunca recua)
    var k = releasing ? CFG.lerpFinish : CFG.lerpSim;
    shown += (target - shown) * (1 - Math.exp(-dt * k));
    if (releasing && shown > 99.6) shown = 100;

    render(shown);
    if (shown >= 100) { setTimeout(function () { fly(finish); }, 250); } else requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
