/** Zwischen bestätigter Vorschau und POST liest der Adapter zunächst Konto und GitHub-Zeit. */
import { expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { attemptedAt, first, matches, reviewOf, second, setup } from './feedback-service.testutil'
import { fields, issue, post, valueOf } from './feedback.testutil'

async function delayed() {
  const box = setup()
  const { transport, github, service, consent, draft, read } = box
  const user = deferred<number>()
  vi.spyOn(transport, 'create').mockImplementationOnce(async (input, record, signal) => {
    const at = await user.promise
    if (!record(at)) return { reason: 'unavailable' }
    return github.create(input, signal)
  })
  const controller = new AbortController()
  const input = await consent()
  const pending = service.publish(first, input, controller.signal)
  expect(read()).toEqual(draft)
  expect(github.create).not.toHaveBeenCalled()
  expect(await service.preview(second, draft)).toEqual({ reason: 'feedback-busy' })
  expect(await service.publish(first, input)).toEqual({ reason: 'expired' })
  return { ...box, user, pending, controller }
}

it.each(['Schließen', 'Abbruch', 'Änderung', 'Sprache'] as const)(
  'verhindert einen verspäteten POST nach %s',
  async (step) => {
    const { service, github, text, draft, read, user, pending, controller } = await delayed()
    if (step === 'Abbruch') controller.abort()
    if (step === 'Schließen') service.forget(first)
    if (step === 'Sprache') text.mockReturnValueOnce({ title: post.title, body: 'Anderer Wortlaut' })
    const edited =
      step === 'Änderung'
        ? valueOf(service.drafts.save({ ref: draft, fields: { ...fields, title: 'Inzwischen geändert' } }))
        : draft
    user.resolve(attemptedAt)
    expect(await pending).toEqual({ reason: step === 'Änderung' ? 'feedback-changed' : 'expired' })
    expect(github.create).not.toHaveBeenCalled()
    expect(read()).toEqual(edited)
  }
)

it('ordnet einen zwischenzeitlich gelöschten Beleg auch nach verspäteter Kontoprüfung nicht von selbst zu', async () => {
  const { service, consent, github, draft, user, pending, start } = await delayed()
  const other = valueOf(service.drafts.save({ fields }))
  const sent = valueOf(await service.publish(second, await consent(second, other))).draft
  expect(sent.status.kind).toBe('published')
  expect(service.drafts.remove(sent)).toEqual({ value: true })
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  user.resolve(attemptedAt)
  expect(await pending).toEqual({ reason: 'unclear' })
  const next = start()
  const attempt = valueOf(next.drafts.read(draft.id))
  expect(attempt.status).toEqual({ kind: 'unclear', post, attemptedAt })
  github.find.mockResolvedValueOnce(matches(issue))
  expect(await next.reconcile(second, attempt)).toEqual({ value: { draft: attempt, review: reviewOf() } })
  expect(next.drafts.read(draft.id)).toEqual({ value: attempt })
  expect(github.create).toHaveBeenCalledTimes(2)
})

it('lässt nur die erste gültige Zeit des Adapters zum POST zu', async () => {
  const { service, consent, draft, start, transport, github } = setup()
  const recorded = vi.fn()
  vi.spyOn(transport, 'create').mockImplementationOnce(async (input, record, signal) => {
    recorded(record(attemptedAt))
    recorded(record(attemptedAt + 1000))
    expect(valueOf(start().drafts.read(draft.id)).status).toEqual({ kind: 'unclear', post, attemptedAt })
    return github.create(input, signal)
  })
  const result = valueOf(await service.publish(first, await consent()))
  expect(recorded.mock.calls).toEqual([[true], [false]])
  expect(result.draft.status.kind).toBe('published')
  expect(github.create).toHaveBeenCalledOnce()
})

it('verlangt eine brauchbare Zeit für einen neuen Versand und bewahrt bei fehlendem Konto den Entwurf', async () => {
  const { service, draft, read, github, consent, transport } = setup()
  const send = vi.spyOn(transport, 'create')
  for (const timestamp of [NaN, -1000, 0, attemptedAt + 1, 8_640_000_000_001_000]) {
    const tried = vi.fn()
    send.mockImplementationOnce(async (_post, record) => {
      tried(record(timestamp))
      return { reason: 'unavailable' }
    })
    expect(await service.publish(first, await consent())).toEqual({ reason: 'feedback-send-clock' })
    expect(tried).toHaveBeenCalledExactlyOnceWith(false)
    expect(read()).toEqual(draft)
  }
  send.mockResolvedValueOnce({ reason: 'account-changed' })
  expect(await service.publish(first, await consent())).toEqual({ reason: 'account-changed' })
  expect(github.create).not.toHaveBeenCalled()
  expect(read()).toEqual(draft)
})

it('verwirft eine bereits abgebrochene Vorschau, ohne dabei die neue Zustimmung zu verlieren', async () => {
  const { service, github, consent, draft } = setup()
  const input = await consent()
  expect(await service.preview(first, draft, AbortSignal.abort())).toEqual({ reason: 'expired' })
  expect(valueOf(await service.publish(first, input)).draft.status.kind).toBe('published')
  expect(github.account).toHaveBeenCalledOnce()
  expect(github.create).toHaveBeenCalledOnce()
})

it('bewahrt ältere mehrzeilige Titel und lässt keinen Umbruch in eine neue Vorschau', async () => {
  const { service, github, draft } = setup()
  let row = draft
  for (const separator of ['\r', '\n', '\r\n', '\v', '\f', '\u0085', '\u2028', '\u2029']) {
    const title = 'A' + separator + 'B'
    row = valueOf(service.drafts.save({ ref: row, fields: { ...fields, title } }))
    expect(await service.preview(first, row)).toEqual({ reason: 'feedback-title' })
    expect(valueOf(service.drafts.read(row.id)).fields.title).toBe(title)
  }
  expect(github.account).not.toHaveBeenCalled()
  expect(github.create).not.toHaveBeenCalled()
})
