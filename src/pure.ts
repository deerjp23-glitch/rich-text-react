export { highlightCode } from './core/highlight';
export type { HighlightResult } from './core/highlight';

/** 允许放进 href / src 的协议白名单 */
const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/** 形如 `scheme:` 的前缀 */
const SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * 判断 URL 是否可以安全地写入 href / src。
 *
 * 规则：相对路径、锚点、协议相对地址放行；带协议的只放行白名单；
 * 其余（javascript:、data:、vbscript: 等）一律拒绝。
 *
 * 注意：浏览器会忽略 URL 中的控制字符与空白，所以先剔除再判断协议，
 * 否则 `java\nscript:alert(1)` 这类写法可以绕过检查。

 */
export function isSafeUrl(url: string): boolean {
  // eslint-disable-next-line no-control-regex -- 必须剔除控制字符与空白，否则 `java\nscript:` 可绕过协议检查
  const normalized = url.replace(/[\u0000-\u0020\u007f]/g, '');
  if (normalized === '') return true;
  const match = SCHEME_RE.exec(normalized);
  if (!match) return true;
  return SAFE_PROTOCOLS.has(match[0].toLowerCase());
}
