/** Eine fehlerhafte oder mehrdeutige Suche darf den Versand nicht wieder freigeben. */
import { expect, it, vi } from 'vitest'
import { findIssue } from '@src/main/adapters/github-cli/feedback-issues'

const author = { id: 8, login: 'Ada' }
const post = { title: 'Rückmeldung', body: 'Erste\nzweite Zeile', author }
const url = (number: number) => `https://github.com/MichaelKayos/Minimap/issues/${number}`
const issue = (number: number) => ({ number, html_url: url(number), user: author, title: post.title, body: post.body })
const others = Array.from({ length: 20 }, (_, i) => ({ ...issue(i + 1), title: 'Anders' }))

it('prüft Autor-ID, Titel und Wortlaut und zählt keine Pull Requests', async () => {
  const value = [
    { ...issue(1), user: { ...author, id: 17 } },
    { ...issue(2), title: post.title + '!' },
    { ...issue(3), body: post.body + '!' },
    { ...issue(4), body: null },
    { ...issue(5), html_url: 'https://github.com/MichaelKayos/Minimap/pull/5', pull_request: {} }
  ]
  expect(await findIssue(post, async () => ({ value }))).toEqual({ value: null })
})

it('findet auch ein geschlossenes Issue auf der nächsten Seite', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: others })
    .mockResolvedValueOnce({ value: [{ ...issue(21), state: 'closed' }] })
  expect(await findIssue(post, read)).toEqual({ value: { number: 21, url: url(21) } })
  expect(read.mock.calls).toEqual(
    [1, 2].map((page) => [
      `repos/MichaelKayos/Minimap/issues?creator=Ada&state=all&sort=created&direction=asc&per_page=20&page=${page}`
    ])
  )
})

it('meldet einen leeren Befund erst nach der letzten Seite', async () => {
  const read = vi.fn().mockResolvedValueOnce({ value: others }).mockResolvedValueOnce({ value: [] })
  expect(await findIssue(post, read)).toEqual({ value: null })
  expect(read).toHaveBeenCalledTimes(2)
})

it.each([
  [{ value: [issue(21)] }, 'ambiguous'],
  [{ value: others }, 'unavailable'],
  [{ value: [{}] }, 'unavailable'],
  [{ reason: 'rate-limit' }, 'rate-limit']
])('prüft auch nach einem Treffer die Folgeseite (Fall %#)', async (last, reason) => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [...others.slice(0, 19), issue(20)] })
    .mockResolvedValueOnce(last)
  expect(await findIssue(post, read)).toEqual({ reason })
})

it.each([
  { value: { message: 'Fehler' } },
  { value: [...others, issue(21)] },
  { value: [{ ...issue(1), user: {} }] },
  { value: [{ ...issue(1), body: 3 }] },
  { value: [{ ...issue(1), pull_request: false }] },
  { value: [{ ...issue(1), html_url: url(2) }] }
])('wertet eine unlesbare Liste nie als fehlendes Issue (Fall %#)', async (reply) => {
  expect(await findIssue(post, async () => reply)).toEqual({ reason: 'unavailable' })
})
