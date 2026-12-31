/** Eine abgelehnte Warteschlangenzeile darf auch nach einer gleichzeitigen Bearbeitung nicht von selbst folgen. */
import { expect, it } from 'vitest'
import { entryPath } from '@src/shared/brands'
import { mergeWaiting } from '@src/renderer/src/sessions/native-draft'
import { followsAutomatically } from '@src/renderer/src/sessions/native-queue'
import { editedId, manualStart } from '@src/renderer/src/sessions/native-queue-edits'

const first = {
  id: 'one',
  options: { model: 'm', profile: 'read-only', effort: null } as const,
  text: 'Notizen prüfen',
  references: Array.from({ length: 49 }, (_, i) => ({ kind: 'file' as const, entry: entryPath(`Notiz-${i}.txt`) })),
  quote: 'Hallo'
}

it.each([false, true])(
  'behält nach gleicher Bearbeitung die Startsperre der abgelehnten Zeile (Neustart %s)',
  (cold) => {
    const local = {
      ...first,
      text: 'Prüfe nur die Notizen',
      id: editedId(first.id, true),
      attachments: [],
      ...(!cold && { referenceCount: 51 })
    }
    const stored = { ...first, text: local.text, id: editedId(first.id) }
    const result = mergeWaiting([local], [first], [stored], new Map())
    expect(result.items).toHaveLength(1)
    const merged = result.items![0]!
    expect(merged).toMatchObject({ text: local.text, references: first.references, quote: first.quote })
    expect(manualStart(merged.id)).toBe(true)
    expect(followsAutomatically(merged)).toBe(false)
  }
)

it('übernimmt bei gewöhnlicher gleicher Bearbeitung weiter die gesicherte Kennung', () => {
  const local = { ...first, text: 'A', id: editedId(first.id), attachments: [] }
  const stored = { ...first, text: local.text, id: editedId(first.id) }
  const result = mergeWaiting([local], [first], [stored], new Map())
  expect(result.items).toEqual([{ ...local, id: stored.id }])
  expect(followsAutomatically(result.items![0])).toBe(true)
})
