/** Welche gesicherte Zeile nach der Ablehnung auf einen manuellen Start wartet. */
import { expect, it } from 'vitest'
import * as v from 'valibot'
import { entryPath } from '@src/shared/brands'
import type { SavedDraft } from '@src/shared/sessions/native-draft'
import { pauseSavedRow } from '@src/shared/sessions/native-queue-pause'
import { editedId, replacedByPause } from '@src/shared/sessions/native-queue-ids'

type Row = SavedDraft['items'][number]
type Request = Parameters<typeof pauseSavedRow>[1]

const token = 'c3d1f0a2-5b7e-4c1d-9a86-2f4e6b8d0c13'
const row: Row = {
  id: 'origin',
  text: 'Prüfe die Notizen',
  quote: 'Hallo',
  options: { model: 'm', profile: 'read-only', effort: null },
  references: [
    { kind: 'file', entry: entryPath('anfang.md') },
    { kind: 'file', entry: entryPath('ende.md') }
  ]
}
const paused = { ...row, id: `recover:${token}:${row.id}` }
const other = { ...row, id: 'danach', text: 'Weitere Frage' }
const saved: SavedDraft = {
  revision: 'r',
  text: 'Nächste Eingabe',
  quote: 'Anderes Zitat',
  references: [{ kind: 'file', entry: entryPath('neu.md') }],
  options: { ...row.options, effort: 'high' },
  items: [other, row, paused]
}
const request: Request = {
  commandId: row.id,
  prompt: row.text,
  options: row.options,
  references: [...row.references, { kind: 'quote', text: row.quote }]
}

it('pausiert die genaue Zeile und lässt den ursprünglichen Entwurf unberührt', () => {
  const draftInput = structuredClone(saved)
  const requestInput = structuredClone(request)
  const result = pauseSavedRow(draftInput, requestInput)
  if (!result) throw Error('Pausenbeleg fehlt')

  const { id, revision } = result.pause
  const nextToken = id.split(':')[1]
  expect(v.is(v.pipe(v.string(), v.uuid()), nextToken)).toBe(true)
  expect(id).toBe(`recover:${nextToken}:${row.id}`)
  expect(id).not.toBe(paused.id)
  expect(revision).not.toBe(saved.revision)
  expect(result).toStrictEqual({
    draft: { ...saved, revision, items: [other, { ...row, id }, paused] },
    pause: { previous: saved.revision, revision, id }
  })
  expect(draftInput).toStrictEqual(saved)
  expect(requestInput).toStrictEqual(request)
})

it.each<[string, Partial<Request>]>([
  ['andere Kennung desselben Ursprungs', { commandId: `edit:${token}:${row.id}` }],
  ['bereits pausiert', { commandId: paused.id }],
  ['andere Optionen', { options: { ...row.options, effort: 'high' } }],
  ['andere Reihenfolge', { references: [...row.references.toReversed(), { kind: 'quote', text: row.quote }] }],
  ['anderes Zitat', { references: [...row.references, { kind: 'quote', text: 'Neu' }] }],
  ['Planaktion', { planAction: 'approve' }],
  ['Anhang', { attachments: [{}] }]
])('lässt den Entwurf unverändert (%s)', (_, change) => {
  const draftInput = structuredClone(saved)
  const requestInput = structuredClone({ ...request, ...change })
  expect(pauseSavedRow(draftInput, requestInput)).toBeUndefined()
  expect(draftInput).toStrictEqual(saved)
  expect(requestInput).toStrictEqual({ ...request, ...change })
})

it('sperrt die alte Kennung und lässt eine Wiederherstellung oder eine bestätigte Wiederholung zu', () => {
  const held = { ...saved, items: [other, paused] }
  expect(replacedByPause(held, row.id, [])).toBe(true)
  expect(replacedByPause(held, `edit:${token}:${row.id}`, [])).toBe(true)
  const former = editedId(paused.id, true)
  expect(replacedByPause(held, former, [])).toBe(true)
  expect(replacedByPause(held, former, [{ commandId: former }])).toBe(false)
  expect(replacedByPause(held, paused.id, [])).toBe(false)
  expect(replacedByPause(held, other.id, [])).toBe(false)
  expect(replacedByPause(held, row.id, [{ commandId: row.id }])).toBe(false)
  expect(replacedByPause(saved, row.id, [])).toBe(false)
  const direct = `send:${token}:${row.id}`
  expect(replacedByPause(saved, direct, [])).toBe(false)
  expect(replacedByPause(held, direct, [])).toBe(true)
  expect(replacedByPause(undefined, row.id, [])).toBe(false)
})

it('erkennt die versandte Fassung auch nach dem Entfernen aus der Warteschlange', () => {
  const sent = [{ commandId: paused.id }]
  const remaining = { ...saved, items: [other] }
  const former = editedId(row.id, true)
  expect(replacedByPause(remaining, former, sent)).toBe(true)
  expect(replacedByPause(remaining, row.id, sent)).toBe(true)
  expect(replacedByPause({ ...saved, items: [] }, row.id, sent)).toBe(true)
  expect(replacedByPause(remaining, row.id, [{ commandId: `send:${token}:${paused.id}` }])).toBe(true)
  expect(replacedByPause(remaining, paused.id, sent)).toBe(false)
  expect(replacedByPause(saved, row.id, sent)).toBe(false)
  expect(replacedByPause(remaining, row.id, [...sent, { commandId: row.id }])).toBe(false)
  expect(replacedByPause(remaining, 'unabhängig', sent)).toBe(false)
})

it('erkennt die schon bestätigte Direktbearbeitung vor der Sicherung der übrigen Zeilen', () => {
  const first = `send:${token}:${paused.id}`
  const second = `send:${crypto.randomUUID()}:${paused.id}`
  const sent = [{ commandId: first }]
  expect(replacedByPause(saved, first, sent)).toBe(false)
  expect(replacedByPause(saved, second, sent)).toBe(true)
  expect(replacedByPause(saved, paused.id, sent)).toBe(true)
  expect(replacedByPause(saved, second, [{ commandId: paused.id }])).toBe(true)
  const sibling = { ...row, id: editedId(paused.id) }
  const both = { ...saved, items: [sibling, paused] }
  expect(replacedByPause(both, sibling.id, sent)).toBe(false)
  expect(replacedByPause(both, `send:${token}:${sibling.id}`, sent)).toBe(false)
})

it('liefert ohne gesicherten Entwurf keinen Pausenbeleg', () => {
  expect(pauseSavedRow(undefined, request)).toBeUndefined()
})
