import { afterEach, describe, expect, it, vi } from 'vitest'
import { aiEditSegments, composeAiEdit } from '../aiEditDiff'
import { materializeAiPrompt, promptContextForDocument } from '../aiPromptContext'
import { DEFAULT_AI_PROMPTS, normalizeAiPrompts } from '../aiPrompts'
import { transformSelectionWithAi } from '../onDeviceAi'

describe('AI prompt contexts and edit previews', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('resolves only the context allowed by the prompt', () => {
    const context = promptContextForDocument({
      title: 'field-notes.md', selectedText: 'Selected passage',
      content: '---\ntitle: Bird Notes\ntags: nature\n---\n# Overview\n## Habitat\nText',
    })
    expect(context).toMatchObject({ document_title: 'Bird Notes', selected_text: 'Selected passage', headings: '# Overview\n## Habitat', frontmatter: 'title: Bird Notes\ntags: nature' })
    const prompt = { instructions: 'Write for {{document_title}}. Selection: {{selected_text}}. {{frontmatter}}', context: ['document_title', 'selected_text'] }
    expect(materializeAiPrompt(prompt, context)).toBe('Write for Bird Notes. Selection: Selected passage.')
  })

  it('keeps selected AI edit hunks and reconstructs the original or revised text', () => {
    const original = '# Notes\n\nKeep this sentence.\n\nUse the old phrase.\n'
    const revised = '# Notes\n\nKeep this sentence.\n\nUse a clearer phrase.\n'
    const segments = aiEditSegments(original, revised)
    const changes = segments.filter(segment => segment.kind === 'change')
    expect(changes).toHaveLength(1)
    expect(composeAiEdit(segments, new Set(changes.map(item => item.id)))).toBe(revised)
    expect(composeAiEdit(segments, new Set())).toBe(original)
  })

  it('preserves long unchanged regions around individual edits', () => {
    const oldLines = Array.from({ length: 300 }, (_, index) => `Line ${index + 1}`)
    const newLines = [...oldLines]
    newLines[100] = 'Line 101 revised'
    newLines[200] = 'Line 201 revised'
    const original = `${oldLines.join('\n')}\n`
    const revised = `${newLines.join('\n')}\n`
    const segments = aiEditSegments(original, revised)
    const selected = new Set(segments.filter(segment => segment.kind === 'change').map(item => item.id))
    expect(composeAiEdit(segments, selected)).toBe(revised)
    expect(composeAiEdit(segments, new Set())).toBe(original)
  })

  it('keeps built-in prompts and validates prompt context fields', () => {
    const prompts = normalizeAiPrompts([...DEFAULT_AI_PROMPTS, { id: 'custom', action: 'write', name: 'Custom', instructions: 'Use {{selected_text}}', context: ['selected_text', 'invalid'] }])
    expect(prompts.find(item => item.id === 'custom').context).toEqual(['selected_text'])
    expect(prompts.find(item => item.id === 'builtin-selection')).toBeTruthy()
  })

  it('sends selection actions to the on-device model with only the selected passage', async () => {
    const prompt = vi.fn(async () => 'A shorter passage.')
    const destroy = vi.fn()
    const create = vi.fn(async () => ({ prompt, destroy }))
    vi.stubGlobal('LanguageModel', { availability: async () => 'available', create })
    await expect(transformSelectionWithAi('**A very long passage.**', { action: 'shorten', customInstructions: 'Keep a warm tone.' })).resolves.toBe('A shorter passage.')
    expect(create).toHaveBeenCalledOnce()
    expect(prompt.mock.calls[0][0]).toContain('Shorten the selected passage')
    expect(prompt.mock.calls[0][0]).toContain('**A very long passage.**')
    expect(prompt.mock.calls[0][0]).toContain('Keep a warm tone.')
    expect(destroy).toHaveBeenCalledOnce()
  })
})
