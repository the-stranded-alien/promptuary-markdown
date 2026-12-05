const defaultSteps = [
  { id: 'outline', name: 'Outline', instructions: 'Create a concise outline that fits the source material and the requested goal. Do not add unsupported facts.' },
  { id: 'draft', name: 'Draft', instructions: 'Write a complete Markdown draft from the source material and outline. Keep all factual claims grounded in the source.' },
  { id: 'revise', name: 'Revise', instructions: 'Improve clarity, structure and flow while preserving meaning and all supported facts.' },
  { id: 'review', name: 'Review', instructions: 'Return a polished final version. Remove repetition and flag uncertainty instead of guessing.' },
]

export const DEFAULT_AI_WORKFLOW = { id: 'workflow-standard', name: 'Outline → draft → refine → review', steps: defaultSteps }

export function normalizeAiWorkflows(value) {
  const rows = Array.isArray(value) ? value : []
  const normalized = rows.filter(item => item && typeof item.id === 'string' && Array.isArray(item.steps))
    .map(item => ({
      id: item.id.slice(0, 80),
      name: String(item.name || 'AI workflow').trim().slice(0, 80) || 'AI workflow',
      steps: item.steps.filter(step => step && typeof step.id === 'string').slice(0, 8).map((step, index) => ({
        id: step.id.slice(0, 80),
        name: String(step.name || `Step ${index + 1}`).trim().slice(0, 60),
        instructions: String(step.instructions || '').slice(0, 2000),
      })).filter(step => step.instructions),
    })).filter(item => item.steps.length)
  if (!normalized.some(item => item.id === DEFAULT_AI_WORKFLOW.id)) normalized.unshift(DEFAULT_AI_WORKFLOW)
  return normalized.slice(0, 12)
}
