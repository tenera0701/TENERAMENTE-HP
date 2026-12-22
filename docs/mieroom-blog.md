# ミエルーム ブログとミエルームHPの決まり（CLAUDE.md の 10 章）

（2026-12-22 に CLAUDE.md から移した全文。文中の「3 章」は `docs/blog-style.md`。）

## 10. ミエルーム ブログの記事ルール（mieroom/posts/）

ミエルーム（賃貸仲介向け 業務管理SaaS）のブログは、TENERAMENTE ブログとは別の仕組み・別の読者。

- **公開先は https://mieroom.cloud/**（2026-11-17〜。社長の指示「ミエルームのHPは mieroom.cloud で。teneramente.jp/mieroom/ は作らなくていい」）。
  直す場所は今までどおりこのリポジトリの `mieroom/`。main に push すると `.github/workflows/publish-mieroom-site.yml` が `scripts/build-mieroom-site.js` で一式を作り、公開用リポジトリ tenera0701/mieroom-site（GitHub Pages・独自ドメイン mieroom.cloud）へ送る。mieroom-site は自動で上書きされるので直接直さない
  - 旧URL（teneramente.jp/mieroom/…）は入口だけ。各ページの head の先頭の `<script data-moved>` と `<meta http-equiv="refresh" … data-moved>` が新URLへ移す（一式を作るときに外れる）。手書きで新しいページを足すときもこの2行を入れる（生成ページは build-mieroom.js / build-mieroom-guide.js が入れる）
  - 検索向けURL（canonical・og・JSON-LD）は https://mieroom.cloud/… で書く。`mieroom/` の外へは `../privacy.html` のような相対パスで書けば一式を作るときに teneramente.jp の絶対URLに変わる。先頭が `/` のパス（`/assets/…`）は2つのドメインで指す先が変わるので使わない（例外は `/assets/analytics.js`）
  - `mieroom/` フォルダは消さない（ATLAS の自動返信メールの資料PDF・予約ページのリンクが旧URLを指している）
  - Search Console は mieroom.cloud のドメインで別に見る（DNS の TXT で所有確認済み）
- **ミエルームのブログのカバーはコードで描かない**（2026-11-17 社長の指示「今の画像（図形のカバー）のデザインは一切使わない。画像は毎回 ChatGPT で」）。`gen-covers-mieroom.js` は ChatGPT の画像（待ち行列の coverImage / coverTitle）がある記事だけを返し、無い記事は一覧で文字だけの表紙・記事ページは表紙なしで公開する。画像は定期タスク blog-cover-chatgpt が公開日に関係なく作って差し替える（ミエルームは1回5件まで）
- **ミエルームHPの見た目と動き（2026-12-07〜）**: 白×緑・要所だけ黒に反転（社長が見本3案から選択。その前の深緑一色は「濃すぎる」）。
  - 色の決めごとは、トップ `mieroom/index.html` のインライン CSS の「白×緑・要所だけ黒に反転」の段と、ほかのページが読む `mieroom/assets/site.css` の末尾の同じ段。黒に反転する段は `section.inv`（その中だけ色の変数を暗い地用に切り替える）、薄いグレーの段は `section.tone`。ほかのページは締めの帯（.final・.cta-band・.cmp-cta）とフッターだけ黒
  - 全ページの head で `assets/bp-bg.js`（薄い方眼＋間取りの線画の背景。スクロールとマウスで動く）と `assets/fx.js`（ページを開く・移るときの幕、縮むヘッダー、読み進み具合の線、カードの光る縁、カバーフロー `[data-fx-cover]`、カルーセル `[data-fx-carousel]`）を defer で読む。記事・使い方ページ・404 は生成スクリプト（build-mieroom.js・build-mieroom-guide.js・build-mieroom-site.js）が入れる。**新しいページを手で足すときも、この2行と、Oswald 入りの文字の読み込みを入れる**
  - 幕（ページを開くとロゴの黒い幕が上へめくれる）は CSS だけで動く（index.html と site.css の「幕」）。動きを減らす設定の人には、幕・自動送り・横流れを出さない
  - 実画面を大きく見せる所（トップのカバーフローなど）には、管理会社・元付会社・住所をぼかした画像（`mieroom/assets/guide/`・`assets/hero/` の物）を使う。`assets/app-moushikomi-hd.webp` は管理会社名が読めるので使わない
  - 色を変える依頼が来たら、本番のトップに色だけ当てた見本を2〜3案撮って選んでもらってから作る（11月末〜12月に、言葉だけで進めて3回やり直した）

- **記事どうしのつながり（2026-12-18〜。Google に登録されているのが146ページ中15ページだけだったため）**: 記事の下の「関連記事」6本と、全ページのフッターの「おすすめの記事」8本（編集部の選定。閲覧数の裏付けが無いので「よく読まれている」とは書かない）は `build-mieroom.js` が自動で入れる（人気記事の並びは `scripts/mieroom-popular.js` の LIST だけで直す）。生成記事のスマホでは、本文を半分ほど読むと資料請求のボタンが下に出る（fx.js）。どれも本文には書き足さない
- **置き場所**: `mieroom/posts/<slug>.md`（slug は日付なしの半角英数字＋ハイフン。既存の `mieroom/articles/*.html` と重複させない）
- **下書き置き場**: `mieroom/drafts/<slug>.md`。**ビルド対象外**（公開されない）。公開するときは `mieroom/posts/` へ移してビルドする。自動投稿ではここを読まない・書かない
- **生成**: `node scripts/build-mieroom.js` が `mieroom/articles/<slug>.html`・`mieroom/blog.html` の一覧・`mieroom/assets/covers/<slug>.png`（カバー画像）を更新する。そのあと `node scripts/build-index.js` を実行すると sitemap に載る
- **META**: `title` / `date`（YYYY-MM-DD）/ `category` / `excerpt`（1〜2文）/ `hook`（カバー画像に載る一言。18〜24字。記事を読みたくなる要点を1つ）/ `tags`（3〜5個）。category は次の5つのどれか: `売上管理` `業務効率化` `集客・広告` `組織・育成` `DX`。`"pinned": true` を付けた記事は、ブログ一覧の先頭に横長の大きいカード（📌 まず読んでほしい記事）で固定される（2026-11-03〜。社長が指定した記事だけに付ける。**毎朝の自動投稿では付けない・外さない**）
- **本文**: 4,000〜5,500字、H2 は「## 見出し」で7〜9本（番号は書かない。2026-10-28 社長の指示で分厚くした。それまでは 2,000〜3,000字・5〜8本）。チェックリスト・よくある失敗と、最後の3つの H2「自分で進める場合と、ツールや専門家に任せる場合の分かれ目」→「よくある質問」→「まとめ」は 3 章と同じく入れる。3 章の「書き方の落とし穴」も同じ。使えるのは見出し・段落・箇条書き・番号付き・**表**（`| … |`）・太字・斜体・リンク・行頭が `<` の生HTML
- **記事の構成は TENERAMENTE ブログと同じにする**（2026-09-06〜）。リード → 結論ボックス → 目次（自動）→ 本文 → FAQ → まとめ の順で書く：
  - **目次**は H2 から `build-mieroom.js` が自動生成し、結論ボックスの直後・最初の H2 の直前に入る。書かなくてよい（H2 が2本以上あるときだけ出る）
  - **結論ボックス**はリード直後に置く: `<div class="conclusion"><h4>この記事の結論</h4><p>要旨を1〜2文。<strong>要点</strong>を1つ強調。</p></div>`
  - **比較表**を1つ以上入れる（Markdown の表が使えるようになった）
  - **FAQ** を末尾のまとめの前に4〜5問: `<details class="faq"><summary>質問</summary><div class="faq-a">回答</div></details>`
  - 補足は `<div class="callout"><div class="ct"><span class="ci">✓</span>見出し</div><p>本文</p></div>`、注意は `<div class="callout warn">…</div>`
- **読者**: 賃貸仲介・不動産仲介の店舗オーナー、店長、これから開業する人。「です・ます」調。一人称は「ミエルーム」または「当社」
- **最後の訴求**は 3 章「CTA」の「最後の訴求段落は具体的に書く」に従う（「ミエルームなら〜」→ 楽になること → 「資料のご請求やデモアカウントの発行は、この下のボタンからお気軽にどうぞ」）
- **内部リンク**（記事は `mieroom/articles/` に置かれるので相対パスに注意）: 製品トップ `../index.html`、機能・事例 `../features.html`、他の記事 `./<slug>.html`、TENERAMENTE 側のページ `../../lp-ai.html` など
- **書いてよい製品の事実**: 申込管理表／売上管理／反響管理／接客管理／申込・入金管理（後ADを案件ごとに記録、一部入金・分割入金、確定売上と見込みの分離）／接客・反響成績の可視化／反響分析／フォーム自動取込・メール自動取込／間取り作成／社内契約フォーマット自動取込／物件コンバータ／業者間サイト連携／LINE・SMS自動追客／経理・勤怠・給与／デモアカウント発行／最短即日スタート／Excel データのインポートと初期設定の代行に対応。**無料お試し期間は無い**（FAQ に明記。「無料で試せる」と書かない）。**毎朝の自動投稿では料金は書かない**（2026-11-03 に社長の指示で、ピン留めの比較記事 `bukken-converter-hikaku` にだけ「導入費用10万円・月額5,000円〜（同日に社長の指示で3万円〜から変更）。物件コンバータ・LINE連携やSMS・MEO・AIO対策・業者間サイト連携はオプション」を載せた。料金を変えるときはこの記事も直す。この記事ではミエルームを「当社」と書かない（社長の指示。公式ブログの記事であることは冒頭の注記で示す））
- **機能の使い方ページ**（2026-09-24〜）: `mieroom/guide/<slug>.html` の16枚（トップの「主要機能」カードから開く）は `node scripts/build-mieroom-guide.js` が作る**生成ページ**。手で直さない。中身は `scripts/mieroom-guide-data.js`（出典はアプリ本体の使い方ガイド `templates/guide.html` だけ。オプションかどうかは `app.py` の NAV_PERM_OPTION_KEYS・PLAN_OPTION_DEFS も見て、option に明記）、実画面は `scripts/make-mieroom-guide-shots.py` がアプリの `static/manual/*.png`（一部は LP 用の実画面 `mieroom/assets/app-*.webp` と、アプリのフォルダ内の営業資料・営業LPの素材 `app:`）から切り出す。開発用URL・QR・電話番号・メールアドレス・住所（番地）・免許番号・実在の企業名はぼかす（位置は元画像の座標で決め打ち。元画像が撮り直されるとスクリプトが止まるので、ぼかし位置を確かめてから `--accept` で作り直す）。毎朝の自動投稿では触らない（sitemap への掲載だけ build-index.js が行う）
- **比較ページ**: `mieroom/compare.html`（賃貸仲介の業務管理システム比較）。他社情報は公式サイトに記載のある内容のみ・出典リンク付き・自社サービスを含む比較である旨を明記する。他社の短所は書かない。更新するときは確認日も直す
- **狙いキーワード**: `data/seo-keywords-mieroom.json`（`node scripts/seo-queue.js next --site=mieroom` / `done <id> <slug> --site=mieroom`）
- 数値・事例・実績の捏造禁止、競合批判なし、連絡先を書かない、は TENERAMENTE ブログと同じ
