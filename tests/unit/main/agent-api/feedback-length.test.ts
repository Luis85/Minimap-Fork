/** Die gesamte sichtbare Nachricht muss auch nach dem Nachlesen noch in ein Issue passen (release/08). */
import { expect, it } from 'vitest'
import { refOf } from '@src/shared/feedback'
import { feedbackText } from '@src/shared/feedback-text'
import { messagesFor } from '@src/shared/i18n'
import { deferred } from '@tests/support/deferred'
import { first, setup } from './feedback-service.testutil'
import { author, fields, valueOf } from './feedback.testutil'

function beforeChange() {
  const { service, github, text, ref, read } = setup()
  const idea = {
    ...fields,
    kind: 'idea' as const,
    title: 'ä'.repeat(256),
    description: 'x'.repeat(65_502),
    includeVersion: false,
    includeSystem: true
  }
  const draft = valueOf(service.drafts.save({ ref, fields: idea }))
  const wording = (language: 'de' | 'en') => feedbackText(idea, '1.2.3', 'linux', messagesFor(language).feedback)
  const de = wording('de')
  const en = wording('en')
  expect(de.body).toHaveLength(65_536)
  expect(en.body).toHaveLength(65_538)
  text.mockReturnValue(de)
  return { service, github, text, read, draft, ref: refOf(draft), de, en }
}

it('prüft den neu zusammengesetzten Text nach einem Sprachwechsel während der Kontoabfrage', async () => {
  const { service, github, text, ref, en, draft, read } = beforeChange()
  const pending = deferred<{ value: typeof author }>()
  github.account.mockReturnValueOnce(pending.promise)
  const checking = service.preview(first, ref)
  expect(github.account).toHaveBeenCalledOnce()
  text.mockReturnValue(en)
  pending.resolve({ value: author })
  const reply = await checking
  expect('reason' in reply && reply.reason).toBe('feedback-too-long')
  expect(read()).toEqual(draft)
  expect(github.create).not.toHaveBeenCalled()
})

it('lässt die Grenzlänge nach einer abgelehnten neuen Vorschau erst mit neuer Zustimmung hinaus', async () => {
  const { service, github, text, ref, de, en, draft, read } = beforeChange()
  const shown = valueOf(await service.preview(first, ref))
  expect(shown.post).toEqual({ author, ...de })
  text.mockReturnValue(en)
  const blocked = await service.preview(first, ref)
  expect('reason' in blocked && blocked.reason).toBe('feedback-too-long')
  expect(github.account).toHaveBeenCalledOnce()
  text.mockReturnValue(de)
  expect(await service.publish(first, { ...ref, token: shown.token })).toEqual({ reason: 'expired' })
  expect(read()).toEqual(draft)
  const { token } = valueOf(await service.preview(first, ref))
  const result = valueOf(await service.publish(first, { ...ref, token }))
  expect(result.draft.status.kind).toBe('published')
  expect(github.create).toHaveBeenCalledExactlyOnceWith({ author, ...de }, undefined)
})

it('lässt nach einer zu lang gewordenen Vorschau den lokalen Entwurf unangetastet', async () => {
  const { service, github, text, ref, en, draft, read } = beforeChange()
  const { token } = valueOf(await service.preview(first, ref))
  text.mockReturnValue(en)
  expect(await service.publish(first, { ...ref, token })).toEqual({ reason: 'feedback-too-long' })
  expect(read()).toEqual(draft)
  expect(github.create).not.toHaveBeenCalled()
})

it('lässt ältere überlange Titel im Profil lesbar, aber fragt kein Konto zu ihnen ab', async () => {
  const { service, github, ref, read } = setup()
  const title = 'a'.repeat(255) + '🙂'
  const saved = valueOf(service.drafts.save({ ref, fields: { ...fields, title } }))
  const reply = await service.preview(first, refOf(saved))
  expect('reason' in reply && reply.reason).toBe('feedback-too-long')
  expect(read().fields.title).toBe(title)
  expect(github.account).not.toHaveBeenCalled()
})
