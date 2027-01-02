/** Ein gekoppeltes Gerät beantwortet die Frage eines Agenten (remote-control/431). */
import * as v from 'valibot'
import { remoteQuestion, type ANSWER_REFUSALS } from '../../remote/question'
import { deviceInputs } from '../device-inputs'
import { defineOperation, type OwnReasonClass } from '../define-operation'

export const remoteAnswerQuestion = defineOperation({
  id: 'remote.answer-question',
  useCase: 'remote-answer-question',
  callers: 'device',
  needsApp: true,
  access: 'control',
  effect: 'write',
  input: deviceInputs['remote.answer-question'],
  output: v.strictObject({ taken: v.boolean(), question: remoteQuestion }),
  reasons: { gone: 'absent', invalid: 'other', failed: 'other', uncertain: 'other' } satisfies Record<
    (typeof ANSWER_REFUSALS)[number],
    OwnReasonClass
  >,
  description:
    'The user answers or declines, on a paired device, a question that an agent asked in a view. taken is false when the question has a newer version or another answer came first; "question" then shows what counts. An answer never approves a tool.'
})
