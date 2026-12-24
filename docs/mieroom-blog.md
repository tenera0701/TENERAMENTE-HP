# ミエルーム ブログとミエルームHPの決まり（CLAUDE.md の 10 章）

（2026-12-22 に CLAUDE.md から移した全文。文中の「3 章」は `docs/blog-style.md`。）

## 10. ミエルーム ブログの記事ルール（mieroom/posts/）

ミエルーム（賃貸仲介の業務管理システム）のブログは、TENERAMENTE ブログとは別の仕組み・別の読者。

- **公開先は https://mieroom.cloud/**（2026-11-17〜。社長の指示「ミエルームのHPは mieroom.cloud で。teneramente.jp/mieroom/ は作らなくていい」）。
  直す場所は今までどおりこのリポジトリの `mieroom/`。main に push すると `.github/workflows/publish-mieroom-site.yml` が `scripts/build-mieroom-site.js` で一式を作り、公開用リポジトリ tenera0701/mieroom-site（GitHub Pages・独自ドメイン mieroom.cloud）へ送る。mieroom-site は自動で上書きされるので直接直さない
  - 旧URL（teneramente.jp/mieroom/…）は入口だけ。各ページの head の先頭の `<script data-moved>` と `<meta http-equiv="refresh" … data-moved>` が新URLへ移す（一式を作るときに外れる）。手書きで新しいページを足すときもこの2行を入れる（生成ページは build-mieroom.js / build-mieroom-guide.js が入れる）
  - 検索向けURL（canonical・og・JSON-LD）は https://mieroom.cloud/… で書く。`mieroom/` の外へは `../privacy.html` のような相対パスで書けば一式を作るときに teneramente.jp の絶対URLに変わる。先頭が `/` のパス（`/assets/…`）は2つのドメインで指す先が変わるので使わない（例外は `/assets/analytics.js`）
  - `mieroom/` フォルダは消さない（ATLAS の自動返信メールの資料PDF・予約ページのリンクが旧URLを指している）
  - Search Console は mieroom.cloud のドメインで別に見る（DNS の TXT で所有確認済み）
- **ミエルームのブログのカバーはコードで描かない**（2026-11-17 社長の指示「今の画像（図形のカバー）のデザインは一切使わない。画像は毎回 ChatGPT で」）。`gen-covers-mieroom.js` は ChatGPT の画像（待ち行列の coverImage / coverTitle）がある記事だけを返し、無い記事は一覧で文字だけの表紙・記事ページは表紙なしで公開する。画像は定期タスク blog-cover-chatgpt が公開日に関係なく作って差し替える（ミエルームは1回5件まで）
- **ミエルームHPの見た目と動き（2026-12-07〜）**: 白×緑・要所だけ黒に反転（社長が見本3案から選択。その前の深緑一色は「濃すぎる」）。トップの最初の画面（3Dの段）だけは 2026-12-24 から黒い空間（社長がXの動画で指定。くわしくは `docs/site-design.md` の「ミエルームのトップの3D」）。
  - 色の決めごとは、トップ `mieroom/index.html` のインライン CSS の「白×緑・要所だけ黒に反転」の段と、ほかのページが読む `mieroom/assets/site.css` の末尾の同じ段。黒に反転する段は `section.inv`（その中だけ色の変数を暗い地用に切り替える）、薄いグレーの段は `section.tone`。ほかのページは締めの帯（.final・.cta-band・.cmp-cta）とフッターだけ黒
  - 全ページの head で `assets/bp-bg.js`（薄い方眼＋間取りの線画の背景。スクロールとマウスで動く）と `assets/fx.js`（ページを開く・移るときの幕、縮むヘッダー、読み進み具合の線、カードの光る縁、カバーフロー `[data-fx-cover]`、カルーセル `[data-fx-carousel]`）を defer で読む。記事・使い方ページ・404 は生成スクリプト（build-mieroom.js・build-mieroom-guide.js・build-mieroom-site.js）が入れる。**新しいページを手で足すときも、この2行と、Oswald 入りの文字の読み込みを入れる**
  - 幕（ページを開くとロゴの黒い幕が上へめくれる）は CSS だけで動く（index.html と site.css の「幕」）。動きを減らす設定の人には、幕・自動送り・横流れを出さない
  - 実画面を大きく見せる所（トップのカバーフローなど）には、管理会社・元付会社・住所をぼかした画像（`mieroom/assets/guide/`・`assets/hero/` の物）を使う。新しい画面の写真を足す前に、会社名・住所・お客様名が読めないかを拡大して見る
  - 色を変える依頼が来たら、本番のトップに色だけ当てた見本を2〜3案撮って選んでもらってから作る（11月末〜12月に、言葉だけで進めて3回やり直した）

- **記事どうしのつながり（2026-12-18〜。検索エンジンが全部の記事をたどれるようにするため）**: 本文のすぐ下の「無料ひな形・開業ガイド」の帯（2026-12-23〜。`scripts/mieroom-tpl-card.js` が slug で選ぶ。当たらない記事には出ない）、記事の下の「関連記事」6本、全ページのフッターの「おすすめの記事」8本（編集部の選定。閲覧数の裏付けが無いので「よく読まれている」とは書かない）は `build-mieroom.js` が自動で入れる（人気記事の並びは `scripts/mieroom-popular.js` の LIST だけで直す）。生成記事のスマホでは、本文を半分ほど読むと資料請求のボタンが下に出る（fx.js）。どれも本文には書き足さない
- **置き場所**: `mieroom/posts/<slug>.md`（slug は日付なしの半角英数字＋ハイフン。既存の `mieroom/articles/*.html` と重複させない）
- **下書き置き場**: `mieroom/drafts/<slug>.md`。**ビルド対象外**（公開されない）。公開するときは `mieroom/posts/` へ移してビルドする。自動投稿ではここを読まない・書かない
- **生成**: `node scripts/build-mieroom.js` が `mieroom/articles/<slug>.html`・`mieroom/blog.html` の一覧・`mieroom/assets/covers/<slug>.png`（カバー画像）を更新する。そのあと `node scripts/build-index.js` を実行すると sitemap に載る
- **META**（直したときは `"updated": "YYYY-MM-DD"` を足す。sitemap と構造化データの更新日になる。`date` は変えない）: `title` / `date`（YYYY-MM-DD）/ `category` / `excerpt`（1〜2文）/ `hook`（カバー画像に載る一言。18〜24字。記事を読みたくなる要点を1つ）/ `tags`（3〜5個）。category は次の5つのどれか: `売上管理` `業務効率化` `集客・広告` `組織・育成` `DX`。`"pinned": true` を付けた記事は、ブログ一覧の先頭に横長の大きいカード（📌 まず読んでほしい記事）で固定される（2026-11-03〜。社長が指定した記事だけに付ける。**毎朝の自動投稿では付けない・外さない**）
- **本文**: 4,000〜5,500字、H2 は「## 見出し」で7〜9本（番号は書かない。2026-10-28 社長の指示で分厚くした。それまでは 2,000〜3,000字・5〜8本）。チェックリスト・よくある失敗と、最後の3つの H2「自分で進める場合と、ツールや専門家に任せる場合の分かれ目」→「よくある質問」→「まとめ」は 3 章と同じく入れる。3 章の「書き方の落とし穴」も同じ。使えるのは見出し・段落・箇条書き・番号付き・**表**（`| … |`）・太字・斜体・リンク・行頭が `<` の生HTML
- **記事の構成は TENERAMENTE ブログと同じにする**（2026-09-06〜）。リード → 結論ボックス → 目次（自動）→ 本文 → FAQ → まとめ の順で書く：
  - **目次**は H2 から `build-mieroom.js` が自動生成し、結論ボックスの直後・最初の H2 の直前に入る。書かなくてよい（H2 が2本以上あるときだけ出る）
  - **結論ボックス**はリード直後に置く: `<div class="conclusion"><h4>この記事の結論</h4><p>要旨を1〜2文。<strong>要点</strong>を1つ強調。</p></div>`
  - **比較表**を1つ以上入れる（Markdown の表が使えるようになった）
  - **FAQ** を末尾のまとめの前に4〜5問: `<details class="faq"><summary>質問</summary><div class="faq-a">回答</div></details>`
  - 補足は `<div class="callout"><div class="ct"><span class="ci">✓</span>見出し</div><p>本文</p></div>`、注意は `<div class="callout warn">…</div>`
- **読者**: 賃貸仲介・不動産仲介の店舗オーナー、店長、これから開業する人。「です・ます」調。一人称は「ミエルーム」または「当社」
- **最後の訴求**は 3 章「CTA」の「最後の訴求段落は具体的に書く」に従う（「ミエルームなら〜」→ 楽になること → 「資料のご請求やデモアカウントの発行は、この下のボタンからお気軽にどうぞ」）。待ち行列の `pillar` が `../template/…` `../kaigyo.html` `../guide/…` のときも、リンクは同じくこの段落で1回だけ。ひな形なら「この記事の項目を入れたExcelのひな形を、[無料で配っています](../template/….html)。件数が増えてきたら、ミエルームなら〜」の順で書く（ひな形を先、製品をあと）。ひな形に実際に入っている項目だけを書く
- **内部リンク**（記事は `mieroom/articles/` に置かれるので相対パスに注意）: 製品トップ `../index.html`、機能一覧 `../features.html`、無料ひな形 `../template/`、開業する方へ `../kaigyo.html`、他の記事 `./<slug>.html`、TENERAMENTE 側のページ `../../lp-ai.html` など
- **書いてよい製品の事実**: 申込管理表／売上管理／反響管理／接客管理／申込・入金管理（後ADを案件ごとに記録、一部入金・分割入金、確定売上と見込みの分離）／接客・反響成績の可視化／反響分析／フォーム自動取込・メール自動取込／メールの自動返信と自動追客（AIの追客は、決めた回数まで自動で送り、返信が来たら止まる）／来店予約・来店アンケートのフォーム／社内チャット／経理・勤怠・給与／デモアカウント発行／最短即日スタート／初期設定の代行。**オプションの機能**（「オプション」と添えて書く）: LINE連携・SMSの送信／業者間サイト連携（拡張機能）／初期費用の見積／間取り作成・マイソク作成／契約書類の作成／領収書の読み取り／MEO・AIO対策。くわしい動きとオプションかどうかは `scripts/mieroom-guide-data.js` が正。**Excel からの移し方は「表の形を見てご案内」まで**（取り込めるのは決まった形の表だけ。「そのまま取り込める」と書かない）。**「物件コンバータ」は提供中**（2026-12-24 社長「提供している・残す」）。書くときは「オプション」と添える。**無料お試し期間は無い**（FAQ に明記。「無料で試せる」と書かない）。**料金は、記事にもページにも金額を書かない**（2026-12-23 社長「金額は出さない」。書くなら「使う機能によって変わるため、お見積りでご案内」まで。11-03 にピン留めの比較記事 `bukken-converter-hikaku` へ載せていた金額もこの日に外した。戻さない）。`bukken-converter-hikaku` ではミエルームを「当社」と書かない（社長の指示。公式ブログの記事であることは冒頭の注記で示す）。
- **機能の使い方ページ**（2026-09-24〜）: `mieroom/guide/<slug>.html` の16枚（トップの「主要機能」カードから開く）は `node scripts/build-mieroom-guide.js` が作る**生成ページ**。手で直さない。中身は `scripts/mieroom-guide-data.js`（出典はアプリ本体の使い方ガイド `templates/guide.html` だけ。オプションかどうかは `app.py` の NAV_PERM_OPTION_KEYS・PLAN_OPTION_DEFS も見て、option に明記）、実画面は `scripts/make-mieroom-guide-shots.py` がアプリの `static/manual/*.png`（一部は LP 用の実画面 `mieroom/assets/app-*.webp` と、アプリのフォルダ内の営業資料・営業LPの素材 `app:`）から切り出す。開発用URL・QR・電話番号・メールアドレス・住所（番地）・免許番号・実在の企業名はぼかす（位置は元画像の座標で決め打ち。元画像が撮り直されるとスクリプトが止まるので、ぼかし位置を確かめてから `--accept` で作り直す）。毎朝の自動投稿では触らない（sitemap への掲載だけ build-index.js が行う）
- **比較ページ**（`mieroom/compare.html` と `mieroom/hikaku/`）: **2026-12-24 から非公開。記事からリンクしない。他社のサービス名を並べて紹介する記事も、新しく作らない**（12 章）。生成ページなので手で直さない。毎朝の自動投稿では触らない
- **`seoTitle`**（META・2026-12-24〜）: 検索結果に出す題名だけを、画面の題名と変えたいときに足す（ブラウザのタブと検索向け。画面の題名・一覧・表紙は `title` のまま）
- **例文の箱**: `<div class="callout rei">…</div>` にすると、右上に「コピー」のボタンが付く（文例集の記事用。`tsuikyaku-mail-reibun` が見本）
- **狙いキーワード**: `data/seo-keywords-mieroom.json`（`node scripts/seo-queue.js next --site=mieroom` / `done <id> <slug> --site=mieroom`）。足すときの決まり（2026-12-24 直し）: 「賃貸仲介 業務管理システム」「追客システム 比較」のような**大きい言葉は、今ある「選び方」の記事と機能一覧に任せる**（受け持つはずだった比較ページは非公開・12 章）。新しい記事はそれと食い合わないように、**現場の人が打つ細かい言葉**（〇〇 エクセル・テンプレート・例文・やり方・仕事内容）を選ぶ。「後AD」「AD」は広告の意味の検索に埋もれるので「賃貸仲介」を必ず添える。今ある記事と近いときは、intent に「〇〇は <slug> にあるので、△△にしぼる」と書いて食い合いを防ぐ
- 数値・事例・実績の捏造禁止、競合批判なし、連絡先を書かない、は TENERAMENTE ブログと同じ

## 11. ミエルームHPのページの作り方（2026-12-23〜）

狙いは「細かい言葉で見つけてもらう → 無料のひな形で役に立つ → 資料請求・オンライン説明へ」。

| 直したいもの | 直すファイル | 作り直す命令 |
|---|---|---|
| 全ページのメニュー・フッター・おすすめの記事 | `scripts/mieroom-popular.js`（NAV・footCols・LIST。1か所だけ） | `node scripts/build-mieroom.js` |
| ひな形の一覧と5枚（`template/`）・開業（`kaigyo.html`）・会社情報（`about.html`） | `scripts/mieroom-pages-data.js`（文章）・`scripts/build-mieroom-pages.js`（形）・`mieroom/assets/pages.css`（見た目） | `node scripts/build-mieroom-pages.js` → `build-mieroom.js` → `build-index.js` |
| 機能16ページの題名・説明・「選ぶときに確かめること」・関連記事 | `scripts/mieroom-guide-seo.js`（使い方の中身は `mieroom-guide-data.js`） | `node scripts/build-mieroom-guide.js` → `build-mieroom.js` |
| 記事の下の「ひな形・開業」の帯と「不動産ツール比較」の帯（比較の帯は今は非公開） | `scripts/mieroom-tpl-card.js` の RULES・HIKAKU | `node scripts/build-mieroom.js` |
| 不動産ツール比較（`hikaku/` と `compare.html`。今は非公開） | 12 章 | `node scripts/build-mieroom-hikaku.js` → `build-mieroom.js` → `build-index.js` |
| ひな形のExcel | `scripts/make-mieroom-templates.py` → `scripts/finish-mieroom-templates.ps1` → `scripts/finish-mieroom-templates.py` | 下の手順 |

- 骨格（head・ヘッダー・フッター）は `scripts/mieroom-shell.js`、文字の折り返しなどの小道具は `scripts/mieroom-text.js`。`mieroom/template/`・`guide/`・`kaigyo.html`・`about.html` は**生成ページなので手で直さない**
- **Excelのひな形の作り直し**: Python（openpyxl）で5冊を作る → 本物の Excel で計算させて保存し、見本のPDFを出す（ps1。Excel が入った Windows だけ） → 保存で入る個人名・場所の文字を消し、見本の画像を作る（py）。**出す前に、作成者がミエルームだけで、PCのフォルダ名や個人名が残っていないかを必ず調べる**。シート保護・マクロ・外部へのリンクは入れない。見本の行は「見本 一郎」「見本マンション」のように架空と分かる名前にする
- ひな形は登録なしで配る（メールアドレスを聞かない）。ダウンロードのボタンは黒、資料請求は緑で、役目を分ける
- **開業ページの数字**（手数料・日数・分担金など）は、公的な手引き（埼玉県・関東地方整備局）で確かめた物だけを、出典と確認日つきで載せている。足すときも公的な資料で確かめてから。年に1回見直す
- **会社の事実**: 「賃貸仲介の店舗を10店舗経営」は社長に確認ずみ（2026-12-23）。会社情報ページの「文章の作成には、AIも使っています」は事実なので消さない
- 呼び名は「業務管理システム」「機能一覧」にそろえる（前は「業務管理ツール」「機能・事例」）
- 資料請求フォーム（`request.html`）の電話番号は任意（2026-12-23。ATLAS は お名前＋メールか本文 があれば受け付ける）。項目を必須に戻さない
- `sitemap.xml` の更新日は、記事は META の日付、記事以外のページは `scripts/build-index.js` の `MIEROOM_REVISED`（1つの日付が、記事以外の全ページに付く）。まとめて直したときだけ変え、小さな直しでは変えない

## 12. 不動産ツール比較（`mieroom/hikaku/`・`mieroom/compare.html`。**2026-12-24 から非公開**）

> **今は公開していない。** 2026-12-24 社長「比較ページ一旦けしてほしい。他社のためにもなっちゃってるよね？」
> - 9つのURLは「機能一覧」（`features.html`）へ送るだけの小さなページにしてある。メニュー・フッター・記事の下の帯・サイトマップ・`llms.txt` からも外した
> - **公開していないあいだは、比較ページへのリンクを記事に書かない。他社のサービス名を並べて紹介するページや記事を新しく作らない**（他社の宣伝になるため）。すでにある物件コンバーターの記事（`bukken-converter-hikaku`）は残している
> - 3か月に1回の見直しも、公開していないあいだはしない
> - **戻し方**: まず下の「3か月に1回の見直し」をして、確認日を新しくする。次に `scripts/mieroom-hikaku-switch.js` の `HIKAKU_OPEN` を `true` にして、`node scripts/build-mieroom-hikaku.js` → `build-mieroom-pages.js` → `build-mieroom.js` → `build-index.js`。手で消した所は、非公開にしたコミット（題名に「不動産ツール比較を非公開に」）の差分から戻す：記事21本の本文の案内／トップのよくある質問の1文（画面と構造化データの2か所）／`llms.txt`／会社情報ページの文（`scripts/mieroom-pages-data.js` と `build-mieroom-pages.js`）／待ち行列の `pillar` と `intent`／説明書（このファイルの「最後の訴求」の `../hikaku/…` の書き方・「比較ページ」・「狙いキーワード」、リポジトリの `CLAUDE.md`）

狙いは「賃貸仲介 業務管理システム」「追客システム 比較」「業者間サイト 比較」のような、**ツールを探している人の言葉**で見つけてもらうこと（社長の依頼 2026-12-24）。置き場所は mieroom.cloud の中（社長が選択）。

### 守ること
- **運営が当社であることを、どのページでも最初に書く。** 自社のサービスには「当社」の印を付ける。第三者のサイトのように見せない（景品表示法のステルスマーケティングの規制）
- **他社のことは、公式サイトに書いてあることだけ。** 口コミ・ほかの比較サイト・記憶で書かない。1つの事実に、公式の文字（`evidence`）と `url` を必ず付ける。見つからない項目は `null`（画面では「—」。「無い」という意味ではないと、ページに書いてある）
- 点数・順位・「おすすめ1位」を付けない。並びは当社 → 型ごとに名前の順。他社の短所・不具合・事故は書かない。「他社にない」「唯一」と言い切らない
- 公式に「開発中」「提供予定」とある機能は、使えると書かない。今使える状態かを確かめられないサービスは載せない（`skip`）
- **調べたときのメモ（`notes`）は入れない**（このリポジトリは公開）。ミエルームの料金の金額は書かない（「お見積り」）
- 物件コンバーターの比較だけは記事（`mieroom/posts/bukken-converter-hikaku.md`）。検索で上にいるので場所を変えない

### ファイル
| 直したいもの | 直すファイル |
|---|---|
| 他社の事実（会社名・機能・料金） | `data/hikaku/<分野>.json`（chukai 業務管理と反響管理／tsuikyaku 追客／gyoshakan 業者間サイト／denshi 申込契約／madori 間取り／ai） |
| 当社の行・型の分け方・文章・題名・質問 | `scripts/mieroom-hikaku-data.js`（MIEROOM・PAGES・PAIR・HUB） |
| ページの形・表・構造化データ・SNS用の画像 | `scripts/build-mieroom-hikaku.js`（見た目は `mieroom/assets/hikaku.css`・動きは `hikaku.js`） |
| メニューとフッターの並び | `scripts/mieroom-popular.js` |

- 公式に「無い」「開発中」とある項目は `"no": true` を付ける（表には出るが、絞り込みには当たらない。「まとめて管理」などで、自動とは書いていない物にも付ける）。絞り込みのボタンの名前は `chip`（`null` で出さない）
- 型は `types`（サービスの id → 型の名前）で割り当てる。型の名前は `order` にある物だけ（無いと作るときに止まる）
- 同じデータを別のページで使うとき、そのページ向けの紹介文は `summaries`、「合いそうな店」は `fits` に書く（2つのページに同じ文を並べない）
- 分野によって名前の書き方が違う同じサービスは、HUB の `same` に足す（入口の数で1つと数えるため）
- 4社の違いのページの文の証拠は `data/hikaku/pair.json`（表には出ない。点検だけで使う）
- 分野を増やすとき: JSON を作る → PAGES に1つ足す → HUB.flow と `mieroom-popular.js` に足す

### 3か月に1回の見直し（次は 2027年3月）
1. `python scripts/check-mieroom-hikaku.py` … 全部の公式ページを開いて、証拠の文字が今もあるかを調べる（読むだけ・数分）。出てきた行の公式ページを開き、`value` と `evidence` を直す
2. 名前が変わった・終わった・新しく出たサービスを確かめて、足す・外す
3. `scripts/mieroom-hikaku-data.js` の `YM`・`CHECKED_JA`・`MODIFIED` を直して作り直す（**確かめていないのに日付だけ新しくしない**）
- 料金が変わると分かっている物: 不動産業務エクスプレスのプロ（2027年1月1日の新規から月1,980円）、Microsoft 365 Copilot Business の割引（2026年12月31日まで）
