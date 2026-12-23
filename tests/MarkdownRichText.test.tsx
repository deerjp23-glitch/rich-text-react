import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MarkdownRichText } from '../src/components/MarkdownRichText';

describe('M3 MarkdownRichText', () => {
  it('view → edit → save keeps Markdown source exactly', () => {
    const onSave = vi.fn(); const onChange = vi.fn(); const source = '# 原文\n\n**保留格式**';
    render(<MarkdownRichText content={source} editable onSave={onSave} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: '编辑' }));
    const editor = screen.getByRole('textbox', { name: 'Markdown 源码' });
    fireEvent.input(editor, { target: { value: source + '\n\n新增' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(onSave).toHaveBeenCalledWith(source + '\n\n新增');
    expect(screen.getByRole('heading', { name: '原文' })).toBeInTheDocument();
  });

  it('父组件更新不会覆盖编辑中的非受控 textarea', () => {
    const { rerender } = render(<MarkdownRichText content='初始' editable />);
    fireEvent.click(screen.getByRole('button', { name: '编辑' }));
    const editor = screen.getByRole('textbox', { name: 'Markdown 源码' });
    fireEvent.input(editor, { target: { value: '编辑中' } });
    rerender(<MarkdownRichText content='父组件新值' editable />);
    expect(editor).toHaveValue('编辑中');
  });

  it('取消不触发 onChange/onSave 且恢复原文', () => {
    const onChange = vi.fn(); const onSave = vi.fn();
    render(<MarkdownRichText content='原文' editable onChange={onChange} onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: '编辑' }));
    fireEvent.input(screen.getByRole('textbox', { name: 'Markdown 源码' }), { target: { value: '临时修改' } });
    onChange.mockClear(); onSave.mockClear(); fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(onChange).not.toHaveBeenCalled(); expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '编辑' }));
    expect(screen.getByRole('textbox')).toHaveValue('原文');
  });

  it('分屏同时显示编辑器与预览', () => {
    render(<MarkdownRichText content='# 标题' editable mode='split' />);
    expect(screen.getByRole('textbox')).toHaveValue('# 标题');
    expect(screen.getByRole('heading', { name: '标题' })).toBeInTheDocument();
  });

  it('主题会应用到组合根节点，编辑器和工具栏可继承变量', () => {
    const { container } = render(<MarkdownRichText content='正文' editable theme='dark' />);
    const root = container.firstElementChild;
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(root).toHaveClass(/root/);
    fireEvent.click(screen.getByRole('button', { name: '编辑' }));
    expect(screen.getByRole('textbox')).toHaveClass(/editor/);
  });

  it('支持 Tab 和列表续行', () => {
    render(<MarkdownRichText content='- 一' editable mode='edit' />);
    const editor = screen.getByRole('textbox') as HTMLTextAreaElement; editor.focus(); editor.setSelectionRange(editor.value.length, editor.value.length);
    fireEvent.keyDown(editor, { key: 'Enter' }); expect(editor).toHaveValue('- 一\n- ');
    fireEvent.keyDown(editor, { key: 'Tab' }); expect(editor).toHaveValue('- 一\n-   ');
  });
});
