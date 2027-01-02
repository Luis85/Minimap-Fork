/** Eine Nachricht vom Handy in der echten Warteschlange, deren Ausgang ein Neustart offen lässt (remote-control/568, 580). */
import { expect, vi } from 'vitest'
import { chatName } from '@src/main/adapters/app-data/chat-text'
import { messageQueue } from '@src/main/device-sessions/message-queue'
import { startWaiting } from '@src/main/device-sessions/waiting-start'
import { startNative } from '@src/main/sessions'
import type { SessionId } from '@src/shared/brands'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { root } from './computer'
import { nativeComputer } from './native-computer'

type Order = Partial<Pick<Parameters<typeof startWaiting>[1], 'attached' | 'mentions' | 'held'>>

/** Ohne andere Angabe trägt sie diese Datei. */
const file = { files: [{ name: 'notiz.txt', text: 'Inhalt' }] }

/** Ein Start der App über demselben Bestand, mit der Warteschlange für das Handy. */
export async function started(data: ReturnType<typeof nativeAppData>, own: Order = {}) {
  const attached = 'attached' in own ? own.attached : file
  const { sessions, sources, provider } = nativeComputer({ data, mode: 'complete' })
  const known = await provider.capabilities()
  if ('reason' in known) throw Error(known.reason)
  const features = { ...known.value.features, attachments: 'confirmed' as const }
  vi.spyOn(provider, 'capabilities').mockResolvedValue({ value: { ...known.value, features } })
  const start = vi.spyOn(provider, 'start')
  const queue = messageQueue(sources)
  const itemOf = (id: SessionId) => {
    const found = sessions.find(root, id)
    if ('reason' in found) throw Error(found.reason)
    return found.value
  }
  const send = (id: SessionId) => {
    const item = itemOf(id)
    const yes = () => true
    const order = { sessions, prompt: 'Weiter', attached, gate: undefined, promptText: () => '' }
    const rights = { current: yes, authorized: yes, held: async () => false, mayStart: yes, approves: yes, ...own }
    queue.add(item, {
      request: 'eins',
      text: 'Weiter',
      attached,
      start: startWaiting(item, { ...order, ...rights, attached })
    })
    return () => queue.viewOf(item).waiting
  }
  return { sessions, start, send, itemOf }
}

/** Nach einem fertigen Auftrag, auf den von selbst etwas folgen darf: Der Auftrag `eins` ging hinaus, aber ob er ankam, blieb offen. */
export async function sentOnce(own: Order = {}) {
  const data = nativeAppData()
  const { sessions, start, send, itemOf } = await started(data, own)
  const opened = await sessions.open(root)
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const options = { model: 'm', effort: null, profile: 'read-only' } as const
  const first = { sessionId, commandId: 'davor', prompt: 'Hallo', references: [], options }
  await startNative(itemOf(sessionId), first, { current: () => true })
  await vi.waitFor(() => expect(itemOf(sessionId).snapshot.lastRun?.result.kind).toBe('completed'))
  start.mockReset().mockResolvedValue({ reason: 'connection-lost' })
  const waiting = send(sessionId)
  await vi.waitFor(() => expect(waiting()).toHaveProperty('unclear', true))
  expect(start).toHaveBeenCalledOnce()
  sessions.dispose()
  return { data, sessionId, receipts: `${chatName(sessionId)}.receipts.json` }
}

export type Sent = Awaited<ReturnType<typeof sentOnce>>
