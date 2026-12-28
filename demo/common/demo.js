/* 制作見本で共通に使う物：下の帯・スクロールの進み具合・出現・「見本です」の一言 */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement; root.classList.add('js');
  var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, v)); };
  var D = window.Demo = {
    reduce: reduce, clamp: clamp,
    lerp: function (a, b, t) { return a + (b - a) * t; },
    /* 全体の進み p のうち a〜b の区間だけを 0〜1 に引き直す */
    seg: function (p, a, b) { return clamp((p - a) / (b - a)); },
    ease: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    out: function (t) { return 1 - Math.pow(1 - t, 3); }
  };

  /* 下の帯 */
  var b = document.body, key = b.dataset.mihon || '', name = b.dataset.mihonName || '';
  var golf = /^golf-/.test(key), ie = { koumuten: '会社', machikoba: '会社', shika: '医院', 'golf-lesson': '教室', 'golf-course': 'ゴルフ場', 'golf-range': '練習場' }[key] || 'お店';
  var bar = document.createElement('div');
  bar.className = 'mihon'; bar.setAttribute('role', 'note');
  bar.innerHTML = '<b>制作見本</b><span><i class="full" style="font-style:normal">架空の' + ie + 'です。写真はAIで作った画像、料金や数字は例です。</i><i class="short" style="font-style:normal">' + (golf ? '架空・写真はAI・数字は例です' : '架空の' + ie + '・写真はAI・数字は例です') + '</i></span>' +
    (golf ? '<a href="../../golf-hp/#mihon">見本の一覧</a><a class="go" href="../../golf-hp/?mihon=' + encodeURIComponent(key) + '#soudan">相談する</a>'
      : '<a href="../../homepage-mihon.html">見本の一覧</a><a class="go" href="../../contact.html?svc=hp&mihon=' + encodeURIComponent(key) + '">相談する</a>');
  b.appendChild(bar);
  var toast = document.createElement('div'); toast.className = 'mihon-toast'; toast.setAttribute('role', 'status'); b.appendChild(toast);
  var tt; D.toast = function (t) { toast.textContent = t; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); }, 4200); };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-mihon-act]'); if (!a) return;
    e.preventDefault(); D.toast(a.dataset.mihonAct || 'これは見本です。実際のHPでは、ここからお店に届きます。');
  });

  /* 出現 */
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .18, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
  } else document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('in'); });

  /* スクロールの進み具合。scrub(要素, 関数) で、貼り付く区間の 0〜1 をなめらかに渡す */
  var S = [], running = false, vel = 0, lastY = scrollY;
  D.scrub = function (el, fn, soft) { if (!el) return; S.push({ el: el, fn: fn, cur: null, soft: soft === undefined ? .16 : soft }); kick(); };
  D.onFrame = function (fn) { S.push({ frame: fn }); };
  function target(s) { var st = s.el.querySelector(':scope > .pin') || s.el.firstElementChild, r = s.el.getBoundingClientRect(), h = st ? st.offsetHeight : innerHeight; return clamp(-r.top / Math.max(1, r.height - h)); }
  function tick() {
    var busy = false, y = scrollY; if (Math.abs(y - lastY) > 3) root.classList.toggle('dn', y > lastY && y > innerHeight * .6); vel += ((y - lastY) - vel) * .2; lastY = y; D.vel = vel;
    S.forEach(function (s) {
      if (s.frame) { s.frame(vel, y); return; }
      var t = target(s); if (s.cur === null || reduce || s.soft >= 1) { if (s.cur !== t) { s.cur = t; s.fn(t); } return; }
      var d = t - s.cur; if (Math.abs(d) > .0004) { s.cur += d * s.soft; busy = true; s.fn(s.cur); } else if (s.cur !== t) { s.cur = t; s.fn(t); }
    });
    if (busy || Math.abs(vel) > .05) requestAnimationFrame(tick); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', function () { S.forEach(function (s) { s.cur = null; }); kick(); });
  addEventListener('load', kick);
})();
