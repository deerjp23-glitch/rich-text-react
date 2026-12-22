import { describe, expect, it, vi } from 'vitest';
import Prism from 'prismjs';
import { highlightCode } from '../src/pure';

describe('highlightCode', () => {
  it.each(['ts', 'js', 'jsx', 'tsx', 'json', 'bash', 'python', 'go', 'rust', 'java', 'sql', 'yaml', 'md', 'html', 'css'])(
    '同步高亮常用语言 %s', (language) => {
      const result = highlightCode('const value = 1', language);
      expect(result.highlighted).toBe(true);
    },
  );

  it('高亮输出转义源码，支持大小写和空白', () => {
    const result = highlightCode('<script>alert(1)</script>', ' HTML ');
    expect(result.highlighted).toBe(true);
    if (result.highlighted) expect(result.html).not.toContain('<script>');
  });

  it('未知语言及缺省语言返回原始文本', () => {
    expect(highlightCode('<script>', 'unknown')).toEqual({ highlighted: false, text: '<script>' });
    expect(highlightCode('code')).toEqual({ highlighted: false, text: 'code' });
    expect(highlightCode('code', '__proto__')).toEqual({ highlighted: false, text: 'code' });
  });

  it('高亮异常时保留原始文本', () => {
    const spy = vi.spyOn(Prism, 'highlight').mockImplementation(() => { throw new Error('failure'); });
    try {
      expect(highlightCode('<code>', 'js')).toEqual({ highlighted: false, text: '<code>' });
    } finally {
      spy.mockRestore();
    }
  });
});
