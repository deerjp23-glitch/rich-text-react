import Prism from 'prismjs';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-markdown';

/** 成功时 html 为 Prism 生成的已转义标记；回退时 text 是原始源码。 */
export type HighlightResult =
  | { highlighted: true; html: string }
  | { highlighted: false; text: string };

/** 同步高亮已注册语言；未知语言或高亮失败时返回原始源码。 */
export function highlightCode(code: string, language?: string): HighlightResult {
  try {
    const name = language?.trim().toLowerCase();
    const grammar = name && Object.hasOwn(Prism.languages, name)
      ? Prism.languages[name]
      : undefined;
    if (!name || !grammar || typeof grammar !== 'object') {
      return { highlighted: false, text: code };
    }
    return { highlighted: true, html: Prism.highlight(code, grammar, name) };
  } catch {
    return { highlighted: false, text: code };
  }
}
