import { act, render, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Prism from 'prismjs';
import { MarkdownView } from '../src/components/MarkdownView';
import { splitMarkdownBlocks } from '../src/core/blocks';
import { useStreamingMarkdown } from '../src/hooks/useStreamingMarkdown';

describe('M2 streaming core', () => {
  it('keeps fenced code together across blank lines and marks only the tail incomplete', () => {
    const blocks = splitMarkdownBlocks('# title\n\n~~~js\nconst value = 1;\n\nvalue++;');
    expect(blocks).toHaveLength(2);
    expect(blocks[1].content).toContain('\n\n');
    expect(blocks[0].incomplete).toBe(false);
    expect(blocks[1].incomplete).toBe(true);
  });

  it('supports standard backtick fences and does not cross-match fence characters', () => {
    const closed = splitMarkdownBlocks('```java\nclass Demo {}\n```');
    expect(closed).toHaveLength(1);
    expect(closed[0].incomplete).toBe(false);
    const mixed = splitMarkdownBlocks('```java\nclass Demo {}\n~~~');
    expect(mixed[0].incomplete).toBe(true);
  });

  it('requires a closing fence at least as long as the opening fence', () => {
    const blocks = splitMarkdownBlocks('````js\nconst value = 1;\n```');
    expect(blocks[0].incomplete).toBe(true);
  });

  it('creates stable keys for unchanged blocks and different keys for changed blocks', () => {
    const first = splitMarkdownBlocks('a\n\nb');
    const second = splitMarkdownBlocks('a\n\nb changed');
    expect(second[0].key).toBe(first[0].key);
    expect(second[1].key).not.toBe(first[1].key);
  });

  it('does not highlight an incomplete fenced code block', () => {
    const spy = vi.spyOn(Prism, 'highlight');
    try {
      const { container } = render(<MarkdownView content={'~~~js\nconst value = 1;'} streaming />);
      expect(spy).not.toHaveBeenCalled();
      expect(container.querySelector('pre')?.textContent).toContain('const value = 1;');
    } finally { spy.mockRestore(); }
  });

  it('renders a closed formula after the stream reaches the final source', () => {
    const { container } = render(<MarkdownView content={'$\nE = mc^2\n$'} streaming={false} />);
    expect(container.querySelector('.katex')).toBeInTheDocument();
  });

  it('coalesces updates and flushes the latest source after the throttle window', () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(({ source }) => useStreamingMarkdown(source, { throttleMs: 50 }), { initialProps: { source: 'a' } });
      rerender({ source: 'ab' });
      rerender({ source: 'abc' });
      expect(result.current.content).toBe('a');
      expect(result.current.pending).toBe(true);
      act(() => { vi.advanceTimersByTime(50); });
      expect(result.current.content).toBe('abc');
      expect(result.current.pending).toBe(false);
    } finally { vi.useRealTimers(); }
  });

  it('shows the final source immediately when streaming ends', () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(({ source, streaming }) => useStreamingMarkdown(source, { throttleMs: 100, streaming }), { initialProps: { source: 'partial', streaming: true } });
      rerender({ source: 'complete', streaming: false });
      expect(result.current.content).toBe('complete');
      expect(result.current.pending).toBe(false);
    } finally { vi.useRealTimers(); }
  });
});
