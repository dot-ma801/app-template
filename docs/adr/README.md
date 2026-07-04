# docs/adr — Architecture Decision Records

このディレクトリには、設計上の意思決定を記録した ADR（Architecture Decision Record）を置く。
「なぜその設計にしたか」を後から追跡できるようにすることが目的。

## 新しい ADR を書くとき

1. `0000-template.md` をコピーして `docs/adr/` 直下に配置する
2. ファイル名は連番4桁 + ハイフン + kebab-case のタイトルにする
   - 例: `0005-guest-token-header-name.md`
   - 連番は既存の ADR の最大値 + 1。欠番やリナンバーはしない
3. テンプレート内のコメント・プレースホルダーに従って各セクションを埋める
4. 関連する既存 ADR・design doc があれば `## Notes` に相互リンクを張る
   （参照先のドキュメントの `Notes` にも本 ADR へのリンクを追記する）

## 運用ルール

### Status は 2 値のみ

`Accepted` か `Proposed` のどちらかのみを使う。まだ実装されていなくても議論が固まっていれば
`Proposed`、実装・レビューを経て確定したら `Accepted` に更新する。
`Rejected` / `Deprecated` などの値は増やさない（不要になった ADR は消さずに残し、
後継の ADR の `Notes` から参照する形にする）。

### Negative / Risks は「懸念 → 対応策」の対で書く

デメリットやリスクを書きっぱなしにしない。各項目には必ず「どう対応するか / どう緩和するか」を
セットで書く。対応策が「様子見」であってもその旨を明記する。

### 関連 ADR・design doc への相互リンク

ADR 同士、あるいは ADR と `docs/design-template.md`（を複製した設計ドキュメント）の間で
関連する決定があれば、双方の `Notes` セクションに相互リンクを張る。
どちらか一方からしか辿れない状態を避けることで、後から読む人が文脈を追いやすくする。
