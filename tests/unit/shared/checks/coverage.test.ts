/** Welche Checks die geänderten Dateien abdecken (checks/22). */
import { expect, it } from 'vitest'
import { coverage } from '@src/shared/checks/coverage'
import { withCovers } from '@src/shared/checks/edit'
import type { CheckDefinition } from '@src/shared/checks/model'
import { touchedBy } from '@src/shared/pr-checks'

const check = (name: string, covers?: string[]): CheckDefinition => ({
  ...{ name, title: name, on: [], required: false, command: 'x', timeoutMs: 1 },
  ...(covers && { covers })
})

it('nennt passende Checks mit ihren Dateien und was keinen hat', () => {
  const files = ['src/a.ts', 'src/tief/b.ts', 'docs/c.md']
  expect(
    coverage([check('alle', ['src/**']), check('a', ['src/a.ts']), check('ohne'), check('x', ['lib'])], files)
  ).toEqual({
    checks: [
      { name: 'alle', title: 'alle', required: false, files: ['src/a.ts', 'src/tief/b.ts'] },
      { name: 'a', title: 'a', required: false, files: ['src/a.ts'] }
    ],
    ...{ uncovered: ['docs/c.md'], total: 3 }
  })
})

it('ohne Angabe oder ohne gelesene Dateien betrifft er nichts', () => {
  expect(touchedBy({}, [{ path: 'src/a.ts' }])).toBe(false)
  expect(touchedBy({ covers: ['src'] }, undefined)).toBe(false)
  expect(touchedBy({ covers: ['src'] }, [{ path: 'src/a.ts' }])).toBe(true)
})

it('verknüpfen ändert nur dieses Feld', () => {
  const text = '# Warum\nrun: a.mjs\n'
  const linked = withCovers(text, ['src/**'])!
  expect(linked).toContain('src/**')
  expect(withCovers(linked, [])).toBe(text)
  expect(withCovers('- a', [])).toBeUndefined()
})
