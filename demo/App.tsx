import { useState } from 'react';
import { MarkdownView } from 'rich-text-react';
import type { MarkdownTheme } from 'rich-text-react';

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
  const [theme, setTheme] = useState<MarkdownTheme>('auto');

  return (
    <main className="page-shell" data-theme={theme}>
      <div className="page">
        <header className="page-header">
          <h1 className="page-title">rich-text-react demo</h1>
          <label className="theme-control">
            主题
            <select value={theme} onChange={(event) => setTheme(event.target.value as MarkdownTheme)}>
              <option value="auto">跟随系统</option>
              <option value="light">浅色</option>
              <option value="dark">深色</option>
            </select>
          </label>
        </header>
        <section className="bubble">
          <MarkdownView content={sample} theme={theme} />
        </section>
      </div>
    </main>
  );
}
