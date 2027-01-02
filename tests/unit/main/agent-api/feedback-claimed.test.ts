/** Prüfung gespeicherter und noch ungesicherter Belege in mehreren Fenstern (release/08). */
import { expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { choose, first, matches, reviewOf, second, setup } from './feedback-service.testutil'
import { fields, issue, post, valueOf } from './feedback.testutil'

it.each(['vor', 'während'])(
  'ordnet einen %s der Suche erstellten und dann gelöschten Beleg nicht selbst zu',
  async (when) => {
    const { service, github, consent } = setup()
    const send = async () => valueOf(await service.publish(first, await consent())).draft
    const previous = when === 'vor' ? await send() : undefined
    const b = valueOf(service.drafts.save({ fields }))
    github.create.mockResolvedValueOnce({ reason: 'unclear' })
    await service.publish(second, await consent(second, b))
    const attempt = valueOf(service.drafts.read(b.id))
    const waiting = deferred<ReturnType<typeof matches>>()
    github.find.mockReturnValueOnce(waiting.promise)
    const pending = service.reconcile(first, attempt)
    expect(github.find).toHaveBeenCalledOnce()
    const a = previous ?? (await send())
    expect(service.drafts.remove(a)).toEqual({ value: true })
    waiting.resolve(matches(issue))
    expect(await pending).toEqual({ value: { draft: attempt, review: reviewOf() } })
    expect(service.drafts.read(a.id)).toEqual({ reason: 'feedback-missing' })
    expect(service.drafts.read(b.id)).toEqual({ value: attempt })
  }
)

it('prüft vor der Zuordnung den aktuellen Profilbestand und behält bei einem Lesefehler den offenen Versuch', async () => {
  const { service, store, github, consent, read } = setup()
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  await service.publish(first, await consent())
  const attempt = read()
  github.find.mockImplementationOnce(async () => {
    vi.spyOn(store, 'read').mockReturnValueOnce({ reason: 'unavailable' })
    return matches(issue)
  })
  expect(await service.reconcile(first, attempt)).toEqual({ reason: 'feedback-storage' })
  expect(read()).toEqual(attempt)
  valueOf(service.drafts.save({ fields }))
  github.find.mockResolvedValue(matches(issue))
  const choice = valueOf(await service.reconcile(first, attempt))
  expect(choice.draft).toEqual(attempt)
  const done = valueOf(await service.reconcile(first, choose(attempt, choice.review!, issue.number)))
  expect(done.draft.status).toEqual({ kind: 'published', issue, post })
  expect(github.find).toHaveBeenCalledTimes(3)
})

it('ordnet einen bereits belegten Link nach Neustart keinem zweiten Entwurf mit gleichem Text zu', async () => {
  const { service, github, consent, start, read } = setup()
  const published = valueOf(await service.publish(first, await consent())).draft
  const other = valueOf(service.drafts.save({ fields }))
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  expect(await service.publish(second, await consent(second, other))).toEqual({ reason: 'unclear' })
  const again = start()
  const attempt = valueOf(again.drafts.read(other.id))
  github.find.mockResolvedValueOnce(matches(issue))
  const result = valueOf(await again.reconcile(first, attempt))
  expect(result).toEqual({ draft: attempt, review: reviewOf(issue, true) })
  expect(await again.reconcile(first, choose(attempt, result.review!, issue.number))).toEqual({ reason: 'expired' })
  expect(read()).toEqual(published)
  expect(again.drafts.read(other.id)).toEqual({ value: attempt })
  expect(github.create).toHaveBeenCalledTimes(2)
})

it('lässt bei zwei offenen Versuchen und einem einzigen Treffer beide Zuordnungen offen', async () => {
  const { service, github, consent, start, read } = setup()
  const other = valueOf(service.drafts.save({ fields }))
  github.create.mockResolvedValue({ reason: 'unclear' })
  await service.publish(first, await consent())
  await service.publish(second, await consent(second, other))
  const again = start()
  const a = read()
  const b = valueOf(again.drafts.read(other.id))
  const waiting = deferred<ReturnType<typeof matches>>()
  github.find.mockReturnValue(waiting.promise)
  const both = Promise.all([again.reconcile(first, a), again.reconcile(second, b)])
  waiting.resolve(matches(issue))
  expect(await both).toEqual([{ value: { draft: a, review: reviewOf() } }, { value: { draft: b, review: reviewOf() } }])
  expect(read()).toEqual(a)
  expect(again.drafts.read(other.id)).toEqual({ value: b })
  expect(github.create).toHaveBeenCalledTimes(2)
})

it('schützt den noch ungesicherten Link auch vor der Zuordnung zu einem anderen Text', async () => {
  const { service, store, github, consent, read } = setup()
  github.create.mockImplementationOnce(async () => {
    vi.spyOn(store, 'change').mockReturnValueOnce('unavailable')
    return { value: issue }
  })
  const sent = valueOf(await service.publish(first, await consent()))
  expect(sent.unsaved).toEqual({ issue })
  const other = valueOf(service.drafts.save({ fields: { ...fields, title: 'Neuer Titel' } }))
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  await service.publish(second, await consent(second, other))
  const attempt = valueOf(service.drafts.read(other.id))
  github.find.mockResolvedValueOnce(matches(issue))
  expect(await service.reconcile(first, attempt)).toEqual({ value: { draft: attempt, review: reviewOf(issue, true) } })
  expect(valueOf(await service.reconcile(first, read())).draft.status).toEqual({ kind: 'published', issue, post })
  expect(service.drafts.read(other.id)).toEqual({ value: attempt })
})

it('verhindert eine Freigabe durch den leeren Suchbefund eines anderen Fensters bei bekanntem Link', async () => {
  const { service, github, store, consent, read } = setup()
  const input = await consent()
  github.create.mockImplementationOnce(async () => {
    vi.spyOn(store, 'change').mockReturnValueOnce('unavailable')
    return { value: issue }
  })
  const { unsaved } = valueOf(await service.publish(first, input))
  expect(unsaved).toEqual({ issue })
  service.forget(first)
  const { draft } = valueOf(await service.reconcile(first, read()))
  expect(draft.status.kind).toBe('published')
  expect(await service.preview(second, draft)).toEqual({ reason: 'feedback-locked' })
  expect(github.find).not.toHaveBeenCalled()
  expect(github.create).toHaveBeenCalledTimes(1)
})

it.each(['anderes Issue', 'keines'])(
  'verwirft nach bestätigter Wahl auch bei Speicherfehler die alte Entscheidung im zweiten Fenster (%s)',
  async (step) => {
    const { service, consent, github, store, read } = setup()
    github.create.mockResolvedValueOnce({ reason: 'unclear' })
    expect(await service.publish(first, await consent())).toEqual({ reason: 'unclear' })
    const draft = read()
    const other = { number: 43, url: 'https://github.com/MichaelKayos/Minimap/issues/43' }
    github.find.mockResolvedValue(matches(issue, other))
    const a = valueOf(await service.reconcile(first, draft)).review!
    const b = valueOf(await service.reconcile(second, draft)).review!
    vi.spyOn(store, 'change').mockReturnValueOnce('unavailable')
    const confirmed = valueOf(await service.reconcile(first, choose(draft, a, issue.number)))
    expect(confirmed.unsaved).toEqual({ issue })
    service.forget(first)
    github.find.mockResolvedValue({ reason: 'account-changed' })
    const stale = choose(draft, b, step === 'anderes Issue' ? other.number : undefined)
    expect(await service.reconcile(second, stale)).toEqual({ reason: 'expired' })
    expect(service.drafts.read(draft.id)).toEqual({ value: draft, unsaved: { issue } })
    const saved = valueOf(await service.reconcile(second, draft))
    expect(saved.draft.status).toEqual({ kind: 'published', post, issue })
    expect(github.find).toHaveBeenCalledTimes(3)
    expect(github.create).toHaveBeenCalledOnce()
  }
)

it('zeigt den ungesicherten Link auch nach dem Schließen im anderen Fenster und löscht ihn nur nach Bestätigung', async () => {
  const { service, consent, github, store, draft } = setup()
  github.create.mockImplementationOnce(async () => {
    vi.spyOn(store, 'change').mockReturnValueOnce('unavailable')
    return { value: issue }
  })
  const result = valueOf(await service.publish(first, await consent()))
  expect(result.unsaved).toEqual({ issue })
  const attempt = result.draft
  service.forget(first)
  const observed = service.drafts.read(draft.id)
  expect(observed).toEqual({ value: attempt, unsaved: { issue } })
  if ('value' in observed && observed.unsaved) observed.unsaved.issue.number = 13
  expect(service.drafts.remove(attempt)).toEqual({ reason: 'feedback-changed' })
  expect(service.drafts.remove(attempt, 13)).toEqual({ reason: 'feedback-changed' })
  expect(service.drafts.read(attempt.id)).toEqual({ value: attempt, unsaved: { issue } })
  expect(service.drafts.remove(attempt, issue.number)).toEqual({ value: true })
  expect(service.drafts.read(attempt.id)).toEqual({ reason: 'feedback-missing' })
  expect(github.create).toHaveBeenCalledOnce()
  expect(github.find).not.toHaveBeenCalled()
})
