import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Prism from 'prismjs';
import { MarkdownView } from '../src/components/MarkdownView';

describe('MarkdownView', () => {
  it('渲染 GFM 表格、任务列表与删除线', () => {
    render(<MarkdownView content={'# 标题\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n- [x] 完成\n\n~~删除~~'} />);
    expect(screen.getByRole('heading', { name: '标题' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '2' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(screen.getByText('删除').tagName).toBe('DEL');
  });
  it('原始 HTML 保持文本，危险链接及图片被拦截', () => {
    const md = '<img src=x onerror=alert(1)>\n\n<script>alert(1)</script>\n\n[bad](javascript:alert)\n\n![bad](data:text/html,abc)';
    const { container } = render(<MarkdownView content={md} />);
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(screen.getByRole('link', { name: 'bad' })).toHaveAttribute('data-blocked');
    expect(screen.getByRole('link', { name: 'bad' })).toHaveAttribute('href', '#');
    expect(screen.getByAltText('bad')).toHaveAttribute('data-blocked');
  });
  it('外链及图片使用安全属性，复查图片代理结果', () => {
    render(<MarkdownView content={'[链接](https://example.com)\n\n![图](https://example.com/a.png)'} transformImageUri={() => 'javascript:alert(1)'} />);
    expect(screen.getByRole('link')).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('link')).toHaveAttribute('target', '_blank');
    expect(screen.getByAltText('图')).toHaveAttribute('data-blocked');
    expect(screen.getByAltText('图')).toHaveAttribute('loading', 'lazy');
    expect(screen.getByAltText('图')).toHaveAttribute('referrerPolicy', 'no-referrer');
  });
  it('复制代码并对未知语言保留源码', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const { container } = render(<MarkdownView content={'~~~unknown\nhello <world>\n~~~'} />);
    expect(screen.getByText('unknown')).toBeInTheDocument();
    expect(container.querySelector('code')).toHaveTextContent('hello <world>');
    fireEvent.click(screen.getByRole('button', { name: '复制代码' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('hello <world>\n'));
  });
  it('高亮异常时组件以文本安全显示完整源码', () => {
    const spy = vi.spyOn(Prism, 'highlight').mockImplementation(() => { throw new Error('failure'); });
    try {
      const { container } = render(<MarkdownView content={'~~~js\n<script>alert(1)</script>\n~~~'} />);
      expect(spy).toHaveBeenCalled();
      expect(container.querySelector('code')?.textContent).toBe('<script>alert(1)</script>\n');
      expect(container.querySelector('code script')).toBeNull();
    } finally { spy.mockRestore(); }
  });
  it('高亮成功时不将源码中的 HTML 当成元素', () => {
    const { container } = render(<MarkdownView content={'~~~html\n<img src=x onerror=alert(1)>\n~~~'} />);
    expect(container.querySelector('code')?.textContent).toBe('<img src=x onerror=alert(1)>\n');
    expect(container.querySelector('code img')).toBeNull();
  });
  it('图片代理抛错时不设置 src', () => {
    render(<MarkdownView content="![图](https://example.com/a.png)" transformImageUri={() => { throw new Error('failure'); }} />);
    expect(screen.getByAltText('图')).toHaveAttribute('data-blocked');
    expect(screen.getByAltText('图')).not.toHaveAttribute('src');
  });
  it('支持主题、类名与样式', () => {
    const { container } = render(<MarkdownView content="x" className="bubble" theme="dark" style={{ fontSize: 20 }} />);
    expect(container.firstElementChild).toHaveClass('bubble');
    expect(container.firstElementChild).toHaveAttribute('data-theme', 'dark');
    expect(container.firstElementChild).toHaveStyle({ fontSize: '20px' });
  });
});
