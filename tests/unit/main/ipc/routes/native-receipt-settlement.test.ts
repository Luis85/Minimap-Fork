/** Eine fehlgeschlagene Sicherung nach der Übergabe darf den Grundkontext nicht wieder freigeben. */
import { expect, it, vi } from 'vitest'
import { native } from '@src/shared/contract/native'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { memoryChatFiles } from '@tests/fakes/native-history'
import { setup } from './native-context-world'

it.each(['unlesbar', 'widersprüchlich'])(
  'verbraucht den Anhang auch dann, wenn der Beleg nach der Übergabe %s ist',
  async (fault) => {
    const { call, a, provider, store, projectId, draft, data } = await setup()
    const files = memoryChatFiles(data)
    const forward = provider.start.bind(provider)
    let name = ''
    let before = ''
    const start = vi.spyOn(provider, 'start').mockImplementationOnce((input) => {
      const names = files.names()
      if ('reason' in names) throw new Error(names.reason)
      const found = names.value.filter((file) => file.endsWith('.receipts.json'))
      if (found.length !== 1) throw new Error('Der erste Beleg fehlt')
      name = found[0]!
      const saved = files.read(name)
      if (!('value' in saved) || !saved.value) throw new Error('Der erste Beleg ist nicht lesbar')
      before = saved.value
      const broken =
        fault === 'unlesbar' ? '{' : before.replace(/"digest":"[0-9a-f]{64}"/, '"digest":"' + '0'.repeat(64) + '"')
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
  }
)
