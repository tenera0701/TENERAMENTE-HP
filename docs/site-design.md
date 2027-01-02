# サイトの見た目・トップページ・アクセス解析（CLAUDE.md の 8 章と 3 章のうち）

（2026-12-22 に CLAUDE.md から移した全文。記事を書くだけなら読まなくてよい。）

## 8. デザインシステム（2026-09 全面刷新）

サイト全体（`mieroom/` を除く）は **黒 × 紙白 × 青1色のエディトリアル** で統一されている。
ページを足す・直すときは以下に従う。

- **共通CSS**: `assets/site.css`（配色・タイポ・ボタン・罫線グリッド・ヘッダー/フッター・診断ウィジェット・LP互換クラス）。旧 `kintone.css` は廃止済み
- **共通JS**: `assets/chrome.js`（ヘッダー／ハンバーガーメニュー／フッター／スマホ固定CTA を `data-chrome="header|footer"` に差し込む）、`assets/site.js`（`.reveal` の出現・`.lines` の見出し立ち上がり・マーキー・パララックス）
- **ページの雛形**: `<html lang="ja" class="js">` → head に書体（`assets/fonts/v1/` の z4-0・z7-0・m6-0 の先読み3行と `assets/fonts.css`。中身は Zen Kaku Gothic New 400/500/700/900・Shippori Mincho 600・Instrument Sans / Serif・TNR Mono）と `assets/site.css`。Google Fonts は読まない → `<body data-active="services">`（ナビの現在地）。黒いヒーローで始まるページは `<body data-hero="dark">` を付ける（ヘッダー文字が白になる）
- **部品**: 見出しは `.sec-head`（左に `.index` の番号ラベル、右に `.h2` と `.lead`）、リストは `.rows > .row`、罫線グリッドは `.cells.cells--3 > .cell`、実画面は `.frame`、黒セクションは `.sec--dark`、締めは `.cta-band`
- **禁止**: グラデーション文字・紫〜青グラデ・パステル・浮遊図形や粒子・絵文字アイコン・アイコンバッジ・同型カードの均等並び・ピル型ボタンの多色使い。装飾ではなく余白・罫線・番号・実画面で見せる
  - **例外: トップの3D「会社のシステムができるまで」**（`assets/hero-system.js` / `hero-system.css`。2026-10-30 に社長の依頼「igloo.inc を参考に、システムを作る工程をアニメーションで」で作成）。宙を漂う書類・光の粒・データの粒・後ろの青い光は、この3Dの演出として意図して入れているので「禁止事項だから」と消さない。例外はこの3Dの中だけで、ほかのセクションやページには広げない。2026-10-30 に社長の確認を経て本番トップ（index.html）に反映。試作に使った `preview/index.html` はトップへ転送するだけのページにしてある。画面サイズを変えたら `?hxP=0〜4`（場面固定）で、文字と計器・ヘッダー・スマホ下の固定ボタンが重ならないかを確かめる
- **ロゴ**: `assets/img/brand/mark-*.png` `word-*.png`（`-dark` は紙白の上用、`-light` は黒の上用）。元画像 `logo-teneramente.png` から切り出したもの。ヘッダー・フッター（chrome.js）は表示の大きさに合わせて縮めた `*.webp` を使う（2026-11-01、表示を速くするため）。ロゴを差し替えたら webp も作り直す
- **ブログのカバー画像**: `scripts/gen-covers.js` が紙白ベースで自動生成。フォントは `C:/Users/<user>/.teneramente/cover-tools/fonts/`（Zen Kaku Gothic New / IBM Plex Mono / Shippori Mincho の TTF）を参照。作り直すときは `assets/img/covers/*.png` を消して `node scripts/build-index.js`
- **スマホの折り返し**: `assets/site.js` の orphanGuard が段落末尾の4文字（＋句読点）を `<span class="og">` で包み、「す。」だけが次行に落ちる“ぶら下がり”を全ページで自動防止する。見出しは `.lines`（1行=1ブロック）と `text-wrap: balance`、〜400px では見出しを一段小さくする（site.css 末尾）。新しい段落クラスを作ったら OG_SEL に追加する

### ホームページ制作のページと、さわれる見本（2026-12-23〜）
- **見本**は `demo/<名前>/index.html` の6つ（koumuten 工務店・yakitori 焼鳥店・biyoushitsu 美容室・machikoba 町工場・shika 歯科・okashi 焼き菓子店）。お店と会社は架空。`noindex` で、下の帯に「制作見本」と書く。
  色・書体・動きは業種ごとに別々で、8章の「黒×紙白×青」の縛りは受けない。受注した実績と混ぜて書かない。電話は 000-0000-0000、住所は 名古屋市〇〇区〇〇町1-2-3
- **見本を並べる部品**は `assets/site.css` の `.mozaik > .mz`（動画つき。`assets/hp.js` が画面に入ったときだけ読み込む）。写真と動画は `assets/img/mihon/`（`<名前>.mp4`・`.webp`・`-760.webp`・`-sp.webp`、解説用の `-1`〜`-4.webp`、スマホ用の軽い動画 `-m.mp4`）。見本の文や見た目を直したら、動画と写真も撮り直す。共有用の画像は `assets/img/og/` の JPEG
- **業種別ページと AI側の2ページ**（`homepage-*.html`・`excel-system-nagoya.html`・`ai-app-shiage.html`）と `lp-hplp.html`・`contact.html` は、共通CSSのほかに `assets/hp.css` を使う。`<body class="hp" data-svc="hp">`（開発のページは `data-svc="app"`）で、相談ボタンの行き先と下の固定ボタンが変わる。ページの中に `#soudan`（相談フォーム）があれば「無料相談」はそこへ動く
- **フォーム**は `assets/toiawase.js` の1か所。短い相談（`data-mini-form`）と `contact.html` が同じ送り方を使う。必須はお名前とメールだけ。送信は止めない（営業らしい文面には、届いた側に印が付くだけ）。営業・ご提案の窓口は `contact.html?type=eigyo`
- **制作費0円のキャンペーンの文**は、`assets/hp.js` の `CAMP` が `[data-camp]` に入れる（空にすれば業種別ページと見本一覧から全部消える）。ゴルフのサイト（`golf-hp/` の8ページ）は同じ文をHTMLにも直に書いてあり、翌朝の公開のときに `scripts/build-golf-blog.js` が `CAMP` に合わせる（入口の「制作費 0円」の数字も、`CAMP` が空なら消える。すぐ直すときは手元で動かして送る）。ほかに直接書いてあるのは `lp-hplp.html`・`homepage-seisaku-nagoya.html`・`lp-milpage.html`
- **ゴルフ専用のサイト**（`golf-hp/`・2026-12-28。2027-01-02 に検索対策で作り直し）: `index.html`（入口）＋ 業態別の `lesson`・`indoor`・`simulation`・`course`・`range.html` ＋ `hiyou.html`（費用）・`renewal.html`（古いHPの作り直し）＋ `blog/`（毎日の記事。決まりは `docs/golf-blog.md`）。夜のコース×芝の緑（`#5bd41f`）1色の別世界で、`site.css`・`chrome.js` は使わない（自前の `golf.css`・`golf.js`。フォームと悩みの道具だけ `assets/toiawase.js`・`assets/hp.js` を共用し、計測は `assets/milpage.js` を直接読む）。
  入口の3Dは `scene.js`（夜の165ヤードのパー3。`GolfScene.create(canvas)` → `set(0〜1)`・`render(秒)`）。読み込みが終わるまでと、3Dを出せない端末・動きを減らす設定では `img/yoru.webp`・`yoru-sp.webp`（3Dの1コマ目を撮った物）を見せる。3Dの1コマ目を変えたら撮り直す。場面の長さは `golf.css` の `.hikou`、場面の間だけ出る「とばす」は `.tob`。途中で3Dが止まったときは `golf.js` の `yame()` が写真と文に切り替える。
  見本は `demo/golf-lesson`・`golf-sim`・`golf-course`・`golf-range` の4つ（架空）。文を直したら `python -X utf8 scripts/build-demo-fonts.py golf-hp`（見本はその名前）で書体を作り直す。ゴルフの悩み診断（`golf/`）とは別物
  8ページは静的な HTML なので、文はそのまま手で直す。直したら `python -X utf8 scripts/golf-kugiri.py`（見出しなどが言葉の途中で折れないように切れ目を入れる）→ `python -X utf8 scripts/build-demo-fonts.py golf-hp`（書体）→ `python -X utf8 scripts/golf-blog-sozai.py moji`（記事の字）→ `node scripts/build-golf-blog.js`（記事・一覧・`golf-hp/sitemap.xml`）→ `node scripts/check-golf-blog.js`（点検）の順に動かす。文の中の「1万円」「36か月」などを途中で折らない印（`<span class="nb">`）は `build-golf-blog.js` が付けるので、手で書かない。
  業態別5ページは、最初の画面の組み方（`.gt`・`.gt.yo`・`.gt.ue`・`.gt.wa`）と段の順番をわざと変えてある（「ひな形は使わない」と言うページなので、そろえない）。スマホを横に持ったとき（高さ500px以下）だけは、どのページも「写真を後ろに敷き、見出しからボタンまで1画面」の組みにそろえる（`.gt.gt`）。
  つまみや印を動かしても下の中身が動かないよう、いちばん長い結果の高さを `golf.css` の末尾に幅ごとに書いてある（`.o-in`・`.o-ra`・`.o-hi`・`.han`・`.sira .ans`）。道具の文を変えたら、全部の目盛りで測り直す。見出しの形をした短い文は、`h3` ではなく `<p class="hd3">`（前後の見出しの順番を崩さないため）。短い文（`p`・`dd`・`li`・`td`）は言葉の切れ目で折れる。記事の長い本文だけは、ふつうの折れ方。
  料金の段（`.nd`）の制作費の文は `data-camp`（`assets/hp.js` の `CAMP`）から出る。開いた直後は最初の画面だけ先に並べる（`html.saki`。本体の `chrome.js` と同じ考え方で、戻すのは `golf.js`）
- フォームを下の階層に置くときは `data-root="../"`、業種を選んでもらうときは `data-gyoshu-opts="A|B|C"` を付ける（`assets/toiawase.js`）
- 業種別ページを足すときは、`chrome.js` のフッター・`homepage-mihon.html`・`scripts/build-index.js` の `staticUrls` と `PILLAR_TO_CARD`・`llms.txt` にも足す

### トップページに出す「おすすめ記事」
- TENERAMENTE のトップ（index.html）のブログ3件は、`scripts/build-index.js` の `HOME_PICKUP` に並べた slug の順で表示される。ここを空にすると従来どおり最新3件になる。
- ミエルームのトップ（mieroom/index.html）のブログ3件は、HTML に直接書いてある（`a.btcard` が3つ）。画像は `assets/cover-bg/<name>.webp` を使う。
- **表示の速さ**（2026-11-01、社長の指示「開いて重くて遅いと離脱に繋がる」）: トップ（index.html）とミエルームのトップは、Meta ピクセルの本体（fbevents.js）はページの読み込みが終わってから取りに行く（計測の呼び出しは貯めておくので PageView は今まで通り送られる）。3D は文字が出たあとに組み立て始め、区間の位置は毎フレーム測らない。新しいページや部品を足すときも、描画を止める読み込み（同期の `<script>`・よその置き場の `<link rel=stylesheet>`）を head に足さない。測るときは Lighthouse（スマホ）と、GPU ありの実ブラウザで「固まる時間」を見る（Lighthouse は WebGL をソフトで描くので、3D のページは実機より重く出る）
- **書体と部品は自社の置き場から**（2026-12-25、社長の指示「開くの遅いから早くなるように」「日本でアクセス優先」）: 重さの半分以上が書体（1ページ約100個・約1,000KB）だったので、使う字だけに分けて `assets/fonts/v1/` に置いた（1ページ15〜38個・約300〜490KB。見た目は同じ）。**Google Fonts・cdnjs・jsDelivr の読み込みを足さない**（3D・スクロール・記事の描画の部品は `assets/vendor/`）
  - 分け方は「共通（先読み）→ 追加（使ったことのある字）→ 控え（書体に入っている残りの字ぜんぶ）」。新しい記事に珍しい字が出ても控えから出るので、毎回の作り直しは要らない。作り直すときは `scripts/build-fonts.py`（使い方は中の説明）。中身を変えたら置き場の番号（v1）を上げる（古い控えと混ざらないように）
  - 太さ900を読むのは `assets/hp.css` の部品だけ。問い合わせページの見出しは700に固定してある（900の書体が前からは読まれていなかったため）
  - 明朝は字詰め（palt）を外してある。Google が配る物に入っていないためで、入れると見出しの字の間が変わる。等幅の英字は IBM Plex Mono を分けた物で、元の名前を使えない決まりなので `TNR Mono` と呼ぶ
  - 見本（`demo/`）は1つずつ `demo/<名前>/fonts/` に使う字だけを置く。**文章を直して新しい字を足したら `python -X utf8 scripts/build-demo-fonts.py <名前>`**（足りない字は端末の書体で出てしまう）
  - 計測と同意バナーの部品（`assets/milpage.js`）はページが出そろってから読む。`assets/chrome.js` は、リンクに触れた時点で行き先のHTMLを先に取りに行く（ページは動かさないので計測に数えられない。動かす先読み prerender は二重に数えられるので使わない）
  - 写真はスマホ用の小さい物を `srcset` で出す。幅は 760・1100・1440 の3段（実績の画面の写真は 960・1600）。高さに合わせて切り抜く写真は、`sizes` を大きめ（140vw）に書かないと粗くなる。トップの記事3本は `data/home-posts.json`（`build-index.js` が作る）から読む
- **ミエルームのトップの3D「独自機能」**（`mieroom/assets/hero-flow.js` / `hero-flow.css`。2026-11-01 本番反映・**2026-12-24 黒い空間のデザインに作り直し**）: 社長がXの動画（@tomoki_sbt の投稿）を指定して「このデザインに変更して」。黒い空間に、ミエルームの実画面を映した黒いガラスの板が8枚浮き、その手前に巨大な文字（「不動産会社が作ったから現場で使える」「PC作業をAIで軽減するシステム!!」＝社長の文。変えない）が重なる。文字組みは、1行目「不動産会社が作ったから」を細く小さめ、2行目「現場で使える」を太く巨大にして、**2行の左右の端をそろえる**（大きさは hero-flow.css の `--f` 1つ。文字を右の板にかけない。社長「文字配列をもっと見やすく・おしゃれに」「背景のデザインは完璧」2026-12-24）。文章の左の余白は、広い画面では画面幅の12%まで（`--hero-x`。中央そろえに戻さない。社長「左に寄せて。詰め過ぎず、いい距離感」2026-12-25）。これより詰めると左の小さな板に見出しが重なる。トップの上のメニューのロゴも同じ線にそろえてある。消えた板が奥から飛んできて順に画面が点く → スクロールで横1列に並ぶ → 1枚ずつ手前に来る、の順。板の位置は hero-flow.js の INTRO・ROW・NEXT（スマホは _P）に画面の割合で書いてある。最初の画面のあいだはヘッダーとスマホ下のボタンも黒い地（ヘッダーは `html.hd-dark`・文章が裏を流れるあいだは黒い帯 `hd-solid`、下のボタンの帯は `html.cta-dark`。切り替えは index.html の末尾の `hd()`）。白い地の3D（11-01〜12-23）には戻さない。場面は、最初の画面＋独自機能 01 申込〜入金・02 書類の自動作成・03 LINEマイページ・04 拡張機能・05 MEO・AIO対策 を、実画面の3Dで見せる。「オプション」の表記は出さない（社長の指示）。実画面は `mieroom/assets/hero/`、場面固定は `?mfP=0〜5`（0.5 で横1列）、静止画版は `?mfStatic`。3D が使えないときは `.mf--static`＝**今の3Dの各場面を写した静止画**（`mieroom/assets/hero/still-0〜5.webp`・スマホは `still-0m〜5m.webp`）と文章を縦に並べる（2026-12-22。それまでは前のトップの iMac の絵に戻っていて「たまに前のデザインが出る」と指摘された。前のデザインには戻さない。**3Dの画面を差し替えたら静止画も撮り直す**＝`python scripts/shoot-mieroom-hero.py <公開用の一式のフォルダ>`）。`mieroom/preview/` はトップへ転送するだけのページ。その下の「最新機能（NEW）」の段の画像は `mieroom/assets/new/`（アプリ本番 main の使い方ガイドで確かめた機能だけ載せる）
- **アクセス解析**（2026-11-25 にミルページから ATLAS へ移した）: GA4（G-7GB2364PBY）と Clarity（xyhqpguofs）は **ATLAS の読み込み部品**（assets/milpage.js → ATLAS の `/t/<キー>/site.js`）が読み込む（ID は ATLAS の「サイト分析 → サイト演出 → 解析の同意」で設定。Cookie バナーで「同意する」を押した訪問者だけ計測。同意の保存名はミルページのときと同じ `mp_consent_4e9ded06944b4fdbab4fc27f1bb36c41`）。ミルページは 2026-11-25 に止めた（ブログの取り込み sync-milpage.yml は手動実行だけ）。Search Console は sc-domain:teneramente.jp で設定済み。**assets/analytics.js で計測タグを読み込まないこと**（同意前にも計測してしまい、同意した人は二重に数えられる）。「よく読まれている記事」はまだ編集部の選定。GA4 にデータが溜まったら実績ベースに置き換える。

### 開いた直後だけ、画面の外を後回しにする（2026-12-25）

- 日本語の長いページは、通信が終わっていても、全部の文字を並べる計算に0.5〜0.9秒かかる（最初の文字がその分遅れる）
- 各ページの頭の1行が `html.saki` を付け、`assets/site.css` の末尾の指定が2つ目以降の区切り・記事の6つ目以降の段落・フッターを後回しにする。最初の表示が出たら `assets/chrome.js` が少しずつ並べて印を消す
- 住所に `#…` が付いているとき・検索結果から文の途中へ飛んできたとき（`:~:`）・再読み込み・「戻る」では付けない。開いた後に画面を押した・キーを打ったときは、その瞬間に消す（どれも、仮の高さのまま行き先を決めて位置がずれるのを防ぐ）。`chrome.js` が読めなくても、読み込み完了の3秒後に消える
- 新しいページを作るときも、頭の1行（`blog-post.html` と同じ物）をそのまま入れる。ページの中身は `body` のすぐ下に `section` で区切ると効く
- 速さを比べるときは、時間をあけずに交互に測る（PCの混み具合で0.2秒ほど動く）。通信量だけでなく「最初の文字が出るまで」を必ず見る。書体の先読みを足すと、遅い回線では最初の文字が遅れることがある
