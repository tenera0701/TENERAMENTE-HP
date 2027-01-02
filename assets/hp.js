/* キャンペーンの一言。終わったら CAMP を '' にすれば、業種別ページ・見本の一覧・ゴルフのサイトからまとめて消える。
   data-camp="…" に文がある所は、消えるかわりにその文になる。data-camp-dake は、キャンペーンの間だけ見せる所。
   ゴルフのサイト（golf-hp/）は、同じ文を HTML にも直に書いてある（JavaScript を動かさない検索やAIにも伝わるように）。CAMP を変えて送れば、翌朝の公開のときに scripts/build-golf-blog.js が HTML もそろえる。
   （lp-hplp.html・homepage-seisaku-nagoya.html・lp-milpage.html の本文は別に直す） */
(function () {
  var CAMP = 'いまは新規事業キャンペーンで、制作費は0円です（受付数に限りがあります）。';
  document.querySelectorAll('[data-camp]').forEach(function (e) { if (CAMP) { if (e.textContent !== CAMP) e.textContent = CAMP; } else if (e.dataset.camp) e.textContent = e.dataset.camp; else e.remove(); });
  document.querySelectorAll('[data-camp-dake]').forEach(function (e) { e.hidden = !CAMP; });
})();

/* 押して確かめる道具：当てはまる物を押すと、その場で答えが出る。相談フォームにも内容が入る */
(function () {
  document.querySelectorAll('[data-sira]').forEach(function (b) {
    var a = b.querySelector('.ans'), ins = [].slice.call(b.querySelectorAll('input')), h = a.innerHTML;
    b.addEventListener('change', function (e) {
      var on = ins.filter(function (i) { return i.checked; }), t = e.target.checked ? e.target : on[on.length - 1];
      if (!t) { a.innerHTML = h; return; }
      a.innerHTML = '<b></b><p></p>'; a.firstChild.textContent = t.dataset.h; a.lastChild.textContent = t.dataset.a;
    });
    var go = b.querySelector('[data-go]');
    if (go) go.addEventListener('click', function () {
      var m = document.querySelector('[data-mini-form] textarea'), on = ins.filter(function (i) { return i.checked; });
      if (!m || (!on.length && !m.dataset.sira)) return;   /* 印を全部外して押したら、前に入れた文を消す */
      var x = on.length ? '当てはまったもの：' + on.map(function (i) { return i.parentNode.textContent.trim(); }).join('／') : '', mae = (m.dataset.sira ? m.value.replace(m.dataset.sira, '') : m.value).trim();
      m.value = mae && x ? mae + '\n' + x : mae || x; m.dataset.sira = x;
    });
  });
  document.querySelectorAll('.henkan input').forEach(function (r) { r.addEventListener('input', function () { r.parentNode.style.setProperty('--x', r.value + '%'); }); });
})();

/* 動く見本：画面に入ったら動画を読み込んで流し、外れたら止める。
   通信量を抑える設定・動きを減らす設定の人には、写真のまま見せる */
(function () {
  var box = [].slice.call(document.querySelectorAll('.mv[data-v]')), c = navigator.connection || {};
  if (!box.length || c.saveData || /2g/.test(c.effectiveType || '') || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  function on(b) {
    var v = b.querySelector('video');
    if (!v) { v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true'); v.preload = 'auto'; v.src = innerWidth <= 760 ? b.dataset.v.replace('.mp4', '-m.mp4') : b.dataset.v; v.addEventListener('playing', function () { b.classList.add('on'); }); b.appendChild(v); }
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) on(e.target); else { var v = e.target.querySelector('video'); if (v) v.pause(); } }); }, { threshold: .45 });
  var go = function () { box.forEach(function (b) { io.observe(b); }); };
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
})();
