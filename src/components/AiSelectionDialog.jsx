import { useEffect, useRef, useState } from 'react'
import { Loader2, Sparkles, X } from '../icons'
import PickerDropdown from './PickerDropdown'
import { useDialogKeys } from '../useDialogKeys'
import { materializeAiPrompt } from '../aiPromptContext'
import { transformSelectionWithAi } from '../onDeviceAi'

const ACTIONS = [
  { value: 'explain', label: 'Explain' }, { value: 'rewrite', label: 'Rewrite' },
  { value: 'expand', label: 'Expand' }, { value: 'shorten', label: 'Shorten' }, { value: 'tone', label: 'Change tone' },
]
const TONES = [
  { value: 'neutral', label: 'Neutral' }, { value: 'friendly', label: 'Friendly' },
  { value: 'professional', label: 'Professional' }, { value: 'academic', label: 'Academic' },
]

export default function AiSelectionDialog({ selectedText, promptRange, prompts = [], history = [], context = {}, onPromptUse, onApply, onClose }) {
  const [action, setAction] = useState('rewrite')
  const [tone, setTone] = useState('neutral')
  const [promptId, setPromptId] = useState('builtin-selection')
  const [historyId, setHistoryId] = useState('')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)
  const [preparing, setPreparing] = useState(false)
  const abortRef = useRef(null)
  const closeRef = useRef(null)
  useDialogKeys(onClose, { focus: () => closeRef.current?.focus() })
  useEffect(() => () => abortRef.current?.abort(), [])
  const selectionPrompt = prompts.filter(item => item.action === 'selection')
  const selectedPrompt = selectionPrompt.find(item => item.id === promptId) || selectionPrompt[0]
  const recent = history.filter(item => item.action === 'selection')

  const run = async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setBusy(true); setError(''); setProgress(null); setPreparing(false); setResult('')
    try {
      const leading = /^\s*/.exec(selectedText)?.[0] || ''
      const trailing = /\s*$/.exec(selectedText)?.[0] || ''
      const core = selectedText.slice(leading.length, selectedText.length - trailing.length)
      const text = await transformSelectionWithAi(core, {
        action, tone,
        customInstructions: materializeAiPrompt(selectedPrompt, { ...context, selected_text: selectedText }),
        signal: controller.signal,
        onProgress: loaded => setProgress(loaded < 1 ? loaded : null),
        onStatus: status => setPreparing(status === 'preparing'),
      })
      if (controller.signal.aborted) return
      setResult(`${leading}${text.trim()}${trailing}`)
      onPromptUse?.({ action: 'selection', variant: action, promptId: selectedPrompt.id, name: selectedPrompt.name, text: '' })
    } catch (caught) {
      if (caught?.name !== 'AbortError') setError(caught?.message || 'Could not transform the selected text.')
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setBusy(false); setProgress(null); setPreparing(false)
    }
  }
  const close = () => { abortRef.current?.abort(); onClose() }

  return (
    <div className="pdf-dialog-backdrop anim-fade-in no-print" onMouseDown={event => { if (event.target === event.currentTarget) close() }}>
      <section className="pdf-dialog ai-selection-dialog anim-pop-in" role="dialog" aria-modal="true" aria-labelledby="ai-selection-title">
        <header className="pdf-dialog-header">
          <div><h2 id="ai-selection-title" className="flex items-center gap-2"><Sparkles size={16} style={{ color: 'var(--accent)' }} />AI on selected text</h2><p>Only the selected passage will be replaced. The rest of the document stays as it is.</p></div>
          <button ref={closeRef} type="button" className="btn-icon" onClick={close} aria-label="Close AI selection"><X size={15} /></button>
        </header>
        <div className="pdf-dialog-body ai-selection-body">
          <div className="ai-selection-controls">
            <label><span>Action</span><PickerDropdown value={action} options={ACTIONS} onChange={value => { setAction(value); setResult('') }} label="Selection action" className="ai-summary-picker" disabled={busy} /></label>
            {action === 'tone' && <label><span>Tone</span><PickerDropdown value={tone} options={TONES} onChange={setTone} label="Target tone" className="ai-summary-picker" disabled={busy} /></label>}
            {selectedPrompt && <label><span>AI prompt</span><PickerDropdown value={selectedPrompt.id} options={selectionPrompt.map(item => ({ value: item.id, label: item.name }))} onChange={setPromptId} label="Selection AI prompt" className="ai-summary-picker" disabled={busy} /></label>}
            {recent.length > 0 && <label><span>Recent</span><PickerDropdown value={historyId} options={[{ value: '', label: 'Choose a recent action…' }, ...recent.map(item => ({ value: item.id, label: `${item.variant || 'Rewrite'} · ${item.name || 'Prompt'}` }))]} onChange={id => {
              setHistoryId(id)
              const item = recent.find(entry => entry.id === id)
              if (item) { setAction(ACTIONS.some(option => option.value === item.variant) ? item.variant : 'rewrite'); setPromptId(item.promptId); setResult('') }
            }} label="Recent selection action" className="ai-summary-picker" disabled={busy} /></label>}
          </div>
          <div className="ai-selection-original"><strong>Selected passage</strong><pre>{selectedText}</pre></div>
          {busy && <p className="ai-progress" role="status"><Loader2 size={13} className="animate-spin" />{progress !== null ? `Downloading the on-device model… ${Math.round(progress * 100)}%` : preparing ? 'Preparing the on-device model…' : 'Working…'}</p>}
          {error && <p className="ai-error" role="alert">{error}</p>}
          {result && !busy && <label className="ai-selection-result"><span>Suggested replacement</span><textarea value={result} onChange={event => setResult(event.target.value)} aria-label="Suggested replacement" rows={8} /></label>}
        </div>
        <footer className="pdf-dialog-footer">
          <button type="button" className="reader-chip" onClick={close}>Cancel</button><span style={{ flex: 1 }} />
          {result && !busy && <button type="button" className="reader-chip" onClick={() => { setResult(''); run() }}>Try again</button>}
          {result && !busy
            ? <button type="button" className="pdf-dialog-primary" onClick={() => onApply(result, promptRange, selectedText)}>Replace selection</button>
            : <button type="button" className="pdf-dialog-primary" onClick={run} disabled={busy || !selectedPrompt}>{busy ? 'Working…' : ACTIONS.find(item => item.value === action)?.label || 'Run AI'}</button>}
        </footer>
      </section>
    </div>
  )
}
