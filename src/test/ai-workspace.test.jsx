import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import AiWorkspaceDialog from '../components/AiWorkspaceDialog'
import { AiModelStatus } from '../components/AiPromptSettings'
import { DEFAULT_AI_WORKFLOW, normalizeAiWorkflows } from '../aiWorkflows'
import { decodeWorkspaceSyncData, encodeWorkspaceSyncData } from '../workspaceSyncData'

const documents = [
  { id: 'a', name: 'Plan.md', content: '# Plan\n\nA local source.' },
  { id: 'b', name: 'Notes.md', content: '# Notes\n\nAnother source.' },
]

afterEach(() => vi.unstubAllGlobals())

describe('AI workspace features', () => {
  it('keeps a reusable workflow and its editable steps normalized', () => {
    const value = normalizeAiWorkflows([{ id: 'custom', name: 'My workflow', steps: [{ id: 'draft', name: 'Draft', instructions: 'Be clear.' }] }])
    expect(value.map(item => item.id)).toEqual([DEFAULT_AI_WORKFLOW.id, 'custom'])
    expect(value[1].steps[0].instructions).toBe('Be clear.')
    expect(normalizeAiWorkflows([{ id: 'bad', steps: [] }])).toHaveLength(1)
  })

  it('syncs AI note source links by document path across devices', () => {
    const local = { version: 1, dailyNotes: [{ id: 'note', sourceIds: ['a'] }] }
    const encoded = encodeWorkspaceSyncData(local, documents)
    expect(encoded.dailyNotes[0].sourcePaths).toEqual(['Plan.md'])
    const decoded = decodeWorkspaceSyncData(encoded, [{ ...documents[0], id: 'remote-a' }, documents[1]])
    expect(decoded.dailyNotes[0].sourceIds).toEqual(['remote-a'])
  })

  it('shows model readiness and workspace input limits in AI settings', async () => {
    vi.stubGlobal('Writer', { availability: async () => 'available' })
    render(<AiModelStatus />)
    expect(await screen.findByText('Ready')).toBeInTheDocument()
    expect(screen.getByText(/up to 3 documents and sends at most 30,000 characters/)).toBeInTheDocument()
  })

  it('runs a workflow in order and saves the reviewed result with source links', async () => {
    const requests = []
    vi.stubGlobal('Writer', {
      availability: async () => 'available',
      create: async () => ({
        async *writeStreaming(request) { requests.push(request); yield `Draft ${requests.length}` },
        destroy() {},
      }),
    })
    const onSaveNote = vi.fn()
    render(<AiWorkspaceDialog documents={documents} activeId="a" workflows={normalizeAiWorkflows()} onWorkflowsChange={vi.fn()} onSaveNote={onSaveNote} onOpenDocument={vi.fn()} onClose={vi.fn()} />)
    const dialog = screen.getByRole('dialog', { name: 'AI workspace' })
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'What do you want to create or improve?' }), { target: { value: 'Make a guide' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Run workflow' }))
    expect(await within(dialog).findByText('Review results')).toBeInTheDocument()
    expect(requests).toHaveLength(4)
    expect(requests[0]).toContain('Source: Plan.md')
    expect(requests[1]).toContain('Draft 1')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save to Daily Notes' }))
    expect(onSaveNote).toHaveBeenCalledWith(expect.objectContaining({ type: 'thought', sourceIds: ['a'], text: expect.stringContaining('Draft 4') }))
  })

  it('batches suggestions across selected documents and lets users review before saving', async () => {
    let requestCount = 0
    vi.stubGlobal('Writer', {
      availability: async () => 'available',
      create: async () => ({ async *writeStreaming() { requestCount += 1; yield `Result ${requestCount}` }, destroy() {} }),
    })
    const onSaveNote = vi.fn()
    render(<AiWorkspaceDialog documents={documents} activeId="a" workflows={normalizeAiWorkflows()} onWorkflowsChange={vi.fn()} onSaveNote={onSaveNote} onOpenDocument={vi.fn()} onClose={vi.fn()} />)
    const dialog = screen.getByRole('dialog', { name: 'AI workspace' })
    fireEvent.click(within(dialog).getByRole('tab', { name: 'Batch tools' }))
    fireEvent.click(within(dialog).getByRole('checkbox', { name: /Notes\.md/ }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Run on selected documents' }))
    expect(await within(dialog).findByText('Review results')).toBeInTheDocument()
    expect(requestCount).toBe(2)
    expect(within(dialog).getByDisplayValue('Result 1')).toBeInTheDocument()
    expect(within(dialog).getByDisplayValue('Result 2')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save to Daily Notes' }))
    expect(onSaveNote).toHaveBeenCalledTimes(2)
  })

  it('answers from selected source material and saves source ids with the note', async () => {
    let request = ''
    vi.stubGlobal('Writer', {
      availability: async () => 'available',
      create: async () => ({ async *writeStreaming(value) { request = value; yield 'The plan is local [Plan.md > Plan].' }, destroy() {} }),
    })
    const onSaveNote = vi.fn()
    const onOpenDocument = vi.fn()
    render(<AiWorkspaceDialog documents={documents} activeId="a" workflows={normalizeAiWorkflows()} onWorkflowsChange={vi.fn()} onSaveNote={onSaveNote} onOpenDocument={onOpenDocument} onClose={vi.fn()} />)
    const dialog = screen.getByRole('dialog', { name: 'AI workspace' })
    fireEvent.click(within(dialog).getByRole('tab', { name: 'Ask workspace' }))
    fireEvent.click(within(dialog).getByRole('checkbox', { name: /Notes\.md/ }))
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Question' }), { target: { value: 'Where is the plan?' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Find an answer' }))
    expect(await within(dialog).findByDisplayValue('The plan is local [Plan.md > Plan].')).toBeInTheDocument()
    expect(request).toContain('SOURCE DOCUMENT: Plan.md')
    expect(request).toContain('SOURCE DOCUMENT: Notes.md')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Plan.md · Plan' }))
    expect(onOpenDocument).toHaveBeenCalledWith('a', 1)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save to Daily Notes' }))
    expect(onSaveNote).toHaveBeenCalledWith(expect.objectContaining({ sourceIds: ['a', 'b'], text: expect.stringContaining('The plan is local') }))
  })
})
