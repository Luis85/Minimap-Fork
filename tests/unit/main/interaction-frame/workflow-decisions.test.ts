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

  it('merkt je Umgebung den ganzen Stand, worauf Läufe warten, und meldet nur Änderungen', () => {
    const own = createAwaitedAnswers(createStateSource())
    const decisions = createWorkflowDecisions({ interactionsOf: () => [], awaited: own })
    const heard = vi.fn()
    const stop = own.onChange(heard)
    const answers = [{ interactionId: 'i7', eventId: 'e1' }]
    decisions.awaited(ENV, answers)
    decisions.awaited(ENV, [...answers])
    expect(own.of(ENV)).toEqual(answers)
    expect(own.of('/anderes')).toEqual([])
    decisions.awaited(ENV, [])
    expect(own.of(ENV)).toEqual([])
    stop.dispose()
    decisions.awaited(ENV, answers)
    expect(heard.mock.calls).toEqual([[ENV], [ENV]])
  })
})
