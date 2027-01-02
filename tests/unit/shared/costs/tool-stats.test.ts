import { expect, it } from 'vitest'
import { mergeToolStats, safeToolName } from '@src/shared/costs/tool-stats'

it('summiert je Werkzeug und Tag mit getrennten Nennern für Laufzeit und Ergebnis', () => {
  const part = { day: '2027-01-02', name: 'Read', calls: 2, timed: 1, durationMs: 17, succeeded: 1, failed: 0 }
  const other = { ...part, name: 'mcp__minimap__files_read' }
  const unknown = { ...part, day: '' }
  expect(mergeToolStats([part, other, unknown, { ...part, failed: 1 }])).toEqual([
    { ...part, calls: 4, timed: 2, durationMs: 34, succeeded: 2, failed: 1 },
    other,
    unknown
  ])
  expect(part.calls).toBe(2)
})

it('lässt nur Werkzeugnamen zu', () => {
  for (const raw of ['mcp__minimap__files_read', 'mcp__git__get-commit', 'Read', 'files.read'])
    expect(safeToolName(raw)).toBe(raw)
  for (const raw of ['git status', '/tmp/app', 'a'.repeat(257), 'token=probe', ''])
    expect(safeToolName(raw)).toBe('unknown')
})
