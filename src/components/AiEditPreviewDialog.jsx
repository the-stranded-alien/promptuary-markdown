import { useMemo, useRef, useState } from 'react'
import { Check, Sparkles, X } from '../icons'
import { useDialogKeys } from '../useDialogKeys'
import { aiEditSegments, composeAiEdit } from '../aiEditDiff'

export default function AiEditPreviewDialog({ fileName, original, revised, onApply, onClose }) {
  const closeRef = useRef(null)
  const segments = useMemo(() => aiEditSegments(original, revised), [original, revised])
  const changes = segments.filter(segment => segment.kind === 'change')
  const [acceptedIds, setAcceptedIds] = useState(() => new Set(changes.map(segment => segment.id)))
  const [showOriginal, setShowOriginal] = useState(false)
  useDialogKeys(onClose, { focus: () => closeRef.current?.focus() })
  const accepted = composeAiEdit(segments, acceptedIds)

  const toggle = id => setAcceptedIds(current => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  return (
    <div className="pdf-dialog-backdrop anim-fade-in no-print" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="ai-edit-preview-dialog anim-pop-in" role="dialog" aria-modal="true" aria-labelledby="ai-edit-preview-title">
        <header className="pdf-dialog-header">
          <div><h2 id="ai-edit-preview-title" className="flex items-center gap-2"><Sparkles size={16} style={{ color: 'var(--accent)' }} />Review AI edit</h2><p>Choose which changes to keep in {fileName}.</p></div>
          <button ref={closeRef} type="button" className="btn-icon" onClick={onClose} aria-label="Close AI edit preview"><X size={15} /></button>
        </header>
        <div className="ai-edit-preview-body">
          <div className="ai-edit-preview-toolbar">
            <span>{changes.length} change{changes.length === 1 ? '' : 's'} · {acceptedIds.size} selected</span>
            <button type="button" className="reader-chip" aria-pressed={showOriginal} onClick={() => setShowOriginal(value => !value)}>{showOriginal ? 'Show AI changes' : 'Keep original'}</button>
          </div>
          {showOriginal ? <pre className="ai-edit-original">{original}</pre> : (
            <div className="ai-edit-change-list">
              {segments.map(segment => segment.kind === 'equal' ? null : (
                <article className={`ai-edit-change${acceptedIds.has(segment.id) ? ' is-selected' : ''}`} key={segment.id}>
                  <label className="ai-edit-change-heading"><input type="checkbox" checked={acceptedIds.has(segment.id)} onChange={() => toggle(segment.id)} aria-label={`Keep AI change ${changes.indexOf(segment) + 1}`} /><strong>Change {changes.indexOf(segment) + 1}</strong><span>{acceptedIds.has(segment.id) ? 'Included' : 'Skipped'}</span></label>
                  <div className="ai-edit-change-columns">
                    <div><span>Original</span><pre>{segment.oldLines.join('\n') || '—'}</pre></div>
                    <div><span>AI suggestion</span><pre>{segment.newLines.join('\n') || '—'}</pre></div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
        <footer className="pdf-dialog-footer">
          <button type="button" className="reader-chip" onClick={onClose}>Cancel</button>
          <span style={{ flex: 1 }} />
          <button type="button" className="pdf-dialog-primary" onClick={() => onApply(showOriginal ? original : accepted)}><Check size={13} />{showOriginal || acceptedIds.size === 0 ? 'Keep original' : 'Apply selected changes'}</button>
        </footer>
      </section>
    </div>
  )
}
