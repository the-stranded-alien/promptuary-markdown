import { useMemo, useRef, useState } from 'react'
import { BookOpenText, Check, FileText, Loader2, MessageSquareQuote, Plus, Sparkles, Workflow, X } from '../icons'
import PickerDropdown from './PickerDropdown'
import { useDialogKeys } from '../useDialogKeys'
import { writeReadmeWithAi } from '../onDeviceAi'

const MODES = [
  { value: 'workflow', label: 'Workflow', icon: <Workflow size={13} /> },
  { value: 'batch', label: 'Batch tools', icon: <FileText size={13} /> },
  { value: 'ask', label: 'Ask workspace', icon: <MessageSquareQuote size={13} /> },
]
const BATCH_ACTIONS = [
  { value: 'summary', label: 'Summaries' },
  { value: 'title', label: 'Title suggestions' },
  { value: 'metadata', label: 'Metadata suggestions' },
]
const todayKey = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }

export default function AiWorkspaceDialog({ documents = [], activeId, initialIds = [], workflows, onWorkflowsChange, onSaveNote, onOpenDocument, onClose }) {
  const closeRef = useRef(null)
  const [mode, setMode] = useState('workflow')
  const [selectedIds, setSelectedIds] = useState(() => initialIds.length ? initialIds.slice(0, 3) : activeId ? [activeId] : [])
  const [workflowId, setWorkflowId] = useState(workflows[0]?.id || '')
  const [workflowName, setWorkflowName] = useState('')
  const [goal, setGoal] = useState('')
  const [stepInstructions, setStepInstructions] = useState(null)
  const [batchAction, setBatchAction] = useState('summary')
  const [question, setQuestion] = useState('')
  const [results, setResults] = useState([])
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  useDialogKeys(onClose, { focus: () => closeRef.current?.focus() })
  const chosen = useMemo(() => documents.filter(file => selectedIds.includes(file.id)), [documents, selectedIds])
  const selectedWorkflow = workflows.find(item => item.id === workflowId) || workflows[0]
  const steps = stepInstructions || selectedWorkflow?.steps || []
  const selectionText = chosen.map(file => `## Source: ${file.name}\n\n${file.content.slice(0, 30000)}`).join('\n\n---\n\n')
  const citations = [...answer.matchAll(/\[([^\]>]+?)\s*>\s*([^\]]+)\]/g)].map(match => {
    const file = chosen.find(item => item.name === match[1].trim())
    const heading = match[2].trim()
    const line = file?.content.split('\n').findIndex(value => /^#{1,6}\s+/.test(value) && value.replace(/^#{1,6}\s+/, '').replace(/\s+#+\s*$/, '').trim().toLocaleLowerCase() === heading.toLocaleLowerCase()) ?? -1
    return file && line >= 0 ? { id: `${file.id}:${line}`, file, heading, line: line + 1 } : null
  }).filter(Boolean)
  const toggleDocument = id => setSelectedIds(current => current.includes(id) ? current.filter(item => item !== id) : current.length >= 3 ? current : [...current, id])

  const generate = async (prompt, source, customInstructions) => writeReadmeWithAi(`${prompt}\n\nSource material:\n${source}`, {
    mode: 'write', customInstructions: `You are an on-device workspace assistant. Use only the supplied source material. Do not claim facts that are not present. ${customInstructions}`,
    options: { length: 'medium', tone: 'neutral', audience: 'general', documentType: 'notes' },
    onStatus: status => { if (status === 'preparing') setProgress('Preparing or downloading the on-device model…') },
    onProgress: loaded => setProgress(`Downloading the on-device model… ${Math.round(loaded * 100)}%`),
  })

  const runWorkflow = async () => {
    if (!chosen.length || !goal.trim() || !selectedWorkflow) return
    setBusy(true); setError(''); setResults([])
    try {
      let draft = ''
      const output = []
      for (let index = 0; index < steps.length; index += 1) {
        setProgress(`Step ${index + 1} of ${steps.length}: ${steps[index].name}`)
        const source = index === 0 ? selectionText : `${selectionText}\n\nPrevious workflow step output:\n${draft}`
        draft = await generate(`Goal: ${goal.trim()}\n\n${index === 0 ? 'Create the first workflow output from the supplied sources.' : 'Continue from the previous workflow step output while retaining source facts.'}`, source, steps[index].instructions)
        output.push({ id: `${steps[index].id}-${index}`, name: steps[index].name, text: draft, sourceIds: chosen.map(file => file.id), selected: true })
      }
      setResults(output)
    } catch (caught) { setError(caught?.message || 'The workflow could not be completed.') }
    finally { setBusy(false); setProgress('') }
  }

  const runBatch = async () => {
    if (!chosen.length) return
    setBusy(true); setError(''); setResults([])
    const output = []
    try {
      for (let index = 0; index < chosen.length; index += 1) {
        const file = chosen[index]
        setProgress(`Document ${index + 1} of ${chosen.length}: ${file.name}`)
        const task = batchAction === 'summary' ? 'Create a concise, balanced summary of this document.'
          : batchAction === 'title' ? 'Suggest three accurate, concise title options. Return only a numbered list.'
            : 'Suggest a compact YAML front matter block with a useful title, description, tags, and status. Do not invent dates or facts.'
        const text = await generate(task, file.content.slice(0, 30000), 'Preserve uncertainty. Do not add facts that are not stated in this document.')
        output.push({ id: file.id, name: file.name, text, sourceIds: [file.id], selected: true })
      }
      setResults(output)
    } catch (caught) { setResults(output); setError(caught?.message || 'The batch could not be completed.') }
    finally { setBusy(false); setProgress('') }
  }

  const runQuestion = async () => {
    if (!chosen.length || !question.trim()) return
    setBusy(true); setError(''); setAnswer('')
    try {
      setProgress('Searching the selected documents…')
      const compact = chosen.map(file => {
        const headings = file.content.split('\n').filter(line => /^#{1,6}\s/.test(line)).join('\n')
        return `SOURCE DOCUMENT: ${file.name}\nHEADINGS:\n${headings || '(no headings)'}\nCONTENT:\n${file.content.slice(0, 30000)}`
      }).join('\n\n---\n\n')
      const text = await generate(`Answer this question using only the selected source documents: ${question.trim()}\n\nCite each factual point inline using [document name > heading]. If a source does not support an answer, say so.`, compact, 'You answer questions about a private Markdown workspace. Ground every statement in the included text. Never invent citations. Keep citations exactly in [document name > heading] format.')
      setAnswer(text)
    } catch (caught) { setError(caught?.message || 'The workspace question could not be answered.') }
    finally { setBusy(false); setProgress('') }
  }

  const saveResults = () => {
    for (const item of results.filter(result => result.selected && result.text.trim())) {
      const sourceNames = item.sourceIds.map(id => documents.find(file => file.id === id)?.name).filter(Boolean).join(', ')
      onSaveNote({ date: todayKey(), type: 'thought', text: `## AI ${item.name}\n\nSources: ${sourceNames}\n\n${item.text.trim()}`, sourceIds: item.sourceIds })
    }
    if (answer.trim()) onSaveNote({ date: todayKey(), type: 'thought', text: `## Workspace answer\n\nQuestion: ${question.trim()}\n\nSources: ${chosen.map(file => file.name).join(', ')}\n\n${answer.trim()}`, sourceIds: chosen.map(file => file.id) })
    onClose()
  }

  const saveWorkflow = () => {
    const next = { id: `workflow-${Date.now()}`, name: workflowName.trim() || `Workflow ${workflows.length}`, steps: (selectedWorkflow?.steps || []).map((step, index) => ({ ...step, instructions: steps[index]?.instructions || step.instructions })) }
    onWorkflowsChange([...workflows, next]); setWorkflowId(next.id); setStepInstructions(null); setWorkflowName('')
  }

  return <div className="pdf-dialog-backdrop anim-fade-in no-print" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose() }}>
    <section className="pdf-dialog ai-workspace-dialog anim-pop-in" role="dialog" aria-modal="true" aria-labelledby="ai-workspace-title">
      <header className="pdf-dialog-header"><div><h2 id="ai-workspace-title" className="flex items-center gap-2"><Sparkles size={16} style={{ color: 'var(--accent)' }} />AI workspace</h2><p>Runs in your browser using on-device AI. Select up to 3 source documents (30,000 characters per source).</p></div><button ref={closeRef} type="button" className="btn-icon" onClick={onClose} aria-label="Close AI workspace"><X size={15} /></button></header>
      <nav className="ai-tabs" role="tablist" aria-label="AI workspace tools">{MODES.map(item => <button key={item.value} type="button" role="tab" aria-selected={mode === item.value} className={mode === item.value ? 'is-active' : ''} onClick={() => { setMode(item.value); setError(''); setResults([]); setAnswer('') }}>{item.icon}{item.label}</button>)}</nav>
      <div className="ai-workspace-body">
        <section className="ai-workspace-sources" aria-label="Source documents"><strong>Source documents <small>{chosen.length}/3</small></strong><div>{documents.map(file => <label key={file.id}><input type="checkbox" checked={selectedIds.includes(file.id)} disabled={!selectedIds.includes(file.id) && selectedIds.length >= 3} onChange={() => toggleDocument(file.id)} /><span>{file.name}</span></label>)}</div></section>
        {mode === 'workflow' && <div className="ai-workspace-task"><label className="ai-workspace-field"><span>Workflow</span><PickerDropdown label="AI workflow" value={selectedWorkflow?.id || ''} options={workflows.map(item => ({ value: item.id, label: item.name }))} onChange={value => { setWorkflowId(value); setStepInstructions(null) }} className="ai-summary-picker" /></label>
          <label className="ai-workspace-field"><span>What do you want to create or improve?</span><textarea value={goal} onChange={event => setGoal(event.target.value)} rows={2} placeholder="e.g. Turn these notes into a clear onboarding guide" /></label>
          <details className="ai-workflow-steps"><summary>Edit workflow steps</summary>{steps.map((step, index) => <label key={step.id}><span>{step.name}</span><textarea value={step.instructions} onChange={event => setStepInstructions(current => (current || selectedWorkflow.steps).map((item, at) => at === index ? { ...item, instructions: event.target.value } : item))} rows={2} /></label>)}<div className="ai-workflow-save"><input aria-label="Workflow name" value={workflowName} onChange={event => setWorkflowName(event.target.value)} placeholder="Name this workflow" /><button type="button" className="reader-chip" onClick={saveWorkflow}><Plus size={12} />Save as reusable</button></div></details>
          <button type="button" className="pdf-dialog-primary" onClick={runWorkflow} disabled={busy || !chosen.length || !goal.trim()}><Workflow size={13} />Run workflow</button></div>}
        {mode === 'batch' && <div className="ai-workspace-task"><label className="ai-workspace-field"><span>Action</span><PickerDropdown label="Batch AI action" value={batchAction} options={BATCH_ACTIONS} onChange={setBatchAction} className="ai-summary-picker" /></label><p className="ai-hint">Results are generated one document at a time and remain editable until you save them to Daily Notes.</p><button type="button" className="pdf-dialog-primary" onClick={runBatch} disabled={busy || !chosen.length}><Sparkles size={13} />Run on selected documents</button></div>}
        {mode === 'ask' && <div className="ai-workspace-task"><label className="ai-workspace-field"><span>Question</span><textarea value={question} onChange={event => setQuestion(event.target.value)} rows={3} placeholder="Ask about the selected documents…" /></label><button type="button" className="pdf-dialog-primary" onClick={runQuestion} disabled={busy || !chosen.length || !question.trim()}><MessageSquareQuote size={13} />Find an answer</button>{answer && <div className="ai-workspace-answer"><label><span>Answer · citations refer to the selected source set</span><textarea value={answer} onChange={event => setAnswer(event.target.value)} rows={8} /></label><div className="ai-workspace-citations" aria-label="Source references">{citations.length ? citations.map(cite => <button key={cite.id} type="button" className="reader-chip" onClick={() => onOpenDocument(cite.file.id, cite.line)}><BookOpenText size={12} />{cite.file.name} · {cite.heading}</button>) : chosen.map(file => <button key={file.id} type="button" className="reader-chip" onClick={() => onOpenDocument(file.id)}><BookOpenText size={12} />{file.name}</button>)}</div>{citations.length === 0 && <small className="settings-muted">No valid section citations were found. The selected source documents are listed so you can verify the answer.</small>}</div>}</div>}
        {busy && <p className="ai-progress" role="status"><Loader2 size={13} className="animate-spin" />{progress || 'Working on this device…'}</p>}{error && <p className="ai-error" role="alert">{error}</p>}
        {results.length > 0 && <section className="ai-workspace-results" aria-label="AI results"><h3>Review results</h3>{results.map((item, index) => <article key={item.id}><label><input type="checkbox" checked={item.selected} onChange={event => setResults(list => list.map((entry, at) => at === index ? { ...entry, selected: event.target.checked } : entry))} /><strong>{item.name}</strong></label><textarea value={item.text} onChange={event => setResults(list => list.map((entry, at) => at === index ? { ...entry, text: event.target.value } : entry))} rows={5} /></article>)}</section>}
      </div>
      <footer className="pdf-dialog-footer"><button type="button" className="reader-chip" onClick={onClose} disabled={busy}>Close</button><span style={{ flex: 1 }} />{(results.some(item => item.selected) || answer) && <button type="button" className="pdf-dialog-primary" onClick={saveResults}><Check size={13} />Save to Daily Notes</button>}</footer>
    </section>
  </div>
}
