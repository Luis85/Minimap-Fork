/** Eine Verweisablehnung in einem Fenster darf aus dem anderen nicht von selbst hinausgehen. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { manualStart } from '@src/renderer/src/sessions/native-queue-edits'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { entryPath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { attached, goal, id, layouts, link, rights, summary } from './native-chat-context-world'
import { heldStart, paused, props, started, task } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

it('gleicht eine ältere Warteschlange vor dem automatischen Start mit dem anderen Fenster ab', async () => {
  const short = task('Lies das Projektziel', 'one')
  const long = {
    ...task('Prüfe alle Notizen', 'two'),
    quote: 'Hallo',
    references: Array.from({ length: 49 }, (_, i) => ({ kind: 'file' as const, entry: entryPath(`Notiz-${i}.txt`) }))
  }
  const { wrapper, pinia, api, reply, server, start } = await heldStart({ items: [short, long] })
  const other = mountWithApp(NativeChat, { props, api })
  api.workContexts.sessions.mockResolvedValue({ value: { links: [link], uses: [] } })
  api.workContexts.read.mockResolvedValue({ value: { ...summary, entries: [goal], conflicts: [] } })
  api.workContexts.structure.mockResolvedValue({ value: layouts })
  api.workContexts.access.mockResolvedValue({ value: { sections: rights, grants: [] } })
  for (const store of [pinia, other.pinia]) await useWorkContextSessionsStore(store).load()
  await flushPromises()
  paused(other.wrapper, [short.text, long.text])

  await wrapper.get('section.queue .down').trigger('click')
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ commandId: long.id, workContext: { id, ...attached } })
  )
  reply.resolve({ reason: 'invalid', referenceCount: 51 })
  await vi.advanceTimersByTimeAsync(180)
  const saved = { ...long, id: server.saved.items[0]!.id }
  expect(manualStart(saved.id)).toBe(true)
  expect(server.saved.items).toEqual([saved, short])
  wrapper.unmount()

  const accepted = started(short.id, short.text)
  const { sessionId, runId } = accepted.snapshot
  api.answer(native.start, () => ({ value: accepted }))
  api.workContexts.sessions.mockResolvedValue({
    value: {
      links: [{ ...link, attached: undefined }],
      uses: [
        { session: sessionId, contextId: id, revision: attached.revision, commandId: short.id, at: 2, outcome: 'sent' }
      ]
    }
  })
  await other.wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ commandId: short.id, workContext: { id, ...attached } })
  )
  server.state = accepted
  api.answer(native.start, () => ({ reason: 'busy' }))
  // Der erste Auftrag ist fertig, bevor die 180 ms für die Sicherung abgelaufen sind.
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
  expect(server.saved.items[0]).toEqual(saved)
  expect(other.wrapper.get('.queue .stored').text()).toBe('Gespeicherten Entwurf')
})
