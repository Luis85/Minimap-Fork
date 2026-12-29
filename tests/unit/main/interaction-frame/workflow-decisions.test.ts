// Der Port der Interaktionsseiten für Workflows (agent-driven-interactions/22): liest nur die Entscheidungen der
// eigenen Umgebung, über die abgelaufenen Stände, und beschreibt nichts.
import { describe, expect, it, vi } from 'vitest'
import { createAwaitedAnswers, createWorkflowDecisions } from '@src/main/interaction-frame'
import { createStateSource } from '@src/main/page/state-source'
import { absolutePath } from '@src/shared/brands'
import type { Interaction } from '@src/shared/interactions/interaction'
import { submitResponse } from '@src/shared/interactions/responses'
import { choiceArgs, ok, opened, owner, T0 } from '../../shared/interactions/interactions.testutil'

const ENV = absolutePath('/projekt')
const awaited = createAwaitedAnswers(createStateSource())
const release = { field: 'optionId', values: ['pilot'] }
const inEnv = (interaction: Interaction, environmentId: string = ENV): Interaction => ({
  ...interaction,
  owner: { ...owner, environmentId }
})
const approved = () =>
  ok(submitResponse(opened(), { eventId: 'e1', version: 1, kind: 'answer', payload: { optionId: 'pilot' } }, T0))
    .interaction

describe('Entscheidungen für Workflows', () => {
  it('meldet die Freigabe einer Entscheidung der Umgebung', async () => {
    const interactionsOf = vi.fn(() => [inEnv(approved())])
    const decisions = createWorkflowDecisions({ interactionsOf, now: () => T0, awaited })
    expect(await decisions.verdict(ENV, 'i7', release)).toEqual({ kind: 'released', eventId: 'e1', version: 1 })
    expect(interactionsOf).toHaveBeenCalledWith(ENV)
  })

  it('kennt keine Entscheidung einer anderen Umgebung und keine unbekannte ID', async () => {
    const decisions = createWorkflowDecisions({
      interactionsOf: () => [inEnv(approved(), '/anderes')],
      now: () => T0,
      awaited
    })
    expect(await decisions.verdict(ENV, 'i7', release)).toEqual({ kind: 'open', cause: 'missing' })
    expect(await decisions.verdict(ENV, 'i8', release)).toEqual({ kind: 'open', cause: 'missing' })
  })

  it('liest das Ablaufdatum mit der Uhr des Ports', async () => {
    const due = inEnv(opened({ ...choiceArgs, expiresAt: new Date(T0 + 5).toISOString() }))
    const decisions = createWorkflowDecisions({ interactionsOf: () => [due], now: () => T0 + 5, awaited })
    expect(await decisions.verdict(ENV, 'i7', release)).toEqual({ kind: 'refused', cause: 'expired' })
  })

  it('sagt zu einer Freigabe, ob die Frist um ist und keine neuere Antwort mehr kommt', async () => {
    const due = { ...inEnv(approved()), expiresAt: T0 + 5 }
    const at = (now: number) => createWorkflowDecisions({ interactionsOf: () => [due], now: () => now, awaited })
    const released = { kind: 'released', eventId: 'e1', version: 1 }
    expect(await at(T0 + 4).verdict(ENV, 'i7', release)).toEqual(released)
    expect(await at(T0 + 5).verdict(ENV, 'i7', release)).toEqual({ ...released, expired: true })
  })

  it('nennt, wann die Antwort gespeichert wurde, wenn der Speicher es weiß', async () => {
    const answeredAt = vi.fn(() => T0 + 1)
    const decisions = createWorkflowDecisions({ interactionsOf: () => [inEnv(approved())], answeredAt, awaited })
    expect(await decisions.verdict(ENV, 'i7', release)).toMatchObject({ kind: 'released', at: T0 + 1 })
    expect(answeredAt).toHaveBeenCalledWith(expect.objectContaining({ id: 'i7' }), 'e1')
  })

  it('sagt, ob der lesbare Speicher die Frage vergaß; ungelesen heißt nur „nicht zu finden“', async () => {
    const isGone = vi.fn((_environment: string, id: string) => id === 'i7')
    const decisions = createWorkflowDecisions({ interactionsOf: () => [], isGone, awaited })
    expect(await decisions.verdict(ENV, 'i7', release)).toEqual({ kind: 'open', cause: 'gone' })
    expect(await decisions.verdict(ENV, 'i8', release)).toEqual({ kind: 'open', cause: 'missing' })
    expect(isGone).toHaveBeenCalledWith(ENV, 'i7')
  })

  it('merkt je Umgebung den ganzen Stand, worauf Läufe warten, und meldet nur Änderungen', () => {
    const own = createAwaitedAnswers(createStateSource())
    const decisions = createWorkflowDecisions({ interactionsOf: () => [], awaited: own })
    const heard = vi.fn()
    const stop = own.onChange(heard)
    const answers = [{ interactionId: 'i7', eventId: 'e1' }]
    decisions.awaited(ENV, answers, 'workflow')
    decisions.awaited(ENV, [...answers], 'workflow')
    expect(own.of(ENV)).toEqual(answers)
    expect(own.of('/anderes')).toEqual([])
    decisions.awaited(ENV, [], 'workflow')
    expect(own.of(ENV)).toEqual([])
    stop.dispose()
    decisions.awaited(ENV, answers, 'workflow')
    expect(heard.mock.calls).toEqual([[ENV], [ENV]])
  })

  it('hält Workflows und Autopilot auseinander: Der Stand des einen löscht nicht den des anderen', () => {
    const own = createAwaitedAnswers(createStateSource())
    const decisions = createWorkflowDecisions({ interactionsOf: () => [], awaited: own })
    const [step, ticket] = ['e1', 'e2'].map((eventId) => ({ interactionId: 'i7', eventId }))
    decisions.awaited(ENV, [step!], 'workflow')
    decisions.awaited(ENV, [ticket!], 'autopilot')
    expect(own.of(ENV)).toEqual([step, ticket])
    decisions.awaited(ENV, [], 'workflow')
    expect(own.of(ENV)).toEqual([ticket])
  })

  it('geht die Uhr nach der Frist zurück, bleibt eine verfallene Freigabe verfallen; eine neue Antwort zählt', async () => {
    let now = T0 + 5
    let found: Interaction = { ...inEnv(approved()), expiresAt: T0 + 5 }
    const decisions = createWorkflowDecisions({ interactionsOf: () => [found], now: () => now, awaited })
    const lapsed = { kind: 'released', eventId: 'e1', version: 1, expired: true }
    expect(await decisions.verdict(ENV, 'i7', release)).toEqual(lapsed)
    now = T0
    expect(await decisions.verdict(ENV, 'i7', release)).toEqual(lapsed)
    const payload = { answer: { optionId: 'pilot' } }
    const correction = { eventId: 'e2', version: 1, kind: 'correction', supersedes: 'e1', payload }
    found = ok(submitResponse(found, correction, now)).interaction
    expect(await decisions.verdict(ENV, 'i7', release)).toEqual({ kind: 'released', eventId: 'e2', version: 1 })
  })
})
