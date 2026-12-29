/** Eine fehlerhafte oder mehrdeutige Suche darf den Versand nicht wieder freigeben. */
import { expect, it, vi } from 'vitest'
import { findIssue } from '@src/main/adapters/github-cli/feedback-issues'

const author = { id: 8, login: 'Ada' }
const post = { title: 'Rückmeldung', body: 'Erste\nzweite Zeile', author }
const url = (number: number) => `https://github.com/MichaelKayos/Minimap/issues/${number}`
const pullUrl = (number: number) => `https://github.com/MichaelKayos/Minimap/pull/${number}`
const issue = (number: number) => ({ number, html_url: url(number), user: author, title: post.title, body: post.body })
const others = Array.from({ length: 20 }, (_, i) => ({ ...issue(i + 1), title: 'Anders' }))
const empty = { value: [] }
const readShortScans = (value: unknown[]) =>
  vi
    .fn()
    .mockResolvedValueOnce({ value })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value })
    .mockResolvedValueOnce(empty)
const pageCalls = (...pages: number[]) =>
  pages.map((page) => [
    `repos/MichaelKayos/Minimap/issues?state=all&sort=created&direction=asc&per_page=20&page=${page}`
  ])

it('prüft Titel und Wortlaut und zählt keine Pull Requests', async () => {
  const value = [
    { ...issue(2), title: post.title + '!' },
    { ...issue(3), body: post.body + '!' },
    { ...issue(4), body: null },
    { ...issue(6), body: post.body + ' ' },
    { ...issue(7), body: post.body.replace('\n', '\r') },
    { ...issue(5), html_url: pullUrl(5), pull_request: {} },
    {
      ...issue(8),
      html_url: pullUrl(8),
      pull_request: {
        url: 'https://api.github.com/repos/MichaelKayos/Minimap/pulls/8',
        html_url: pullUrl(8),
        diff_url: pullUrl(8) + '.diff',
        patch_url: pullUrl(8) + '.patch',
        merged_at: null
      }
    }
  ]
  const read = readShortScans(value)
  expect(await findIssue(post, read)).toEqual({ value: null })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it('wertet einen Issue-Link mit PR-Kennzeichnung als widersprüchlich', async () => {
  const read = vi.fn(async () => ({ value: [{ ...issue(1), pull_request: {} }] }))
  expect(await findIssue(post, read)).toEqual({ reason: 'unavailable' })
  expect(read).toHaveBeenCalledOnce()
})

it.each([18, 19])('bestätigt den Treffer nach einer kurzen Seite mit %s Einträgen zweimal', async (size) => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++)
    read
      .mockResolvedValueOnce({ value: others.slice(0, size) })
      .mockResolvedValueOnce({ value: [issue(21)] })
      .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read)).toEqual({ value: { number: 21, url: url(21) } })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 3, 1, 2, 3))
})

it('meldet nach einem Kontowechsel den exakten Treffer unter fremder Autor-ID als mehrdeutig', async () => {
  const foreign = { ...issue(1), user: { login: 'Lin', id: 17 } }
  const read = vi.fn(async (path: string) => {
    const query = new URL(path, 'https://api.github.com/').searchParams
    return { value: query.get('creator') === author.login ? [] : [foreign] }
  })
  expect(await findIssue(post, read)).toEqual({ reason: 'ambiguous' })
  expect(read.mock.calls).toEqual(pageCalls(1))
})

it('sperrt einen exakten Treffer unter fremder Autor-ID auch neben einem Treffer des erwarteten Kontos', async () => {
  const foreign = { ...issue(1), user: { ...author, id: 17 } }
  const read = vi.fn(async () => ({ value: [foreign, issue(2)] }))
  expect(await findIssue(post, read)).toEqual({ reason: 'ambiguous' })
})

it('bestätigt ein geschlossenes Issue auf der nächsten Seite nach einem zweiten vollständigen Durchgang', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++)
    read
      .mockResolvedValueOnce({ value: others })
      .mockResolvedValueOnce({ value: [{ ...issue(21), state: 'closed' }] })
      .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read)).toEqual({ value: { number: 21, url: url(21) } })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 3, 1, 2, 3))
})

it('bestätigt auch eine leere erste Seite im zweiten Durchgang', async () => {
  const read = vi.fn().mockResolvedValueOnce(empty).mockResolvedValueOnce(empty)
  expect(await findIssue(post, read)).toEqual({ value: null })
  expect(read.mock.calls).toEqual(pageCalls(1, 1))
})

it('bestätigt einen leeren Befund über mehrere Seiten nur nach einem zweiten vollständigen Durchgang', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++) read.mockResolvedValueOnce({ value: others }).mockResolvedValueOnce(empty)
  expect(await findIssue(post, read)).toEqual({ value: null })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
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
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: others })
    .mockResolvedValueOnce(last)
    .mockResolvedValueOnce(empty)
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
  { value: [{ ...issue(1), html_url: pullUrl(2), pull_request: {} }] },
  { value: [{ ...issue(1), html_url: pullUrl(1).replace('Minimap', 'another'), pull_request: {} }] },
  { value: [{ ...issue(1), html_url: pullUrl(1), pull_request: { html_url: url(1) } }] },
  { value: [{ ...issue(1), html_url: url(2) }] }
])('wertet eine unlesbare Liste nie als fehlendes Issue (Fall %#)', async (reply) => {
  expect(await findIssue(post, async () => reply)).toEqual({ reason: 'unavailable' })
})

it('erkennt den Seitenversatz, wenn nach der ersten Seite das erste Issue verschwindet', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: others })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [...others.slice(1), issue(21)] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read)).toEqual({ reason: 'unavailable' })
})

it('prüft den Seitenversatz auch nach einer kurzen Seite ohne Treffer', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: others.slice(0, 19) })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [...others.slice(1, 19), issue(21)] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read)).toEqual({ reason: 'unavailable' })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it('meldet einen zweiten Treffer, der nach einer Löschung auf die erste Seite rückt', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [...others.slice(0, 19), issue(20)] })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [...others.slice(1, 19), issue(20), issue(21)] })
  expect(await findIssue(post, read)).toEqual({ reason: 'ambiguous' })
})

it('sperrt einen anderen Treffer bei derselben Folge von Issue-Nummern', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [...others.slice(0, 19), issue(20)] })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [issue(1), ...others.slice(1)] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read)).toEqual({ reason: 'unavailable' })
})

it('sperrt einen gleich gebliebenen Treffer bei geänderter Nummernfolge', async () => {
  const firstPage = [...others.slice(0, 19), issue(20)]
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: firstPage })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: firstPage })
    .mockResolvedValueOnce({ value: [{ ...issue(21), title: 'Anders' }] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read)).toEqual({ reason: 'unavailable' })
})

it('erkennt eine Beschreibung auch mit CRLF statt LF', async () => {
  const value = [{ ...issue(1), body: 'Erste\r\nzweite Zeile' }]
  const read = readShortScans(value)
  expect(await findIssue(post, read)).toEqual({ value: { number: 1, url: url(1) } })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})
