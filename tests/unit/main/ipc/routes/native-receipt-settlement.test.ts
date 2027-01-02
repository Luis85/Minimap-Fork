/** Eine fehlgeschlagene Sicherung nach der Übergabe darf den Grundkontext nicht wieder freigeben. */
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { commandDigest } from '@src/main/sessions/native-command-receipts'
import { native } from '@src/shared/contract/native'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { memoryChatFiles } from '@tests/fakes/native-history'
import { setup } from './native-context-world'

function firstReceipt(files: ReturnType<typeof memoryChatFiles>) {
  const names = files.names()
  if ('reason' in names) throw new Error(names.reason)
  const found = names.value.filter((file) => file.endsWith('.receipts.json'))
  if (found.length !== 1) throw new Error('Der erste Beleg fehlt')
  const name = found[0]!
  const saved = files.read(name)
  if (!('value' in saved) || !saved.value) throw new Error('Der erste Beleg ist nicht lesbar')
  return { name, text: saved.value }
}

it('verbraucht den Anhang auch dann, wenn der Beleg nach der Übergabe widersprüchlich ist', async () => {
  const { call, a, provider, store, projectId, draft, data } = await setup()
  const files = memoryChatFiles(data)
  const forward = provider.start.bind(provider)
  let name = ''
  let before = ''
  const start = vi.spyOn(provider, 'start').mockImplementationOnce((input) => {
    const saved = firstReceipt(files)
    name = saved.name
    before = saved.text
    const broken = before.replace(/"digest":"[0-9a-f]{64}"/, '"digest":"' + '0'.repeat(64) + '"')
    if (broken === before || 'reason' in files.write(name, broken)) throw new Error('Beleg nicht geändert')
    return forward(input)
  })

  const reply = await call(native.start, draft, a)
  expect(before).toContain(draft.commandId)
  expect(start).toHaveBeenCalledOnce()
  expect(start.mock.calls[0]?.[0].references).toEqual([{ kind: 'attachment', name: BASE_ATTACHMENT }])
  expect.soft(reply).toEqual({ reason: 'storage' })
  const links = await store.sessionLinks(projectId)
  expect.soft(links).toMatchObject({ value: { uses: [{ commandId: draft.commandId, outcome: 'unclear' }] } })
  expect.soft(links).not.toHaveProperty('value.links.0.attached')

  // Nach Behebung des Lesefehlers darf ein neuer Auftrag denselben Anhang nicht noch einmal senden.
  expect(files.write(name, before)).toEqual({ value: true })
  const next = await call(native.start, { ...draft, commandId: 'two' }, a)
  expect.soft(next).not.toHaveProperty('value')
  expect.soft(start).toHaveBeenCalledOnce()
})

it('bestätigt den Auftrag, dessen Belegdatei nach der Übergabe Schaden nimmt, und schickt ihn nicht noch einmal (568)', async () => {
  const { call, a, provider, store, projectId, draft, data } = await setup()
  const files = memoryChatFiles(data)
  const forward = provider.start.bind(provider)
  let saved = { name: '', text: '' }
  const start = vi.spyOn(provider, 'start').mockImplementationOnce((input) => {
    saved = firstReceipt(files)
    expect(files.write(saved.name, '{')).toEqual({ value: true })
    return forward(input)
  })

  expect(await call(native.start, draft, a)).toHaveProperty('value')
  expect(files.read(saved.name)).toEqual({ value: saved.text })
  expect(await store.sessionLinks(projectId)).toMatchObject({
    value: { uses: [{ commandId: draft.commandId, outcome: 'sent' }] }
  })
  expect(await call(native.start, draft, a)).toHaveProperty('value')
  expect(start).toHaveBeenCalledOnce()
})

const firstReceiptFile = v.object({
  format: v.literal(1),
  rows: v.tuple([v.object({ commandId: v.string(), submittedAt: v.number(), digest: v.string() })])
})

it.each([
  ['ursprünglicher Beleg zuerst', false],
  ['abweichender Beleg zuerst', true]
] as const)(
  'lehnt beide Auftragsfassungen im laufenden Chat bei widersprüchlichen Belegen ab (%s)',
  async (_label, changedFirst) => {
    const { call, a, provider, store, projectId, draft, data } = await setup()
    const files = memoryChatFiles(data)
    const file = { name: 'notiz.txt', text: 'Zusätzliche Nutzereingabe' }
    const changed = {
      ...draft,
      references: [{ kind: 'attachment' as const, name: file.name }],
      attachments: [file]
    }
    const forward = provider.start.bind(provider)
    let name = ''
    let conflicting = ''
    const start = vi.spyOn(provider, 'start').mockImplementationOnce((input) => {
      const saved = firstReceipt(files)
      name = saved.name
      const {
        format,
        rows: [original]
      } = v.parse(firstReceiptFile, JSON.parse(saved.text))
      expect(original).toMatchObject({ commandId: draft.commandId, digest: commandDigest(draft) })
      const other = { ...original, digest: commandDigest(changed) }
      const rows = changedFirst ? [other, original] : [original, other]
      conflicting = JSON.stringify({ format, rows })
      expect(files.write(name, conflicting)).toEqual({ value: true })
      return forward(input)
    })

    expect.soft(await call(native.start, draft, a)).toEqual({ reason: 'storage' })
    expect.soft(await store.sessionLinks(projectId)).toMatchObject({
      value: { uses: [{ commandId: draft.commandId, outcome: 'unclear' }] }
    })
    for (const [label, request] of [
      ['ursprüngliche Eingabe', draft],
      ['zusätzliche Datei', changed]
    ] as const) {
      expect.soft(await call(native.start, request, a), label).toEqual({ reason: 'wrong-request' })
      expect.soft(files.read(name), label).toEqual({ value: conflicting })
    }
    expect.soft(start).toHaveBeenCalledOnce()
  }
)
