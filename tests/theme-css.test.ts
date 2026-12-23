import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const cases = [
  { name: 'MarkdownView.module.css', path: 'src/components/MarkdownView.module.css', scope: '.root' },
  { name: 'MarkdownRichText.module.css', path: 'src/components/MarkdownRichText.module.css', scope: '.root' },
  { name: 'demo/demo.css', path: 'demo/demo.css', scope: '.page-shell' }
].map((item) => ({ ...item, css: readFileSync(new URL('../' + item.path, import.meta.url), 'utf8') }));

describe('主题样式规则', () => {
  it.each(cases)('$name 提供显式浅色选择器并声明 color-scheme', ({ css, scope }) => {
    expect(css).toContain(scope + ',\n' + scope + "[data-theme='light']");
    expect(css).toMatch(/color-scheme:\s*light/);
    expect(css).toMatch(/color-scheme:\s*dark/);
  });

  it.each(cases)('$name 的深色与跟随系统规则都声明 color-scheme: dark', ({ css }) => {
    const dark = /\[data-theme='dark'\]\s*\{[^}]*\}/.exec(css)?.[0] ?? '';
    const auto = /\[data-theme='auto'\]\s*\{[^}]*\}/.exec(css)?.[0] ?? '';
    expect(dark).toMatch(/color-scheme:\s*dark/);
    expect(auto).toMatch(/color-scheme:\s*dark/);
  });
});
