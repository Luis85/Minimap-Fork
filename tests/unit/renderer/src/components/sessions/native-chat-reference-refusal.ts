/** Verweisablehnung für einen Chat mit 49 Dateien, Antwortzitat und Grundkontext. */
import { flushPromises } from '@vue/test-utils'
import type { Pinia } from 'pinia'
import * as v from 'valibot'
import { expect, vi } from 'vitest'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { entryPath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { pauseSavedRow } from '@src/shared/sessions/native-queue-pause'
import type { FakeApi } from '@tests/unit/api-module'
import { attached, goal, id, layouts, link, rights, summary } from './native-chat-context-world'
import { heldStart, paused, task } from './native-chat-late-start-world'

export const files = Array.from({ length: 49 }, (_, n) => ({
  kind: 'file' as const,
  entry: entryPath(`Notiz-${n}.txt`)
}))
export const replyQuote = { kind: 'quote' as const, text: 'Hallo' }
export const first = { ...task('Prüfe die Notizen', 'a'), quote: replyQuote.text, references: files }
export const warning = 'Dieser Auftrag enthält 51 Verweise, zulässig sind höchstens 50.'
export const workContext = { id, ...attached }
export const refusal = { reason: 'invalid', referenceCount: 51 } as const

export async function withBase({ api, pinia }: { api: FakeApi; pinia: Pinia }, ...others: Pinia[]) {
  api.workContexts.sessions.mockResolvedValue({ value: { links: [link], uses: [] } })
  api.workContexts.read.mockResolvedValue({ value: { ...summary, entries: [goal], conflicts: [] } })
  api.workContexts.structure.mockResolvedValue({ value: layouts })
  api.workContexts.access.mockResolvedValue({ value: { sections: rights, grants: [] } })
  for (const store of [pinia, ...others]) await useWorkContextSessionsStore(store).load()
  await flushPromises()
}

export async function refuseWithPause({ start, server, reply }: Awaited<ReturnType<typeof heldStart>>) {
  const request = v.parse(native.start.input, start.mock.calls[0]![0])
  const change = pauseSavedRow(server.saved, request)
  if (!change) throw new Error('Der gestartete Auftrag passt zu keiner gespeicherten Zeile.')
  server.saved = change.draft
  reply.resolve({ ...refusal, pause: change.pause })
  await vi.advanceTimersByTimeAsync(180)
  return change.pause
}

export const input = 'Vergleiche danach die Überschriften'
export const second = task('Lies das Projektziel', 'b')

export async function pendingStart() {
  const chat = await heldStart({ items: [first, second] })
  await withBase(chat)
  const { wrapper, start } = chat
  paused(wrapper, [first.text, second.text])
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      commandId: first.id,
      prompt: first.text,
      references: [...files, replyQuote],
      workContext
    })
  )
  return chat
}

export type PendingChat = Awaited<ReturnType<typeof pendingStart>>

export function expectWaitingItems({ server }: PendingChat) {
  const waiting = { ...first, id: server.saved.items[0]!.id }
  expect(server.saved.items).toEqual([waiting, second])
  return waiting
}
