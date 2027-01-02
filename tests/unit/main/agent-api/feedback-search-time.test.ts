/** Eine in einer Teilsuche gesehene Meldung darf bei der Freigabe nicht verloren gehen. */
import { expect, it, vi } from 'vitest'
import { findIssue } from '@src/main/adapters/github-cli/feedback-issues'
import { attemptedAt, checkedAt, choose, first, reviewOf, setup } from './feedback-service.testutil'
import { author, fields, valueOf } from './feedback.testutil'

const hit = { number: 80, url: 'https://github.com/MichaelKayos/Minimap/issues/80' }

function row(number: number, seconds = number - hit.number) {
  return {
    number,
    html_url: `https://github.com/MichaelKayos/Minimap/issues/${number}`,
    user: number === hit.number ? author : { id: 20, login: 'Clara' },
    title: fields.title,
    body: number === hit.number ? fields.description : 'Anderer Text',
    created_at: new Date(attemptedAt + seconds * 1000).toISOString().replace('.000Z', 'Z')
  }
}

it('zeigt beim Klick auf keine auch einen zwischen kleineren Seiten verrutschten Treffer', async () => {
  const { github, service, start, read, consent } = setup()
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  expect(await service.publish(first, await consent())).toEqual({ reason: 'unclear' })
  const attempt = read()
  const next = start()
  const older = row(50, -301)
  const prior = [...Array.from({ length: 29 }, (_, i) => row(79 - i)), older]
  const current = [...Array.from({ length: 11 }, (_, i) => row(90 - i)), ...prior]
  // Nach Seite 1 mit zehn Einträgen fällt das erste fremde Issue weg. Nr. 80 steht jetzt auf Seite 1.
  const moved = current.slice(1)
  expect(moved[9]?.number).toBe(hit.number)
  const pages = vi
    .fn()
    .mockResolvedValueOnce({ value: prior.slice(0, 20) })
    .mockResolvedValueOnce({ value: prior.slice(20) })
    .mockResolvedValueOnce({ value: current.slice(0, 20) })
    .mockResolvedValueOnce({ reason: 'page-too-large' })
    .mockResolvedValueOnce({ value: current.slice(0, 10) })
    .mockResolvedValueOnce({ value: moved.slice(10, 20) })
    .mockResolvedValueOnce({ value: moved.slice(20, 30) })
    .mockResolvedValueOnce({ value: moved.slice(30) })
    .mockResolvedValueOnce({ value: [older] })
  github.find.mockImplementation(async (post, since) => {
    const matches = await findIssue(post, pages, since)
    return 'reason' in matches ? matches : { ...matches, checkedAt }
  })
  const firstSearch = valueOf(await next.reconcile(first, attempt)).review!
  expect(firstSearch).toMatchObject({ canRelease: true, candidates: [] })
  const none = choose(attempt, firstSearch)
  const changed = valueOf(await next.reconcile(first, none))
  expect(changed.draft).toEqual(attempt)
  expect(changed.review).toEqual(reviewOf(hit))
  expect(changed.review!.token).not.toBe(firstSearch.token)
  expect(await next.reconcile(first, none)).toEqual({ reason: 'expired' })
  // Die neue Wahl prüft die Nummer erneut. Bei einem inzwischen gelöschten Issue bleibt der Entwurf gesperrt.
  expect(await next.reconcile(first, choose(attempt, changed.review!, hit.number))).toEqual({
    reason: 'feedback-changed'
  })
  expect(read()).toEqual(attempt)
  expect(pages).toHaveBeenCalledTimes(9)
  expect(github.create).toHaveBeenCalledOnce()
})
