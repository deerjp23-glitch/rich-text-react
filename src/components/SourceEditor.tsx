import { useEffect, useRef } from 'react';
import type { KeyboardEvent, TextareaHTMLAttributes } from 'react';
import styles from './MarkdownRichText.module.css';

export interface SourceEditorProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'defaultValue' | 'onChange'> {
  defaultValue: string;
  onSourceChange?: (value: string) => void;
}

function replaceSelection(element: HTMLTextAreaElement, before: string, after = before) {
  const start = element.selectionStart; const end = element.selectionEnd;
  const selected = element.value.slice(start, end);
  element.setRangeText(before + selected + after, start, end, 'select');
  element.dispatchEvent(new Event('input', { bubbles: true }));
}

function listContinuation(value: string, cursor: number): string | null {
  const lineStart = value.lastIndexOf('\n', cursor - 1) + 1;
  const line = value.slice(lineStart, cursor);
  const match = /^(\s*)([-*+] |\d+[.] )(.*)$/.exec(line);
  if (!match) return null; if (!match[3]) return '';
  const marker = /^\d+[.] /.test(match[2]) ? `${Number.parseInt(match[2], 10) + 1}. ` : match[2];
  return `\n${match[1]}${marker}`;
}

export function SourceEditor({ defaultValue, onSourceChange, ...props }: SourceEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null); const composing = useRef(false);
  useEffect(() => {
    const element = ref.current; if (!element) return;
    const resize = () => { element.style.height = 'auto'; element.style.height = `${Math.max(180, element.scrollHeight)}px`; };
    resize(); element.addEventListener('input', resize); return () => element.removeEventListener('input', resize);
  }, []);
  function emit() { const element = ref.current; if (element && !composing.current) onSourceChange?.(element.value); }
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const element = event.currentTarget; const modifier = event.metaKey || event.ctrlKey;
    if (modifier && !event.shiftKey && event.key.toLowerCase() === 'b') { event.preventDefault(); replaceSelection(element, '**'); return; }
    if (modifier && !event.shiftKey && event.key.toLowerCase() === 'i') { event.preventDefault(); replaceSelection(element, '_'); return; }
    if (modifier && !event.shiftKey && event.key.toLowerCase() === 'k') { event.preventDefault(); replaceSelection(element, '[', '](url)'); return; }
    if (event.key === 'Tab') { event.preventDefault(); element.setRangeText('  ', element.selectionStart, element.selectionEnd, 'end'); emit(); return; }
    if (event.key === 'Enter' && !event.shiftKey) { const continuation = listContinuation(element.value, element.selectionStart); if (continuation !== null) { event.preventDefault(); element.setRangeText(continuation, element.selectionStart, element.selectionEnd, 'end'); emit(); } }
  }
  return <textarea {...props} ref={ref} className={[styles.editor, props.className].filter(Boolean).join(' ')} defaultValue={defaultValue} spellCheck={false}
    onCompositionStart={(event) => { composing.current = true; props.onCompositionStart?.(event); }}
    onCompositionEnd={(event) => { composing.current = false; props.onCompositionEnd?.(event); emit(); }}
    onInput={(event) => { props.onInput?.(event); emit(); }}
    onKeyDown={(event) => { props.onKeyDown?.(event); if (!event.defaultPrevented) onKeyDown(event); }}
    aria-label={props['aria-label'] ?? 'Markdown 源码'} />;
}