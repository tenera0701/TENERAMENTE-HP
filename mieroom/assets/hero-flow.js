/* ミエルーム — トップの3D（hero-flow.css と対。2026-12-24 作り直し）
   社長「この動画のデザインに変更して」（X の @tomoki_sbt の投稿。黒い空間に、作った画面を映した板が何枚も浮き、その手前に巨大な文字が重なる）。
   見せ方:
     最初        消えた黒いガラスの板が奥から1枚ずつ飛んできて、着いた順に画面が点く。板は全部ミエルームの実画面
     0 → 1 の途中  板がひるがえって横1列に並ぶ（少しだけ止まる）
     1 申込〜入金  （未入金一覧の行が浮き、申込 → 審査 → 契約 → 入金 の駅を玉が流れる）
     2 書類の自動作成（契約書・重説・取引台帳の書類が飛び出す）
     3 LINEマイページ（手前にお客様のスマホ）／4 拡張機能（手前に初期費用のお見積り）／5 MEO・AIO対策（Googleマップの順位の3Dグラフ）
     場面が進むと、主役の板は上へ抜け、奥に控えている次の板が手前に来る
   板の位置は、画面に対する割合（u・v＝0〜1、w＝幅、z＝奥行き）で決める。横長は INTRO・ROW・NEXT、縦長（スマホ）は INTRO_P・ROW_P・NEXT_P。
   画面の明るさは l（0＝消灯）。白い画面の上に白い文字が重なるので、最初の場面では暗めにしてある。
   カーソルに合わせてカメラと板が少し動き、主役の板の部品はカーソルの近くで持ち上がる。three.js r128（CDN）。
   画像は data-mf-assets（assets/ の場所）から読む。画像が届いていない板は、黒いガラスのまま浮かべておき、届いたら点ける。
   実画面の切り抜き位置は元画像のピクセルで決め打ち（画像を差し替えたら測り直す）。スマホ縦では、文字が読めるように画面の要所だけを切り抜いて大きく見せる。
   書類（契約書・重説・取引台帳）は実物の写しではなく、題名と罫線だけを描いた絵（実在の書類を載せないため）。
   WebGL が使えない・動きを減らす設定・three.js の読み込み失敗・一番上にいるうちに1枚目の画像が来ないときは .mf--static にする。
   .mf--static は、この3Dの各場面を写した静止画（assets/hero/still-0〜5.webp、スマホは still-0m〜5m.webp）と文章を縦に並べた見た目。
   3Dの画面を変えたら静止画も撮り直す（前のデザインに見えてしまうため。2026-12-22 社長「たまに前のデザインが表示される」）。
   すぐ静止画にしないよう、three.js は予備のサーバーからも取り、描画の準備は軽い設定で2回やり直し、描画が途中で切れたら3秒待って戻す。
   確認用: ?mfP=0〜5 でその場面に固定（0.5 で横1列）、?mfStatic で静止版、?mfDebug で window.__mf に中身を出す。 */
(function () {
  'use strict';
  var sec = document.querySelector('.mf');
  if (!sec) return;
  var stage = sec.querySelector('.mf-stage');
  var canvas = sec.querySelector('.mf-canvas');
  var QS = new URLSearchParams(location.search);
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LAST = 5;   // 最後の場面の番号（0 が最初の画面、1〜5 が独自機能）
  var FORCE_P = QS.has('mfP') ? Math.max(0, Math.min(LAST, parseFloat(QS.get('mfP')) || 0)) : null;

  // ここでは WebGL があるかだけを見る（試しに WebGL を作ると重い）。実際に作れなかったときは、下の init の中で静止版にする
  function webglOK() { return !!window.WebGLRenderingContext; }
  if (REDUCED || !webglOK() || QS.has('mfStatic')) { sec.classList.add('mf--static'); return; }
  if (typeof THREE !== 'undefined') boot();
  else {
    // いつもの配信サーバーから three.js が取れなかったとき: 予備のサーバーから取る
    var alt = document.createElement('script');
    alt.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js';
    alt.onload = function () { if (typeof THREE !== 'undefined') boot(); else sec.classList.add('mf--static'); };
    alt.onerror = function () { sec.classList.add('mf--static'); };
    document.head.appendChild(alt);
  }

  function boot() {
  if (sec.classList.contains('mf--static')) {   // 遅れて届いた: 一番上にいるときだけ3Dに戻す（読んでいる途中で高さを変えない）
    if (sec.dataset.mfLate === '1' && window.scrollY < 40) sec.classList.remove('mf--static');
    else return;
  }
  sec.classList.add('mf--live');
  window.dispatchEvent(new Event('scroll'));   // ヘッダーの色（index.html の hd()）を合わせ直す

  // 重い組み立て（WebGL の準備・部品づくり）は、文字とボタンを先に表示してから始める（開いた直後の表示を速くするため）
  function afterPaint(fn) {
    var ric = window.requestIdleCallback || function (f) { return setTimeout(f, 1); };
    requestAnimationFrame(function () { requestAnimationFrame(function () { ric(fn, { timeout: 700 }); }); });
  }
  // 描画の準備（WebGL）。ほかのタブが使いすぎているときなどに一時的に断られるので、軽い設定でもう一度、少し待ってもう一度試す
  function makeGL(light) {
    try { return new THREE.WebGLRenderer({ canvas: canvas, antialias: !light, alpha: true, powerPreference: light ? 'default' : 'high-performance' }); } catch (e) { return null; }
  }
  afterPaint(function () {
    var r = makeGL(false) || makeGL(true);
    if (r) { init(r); return; }
    setTimeout(function () {
      r = makeGL(true);
      if (r) init(r); else { sec.classList.remove('mf--live'); sec.classList.add('mf--static'); }
    }, 1200);
  });
  function init(renderer) {

  /* ---------- 小道具 ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function frac(x) { return x - Math.floor(x); }
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // CSS の「スマホ・縦長」の条件と同じ式（hero-flow.css の @media と一致させる）
  var PORTRAIT_MQ = window.matchMedia('(max-aspect-ratio: 21/20), (max-width: 760px) and (max-aspect-ratio: 13/10)');

  /* ---------- three.js の準備 ---------- */
  renderer.setClearColor(0x000000, 0);
  renderer.outputEncoding = THREE.sRGBEncoding;   // 指定した色がそのまま（蛍光色に寄らずに）出るように
  function lin(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
  var scene = new THREE.Scene();
  // 霧の色は背景と同じにする（CSS の --mf-fog）。奥の板ほど黒に溶ける
  var fogCss = (getComputedStyle(sec).getPropertyValue('--mf-fog') || '').trim();
  scene.fog = new THREE.FogExp2(lin(/^#[0-9a-f]{6}$/i.test(fogCss) ? fogCss : 0x090b0b), 0.02);
  var FOV = 36, TAN = Math.tan(FOV * Math.PI / 360);
  var cam = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400);
  scene.add(new THREE.HemisphereLight(lin(0xffffff), lin(0x24302c), 0.35));
  var key = new THREE.DirectionalLight(0xffffff, 0.55); key.position.set(-4, 7, 9); scene.add(key);
  var curLight = new THREE.PointLight(lin(0x3ee6a8), 0.5, 7, 2); scene.add(curLight);   // カーソルについてくる緑の光（板のふちに乗る）
  // 板のふちとガラスに映り込む照明（細長いランプを4つ置いた小さな部屋）。使えない端末では映り込みなしで動く
  function makeEnv() {
    try {
      var pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene(), g = new THREE.PlaneGeometry(1, 1);
      s.background = lin(0x060808);
      [[0xffffff, 10, -3, 6, 3, 8, 1.1], [0xe4f2ee, 6, 7, 1.5, 2, 0.9, 7], [0x3ee6a8, 2.4, -7, -2, 1, 0.7, 6], [0xffffff, 2.2, 0, -6, 5, 8, 0.5]].forEach(function (a) {
        var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: lin(a[0]).multiplyScalar(a[1]), side: THREE.DoubleSide }));
        m.position.set(a[2], a[3], a[4]); m.scale.set(a[5], a[6], 1); m.lookAt(0, 0, 0); s.add(m);
      });
      scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose();
    } catch (e) { scene.environment = null; }
  }
  makeEnv();
  var MAXANI = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  function roundedShape(w, h, r) {
    var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function slab(w, h, r, d) {
    var g = new THREE.ExtrudeGeometry(roundedShape(w, h, r), { depth: d, bevelEnabled: true, bevelThickness: d * 0.35, bevelSize: Math.min(r * 0.5, 0.04), bevelSegments: 3, curveSegments: 6 });
    g.center(); return g;
  }
  // 実画面の面（角丸）。rect は元画像のピクセル [左, 上, 右, 下]、size は元画像の [幅, 高さ]
  function face(w, h, r, size, rect) {
    var g = new THREE.ShapeGeometry(roundedShape(w, h, r), 6), pos = g.attributes.position, uv = g.attributes.uv;
    var u0 = rect[0] / size[0], u1 = rect[2] / size[0], v0 = 1 - rect[3] / size[1], v1 = 1 - rect[1] / size[1];
    for (var i = 0; i < pos.count; i++) uv.setXY(i, u0 + (pos.getX(i) / w + 0.5) * (u1 - u0), v0 + (pos.getY(i) / h + 0.5) * (v1 - v0));
    uv.needsUpdate = true;
    return g;
  }
  // ぼかした角丸の影（白で描いて、色はマテリアルで付ける）
  var SHADOW = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    g.shadowColor = '#fff'; g.shadowBlur = 20; g.shadowOffsetX = 1000; g.fillStyle = '#fff';
    g.fillRect(28 - 1000, 28, 72, 72);
    return new THREE.CanvasTexture(c);
  })();
  var UNIT = new THREE.PlaneGeometry(1, 1);

  /* ---------- 画像（1枚目を先に、残りはあと。1枚でも読めなかったら静止版にする） ---------- */
  var IMG = sec.dataset.mfAssets || 'assets/';
  var loader = new THREE.TextureLoader();
  loader.setCrossOrigin(undefined);   // 同じサイトの画像なので CORS なしで取る（head で先に取りに行った分をそのまま使う）
  var TEX = {};
  var BLACK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat); BLACK.encoding = THREE.sRGBEncoding; BLACK.needsUpdate = true;   // 画像が届くまでの黒（あとから絵を入れても描画の作り直しが起きない）
  function texEntry(src) { return TEX[src] || (TEX[src] = { tex: null, mats: [], req: false, failed: false }); }
  function useTex(mat, src) { var e = texEntry(src); if (e.tex) mat.emissiveMap = e.tex; else e.mats.push(mat); }
  function texReady(src) { var e = TEX[src]; return !!(e && e.tex); }
  function request(src, done) {
    var e = texEntry(src);
    if (e.req) return; e.req = true;
    (function load(again) {
    loader.load(IMG + src + (again ? '?r=1' : ''), function (t) {
      t.encoding = THREE.sRGBEncoding; t.anisotropy = MAXANI; e.tex = t;
      e.mats.forEach(function (m) { m.emissiveMap = t; }); e.mats = [];
      if (done) done();
    }, undefined, function () {
      if (!again) { setTimeout(function () { load(true); }, 700); return; }   // 一度だけ取り直す
      fail(src); if (done) done();
    });
    })(false);
  }
  // 1枚目が読めず、まだ一番上にいるときだけ静止版に戻す（途中で戻すと区間の高さが縮んでページが飛ぶ）。それ以外は、その画面を出さないだけ
  function nearTop() { return window.scrollY < sec.getBoundingClientRect().top + window.scrollY + innerHeight * 0.25; }   // 読み込みの失敗のときだけ使う（毎フレームではない）
  function fail(src) { texEntry(src).failed = true; if (src === DEF[0].img && nearTop()) giveUp(); }

  /* ---------- 板（0〜5 は場面0〜5の主役、6・7 は場面3・4で手前に出る小さい板） ----------
     位置 at は主役になったときの「アプリの枠」の中の単位（枠はおよそ幅8.4・高さ5）。crop はスマホ縦のときに見せる範囲、wP はスマホ縦のときの幅。
     docs は飛び出す書類の絵、grid は Googleマップの順位の3Dグラフ */
  var MEDIA_X = [353.5, 543.5, 733.5, 924.5, 1112.5, 1301, 1489.5];
  var DEF = [
    { img: 'app-bunseki.webp', size: [1600, 1029], w: 6.7, at: [0.3, 0.05, 0], crop: [240, 0, 1600, 760],
      pops: MEDIA_X.map(function (x) { return { rect: [x - 91, 225, x + 91, 422], r: 0.07 }; }) },
    { img: 'hero/s3-unpaid.webp', size: [1400, 875], w: 6.8, at: [-0.25, 0.45, 0], crop: [40, 0, 1010, 722], wP: 5.9,
      pops: [366.4, 600.8, 659.4].map(function (y) { return { rect: [48, y, 1352, y + 58.6], r: 0.03, row: true }; }), stations: true },
    { img: 'hero/f2-keiyaku-format.webp', size: [1400, 875], w: 6.6, at: [-0.3, 0.4, 0], crop: [40, 60, 1060, 760], wP: 6.2,
      pops: [{ rect: [108, 161, 1292, 326], r: 0.06 }],
      docs: ['取引台帳', '重要事項説明書', '賃貸借契約書'] },
    { img: 'hero/f3-mypage-admin.webp', size: [1600, 1035], w: 6.6, at: [-0.3, 0.35, 0], crop: [215, 40, 1600, 800],
      pops: [{ rect: [395, 314, 892, 348], r: 0.04 }, { rect: [238, 925, 1572, 984], r: 0.03, row: true }]},
    { img: 'hero/f4-bukkaku.webp', size: [1367, 855], w: 6.6, at: [-0.3, 0.4, 0], crop: [20, 60, 1020, 760], wP: 6.2,
      pops: [[520, 628], [628, 730], [730, 832]].map(function (y) { return { rect: [28, y[0], 1340, y[1]], r: 0.03, row: true }; })},
    { img: 'hero/f5-reviews.webp', size: [1600, 1000], w: 6.5, at: [0.25, 0.45, 0], crop: [460, 60, 1600, 820], wP: 6.2,
      pops: [[462, 638], [651, 827], [841, 1017], [1030, 1206], [1220, 1396], [1410, 1587]].map(function (x) { return { rect: [x[0], 380, x[1], 464], r: 0.06 }; }),
      grid: true },
    { sub: 3, img: 'hero/f3-mypage-phone.webp', size: [750, 1500], w: 1.7, at: [2.75, -0.75, 1.15], ry: -0.14, rz: -0.03, phone: true },
    { sub: 4, img: 'hero/f4-shoki.webp', size: [660, 793], w: 2.3, at: [2.55, -0.85, 1.15], ry: -0.14, rz: 0.03 }
  ];
  var SCENES = LAST + 1;
  // 板の配置。u・v＝画面の左上から見た中心（0〜1）、w＝画面幅に対する板の幅（h なら高さに対する高さ）、z＝奥行き（手前がプラス）、r＝傾き（度。前後・左右・ひねり）、l＝明るさ
  var INTRO = [
    { u: 0.81, v: 0.47, w: 0.45, z: 0, r: [3, -9, 8], l: 0.42 },
    { u: 0.455, v: 0.155, w: 0.16, z: -0.35, r: [-4, 12, -8], l: 0.3 },
    { u: 0.675, v: 0.12, w: 0.15, z: -0.5, r: [4, -10, -7], l: 0.32 },
    { u: 0.955, v: 0.15, w: 0.15, z: -0.8, r: [-3, -14, 6], l: 0.3 },
    { u: 0.6, v: 0.88, w: 0.21, z: 0.06, r: [-6, 10, 11], l: 0.36 },
    { u: 0.012, v: 0.47, w: 0.14, z: -0.3, r: [3, 18, -8], l: 0.26 },
    { u: 0.905, v: 0.675, h: 0.5, z: 0.14, r: [2, -13, -6], l: 0.5 },
    { u: 1.3, v: 0.95, w: 0.12, z: -0.2, r: [0, -30, 10], l: 0.3 }
  ];
  var INTRO_P = [
    { u: 0.55, v: 0.5, w: 0.98, z: 0, r: [3, -8, 8], l: 0.42 },
    { u: 0.16, v: 0.14, w: 0.36, z: -0.3, r: [-4, 12, -9], l: 0.32 },
    { u: 0.6, v: 0.1, w: 0.32, z: -0.5, r: [4, -8, -6], l: 0.32 },
    { u: 0.99, v: 0.18, w: 0.32, z: -0.8, r: [-3, -14, 7], l: 0.3 },
    { u: 0.3, v: 0.94, w: 0.46, z: 0.05, r: [-6, 10, 10], l: 0.4 },
    { u: -0.02, v: 0.6, w: 0.3, z: -0.3, r: [3, 18, -8], l: 0.28 },
    { u: 0.83, v: 0.74, w: 0.27, z: 0.14, r: [2, -13, -6], l: 0.56 },
    { u: 1.5, v: 0.95, w: 0.3, z: -0.2, r: [0, -30, 10], l: 0.3 }
  ];
  // 横1列（0 → 1 の途中）。並びは左から 5・3・1・0・2・4・6・7
  var ROW_AT = [3, 2, 4, 1, 5, 0, 6, 7];
  // 奥に控えている板（次・その次・…）
  var NEXT = [{ u: 0.93, v: 0.13, w: 0.17, z: -0.7, r: [-4, -14, 7], l: 0.32 }, { u: 0.71, v: 0.09, w: 0.13, z: -1.1, r: [3, 12, -6], l: 0.24 },
              { u: 0.55, v: 0.02, w: 0.1, z: -1.6, r: [0, -10, 8], l: 0.16 }, { u: 0.86, v: -0.14, w: 0.1, z: -1.6, r: [0, 10, -8], l: 0.1 }];
  var NEXT_P = [{ u: 0.9, v: 0.02, w: 0.34, z: -0.7, r: [-4, -14, 7], l: 0.34 }, { u: 0.36, v: -0.01, w: 0.28, z: -1.1, r: [3, 12, -6], l: 0.26 },
                { u: 0.1, v: 0.02, w: 0.2, z: -1.6, r: [0, -10, 8], l: 0.18 }, { u: 0.7, v: -0.3, w: 0.2, z: -1.6, r: [0, 10, -8], l: 0.1 }];
  var BUMP0 = [0, 4, 2, 6, 1, 5, 3];   // 場面0で跳ねる媒体カードの順

  // 書類の絵（題名と罫線だけ。実在の書類の写しは使わない）
  function docCanvas(title) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 724;
    function draw() {
      var g = c.getContext('2d'), F = '"Zen Kaku Gothic New","Hiragino Sans","Yu Gothic",sans-serif';
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 724);
      g.fillStyle = '#1f2a28'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 ' + (title.length > 6 ? 40 : 46) + 'px ' + F; g.fillText(title, 256, 92);
      g.fillStyle = '#14a085'; g.fillRect(156, 130, 200, 5);
      g.fillStyle = '#e3ebe8';
      for (var i = 0; i < 3; i++) g.fillRect(56, 170 + i * 22, i === 2 ? 260 : 400, 9);
      // 表（項目の欄は薄い緑）
      g.strokeStyle = '#c9d6d2'; g.lineWidth = 2;
      for (var r = 0; r < 7; r++) {
        var y = 250 + r * 44; g.fillStyle = r % 2 ? '#ffffff' : '#f4faf8'; g.fillRect(56, y, 400, 44);
        g.fillStyle = '#e6f4f0'; g.fillRect(56, y, 120, 44);
        g.fillStyle = '#cfdcd8'; g.fillRect(70, y + 18, 80, 8); g.fillRect(192, y + 18, 120 + (r * 37) % 120, 8);
        g.strokeRect(56, y, 400, 44);
      }
      g.fillStyle = '#e3ebe8';
      for (i = 0; i < 4; i++) g.fillRect(56, 580 + i * 22, i === 3 ? 220 : 400, 9);
      g.strokeStyle = '#e07a5f'; g.lineWidth = 3; g.beginPath(); g.arc(420, 668, 22, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#e07a5f'; g.font = '700 22px ' + F; g.fillText('印', 420, 669);
    }
    draw();
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = MAXANI;
    if (document.fonts && document.fonts.load) document.fonts.load('900 40px "Zen Kaku Gothic New"').then(function () { draw(); t.needsUpdate = true; }).catch(function () {});
    return t;
  }
  var DOC_TEX = {};
  function docTex(title) { return DOC_TEX[title] || (DOC_TEX[title] = docCanvas(title)); }

  // Googleマップの順位（7×7 の地点。中心ほど上位）。色は順位：3位まで緑・10位まで黄・それより下は橙（実画面のヒートマップと同じ分け方）
  var GRID_R = (function () {
    var r = [], rnd = rng(11);
    for (var gy = 0; gy < 7; gy++) for (var gx = 0; gx < 7; gx++) {
      var d = Math.sqrt((gx - 3.4) * (gx - 3.4) + (gy - 3) * (gy - 3));
      r.push(Math.max(1, Math.min(20, Math.round(1 + d * 1.9 + d * d * 0.25 + rnd() * 0.6))));
    }
    return r;
  })();

  var panels = [], builtFor = null;

  function keep(p, m) { p.mats.push(m); return m; }
  function glass(p) { return keep(p, new THREE.MeshStandardMaterial({ color: lin(0x0d1110), roughness: 0.3, metalness: 0.88 })); }   // 板の本体（黒いガラスと金属のふち）
  function screen(p, src) {   // 画面。消えているときは黒いガラス、emissiveIntensity を上げると点く
    var m = keep(p, new THREE.MeshStandardMaterial({ color: lin(0x040606), roughness: 0.42, metalness: 0, envMapIntensity: 0.5, emissive: new THREE.Color(1, 1, 1), emissiveMap: BLACK, emissiveIntensity: 0 }));
    if (src) useTex(m, src); return m;
  }
  function paper(p) { return keep(p, new THREE.MeshStandardMaterial({ color: lin(0x0a0d0c), roughness: 0.6, metalness: 0, envMapIntensity: 0.3, emissive: lin(0xdfe7e4), emissiveIntensity: 0 })); }   // 浮き出す部品と書類の台紙（画面と同じ明るさで点く）
  function glow(p, hex, k) { return keep(p, new THREE.MeshStandardMaterial({ color: lin(hex).multiplyScalar(0.35), roughness: 0.4, metalness: 0.1, emissive: lin(hex), emissiveIntensity: k })); }
  function shade(p) { return keep(p, new THREE.MeshBasicMaterial({ map: SHADOW, color: 0x000000, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0 })); }
  var FZ = 0.172;   // 画面の面の高さ（板の中心から）
  function mesh(geo, mat, ro, parent) { var m = new THREE.Mesh(geo, mat); m.renderOrder = ro; if (parent) parent.add(m); return m; }
  function px(p, x) { return ((x - p.crop[0]) / (p.crop[2] - p.crop[0]) - 0.5) * p.w; }
  function py(p, y) { return (0.5 - (y - p.crop[1]) / (p.crop[3] - p.crop[1])) * p.h; }

  function disposeAll() {
    panels.forEach(function (p) {
      scene.remove(p.g);
      p.g.traverse(function (o) { if (o.geometry && o.geometry !== UNIT) o.geometry.dispose(); });
      p.mats.forEach(function (m) { m.dispose(); });
    });
    panels = [];
  }

  function build(mobile) {
    disposeAll(); builtFor = mobile;
    DEF.forEach(function (def, k) {
      var C = mobile && def.crop ? def.crop : [0, 0, def.size[0], def.size[1]];
      var w = mobile && def.wP ? def.wP : def.w;
      var p = { def: def, k: k, own: def.sub == null ? k : def.sub, sub: def.sub != null, g: new THREE.Group(), mats: [], pops: [], crop: C, w: w, h: w * (C[3] - C[1]) / (C[2] - C[0]),
                rv: 0, lit: 0, act: 0, cur: new THREE.Vector2(0, 0), curOn: 0, bump: [], bumpS: [], nextB: 0, bi: 0, seed: k * 1.7 };
      p.at = new THREE.Vector3(def.at[0], def.at[1], def.at[2]);
      p.g.rotation.order = 'YXZ';
      // 板: 黒いガラスの本体と、画面の面
      var edge = def.phone ? 0.1 : p.sub ? 0.1 : 0.13, rad = def.phone ? 0.24 : p.sub ? 0.12 : 0.2;
      p.body = glass(p);
      mesh(slab(p.w + edge * 2, p.h + edge * 2, rad + edge * 0.8, 0.2), p.body, 1, p.g);
      p.faceMat = screen(p, def.img); p.papMat = paper(p);
      mesh(face(p.w, p.h, rad, def.size, C), p.faceMat, 2, p.g).position.z = FZ;

      // 画面から浮き出す部品（実画面の一部を切り抜いたもの。見せる範囲の外は切る）
      (def.pops || []).forEach(function (d) {
        var R = [Math.max(d.rect[0], C[0]), Math.max(d.rect[1], C[1]), Math.min(d.rect[2], C[2]), Math.min(d.rect[3], C[3])];
        if (R[2] - R[0] < 20 || R[3] - R[1] < 10) return;
        var tw = (R[2] - R[0]) / (C[2] - C[0]) * p.w, th = (R[3] - R[1]) / (C[3] - C[1]) * p.h, rr = Math.min(d.r, th * 0.3);
        var t = { cx: px(p, (R[0] + R[2]) / 2), cy: py(p, (R[1] + R[3]) / 2), tw: tw, th: th, g: new THREE.Group(), row: !!d.row };
        mesh(slab(tw + 0.03, th + 0.03, rr, 0.04), p.papMat, 4, t.g).position.z = -0.035;
        mesh(face(tw, th, rr, def.size, R), p.faceMat, 5, t.g).position.z = 0.012;
        t.g.position.set(t.cx, t.cy, FZ);
        t.shM = shade(p); t.sh = mesh(UNIT, t.shM, 3, p.g);
        t.g.visible = t.sh.visible = false;
        p.g.add(t.g); p.pops.push(t); p.bump.push(0); p.bumpS.push(0);
      });

      // 飛び出す書類の絵（奥から 取引台帳・重要事項説明書・賃貸借契約書。右下へ階段状にずらして、どの題名も見えるように）
      if (def.docs) {
        p.docs = [];
        var dW = 1.62, dH = dW * 724 / 512, dgeo = slab(dW + 0.04, dH + 0.04, 0.05, 0.03);
        def.docs.forEach(function (title, i) {
          var dg = new THREE.Group(), dm = screen(p); dm.emissiveMap = docTex(title); dm.emissiveIntensity = 0.8;
          mesh(dgeo, p.papMat, 6 + i * 2, dg);
          mesh(face(dW, dH, 0.04, [512, 724], [0, 0, 512, 724]), dm, 7 + i * 2, dg).position.z = 0.03;
          var dshM = shade(p), dsh = mesh(UNIT, dshM, 3, dg); dsh.scale.set(dW * 1.5, dH * 1.35, 1); dsh.position.set(0.14, -0.18, -0.12); dshM.opacity = 0.5;
          p.g.add(dg);
          p.docs.push({ g: dg, at: new THREE.Vector3(1.2 + i * 0.64, 0.2 - i * 0.6, 1.0 + i * 0.3), ry: -0.22 + i * 0.03, rz: 0.04 - i * 0.04, w: dW, h: dH });
        });
        p.docH = dH;
      }

      // Googleマップの順位の3Dグラフ（7×7。高いほど上位）
      if (def.grid) {
        var gg = new THREE.Group(), cell = 0.245, pitch = 0.29, bg = new THREE.BoxGeometry(1, 1, 1);
        var mG = glow(p, 0x34d38a, 0.62), mY = glow(p, 0xf4c542, 0.55), mO = glow(p, 0xee7a3a, 0.55);
        mesh(slab(7 * pitch + 0.24, 7 * pitch + 0.24, 0.12, 0.05), p.body, 5, gg).rotation.x = -Math.PI / 2;
        p.cols = [];
        for (var gi = 0; gi < 49; gi++) {
          var rk = GRID_R[gi], cx = (gi % 7 - 3) * pitch, cz = (Math.floor(gi / 7) - 3) * pitch;
          var cm = mesh(bg, rk <= 3 ? mG : rk <= 10 ? mY : mO, 6, gg);
          cm.position.set(cx, 0, cz);
          p.cols.push({ m: cm, x: cx, z: cz, h: 0.06 + (21 - rk) / 20 * 0.62, d: Math.sqrt(cx * cx + cz * cz), cell: cell });
        }
        gg.position.set(2.3, -1.45, 1.0); gg.rotation.set(0.95, -0.25, 0);
        p.g.add(gg); p.grid = gg;
      }

      // 申込 → 審査 → 契約 → 入金 の駅（丸）とレーン（画面の下の手前）。駅の名前は HTML の札
      if (def.stations) {
        p.stations = [];
        var pts = [], DOT = new THREE.SphereGeometry(0.15, 24, 16);
        for (var j = 0; j < 4; j++) {
          var bx = -2.3 + j * 1.53, by = -p.h / 2 - 0.42 + Math.sin(j * 1.3) * 0.1;
          var st = mesh(DOT, glow(p, j === 3 ? 0xffffff : 0x3ee6a8, 0.95), 6, p.g);
          st.position.set(bx, by, 0.75); p.stations.push({ m: st, x: bx, y: by });
          pts.push(new THREE.Vector3(bx, by, 0.75));
        }
        p.curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-3.3, -p.h / 2 - 0.16, 0.75)].concat(pts, [new THREE.Vector3(3.2, -p.h / 2 - 0.26, 0.75)]), false, 'centripetal');
        p.lane = mesh(new THREE.TubeGeometry(p.curve, 80, 0.028, 8, false), glow(p, 0x3ee6a8, 0.32), 5, p.g);
        var beadM = glow(p, 0xbdfbe2, 1), bead = new THREE.SphereGeometry(0.06, 16, 10);
        p.flow = [];
        for (j = 0; j < 7; j++) p.flow.push(mesh(bead, beadM, 7, p.g));
      }

      if (p.sub) {   // 主役の板の上に落とす影
        var o = panels[p.own]; p.shM = shade(o); p.sh = mesh(UNIT, p.shM, 3, o.g);
        p.sh.scale.set(p.w * 1.6, p.h * 1.4, 1); p.sh.position.set(p.at.x + 0.25, p.at.y - 0.3, FZ + 0.004);
        o.subP = p;
      }
      scene.add(p.g); panels.push(p);
    });
    // 縦長の配置に使う、主役の板の上端・下端・左右の広がり（アプリの枠の単位。札は付け位置まで）
    panels.forEach(function (p) {
      if (p.sub) return;
      var def = p.def, s = p.subP, tagged = tags.some(function (tg) { return tg.sc === p.k && tg.n === 0 && !def.stations; });
      p.top = p.at.y + p.h / 2 + 0.18 + (tagged ? 0.42 : 0);
      p.bot = p.at.y - p.h / 2 - 0.18;
      p.hw = Math.max(Math.abs(p.at.x - p.w / 2 - 0.18), Math.abs(p.at.x + p.w / 2 + 0.18));
      if (s) { p.bot = Math.min(p.bot, p.at.y + s.at.y - s.h / 2 - 0.12); p.hw = Math.max(p.hw, Math.abs(p.at.x + s.at.x + s.w / 2 + 0.12)); }
      if (p.stations) { p.bot = Math.min(p.bot, p.at.y - p.h / 2 - 0.42 - 0.2); p.hw = Math.max(p.hw, Math.abs(p.at.x - 3.3), Math.abs(p.at.x + 3.2)); }
      if (p.docs) { var d2 = p.docs[2]; p.bot = Math.min(p.bot, p.at.y + d2.at.y - p.docH / 2 - 0.1); p.hw = Math.max(p.hw, Math.abs(p.at.x + d2.at.x + d2.w / 2 + 0.35)); }
      if (p.grid) { p.bot = Math.min(p.bot, p.at.y - 1.45 - 1.05); p.top = Math.max(p.top, p.at.y - 1.45 + 1.5); p.hw = Math.max(p.hw, Math.abs(p.at.x + 2.3 + 1.35)); }
    });
    anchorTags();
  }

  // 1枚目が届いたら、残りを点ける順に2枚ずつ取りに行く（届かなくても少し待ったら始める）。見に行った場面の画像は割り込みで先に取る
  var ORDER = [];
  [0, 6, 4, 2, 1, 3, 5, 7].forEach(function (i) { ORDER.push(DEF[i].img); });   // 点ける順（大きい板から）
  function requestRest() { for (var i = 0, n = 0; i < ORDER.length; i++) { var e = texEntry(ORDER[i]); if (e.req && !e.tex && !e.failed) n++; else if (!e.req && n < 2) { n++; request(ORDER[i], requestRest); } if (n >= 2) return; } }   // 2枚ずつ取る
  request(DEF[0].img, requestRest);
  if (FORCE_P != null) ORDER.forEach(function (s) { request(s); }); else setTimeout(requestRest, 2500);
  // 1枚目が9秒たっても届かず、まだ一番上にいるときは静止版にする（応答が返ってこないまま止まったとき）
  if (FORCE_P == null) setTimeout(function () { if (!texReady(DEF[0].img) && nearTop()) giveUp(); }, 9000);

  /* ---------- 画面の大きさに合わせた配置 ---------- */
  var V = {};
  var appE = new THREE.Euler(0, 0, 0, 'YXZ'), appQ = new THREE.Quaternion(), appC = new THREE.Vector3();
  var _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _s = new THREE.Vector3(),
      _e = new THREE.Euler(), tiltFull = new THREE.Quaternion(),
      _pl = new THREE.Plane(), _n = new THREE.Vector3();
  var buddy = sec.querySelector('.mf-buddy'), say = sec.querySelector('.mf-say'), veil = sec.querySelector('.mf-veil');
  var TOPU = 3.05, BOTU = -2.95;   // 横長での3D（札を含む）の上端・下端（アプリの枠の単位）。縦長は画面ごとの上端・下端（p.top・p.bot）で決める

  function shown(el) { return !!el && el.getClientRects().length > 0; }
  function layout() {
    measure();
    tags.forEach(function (tg) { tg.wd = 0; });   // 札の幅は書体が届くと変わるので測り直す
    var w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight, asp = w / h;
    var mobile = PORTRAIT_MQ.matches, D, VW, VH, ax, ay, ppu, fit = null, Bk = [];
    var cs = getComputedStyle(sec), head = parseFloat(cs.getPropertyValue('--mf-head')) || 0, bot = parseFloat(cs.getPropertyValue('--mf-bot')) || 0;
    var sr = stage.getBoundingClientRect();
    function top(el) { return el.getBoundingClientRect().top - sr.top; }
    if (builtFor !== mobile) build(mobile);
    var T = head + 12, B = h - bot - 10;
    if (!mobile) {
      // 横長: 主役の板は右側に大きく置く。上はヘッダーの下、下は目次の上まで
      var share = asp >= 1.5 ? 0.57 : asp >= 1.25 ? 0.5 : 0.42;
      D = Math.max((8.4 / share) / (2 * TAN * asp), (5.0 / 0.72) / (2 * TAN));
      ppu = h / (2 * D * TAN);
      if (shown(navEl) && h > 600) B = Math.min(B, top(navEl) - 6);
      var need = (B - T) / (TOPU - BOTU);
      if (need > 0 && ppu > need) ppu = need;
      VH = h / ppu; VW = VH * asp; D = VH / (2 * TAN);
      ax = 0.46 * VW - 4.05;
      var lo = -BOTU + (h / 2 - B) / ppu, hi = (h / 2 - T) / ppu - TOPU;
      ay = lo > hi ? (lo + hi) / 2 : clamp(-0.1, lo, hi);
    } else {
      // 縦長: 上に置く。ヘッダーの下から文章の上までを使い、横は画面幅いっぱい近くまで大きくする
      T += 26;   // 札は付け位置より 12px ほど上にはみ出す
      // 場面ごとに「マスコットの下〜その場面の文章の上」と画面幅の90%に収まる大きさを出し、いちばん大きい場面に合わせてカメラを決める（最初の場面は INTRO_P で置くので、ここでは数えない）。
      // ほかの場面はその比率で縮めて、自分の範囲の真ん中に置く
      var pk = [], m = 0;
      panelsEl.forEach(function (el) {
        var c = el.querySelector('.mf-copy'); if (!c) return;
        Bk[+el.dataset.mfStep] = Math.min(B - 14, top(c) - (parseFloat(el.style.getPropertyValue('--hy')) || 0) - (h < 740 ? 40 : 20));
      });
      ppu = 0;
      for (var k = 0; k < SCENES; k++) {
        if (Bk[k] == null) Bk[k] = B;
        var pp = panels[k];
        pk[k] = Math.max(4, Math.min((Bk[k] - T) / (pp.top - pp.bot), 0.9 * w / (2 * pp.hw)));   // 傾きと手前のスマホの遠近で少し大きく見えるので 90% まで
        if (k > 0 && pk[k] > ppu) { ppu = pk[k]; m = k; }
      }
      VH = h / ppu; VW = VH * asp; D = VH / (2 * TAN);
      ax = 0;
      ay = ((h / 2 - (T + Bk[m]) / 2) / ppu - (panels[m].top + panels[m].bot) / 2) / 0.45;   // カメラは ay の 0.55 倍の高さから見る
      fit = pk.map(function (q, k2) { var sc = q / ppu, pp = panels[k2]; return { s: sc, off: (h / 2 - (T + Bk[k2]) / 2) / ppu - 0.45 * ay - (pp.top + pp.bot) / 2 * sc }; });
    }
    V = { w: w, h: h, asp: asp, head: head, mobile: mobile, D: D, VW: VW, VH: VH, ax: ax, ay: ay, T: T, B: B, fit: fit, textTop: mobile ? Bk.map(function (b) { return b + (h < 740 ? 40 : 20); }) : null };
    if (!mobile && veil) veil.style.removeProperty('--veil-h');
    renderer.setPixelRatio(lowRes ? lowResRatio() : fullRatio());
    renderer.setSize(w, h, false);
    cam.aspect = asp; cam.updateProjectionMatrix();
    scene.fog.density = 0.3 / D;
    appE.set(mobile ? 0.02 : 0.03, mobile ? -0.05 : -0.17, mobile ? 0 : 0.012);
    appQ.setFromEuler(appE);
    appC.set(ax, ay, 0);
    V.cy = mobile ? ay * 0.55 : 0;
    poses();
  }

  // 画面に対する割合で書いた配置（INTRO など）を、3Dの位置・傾き・大きさに直す。reg は割合の元になる四角（画面の座標）
  function place(p, o, reg) {
    var z = o.z * V.D, f = (V.D - z) / V.D, d = Math.PI / 180;
    var s = o.h ? o.h * reg.H / V.h * V.VH / (p.h + 0.2) : o.w * reg.W / V.w * V.VW / (p.w + 0.26);
    s = Math.min(s, 0.66 * reg.H / V.h * V.VH / p.h) * f;   // とても横に長い画面で、縦にはみ出さないように
    return { x: ((reg.L + o.u * reg.W) / V.w * 2 - 1) * V.VW / 2 * f, y: V.cy + (1 - (reg.T + o.v * reg.H) / V.h * 2) * V.VH / 2 * f, z: z,
             rx: o.r[0] * d, ry: o.r[1] * d, rz: o.r[2] * d, s: s, l: o.l };
  }
  function poses() {
    var mob = V.mobile, all = { L: 0, T: 0, W: V.w, H: V.h };
    var reg = mob ? { L: 0, T: V.head, W: V.w, H: Math.max(120, V.textTop[0] + 34 - V.head) } : all;
    var I = mob ? INTRO_P : INTRO, N = mob ? NEXT_P : NEXT;
    panels.forEach(function (p, i) {
      var A = p.A = { intro: place(p, I[i], reg) };
      // 横1列
      var n = ROW_AT[i], step = mob ? 0.66 : 0.285;
      A.row = place(p, { u: 0.5 + (n - 3) * step, v: mob ? 0.44 : 0.52, w: mob ? 0.6 : 0.255, z: -0.12, r: [0, -20, 1.5], l: 0.66 }, all);
      // 主役の位置
      if (!p.sub) {
        var F = V.fit ? V.fit[p.k] : null, sc = F ? F.s : 1;
        _v.set(sc * p.at.x, sc * p.at.y + (F ? F.off : 0), sc * p.at.z).applyQuaternion(appQ).add(appC);
        A.main = { x: _v.x, y: _v.y, z: _v.z, rx: appE.x, ry: appE.y, rz: appE.z, s: sc, l: 0.86 };
      } else {
        var m = panels[p.own].A.main;
        _v.copy(p.at).multiplyScalar(m.s).applyQuaternion(appQ);
        A.main = { x: m.x + _v.x, y: m.y + _v.y, z: m.z + _v.z, rx: m.rx, ry: m.ry + p.def.ry, rz: p.def.rz, s: m.s, l: 0.92 };
      }
      // 上へ抜けた位置・奥で控える位置
      A.out = { x: A.main.x + V.VW * 0.04, y: V.cy + V.VH * 0.62 + p.h * A.main.s * 0.6, z: V.D * 0.12, rx: 0.75, ry: A.main.ry - 0.25, rz: 0.1, s: A.main.s, l: 0.4 };
      A.next = N.map(function (o) { return place(p, p.sub ? { u: 1.35, v: 0.9, w: o.w, z: -0.3, r: [0, -40, 10], l: 0.3 } : o, reg); });
    });
  }
  function stagePose(p, k) { var d = p.own - k; return k === 0 ? p.A.intro : d === 0 ? p.A.main : d < 0 ? p.A.out : p.A.next[Math.min(d, 4) - 1]; }
  // いまの場面 P での板の姿（場面と場面のあいだを補間）。ひるがえり・ふくらみは途中だけ足す
  var _p = {};
  function mix(a, b, t) {
    _p.x = a.x + (b.x - a.x) * t; _p.y = a.y + (b.y - a.y) * t; _p.z = a.z + (b.z - a.z) * t;
    _p.rx = a.rx + (b.rx - a.rx) * t; _p.ry = a.ry + (b.ry - a.ry) * t; _p.rz = a.rz + (b.rz - a.rz) * t;
    _p.s = a.s * Math.pow(b.s / a.s, t); _p.l = a.l + (b.l - a.l) * t; return _p;
  }
  function poseAt(p, P) {
    var lag = (p.k * 3 % 8) * 0.03, t, w, sg = p.k % 2 ? -1 : 1;
    function late(x) { return clamp((x - lag) / (1 - 0.21), 0, 1); }   // 板ごとに少しずつずらして動かす
    if (P <= 0.5) {
      t = late(P / 0.5); w = Math.sin(t * Math.PI); mix(p.A.intro, p.A.row, t);
      _p.rx += w * 0.95 * sg; _p.ry += w * 0.5; _p.y -= w * V.VH * 0.1; return _p;
    }
    if (P < 1) { t = late((P - 0.5) / 0.5); w = Math.sin(t * Math.PI); mix(p.A.row, stagePose(p, 1), t); _p.ry -= w * 0.4; _p.z += w * V.D * (p.own === 1 ? 0.06 : -0.15); return _p; }
    var k = Math.min(LAST, Math.floor(P)); t = P - k;
    if (t <= 0) return mix(stagePose(p, k), stagePose(p, k), 0);
    var a = stagePose(p, k), b = stagePose(p, k + 1); w = Math.sin(t * Math.PI);
    mix(a, b, t);
    if (b === p.A.main) { _p.x += w * V.VW * 0.05; _p.ry -= w * 0.45; _p.rx -= w * 0.12; }
    return _p;
  }

  /* ---------- カーソル ---------- */
  var clock = new THREE.Clock();
  var ndc = new THREE.Vector2(), ndcS = new THREE.Vector2(), lastMove = -10, pointer = false;
  var ray = new THREE.Raycaster(), planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  var cur = new THREE.Vector3(), curS = new THREE.Vector3();
  window.addEventListener('pointermove', function (e) {
    if (!geo.w) return;
    ndc.set((e.clientX / geo.w) * 2 - 1, -((e.clientY - stageTop()) / geo.sh) * 2 + 1);
    lastMove = clock.getElapsedTime(); pointer = true;
  }, { passive: true });
  // その画面の上でのカーソルの位置（画面の単位）。近い部品ほど 1 に近い
  function near(p, x, y, R) {
    var dx = x - p.cur.x, dy = y - p.cur.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d >= R) return 0; var f = 1 - d / R; return f * f * p.curOn;
  }

  /* ---------- スクロール量 → 場面 ---------- */
  var SEG0 = 1.35, SPAN = SEG0 + LAST - 1 + 0.6;   // 最初の場面 → 横1列 → 場面1 は、少し長めにとる

  /* 区間の位置と大きさは、毎フレーム測るとページ全体の配置計算が走って重くなるので、変わったとき（作り直し・読み込み完了・フォント到着・画面の大きさの変更）だけ測って覚えておく */
  var geo = { top: 0, h: 0, sh: 0, span: 0, w: 0 };
  function measure() {
    var r = sec.getBoundingClientRect();
    geo.top = r.top + window.scrollY; geo.h = sec.offsetHeight; geo.sh = stage.offsetHeight; geo.span = geo.h - geo.sh; geo.w = stage.clientWidth;
  }
  function secTop() { return geo.top - window.scrollY; }   // 区間の上端（画面の座標）
  function stageTop() { return geo.top + clamp(window.scrollY - geo.top, 0, Math.max(0, geo.span)) - window.scrollY; }   // 貼り付いている舞台の上端
  window.addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  function scrollSpan() { return geo.span; }
  function readProgress() {
    var span = scrollSpan();
    var x = span > 0 ? clamp(-secTop() / span, 0, 1) : 0;
    var q = x * SPAN, s, f;
    if (q < SEG0) { f = q / SEG0; return f < 0.5 ? 0.5 * smooth(0.1, 0.46, f) : 0.5 + 0.5 * smooth(0.56, 0.92, f); }
    q -= SEG0; s = 1 + Math.floor(q); f = q - Math.floor(q);
    return s >= LAST ? LAST : s + smooth(0.16, 0.84, f);
  }

  /* ---------- 文章・目次・マスコット・札 ---------- */
  var panelsEl = Array.prototype.slice.call(sec.querySelectorAll('[data-mf-step]'));
  var navDots = Array.prototype.slice.call(sec.querySelectorAll('[data-mf-dot]'));
  var mascot = sec.querySelector('.mf-mascot'), navEl = sec.querySelector('.mf-nav');
  var SAYS = (say && say.dataset.says ? say.dataset.says : '').split('|');
  var lastPhase = -1;
  function setTabbable(el, on) { el.querySelectorAll('a, button').forEach(function (a) { if (on) a.removeAttribute('tabindex'); else a.tabIndex = -1; }); }
  navDots.forEach(function (d) {
    d.setAttribute('role', 'button');
    d.addEventListener('click', function () {
      var ph = +d.dataset.mfDot, y = geo.top + scrollSpan() * (ph < 1 ? 0 : SEG0 + ph - 1 + (ph >= LAST ? 0.25 : 0)) / SPAN;
      window.scrollTo({ top: y, behavior: 'smooth' });
    });
  });

  // 札: data-at="場面:番号"。付ける相手（0＝画面の左上、1＝手前のスマホ・紙・書類・3Dグラフの上、駅の場面は駅の上）は作り直すたびに付け直す
  var tags = Array.prototype.slice.call(sec.querySelectorAll('.mf-tag')).map(function (el) {
    var t = el.dataset.at.split(':'); return { el: el, sc: +t[0], n: +t[1], off: new THREE.Vector3() };
  });
  function anchorTags() {
    tags.forEach(function (tg) {
      var p = panels[tg.sc]; tg.obj = p.g; tg.wd = 0;
      if (p.stations) { tg.obj = p.stations[tg.n].m; tg.off.set(0, 0.5, 0.1); }
      else if (tg.n === 1 && p.subP) { tg.obj = p.subP.g; tg.off.set(0, p.subP.h / 2 + 0.38, 0.1); }
      else if (tg.n === 1 && p.docs) { tg.obj = p.docs[0].g; tg.off.set(0.75, p.docH / 2 + 0.3, 0.1); }
      else if (tg.n === 1 && p.grid) { tg.obj = p.grid; tg.off.set(0, 0.62, -1.3); }
      else if (tg.n === 1) tg.off.set(p.w / 2 - 0.95, p.h / 2 + 0.42, 0.2);
      else tg.off.set(-p.w / 2 + 0.75, p.h / 2 + 0.42, 0.2);
    });
  }

  function updateDom(P, t) {
    panelsEl.forEach(function (el) {
      var s = +el.dataset.mfStep, o = clamp(1.1 - Math.abs(P - s) * 2.2, 0, 1);
      if (s === 0 && P < 0.05) o = 1;
      el.style.opacity = o.toFixed(3);
      el.style.setProperty('--hy', ((s - P) * (s === 0 ? 150 : 46)).toFixed(1) + 'px');
      var on = o > 0.6;
      if (el.classList.contains('is-on') !== on) { el.classList.toggle('is-on', on); setTabbable(el, on); }
    });
    var ph = Math.round(P);
    if (ph !== lastPhase) {
      lastPhase = ph;
      navDots.forEach(function (d) { d.classList.toggle('on', +d.dataset.mfDot === ph); });
      if (say && SAYS[ph]) { say.textContent = SAYS[ph]; say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop'); }
    }
    if (navEl) { var no = clamp((secTop() + geo.h - innerHeight) / 140, 0, 1) * smooth(0.55, 0.85, P); navEl.style.opacity = no.toFixed(2); navEl.style.pointerEvents = no < 0.5 ? 'none' : ''; }
    // 黒い膜: 横長は最初の場面だけ（大きな文字の下地）。縦長は今の場面の文章の上端から下だけ
    if (veil) { var vo = V.mobile ? 1 : clamp(1 - P * 2.4, 0, 1); if (vo !== V.vo) { V.vo = vo; veil.style.opacity = vo.toFixed(3); } }
    if (veil && V.textTop) {
      var a0 = Math.floor(P), a1 = Math.min(LAST, a0 + 1), tt = V.textTop[a0] + (V.textTop[a1] - V.textTop[a0]) * (P - a0);
      var vh = Math.round(V.h - tt + 10);
      if (vh !== V.vh) { V.vh = vh; veil.style.setProperty('--veil-h', vh + 'px'); }
    }
    if (mascot) {
      mascot.style.setProperty('--ry', (ndcS.x * 40).toFixed(1) + 'deg');
      mascot.style.setProperty('--rx', (ndcS.y * 22).toFixed(1) + 'deg');
      mascot.style.setProperty('--mx', (ndcS.x * 8).toFixed(1) + 'px');
      mascot.style.setProperty('--bob', (Math.sin(t * 2.2) * 5).toFixed(1) + 'px');
    }
  }
  function updateTags(P) {
    var crowd = false, prev = null;
    tags.forEach(function (tg) {
      var p = panels[tg.sc];
      tg.o = clamp(1 - Math.abs(P - tg.sc) * 2.8, 0, 1) * p.rv;
      if (tg.o <= 0.01) return;
      _v.copy(tg.off); tg.obj.localToWorld(_v); _v.project(cam);
      tg.x = (_v.x + 1) / 2 * V.w; tg.y = (1 - _v.y) / 2 * V.h - 12;
      // 駅の札が横にくっつくほど3Dが小さいときは、駅の札を出さない
      if (p.stations) {
        if (!tg.wd) { tg.wd = tg.el.offsetWidth; tg.ht = tg.el.offsetHeight; }
        if (prev && tg.x - prev.x < (tg.wd + prev.wd) / 2 + 8) crowd = true;
        prev = tg;
      }
    });
    var shownTag = null;
    tags.forEach(function (tg) {
      var o = panels[tg.sc].stations && crowd ? 0 : tg.o, x = 0;
      if (o > 0.01) {
        if (!tg.wd) { tg.wd = tg.el.offsetWidth; tg.ht = tg.el.offsetHeight; }
        var hw = tg.wd / 2; x = clamp(tg.x, hw + 8, V.w - hw - 8);   // 画面の端からはみ出さないように
        // 小さい画面で、同じ場面の札どうしが重なるときは右へずらす。入りきらなければ2つ目を出さない
        if (shownTag && shownTag.sc === tg.sc && !panels[tg.sc].stations && Math.abs(tg.y - shownTag.y) < tg.ht + 4 && x - hw < shownTag.right + 8 && x + hw > shownTag.left - 8) {
          x = shownTag.right + 8 + hw; if (x > V.w - hw - 4) o = 0;
        }
      }
      if (o <= 0.01) { if (tg.el.style.opacity !== '0') tg.el.style.opacity = '0'; return; }
      tg.el.style.opacity = o.toFixed(3);
      tg.left = x - tg.wd / 2; tg.right = x + tg.wd / 2; shownTag = tg;
      tg.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + tg.y.toFixed(1) + 'px,0) translateX(-50%)';
    });
  }

  /* ---------- 部品の動き ---------- */
  function setPop(p, t, lift, a, nr) {
    var on = lift > 0.012;
    t.g.visible = on; t.sh.visible = on;
    if (!on) return;
    t.g.position.z = FZ + lift;
    var sc = 1 + 0.045 * nr;
    t.g.scale.set(t.row ? 1 : sc, sc, 1);   // 行は横に広げない（額の外にはみ出さないように）
    t.g.rotation.set((p.cur.y - t.cy) * -0.05 * nr, t.row ? 0 : (p.cur.x - t.cx) * 0.03 * nr, 0);
    var l = clamp(lift / 0.5, 0, 1.4);
    if (t.row) { t.sh.position.set(t.cx, t.cy - 0.18 * l, FZ + 0.003); t.sh.scale.set(t.tw, t.th * (1.4 + 0.4 * l) + 0.1 * l, 1); }
    else { t.sh.position.set(t.cx + 0.1 * l, t.cy - 0.22 * l, FZ + 0.003); t.sh.scale.set(t.tw * (1.3 + 0.35 * l), t.th * (1.3 + 0.35 * l) + 0.12 * l, 1); }
    t.shM.opacity = (t.row ? 0.42 : 0.5) * clamp(l * 1.6, 0, 1) * a;
  }

  function animate(p, act, t, dt) {
    var k = p.k, j, a, nr;
    for (j = 0; j < p.bump.length; j++) { p.bump[j] *= Math.max(0, 1 - dt * 2.2); p.bumpS[j] += (p.bump[j] - p.bumpS[j]) * Math.min(1, dt * 9); }
    if (k === 0 && t > p.nextB) { p.bump[BUMP0[p.bi % BUMP0.length] % p.bump.length] = 1; p.bi++; p.nextB = t + 0.8; }
    p.pops.forEach(function (tl2, j2) {
      a = ease(clamp((act - j2 * (tl2.row ? 0.04 : 0.05)) / 0.7, 0, 1));
      nr = near(p, tl2.cx, tl2.cy, tl2.row ? 1.1 : 1.5);
      var base;
      if (k === 0) base = 0.26 + 0.05 * Math.sin(t * 1.5 + j2 * 0.8) + 0.26 * p.bumpS[j2];
      else base = 0.3 + 0.06 * Math.sin(t * 1.5 + j2 * 0.9);
      setPop(p, tl2, a * base + nr * (tl2.row ? 0.42 : 0.5) * act, a, nr);
    });
    if (p.subP) p.subP.shM.opacity = 0.5 * act;
    if (p.docs) {
      // 画面の中から1枚ずつ飛び出して、手前で扇に広がる
      p.docs.forEach(function (dc, i) {
        a = ease(clamp((act - 0.15 - i * 0.12) / 0.6, 0, 1));
        dc.g.visible = a > 0.01;
        var bob = Math.sin(t * 1.2 + i * 1.3) * 0.06;
        dc.g.position.set(0.5 + (dc.at.x - 0.5) * a, 0.3 + (dc.at.y - 0.3) * a + bob, dc.at.z * a);
        var sc = 0.45 + 0.55 * a; dc.g.scale.set(sc, sc, sc);
        dc.g.rotation.set(-ndcS.y * 0.08, dc.ry * a + ndcS.x * 0.12, dc.rz * a);
      });
    }
    if (p.grid) {
      // 中心から外へ順に立ち上がる
      var ga = smooth(0.1, 0.9, act);
      p.grid.visible = ga > 0.01; p.grid.scale.setScalar(0.2 + 0.8 * smooth(0, 0.5, act));
      p.cols.forEach(function (cl) {
        var aa = ease(clamp(ga * 1.6 - cl.d * 0.45, 0, 1));
        var hh = Math.max(0.001, cl.h * aa * (1 + Math.sin(t * 1.6 - cl.d * 2.2) * 0.06));
        cl.m.scale.set(cl.cell, hh, cl.cell); cl.m.position.y = 0.03 + hh / 2;
      });
      p.grid.rotation.y = -0.25 + ndcS.x * 0.18;
    }
    if (p.stations) {
      p.lane.visible = act > 0.02; p.lane.scale.x = Math.max(0.001, smooth(0, 0.7, act));
      p.stations.forEach(function (st, j5) {
        a = ease(clamp((act - 0.2 - j5 * 0.08) / 0.55, 0, 1));
        var b = (0.001 + a) * (1 + Math.sin(t * 2 + j5) * 0.04);
        st.m.scale.set(b, b, b); st.m.visible = a > 0.01;
        st.m.position.y = st.y + Math.sin(t * 1.3 + j5 * 1.1) * 0.05;
      });
      var fa = smooth(0.4, 1, act);
      p.flow.forEach(function (f, j6) {
        var uu = frac(t * 0.07 + j6 / p.flow.length);
        p.curve.getPointAt(uu, _v); f.position.set(_v.x, _v.y, _v.z + 0.02);
        var sc = fa * Math.min(1, Math.sin(uu * Math.PI) * 3);
        f.scale.set(Math.max(0.001, sc), Math.max(0.001, sc), Math.max(0.001, sc)); f.visible = sc > 0.01;
      });
    }
  }

  /* ---------- 毎フレーム ---------- */
  var P = FORCE_P != null ? FORCE_P : 0, since = null, last = 0, running = false, raf = 0, dead = false;
  var perfN = 0, perfT0 = 0, perfDone = false, lowRes = false, eco = false, lastDraw = -10;
  // 画面の細かさ（スマホは2〜3倍）。描く面積が小さいスマホ・タブレット（約120万点まで）は画面の細かさどおり最大3倍、PCは従来どおり1.75倍まで。
  // 以前はスマホも1.75倍止まりで、実画面の文字がにじんだ（2026-12-18 社長「トップの画質がモバイルだと悪い」）
  function fullRatio() {
    var d = window.devicePixelRatio || 1, px = V && V.w ? V.w * V.h : innerWidth * innerHeight;
    return Math.min(d, px <= 1.2e6 ? 3 : 1.75);
  }
  // 重い端末で下げるときも、細かい画面では3分の2は残す（以前は1倍まで落とし、スマホでは文字が読めないほどぼやけた）
  function lowResRatio() { var f = fullRatio(); return f > 1 ? Math.max(1, f * 0.67) : 0.8; }
  function frame() {
    if (!running) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    var t = clock.getElapsedTime(), dt = Math.min(0.05, t - last); last = t;
    var target = FORCE_P != null ? FORCE_P : readProgress();
    P += (target - P) * Math.min(1, dt * 4.2);
    if (Math.abs(target - P) < 0.0005) P = target;
    panels.forEach(function (p) { if (Math.abs(P - p.own) < 1.2) request(p.def.img); });
    // 登場: 開いてすぐ、消えた板が奥から飛んでくる（画像を待たない）。途中の場面で開いたときは、もう並んでいる
    // 時計は描いたコマの分だけ進める（読み込みで描画が止まっても、登場が飛ばされないように）
    since = since == null ? (FORCE_P != null || P > 0.2 ? 20 : -0.25) : since + dt;
    if (FORCE_P == null && !texReady(DEF[0].img) && (texEntry(DEF[0].img).failed || t > 9) && nearTop()) { giveUp(); return; }
    // 描画が重い端末は、1秒ずつ見て2段階で軽くする:
    //   毎秒35コマ未満 → 解像度を下げる／下げても毎秒20コマ未満 → 省エネ（スクロール・カーソル・切り替えのときだけ描き直す。止まっている間は描かない）
    if (!perfDone && since > 2.8) {   // 登場の動き（2秒）と画像の読み込みが重なる間は測らない（一瞬の重さで解像度を下げないため）
      perfN++;
      if (perfN === 8) perfT0 = t;
      else if (perfN > 8 && t - perfT0 > 1.0) {
        var fps = (perfN - 8) / (t - perfT0);
        if (!lowRes && fps < 35) { lowRes = true; renderer.setPixelRatio(lowResRatio()); renderer.setSize(V.w, V.h, false); perfN = 0; }
        else { perfDone = true; if (fps < 20) eco = true; }
      }
    }

    if (!pointer || t - lastMove > 3) ndc.set(Math.sin(t * 0.33) * 0.5, Math.cos(t * 0.27) * 0.35);
    ndcS.x += (ndc.x - ndcS.x) * Math.min(1, dt * 5); ndcS.y += (ndc.y - ndcS.y) * Math.min(1, dt * 5);

    var par = V.D / 15, cy = V.cy;
    cam.position.set(ndcS.x * 0.85 * par, cy + ndcS.y * 0.5 * par, V.D);
    cam.lookAt(0, cy, 0);
    cam.updateMatrixWorld();
    ray.setFromCamera(ndcS, cam);
    if (ray.ray.intersectPlane(planeZ, cur)) curS.lerp(cur, Math.min(1, dt * 7));
    curLight.position.set(curS.x, curS.y, curS.z + 3.2); curLight.distance = 7 * par;

    // 板: 場面の位置＋登場＋ただよい＋カーソルの方への傾き
    var busy = since < 3.6;
    panels.forEach(function (p, i) {
      var o = poseAt(p, P), dl = [0.0, 0.5, 0.3, 0.62, 0.2, 0.72, 0.12, 0.8][i];
      var e = clamp((since - dl) / 1.35, 0, 1), en = e >= 1 ? 1 : 1 - Math.pow(2, -9 * e) * (1 - e), sg = i % 2 ? -1 : 1;
      var ready = texReady(p.def.img);
      p.rv = ready ? Math.min(1, p.rv + dt * 2.2) : 0;
      if (ready && p.rv < 1) busy = true;
      var on = smooth(dl + 1.0, dl + 1.55, since) * p.rv, ad = Math.abs(P - p.own);
      var calm = 1 - smooth(0.05, 0.5, ad);   // 主役のあいだは、ただよいを小さく
      if (p.own === 0 && !p.sub) calm = 0;
      var fl = V.VH * 0.011 * (1 - 0.75 * calm) * (0.7 + 0.3 * (1 - o.z / V.D));
      p.g.position.set(o.x * (0.35 + 0.65 * en) + Math.sin(t * 0.5 + p.seed * 2) * fl * 0.6, V.cy + (o.y - V.cy) * (0.3 + 0.7 * en) + Math.sin(t * 0.72 + p.seed) * fl, o.z - (1 - en) * V.D * 2.6);
      _e.set(o.rx + (1 - en) * 1.5 * sg + Math.sin(t * 0.6 + p.seed) * 0.02, o.ry + (1 - en) * 2.6 + Math.cos(t * 0.47 + p.seed) * 0.03, o.rz + (1 - en) * 0.5 * sg, 'YXZ');
      p.g.quaternion.setFromEuler(_e);
      tiltFull.setFromEuler(_e.set(-ndcS.y * 0.12, ndcS.x * 0.18, 0, 'XYZ'));
      p.g.quaternion.premultiply(tiltFull);
      p.g.scale.setScalar(o.s);
      p.g.visible = en > 0.001;
      p.lit = o.l * on;
      p.faceMat.emissiveIntensity = p.lit; p.papMat.emissiveIntensity = p.lit * 0.9;
      p.g.updateMatrixWorld();
      if (p.sub) { p.act = calm; return; }
      // カーソルの位置（その板の上）
      if (ad < 0.5) {
        _n.set(0, 0, 1).transformDirection(p.g.matrixWorld);
        _pl.setFromNormalAndCoplanarPoint(_n, _v.setFromMatrixPosition(p.g.matrixWorld));
        if (ray.ray.intersectPlane(_pl, _v2)) {
          p.g.worldToLocal(_v2);
          p.cur.x += (_v2.x - p.cur.x) * Math.min(1, dt * 8); p.cur.y += (_v2.y - p.cur.y) * Math.min(1, dt * 8);
        }
        p.curOn += (1 - p.curOn) * Math.min(1, dt * 3);
      } else p.curOn = 0;
      p.act = p.k === 0 ? (1 - smooth(0.02, 0.2, ad)) * smooth(dl + 1.4, dl + 2.3, since) * p.rv : 1 - smooth(0.05, 0.42, ad);
      animate(p, p.act, t, dt);
      p.g.updateMatrixWorld(true);
    });

    // 省エネのときは、動きがあるとき（スクロール・カーソル・登場・画像が出てくる途中）と1.5秒ごとだけ描く
    var moving = Math.abs(target - P) > 0.0005 || t - lastMove < 1.2 || busy;
    if (!eco || moving || t - lastDraw > 1.5) { renderer.render(scene, cam); lastDraw = t; }
    updateDom(P, t);
    updateTags(P);
  }

  // 描画が途中で切れたとき（PC のスリープ明け・ほかのタブの使いすぎなど）: 戻るのを3秒待ち、戻らなければ静止画にする
  var lostAt = 0;
  function seen() { return secTop() + geo.h > 0 && secTop() < innerHeight; }
  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault(); lostAt = Date.now(); stop();
    setTimeout(function () { if (lostAt && seen() && !document.hidden) giveUp(); }, 3000);
  });
  canvas.addEventListener('webglcontextrestored', function () { lostAt = 0; if (dead) return; makeEnv(); layout(); if (seen() && !document.hidden) start(); });
  function start() { if (lostAt) { if (Date.now() - lostAt > 3000) giveUp(); return; } if (!running && !dead) { running = true; last = clock.getElapsedTime(); if (!raf) raf = requestAnimationFrame(frame); } }
  function stop() { running = false; }
  // 画像が読めなかったとき・描画が切れて戻らないときは、静止画の見た目にする。途中の場面を見ていたら、同じ場面の静止画の所へ合わせる
  function giveUp() {
    if (dead) return;
    var ph = Math.round(P), mid = ph > 0 && secTop() < 0 && secTop() + geo.h > innerHeight * 0.5;
    dead = true; stop();
    sec.classList.remove('mf--live'); sec.classList.add('mf--static');
    panelsEl.forEach(function (el) { el.style.opacity = ''; el.style.removeProperty('--hy'); el.classList.remove('is-on'); setTabbable(el, true); });
    tags.forEach(function (tg) { tg.el.style.opacity = '0'; });
    if (mid && panelsEl[ph]) window.scrollTo({ top: Math.max(0, panelsEl[ph].getBoundingClientRect().top + window.scrollY - 90), behavior: 'instant' });
  }
  new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting && !document.hidden) start(); else stop(); });
  }, { rootMargin: '80px 0px' }).observe(sec);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else { measure(); if (secTop() + geo.h > 0 && secTop() < innerHeight) start(); }
  });
  var rsT = 0, lastW = 0, lastH = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rsT);
    rsT = setTimeout(function () { var w = stage.clientWidth, h = stage.clientHeight; if (w === lastW && h === lastH) return; lastW = w; lastH = h; layout(); }, 160);
  });

  if (QS.has('mfDebug')) {
    // 確認用: 見えている3Dの部品（影は除く）が画面のどこまで来ているか（CSS ピクセル）
    var bounds = function () {
      var r = canvas.getBoundingClientRect(), L = 1e9, R = -1e9, T = 1e9, B = -1e9, box = new THREE.Box3(), c = new THREE.Vector3(), mi = new THREE.Matrix4();
      function take(geo, mw) {
        if (!geo.boundingBox) geo.computeBoundingBox();
        box.copy(geo.boundingBox);
        for (var n = 0; n < 8; n++) {
          c.set(n & 1 ? box.max.x : box.min.x, n & 2 ? box.max.y : box.min.y, n & 4 ? box.max.z : box.min.z).applyMatrix4(mw).project(cam);
          var x = r.left + (c.x + 1) / 2 * r.width, y = r.top + (1 - c.y) / 2 * r.height;
          L = Math.min(L, x); R = Math.max(R, x); T = Math.min(T, y); B = Math.max(B, y);
        }
      }
      panels.forEach(function (p) {
        if (!p.g.visible || p.own !== Math.round(P)) return;
        p.g.traverseVisible(function (o) {
          if (!o.isMesh || o.geometry === UNIT) return;
          if (o.isInstancedMesh) { for (var i = 0; i < o.count; i++) { o.getMatrixAt(i, mi); _s.setFromMatrixScale(mi); if (_s.x > 0.02) take(o.geometry, mi.premultiply(o.matrixWorld)); } }
          else take(o.geometry, o.matrixWorld);
        });
      });
      return { L: Math.round(L), R: Math.round(R), T: Math.round(T), B: Math.round(B) };
    };
    window.__mf = { panels: function () { return panels; }, cam: cam, bounds: bounds, getP: function () { return P; }, getV: function () { return V; },
      ready: function () { return panels.length > 0 && panels.every(function (p) { return texReady(p.def.img); }); } };
  }
  layout();
  // 縦長は文章の高さから3Dの置き場所を決めるので、書体が届いて行数が変わったら置き直す（画面の大きさは同じままなので resize では拾えない）
  if (window.ResizeObserver) {
    var cpT = 0, cpH = '', copies = [].slice.call(sec.querySelectorAll('.mf-copy'));
    var cpKey = function () { return copies.map(function (c) { return c.offsetHeight; }).join(); };
    cpH = cpKey();
    var cpRO = new ResizeObserver(function () {
      clearTimeout(cpT);
      cpT = setTimeout(function () { if (dead) return; var k = cpKey(); if (k === cpH) return; cpH = k; if (V.mobile) layout(); else measure(); }, 120);
    });
    copies.forEach(function (c) { cpRO.observe(c); });
  }
  lastW = stage.clientWidth; lastH = stage.clientHeight;
  panelsEl.forEach(function (el) { var on = +el.dataset.mfStep === 0; el.classList.toggle('is-on', on); setTabbable(el, on); });
  curS.set(V.ax, V.ay, 0);
  sec.classList.add('mf--on');
  start();
  }
  }
})();
