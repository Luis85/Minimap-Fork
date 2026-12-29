/** Eine späte Antwort und eine menschliche Zuordnung dürfen niemals denselben Link zweimal belegen. */
import { expect, it } from 'vitest'
import { createFeedbackDrafts } from '@src/main/agent-api/feedback-drafts'
import { refOf } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { attemptedAt, checkedAt, first, second, setup } from './feedback-service.testutil'
import { fields, issue, post, valueOf } from './feedback.testutil'

const own = { ...issue, own: true }
const other = { number: 41, url: 'https://github.com/MichaelKayos/Minimap/issues/41', own: true }

async function start() {
  const box = setup()
  box.github.create.mockResolvedValueOnce({ reason: 'unclear' })
  expect(await box.service.publish(first, await box.consent())).toEqual({ reason: 'unclear' })
  return { ...box, attempt: box.read() }
}

it('verhindert eine zweite Zuordnung während eines anderen POSTs mit ausstehender Antwort', async () => {
  const { service, consent, github, start: restart, attempt } = await start()
  const next = valueOf(service.drafts.save({ fields }))
  const reply = deferred<{ value: typeof issue }>()
  github.create.mockReturnValueOnce(reply.promise)
  const sent = service.publish(second, await consent(second, next))
  github.find.mockResolvedValue({ value: issue, checkedAt })
  const { review } = valueOf(await service.reconcile(first, attempt))
  expect(review?.candidates).toEqual([own])
  const decision = { kind: 'mine' as const, token: review!.token, number: 42 }
  const result = await service.reconcile(first, { ...refOf(attempt), decision })
  reply.resolve({ value: issue })
  const successful = valueOf(await sent).draft
  expect(successful.status).toEqual({ kind: 'published', post, issue })
  const opened = restart()
  expect(opened.drafts.read(next.id)).toEqual({ value: successful })
  expect(opened.drafts.read(attempt.id)).toEqual({ value: attempt })
  expect(result).toEqual({ reason: 'feedback-busy' })
  const shown = valueOf(await opened.reconcile(first, attempt))
  expect(
    await opened.reconcile(first, { ...refOf(attempt), decision: { ...decision, token: shown.review!.token } })
  ).toEqual({ reason: 'ambiguous' })
  expect(github.create).toHaveBeenCalledTimes(2)
})

it('lässt auch keine automatische Zuordnung während eines POSTs mit später bearbeitetem Text zu', async () => {
  const { service, github, consent, attempt, read } = await start()
  const next = valueOf(service.drafts.save({ fields: { ...fields, title: 'Ursprünglicher Titel' } }))
  const reply = deferred<{ value: typeof issue }>()
  const search = deferred<{ value: typeof issue; checkedAt: number }>()
  github.find.mockReturnValueOnce(search.promise)
  const pending = service.reconcile(first, attempt)
  github.create.mockReturnValueOnce(reply.promise)
  const sent = service.publish(second, await consent(second, next))
  search.resolve({ value: issue, checkedAt })
  const result = await pending
  reply.resolve({ value: issue })
  expect(valueOf(await sent).draft.status.kind).toBe('published')
  expect(read()).toEqual(attempt)
  expect(result).toEqual({ reason: 'feedback-busy' })
})

it.each(['offen', 'gelöscht'] as const)(
  'ordnet einen umbenannten Treffer bei einem weiteren Versuch erst nach Bestätigung zu (%s)',
  async (state) => {
    const { service, consent, github, start: restart, attempt } = await start()
    const next = valueOf(service.drafts.save({ fields: { ...fields, title: 'Neuer Titel' } }))
    github.create.mockResolvedValueOnce({ reason: 'unclear' })
    expect(await service.publish(second, await consent(second, next))).toEqual({ reason: 'unclear' })
    const changed = valueOf(service.drafts.read(next.id))
    if (state === 'gelöscht') expect(service.drafts.remove(attempt)).toEqual({ value: true })

    // Nur der erste POST kam an. Dessen Titel entspricht nach der Bearbeitung jetzt dem zweiten.
    const opened = restart()
    github.find.mockResolvedValue({ value: issue, checkedAt })
    const { draft, review } = valueOf(await opened.reconcile(second, changed))
    expect(draft).toEqual(changed)
    expect(review?.candidates).toEqual([own])
    expect(opened.drafts.read(next.id)).toEqual({ value: changed })
    expect(await opened.preview(second, changed)).toEqual({ reason: 'feedback-locked' })
    if (state === 'offen') expect(opened.drafts.read(attempt.id)).toEqual({ value: attempt })
    const decision = { kind: 'none' as const, token: review!.token }
    const ready = valueOf(await opened.reconcile(second, { ...refOf(changed), decision })).draft
    expect(ready.status).toEqual({ kind: 'draft' })
    expect(github.create).toHaveBeenCalledTimes(2)
    expect(github.find).toHaveBeenCalledTimes(2)
  }
)

it('vergleicht auch beim atomaren Ersetzen jeden anderen Beleg im Profil', () => {
  const { store, draft } = setup()
  const drafts = createFeedbackDrafts(store, new Set())
  const attempt = (row: typeof draft) => valueOf(drafts.transition(row, { kind: 'unclear', post, attemptedAt }))
  const a = attempt(draft)
  const b = attempt(valueOf(drafts.save({ fields })))
  const receipt = { kind: 'published' as const, issue }
  const confirmed = valueOf(drafts.transition(a, receipt))
  expect(drafts.transition(b, receipt)).toEqual({ reason: 'feedback-locked' })
  expect(store.read()).toEqual({ value: { drafts: [confirmed, b] } })
})

it('verwirft die alte Entscheidung, wenn bei mehreren Treffern einer nun wortgleich ist', async () => {
  const { service, github, attempt, read } = await start()
  const hit = { reason: 'ambiguous' as const, candidates: [own, other], checkedAt }
  const firstList = { ...hit, fingerprint: 'a'.repeat(64) }
  const changed = { ...hit, fingerprint: 'b'.repeat(64) }
  github.find.mockResolvedValueOnce(firstList).mockResolvedValueOnce(changed)
  const { review } = valueOf(await service.reconcile(first, attempt))
  const decision = { kind: 'none' as const, token: review!.token }
  const result = await service.reconcile(first, { ...refOf(attempt), decision })
  expect(result).toEqual({ reason: 'feedback-changed' })
  expect(read()).toEqual(attempt)
  expect(github.find).toHaveBeenCalledTimes(2)
  expect(github.create).toHaveBeenCalledOnce()
})
