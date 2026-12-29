/**
 * Ersatz für den Port `WorkflowDecisions` (agent-driven-interactions/22): eine Entscheidung im Speicher statt der
 * Interaktionsseiten, ohne Session, Gast oder Hintergrundauftrag. Die Übergänge kommen aus denselben reinen
 * Funktionen wie im Controller (`submitResponse`, `expireIfDue`, `closeInteraction`, `handOver`), das Urteil aus
 * dem echten Adapter `createWorkflowDecisions`.
 *
 * Steuerung: `answer(optionId)`, `correct(optionId)` (ersetzt das jüngste Ergebnis), `custom(text)`, `decline()`, `close()`, `handOver()`,
 * `revise()` (neue Fassung, wieder offen), `expire()` (die Uhr springt
 * auf das Ablaufdatum), `forget()` (der lesbare Speicher kennt die Frage nicht mehr), `turnBack()` (sie geht zurück), `readable = false`: Der Speicher der Fragen ist gerade nicht zu lesen; `calls` zählt die Abfragen.
 */
import * as v from 'valibot'
import { createAwaitedAnswers, createWorkflowDecisions } from '@src/main/interaction-frame'
import { createStateSource } from '@src/main/page/state-source'
import type { WorkflowDecisions } from '@src/main/ports/workflow-decisions'
import { handOver } from '@src/shared/interactions/handover'
import { interactionEventIdSchema, interactionIdSchema } from '@src/shared/interactions/ids'
import {
  closeInteraction,
  expireIfDue,
  openInteraction,
  readCreateRequest,
  reviseInteraction,
  type Interaction
} from '@src/shared/interactions/interaction'
import type { AwaitedAnswer } from '@src/shared/interactions/release-again'
import { submitResponse } from '@src/shared/interactions/responses'
import { sid } from './session-id'

export interface FakeDecisions {
  port: WorkflowDecisions
  calls: number
  /** Ob der Speicher der Fragen und der Zeiten gerade zu lesen ist. */
  readable: boolean
  /** Worauf Läufe zuletzt warteten, wie sie es dem Port meldeten. */
  awaited(): readonly AwaitedAnswer[]
  answer(optionId: string): void
  correct(optionId: string): void
  custom(text: string): void
  decline(): void
  close(): void
  handOver(): void
  revise(): void
  expire(): void
  /** Der lesbare Speicher kennt die Frage nicht mehr, wie nach `RETENTION_MS`. */
  forget(): void
  /** Die Uhr geht vor das Ablaufdatum zurück. */
  turnBack(): void
  current(): Interaction
}

const T0 = Date.parse('2026-12-20T10:00:00Z')

/** `answeredAt`: Wann eine Antwort gespeichert wird, nach der Uhr der Läufe; ohne weiß der Port es nicht. */
export function createFakeDecisions(environmentId: string, id = 'release-1', answeredAt?: () => number): FakeDecisions {
  const times = new Map<string, number>()
  const awaited = createAwaitedAnswers(createStateSource())
  let clock = T0
  let events = 0
  let forgotten = false
  const request = readCreateRequest({
    requestKey: 'k-' + id,
    content: {
      type: 'choice',
      question: 'Freigeben?',
      options: [
        { id: 'yes', label: 'Freigeben' },
        { id: 'no', label: 'Nicht freigeben' }
      ]
    },
    expiresAt: new Date(T0 + 60_000).toISOString()
  })
  if ('reason' in request) throw new Error('Ungültige Testdaten: ' + request.reason)
  const owner = { environmentId, principal: 'claude:run-1', sessionId: sid('session-a') }
  let interaction = openInteraction(v.parse(interactionIdSchema, id), owner, request)
  const eventId = () => v.parse(interactionEventIdSchema, 'e' + String(++events))
  function submit(kind: string, payload: Record<string, unknown>, supersedes?: string) {
    const raw = { eventId: eventId(), version: interaction.version, kind, payload, ...(supersedes && { supersedes }) }
    const result = submitResponse(interaction, raw, clock)
    if ('reason' in result) throw new Error('Antwort abgewiesen: ' + result.reason)
    interaction = result.interaction
    if (answeredAt) times.set(raw.eventId, answeredAt())
  }
  const fake: FakeDecisions = {
    port: {
      verdict: async (...args) => {
        fake.calls++
        return decisions.verdict(...args)
      },
      awaited: (...args) => decisions.awaited(...args)
    },
    awaited: () => awaited.of(environmentId),
    calls: 0,
    readable: true,
    answer: (optionId) => submit('answer', { optionId }),
    correct(optionId) {
      const last = interaction.events.findLast((event) =>
        ['answer', 'correction', 'custom_answer'].includes(event.kind)
      )
      if (!last) throw new Error('Kein Ergebnis zum Korrigieren')
      submit('correction', { answer: { optionId } }, last.eventId)
    },
    custom: (text) => submit('custom_answer', { text }),
    decline: () => submit('declined', {}),
    close() {
      const closed = closeInteraction(interaction, { revision: interaction.revision, reason: 'cancelled' }, eventId())
      if ('reason' in closed) throw new Error('Schließen abgewiesen: ' + closed.reason)
      interaction = closed.interaction
    },
    handOver() {
      const handed = handOver(interaction, { principal: 'agent:pruefer', sessionId: sid('session-c') }, true)
      if ('reason' in handed) throw new Error('Übergabe abgewiesen: ' + handed.reason)
      interaction = handed
    },
    revise() {
      const { version: baseVersion, content } = interaction
      const revised = reviseInteraction(interaction, { baseVersion, content }, clock)
      if ('reason' in revised) throw new Error('Neue Fassung abgewiesen: ' + revised.reason)
      interaction = revised
    },
    expire() {
      clock = T0 + 60_000
      interaction = expireIfDue(interaction, clock, eventId())?.interaction ?? interaction
    },
    forget: () => void (forgotten = true),
    turnBack() {
      clock = T0
    },
    current: () => interaction
  }
  const decisions = createWorkflowDecisions({
    interactionsOf: () => (fake.readable && !forgotten ? [interaction] : []),
    answeredAt: (_interaction, eventId) => times.get(eventId),
    isGone: () => fake.readable && forgotten,
    awaited,
    now: () => clock
  })
  return fake
}
