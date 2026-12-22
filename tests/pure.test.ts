import { describe, expect, it } from 'vitest';
import { isSafeUrl } from '../src/pure';

describe('isSafeUrl', () => {
  it('放行白名单协议', () => {
    expect(isSafeUrl('https://example.com/a?b=1')).toBe(true);
    expect(isSafeUrl('http://example.com')).toBe(true);
    expect(isSafeUrl('mailto:a@b.com')).toBe(true);
    expect(isSafeUrl('tel:+8613800000000')).toBe(true);
    expect(isSafeUrl('HTTPS://EXAMPLE.COM')).toBe(true);
  });

  it('放行相对路径、锚点与协议相对地址', () => {
    expect(isSafeUrl('')).toBe(true);
    expect(isSafeUrl('/abs/path')).toBe(true);
    expect(isSafeUrl('./rel.png')).toBe(true);
    expect(isSafeUrl('../up.md')).toBe(true);
    expect(isSafeUrl('#anchor')).toBe(true);
    expect(isSafeUrl('//cdn.example.com/a.png')).toBe(true);
  });

  it('拒绝危险协议', () => {
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('JavaScript:alert(1)')).toBe(false);
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeUrl('file:///etc/passwd')).toBe(false);
  });

  it('拒绝其他协议且允许路径、查询或锚点中的冒号', () => {
    expect(isSafeUrl('ftp://example.com')).toBe(false);
    expect(isSafeUrl('custom:payload')).toBe(false);
    expect(isSafeUrl('/path/a:b')).toBe(true);
    expect(isSafeUrl('?next=javascript:alert(1)')).toBe(true);
    expect(isSafeUrl('#javascript:alert(1)')).toBe(true);
  });

  it('拒绝夹带控制字符与空白的绕过写法', () => {
    expect(isSafeUrl('  javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('java\nscript:alert(1)')).toBe(false);
    expect(isSafeUrl('java\tscript:alert(1)')).toBe(false);
    expect(isSafeUrl('\u0001javascript:alert(1)')).toBe(false);
  });
});
