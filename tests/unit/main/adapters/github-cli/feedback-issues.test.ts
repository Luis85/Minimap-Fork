/** Eine fehlerhafte oder mehrdeutige Suche darf den Versand nicht wieder freigeben. */
import { expect, it, vi } from 'vitest'
import { findIssue } from '@src/main/adapters/github-cli/feedback-issues'

const author = { id: 8, login: 'Ada' }
const post = { title: 'Rückmeldung', body: 'Erste\nzweite Zeile', author }
const url = (number: number) => `https://github.com/MichaelKayos/Minimap/issues/${number}`
const issue = (number: number) => ({ number, html_url: url(number), user: author, title: post.title, body: post.body })
const others = Array.from({ length: 20 }, (_, i) => ({ ...issue(i + 1), title: 'Anders' }))

it('prüft Titel und Wortlaut und zählt keine Pull Requests', async () => {
  const value = [
    { ...issue(2), title: post.title + '!' },
    { ...issue(3), body: post.body + '!' },
    { ...issue(4), body: null },
    { ...issue(6), body: post.body + ' ' },
    { ...issue(7), body: post.body.replace('\n', '\r') },
    { ...issue(5), html_url: 'https://github.com/MichaelKayos/Minimap/pull/5', pull_request: {} }
  ]
  const read = vi.fn(async () => ({ value }))
  expect(await findIssue(post, read)).toEqual({ value: null })
  expect(read).toHaveBeenCalledOnce()
})

it('meldet nach einem Kontowechsel den exakten Treffer unter fremder Autor-ID als mehrdeutig', async () => {
  const foreign = { ...issue(1), user: { login: 'Lin', id: 17 } }
  const read = vi.fn(async (path: string) => {
    const query = new URL(path, 'https://api.github.com/').searchParams
    return { value: query.get('creator') === author.login ? [] : [foreign] }
  })
  expect(await findIssue(post, read)).toEqual({ reason: 'ambiguous' })
  expect(read.mock.calls).toEqual([
    ['repos/MichaelKayos/Minimap/issues?state=all&sort=created&direction=asc&per_page=20&page=1']
  ])
})

it('sperrt einen exakten Treffer unter fremder Autor-ID auch neben einem Treffer des erwarteten Kontos', async () => {
  const foreign = { ...issue(1), user: { ...author, id: 17 } }
  const read = vi.fn(async () => ({ value: [foreign, issue(2)] }))
  expect(await findIssue(post, read)).toEqual({ reason: 'ambiguous' })
})

it('bestätigt ein geschlossenes Issue auf der nächsten Seite nach einem zweiten vollständigen Durchgang', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++)
    read.mockResolvedValueOnce({ value: others }).mockResolvedValueOnce({ value: [{ ...issue(21), state: 'closed' }] })
  expect(await findIssue(post, read)).toEqual({ value: { number: 21, url: url(21) } })
  expect(read.mock.calls).toEqual(
    [1, 2, 1, 2].map((page) => [
      `repos/MichaelKayos/Minimap/issues?state=all&sort=created&direction=asc&per_page=20&page=${page}`
    ])
  )
})

it('bestätigt einen leeren Befund über mehrere Seiten nur nach einem zweiten vollständigen Durchgang', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++)
    read.mockResolvedValueOnce({ value: others }).mockResolvedValueOnce({ value: [] })
  expect(await findIssue(post, read)).toEqual({ value: null })
  expect(read.mock.calls).toEqual(
    [1, 2, 1, 2].map((page) => [
      `repos/MichaelKayos/Minimap/issues?state=all&sort=created&direction=asc&per_page=20&page=${page}`
    ])
  )
})

it.each([
  [{ value: [{ ...issue(23), title: 'Anders' }] }, 'unavailable'],
  [{ value: [] }, 'unavailable'],
  [{ value: [issue(21)] }, 'unavailable'],
  [{ reason: 'offline' }, 'offline']
])('sperrt einen veränderten oder unvollständigen zweiten Durchgang (Fall %#)', async (last, reason) => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: others })
    .mockResolvedValueOnce({ value: [{ ...issue(21), title: 'Anders' }] })
    .mockResolvedValueOnce({ value: others })
    .mockResolvedValueOnce(last)
  expect(await findIssue(post, read)).toEqual({ reason })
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

it('erkennt den Seitenversatz, wenn nach der ersten Seite das erste Issue verschwindet', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: others })
    .mockResolvedValueOnce({ value: [] })
    .mockResolvedValueOnce({ value: [...others.slice(1), issue(21)] })
    .mockResolvedValueOnce({ value: [] })
  expect(await findIssue(post, read)).toEqual({ reason: 'unavailable' })
})

it('meldet einen zweiten Treffer, der nach einer Löschung auf die erste Seite rückt', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [...others.slice(0, 19), issue(20)] })
    .mockResolvedValueOnce({ value: [] })
    .mockResolvedValueOnce({ value: [...others.slice(1, 19), issue(20), issue(21)] })
  expect(await findIssue(post, read)).toEqual({ reason: 'ambiguous' })
})

it('sperrt einen anderen Treffer bei derselben Folge von Issue-Nummern', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [...others.slice(0, 19), issue(20)] })
    .mockResolvedValueOnce({ value: [] })
    .mockResolvedValueOnce({ value: [issue(1), ...others.slice(1)] })
    .mockResolvedValueOnce({ value: [] })
  expect(await findIssue(post, read)).toEqual({ reason: 'unavailable' })
})

it('sperrt einen gleich gebliebenen Treffer bei geänderter Nummernfolge', async () => {
  const firstPage = [...others.slice(0, 19), issue(20)]
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: firstPage })
    .mockResolvedValueOnce({ value: [] })
    .mockResolvedValueOnce({ value: firstPage })
    .mockResolvedValueOnce({ value: [{ ...issue(21), title: 'Anders' }] })
  expect(await findIssue(post, read)).toEqual({ reason: 'unavailable' })
})

it('erkennt eine Beschreibung auch mit CRLF statt LF', async () => {
  const value = [{ ...issue(1), body: 'Erste\r\nzweite Zeile' }]
  const read = vi.fn(async () => ({ value }))
  expect(await findIssue(post, read)).toEqual({ value: { number: 1, url: url(1) } })
  expect(read).toHaveBeenCalledOnce()
})
