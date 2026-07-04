# CLAUDE.md — app-template

このファイルは Claude Code 向けの実装ガイドです。
実装を始める前に必ず読んでください。

---

## 設計ドキュメント

API の設計情報（OpenAPI 定義）は `docs/openapi.yml` にまとまっています。
API を実装・変更する前に必ず参照し、変更があれば併せて更新してください。

個別の設計判断は `docs/adr/`（テンプレート: `docs/adr/0000-template.md`）に ADR として記録し、
プロジェクト全体の設計は `docs/design-template.md` を複製して作成してください。

---

## パッケージ構成

```
packages/backend/src/
├── {機能名}/
│   ├── domain/          # 純粋なルールや値オブジェクト
│   ├── application/     # ユースケース（純粋関数寄りに実装）
│   ├── infrastructure/  # DB・外部サービス連携
│   └── presentation/
│       └── controller/
│           └── routes/  # Hono ルート定義
├── system/
│   ├── db/                  # Drizzle クライアント
│   └── infrastructure/
│       ├── config/          # 環境変数の読み込み
│       └── database/        # Drizzle スキーマ・DB接続
└── app/
    └── presentation/
        └── controller/
            └── create-app.ts  # アプリ組み立て
```

依存の向きは **内側の層に向かう** ように保つこと。
`presentation` → `application` → `domain` の順。`infrastructure` は外側から注入する。

既存の `health/` ディレクトリが実装例として参考になります。

---

## 技術スタック

| 用途 | ライブラリ |
|---|---|
| HTTP フレームワーク | Hono 4.x |
| 認証 | Better Auth 1.x |
| ORM | Drizzle ORM 0.45.x |
| DB ドライバ | postgres |
| フロントエンド | Vue 3.x + Vue Router + Pinia |
| テスト | Vitest 4.x |
| ランタイム | Node.js（`@hono/node-server`） |

---

## インポートルール

`src/` および `test/` 配下のファイルは、**相対パス（`./`・`../`）でのインポートを禁止**しています。
必ず `@/` エイリアスを使うこと（ESLint `no-restricted-imports` で強制）。

```ts
// ❌ NG
import { getHealth } from '../../health/application/get-health';
import { schema } from './schema';

// ✅ OK
import { getHealth } from '@/health/application/get-health';
import { schema } from '@/system/infrastructure/database/schema';
```

`@/` は各パッケージの `src/` にマッピングされています（`tsconfig.json` の `paths` と `vite.config.ts` の `resolve.alias` で設定）。
backend・frontend ともに同じ規則です。

---

## 命名規則

- ファイル名は **kebab-case**（例: `get-health.ts`, `health-route.ts`）
- Better Auth の予約語（`session` など）と衝突する概念には、プロジェクト固有のプレフィックスを付けて区別する
  - 例: `session` という単語をドメイン概念として使いたい場合は `gameSession` のように独自の名前空間を付ける
- DB カラム名は **スネークケース**（例: `user_id`, `created_at`）

---

## DB スキーマの変更手順

スキーマ（`src/system/infrastructure/database/schema.ts`）を変更した場合は以下を実行します。

```bash
pnpm --filter @app-template/backend db:generate
pnpm --filter @app-template/backend db:migrate
```

ローカルで直接反映したいだけの場合は `db:push`、GUI で確認したい場合は `db:studio` も使えます。

---

## テスト方針

**Backend の実装は TDD（テスト駆動開発）で進めること。**
必ずテストを先に書き、失敗を確認してから実装する。Red → Green → Refactor のサイクルを守る。

t-wada の **AAA パターン**を採用しています。

```ts
// Arrange
const input = ...

// Act
const result = ...

// Assert
expect(result).toEqual(...)
```

- ユースケース（`application/`）は純粋関数寄りに実装し、単体テストを書きやすくする
- HTTP 層（`presentation/`）は注入した依存を使って検証する
- テストは `test/unit/` と `test/integration/` に分けて配置する

```bash
# 全テスト
pnpm --filter @app-template/backend test

# ユニットテストのみ
pnpm --filter @app-template/backend test:unit

# インテグレーションテストのみ
pnpm --filter @app-template/backend test:integration
```

---

## `shared` パッケージとの連携

`packages/shared`（`@app-template/shared`）には、フロントエンドとバックエンドで共通の型・契約（Zod スキーマ）を置いています。

**API を実装する前に、必ず `shared` にリクエスト型・レスポンス型を定義してから始めること。**
型定義が契約となり、フロントエンドとバックエンドの整合性を保証する。
型を定義したら `packages/shared/src/index.ts` のエクスポートに追加することも忘れずに。

---

## 環境変数

| 変数名 | 必須 | 既定値 |
|---|---|---|
| `DATABASE_URL` | ✅ | — |
| `BETTER_AUTH_SECRET` | ✅ | — |
| `PORT` | — | `3000` |
| `FRONTEND_URL` | — | `http://localhost:5173` |
| `BETTER_AUTH_URL` | — | `http://localhost:3000` |
| `GOOGLE_CLIENT_ID` | — | — |
| `GOOGLE_CLIENT_SECRET` | — | — |

フロントエンド（`packages/frontend/.env.example`）では以下を使います。

| 変数名 | 必須 | 既定値 |
|---|---|---|
| `VITE_API_URL` | — | `http://localhost:3000` |

---

## 新しい API を追加する手順

1. `docs/openapi.yml` でエンドポイント仕様を確認・更新する
2. **`packages/shared` にリクエスト型・レスポンス型を定義する**（実装より先に行うこと）
3. **テストを先に書く**（TDD: Red → Green → Refactor）
4. `src/{機能名}/` ディレクトリを作成し、レイヤーごとにファイルを分ける
5. `src/{機能名}/presentation/controller/routes/{機能名}-route.ts` にルートを定義する
6. `src/app/presentation/controller/create-app.ts` にルートを登録する

`health/` ディレクトリ（`domain/health.ts` → `application/get-health.ts` → `presentation/controller/routes/health-route.ts`）が最小の実装例として参考になります。

---

## PR 規則

- **タイトルは日本語**で簡潔に書く。コミット規則と同じプレフィックスを使うこと
  - 例: `[add] ユーザープロフィール取得 API を実装`
- **Summary（本文）は詳細に**記載する。以下の見出しを含めること
  - `## 背景・目的`
  - `## 変更一覧`（追加・変更したエンドポイントや機能の一覧）
  - レイヤーごとの変更概要（shared / application / infrastructure / presentation）
  - 権限・バリデーション・エラーハンドリングの方針
  - `## DB スキーマ変更`（変更がある場合はその内容、なければ「なし」と明記）
  - `## テスト`（実施したテスト・確認内容を記載する。ローカルでの typecheck / lint / test / build の実行結果もここに書く）

---

## コミット規則

- **メッセージは日本語**で書く
- **粒度は細かく**保つ。「shared に型追加」「application 層実装」「route 登録」など、意味のまとまりごとに分けてコミットする
- 1 コミットに複数の独立した変更を混ぜない
- **プレフィックスは以下のいずれかを使う**

| プレフィックス | 用途 |
|---|---|
| `[add]` | 新規ファイル・機能・型の追加 |
| `[update]` | 既存機能の変更・改善 |
| `[fix]` | バグ修正 |
| `[delete]` | ファイル・コード・機能の削除 |
| `[clean]` | コードフォーマット・lint・命名など動作に影響しない変更 |
| `[style]` | CSS・スタイリングの変更 |
| `[doc]` | ドキュメント・コメントの追加・更新 |

```
# 例
[add] shared に UserProfile 型を追加
[add] get-user-profile ユースケースを実装
[add] GET /api/users/:id ルートを登録
[add] get-user-profile のユニットテストを追加
[fix] GET /api/users/:id を未認証時に 401 を返すよう修正
[update] getUserProfile の権限チェックを application 層へ移動
[doc] コミット規則を CLAUDE.md に追記
```

---

## コミット前チェック

コミット前に以下をすべて通しておくこと。CI で Lint・Format Check・Type Check・Test が別ジョブで動くため、まとめて確認しておくと安全。

```bash
# shared のビルド（テスト実行前に必要）
pnpm --filter @app-template/shared build

# フォーマット修正（shared・backend・frontend すべて）
pnpm --filter @app-template/shared format
pnpm --filter @app-template/backend format
pnpm --filter @app-template/frontend format

# Lint
pnpm --filter @app-template/backend lint
pnpm --filter @app-template/frontend lint

# 型チェック
pnpm --filter @app-template/backend typecheck
pnpm --filter @app-template/frontend type-check

# テスト
pnpm --filter @app-template/backend test
pnpm --filter @app-template/frontend test
```

> **注意**: `@app-template/shared` は `dist/` が存在しないとバックエンド・フロントエンドのテストが型解決に失敗する。
> shared のコードを変更した場合は必ず `build` を再実行すること。

---

## Git 設定

コミット時は必ず以下の形式を使うこと（git config は変更しない）：

```bash
git -c "user.name=Claude Code Bot" -c "user.email=claude-code-bot@example.com" commit -m "..."
```

---

## 開発サーバーの起動

```bash
# backend → http://localhost:3000
pnpm --filter @app-template/backend dev

# frontend → http://localhost:5173
pnpm --filter @app-template/frontend dev
```

---

## フロントエンド実装方針

### template 内の式は computed に切り出す

`<template>` 内に `??` や三項演算子などの式を直接書かない。
必ず `<script setup>` 内の `computed` に切り出すこと。

```vue
<!-- ❌ NG -->
<p>{{ user.displayName ?? '未設定' }}</p>

<!-- ✅ OK -->
<p>{{ displayName }}</p>

<!-- script setup 側 -->
const displayName = computed(() => user.value?.displayName ?? '未設定');
```

### 表示用のフォールバック値は composable ではなくコンポーネントに置く

`'未設定'` のような表示文言は UI の関心事であり、データ取得に集中する composable には含めない。
composable はフォールバックなしの生データを返し、コンポーネント側の `computed` で表示用に加工する。

### コンポーネントが持っていいもの・composable に寄せるもの

**コンポーネントの責務はテンプレートの構造制御に限定する。**

- ✅ コンポーネントに置く: `v-if` / `v-for` の条件、イベント転送、子コンポーネントへの props マッピング
- ❌ コンポーネントに置かない: データの変換・集計・導出。「表示のための計算」も含め、判断に迷ったら composable に寄せる

```ts
// ❌ NG — 親コンポーネントの中に計算ロジックを書く
function getInitials(name: string) { ... }
function isRecentlyActive(lastSeenAt: string) { ... }

// ✅ OK — composable に切り出して toRef で接続する
const { getInitials, isRecentlyActive } = useUserListView(
  toRef(props, 'users'),
);
```

### フィーチャー内のディレクトリ構成

**他の機能から使われることを意図しない実装詳細が生まれたら、サブディレクトリを切る。**

外部に公開するエントリポイントは1ファイルに限定し、内部の分割が外に漏れないようにする。
（`src/features/` のような機能単位のディレクトリを設ける場合はこの構成に従う）

```plaintext
features/UserProfile/
  Detail/                       ← プロフィール詳細の実装詳細をまとめたサブディレクトリ
    ProfileDisplay.vue          ← 外部から import するのはここだけ
    ProfileTable.vue            ← Detail/ の他コンポーネントからは使わない
    ProfileField.vue
    useProfileDisplay.ts
    useProfileEdit.ts
    useProfileView.ts
  index.vue                     ← ProfileDisplay.vue だけを import する
```

### composable の引数は `Ref` を要求しない（依存は一方向に保つ）

**composable の引数で `Ref<T>` を受け取ってはいけない。**
依存の向き（とくに書き込み）は常に「呼び出し側 → composable」の一方向に保つ。
`Ref` を渡すと composable が `.value =` で呼び出し側の状態を書き換えられてしまい、
親が所有する状態を子のロジックが勝手に変える＝Vue の一方向データフロー違反になる。
（props のバケツリレーで「値」を下に流すのは可。逆流する「書き込み」を作らないことが要点）

関心事ごとに引数の形を分ける。

| 関心事 | ❌ NG | ✅ OK |
|---|---|---|
| 読み取り | `Ref<T>` を要求 | `MaybeRefOrGetter<T>` を `toValue()` で読む |
| 書き込み | 受け取った `Ref` に代入 | `onXxx` コールバックで所有者に委譲 |
| 状態の所有 | あちこちで `.value =` | `ref()` を宣言した場所（親）だけ |

```ts
// ❌ NG — Ref を要求し、内部で書き換える（props 境界をまたぐと一方向違反）
export const useEdit = (entity: Ref<Entity | null>) => {
  const canEdit = computed(() => entity.value?.status === 'open');
  async function submit() {
    const updated = await api.update(entity.value!.id);
    entity.value = { ...entity.value!, ...updated }; // 呼び出し側の状態を書き換えている
  }
};

// ✅ OK — 読みは getter、書きは callback。所有者（親）が自分の ref を更新する
export const useEdit = (
  id: string,
  entity: MaybeRefOrGetter<Entity | null>,
  onUpdated: (updated: Entity) => void,
) => {
  const canEdit = computed(() => toValue(entity)?.status === 'open');
  async function submit() {
    const updated = await api.update(id);
    onUpdated(updated); // 親に依頼するだけ
  }
};
```

呼び出し側（子コンポーネント）は `() => props.xxx` を渡し、更新は `emit` で親へ返す。
親（`ref` の所有者）が `patchXxx` 等で自分の状態を差し替える。

**例外**: composable がその状態の所有者自身（自分で `ref()` を宣言している）の場合のみ、
内部で `.value =` してよい。props 境界をまたいで受け取った値は書き換えない。

### 「サーバ値」と「編集ドラフト」は別物として管理する

API 由来の値（＝真実）と、UI で編集中の値（＝ドラフト）を**同一の状態にしない**。
同一視すると「元の値」が残らず変更検知ができず、キャンセルで戻す処理も複雑になる。
（Pinia などのグローバルストアで持つのは認証状態やテーマなどアプリ全体の横断的な状態に限定し、
編集中のフォーム状態はコンポーネント所有で完結させる方針を基本とする）

データフローは次の3者で固定する。

| 状態 | 所有者 | 渡し方 |
|---|---|---|
| original（サーバ値・真実） | 親（fetch した側） | **readonly な props** で子へ下ろす |
| draft（編集中のコピー） | **子（編集UI）** | 子の中でコピーして持つ |
| 変更通知 | — | 保存確定値を **emit** で親へ返す |

- original は props（実質 readonly）で配るだけ。子は決して書き換えない
- draft は子の中で original から**コピー**して作る
  （オブジェクトなら `structuredClone`、文字列など**プリミティブはそのまま代入でコピー扱い**。
  不要な deepcopy はしない）
- 変更検知は `isDirty = draft !== baseline` で行う。
  保存ボタンの活性判定など UI の関心事なら**子側で**比較する
  （親で判定したいときは emit した object と親が持つ original を比較）
- ⚠️ **罠**: 再取得などで original（prop）が変わったら draft は古いまま取り残される。
  `watch(() => props.original, reset)` で draft を作り直すか `:key` で再マウントする

### `useSession` の使い方（better-auth）

`createAuthClient`（`better-auth/client` の vanilla クライアント）の `useSession` は nanostores の Atom であり、Vue の `ref` ではないため直接リアクティブに使えない。
以下のパターンで Vue の `ref` に変換すること。

```ts
import { authClient } from '@/lib/auth';
import { ref, onUnmounted } from 'vue';

const sessionData = ref(authClient.useSession.get());
const unsub = authClient.useSession.subscribe((v) => { sessionData.value = v; });
onUnmounted(unsub);
// → sessionData.value.data?.user?.id でユーザー ID にアクセス
```

### `noUncheckedIndexedAccess` への対応

`tsconfig` で `noUncheckedIndexedAccess: true` が有効なため、`Record<string, T>` のインデックスアクセスは `T | undefined` になる。
キーが存在するかどうか不明なルックアップには `Map` + `.get()` を使うと型が明確になる。

```ts
// ❌ Record のインデックスアクセスは undefined になりうる
const answer = answersByUserId[userId]; // string | undefined

// ✅ Map の .get() は意図が明確
const answer = answersByUserId.get(userId); // string | undefined（型は同じだが意図が明示的）
```
