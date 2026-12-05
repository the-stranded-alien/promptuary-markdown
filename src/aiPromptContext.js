import { AI_PROMPT_CONTEXTS } from './aiPrompts'

export function promptContextForDocument({ title = '', selectedText = '', content = '' } = {}) {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content)?.[1]?.trim() || ''
  const frontmatterTitle = /^title:\s*["']?(.+?)["']?\s*$/m.exec(frontmatter)?.[1]?.trim()
  const headings = content.split(/\r?\n/).flatMap(line => {
    const match = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line)
    return match ? [`${match[1]} ${match[2]}`] : []
  }).join('\n')
  return {
    document_title: frontmatterTitle || title,
    selected_text: selectedText,
    headings,
    frontmatter,
  }
}

/** Resolve only context a prompt explicitly allows; unused allowed context is added as a labeled block. */
export function materializeAiPrompt(prompt, context = {}) {
  if (!prompt) return ''
  const allowed = new Set(Array.isArray(prompt.context) ? prompt.context : [])
  const instructions = String(prompt.instructions || '')
  const used = new Set()
  const body = instructions.replace(/\{\{(document_title|selected_text|headings|frontmatter)\}\}/g, (token, key) => {
    if (!allowed.has(key)) return ''
    used.add(key)
    return context[key] || ''
  })
  const appendix = AI_PROMPT_CONTEXTS.filter(item => allowed.has(item.id) && !used.has(item.id) && context[item.id]?.trim())
    .map(item => `${item.label}:\n${context[item.id].trim()}`)
  return [body.trim(), ...(appendix.length ? [`Context:\n${appendix.join('\n\n')}`] : [])].filter(Boolean).join('\n\n')
}
