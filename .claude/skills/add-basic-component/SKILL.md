---
name: add-basic-component
description: >
  このプロジェクト（app-template）の packages/frontend/src/components 配下に
  基本UIコンポーネントを追加するためのスキル。
  「コンポーネントを追加したい」「〇〇コンポーネントを作って」「UIコンポーネントを実装して」
  「packages/frontend/src/components に追加」など、フロントエンドの基本UIコンポーネント追加を
  依頼されたときは必ずこのスキルを使うこと。BaseButton, BaseChip のような Base プレフィックスの
  コンポーネントを作るときも同様。
---

# app-template 基本UIコンポーネント追加スキル

`packages/frontend/src/components` 配下に新しいVue UIコンポーネントを追加する際の規約。
4ファイルセット（.vue / .stories.ts / .test.ts / README.md）を必ず揃えること。
実例として `packages/frontend/src/components/common/BaseChip/` が参考になる。

---

## 0. 実装前の調査

コンポーネントの見た目・挙動を素の Vue 3 + CSS 変数で実装できるか検討する。
選択・トグル・ドラッグ操作などの複雑な状態管理やアクセシビリティ対応が必要な場合は、
headless UI ライブラリ（例: Radix Vue 系、Headless UI 系）の導入を検討してもよい。
ただし導入は必須ではない。`BaseChip` のように、素の Vue 3 + CSS 変数だけで実装した
シンプルなコンポーネントも多い。

---

## 1. カテゴリと配置場所

まず追加するコンポーネントがどのカテゴリに属するか判断する。

判断基準は [packages/frontend/DESIGN.md](/packages/frontend/DESIGN.md) と
[packages/frontend/README.md](/packages/frontend/README.md) を参考にすること
（`components` / `features` / `pages` の依存方向、カテゴリ別のサブディレクトリ構成が定義されている）。

### 命名規則

- 再利用可能なUIプリミティブには `Base` プレフィックスをつける（例: `BaseChip`, `BaseButton`）
- ディレクトリ名・ファイル名ともに **PascalCase**

---

## 2. ComponentName.vue の書き方

```vue
<script setup lang="ts">
import { X } from '@lucide/vue' // アイコンは @lucide/vue を使用

// 型定義は type で inline に書く
type Variant = 'primary' | 'secondary'

// withDefaults でデフォルト値を設定
const props = withDefaults(defineProps<{
  variant?: Variant
  disabled?: boolean
}>(), {
  variant: 'primary',
  disabled: false,
})

// emits も型付き
const emit = defineEmits<{ change: [value: string] }>()
</script>

<template>
  <!-- ルートクラスはコンポーネント略称（BEM ライク） -->
  <div :class="['component-name', `component-name--${variant}`]">
    <slot />
  </div>
</template>

<style scoped>
/* Tailwind は使わない。CSS変数はデザインシステムのものを使う */
.component-name {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  padding: var(--space-3) var(--space-4);
  font-family: var(--font-family-base);
}
/* BEM: modifier は --, child は __ */
.component-name--primary { color: var(--color-text); }
.component-name__inner { /* ... */ }
</style>
```

スタイルの詳細は [packages/frontend/DESIGN.md](/packages/frontend/DESIGN.md) に準拠すること。
実装前に必ず参照し、色・余白・角丸・タイポグラフィの値を確認する。

**CSS変数の系統（`DESIGN.md` 準拠）:**
- 色: `--color-primary`, `--color-surface`, `--color-text`, `--color-border`, `--color-error` など
- 余白: `--space-1` 〜 `--space-8`
- 角丸: `--radius-sm`, `--radius-md`, `--radius-full`
- フォント: `--font-family-base`

**アクセシビリティチェックリスト:**
- インタラクティブ要素に適切な `role` / `aria-label`
- 装飾アイコンに `aria-hidden="true"`（アイコンは `@lucide/vue` を使用）
- フォーカス時の視覚的フィードバック（`focus-visible`）
- ローディング中は `aria-busy="true"` + `disabled`

---

## 3. ComponentName.stories.ts の書き方

```ts
import type { Meta, StoryObj } from '@storybook/vue3'
import BaseXxx from './BaseXxx.vue'

const meta: Meta<typeof BaseXxx> = {
  title: 'Common/BaseXxx',   // カテゴリ/コンポーネント名
  component: BaseXxx,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary'] },
    onChange: { action: 'change' },   // emitのアクションはこの形式
  },
  args: {
    variant: 'primary',
    disabled: false,
  },
}

export default meta
type Story = StoryObj<typeof meta>

// 各バリアント・エッジケースごとにストーリーを作る
export const Default: Story = {
  render: (args) => ({
    components: { BaseXxx },
    setup: () => ({ args }),
    template: '<BaseXxx v-bind="args">コンテンツ</BaseXxx>',
  }),
}

// 最後に AllVariants（または Interactive）ストーリーを必ず入れる
export const AllVariants: Story = {
  render: () => ({
    components: { BaseXxx },
    template: `
      <div style="display: flex; gap: 8px;">
        <BaseXxx variant="primary">Primary</BaseXxx>
        <BaseXxx variant="secondary">Secondary</BaseXxx>
      </div>
    `,
  }),
}
```

- `meta.title` の形式: `'カテゴリPascalCase/ComponentName'`
  - common → `'Common/BaseXxx'`
  - button → `'Button/BaseXxx'`
  - dialog → `'Dialog/BaseXxx'`
  - form → `'Form/BaseXxx'`
- ストーリー内のテキスト・ラベルは**日本語**で書く
- import は `@/components/common/BaseXxx/BaseXxx.vue` のように `@/` エイリアス経由で書く（`packages/frontend/src/components/common/BaseChip/BaseChip.stories.ts` を参照）

---

## 4. ComponentName.test.ts の書き方

```ts
// このファイルを編集するときは README の「単体テスト項目」も更新が必要か確認してください。
// → ./README.md

import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseXxx from '@/components/common/BaseXxx/BaseXxx.vue'

describe('BaseXxx', () => {
  describe('レンダリング', () => {
    it('デフォルト props でレンダリングされる', () => {
      // Arrange & Act
      const wrapper = mount(BaseXxx, { slots: { default: 'コンテンツ' } })

      // Assert
      expect(wrapper.find('.xxx').exists()).toBe(true)
    })
  })

  // union型のpropはit.eachでまとめてテスト
  describe('variant', () => {
    it.each(['primary', 'secondary'] as const)(
      'variant="%s" のとき .xxx--%s クラスが付与される',
      (variant) => {
        // Arrange & Act
        const wrapper = mount(BaseXxx, { props: { variant } })

        // Assert
        expect(wrapper.find('.xxx').classes()).toContain(`xxx--${variant}`)
      },
    )
  })

  describe('アクセシビリティ', () => {
    it('適切な role が付与されている', () => {
      // Arrange & Act
      const wrapper = mount(BaseXxx)

      // Assert
      expect(wrapper.find('[role]').exists()).toBe(true)
    })
  })
})
```

**テスト構造のパターン:**
1. `describe('レンダリング')` — デフォルト状態のレンダリング確認
2. `describe('propName')` — 各 prop の挙動（union型は `it.each` で）
3. `describe('イベント')` — emit のテスト（該当する場合）
4. `describe('アクセシビリティ')` — ARIA属性の確認

テスト説明文は**日本語**で書く。AAA コメント (`// Arrange`, `// Act`, `// Assert`) を入れる。
その他、必要に応じて、項目を増やしても良い。
`packages/frontend/src/components/common/BaseChip/BaseChip.test.ts` が実例として参考になる。

---

## 5. README.md の書き方

```markdown
# BaseXxx

一行の日本語説明文。

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `variant` | `'primary' \| 'secondary'` | `'primary'` | 表示スタイル |
| `disabled` | `boolean` | `false` | 無効化 |

## Events

| Event | Payload | Description |
|-------|---------|--------------|
| `change` | `string` | 値が変化したとき |

## Usage

​```vue
<BaseXxx variant="primary" @change="handleChange">
  ここにコンテンツ
</BaseXxx>
​```

## Design Notes

- CSS変数 `--color-*` を使用しダーク/ライト両モード対応
- アイコンは `@lucide/vue` を使用
- 複雑な状態管理が必要な場合は headless UI ライブラリをロジック層として活用してもよい（任意）

## 単体テスト項目

### レンダリング
- デフォルト props でレンダリングされること

### variant
- `variant="primary"` のとき対応するクラスが付与されること
- `variant="secondary"` のとき対応するクラスが付与されること

### アクセシビリティ
- 適切な role が付与されていること
```

すべてのセクション・説明文は**日本語**で書く。
`## 単体テスト項目` の箇条書きは `.test.ts` のテスト内容と一致させること（テストを追加したら README も更新）。
`packages/frontend/src/components/common/BaseChip/README.md` が実例として参考になる。

---

## 6. 実装の流れ

1. 複雑な状態管理・アクセシビリティ対応が必要か検討し、必要なら headless UI ライブラリの導入を検討する（任意、必須ではない）
2. コンポーネントのカテゴリを判断し、配置場所を決める
3. 4ファイルを同時に作成する
4. 作成後、ユーザーに確認を取る（テストを走らせるか等）
