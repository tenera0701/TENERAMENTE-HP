/* ゴルフのホームページ制作（golf-hp/）の動き。3D の中身は scene.js、フォームは ../assets/toiawase.js、悩みの道具と動画は ../assets/hp.js */
(function () {
  var $ = function (s, b) { return (b || document).querySelector(s); }, $$ = function (s, b) { return [].slice.call((b || document).querySelectorAll(s)); };
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, cl = function (v) { return Math.min(1, Math.max(0, v)); }, seg = function (p, a, b) { return cl((p - a) / (b - a)); };

  /* 画面で作る文の「1万円」「36か月」を、途中で折らない（iPhone は言葉の切れ目で折る機能が無い。元からある文は scripts/build-golf-blog.js が包む） */
  var nb = function (t) { return t.replace(/\d[\d,.]*(?:万|千|億)?(?:円|人|か月|か所|時間|分|回|枚|つ|日|年|時)(?:から|まで|目)?/g, '<span class="nb">$&</span>'); };

  /* 最初の表示が出たら、後回しにした区切りを上から1つずつ戻す（html.saki。golf.css の末尾） */
  if (root.classList.contains('saki')) (function () {
    var done = false;
    function start() {
      if (done) return; done = true; var L = $$('.kb>*, main>section, footer'), i = 0;
      (function f() { var t = performance.now(); while (i < L.length && performance.now() - t < 12) { L[i].classList.add('ato'); void L[i].offsetHeight; i++; } if (i < L.length) return void setTimeout(f, 0); root.classList.remove('saki'); L.forEach(function (e) { e.classList.remove('ato'); }); })();
    }
    requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(start, 0); }); }); setTimeout(start, 2500);
  })();

  /* 上の帯・下の帯：下へ送ると隠れ、戻すと出る */
  var ly = scrollY, fm = $('#soudan'), fl = $('.hikou');
  function bars() {
    var y = scrollY; if (Math.abs(y - ly) > 4) { root.classList.toggle('dn', y > ly && y > 120); ly = y; }
    root.classList.toggle('up', y > (fl && !fl.classList.contains('flat') ? fl.offsetHeight - 80 - innerHeight * .8 : 12)); /* 立体の場面が無いページは、少し送った所から帯に色を敷く（文字が重ならないように） */
    var r = fm ? fm.getBoundingClientRect() : { top: 9e9 }; root.classList.toggle('mid', y > (fl && !fl.classList.contains('flat') ? fl.offsetHeight - innerHeight * .4 : innerHeight * .8) && r.top > innerHeight * .75);
  }
  addEventListener('scroll', bars, { passive: true }); bars();

  if ('IntersectionObserver' in window && !reduce) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -5% 0px' }); $$('.rv').forEach(function (e) { io.observe(e); }); } else $$('.rv').forEach(function (e) { e.classList.add('in'); });

  /* 打ってから、カップに入るまで */
  (function () {
    if (!fl) return;
    var c = navigator.connection || {}, cv = $('canvas', fl), pin = $('.pin', fl), chs = $$('.ch', fl).map(function (e) { return { e: e, a: +e.dataset.a, b: +e.dataset.b }; }), yd = $('.yd', fl), yn = $('#ydn'), yh = $('#ydh'), q = $('#q'), qs = q ? q.dataset.t : '', nx = fl.nextElementSibling, G = null, cur = 0, g0 = 0, vis = true, raf = 0, dpr, slow = 0, last = 0, n = 0, auto = 0;
    function webgl() { try { var x = document.createElement('canvas').getContext('webgl'); return !!x; } catch (e) { return false; } }
    function flat() { fl.classList.remove('on', 'off', 'tb'); fl.classList.add('flat'); ['--h', '--y', '--k'].forEach(function (k) { pin.style.removeProperty(k); }); if (q) q.textContent = qs; bars(); }
    /* 途中で3Dを出せなくなったとき：写真と文の並びに切り替える。読んでいた所は動かさない */
    function yame() {
      if (fl.classList.contains('flat')) return; var y = nx.getBoundingClientRect().top, naka = y > innerHeight * .5, o = chs.filter(function (x) { return cur >= x.a; }).pop(); stop(); flat();
      if (scrollY <= 4) return; var f = function () { scrollBy(0, !naka ? nx.getBoundingClientRect().top - y : o ? o.e.getBoundingClientRect().top - 110 : 0); }; f(); requestAnimationFrame(f);
    }
    if (reduce || c.saveData || !webgl()) { flat(); return; }
    var mobile = innerWidth < 820, len = function () { return fl.offsetHeight - pin.offsetHeight * 1.55; }, tgt = function () { return cl((scrollY - fl.offsetTop) / Math.max(1, len())); };
    function ui(p) {
      pin.style.setProperty('--h', (1 - seg(p, .012, .05)).toFixed(3)); pin.style.setProperty('--y', (seg(p, .056, .08) * (1 - seg(p, .942, .957))).toFixed(3)); pin.style.setProperty('--k', seg(p, .945, .975).toFixed(3)); fl.classList.toggle('off', p > .04); fl.classList.toggle('tb', p > .04 && p < .94);
      chs.forEach(function (x) { x.e.classList.toggle('on', p >= x.a && p < x.b); });
      if (q) q.textContent = qs.slice(0, Math.round(seg(p, .115, .19) * qs.length));
      if (G) { var i = G.info(p); yn.textContent = Math.round(i.yd); yh.textContent = Math.round(i.h * 1.094); } yd.classList.toggle('ko', p > (innerHeight < 500 && innerWidth > innerHeight ? .645 : mobile ? .6 : .622)); yd.classList.toggle('zn', p > .855); yd.classList.toggle('go', p > .765); yd.style.visibility = p > .957 ? 'hidden' : '';
    }
    function size() { mobile = innerWidth < 820; dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(3.2e6 / Math.max(1, pin.clientWidth * pin.clientHeight))); if (G) G.resize(pin.clientWidth, pin.clientHeight, dpr); }
    function loop(t) {
      raf = 0; if (!vis || fl.classList.contains('flat')) return; var g = g0 = tgt(), d = g - cur, dt = t - last; last = t; n++;
      cur = Math.abs(d) < .0002 ? g : cur + d * (1 - Math.pow(.86, Math.min(4, dt / 16.7 || 1))); ui(cur);
      if (G) { if (cur !== g || n % 2) { G.set(cur); G.render(3 + (t - G.t0) / 1000); }
        if (dt > 34 && dt < 400) slow++; else if (slow > 0) slow -= .5; if (slow > 26 && dpr > .6) { dpr = Math.max(.6, dpr - .3); slow = 0; G.resize(pin.clientWidth, pin.clientHeight, dpr); } }
      raf = requestAnimationFrame(loop);
    }
    function go() { if (!raf && vis) raf = requestAnimationFrame(loop); }
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) { last = performance.now(); go(); } }).observe(fl);
    var W0 = innerWidth; addEventListener('resize', function () {
      var m = innerWidth !== W0, k = g0; if (!m && mobile) return; W0 = innerWidth; size();
      if (m && k > 0 && k < 1 && !fl.classList.contains('flat')) { stop(); cur = k; scrollTo(0, fl.offsetTop + len() * k); }   /* 画面を回しても、見ていた場面のままにする */
    });
    function js(u) { return new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = ng; document.head.appendChild(s); }); }
    function load() {
      js('../assets/vendor/three-r128.min.js').then(function () { return js('scene.js'); }).then(function () {
        G = window.GolfScene.create(cv, { mobile: mobile }); if (!G) throw 0; size(); G.t0 = performance.now(); G.set(cur); G.render(3); requestAnimationFrame(function () { fl.classList.add('on'); go(); });
        cv.addEventListener('webglcontextlost', function () { G = null; yame(); });
      }).catch(function (e) { console.warn('3D を出せないため、写真で見せます', e); G = null; yame(); });
    }
    if (document.readyState === 'complete') load(); else addEventListener('load', function () { setTimeout(load, 60); });

    /* 「打ってみる」：入る所まで自動で送る。さわったら止める */
    function stop() { if (auto) { cancelAnimationFrame(auto); auto = 0; } }
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (k) { addEventListener(k, stop, { passive: true }); });
    var b = $('.utsu', fl); if (b) b.addEventListener('click', function () {
      stop(); var a = scrollY, e = fl.offsetTop + len() * .92, t0 = 0, T = 9000;
      function f(t) { if (!t0) t0 = t; var k = cl((t - t0) / T), s = k < .06 ? k * k / .06 * .5 : k - .03, z = s / .97; scrollTo(0, a + (e - a) * cl(z)); auto = k < 1 ? requestAnimationFrame(f) : 0; if (k >= 1) setTimeout(function () { var n = $('.ch.go .bt', fl); if (n && document.activeElement !== n) n.focus({ preventScroll: true, focusVisible: false }); }, 900); }
      setTimeout(function () { auto = requestAnimationFrame(f); }, 30);
    });
    /* 「とばす」：この場面の次の区切りへ */
    var tb = $('.tob', fl); if (tb) tb.addEventListener('click', function () { stop(); scrollTo(0, nx.getBoundingClientRect().top + scrollY); nx.tabIndex = -1; nx.focus({ preventScroll: true, focusVisible: false }); });
    go();
  })();

  /* 古いHPの絵の大きさ：「長さ÷長さ」を計算できない端末では、幅を測って合わせる（golf.css の .od .pg） */
  $$('.od .pg').forEach(function (g) { if (window.CSS && CSS.supports && CSS.supports('transform', 'scale(calc(100cqw/700px))')) return; var h = g.closest('.henkan'), f = function () { g.style.transform = 'scale(' + h.clientWidth / 700 + ')'; }; f(); addEventListener('resize', f); });

  /* 古いHP⇔新しいHP：最初に見えたとき、1回だけ動かして見せる */
  $$('.henkan').forEach(function (h) {
    var r = $('input', h); if (!r || reduce || !('IntersectionObserver' in window)) return; var done = false; r.addEventListener('pointerdown', function () { done = true; });
    var o = new IntersectionObserver(function (e) { if (!e[0].isIntersecting) return; o.disconnect(); var t0 = 0; requestAnimationFrame(function f(t) { if (done) return; if (!t0) t0 = t; var k = cl((t - t0) / 3200), x = 96 - 74 * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2) + 32 * seg(k, .72, 1); r.value = x; h.style.setProperty('--x', x.toFixed(1) + '%'); if (k < 1) requestAnimationFrame(f); }); }, { threshold: .5 }); o.observe(h);
  });

  /* 悩みの道具：2つ以上選んだら、全部まとめて届くことをボタンに書く（答えの欄に1行足すと、下の中身が動く） */
  $$('[data-sira]').forEach(function (b) { var t = $('.bt', b), s = t.textContent; b.addEventListener('change', function () { var n = $$('input:checked', b).length; t.textContent = n < 2 ? s : '選んだ' + n + 'つを、相談に入れる'; }); });

  /* 流れの図：球が道に沿って進む */
  (function () {
    var p = $('#michi'), b = $('#tama'), k = $('#ato'); if (!p) return; var L = p.getTotalLength(), v = p.closest('svg');
    function f() { var r = v.getBoundingClientRect(), t = reduce ? 1 : cl((innerHeight * .86 - r.top) / (innerHeight * .74)), q = p.getPointAtLength(L * t); b.setAttribute('cx', q.x); b.setAttribute('cy', q.y); k.style.strokeDasharray = L; k.style.strokeDashoffset = L * (1 - t); }
    addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
  })();

  /* 業態別ページの道具：ボタンで中身を入れ替える */
  $$('[data-kae]').forEach(function (b) {
    var D = JSON.parse($('script[type="application/json"]', b).textContent), o = $('.out', b), bs = $$('.bs button, .koyomi button', b);
    function show(i) { bs.forEach(function (x, n) { x.setAttribute('aria-pressed', n === i); }); var d = D[i]; o.innerHTML = ''; var h = document.createElement('b'); h.innerHTML = d[0]; o.appendChild(h); if (Array.isArray(d[1])) { var l = document.createElement('ol'); d[1].forEach(function (t) { var e = document.createElement('li'); e.innerHTML = nb(t); l.appendChild(e); }); o.appendChild(l); } else { var e = document.createElement('p'); e.innerHTML = nb(d[1]); o.appendChild(e); } }
    bs.forEach(function (x, i) { x.addEventListener('click', function () { show(i); }); }); show(+b.dataset.kae || 0);
  });
  var kb = $('#kara'); if (kb) { var I = $$('input', kb), f = function () { var v = I.map(function (x) { return +x.value; }); I.forEach(function (x, i) { $('output', x.parentNode).firstChild.nodeValue = v[i]; }); $('#kei').firstChild.nodeValue = Math.round(v[0] * v[1] * 30 * (1 - v[2] / 100)).toLocaleString('ja-JP'); }; I.forEach(function (x) { x.addEventListener('input', f); }); f(); }
  var ek = $('#eigyo'); if (ek) { var A = $$('input', ek), g = function () { var o = +A[0].value, c = +A[1].value, d = new Date(), h = d.getHours() + d.getMinutes() / 60; if (c <= o) { c = o + 1; A[1].value = c; } $('output', A[0].parentNode).firstChild.nodeValue = o; $('output', A[1].parentNode).firstChild.nodeValue = c; var k = h < o ? h + 24 : h, on = k < c, l = Math.floor((c - k) * 60); $('#ima').innerHTML = c - o > 23 ? '24時間、<br />開いて<wbr />います。' : on ? (l < 1 ? 'まもなく、<br />閉まります。' : l < 60 ? 'あと' + l + '分で、<br />閉まります。' : 'いま、<wbr />開いて<wbr />います。<br />' + (c > 24 ? '深夜' + (c - 24) : c) + '時まで。') : (h < o ? '今日は' : '明日は') + o + '時に、<br />開きます。'; }; A.forEach(function (x) { x.addEventListener('input', g); }); g(); setInterval(g, 30000); }

  /* スマホのメニュー：開いているあいだは後ろを止める。行き先を押す・Esc・外へ移ると閉じる */
  $$('.mnu').forEach(function (m) {
    function shut(f) { if (!m.open) return; m.open = false; root.classList.remove('mo'); if (f) $('summary', m).focus(); }
    m.addEventListener('toggle', function () { root.classList.toggle('mo', m.open); if (m.open) root.classList.remove('dn'); });
    $$('.gh a').forEach(function (a) { a.addEventListener('click', function () { shut(); }); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(true); });
    m.addEventListener('focusout', function (e) { if (e.relatedTarget && !m.contains(e.relatedTarget)) shut(); });
    matchMedia('(min-width:1101px)').addEventListener('change', function () { shut(); });
  });

  /* インドアゴルフ：月に何回から、会員のほうが安いか */
  var yen = function (v) { return Math.round(v).toLocaleString('ja-JP'); };
  var tk = $('#toku'); if (tk) { var T = $$('input', tk), tl = $$('#tokuli li'), tf = function () {
    var k = +T[0].value, t = +T[1].value, n = +T[2].value, m = Math.floor(k / t) + 1;
    T.forEach(function (x) { $('output', x.parentNode).firstChild.nodeValue = yen(+x.value); });
    $('#tokukei').innerHTML = m > 30 ? '<small>毎日来ても、1回だけのほうが安い</small>' : '<small>月</small>' + m + '<small>回から</small>';
    tl[0].innerHTML = nb(m > 30 ? '会費か、1回だけの料金を見直す目安です' : '「月' + m + '回から、会員がお得です」を、料金のいちばん上に');
    tl[1].innerHTML = nb('月' + n + (k / n < t ? '回なら、1回' + yen(k / n) + '円。1回だけの' + yen(t) + '円と並べて見せる' : '回だと、1回' + yen(k / n) + '円。' + (k / n > t ? '1回だけの' + yen(t) + '円のほうが安いと、正直に書く' : '1回だけの料金と同じだと、正直に書く')));
    tl[2].innerHTML = nb(m < 3 ? '体験に来た人へ、その場で会員の金額を見せる' : '月' + Math.min(30, m - 1) + '回までの人には、1回だけの料金をすすめる。入会のあとの行き違いを防げます');
  }; T.forEach(function (x) { x.addEventListener('input', tf); }); tf(); }

  /* 費用：3つの見積もりを、使う月数で比べる（数字はこの画面の中だけで使う） */
  var mm = $('#mitsumori'); if (mm) { var F = $$('fieldset', mm), rg = $('input[type=range]', mm), bl = $$('.bou li', mm), N = ['A', 'B', 'C'];
    /* 「30万」「1.5万」「30万5千」「約50,000円」「税込110,000円」「10万+税」「月額5,000円」「5,000円/月」「３０００」も読む。読めない字は null（直るまで、結論を出さない） */
    var U = { '億': 1e8, '千万': 1e7, '百万': 1e6, '十万': 1e5, '万': 1e4, '千': 1e3, '百': 100 }, yomu = function (v) {
      if (!v.trim()) return 0; if (/[,、]\d{1,2}[億万千百十]|\d\.\d{3}(?!\d*[億万千百十])/.test(v.normalize('NFKC').replace(/\s/g, ''))) return null;   /* 「1,5万」は15万と、「300.000」は300円と読みちがえるので、読まない */
      var s = v.normalize('NFKC').replace(/[\s,、]/g, '').replace(/^(?:[()¥\\]|金額?|税[込別抜][みき]?|約|およそ|毎月|(?:1[かヶカケヵ])?月[額々]?)+/, '').replace(/(?:[)+.〜~円\-−ー]|也|プラス|から|ほど|[くぐ]らい|程度|[(\/](?:1?[かヶカケヵ]|毎)?月?|(?:消費)?税[込別抜]?[みき]?)+$/, ''), t = 0;
      if (/^(無料|なし|無し|ゼロ)$/.test(s)) return 0; if (!/^(?:\d+(?:\.\d+)?|(?:\d+(?:\.\d+)?(?:億|千万|百万|十万|万|千|百))+(?:\d{3,})?)$/.test(s)) return null;
      var q = 1e9; s.replace(/(\d+(?:\.\d+)?)(億|千万|百万|十万|万|千|百)?/g, function (m, a, k) { var u = k ? U[k] : 1; if (u >= q) t = NaN; q = u; t += a * u; });   /* 単位が小さくなっていかない「2百50万」「3万 5万」は、読まない */
      return isNaN(t) ? null : Math.round(t);
    }, ng = function (n) { return n === null ? '数字で入れてください' : n > 99999999 ? '1億円より小さい額で' : ''; }, zei = function (v) { var z = v.normalize('NFKC').match(/税([込別抜])|(?:\+|プラス)(?:消費)?税/); return z ? z[1] === '込' ? '込' : '別' : ''; };
    var mf = function () {
      var V = F.map(function (f) { return $$('input', f).map(function (e) { return yomu(e.value); }); }), W = N.filter(function (n, i) { return V[i].some(ng); }), Z = $$('.yen input', mm).map(function (e) { return e._z; }), mz = Z.indexOf('込') >= 0 && Z.indexOf('別') >= 0;
      $('output', rg.parentNode).firstChild.nodeValue = rg.value; $('.bou', mm).hidden = !!(W.length || mz);
      if (W.length || mz) { var yn = V.some(function (v) { return v.indexOf(null) >= 0; }); $('.out b', mm).innerHTML = W.length ? '見積もり' + W.join('と') + 'の<wbr />金額を、<wbr />' + (yn ? '数字で<wbr />入れてください。' : '1億円より<wbr />小さい額に<wbr />してください。') : '税込と<wbr />税別が、<br />混ざって<wbr />います。'; var zn = function (z) { return N.filter(function (n, i) { return $$('input', F[i]).some(function (e) { return e._z === z; }); }); }, zk = zn('込'), zb = zn('別'), ry = zk.filter(function (n) { return zb.indexOf(n) >= 0; });
        $('.out p', mm).innerHTML = !W.length ? (ry.length ? '見積もり' + ry.join('と') + (ry.length > 1 ? 'は、それぞれの中で両方が使われています。' : 'の中で、両方が使われています。') : '見積もり' + zk.join('と') + 'は税込、' + zb.join('と') + 'は税別です。') + '<span class="nb">3社とも</span>、どちらかにそろえた金額で、入れ直してください。' : yn ? '<span class="nb">「30万」</span><span class="nb">「1万5千円」</span><span class="nb">「月額5,000円」</span>のような書き方も読めます。幅のある金額は、どちらか1つの数にしてください。' : ''; return; }
      var m = +rg.value, S = function (x) { return V.map(function (v) { return v[0] + v[1] * x; }); }, s = S(m), J = function (q) { var b = Math.min.apply(null, q); return N.filter(function (n, i) { return q[i] === b; }); }, lo = Math.min.apply(null, s), hi = Math.max.apply(null, s), w = J(s), sg = [];
      bl.forEach(function (l, i) { l.classList.toggle('sa', s[i] === lo && hi > 0); $('i', l).style.setProperty('--p', (hi ? Math.max(1, s[i] / hi * 100) : 1).toFixed(1) + '%'); $('em', l).innerHTML = yen(s[i]) + '<small>円</small>'; });
      for (var x = 6; x <= 60; x++) { var j = J(S(x)), c = sg[sg.length - 1], o = c ? c.n.filter(function (n) { return j.indexOf(n) >= 0; }) : []; if (o.length) c.n = o; else sg.push({ n: j, a: x }); }   /* 続けていちばん少ない会社をまとめる。入れ替わる月の同額は、前の会社に入れる */
      var nm = function (g) { return g.n.join('と'); };
      $('.out b', mm).innerHTML = !hi ? '金額を、<wbr />入れてください。' : m + 'か月なら、<br />' + (w.length > 2 ? 'どれも同じ。' : '見積もり' + w.join('と') + 'が<wbr />少ない。');
      $('.out p', mm).innerHTML = nb(!hi ? '' : sg.length < 2 ? (sg[0].n.length > 2 ? '6か月から60か月まで、どれも同じ金額です。' : '6か月から60か月まで、ずっと' + nm(sg[0]) + 'がいちばん少なくなります。') : sg.map(function (g, i) { return i < sg.length - 1 ? (g.a === sg[i + 1].a - 1 ? g.a + 'か月は' : g.a + 'か月から' + (sg[i + 1].a - 1) + 'か月は') + nm(g) : g.a + 'か月からは' + nm(g); }).join('、') + 'が、いちばん少なくなります。');
    };
    F.forEach(function (f) {
      var I = $$('input', f), y = document.createElement('span'); y.className = 'suji'; y.setAttribute('aria-live', 'polite'); f.appendChild(y);
      var miru = function (e) { var r = ng(yomu(e.value)); if (r) e.setAttribute('aria-invalid', 'true'); else e.removeAttribute('aria-invalid'); y.textContent = I.map(function (x) { return x.hasAttribute('aria-invalid') ? ng(yomu(x.value)) : ''; }).filter(Boolean)[0] || ''; return !r; };
      I.forEach(function (e) {
        var g = function (v) { if (v.isComposing) return; e._z = yomu(e.value) ? zei(e.value) : ''; if (e.hasAttribute('aria-invalid')) miru(e); mf(); };   /* 変換の途中は待つ。税込・税別と書いてあれば覚える（数字に直したあとも、混ざっていないかを見る） */
        e.addEventListener('input', g); e.addEventListener('compositionend', function () { g({}); });
        e.addEventListener('change', function () { if (miru(e)) e.value = yen(yomu(e.value)); mf(); });
      });
    }); rg.addEventListener('input', mf); mf();
    /* 動かす直前の高さを下限にする（答えが短くなっても、下の中身を動かさない）。幅が変わったら決め直す */
    var ot = $('.out', mm), iw = innerWidth; mm.addEventListener('input', function () { ot.style.minHeight = ot.getBoundingClientRect().height + 'px'; }, true); addEventListener('resize', function () { if (innerWidth !== iw) { iw = innerWidth; ot.style.minHeight = ''; } }); }

  /* リニューアル：8つの印から、次にすることを出す。相談の文にも入る */
  var jt = $('#jotai'); if (jt) { var JD = JSON.parse($('script', jt).textContent), jx = $$('input', jt), jh = $('.han', jt), on = function () { return jx.filter(function (e) { return e.checked; }); };
    jx.forEach(function (e) { e.addEventListener('change', function () { var s = on().reduce(function (a, c) { return a + +c.value; }, 0), d = JD[!s ? 0 : s < 3 ? 1 : s < 6 ? 2 : 3], o = $('ol', jh); $('b', jh).innerHTML = d[0]; o.textContent = ''; d[1].forEach(function (t) { var l = document.createElement('li'); l.innerHTML = nb(t); o.appendChild(l); }); }); });
    $('.bt', jh).addEventListener('click', function () { var m = $('[data-mini-form] textarea'), L = on(); if (!m || (!L.length && !m.dataset.sira)) return; var x = L.length ? '当てはまったもの：' + L.map(function (e) { return e.parentNode.textContent.trim(); }).join('／') : '', q = (m.dataset.sira ? m.value.replace(m.dataset.sira, '') : m.value).trim(); m.value = q && x ? q + '\n' + x : q || x; m.dataset.sira = x; }); }
})();
