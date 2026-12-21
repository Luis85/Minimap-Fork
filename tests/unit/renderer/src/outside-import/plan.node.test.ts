import { expect, it } from 'vitest'
import type { ImportItem } from '@src/shared/outside-import'
import { changeSelection, visibleRows, createRows, totals } from '@src/renderer/src/outside-import/plan'
const base: ImportItem = {
  directory: false,
  source: 'a',
  target: 'a',
  status: 'pending',
  size: 2,
  sensitive: false,
  conflict: 'none',
  sourceStamp: '',
  targetStamp: '',
  git: 'new'
}
it('überspringt sensible Dateien auch bei Ordnerauswahl und zählt nur gewählte Dateien', () => {
  const rows = createRows(
    [
      { ...base, directory: true },
      { ...base, target: 'a/b' },
      { ...base, target: 'a/.env', sensitive: true }
    ],
    'ask'
  )
  changeSelection(rows, 0, false)
  expect(totals(rows).files).toBe(0)
  changeSelection(rows, 0, true)
  expect(totals(rows)).toMatchObject({ files: 1, bytes: 2 })
  expect(visibleRows(rows, new Set(['a']))).toHaveLength(1)
  changeSelection(rows, 2, true)
  expect(totals(rows).files).toBe(2)
})
