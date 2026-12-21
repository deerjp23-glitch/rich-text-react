import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styles from './MarkdownView.module.css';
import type { MarkdownViewProps } from '../types';

/**
 * 只读渲染入口。
 *
 * M0 阶段：react-markdown + remark-gfm 的最小可用版本。
 * 默认不启用 rehype-raw，因此原始 HTML 会被当作文本，天然满足安全约束。
 */
export function MarkdownView({ content, className }: MarkdownViewProps) {
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <Markdown remarkPlugins={[remarkGfm]}>{content}</Markdown>
    </div>
  );
}

export default MarkdownView;
