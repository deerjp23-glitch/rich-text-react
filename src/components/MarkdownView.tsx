import { isValidElement, useState } from 'react';
import { useStreamingMarkdown } from '../hooks/useStreamingMarkdown';
import { StreamingMarkdownView } from './StreamingMarkdownView';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { highlightCode, isSafeUrl } from '../pure';
import styles from './MarkdownView.module.css';
import type { MarkdownViewProps } from '../types';

function CodeBlock({ children }: { children?: ReactNode }) {
  const [copyState, setCopyState] = useState('复制');
  if (!isValidElement<{ className?: string; children?: ReactNode }>(children)) return <pre>{children}</pre>;
  const language = /(?:^|\s)language-([^\s]+)/.exec(children.props.className ?? '')?.[1];
  const code = String(children.props.children ?? '');
  const result = highlightCode(code, language);
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(code);
      setCopyState('已复制');
    } catch {
      setCopyState('复制失败');
    }
  }
  return <div className={styles.codeBlock}>
    <div className={styles.codeHeader}><span>{language || 'text'}</span><button className={styles.copyButton} type="button" aria-label="复制代码" onClick={copy}>{copyState}</button></div>
    <pre><code className={children.props.className} {...(result.highlighted ? { dangerouslySetInnerHTML: { __html: result.html } } : { children: result.text })} /></pre>
  </div>;
}

/** 只读 Markdown 渲染；原始 HTML 不作为 HTML 执行。 */
export function MarkdownFragment({ content, className, style, theme = 'auto', transformImageUri, incomplete = false }: MarkdownViewProps & { incomplete?: boolean }) {
  if (incomplete) {
    return <div className={[styles.root, className].filter(Boolean).join(' ')} style={style} data-theme={theme}><pre>{content}</pre></div>;
  }
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')} style={style} data-theme={theme}>
      <Markdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]} urlTransform={(url) => url} components={{
        a: ({ node: _node, href = '', children, ...props }) => {
          const blocked = !isSafeUrl(href);
          // 浏览器忽略 URL 中的控制字符；外链判断必须采用相同的规范化方式。
          // eslint-disable-next-line no-control-regex
          const external = /^(?:https?:)?\/\//i.test(href.replace(/[\u0000-\u0020\u007f]/g, ''));
          return <a {...props} href={blocked ? '#' : href} data-blocked={blocked ? '' : undefined} {...(external && !blocked ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
        },
        img: ({ node: _node, src = '', ...props }) => {
          let url = src;
          let blocked = !isSafeUrl(url);
          if (!blocked && transformImageUri) {
            try { url = transformImageUri(url); blocked = !isSafeUrl(url); } catch { blocked = true; }
          }
          return <img {...props} src={blocked ? undefined : url} data-blocked={blocked ? '' : undefined} loading="lazy" referrerPolicy="no-referrer" />;
        },
        pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
        table: ({ node: _node, ...props }: ComponentPropsWithoutRef<'table'> & { node?: unknown }) => <div className={styles.tableWrap}><table {...props} /></div>,
      }}>{content}</Markdown>
    </div>
  );
}

export function MarkdownView({ content, streaming = false, throttleMs = 60, ...props }: MarkdownViewProps) {
  const result = useStreamingMarkdown(content, { streaming, throttleMs });
  if (streaming) return <StreamingMarkdownView content={result.content} {...props} />;
  return <MarkdownFragment content={content} {...props} />;
}

export default MarkdownView;
