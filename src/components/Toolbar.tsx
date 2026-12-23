import type { MarkdownEditorMode } from '../types';
import styles from './MarkdownRichText.module.css';
interface ToolbarProps { mode: MarkdownEditorMode; editable: boolean; length: number; onModeChange: (mode: MarkdownEditorMode) => void; onSave: () => void; onCancel: () => void; }
export function Toolbar({ mode, editable, length, onModeChange, onSave, onCancel }: ToolbarProps) {
  return <div className={styles.toolbar} role="toolbar" aria-label="Markdown 编辑工具栏">
    <div className={styles.modeGroup} role="group" aria-label="显示模式"><button type="button" aria-pressed={mode === 'view'} onClick={() => onModeChange('view')}>预览</button>
      {editable && <><button type="button" aria-pressed={mode === 'edit'} onClick={() => onModeChange('edit')}>编辑</button><button type="button" aria-pressed={mode === 'split'} onClick={() => onModeChange('split')}>分屏</button></>}</div>
    <span className={styles.wordCount}>{length} 字符</span>
    {editable && mode !== 'view' && <div className={styles.actionGroup}><button type="button" onClick={onCancel}>取消</button><button type="button" className={styles.primaryButton} onClick={onSave}>保存</button></div>}
  </div>;
}