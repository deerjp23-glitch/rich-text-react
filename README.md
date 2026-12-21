# rich-text-react

AI 对话 / 文档场景的 Markdown 富文本组件：**显示为主、编辑为辅**。

- Markdown 字符串是唯一数据源
- 默认只读渲染；编辑走**源码编辑**，不做所见即所得
- AI 输出视为不可信输入：默认不渲染原始 HTML，链接/图片协议白名单
- 核心不依赖任何宿主 API，可迁移到其他客户端

> 当前进度：**M0 脚手架**（最小可用的只读渲染）。完整计划见 `plan.md`。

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

### 纯函数

| 导出 | 说明 |
| --- | --- |
| `isSafeUrl(url)` | 链接/图片协议白名单判断（M1 接入渲染管线） |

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
| M1 | 只读渲染 + 安全 + 主题 | 未开始 |
| M2 | 流式渲染 | 未开始 |
| M3 | 编辑 + 预览 + 模式切换 | 未开始 |
| M4 | Diff 视图 | 未开始 |
