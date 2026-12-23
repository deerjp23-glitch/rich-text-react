import { useEffect, useRef, useState } from 'react';
import { MarkdownFragment } from './MarkdownView';
import { StreamingMarkdownView } from './StreamingMarkdownView';
import { SourceEditor } from './SourceEditor';
import { Toolbar } from './Toolbar';
import styles from './MarkdownRichText.module.css';
import type { MarkdownRichTextProps, MarkdownEditorMode } from '../types';

export function MarkdownRichText({ content, editable = false, mode: requestedMode = 'view', onChange, onSave, streaming = false, throttleMs = 60, ...viewProps }: MarkdownRichTextProps) {
  const [mode, setMode] = useState<MarkdownEditorMode>(editable ? requestedMode : 'view');
  const [draft, setDraft] = useState(content);
  const [revision, setRevision] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRatio = useRef(0);
  useEffect(() => { if (!editable) setMode('view'); }, [editable]);
  useEffect(() => { if (mode === 'view') setDraft(content); }, [content, mode]);
  useEffect(() => { if (editable && requestedMode !== 'view') setMode(requestedMode); }, [editable, requestedMode]);
  function preserveScroll(action: () => void) { const root = rootRef.current; const ratio = root && root.scrollHeight > root.clientHeight ? root.scrollTop / (root.scrollHeight - root.clientHeight) : 0; scrollRatio.current = ratio; action(); requestAnimationFrame(() => { const next = rootRef.current; if (next) next.scrollTop = ratio * Math.max(0, next.scrollHeight - next.clientHeight); }); }
  function changeMode(next: MarkdownEditorMode) { preserveScroll(() => setMode(next)); }
  function cancel() { setDraft(content); changeMode('view'); }
  function save() { onSave?.(draft); onChange?.(draft); setRevision((value) => value + 1); changeMode('view'); }
  const preview = streaming ? <StreamingMarkdownView content={mode === 'view' ? content : draft} streaming={streaming} throttleMs={throttleMs} {...viewProps} /> : <MarkdownFragment content={mode === 'view' ? content : draft} {...viewProps} />;
  if (!editable) return preview;
  return <div ref={rootRef} className={styles.root} data-theme={viewProps.theme ?? 'auto'} key={revision}>
    <Toolbar mode={mode} editable={editable} length={(mode === 'view' ? content : draft).length} onModeChange={changeMode} onSave={save} onCancel={cancel} />
    {mode === 'view' && preview}
    {mode === 'edit' && <div className={styles.editorPane}><SourceEditor defaultValue={draft} onSourceChange={(value) => { setDraft(value); onChange?.(value); }} /></div>}
    {mode === 'split' && <div className={styles.split}><div className={styles.editorPane}><SourceEditor defaultValue={draft} onSourceChange={(value) => { setDraft(value); onChange?.(value); }} /></div><div className={styles.previewPane}>{preview}</div></div>}
  </div>;
}