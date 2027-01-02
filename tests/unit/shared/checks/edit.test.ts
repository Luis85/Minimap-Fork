/** Aus dem Formular am Handy wird die Datei eines Checks (checks/21). */
import { describe, expect, it } from 'vitest'
import { readChecks } from '@src/shared/checks/definitions'
import { checkNameOf, editedCheck } from '@src/shared/checks/edit'
import type { CheckFields } from '@src/shared/pr-checks'

const fields: CheckFields = {
  ...{ title: 'Export: „Umlaute“ #1', labels: ['export', 'csv'], category: 'Test', required: true },
  does: { kind: 'command', value: 'npm run e2e -- "csv: x"' }
}
const read = (text: string) => readChecks([{ file: 'eins.yaml', text }], new Set(['a.mjs']))

describe('schreiben', () => {
  it('ein neuer Check liest sich so zurück, wie er im Formular stand', () => {
    expect(read(editedCheck(undefined, fields)!)).toMatchObject({
      problems: [],
      checks: [
        {
          ...{ title: fields.title, command: 'npm run e2e -- "csv: x"', category: 'Test', required: true },
          labels: ['export', 'csv']
        }
      ]
    })
  })

  it('behält, was das Formular nicht kennt, und entfernt, was leer ist', () => {
    const before = '# Warum\ntitle: Alt\nrun: a.mjs\ntimeout: 5m\ncovers: [src/**]\ncategory: X\nrequired: true\n'
    const { does: _does, category: _category, ...rest } = fields
    expect(editedCheck(before, { ...rest, title: 'Neu', labels: [], required: false })).toBe(
      '# Warum\ntitle: Neu\nrun: a.mjs\ntimeout: 5m\ncovers: [ src/** ]\n'
    )
  })

  it('eine andere Art ersetzt die alte samt ihrer Zeitgrenze', () => {
    const text = editedCheck('title: A\ncommand: npm test\ntimeout: 5m\n', {
      ...{ title: 'A', labels: [], required: false },
      does: { kind: 'confirm', value: 'Passt das Bild?' }
    })!
    expect(read(text)).toMatchObject({ problems: [], checks: [{ confirm: 'Passt das Bild?' }] })
    expect(text).not.toContain('command')
  })

  it.each(['- a\n', 'a: [\n', ''])('ändert nichts, was keine Definition ist: %j', (text) => {
    expect(editedCheck(text, fields)).toBeUndefined()
  })
})

describe('Name', () => {
  it.each([
    ['Größe & Übersicht prüfen', 'groesse-uebersicht-pruefen'],
    ['Café', 'cafe'],
    ['日本', 'check'],
    ['a'.repeat(200), 'a'.repeat(58)]
  ])('%s', (title, name) => {
    expect(checkNameOf(title, new Set())).toBe(name)
  })
  it('weicht einem vergebenen aus', () => {
    expect(checkNameOf('Lint', new Set(['lint', 'lint-2']))).toBe('lint-3')
  })
})
