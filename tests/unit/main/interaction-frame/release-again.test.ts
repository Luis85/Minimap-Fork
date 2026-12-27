// „Noch einmal freigeben“ im App-Rahmen (workflow-board/94): eine Aktion des Nutzers im Fenster, das die Frage zeigt. Die
// Seite im Rahmen kann sie nicht auslösen und nicht einmal vorschlagen.
import { parse } from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { createAwaitedAnswers, createInteractionFrame } from '@src/main/interaction-frame'
import { createStateSource } from '@src/main/page/state-source'
import { createStoredController } from '@src/main/interaction-mcp'
import { eventIdFrom, interactionIdFrom, type InteractionEventId } from '@src/shared/interactions/ids'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import { fakeBrowserHost } from '@tests/fakes/browser-host'
import { fakePage } from '@tests/fakes/connection'
import { fakeInteractionPackages } from '@tests/fakes/interaction-packages'
import { memoryInteractionStore } from '@tests/fakes/interaction-store'
import { sessionA } from '../interaction-mcp/harness'

const ENV = '/projekt'
const I1 = interactionIdFrom('i1')!
const eid = (text: string): InteractionEventId => eventIdFrom(text)!
const window = fakePage(1)
const input = { version: 1, eventId: eid('e2'), supersedes: eid('e1') }

/** Eine eigene Seite, deren Auswahl der Nutzer gesendet hat; ein Lauf wartet auf eine neue Antwort. */
async function answered() {
  const controller = createStoredController(
    { now: () => 0, newId: () => I1, newEventId: () => eid('host') },
    memoryInteractionStore(() => 0).store
  )
  const awaited = createAwaitedAnswers(createStateSource())
  const frame = createInteractionFrame({
    ...{ controller, awaited, host: fakeBrowserHost(), packages: fakeInteractionPackages() },
    newInstance: () => 'g1',
    now: () => 0
  })
  const options = [
    { id: 'yes', label: 'Ja' },
    { id: 'no', label: 'Nein' }
  ]
  const content = { type: 'custom', package: 'fragen', question: { id: 'q', options } }
  const create = parse(interactionRequestSchema, { tool: 'create_interaction', input: { requestKey: 'k1', content } })
  const caller = { environmentId: ENV, principal: 'claude', sessionId: sessionA, runId: 'r1' }
  await controller.call(caller, create, new AbortController().signal)
  await frame.open(window, I1)
  frame.propose('g1', { kind: 'selection', questionId: 'q', optionIds: ['yes'] })
  frame.send(window, I1, { action: 'send', version: 1, eventId: eid('e1'), optionId: 'yes' })
  awaited.report(ENV, [{ interactionId: 'i1', eventId: 'e1' }], 'workflow')
  return {
    frame,
    awaited,
    events: () => controller.book().interactions['i1']!.events,
    item: () => frame.items(ENV)[0]!
  }
}

describe('Noch einmal freigeben', () => {
  it('meldet dem Fenster, sobald ein Lauf auf eine neue Antwort wartet, und wenn nicht mehr', async () => {
    const { frame, awaited, item } = await answered()
    const heard = vi.fn()
    frame.onChange(heard)
    expect(item().releaseAgain).toBe('e1')
    awaited.report(ENV, [], 'workflow')
    expect(item()).not.toHaveProperty('releaseAgain')
    expect(heard).toHaveBeenCalledWith(ENV)
  })

  it('sendet dieselbe Antwort als Korrektur, bei einem Doppelklick einmal', async () => {
    const { frame, events } = await answered()
    expect(frame.releaseAgain(window, I1, input)).toMatchObject({ state: 'answered' })
    expect(frame.releaseAgain(window, I1, input)).toMatchObject({ state: 'answered' })
    expect(events()).toMatchObject([
      { kind: 'answer' },
      { kind: 'correction', supersedes: 'e1', payload: { answer: { q: 'yes' } } }
    ])
    // Eine andere Bestätigung derselben Anzeige ersetzt nichts mehr.
    expect(frame.releaseAgain(window, I1, { ...input, eventId: eid('e3') })).toMatchObject({ reason: 'conflict' })
    // Eine bekannte Kennung mit anderem Bezug ist keine Wiederholung.
    expect(frame.releaseAgain(window, I1, { ...input, eventId: eid('e1') })).toMatchObject({ reason: 'conflict' })
    expect(events()).toHaveLength(2)
  })

  it('die Seite im Rahmen löst es mit keiner Nachricht aus und schlägt es nicht vor', async () => {
    const { frame, events, item } = await answered()
    frame.propose('g1', { kind: 'selection', questionId: 'q', optionIds: ['yes'] })
    frame.propose('g1', { kind: 'request', action: 'release-again', data: { supersedes: 'e1' } })
    expect(events()).toHaveLength(1)
    // Eine Folgeaktion der Seite bleibt eine Rückfrage an die Session, auch bestätigt: keine Antwort.
    const confirm = { version: 1, eventId: eid('e4'), action: 'release-again', data: { supersedes: 'e1' } }
    frame.confirmRequest(window, I1, confirm)
    expect(events().map(({ kind }) => kind)).toEqual(['answer', 'request'])
    expect(item().releaseAgain).toBe('e1')
  })

  it('nur das Fenster, das die Frage zeigt, und nur für die gezeigte Fassung', async () => {
    const { frame, events } = await answered()
    expect(frame.releaseAgain(fakePage(2), I1, input)).toMatchObject({ reason: 'unauthorized' })
    expect(frame.releaseAgain(window, I1, { ...input, version: 2 })).toMatchObject({ reason: 'conflict' })
    expect(events()).toHaveLength(1)
  })
})
