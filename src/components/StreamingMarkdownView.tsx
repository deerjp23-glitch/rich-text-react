import { memo } from "react";
import { splitMarkdownBlocks, type MarkdownBlock } from "../core/blocks";
import type { MarkdownViewProps } from "../types";
import { MarkdownFragment } from "./MarkdownView";

type StreamingMarkdownViewProps = { content: string } & Omit<MarkdownViewProps, 'content'>

type RenderProps = Omit<MarkdownViewProps, 'content'>;

const StreamingBlock = memo(function StreamingBlock({ block, props }: { block: MarkdownBlock; props: RenderProps }) {
  return <MarkdownFragment {...props} content={block.content} incomplete={block.incomplete} />;
}, (previous, next) => {
  if (previous.block.key !== next.block.key) return false;
  const previousProps = previous.props;
  const nextProps = next.props;
  return previousProps.className === nextProps.className
    && previousProps.style === nextProps.style
    && previousProps.theme === nextProps.theme
    && previousProps.transformImageUri === nextProps.transformImageUri;
});

export function StreamingMarkdownView({ content, ...props }: StreamingMarkdownViewProps) {
  const blocks = splitMarkdownBlocks(content);
  return <>{blocks.map((block) => <StreamingBlock key={block.key} block={block} props={props} />)}</>;
}