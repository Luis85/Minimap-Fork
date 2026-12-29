/** Ein neues Fenster mit vollständigem Feedback-Vertrag und steuerbaren Antworten (release/08). */
import { createPinia } from 'pinia'
import { expect } from 'vitest'
import { useFeedbackStore } from '@src/renderer/src/stores/feedback'
import { contract } from '@src/shared/contract'
import type { FeedbackDraft } from '@src/shared/feedback'
import { feedbackExamples } from '@tests/support/feedback-examples'
import { useFakeApi } from '@tests/unit/api-module'
import { createFakeApi } from '@tests/unit/fake-api'

export const draft: FeedbackDraft = {
  ...feedbackExamples['feedback.preview'],
  fields: {
    title: 'Leere Liste',
    description: 'Öffnen mit „@name“\nZweite Zeile',
    steps: '',
    kind: 'problem',
    includeVersion: false,
    includeSystem: false
  },
  updatedAt: 123,
  status: { kind: 'draft' }
}

const post = {
  title: draft.fields.title,
  body: '## Problem\n\n' + draft.fields.description,
  author: { id: 8, login: 'lea' }
}
export const preview = { token: feedbackExamples['feedback.publish'].token, post }
export const issue = { number: 42, url: 'https://github.com/MichaelKayos/Minimap/issues/42' }
export const unclear: FeedbackDraft = { ...draft, revision: 2, status: { kind: 'unclear', post } }
export const published: FeedbackDraft = { ...draft, revision: 3, status: { kind: 'published', post, issue } }

export async function openFeedback(row?: FeedbackDraft) {
  const api = useFakeApi(createFakeApi())
  const store = useFeedbackStore(createPinia())
  const drafts = row
    ? [
        {
          id: row.id,
          revision: row.revision,
          title: row.fields.title,
          updatedAt: row.updatedAt,
          state: row.status.kind
        }
      ]
    : []
  let registration = 0
  api.answer(contract.feedback.open, () => ({ value: { registration: ++registration, version: '1.2.3', drafts } }))
  api.answer(contract.feedback.close, () => true)
  api.answer(contract.feedback.preview, () => ({ ok: true, value: preview }))
  api.answer(contract.clipboard.writeText, () => ({ ok: true }))
  await store.open()
  if (row) {
    api.answer(contract.feedback.read, () => ({ value: row }))
    expect(await store.select(row.id)).toBe(true)
  }
  return { api, store }
}
