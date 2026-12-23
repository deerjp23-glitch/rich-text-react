import { useState } from 'react';
import { MarkdownRichText } from 'rich-text-react';
import type { MarkdownTheme } from 'rich-text-react';

const initialSample = [ '# M3 编辑演示', '', '这是 Markdown 源码编辑模式，支持 **加粗**、表格和代码块。', '', '| 阶段 | 内容 |', '| --- | --- |', '| M1 | 只读渲染 |', '| M2 | 流式渲染 |', '| M3 | 编辑与预览 |', '', '```java', 'class Demo {', '  public static void main(String[] args) {', '    System.out.println(42);', '  }', '}', '```', '', '> 点击“编辑”后修改源码，再用“分屏”即时对照预览。' ].join('\n');

export function App() {
  const [theme, setTheme] = useState<MarkdownTheme>('auto');
  const [content, setContent] = useState(initialSample);
  const [saved, setSaved] = useState(initialSample);
  const [notice, setNotice] = useState('');
  function save(next: string) { setSaved(next); setContent(next); setNotice('已保存 Markdown 源码'); }
  return <main className="page-shell" data-theme={theme}>
    <div className="page"><header className="page-header"><div><h1 className="page-title">rich-text-react M3 demo</h1><p className="page-subtitle">源码编辑 · 实时预览 · 模式切换</p></div><label className="theme-control">主题<select value={theme} onChange={(event) => setTheme(event.target.value as MarkdownTheme)}><option value="auto">跟随系统</option><option value="light">浅色</option><option value="dark">深色</option></select></label></header>
      <section className="bubble"><MarkdownRichText content={content} editable theme={theme} onSave={save} /></section>
      <p className="demo-status" role="status">{notice || '已保存 ' + saved.length + ' 个字符'}</p>
    </div>
  </main>;
}