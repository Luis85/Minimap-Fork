/** Eindeutigkeit eines Suchtreffers nach dem lokalen Löschen eines konkurrierenden Versuchs (release/08). */
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { refOf, type FeedbackRef } from '@src/shared/feedback'
import { attemptedAt, checkedAt, reviewOf, first, setup } from './feedback-service.testutil'
import { fields, issue, post, valueOf } from './feedback.testutil'

const otherIssue = { number: 43, url: 'https://github.com/MichaelKayos/Minimap/issues/43' }

function attempts() {
  const { service, consent, github, path, start, ref } = setup()
  async function sendWithoutReply(target: FeedbackRef) {
    github.create.mockResolvedValueOnce({ reason: 'unclear' })
    expect(await service.publish(first, await consent(first, target))).toEqual({ reason: 'unclear' })
    return valueOf(service.drafts.read(target.id))
  }
  async function publish() {
    const { draft } = valueOf(await service.publish(first, await consent()))
    expect(draft.status).toEqual({ kind: 'published', post, issue })
    return draft
  }
  function remove(target: FeedbackRef) {
    expect(service.drafts.remove(target)).toEqual({ value: true })
    const saved = readFileSync(path, 'utf8')
    expect(saved).not.toContain(target.id)
    expect(saved).not.toContain(issue.url)
  }
  return { service, github, start, ref, sendWithoutReply, publish, remove }
}

it.each(['veröffentlicht', 'unklar'])(
  'lässt den Treffer für B nach Löschen von A und Neustart mehrdeutig (A war %s)',
  async (state) => {
    const { service, github, start, ref, sendWithoutReply, publish, remove } = attempts()
    const a = state === 'veröffentlicht' ? await publish() : await sendWithoutReply(ref)
    const b = await sendWithoutReply(valueOf(service.drafts.save({ fields })))
    expect(b.status).toEqual({ kind: 'unclear', post, attemptedAt })
    github.find.mockResolvedValue({ value: issue, checkedAt })
    expect(await service.reconcile(first, b)).toEqual({ value: { draft: b, review: reviewOf() } })
    remove(a)
    valueOf(service.drafts.save({ fields: { ...fields, title: 'Neuer Entwurf' } }))

    const next = start()
    expect(next.drafts.read(a.id)).toEqual({ reason: 'feedback-missing' })
    expect(next.drafts.read(b.id)).toEqual({ value: b })
    expect(await next.reconcile(first, b)).toEqual({ value: { draft: b, review: reviewOf() } })
    expect(github.find).toHaveBeenCalledTimes(2)
    expect(github.find).toHaveBeenLastCalledWith(post, attemptedAt, undefined)
    expect(next.drafts.read(b.id)).toEqual({ value: b })
    expect(await next.preview(first, b)).toEqual({ reason: 'feedback-locked' })
    expect(github.create).toHaveBeenCalledTimes(2)
  }
)

it.each([{ title: 'Anderer Titel' }, { description: 'Anderer Text' }])(
  'ordnet einen abweichenden offenen Versuch nach dem Löschen nur nach erneuter Bestätigung zu (%#)',
  async (difference) => {
    const { service, github, start, sendWithoutReply, publish, remove } = attempts()
    const a = await publish()
    const b = await sendWithoutReply(valueOf(service.drafts.save({ fields })))
    const other = await sendWithoutReply(valueOf(service.drafts.save({ fields: { ...fields, ...difference } })))
    remove(a)
    const next = start()
    github.find.mockResolvedValue({ value: otherIssue, checkedAt })
    const { draft, review } = valueOf(await next.reconcile(first, other))
    expect(draft).toEqual(other)
    expect(review).toEqual(reviewOf(otherIssue))
    expect(next.drafts.read(other.id)).toEqual({ value: other })
    const decision = { kind: 'mine' as const, number: otherIssue.number, token: review!.token }
    const done = valueOf(await next.reconcile(first, { ...refOf(other), decision })).draft
    expect(done.status).toMatchObject({ kind: 'published', issue: otherIssue })
    expect(next.drafts.read(b.id)).toEqual({ value: b })
    expect(github.find).toHaveBeenCalledTimes(2)
    expect(github.create).toHaveBeenCalledTimes(3)
  }
)

it('gibt B nach vollständiger Negativsuche frei und ordnet einen neuen Versuch mit demselben Text zu', async () => {
  const { service, github, start, sendWithoutReply, publish, remove } = attempts()
  const a = await publish()
  const b = await sendWithoutReply(valueOf(service.drafts.save({ fields })))
  remove(a)

  github.find.mockResolvedValueOnce({ value: null, checkedAt })
  const ready = valueOf(await service.reconcile(first, b)).draft
  expect(ready.status).toEqual({ kind: 'draft' })
  expect(github.find).toHaveBeenCalledWith(post, attemptedAt, undefined)
  expect(github.create).toHaveBeenCalledTimes(2)
  const retry = await sendWithoutReply(ready)
  github.find.mockResolvedValueOnce({ value: otherIssue, checkedAt })
  const done = valueOf(await start().reconcile(first, retry)).draft
  expect(done.status).toEqual({ kind: 'published', post, issue: otherIssue })
  expect(github.create).toHaveBeenCalledTimes(3)
})
