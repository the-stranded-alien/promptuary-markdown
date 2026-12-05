import { useEffect, useRef, useState } from 'react'
import { Plus, Star, Trash2 } from '../icons'
import PickerDropdown from './PickerDropdown'
import { AI_PROMPT_ACTIONS, AI_PROMPT_CONTEXTS } from '../aiPrompts'
import { aiSupport } from '../onDeviceAi'

export function AiModelStatus() {
  const [status, setStatus] = useState(() => Object.fromEntries(Object.keys(aiSupport()).map(id => [id, 'Checking…'])))
  useEffect(() => {
    let live = true
    const labels = { summarizer: 'Summarizer', translator: 'Translator', detector: 'LanguageDetector', proofreader: 'Proofreader', languageModel: 'LanguageModel', writer: 'Writer' }
    Promise.all(Object.entries(labels).map(async ([id, api]) => {
      if (!(api in globalThis)) return [id, 'Not supported']
      try {
        const availability = globalThis[api].availability ? await globalThis[api].availability() : 'available'
        return [id, availability === 'available' ? 'Ready' : availability === 'downloadable' || availability === 'downloading' ? 'Model download needed' : availability === 'unavailable' ? 'Unavailable on this device' : 'Supported']
      } catch { return [id, 'Could not check'] }
    })).then(entries => { if (live) setStatus(Object.fromEntries(entries)) })
    return () => { live = false }
  }, [])
  const labels = [['summarizer', 'Summarize'], ['writer', 'Write and edit'], ['languageModel', 'Review and ask'], ['translator', 'Translate'], ['proofreader', 'Proofread'], ['detector', 'Language detection']]
  return <section className="ai-model-status" aria-label="On-device AI status"><div><strong>On-device AI availability</strong><span>Models run in this browser. Availability depends on browser version, language and device capacity.</span></div><ul>{labels.map(([id, label]) => <li key={id}><span>{label}</span><strong className={status[id] === 'Ready' ? 'is-ready' : ''}>{status[id]}</strong></li>)}</ul><p>Workspace AI selects up to 3 documents and sends at most 30,000 characters from each into a model prompt. Document summarization uses the browser model’s input quota when available.</p></section>
}

export default function AiPromptSettings({ prompts, onChange, history = [], onHistoryChange = () => {} }) {
  const [selectedId, setSelectedId] = useState(prompts[0]?.id || '')
  const instructionsRef = useRef(null)
  const selected = prompts.find(item => item.id === selectedId) || prompts[0]
  const update = patch => onChange(prompts.map(item => item.id === selected.id ? { ...item, ...patch } : item))
  const add = () => {
    const item = { id: `custom-${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)}`, name: 'New prompt', action: 'write', instructions: '', builtin: false }
    onChange([...prompts, item])
    setSelectedId(item.id)
  }
  const remove = () => {
    const next = prompts.filter(item => item.id !== selected.id)
    onChange(next)
    setSelectedId(next[0]?.id || '')
  }
  const toggleContext = id => {
    const context = Array.isArray(selected.context) ? selected.context : []
    update({ context: context.includes(id) ? context.filter(item => item !== id) : [...context, id] })
  }
  const insertToken = token => {
    const textarea = instructionsRef.current
    const from = textarea?.selectionStart ?? selected.instructions.length
    const to = textarea?.selectionEnd ?? from
    const text = `${selected.instructions.slice(0, from)}${token}${selected.instructions.slice(to)}`
    update({ instructions: text })
    requestAnimationFrame(() => { textarea?.focus(); textarea?.setSelectionRange(from + token.length, from + token.length) })
  }
  const toggleFavorite = id => onHistoryChange(history.map(item => item.id === id ? { ...item, favorite: !item.favorite } : item))

  if (!selected) return null
  return (
    <div className="ai-prompt-settings">
      <p className="settings-muted">Customize the instructions used by on-device AI. Create reusable prompts for writing, editing, summaries, or writing reviews. Prompts stay in your workspace and backups, and sync when workspace-data sync is enabled.</p>
      <div className="ai-prompt-toolbar">
        <PickerDropdown value={selected.id} options={prompts.map(item => ({ value: item.id, label: `${item.name}${item.builtin ? ' · built in' : ''}` }))} onChange={setSelectedId} label="Prompt to edit" className="ai-prompt-picker" />
        <button type="button" className="reader-chip" onClick={add}><Plus size={13} />New prompt</button>
      </div>
      <label className="settings-field ai-prompt-field">
        <span className="settings-toggle-text"><strong>Prompt name</strong><span>{selected.builtin ? 'You can rename this built-in prompt.' : 'Choose a name that makes this prompt easy to find.'}</span></span>
        <input value={selected.name} maxLength={80} onChange={event => update({ name: event.target.value })} aria-label="Prompt name" />
      </label>
      {!selected.builtin && <label className="settings-field ai-prompt-field">
        <span className="settings-toggle-text"><strong>Use for</strong><span>Select which AI action can use this prompt.</span></span>
        <PickerDropdown value={selected.action} options={AI_PROMPT_ACTIONS.map(action => ({ value: action.id, label: action.label }))} onChange={action => update({ action })} label="Prompt action" className="ai-prompt-picker" />
      </label>}
      <label className="templates-field ai-prompt-instructions">
        <span>Instructions</span>
        <textarea ref={instructionsRef} value={selected.instructions} maxLength={4000} rows={7} onChange={event => update({ instructions: event.target.value })} aria-label="Prompt instructions" placeholder="Tell the on-device AI what to do and what to preserve." />
      </label>
      <div className="ai-prompt-context" aria-label="Prompt context">
        <strong>Context this prompt can use</strong>
        <span>Only checked details are available. Insert a token to choose where it appears; otherwise it is added after the instructions.</span>
        <div className="ai-prompt-context-options">
          {AI_PROMPT_CONTEXTS.map(item => <label key={item.id}>
            <input type="checkbox" checked={Array.isArray(selected.context) && selected.context.includes(item.id)} onChange={() => toggleContext(item.id)} />
            <span>{item.label}</span>
            <button type="button" onClick={() => insertToken(item.token)} disabled={!Array.isArray(selected.context) || !selected.context.includes(item.id)} aria-label={`Insert ${item.label} token`}>{item.token}</button>
          </label>)}
        </div>
      </div>
      <div className="ai-prompt-footer">
        <span className="settings-muted">{selected.builtin ? 'Built-in prompt · edits apply to the matching AI action' : 'Reusable prompt'}</span>
        {!selected.builtin && <button type="button" className="reader-chip danger" onClick={remove}><Trash2 size={13} />Delete prompt</button>}
      </div>
      <section className="ai-prompt-history" aria-label="Recent AI prompts">
        <strong>Recent prompts and favorites</strong>
        <p className="settings-muted">Recent instructions can be reused with the currently open document. Star prompts you want to keep handy.</p>
        {history.length === 0 ? <p className="ai-prompt-history-empty">Prompts you use will appear here.</p> : history.slice(0, 12).map(item => (
          <div className="ai-prompt-history-row" key={item.id}>
            <span className="ai-prompt-history-copy"><strong>{item.text || item.name || 'Saved prompt'}</strong><small>{AI_PROMPT_ACTIONS.find(action => action.id === item.action)?.label || item.action} · {new Date(item.at).toLocaleDateString()}</small></span>
            <button type="button" className={`ai-prompt-favorite${item.favorite ? ' is-favorite' : ''}`} aria-label={item.favorite ? `Remove ${item.name || 'prompt'} from favorites` : `Add ${item.name || 'prompt'} to favorites`} aria-pressed={item.favorite} onClick={() => toggleFavorite(item.id)}><Star size={14} fill={item.favorite ? 'currentColor' : 'none'} /></button>
          </div>
        ))}
      </section>
    </div>
  )
}
