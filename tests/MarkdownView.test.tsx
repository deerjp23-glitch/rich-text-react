import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MarkdownView } from '../src/components/MarkdownView';

describe('MarkdownView', () => {
  it('渲染标题与段落', () => {
    render(<MarkdownView content={'# 标题\n\n正文'} />);
    expect(screen.getByRole('heading', { name: '标题' })).toBeInTheDocument();
    expect(screen.getByText('正文')).toBeInTheDocument();
  });

  it('渲染 GFM 表格', () => {
    const md = ['| a | b |', '| - | - |', '| 1 | 2 |'].join('\n');
    render(<MarkdownView content={md} />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'a' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '2' })).toBeInTheDocument();
  });

  it('不渲染原始 HTML（安全约束）', () => {
    const { container } = render(<MarkdownView content={'<img src=x onerror=alert(1)>'} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });

  it('透传 className', () => {
    const { container } = render(<MarkdownView content="x" className="bubble" />);
    expect(container.firstElementChild).toHaveClass('bubble');
  });
});
