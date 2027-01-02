/** Eine Zuordnung oder Freigabe ist eine neue, an das Fenster gebundene Entscheidung. */
import { expect, it } from 'vitest'
import { refOf, type FeedbackCandidate, type FeedbackDecision, type FeedbackReview } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { first, second, setup } from './feedback-service.testutil'
import { fields, issue, post, valueOf } from './feedback.testutil'

const attemptedAt = Date.parse('2026-12-29T05:10:15Z')
const later = attemptedAt + 601_000
const own = { ...issue, createdAt: attemptedAt, own: true, exact: false, assigned: false }
const exact = { ...own, exact: true }
const other = {
  number: 73,
  url: 'https://github.com/MichaelKayos/Minimap/issues/73',
  createdAt: attemptedAt,
  own: false,
  login: 'Lin',
  exact: true,
  assigned: false
}
const found = (candidates: FeedbackCandidate[], checkedAt = later) => ({
  fingerprint: 'a'.repeat(64),
  candidates: candidates.map(({ number, url, own, exact, login, createdAt }) => ({
    number,
    url,
    createdAt,
    own,
    exact,
    ...(login && { login })
  })),
  checkedAt
})
const noTime = (items: FeedbackCandidate[]) => {
  const { candidates, fingerprint } = found(items)
  return { candidates, fingerprint }
}
const mine = ({ token }: FeedbackReview, number = issue.number): FeedbackDecision => ({ kind: 'mine', number, token })
const none = ({ token }: FeedbackReview): FeedbackDecision => ({ kind: 'none', token })

async function interrupted() {
  const box = setup()
  box.github.create.mockResolvedValueOnce({ reason: 'unclear' })
  expect(await box.service.publish(first, await box.consent())).toEqual({ reason: 'unclear' })
  const draft = box.read()
  const next = box.start()
  const decide = (decision: FeedbackDecision, window = first, signal?: AbortSignal) =>
    next.reconcile(window, { ...refOf(draft), decision }, signal)
  async function check() {
    const result = valueOf(await next.reconcile(first, draft))
    expect(result.draft).toEqual(draft)
    expect(result.review).toBeDefined()
    return result.review!
  }
  return { ...box, draft, next, check, decide }
}

it.each([true, false])(
  'lässt die Auswahl auch bei einem einzelnen exakten Treffer oder einer leeren Liste offen (%s)',
  async (match) => {
    const { github, next, read, draft, decide } = await interrupted()
    const candidates = match ? [{ ...issue, exact: true, createdAt: attemptedAt, own: true }] : []
    github.find.mockResolvedValue({ candidates, fingerprint: 'a'.repeat(64), checkedAt: later })
    const result = valueOf(await next.reconcile(first, draft))
    expect(result.draft).toEqual(draft)
    expect(result.review).toEqual({
      token: expect.any(String),
      candidates: candidates.map((link) => ({ ...link, assigned: false })),
      canRelease: true,
      timeUnknown: false
    })
    expect(read()).toEqual(draft)
    expect(await next.preview(first, draft)).toEqual({ reason: 'feedback-locked' })
    const choice = match ? mine(result.review!) : none(result.review!)
    const done = valueOf(await decide(choice)).draft
    expect(done.status).toEqual(match ? { kind: 'published', post, issue } : { kind: 'draft' })
    expect(github.find).toHaveBeenCalledTimes(2)
    expect(github.create).toHaveBeenCalledOnce()
  }
)

it('zeigt alle Links und ordnet genau die ausgewählte eigene Meldung nach erneuter Suche zu', async () => {
  const { github, check, decide, draft, start } = await interrupted()
  github.find.mockResolvedValue(found([other, own]))
  const review = await check()
  expect(review).toEqual({ token: expect.any(String), candidates: [other, own], canRelease: true, timeUnknown: false })
  // Die Ausgabe aus dem Fenster ist nicht die Bestätigung im Dienst.
  review.candidates[1]!.url = other.url
  const result = valueOf(await decide(mine(review)))
  expect(result.draft.status).toEqual({ kind: 'published', post, issue })
  expect(start().drafts.read(draft.id)).toEqual({ value: result.draft })
  expect(github.find).toHaveBeenCalledTimes(2)
  expect(github.create).toHaveBeenCalledOnce()
  expect(await decide(mine(review))).toEqual({ reason: 'expired' })
})

it('lässt beim erneuten Prüfen weder eine fremde noch eine nie gezeigte Nummer zu', async () => {
  const { github, check, decide, draft, read } = await interrupted()
  github.find.mockResolvedValue(found([other, own]))
  const review = await check()
  review.candidates[0]!.own = true
  expect(await decide(mine(review, other.number))).toEqual({ reason: 'expired' })
  const again = await check()
  expect(await decide(mine(again, 999))).toEqual({ reason: 'expired' })
  expect(github.find).toHaveBeenCalledTimes(2)
  expect(read()).toEqual(draft)
})

it('bindet die Entscheidung an Fenster, Fassung, Anfrage und offenen Dialog', async () => {
  const { github, check, decide, draft, next, start, read } = await interrupted()
  github.find.mockResolvedValue(found([own]))
  const firstChoice = mine(await check())
  expect(await decide(firstChoice, second)).toEqual({ reason: 'expired' })
  expect(await start().reconcile(first, { ...refOf(draft), decision: firstChoice })).toEqual({ reason: 'expired' })
  const another = valueOf(next.drafts.save({ fields }))
  expect(await next.reconcile(first, { ...refOf(another), decision: firstChoice })).toEqual({ reason: 'expired' })
  const newer = mine(await check())
  expect(await decide(firstChoice)).toEqual({ reason: 'expired' })
  expect(await next.reconcile(first, { id: draft.id, revision: draft.revision + 1, decision: newer })).toEqual({
    reason: 'expired'
  })
  const closed = mine(await check())
  next.forget(first)
  expect(await decide(closed)).toEqual({ reason: 'expired' })
  expect(github.find).toHaveBeenCalledTimes(3)
  expect(read()).toEqual(draft)
})

it('beendet bei geänderter Konto-ID, verschwundenem Link oder gescheiterter Suche keine offene Meldung', async () => {
  const { github, check, decide, draft, read } = await interrupted()
  for (const fresh of [
    found([{ ...exact, own: false, login: 'Lin' }]),
    found([]),
    { reason: 'account-changed' as const }
  ]) {
    github.find.mockResolvedValueOnce(found([own])).mockResolvedValueOnce(fresh)
    const choice = mine(await check())
    expect(await decide(choice)).toEqual({
      reason: 'reason' in fresh && fresh.reason === 'account-changed' ? 'account-changed' : 'feedback-changed'
    })
    expect(await decide(choice)).toEqual({ reason: 'expired' })
    expect(read()).toEqual(draft)
  }
  expect(github.find).toHaveBeenCalledTimes(6)
})

it('gibt nach erneuter Suche frei, sendet aber ohne neue Vorschau und Zustimmung nie', async () => {
  const { github, check, decide, next, draft } = await interrupted()
  github.find.mockResolvedValue(found([own, other]))
  const choice = none(await check())
  const ready = valueOf(await decide(choice)).draft
  expect(ready.status).toEqual({ kind: 'draft' })
  expect(ready.fields).toEqual(draft.fields)
  expect(github.find).toHaveBeenCalledTimes(2)
  expect(await decide(choice)).toEqual({ reason: 'expired' })
  expect(await next.publish(first, { ...refOf(ready), token: choice.token })).toEqual({ reason: 'expired' })
  const { token } = valueOf(await next.preview(first, ready))
  expect(github.create).toHaveBeenCalledOnce()
  expect(valueOf(await next.publish(first, { ...refOf(ready), token })).draft.status.kind).toBe('published')
  expect(github.create).toHaveBeenCalledTimes(2)
})

it('sperrt bei zu früher Entscheidung oder zu früher Nachsuche', async () => {
  const { github, check, decide, draft, read } = await interrupted()
  github.find.mockResolvedValueOnce(found([own], attemptedAt))
  const early = await check()
  expect(early.canRelease).toBe(false)
  expect(await decide(none(early))).toEqual({ reason: 'feedback-wait' })
  expect(github.find).toHaveBeenCalledOnce()
  github.find.mockResolvedValueOnce(found([own])).mockResolvedValueOnce(found([own], attemptedAt + 600_000))
  expect(await decide(none(await check()))).toEqual({ reason: 'feedback-wait' })
  expect(read()).toEqual(draft)
  expect(github.create).toHaveBeenCalledOnce()
})

it.each([found([own, other]), found([exact]), noTime([exact]), { ...found([own]), fingerprint: 'b'.repeat(64) }])(
  'fordert bei veränderter Auswahl eine neue Entscheidung (Fall %#)',
  async (fresh) => {
    const { github, check, decide, draft, read } = await interrupted()
    github.find.mockResolvedValueOnce(found([own])).mockResolvedValue(fresh)
    const prior = await check()
    const changed = valueOf(await decide(none(prior)))
    expect(changed.draft).toEqual(draft)
    expect(changed.review).toEqual({
      candidates: fresh.candidates.map((item) => ({ ...item, assigned: false })),
      token: expect.any(String),
      canRelease: 'checkedAt' in fresh,
      timeUnknown: !('checkedAt' in fresh)
    })
    expect(changed.review!.token).not.toBe(prior.token)
    expect(await decide(none(prior))).toEqual({ reason: 'expired' })
    expect(read()).toEqual(draft)
    expect(valueOf(await decide(mine(changed.review!))).draft.status).toEqual({ kind: 'published', post, issue })
    expect(github.find).toHaveBeenCalledTimes(3)
    expect(github.create).toHaveBeenCalledOnce()
  }
)

it('hält eine leere Suche ohne Zeit bis zur erneuten Prüfung mit Zeit und Zustimmung offen', async () => {
  const { github, next, draft, read, check, decide } = await interrupted()
  github.find.mockResolvedValueOnce(noTime([]))
  const firstSearch = await check()
  expect(firstSearch).toMatchObject({ timeUnknown: true, canRelease: false, candidates: [] })
  expect(await decide(none(firstSearch))).toEqual({ reason: 'feedback-check-clock' })
  expect(read()).toEqual(draft)
  expect(await next.preview(first, draft)).toEqual({ reason: 'feedback-locked' })
  github.find.mockResolvedValue(found([]))
  const ready = await check()
  expect(read()).toEqual(draft)
  expect(valueOf(await decide(none(ready))).draft.status.kind).toBe('draft')
  expect(github.find).toHaveBeenCalledTimes(3)
  expect(github.create).toHaveBeenCalledOnce()
})

it('lässt ohne aktuelle Zeit nur die bestätigte Zuordnung zu, niemals die Freigabe', async () => {
  const { github, check, decide, read, draft } = await interrupted()
  github.find.mockResolvedValue(noTime([exact]))
  const review = await check()
  expect(review).toEqual({ candidates: [exact], canRelease: false, timeUnknown: true, token: expect.any(String) })
  expect(await decide(none(review))).toEqual({ reason: 'feedback-check-clock' })
  expect(github.find).toHaveBeenCalledOnce()
  expect(read()).toEqual(draft)
  expect(valueOf(await decide(mine(review))).draft.status).toEqual({ kind: 'published', post, issue })
  expect(github.find).toHaveBeenCalledTimes(2)
})

it.each([600_000, 601_000])(
  'prüft bei rückläufiger Zeit nach Bestätigung nur die aktuelle GitHub-Zeit (%i ms)',
  async (elapsed) => {
    const { github, check, decide, read, draft } = await interrupted()
    github.find.mockResolvedValueOnce(found([own], attemptedAt + 3_600_000))
    const review = await check()
    expect(review.canRelease).toBe(true)
    expect(read()).toEqual(draft)
    github.find.mockResolvedValueOnce(found([own], attemptedAt + elapsed))
    const answer = await decide(none(review))
    if (elapsed === 600_000) {
      expect(answer).toEqual({ reason: 'feedback-wait' })
      expect(read()).toEqual(draft)
    } else {
      expect(valueOf(answer).draft.status).toEqual({ kind: 'draft' })
    }
    expect(github.find).toHaveBeenCalledTimes(2)
    expect(github.create).toHaveBeenCalledOnce()
  }
)

it.each(['gleiches', 'anderes'])(
  'behält nach zwei Leersuchen mit rückläufiger Zeit den offenen Versuch bis zum Klick (%s Fenster)',
  async (window) => {
    const { github, next, read, draft, decide } = await interrupted()
    github.find.mockResolvedValueOnce(found([], attemptedAt + 610_000))
    expect(valueOf(await next.reconcile(first, draft)).review?.canRelease).toBe(true)
    const page = window === 'gleiches' ? first : second
    if (page === second) next.forget(first)
    github.find.mockResolvedValue(found([]))
    const { review } = valueOf(await next.reconcile(page, draft))
    expect(review).toEqual({ token: expect.any(String), candidates: [], canRelease: true, timeUnknown: false })
    expect(read()).toEqual(draft)
    expect(await next.preview(page, draft)).toEqual({ reason: 'feedback-locked' })
    expect(valueOf(await decide(none(review!), page)).draft.status.kind).toBe('draft')
    expect(github.find).toHaveBeenCalledTimes(3)
    expect(github.create).toHaveBeenCalledOnce()
  }
)

it('bietet nach einem Rücksprung seit der Leersuche den genauen Treffer nur zur Zuordnung an', async () => {
  const { github, next, draft, check, decide, read } = await interrupted()
  github.find.mockResolvedValueOnce(found([], attemptedAt + 610_000))
  expect(valueOf(await next.reconcile(second, draft)).review?.candidates).toEqual([])
  github.find.mockResolvedValue(found([exact]))
  const review = await check()
  expect(review).toEqual({ token: expect.any(String), candidates: [exact], canRelease: true, timeUnknown: false })
  expect(read()).toEqual(draft)
  expect(valueOf(await decide(mine(review))).draft.status).toEqual({ kind: 'published', post, issue })
  expect(github.create).toHaveBeenCalledOnce()
})

it('ändert den Entwurf auch bei erneuter Suche nach einer angebotenen Wahl nicht', async () => {
  const { github, check, next, draft, read } = await interrupted()
  github.find.mockResolvedValueOnce(found([own], attemptedAt + 3_600_000))
  expect((await check()).canRelease).toBe(true)
  github.find.mockResolvedValue(found([own]))
  const { review } = valueOf(await next.reconcile(second, draft))
  expect(review).toEqual({ token: expect.any(String), candidates: [own], canRelease: true, timeUnknown: false })
  expect((await check()).canRelease).toBe(true)
  expect(read()).toEqual(draft)
  expect(github.create).toHaveBeenCalledOnce()
})

it('sperrt bei fehlender Zeit im zweiten Durchgang auch eine vorher erlaubte Freigabe', async () => {
  const { github, check, decide, read, draft } = await interrupted()
  github.find.mockResolvedValueOnce(found([own])).mockResolvedValueOnce(noTime([own]))
  expect(await decide(none(await check()))).toEqual({ reason: 'feedback-check-clock' })
  expect(read()).toEqual(draft)
  expect(github.create).toHaveBeenCalledOnce()
})

it('verwirft eine beim Fensterschluss laufende Bestätigung und sperrt konkurrierende Änderungen', async () => {
  const { github, check, decide, next, draft, read } = await interrupted()
  const delayed = deferred<ReturnType<typeof found>>()
  github.find.mockResolvedValueOnce(found([own])).mockReturnValueOnce(delayed.promise)
  const choice = mine(await check())
  const pending = decide(choice)
  expect(await next.reconcile(second, draft)).toEqual({ reason: 'feedback-busy' })
  expect(next.drafts.remove(draft)).toEqual({ reason: 'feedback-busy' })
  next.forget(first)
  delayed.resolve(found([own]))
  expect(await pending).toEqual({ reason: 'expired' })
  expect(read()).toEqual(draft)
})
