/** Die Feedback-Operationen mit ihren echten Handlern für Startseite und Projekt (release/08). */
import * as v from 'valibot'
import { expect } from 'vitest'
import { createAgentApiGate, type ContributedOperations, type Devices } from '@src/main/agent-api'
import { feedbackHandlers } from '@src/main/agent-api/feedback/handlers'
import type { Owner } from '@src/shared/agent-api/caller'
import { feedbackOperations, feedbackPreview } from '@src/shared/agent-api/operations/give-feedback'
import { owner, U } from '@tests/support/agent-api-example'
import { register } from '../access-register.testutil'
import { first, second, setup } from '../feedback-service.testutil'
import { post, valueOf } from '../feedback.testutil'

export const home = { kind: 'owner', window: first } as const
export const project = { ...owner, window: second }
export const operations = feedbackOperations

export function atGate(extras: { contributed?: ContributedOperations; devices?: Devices } = {}) {
  const box = setup()
  const handlers = feedbackHandlers({ feedback: box.service })
  const access = register()
  const gate = createAgentApiGate({
    operations,
    handlers,
    access,
    isOpen: (environment) => environment === U,
    ...extras
  })
  const ask = (caller: Owner, operation: (typeof operations)[number]['id'], input: unknown) =>
    gate.forWindow.answer({ caller, operation, input })
  const consent = async (window: Owner) => {
    const preview = v.parse(feedbackPreview.output, valueOf(await ask(window, 'feedback.preview', box.ref)))
    expect(preview.post).toEqual(post)
    expect(box.github.create).not.toHaveBeenCalled()
    return { ...box.ref, token: preview.token }
  }
  return { ...box, handlers, access, gate, ask, consent }
}
