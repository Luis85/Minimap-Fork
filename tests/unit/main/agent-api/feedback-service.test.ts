/** Zustimmung, Versand und Wiederaufnahme mit echtem Profil und nachgebildetem GitHub (release/08). */
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { feedbackId, refOf } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { attemptedAt, checkedAt, reviewOf, first, second, setup } from './feedback-service.testutil'
import { author, fields, issue, post, valueOf } from './feedback.testutil'

const postedBy = { id: 12, login: 'other' }

it('sendet genau den angezeigten Text mit dem bestätigten Konto, auch wenn der Aufrufer seine Kopie ändert', async () => {
  const { service, github, ref, start } = setup()
  const { token, post: shown } = valueOf(await service.preview(first, ref))
  expect(v.is(feedbackId, token)).toBe(true)
  expect(shown).toEqual(post)
  shown.author.id = 99
  shown.body = 'Anderer Text'
  github.create.mockResolvedValue({ value: issue, postedBy })
  const reply = valueOf(await service.publish(first, { ...ref, token }))
  expect(github.create).toHaveBeenCalledWith(post, undefined)
  expect(reply.draft.status).toEqual({ kind: 'published', post, issue, postedBy })
  expect(reply).not.toHaveProperty('unsaved')
  expect(start().drafts.read(ref.id)).toEqual({ value: reply.draft })
  expect(await service.preview(first, reply.draft)).toEqual({ reason: 'feedback-locked' })
  expect(await service.reconcile(first, reply.draft)).toEqual({ reason: 'feedback-locked' })
})

it('erlaubt weder Nutzung noch Entzug der Zustimmung durch ein anderes Fenster', async () => {
  const { service, github, consent } = setup()
  const a = await consent()
  const b = await consent(second)
  expect(await service.publish(second, a)).toEqual({ reason: 'expired' })
  expect(await service.publish(first, b)).toEqual({ reason: 'expired' })
  service.forget(second)
  expect(await service.publish(second, b)).toEqual({ reason: 'expired' })
  expect(valueOf(await service.publish(first, a)).draft.status.kind).toBe('published')
  expect(github.create).toHaveBeenCalledTimes(1)
})

it('verwirft eine verspätete Kontoantwort, ohne die jüngste Vorschau zu verdrängen', async () => {
  const { service, github, ref, consent } = setup()
  const old = deferred<{ value: typeof author }>()
  github.account.mockReturnValueOnce(old.promise)
  const pending = service.preview(first, ref)
  const latest = await consent()
  old.resolve({ value: postedBy })
  expect(await pending).toEqual({ reason: 'expired' })
  await service.publish(first, latest)
  expect(github.create).toHaveBeenCalledWith(post, undefined)
})

it.each(['Fenster geschlossen', 'abgebrochen', 'geändert'])('prüft nach der Kontoantwort erneut (%s)', async (step) => {
  const { service, github, ref } = setup()
  const wait = deferred<{ value: typeof author }>()
  github.account.mockReturnValueOnce(wait.promise)
  const controller = new AbortController()
  const pending = service.preview(first, ref, controller.signal)
  expect(github.account).toHaveBeenCalledWith(controller.signal)
  if (step === 'Fenster geschlossen') service.forget(first)
  if (step === 'abgebrochen') controller.abort()
  if (step === 'geändert') valueOf(service.drafts.save({ ref, fields }))
  wait.resolve({ value: author })
  expect(await pending).toEqual({ reason: step === 'geändert' ? 'feedback-changed' : 'expired' })
  expect(github.create).not.toHaveBeenCalled()
})

it('verwirft die alte Zustimmung auch bei einer erfolglosen neuen Vorschau', async () => {
  const { service, github, consent } = setup()
  const old = await consent()
  const blank = valueOf(service.drafts.save({ fields: { ...fields, title: '' } }))
  expect(await service.preview(first, blank)).toEqual({ reason: 'feedback-incomplete' })
  expect(github.account).toHaveBeenCalledTimes(1)
  expect(await service.publish(first, old)).toEqual({ reason: 'expired' })
  expect(github.create).not.toHaveBeenCalled()
})

it('bindet die Zustimmung an Kennung, Fassung und Wortlaut und beachtet einen Abbruch vor dem Versand', async () => {
  const { service, github, ref, text, consent } = setup()
  const other = valueOf(service.drafts.save({ fields }))
  expect(await service.publish(first, { ...(await consent()), id: other.id })).toEqual({ reason: 'expired' })
  expect(await service.publish(first, { ...(await consent()), revision: 2 })).toEqual({ reason: 'expired' })
  const input = await consent()
  text.mockReturnValueOnce({ title: fields.title, body: 'Zusatz' })
  expect(await service.publish(first, input)).toEqual({ reason: 'expired' })
  const cancelled = await consent()
  expect(await service.publish(first, cancelled, AbortSignal.abort())).toEqual({ reason: 'expired' })
  expect(await service.publish(first, cancelled)).toEqual({ reason: 'expired' })
  const stale = await consent()
  valueOf(service.drafts.save({ ref, fields }))
  expect(await service.publish(first, stale)).toEqual({ reason: 'feedback-changed' })
  expect(github.create).not.toHaveBeenCalled()
})

it('sichert den offenen Versuch vor dem Aufruf und sperrt Doppelklick, zweites Fenster, Suche und Löschen', async () => {
  const { service, github, start, consent, read } = setup()
  const a = await consent()
  const b = await consent(second)
  const waiting = deferred<{ value: typeof issue }>()
  github.create.mockImplementationOnce(() => {
    expect(valueOf(start().drafts.read(a.id)).status).toEqual({ kind: 'unclear', post, attemptedAt })
    return waiting.promise
  })
  const sending = service.publish(first, a)
  const attempt = read()
  expect(await service.publish(first, a)).toEqual({ reason: 'expired' })
  expect(await service.publish(second, b)).toEqual({ reason: 'feedback-busy' })
  expect(service.drafts.remove(attempt)).toEqual({ reason: 'feedback-busy' })
  expect(await service.reconcile(first, attempt)).toEqual({ reason: 'feedback-busy' })
  expect(github.find).not.toHaveBeenCalled()
  waiting.resolve({ value: issue })
  const done = valueOf(await sending).draft
  expect(await service.publish(first, a)).toEqual({ reason: 'expired' })
  expect(github.create).toHaveBeenCalledTimes(1)
  expect(service.drafts.remove(done)).toEqual({ value: true })
})

it.each(['gh-missing', 'signed-out', 'offline', 'rate-limit', 'account-changed'] as const)(
  'gibt den Entwurf nach eindeutiger Ablehnung wieder frei (%s)',
  async (reason) => {
    const { service, github, read, consent } = setup()
    github.create.mockResolvedValue({ reason })
    const input = await consent()
    expect(await service.publish(first, input)).toEqual({ reason })
    expect(read()).toMatchObject({ fields, status: { kind: 'draft' } })
    expect(await service.publish(first, input)).toEqual({ reason: 'expired' })
    expect(github.create).toHaveBeenCalledTimes(1)
  }
)

it('behält nach Ablehnung das Bearbeitungsdatum, sperrt alte Zustimmungen und erlaubt das Weiterschreiben', async () => {
  const { service, github, read, consent, draft } = setup()
  const pending = await consent(second)
  const input = await consent()
  github.create.mockResolvedValueOnce({ reason: 'signed-out' })
  const clock = vi.spyOn(Date, 'now').mockReturnValue(draft.updatedAt + 10_000)
  try {
    expect(await service.publish(first, input)).toEqual({ reason: 'signed-out' })
    const restored = read()
    expect(restored).toEqual({ ...draft, revision: restored.revision })
    expect(restored.revision).toBeGreaterThan(draft.revision)
    expect(await service.publish(second, pending)).toEqual({ reason: 'feedback-changed' })
    expect(github.create).toHaveBeenCalledOnce()
    const edit = { ...fields, title: 'Neuer Titel' }
    expect(valueOf(service.drafts.save({ ref: refOf(restored), fields: edit }))).toMatchObject({
      fields: edit,
      updatedAt: draft.updatedAt + 10_000
    })
  } finally {
    clock.mockRestore()
  }
})

it('sendet bei einem Schreibfehler vor dem Versuch nichts und verbraucht die Zustimmung', async () => {
  const { service, store, draft, github, read, consent } = setup()
  const input = await consent()
  vi.spyOn(store, 'change').mockReturnValueOnce('unavailable')
  expect(await service.publish(first, input)).toEqual({ reason: 'feedback-storage' })
  expect(read()).toEqual(draft)
  expect(await service.publish(first, input)).toEqual({ reason: 'expired' })
  expect(github.create).not.toHaveBeenCalled()
})

it('liefert bei einem Schreibfehler nach dem Erfolg den Beleg zusätzlich zum dauerhaft offenen Versuch', async () => {
  const { service, store, github, start, consent } = setup()
  const input = await consent()
  github.create.mockImplementationOnce(async () => {
    vi.spyOn(store, 'change').mockReturnValueOnce('unavailable')
    return { value: issue, postedBy }
  })
  const result = await service.publish(first, input)
  const draft = valueOf(start().drafts.read(input.id))
  expect(draft.status).toEqual({ kind: 'unclear', post, attemptedAt })
  expect(result).toEqual({ value: { draft, unsaved: { issue, postedBy } } })
})

it('nimmt nach einem Ausfall nur die Suche auf ausdrückliche Anfrage wieder auf und bewahrt das Ergebnis', async () => {
  const { service, github, start, consent } = setup()
  const input = await consent()
  github.create.mockRejectedValueOnce(new Error('privat'))
  expect(await service.publish(first, input)).toEqual({ reason: 'unclear' })
  const next = start()
  const attempt = valueOf(next.drafts.read(input.id))
  expect(attempt.status).toEqual({ kind: 'unclear', post, attemptedAt })
  expect(await next.preview(first, attempt)).toEqual({ reason: 'feedback-locked' })
  expect(await next.publish(first, input)).toEqual({ reason: 'expired' })
  expect(github.find).not.toHaveBeenCalled()
  const search = deferred<{ value: typeof issue; checkedAt: number }>()
  github.find.mockReturnValueOnce(search.promise)
  const pending = next.reconcile(first, attempt)
  expect(github.find).toHaveBeenCalledWith(post, attemptedAt, undefined)
  expect(next.drafts.remove(attempt)).toEqual({ reason: 'feedback-busy' })
  expect(await next.reconcile(first, attempt)).toEqual({ reason: 'feedback-busy' })
  search.resolve({ value: issue, checkedAt })
  const done = valueOf(await pending).draft
  expect(done.status).toEqual({ kind: 'published', issue, post })
  expect(start().drafts.read(input.id)).toEqual({ value: done })
  expect(github.create).toHaveBeenCalledTimes(1)
  expect(github.find).toHaveBeenCalledTimes(1)
})

it('gibt erst nach vollständiger Negativsuche und erneuter Zustimmung einen zweiten Versand frei', async () => {
  const { service, github, consent, read } = setup()
  const old = await consent()
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  expect(await service.publish(first, old)).toEqual({ reason: 'unclear' })
  const attempt = read()
  github.find.mockResolvedValueOnce({ reason: 'ambiguous' }).mockRejectedValueOnce(new Error('privat'))
  expect(await service.reconcile(first, attempt)).toEqual({ reason: 'ambiguous' })
  expect(await service.reconcile(first, attempt)).toEqual({ reason: 'unavailable' })
  expect(read()).toEqual(attempt)
  const ready = valueOf(await service.reconcile(first, attempt)).draft
  expect(ready.status).toEqual({ kind: 'draft' })
  expect(await service.publish(first, { ...refOf(ready), token: old.token })).toEqual({ reason: 'expired' })
  expect(github.create).toHaveBeenCalledTimes(1)
  const again = await consent(first, refOf(ready))
  expect(again.token).not.toBe(old.token)
  expect(valueOf(await service.publish(first, again)).draft.status.kind).toBe('published')
  expect(github.create).toHaveBeenCalledTimes(2)
})

it('behält nach abgebrochenem Versand und abgebrochener Negativsuche den offenen Versuch', async () => {
  const { service, github, consent, read } = setup()
  const send = new AbortController()
  const pending = deferred<{ reason: 'unavailable' }>()
  github.create.mockReturnValueOnce(pending.promise)
  const sending = service.publish(first, await consent(), send.signal)
  send.abort()
  pending.resolve({ reason: 'unavailable' })
  expect(await sending).toEqual({ reason: 'unclear' })
  expect(github.create).toHaveBeenCalledWith(post, send.signal)
  const attempt = read()
  const search = new AbortController()
  const finding = service.reconcile(first, attempt, search.signal)
  search.abort()
  expect(await finding).toEqual({ reason: 'unclear' })
  expect(github.find).toHaveBeenCalledWith(post, attemptedAt, search.signal)
  expect(read().status).toEqual({ kind: 'unclear', post, attemptedAt })
  expect(service.drafts.remove(attempt)).toEqual({ value: true })
})

it('behält den bestätigten Link auch nach Fensterschluss und Abbruch der laufenden Anfrage', async () => {
  const { service, github, consent, start } = setup()
  const controller = new AbortController()
  const answer = deferred<{ value: typeof issue }>()
  github.create.mockReturnValueOnce(answer.promise)
  const sending = service.publish(first, await consent(), controller.signal)
  service.forget(first)
  controller.abort()
  answer.resolve({ value: issue })
  const done = valueOf(await sending).draft
  expect(done.status).toEqual({ kind: 'published', post, issue })
  expect(start().drafts.read(done.id)).toEqual({ value: done })
})

it('bewahrt bei fehlgeschlagenem Sichern auch einen erst bei der Suche gefundenen Link', async () => {
  const { service, github, read, consent, store } = setup()
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  await service.publish(first, await consent())
  const draft = read()
  github.find.mockResolvedValueOnce({ value: issue, checkedAt })
  vi.spyOn(store, 'change').mockReturnValueOnce('unavailable')
  expect(await service.reconcile(first, draft)).toEqual({ value: { draft, unsaved: { issue } } })
  expect(read()).toEqual(draft)
  expect(github.create).toHaveBeenCalledTimes(1)
})

it('belässt die Rückmeldung bei fehlendem Konto lokal und gibt keine fremde Fehlermeldung weiter', async () => {
  const { service, github, draft, read } = setup()
  github.account.mockResolvedValueOnce({ reason: 'signed-out' }).mockRejectedValueOnce(new Error('privat'))
  expect(await service.preview(first, draft)).toEqual({ reason: 'signed-out' })
  expect(await service.preview(first, draft)).toEqual({ reason: 'unavailable' })
  expect(read()).toEqual(draft)
  expect(github.create).not.toHaveBeenCalled()
  expect(github.find).not.toHaveBeenCalled()
})

it.each(['Versand', 'Suchtreffer'])(
  'sichert den bestätigten %s bei erneutem Abgleich lokal nach, auch nach Änderungen an der Antwort',
  async (source) => {
    const { service, github, store, consent, read, start } = setup()
    const input = await consent()
    const change = vi.spyOn(store, 'change')
    const receipt = source === 'Versand' ? { issue, postedBy } : { issue }
    if (source === 'Versand') {
      github.create.mockImplementationOnce(async () => {
        change.mockReturnValueOnce('unavailable')
        return { value: { ...issue }, postedBy: { ...postedBy } }
      })
    } else {
      github.create.mockResolvedValueOnce({ reason: 'unclear' })
      github.find.mockImplementationOnce(async () => {
        change.mockReturnValueOnce('unavailable')
        return { value: { ...issue }, checkedAt }
      })
    }
    const sent = await service.publish(first, input)
    const result = valueOf(source === 'Versand' ? sent : await service.reconcile(first, read()))
    const attempt = read()
    expect(result).toEqual({ draft: attempt, unsaved: receipt })
    result.draft.revision++
    if (result.unsaved) result.unsaved.issue.number = 999
    if (result.unsaved?.postedBy) result.unsaved.postedBy.login = 'falsch'
    service.forget(first)

    change.mockReturnValueOnce('unavailable')
    const retry = valueOf(await service.reconcile(first, attempt))
    expect(github.find).toHaveBeenCalledTimes(source === 'Versand' ? 0 : 1)
    expect(retry).toEqual({ draft: attempt, unsaved: receipt })
    if (retry.unsaved) retry.unsaved.issue.url = 'falsch'
    expect(await service.preview(second, attempt)).toEqual({ reason: 'feedback-locked' })
    const done = valueOf(await service.reconcile(first, attempt))
    expect(done).not.toHaveProperty('unsaved')
    expect(done.draft.status).toEqual({ kind: 'published', post, ...receipt })
    expect(start().drafts.read(attempt.id)).toEqual({ value: done.draft })
    expect(github.find).toHaveBeenCalledTimes(source === 'Versand' ? 0 : 1)
    expect(github.create).toHaveBeenCalledTimes(1)
  }
)

it('gibt am Dienst nur Entwurfsfunktionen ohne freien Wechsel des Versandstands heraus', () => {
  const { service } = setup()
  expect(Object.keys(service.drafts).sort()).toEqual(['list', 'read', 'remove', 'save'])
})

it('verwirft nach dem Löschen die Vorschauen dieses Entwurfs in allen Fenstern', async () => {
  const { service, consent, ref, github } = setup()
  const a = await consent()
  const b = await consent(second)
  expect(service.drafts.remove(ref)).toEqual({ value: true })
  expect(await service.publish(first, a)).toEqual({ reason: 'expired' })
  expect(await service.publish(second, b)).toEqual({ reason: 'expired' })
  expect(github.create).not.toHaveBeenCalled()
})

it('behält die Vorschau bei einer abgelehnten Löschung', async () => {
  const { service, consent, ref } = setup()
  const input = await consent()
  expect(service.drafts.remove({ ...ref, revision: 2 })).toEqual({ reason: 'feedback-changed' })
  expect(valueOf(await service.publish(first, input)).draft.status.kind).toBe('published')
})

it.each(['vor', 'während'])(
  'verwendet einen %s der Suche erstellten und dann gelöschten Beleg nicht erneut',
  async (when) => {
    const { service, github, consent } = setup()
    const send = async () => valueOf(await service.publish(first, await consent())).draft
    const previous = when === 'vor' ? await send() : undefined
    const b = valueOf(service.drafts.save({ fields }))
    github.create.mockResolvedValueOnce({ reason: 'unclear' })
    await service.publish(second, await consent(second, b))
    const attempt = valueOf(service.drafts.read(b.id))
    const waiting = deferred<{ value: typeof issue }>()
    github.find.mockReturnValueOnce(waiting.promise)
    const pending = service.reconcile(first, attempt)
    expect(github.find).toHaveBeenCalledOnce()
    const a = previous ?? (await send())
    expect(service.drafts.remove(a)).toEqual({ value: true })
    waiting.resolve({ value: issue })
    expect(await pending).toEqual({ reason: 'ambiguous' })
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
    return { value: issue, checkedAt }
  })
  expect(await service.reconcile(first, attempt)).toEqual({ reason: 'feedback-storage' })
  expect(read()).toEqual(attempt)
  valueOf(service.drafts.save({ fields }))
  github.find.mockResolvedValueOnce({ value: issue, checkedAt })
  const done = valueOf(await service.reconcile(first, attempt))
  expect(done.draft.status).toEqual({ kind: 'published', issue, post })
  expect(github.find).toHaveBeenCalledTimes(2)
})

it('ordnet einen bereits belegten Link nach Neustart keinem zweiten Entwurf mit gleichem Text zu', async () => {
  const { service, github, consent, start, read } = setup()
  const published = valueOf(await service.publish(first, await consent())).draft
  const other = valueOf(service.drafts.save({ fields }))
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  expect(await service.publish(second, await consent(second, other))).toEqual({ reason: 'unclear' })
  const again = start()
  const attempt = valueOf(again.drafts.read(other.id))
  github.find.mockResolvedValueOnce({ value: issue, checkedAt })
  expect(await again.reconcile(first, attempt)).toEqual({ value: { draft: attempt, review: reviewOf() } })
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
  const waiting = deferred<{ value: typeof issue; checkedAt: number }>()
  github.find.mockReturnValue(waiting.promise)
  const both = Promise.all([again.reconcile(first, a), again.reconcile(second, b)])
  waiting.resolve({ value: issue, checkedAt })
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
  github.find.mockResolvedValueOnce({ value: issue, checkedAt })
  expect(await service.reconcile(first, attempt)).toEqual({ value: { draft: attempt, review: reviewOf() } })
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
