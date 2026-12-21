/** Markdown 源码：组件唯一的数据真相 */
export type MarkdownSource = string;

export interface MarkdownViewProps {
  /** 要渲染的 Markdown 源码 */
  content: MarkdownSource;
  /** 追加到根节点的自定义类名，便于套宿主样式（如 AI 对话气泡） */
  className?: string;
}
