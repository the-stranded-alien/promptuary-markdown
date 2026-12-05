import { diffLines } from './documentDiff'

export function aiEditSegments(original, revised) {
  const left = original.split('\n')
  const right = revised.split('\n')
  const rows = diffLines(original, revised)
  const segments = []
  let leftAt = 0, rightAt = 0, oldLines = [], newLines = []
  const flush = () => {
    if (oldLines.length || newLines.length) segments.push({ kind: 'change', id: `change-${segments.length}`, oldLines, newLines })
    oldLines = []; newLines = []
  }
  for (const row of rows) {
    if (row.kind === 'equal') {
      flush()
      segments.push({ kind: 'equal', lines: [row.left] })
      leftAt += 1; rightAt += 1
    } else if (row.kind === 'context') {
      flush()
      const count = Number(/(\d+) unchanged lines/.exec(row.left)?.[1]) || 0
      const from = Math.max(0, (row.leftLine || leftAt + 1) - 1)
      segments.push({ kind: 'equal', lines: left.slice(from, from + count) })
      leftAt = from + count; rightAt = Math.max(0, (row.rightLine || rightAt + 1) - 1) + count
    } else if (row.kind === 'summary') {
      const oldCount = Number(/(\d+) lines in this change region/.exec(row.left)?.[1]) || 0
      const newCount = Number(/(\d+) lines in this change region/.exec(row.right)?.[1]) || 0
      oldLines.push(...left.slice(leftAt, leftAt + oldCount))
      newLines.push(...right.slice(rightAt, rightAt + newCount))
      leftAt += oldCount; rightAt += newCount
      flush()
    } else {
      if (row.left !== undefined) { oldLines.push(row.left); leftAt += 1 }
      if (row.right !== undefined) { newLines.push(row.right); rightAt += 1 }
    }
  }
  flush()
  return segments
}

export function composeAiEdit(segments, acceptedIds) {
  return segments.flatMap(segment => segment.kind === 'equal'
    ? segment.lines
    : acceptedIds.has(segment.id) ? segment.newLines : segment.oldLines).join('\n')
}
