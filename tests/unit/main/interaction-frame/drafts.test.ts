// Q33: Die lokale Auswahl steht im Checkpoint und überlebt einen Neustart; Schreibschritte des Agenten
// und des Nutzers setzen sie nicht zurück. Zum Agenten geht sie erst mit „Senden“.
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { createInteractionFrame } from '@src/main/interaction-frame'
import { createStoredController } from '@src/main/interaction-mcp'
import { eventIdFrom, interactionIdFrom, type EventId, type InteractionId } from '@src/shared/interactions/ids'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import { fakeBrowserHost } from '../../../fakes/browser-host'
import { memoryInteractionStore } from '../../../fakes/interaction-store'
import { sessionA } from '../interaction-mcp/harness'

const T0 = Date.parse('2026-12-17T10:00:00Z')
const ENV = '/projekt'
const win = (id: number) => ({ id, isDestroyed: () => false })
const iid = (text: string): InteractionId => interactionIdFrom(text)!
const eid = (text: string): EventId => eventIdFrom(text)!
const caller = { environmentId: ENV, principal: 'claude', sessionId: sessionA, runId: 'run-1' }
const content = {
  type: 'custom',
  package: 'fragen',
  question: {
    id: 'layout',
    options: [
      { id: 'side', label: 'Seitenleiste' },
      { id: 'top', label: 'Kopfleiste' }
    ]
  }
}

function start(memory = memoryInteractionStore(() => T0)) {
  let events = 0
  const controller = createStoredController(
    { now: () => T0, newId: () => iid('i1'), newEventId: () => eid(`c${++events}`) },
    memory.store
  )
  const frame = createInteractionFrame({ controller, host: fakeBrowserHost(), newInstance: () => `g${++events}` })
  const tool = (raw: unknown) =>
    controller.call(caller, v.parse(interactionRequestSchema, raw), new AbortController().signal)
  return { memory, controller, frame, tool }
}

async function picked() {
  const app = start()
  await app.tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })
  const opened = await app.frame.open(win(1), iid('i1'))
  if ('reason' in opened) throw new Error(opened.reason)
  app.frame.propose(opened.tabId, { kind: 'selection', questionId: 'layout', optionIds: ['top'] })
  return app
}

describe('Lokale Auswahl im Checkpoint (Q33)', () => {
  it('steht nach einem Neustart wieder im Rahmen, der Agent sieht sie nicht', async () => {
    const { memory } = await picked()
    const again = start(memory)
    expect(again.frame.items(ENV)[0]).toMatchObject({ draft: 'top', state: 'pending' })
    expect(again.controller.book().interactions['i1']?.events).toEqual([])
  })

  it('eine neue Fassung des Agenten behält die Ansicht, gilt aber nicht für die neue Fassung', async () => {
    const { tool, memory, frame } = await picked()
    await tool({
      tool: 'update_interaction',
      input: { requestKey: 'u1', interactionId: 'i1', baseVersion: 1, content }
    })
    expect(memory.store.latest(ENV, iid('i1'))).toMatchObject({
      view: { branches: { active: { layout: { answers: { option: 'top', version: 1 } } } } }
    })
    expect(frame.items(ENV)[0]).toMatchObject({ version: 2 })
    expect(frame.items(ENV)[0]).not.toHaveProperty('draft')
  })

  it('das Senden des Nutzers setzt die gespeicherte Ansicht nicht zurück', async () => {
    const { frame, memory } = await picked()
    frame.send(win(1), iid('i1'), { action: 'send', version: 1, eventId: eid('s1'), optionId: 'top' })
    expect(memory.store.latest(ENV, iid('i1'))).toMatchObject({
      interaction: { state: 'answered' },
      view: { branches: { active: { layout: { answers: { option: 'top' } } } } }
    })
  })
})
