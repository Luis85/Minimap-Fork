// „Noch einmal freigeben“ schickt dieselbe Antwort als Korrektur, auch eigenen Text: Er gibt einen Ticketlauf des Autopiloten
// frei (workflow-board/96). Den Weg vom Fenster prüfen tests/unit/main/app/{autopilot,workflow}-release-again.test.ts.
import { expect, it } from 'vitest'
import { interactionEventIdSchema } from '@src/shared/interactions/ids'
import { answerToRepeat, releaseAgainSubmission } from '@src/shared/interactions/release-again'
import { submitResponse } from '@src/shared/interactions/responses'
import * as v from 'valibot'
import { ok, opened, T0 } from './interactions.testutil'

const id = (text: string) => v.parse(interactionEventIdSchema, text)
const awaited = [{ interactionId: 'i7', eventId: 'e2' }]

it('eigener Text als jüngstes Ergebnis geht als Korrektur mit demselben Text noch einmal hinaus', () => {
  const answer = { eventId: 'e1', version: 1, kind: 'answer', payload: { optionId: 'pilot' } }
  const custom = { eventId: 'e2', version: 1, kind: 'custom_answer', payload: { text: 'Ja, aber klein' } }
  const answered = ok(submitResponse(opened(), answer, T0)).interaction
  const interaction = ok(submitResponse(answered, custom, T0)).interaction
  expect(answerToRepeat(interaction, awaited, T0)?.eventId).toBe('e2')
  const again = { version: 1, eventId: id('e3'), supersedes: id('e2') }
  const sent = releaseAgainSubmission(interaction, again, awaited, T0)
  expect(sent).toEqual({
    submission: { ...again, kind: 'correction', payload: { text: 'Ja, aber klein' } }
  })
  expect(ok(submitResponse(interaction, 'submission' in sent ? sent.submission : {}, T0)).event.kind).toBe('correction')
})
