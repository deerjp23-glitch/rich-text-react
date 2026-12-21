import { MarkdownView } from 'rich-text-react';

// 用数组拼接，避免模板字符串里出现反引号时的转义问题
const sample = [
  '# 示例文档',
  '',
  '这是一段正文，包含 **加粗**、`行内代码` 与 [链接](https://example.com)。',
  '',
  '## 表格',
  '',
  '| 阶段 | 内容 |',
  '| --- | --- |',
  '| M0 | 脚手架 |',
  '| M1 | 只读渲染 |',
  '',
  '## 代码',
  '',
  '```ts',
  'const answer: number = 42;',
  '```',
  '',
  '## 安全',
  '',
  '原始 HTML 不会被渲染：<img src=x onerror=alert(1)>',
].join('\n');

export function App() {
  return (
    <main className="page">
      <h1 className="page-title">rich-text-react demo</h1>
      <section className="bubble">
        <MarkdownView content={sample} />
      </section>
    </main>
  );
}
