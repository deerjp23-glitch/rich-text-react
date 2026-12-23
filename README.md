# rich-text-react

AI 对话 / 文档场景的 Markdown 富文本组件：**显示为主、编辑为辅**。

- Markdown 字符串是唯一数据源
- 默认只读渲染；编辑走**源码编辑**，不做所见即所得
- AI 输出视为不可信输入：默认不渲染原始 HTML，链接/图片协议白名单
- 核心不依赖任何宿主 API，可迁移到其他客户端

> 当前进度：**M3 编辑 + 预览 + 模式切换**。Diff 功能尚未实现；完整计划见 `plan.md`。

M3 提供 `<MarkdownRichText editable />`：源码编辑使用非受控 textarea，保存才触发 `onSave`，取消恢复原文；支持预览、编辑、分屏、Tab 缩进、列表续行以及 Ctrl/Cmd+B/I/K 快捷键。编辑期间父组件更新不会覆盖 textarea。

```tsx
<MarkdownRichText content={md} editable onChange={setDraft} onSave={persist} />
``` 

## 安装

```bash
pnpm add rich-text-react
```

peer 依赖：`react ^19`、`react-dom ^19`。

## 最小用法

```tsx
import { MarkdownView } from 'rich-text-react';
import 'rich-text-react/style.css';

export function Bubble({ content }: { content: string }) {
  return <MarkdownView content={content} className="bubble" />;
}
```

## API

### `<MarkdownView />`

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `content` | `string` | 要渲染的 Markdown 源码 |
| `className` | `string?` | 追加到根节点的自定义类名 |
| `style` | `CSSProperties?` | 根节点样式，可覆盖 `--rt-*` 变量 |
| `theme` | `auto` / `light` / `dark` | 主题，默认 `auto` 跟随系统 |
| `transformImageUri` | `(url: string) => string` | 图片地址转换；转换前后均检查协议 |

代码块内置 Prism 常用语言高亮与复制按钮，未知语言及高亮失败时显示源码。流式模式下，未闭合围栏按纯文本显示，闭合后才高亮；公式使用 `remark-math` + `rehype-katex` 同步渲染。使用公式时请自行引入 `katex/dist/katex.min.css`。复制功能依赖浏览器 Clipboard API 和安全上下文。原始 HTML 按文本展示；危险 URL 被拦截，外链使用 `noopener noreferrer`。

### 纯函数

| 导出 | 说明 |
| --- | --- |
| `isSafeUrl(url)` | 链接/图片协议白名单判断 |

## 开发

```bash
pnpm install
pnpm test        # vitest
pnpm typecheck   # tsc --noEmit
pnpm lint        # eslint
pnpm build       # vite build + tsc 生成 d.ts
pnpm demo:dev    # 本地 demo
```

## 里程碑

| 阶段 | 内容 | 状态 |
| --- | --- | --- |
| M0 | 脚手架 | 已完成 |
| M1 | 只读渲染 + 安全 + 主题 | 已实现 |
| M2 | 流式渲染 | 已实现，自动验收通过；真实流速与浏览器帧率待验证 |
| M3 | 编辑 + 预览 + 模式切换 | 已完成，自动与 demo 浏览器验收通过 | 
| M4 | Diff 视图 | 未开始 |
