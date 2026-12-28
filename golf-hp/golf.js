/* ゴルフのホームページ制作（golf-hp/）の動き。3D の中身は scene.js、フォームは ../assets/toiawase.js、悩みの道具と動画は ../assets/hp.js */
(function () {
  var $ = function (s, b) { return (b || document).querySelector(s); }, $$ = function (s, b) { return [].slice.call((b || document).querySelectorAll(s)); };
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, cl = function (v) { return Math.min(1, Math.max(0, v)); }, seg = function (p, a, b) { return cl((p - a) / (b - a)); };

  /* 最初の表示が出たら、後回しにした区切りを上から1つずつ戻す（html.saki。golf.css の末尾） */
  if (root.classList.contains('saki')) (function () {
    var done = false;
    function start() {
      if (done) return; done = true; var L = $$('main>section, footer'), i = 0;
      (function f() { var t = performance.now(); while (i < L.length && performance.now() - t < 12) { L[i].classList.add('ato'); void L[i].offsetHeight; i++; } if (i < L.length) return void setTimeout(f, 0); root.classList.remove('saki'); L.forEach(function (e) { e.classList.remove('ato'); }); })();
    }
    requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(start, 0); }); }); setTimeout(start, 2500);
  })();

  /* 上の帯・下の帯：下へ送ると隠れ、戻すと出る */
  var ly = scrollY, fm = $('#soudan'), fl = $('.hikou');
  function bars() {
    var y = scrollY; if (Math.abs(y - ly) > 4) { root.classList.toggle('dn', y > ly && y > 120); ly = y; }
    root.classList.toggle('up', y > (fl && !fl.classList.contains('flat') ? fl.offsetHeight - 80 - innerHeight * .8 : innerHeight * .7));
    var r = fm ? fm.getBoundingClientRect() : { top: 9e9 }; root.classList.toggle('mid', y > (fl && !fl.classList.contains('flat') ? fl.offsetHeight - innerHeight * .4 : innerHeight * .8) && r.top > innerHeight * .75);
  }
  addEventListener('scroll', bars, { passive: true }); bars();

  if ('IntersectionObserver' in window && !reduce) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -5% 0px' }); $$('.rv').forEach(function (e) { io.observe(e); }); } else $$('.rv').forEach(function (e) { e.classList.add('in'); });

  /* 打ってから、カップに入るまで */
  (function () {
    if (!fl) return;
    var c = navigator.connection || {}, cv = $('canvas', fl), pin = $('.pin', fl), chs = $$('.ch', fl).map(function (e) { return { e: e, a: +e.dataset.a, b: +e.dataset.b }; }), yd = $('.yd', fl), yn = $('#ydn'), yh = $('#ydh'), q = $('#q'), qs = q ? q.dataset.t : '', G = null, cur = 0, vis = true, raf = 0, dpr, slow = 0, last = 0, n = 0, auto = 0;
    function webgl() { try { var x = document.createElement('canvas').getContext('webgl'); return !!x; } catch (e) { return false; } }
    function flat() { fl.classList.add('flat'); if (q) q.textContent = qs; bars(); }
    if (reduce || c.saveData || !webgl()) { flat(); return; }
    var mobile = innerWidth < 820, len = function () { return fl.offsetHeight - pin.offsetHeight * 1.8; }, tgt = function () { return cl((scrollY - fl.offsetTop) / Math.max(1, len())); };
    function ui(p) {
      pin.style.setProperty('--h', (1 - seg(p, .012, .05)).toFixed(3)); pin.style.setProperty('--y', (seg(p, .056, .08) * (1 - seg(p, .942, .957))).toFixed(3)); pin.style.setProperty('--k', seg(p, .965, .995).toFixed(3)); fl.classList.toggle('off', p > .04);
      chs.forEach(function (x) { x.e.classList.toggle('on', p >= x.a && p < x.b); });
      if (q) q.textContent = qs.slice(0, Math.round(seg(p, .115, .19) * qs.length));
      if (G) { var i = G.info(p); yn.textContent = Math.round(i.yd); yh.textContent = Math.round(i.h * 1.094); } yd.classList.toggle('ko', p > (innerHeight < 500 && innerWidth > innerHeight ? .645 : mobile ? .6 : .622)); yd.classList.toggle('zn', p > .855); yd.classList.toggle('go', p > .765); yd.style.visibility = p > .957 ? 'hidden' : '';
    }
    function size() { mobile = innerWidth < 820; dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(3.2e6 / Math.max(1, pin.clientWidth * pin.clientHeight))); if (G) G.resize(pin.clientWidth, pin.clientHeight, dpr); }
    function loop(t) {
      raf = 0; if (!vis) return; var g = tgt(), d = g - cur, dt = t - last; last = t; n++;
      cur = Math.abs(d) < .0002 ? g : cur + d * (1 - Math.pow(.86, Math.min(4, dt / 16.7 || 1))); ui(cur);
      if (G) { if (cur !== g || n % 2) { G.set(cur); G.render(3 + (t - G.t0) / 1000); }
        if (dt > 34 && dt < 400) slow++; else if (slow > 0) slow -= .5; if (slow > 26 && dpr > .6) { dpr = Math.max(.6, dpr - .3); slow = 0; G.resize(pin.clientWidth, pin.clientHeight, dpr); } }
      raf = requestAnimationFrame(loop);
    }
    function go() { if (!raf && vis) raf = requestAnimationFrame(loop); }
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) { last = performance.now(); go(); } }).observe(fl);
    var W0 = innerWidth; addEventListener('resize', function () { if (innerWidth !== W0 || !mobile) { W0 = innerWidth; size(); } });
    function js(u) { return new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = ng; document.head.appendChild(s); }); }
    function load() {
      js('../assets/vendor/three-r128.min.js').then(function () { return js('scene.js'); }).then(function () {
        G = window.GolfScene.create(cv, { mobile: mobile }); if (!G) throw 0; size(); G.t0 = performance.now(); G.set(cur); G.render(3); requestAnimationFrame(function () { fl.classList.add('on'); go(); });
        cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); G = null; fl.classList.remove('on'); });
      }).catch(function (e) { console.warn('3D を出せないため、写真で見せます', e); G = null; });
    }
    if (document.readyState === 'complete') load(); else addEventListener('load', function () { setTimeout(load, 60); });

    /* 「打ってみる」：入る所まで自動で送る。さわったら止める */
    function stop() { if (auto) { cancelAnimationFrame(auto); auto = 0; } }
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (k) { addEventListener(k, stop, { passive: true }); });
    var b = $('.utsu', fl); if (b) b.addEventListener('click', function () {
      stop(); var a = scrollY, e = fl.offsetTop + len() * .932, t0 = 0, T = 10500;
      function f(t) { if (!t0) t0 = t; var k = cl((t - t0) / T), s = k < .06 ? k * k / .06 * .5 : k - .03, z = s / .97; scrollTo(0, a + (e - a) * cl(z)); auto = k < 1 ? requestAnimationFrame(f) : 0; if (k >= 1) setTimeout(function () { var n = $('.ch.go .bt', fl); if (n && document.activeElement !== n) n.focus({ preventScroll: true, focusVisible: false }); }, 900); }
      setTimeout(function () { auto = requestAnimationFrame(f); }, 30);
    });
    go();
  })();

  /* 古いHP⇔新しいHP：最初に見えたとき、1回だけ動かして見せる */
  $$('.henkan').forEach(function (h) {
    var r = $('input', h); if (!r || reduce || !('IntersectionObserver' in window)) return; var done = false; r.addEventListener('pointerdown', function () { done = true; });
    var o = new IntersectionObserver(function (e) { if (!e[0].isIntersecting) return; o.disconnect(); var t0 = 0; requestAnimationFrame(function f(t) { if (done) return; if (!t0) t0 = t; var k = cl((t - t0) / 3200), x = 96 - 74 * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2) + 32 * seg(k, .72, 1); r.value = x; h.style.setProperty('--x', x.toFixed(1) + '%'); if (k < 1) requestAnimationFrame(f); }); }, { threshold: .5 }); o.observe(h);
  });

  /* 悩みの道具：2つ以上選んだら、全部まとめて届くことを添える */
  $$('[data-sira]').forEach(function (b) { b.addEventListener('change', function () { var n = $$('input:checked', b).length; if (n < 2) return; var e = document.createElement('p'); e.textContent = '下のボタンを押すと、選んだ' + n + 'つを相談の文に入れます。'; e.style.color = 'inherit'; $('.ans', b).appendChild(e); }); });

  /* 流れの図：球が道に沿って進む */
  (function () {
    var p = $('#michi'), b = $('#tama'), k = $('#ato'); if (!p) return; var L = p.getTotalLength(), v = p.closest('svg');
    function f() { var r = v.getBoundingClientRect(), t = reduce ? 1 : cl((innerHeight * .86 - r.top) / (innerHeight * .74)), q = p.getPointAtLength(L * t); b.setAttribute('cx', q.x); b.setAttribute('cy', q.y); k.style.strokeDasharray = L; k.style.strokeDashoffset = L * (1 - t); }
    addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
  })();

  /* 業態別ページの道具：ボタンで中身を入れ替える */
  $$('[data-kae]').forEach(function (b) {
    var D = JSON.parse($('script[type="application/json"]', b).textContent), o = $('.out', b), bs = $$('.bs button, .koyomi button', b);
    function show(i) { bs.forEach(function (x, n) { x.setAttribute('aria-pressed', n === i); }); var d = D[i]; o.innerHTML = ''; var h = document.createElement('b'); h.innerHTML = d[0]; o.appendChild(h); if (Array.isArray(d[1])) { var l = document.createElement('ol'); d[1].forEach(function (t) { var e = document.createElement('li'); e.textContent = t; l.appendChild(e); }); o.appendChild(l); } else { var e = document.createElement('p'); e.textContent = d[1]; o.appendChild(e); } }
    bs.forEach(function (x, i) { x.addEventListener('click', function () { show(i); }); }); show(+b.dataset.kae || 0);
  });
  var kb = $('#kara'); if (kb) { var I = $$('input', kb), f = function () { var v = I.map(function (x) { return +x.value; }); I.forEach(function (x, i) { $('output', x.parentNode).firstChild.nodeValue = v[i]; }); $('#kei').firstChild.nodeValue = Math.round(v[0] * v[1] * 30 * (1 - v[2] / 100)).toLocaleString('ja-JP'); }; I.forEach(function (x) { x.addEventListener('input', f); }); f(); }
  var ek = $('#eigyo'); if (ek) { var A = $$('input', ek), g = function () { var o = +A[0].value, c = +A[1].value, d = new Date(), h = d.getHours() + d.getMinutes() / 60; if (c <= o) { c = o + 1; A[1].value = c; } $('output', A[0].parentNode).firstChild.nodeValue = o; $('output', A[1].parentNode).firstChild.nodeValue = c; var k = h < o ? h + 24 : h, on = k < c, l = Math.floor((c - k) * 60); $('#ima').innerHTML = on ? (l < 60 ? 'あと' + l + '分で、<br />閉まります。' : 'いま、<wbr />開いて<wbr />います。<br />' + (c > 24 ? '深夜' + (c - 24) : c) + '時まで。') : (h < o ? '今日は' : '明日は') + o + '時に、<br />開きます。'; }; A.forEach(function (x) { x.addEventListener('input', g); }); g(); setInterval(g, 30000); }
})();
