/* ゴルフの記事（golf-hp/blog/）の動き：目次の球・確かめる一覧の数・一覧のしぼり込み。共通の動きは ../golf.js */
(function () {
  var $ = function (s, b) { return (b || document).querySelector(s); }, $$ = function (s, b) { return [].slice.call((b || document).querySelectorAll(s)); };

  /* 目次：読んでいる所まで、球が転がる */
  (function () {
    var mk = $('.mk'), ol = mk && $('ol', mk), A = ol ? $$('a', ol) : [], H = A.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }); if (!A.length) return;
    var t = document.createElement('span'); t.className = 'tm'; t.setAttribute('aria-hidden', 'true'); ol.insertBefore(t, ol.firstChild); var cur = -1, w = 0;
    function f() {
      w = 0; var i = 0, y = innerHeight * .32; for (var n = 0; n < H.length; n++) if (H[n] && H[n].getBoundingClientRect().top <= y) i = n;
      if (i !== cur) { if (A[cur]) A[cur].removeAttribute('aria-current'); cur = i; A[i].setAttribute('aria-current', 'true'); if (innerWidth > 1100) { var b = A[i].offsetTop, h = A[i].offsetHeight; if (b < mk.scrollTop + 40) mk.scrollTop = Math.max(0, b - 60); else if (b + h > mk.scrollTop + mk.clientHeight - 20) mk.scrollTop = b + h - mk.clientHeight + 60; } }
      t.style.transform = 'translateY(' + (A[cur].offsetTop + 12) + 'px)';
    }
    addEventListener('scroll', function () { if (!w) w = requestAnimationFrame(f); }, { passive: true }); addEventListener('resize', f); f();
    A.forEach(function (a) { a.addEventListener('click', function () { if (innerWidth <= 1100) mk.removeAttribute('open'); }); });
  })();

  /* 確かめる一覧：付けた数を出し、この端末に覚えておく */
  $$('.cks').forEach(function (u, n) {
    var I = $$('input', u), key = 'golf-kiji:' + location.pathname.split('/').pop() + ':' + n, sv = ''; try { sv = localStorage.getItem(key) || ''; } catch (e) { }
    I.forEach(function (x, i) { x.checked = sv[i] === '1'; });
    var p = document.createElement('p'); p.className = I.length > 9 ? 'ckn futa' : 'ckn';   /* 2けたになっても行が増えないように、場所を取っておく */
    p.setAttribute('aria-live', 'polite'); u.parentNode.insertBefore(p, u.nextSibling);
    function f() { var k = I.filter(function (x) { return x.checked; }).length; p.innerHTML = '<span>' + I.length + '項目のうち <b>' + k + '</b> 項目、できています。</span><span>付けた印は、この端末に残ります。</span>'; }
    u.addEventListener('change', function () { f(); try { localStorage.setItem(key, I.map(function (x) { return x.checked ? 1 : 0; }).join('')); } catch (e) { } }); f();
  });

  /* 一覧：業態でしぼる。最初は12本、あとは「もっと見る」 */
  (function () {
    var box = $('.kg0'), B = $$('.ks0 button'); if (!box) return; var L = $$('.ki', box), mo = $('.mo', box.parentNode), lim = (history.state && +history.state.lim) || 12, g = new URLSearchParams(location.search).get('g') || '';   /* 記事から戻ったときは、増やした数のまま見せる */
    if (!B.some(function (b) { return b.dataset.g === g; })) g = '';
    function f() { var n = 0; L.forEach(function (e) { var ok = !g || e.dataset.g === g; if (ok) n++; e.hidden = !ok || n > lim; }); B.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.g === g); }); mo.hidden = n <= lim; }
    B.forEach(function (b) { b.addEventListener('click', function () { g = b.dataset.g; lim = 12; f(); try { history.replaceState(null, '', g ? '?g=' + g : location.pathname); } catch (e) { } }); });
    $('button', mo).addEventListener('click', function () { var o = L.filter(function (e) { return !e.hidden; }).length; lim += 12; f(); try { history.replaceState({ lim: lim }, ''); } catch (e) { } var nx = L.filter(function (e) { return !e.hidden; })[o]; if (nx) nx.focus({ preventScroll: true }); }); f();
  })();
})();
