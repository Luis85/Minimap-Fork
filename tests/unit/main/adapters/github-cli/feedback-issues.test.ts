/** Eine fehlerhafte oder mehrdeutige Suche darf den Versand nicht wieder freigeben. */
import { expect, it, vi } from 'vitest'
import { findIssue } from '@src/main/adapters/github-cli/feedback-issues'

const before = '2026-12-29T08:01:59Z'
const during = '2026-12-29T08:02:00Z'
const after = '2026-12-29T08:02:01Z'
const attemptedAt = Date.parse(during)
const foreignAuthor = { login: 'Lin', id: 17 }
const author = { id: 8, login: 'Ada' }
const post = { title: 'Rückmeldung', body: 'Erste\nzweite Zeile', author }
const url = (number: number) => `https://github.com/MichaelKayos/Minimap/issues/${number}`
const pullUrl = (number: number) => `https://github.com/MichaelKayos/Minimap/pull/${number}`
const link = (number: number) => ({ number, url: url(number) })
const candidate = (number: number, own = true) => ({ ...link(number), own })
const issue = (number: number, created_at = after) => ({
  number,
  created_at,
  html_url: url(number),
  user: author,
  title: post.title,
  body: post.body
})
const foreignIssue = (number: number) => ({ ...issue(number), user: foreignAuthor })
const different = (number: number) => ({ ...foreignIssue(number), title: 'Anders' })
const others = Array.from({ length: 20 }, (_, i) => different(i + 1))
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
    `repos/MichaelKayos/Minimap/issues?state=all&sort=created&direction=desc&per_page=20&page=${page}`
  ])

it('prüft Titel und Wortlaut und zählt keine Pull Requests', async () => {
  const value = [
    { ...foreignIssue(2), title: post.title + '!' },
    { ...foreignIssue(3), body: post.body + '!' },
    { ...foreignIssue(4), body: null },
    { ...foreignIssue(6), body: post.body + ' ' },
    { ...foreignIssue(7), body: post.body.replace('\n', '\r') },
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
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: null })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it('wertet einen Issue-Link mit PR-Kennzeichnung als widersprüchlich', async () => {
  const read = vi.fn(async () => ({ value: [{ ...issue(1), pull_request: {} }] }))
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
  expect(read).toHaveBeenCalledOnce()
})

it.each([18, 19])('bestätigt den Treffer nach einer kurzen Seite mit %s Einträgen zweimal', async (size) => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++)
    read
      .mockResolvedValueOnce({ value: others.slice(0, size) })
      .mockResolvedValueOnce({ value: [issue(21)] })
      .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: { number: 21, url: url(21) } })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 3, 1, 2, 3))
})

it('meldet nach einem Kontowechsel den exakten Treffer unter fremder Autor-ID als mehrdeutig', async () => {
  const foreign = foreignIssue(1)
  const read = vi.fn(async (path: string) => {
    const query = new URL(path, 'https://api.github.com/').searchParams
    return { value: query.get('creator') === author.login || query.get('page') !== '1' ? [] : [foreign] }
  })
  expect(await findIssue(post, read, attemptedAt)).toEqual({
    reason: 'ambiguous',
    fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
    candidates: [candidate(1, false)]
  })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it('sperrt einen exakten Treffer unter fremder Autor-ID auch neben einem Treffer des erwarteten Kontos', async () => {
  const foreign = { ...issue(1), user: { ...author, id: 17 } }
  const read = readShortScans([foreign, issue(2)])
  expect(await findIssue(post, read, attemptedAt)).toEqual({
    reason: 'ambiguous',
    fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
    candidates: [candidate(1, false), candidate(2)]
  })
})

it('bestätigt ein geschlossenes Issue auf der nächsten Seite nach einem zweiten vollständigen Durchgang', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++)
    read
      .mockResolvedValueOnce({ value: others })
      .mockResolvedValueOnce({ value: [{ ...issue(21), state: 'closed' }] })
      .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: { number: 21, url: url(21) } })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 3, 1, 2, 3))
})

it('bestätigt auch eine leere erste Seite im zweiten Durchgang', async () => {
  const read = vi.fn().mockResolvedValueOnce(empty).mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: null })
  expect(read.mock.calls).toEqual(pageCalls(1, 1))
})

it('bestätigt einen leeren Befund über mehrere Seiten nur nach einem zweiten vollständigen Durchgang', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++) read.mockResolvedValueOnce({ value: others }).mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: null })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it.each([
  [{ value: [different(23)] }, 'unavailable'],
  [{ value: [] }, 'unavailable'],
  [{ value: [issue(21)] }, 'unavailable'],
  [{ reason: 'offline' }, 'offline']
])('sperrt einen veränderten oder unvollständigen zweiten Durchgang (Fall %#)', async (last, reason) => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: others })
    .mockResolvedValueOnce({ value: [different(21)] })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: others })
    .mockResolvedValueOnce(last)
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason })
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
  if (reason === 'ambiguous') {
    read
      .mockResolvedValueOnce(empty)
      .mockResolvedValueOnce({ value: [...others.slice(0, 19), issue(20)] })
      .mockResolvedValueOnce(last)
      .mockResolvedValueOnce(empty)
    expect(await findIssue(post, read, attemptedAt)).toEqual({
      reason,
      fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
      candidates: [candidate(20), candidate(21)]
    })
  } else expect(await findIssue(post, read, attemptedAt)).toEqual({ reason })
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
  expect(await findIssue(post, async () => reply, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it('erkennt den Seitenversatz, wenn nach der ersten Seite das erste Issue verschwindet', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: others })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [...others.slice(1), issue(21)] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it('prüft den Seitenversatz auch nach einer kurzen Seite ohne Treffer', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: others.slice(0, 19) })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [...others.slice(1, 19), issue(21)] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it('sperrt bei einem zweiten Treffer, der nach einer Löschung auf die erste Seite rückt', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [...others.slice(0, 19), issue(20)] })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [...others.slice(1, 19), issue(20), issue(21)] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it('sperrt einen anderen Treffer bei derselben Folge von Issue-Nummern', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [...others.slice(0, 19), issue(20)] })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [issue(1), ...others.slice(1)] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it('sperrt einen gleich gebliebenen Treffer bei geänderter Nummernfolge', async () => {
  const firstPage = [...others.slice(0, 19), issue(20)]
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: firstPage })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: firstPage })
    .mockResolvedValueOnce({ value: [different(21)] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it('erkennt eine Beschreibung auch mit CRLF statt LF', async () => {
  const value = [{ ...issue(1), body: 'Erste\r\nzweite Zeile' }]
  const read = readShortScans(value)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: { number: 1, url: url(1) } })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it.each([
  { title: 'Anderer Titel' },
  { body: 'Überarbeitet' },
  { body: null },
  { title: 'Anderer Titel', body: 'Anderer Text' },
  { created_at: during }
])('sperrt bei möglicher Bearbeitung oder derselben Sekunde und nennt nur den Link (Fall %#)', async (change) => {
  const read = readShortScans([{ ...issue(12), ...change }])
  expect(await findIssue(post, read, attemptedAt)).toEqual({
    reason: 'ambiguous',
    fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
    candidates: [candidate(12)]
  })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it('lässt neben dem exakten Treffer ein weiteres Issue desselben Kontos offen', async () => {
  const read = readShortScans([issue(13), different(12), { ...issue(11, during), title: 'Andere Idee' }])
  expect(await findIssue(post, read, attemptedAt)).toEqual({
    reason: 'ambiguous',
    fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
    candidates: [candidate(13), candidate(11)]
  })
})

it('zählt ein älteres wortgleiches Issue nicht und beendet beide Durchgänge an der Zeitgrenze', async () => {
  const read = vi.fn().mockResolvedValue({ value: [issue(10, before)] })
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: null })
  expect(read.mock.calls).toEqual(pageCalls(1, 1))
})

it('liest nach einer kurzen Seite bis zur ersten älteren Erstellung und ordnet nur den neueren Treffer zu', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++)
    read
      .mockResolvedValueOnce({ value: [different(13)] })
      .mockResolvedValueOnce({ value: [issue(12), issue(11, before)] })
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: link(12) })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it.each([
  undefined,
  null,
  '',
  '2026-02-29T08:02:01Z',
  '2026-12-29T24:00:00Z',
  '2026-12-29',
  '2026-12-29T08:02:01',
  '2026-12-29T08:02:01+00:00',
  '2026-12-29T08:02:01.000Z',
  '2026-12-29T08:02:01Z\n'
])('verwirft eine ungültige GitHub-Zeit (Fall %#)', async (created_at) => {
  const read = readShortScans([{ ...different(1), created_at }])
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it.each([NaN, Infinity, attemptedAt + 1, -1000, 0, 8_640_000_000_001_000])(
  'sperrt ohne gültige Versuchssekunde (Fall %#)',
  async (timestamp) => {
    const read = readShortScans([different(1)])
    expect(await findIssue(post, read, timestamp)).toEqual({ reason: 'unavailable' })
    expect(read).not.toHaveBeenCalled()
  }
)

it('erkennt eine falsche Reihenfolge auch hinter der Zeitgrenze auf derselben Seite', async () => {
  const read = readShortScans([issue(1, before), issue(2, after)])
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it('verwirft eine neuere Erstellung auf der nächsten Seite', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++)
    read
      .mockResolvedValueOnce({ value: [{ ...different(2), created_at: during }] })
      .mockResolvedValueOnce({ value: [different(1)] })
      .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it.each([{ created_at: during }, { title: 'Geändert' }, { user: foreignAuthor }])(
  'verwirft einen veränderten Treffer trotz gleicher Nummer (Fall %#)',
  async (change) => {
    const read = vi
      .fn()
      .mockResolvedValueOnce({ value: [issue(2)] })
      .mockResolvedValueOnce(empty)
      .mockResolvedValueOnce({ value: [{ ...issue(2), ...change }] })
      .mockResolvedValueOnce(empty)
    expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
  }
)

const tooLarge = { reason: 'page-too-large' } as const
const pageOf = (path: string) => {
  const params = new URL(path, 'https://api.github.com/').searchParams
  return [Number(params.get('per_page')), Number(params.get('page'))] as const
}

it('findet hinter neun großen fremden Issues den Treffer trotz der Ausgabegrenze von 2 MiB', async () => {
  const rows = [
    ...others.slice(0, 9).map((row) => ({ ...row, body: '🙂'.repeat(60_000) })),
    issue(22),
    issue(21, before)
  ]
  const read = vi.fn(async (path: string) => {
    const [size, page] = pageOf(path)
    const value = rows.slice((page - 1) * size, page * size)
    return Buffer.byteLength(JSON.stringify(value)) > 2 * 1024 * 1024 ? tooLarge : { value }
  })
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: link(22) })
  expect(read.mock.calls.map(([path]) => pageOf(path))).toEqual([
    [20, 1],
    [10, 1],
    [5, 1],
    [5, 2],
    [5, 3],
    [5, 1],
    [5, 2],
    [5, 3]
  ])
})

it('sperrt, wenn hinter dem bestätigten Seitenende plötzlich eine übergroße Seite liegt', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [different(1)] })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [different(1)] })
    .mockResolvedValueOnce(tooLarge)
  for (let pass = 0; pass < 2; pass++)
    read.mockResolvedValueOnce({ value: [different(1)] }).mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
  expect(read.mock.calls.map(([path]) => pageOf(path))).toEqual([
    [20, 1],
    [20, 2],
    [20, 1],
    [20, 2]
  ])
})

it.each([true, false])(
  'lehnt ein plötzliches Ende statt einer übergroßen ersten Seite ab (Fall %#)',
  async (firstEmpty) => {
    const read = vi.fn()
    if (firstEmpty) read.mockResolvedValueOnce(empty)
    read.mockResolvedValueOnce(tooLarge).mockResolvedValue(empty)
    expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
  }
)

it('erkennt im zweiten Durchgang auch hinter einem Präfix, wenn die zu große Seite verschwindet', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [different(1)] })
    .mockResolvedValueOnce(tooLarge)
  for (let pass = 0; pass < 2; pass++)
    read.mockResolvedValueOnce({ value: [different(1)] }).mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it('vergisst beim Verkleinern keinen bereits gelesenen Treffer', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [issue(2)] })
    .mockResolvedValueOnce(tooLarge)
    .mockResolvedValue(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it.each([
  [{ value: [issue(2, before)] }, { value: null }],
  [{ value: [issue(2, before), issue(1, before)] }, { reason: 'unavailable' }],
  [tooLarge, { reason: 'unavailable' }]
])('verkleinert bis auf einen Eintrag und bleibt bei Übergröße gesperrt (Fall %#)', async (last, expected) => {
  const read = vi.fn(async (path: string) => (pageOf(path)[0] === 1 ? last : tooLarge))
  expect(await findIssue(post, read, attemptedAt)).toEqual(expected)
  const sizes = [20, 10, 5, 2, 1]
  if ('value' in expected) sizes.push(1)
  expect(read.mock.calls.map(([path]) => pageOf(path))).toEqual(sizes.map((size) => [size, 1]))
})

it('prüft beim Verkleinern bis zum ersten älteren Issue, auch wenn dahinter weniger Platz bleibt', async () => {
  const relevant = [...others.slice(0, 9), issue(21, before)]
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [...relevant, issue(22, before)] })
    .mockResolvedValueOnce(tooLarge)
    .mockResolvedValueOnce({ value: relevant })
    .mockResolvedValueOnce({ value: relevant })
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: null })
  expect(read.mock.calls.map(([path]) => pageOf(path))).toEqual([
    [20, 1],
    [20, 1],
    [10, 1],
    [10, 1]
  ])
})

it('erkennt beim Verkleinern ein nachträglich hinzugekommenes Issue', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce(tooLarge)
    .mockResolvedValueOnce({ value: [different(3)] })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [different(3)] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})

it('sucht bei alten Versuchen ohne Zeit vollständig und ordnet nie selbst zu', async () => {
  const read = readShortScans([issue(2, before)])
  expect(await findIssue(post, read, undefined)).toEqual({
    reason: 'ambiguous',
    fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
    candidates: [candidate(2)]
  })
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it('lässt die Suche auch bei einer stabilen großen Seite ohne passenden Treffer zu', async () => {
  const rows = others.slice(0, 9).map((row) => ({ ...row, body: '🙂'.repeat(60_000) }))
  const read = vi.fn(async (path: string) => {
    const [size, page] = pageOf(path)
    const value = rows.slice((page - 1) * size, page * size)
    return Buffer.byteLength(JSON.stringify(value)) > 2 * 1024 * 1024 ? tooLarge : { value }
  })
  expect(await findIssue(post, read, attemptedAt)).toEqual({ value: null })
  expect(read.mock.calls.map(([path]) => pageOf(path))).toEqual([
    [20, 1],
    [10, 1],
    [5, 1],
    [5, 2],
    [5, 3],
    [5, 1],
    [5, 2],
    [5, 3]
  ])
})

it('erkennt einen geänderten Treffer unter mehreren eigenen Issues auch bei gleicher Nummer und Autor-ID', async () => {
  const read = (title: string) =>
    readShortScans([
      { ...issue(42), title },
      { ...issue(41), title: 'weitere Rückmeldung' }
    ])
  const first = await findIssue(post, read('Fremder Text'), attemptedAt)
  const same = await findIssue(post, read('Fremder Text'), attemptedAt)
  const now = await findIssue(post, read(post.title), attemptedAt)
  expect(first).toEqual(same)
  expect(first).not.toEqual(now)
  expect(first).toEqual({
    reason: 'ambiguous',
    candidates: [candidate(42), candidate(41)],
    fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/)
  })
})

it('verwirft einen zweiten Durchgang auch bei einem weiterhin nicht wortgleichen eigenen Treffer mit neuem Text', async () => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [{ ...issue(42), title: 'A' }] })
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ value: [{ ...issue(42), title: 'B' }] })
    .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual({ reason: 'unavailable' })
})
