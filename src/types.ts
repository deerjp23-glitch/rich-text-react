import type { CSSProperties } from 'react';

/** Markdown 源码：组件唯一的数据真相 */
export type MarkdownSource = string;
export type MarkdownTheme = 'auto' | 'light' | 'dark';

export interface MarkdownViewProps {
  content: MarkdownSource;
  className?: string;
  style?: CSSProperties;
  theme?: MarkdownTheme;
  /** 图片代理地址转换；返回值仍会经过协议检查。 */
  transformImageUri?: (url: string) => string;
  /** Coalesce token updates while true; final content is rendered without transformation. */
  streaming?: boolean;
  throttleMs?: number;
}

export type MarkdownEditorMode = 'view' | 'edit' | 'split';

export interface MarkdownRichTextProps extends MarkdownViewProps {
  editable?: boolean;
  mode?: MarkdownEditorMode;
  onChange?: (next: MarkdownSource) => void;
  onSave?: (next: MarkdownSource) => void;
}
