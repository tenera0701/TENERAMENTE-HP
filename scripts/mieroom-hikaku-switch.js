/**
 * ミエルームHPの「不動産ツール比較」（mieroom/hikaku/・mieroom/compare.html）を公開するかどうかのスイッチ。
 * 2026-12-24 社長「比較ページ一旦けしてほしい。他社のためにもなっちゃってるよね？」→ false（非公開）
 *
 *   false … 比較の9ページは「機能一覧」へ送るだけの小さなページになる。メニュー・フッター・記事の下の帯・サイトマップからも外れる
 *   true  … 元に戻る（データは data/hikaku/ と scripts/mieroom-hikaku-data.js に残してある）。戻し方は docs/mieroom-blog.md 12章
 */
module.exports = { HIKAKU_OPEN: false };
