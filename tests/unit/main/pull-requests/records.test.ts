import { describe, it, expect } from 'vitest'
import { parseRecord, writeRecord, newRecord } from '../../../../src/main/pull-requests/records'
import { reorder } from '../../../../src/main/pull-requests/state'

const draft = {
  contextId: 'work',
  title: 'Müller',
  description: 'Zwei\nZeilen',
  base: 'main',
  branch: 'feature/csv',
  tickets: ['.scratch/a/issues/01-csv.md']
}
describe('PR-Datensatz', () => {
  it('bewahrt fremde Felder und lokale Abschnitte bei Stufenwechsel', () => {
    const pr = newRecord('csv', draft)
    const text = writeRecord(pr).replace('schema_version: 2', 'schema_version: 2\nextra: ja') + '\n## Übergaben\nBeleg'
    const parsed = parseRecord(text)
    expect(parsed?.item).toMatchObject({ ...draft, description: expect.stringContaining(draft.description) })
    expect(writeRecord({ ...pr, stage: 'design' }, parsed)).toContain('extra: ja')
    expect(writeRecord(pr, parsed)).toContain('## Übergaben\nBeleg')
  })
  it('ignoriert fremde Dateiversionen und vertraut keinem Pfad im Dokument', () => {
    const raw = writeRecord(newRecord('csv', draft))
    expect(parseRecord(raw.replace('schema_version: 2', 'schema_version: 7'))).toBeUndefined()
    expect(parseRecord(raw.replace('worktree: null', 'worktree: /tmp'))?.item.worktree).toBeNull()
  })
  it('tauscht im Filter nur die sichtbaren Ränge und lehnt unbekannte oder doppelte IDs ab', () => {
    expect(reorder(['a', 'b', 'c', 'd'], ['d', 'a'])).toEqual(['d', 'b', 'c', 'a'])
    expect(reorder(['a', 'b'], ['x'])).toBeUndefined()
    expect(reorder(['a', 'b'], ['a', 'a'])).toBeUndefined()
  })
})
