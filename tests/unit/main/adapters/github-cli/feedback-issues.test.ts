/** Nur eine vollständige Suche liefert Vorschläge für die Entscheidung des Nutzers. */
import { expect, it, vi } from 'vitest'
import { findIssue } from '@src/main/adapters/github-cli/feedback-issues'
import {
  before,
  during,
  after,
  attemptedAt,
  foreignAuthor,
  author,
  post,
  url,
  pullUrl,
  candidate,
  foreignCandidate,
  selection,
  issue,
  foreignIssue,
  different,
  others,
  empty,
  readShortScans
} from './feedback-issues.testutil'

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
  expect(await findIssue(post, read, attemptedAt)).toEqual(selection())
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
  expect(await findIssue(post, read, attemptedAt)).toEqual(selection(candidate(21)))
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 3, 1, 2, 3))
})

it('nennt beim wortgleichen fremden Issue den geprüften Login', async () => {
  const foreign = foreignIssue(1)
  const read = vi.fn(async (path: string) => {
    const query = new URL(path, 'https://api.github.com/').searchParams
    return { value: query.get('creator') === author.login || query.get('page') !== '1' ? [] : [foreign] }
  })
  expect(await findIssue(post, read, attemptedAt)).toStrictEqual(selection(foreignCandidate(1)))
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it.each([{ id: 17 }, { id: 17, login: '@Lin' }])(
  'verwirft ein wortgleiches fremdes Issue ohne gültigen Login (Fall %#)',
  async (user) => {
    const read = readShortScans([{ ...foreignIssue(1), user }])
    expect(await findIssue(post, read, attemptedAt)).toStrictEqual({ reason: 'unavailable' })
  }
)

it('zeigt ein wortgleiches fremdes Issue nach allen eigenen an, auch bei gleichem Login', async () => {
  const foreign = { ...issue(1), user: { ...author, id: 17 } }
  const read = readShortScans([foreign, { ...issue(3), body: null }, issue(2)])
  expect(await findIssue(post, read, attemptedAt)).toStrictEqual(
    selection(candidate(2), candidate(3, false), foreignCandidate(1, author.login))
  )
})

it('braucht den Login nur für einen wortgleichen fremden Vorschlag', async () => {
  const value = [
    { ...different(1), user: { id: 17, login: 2 } },
    { ...issue(2), user: { id: author.id } },
    { ...issue(3, before), user: { id: 17 } }
  ]
  const read = vi.fn().mockResolvedValue({ value })
  expect(await findIssue(post, read, attemptedAt)).toStrictEqual(selection(candidate(2)))
  expect(read.mock.calls).toEqual(pageCalls(1, 1))
})

it('bestätigt ein geschlossenes Issue auf der nächsten Seite nach einem zweiten vollständigen Durchgang', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++)
    read
      .mockResolvedValueOnce({ value: others })
      .mockResolvedValueOnce({ value: [{ ...issue(21), state: 'closed' }] })
      .mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual(selection(candidate(21)))
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 3, 1, 2, 3))
})

it('stellt wortgleiche eigene Issues vor die übrigen und erhält die Reihenfolge jeder Gruppe', async () => {
  const read = readShortScans([
    { ...issue(8), title: 'Neuer' },
    issue(3),
    issue(7),
    { ...issue(2, during), body: null },
    issue(1, during)
  ])
  expect(await findIssue(post, read, attemptedAt)).toStrictEqual(
    selection(candidate(3), candidate(7), candidate(1), candidate(8, false), candidate(2, false))
  )
})

it('liefert nach zwei leeren ersten Seiten eine leere Auswahl mit Prüfwert', async () => {
  const read = vi.fn().mockResolvedValueOnce(empty).mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toStrictEqual(selection())
  expect(read.mock.calls).toEqual(pageCalls(1, 1))
})

it('bestätigt einen leeren Befund über mehrere Seiten nur nach einem zweiten vollständigen Durchgang', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++) read.mockResolvedValueOnce({ value: others }).mockResolvedValueOnce(empty)
  expect(await findIssue(post, read, attemptedAt)).toEqual(selection())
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
  [{ value: [issue(21)] }, undefined],
  [{ value: others }, 'unavailable'],
  [{ value: [{}] }, 'unavailable'],
  [{ reason: 'rate-limit' }, 'rate-limit']
])('prüft auch nach einem Treffer die Folgeseite (Fall %#)', async (last, reason) => {
  const read = vi
    .fn()
    .mockResolvedValueOnce({ value: [...others.slice(0, 19), issue(20)] })
    .mockResolvedValueOnce(last)
  if (reason === undefined) {
    read
      .mockResolvedValueOnce(empty)
      .mockResolvedValueOnce({ value: [...others.slice(0, 19), issue(20)] })
      .mockResolvedValueOnce(last)
      .mockResolvedValueOnce(empty)
    expect(await findIssue(post, read, attemptedAt)).toStrictEqual(selection(candidate(20), candidate(21)))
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
  expect(await findIssue(post, read, attemptedAt)).toEqual(selection(candidate(1)))
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it.each([
  { title: 'Anderer Titel' },
  { body: 'Überarbeitet' },
  { body: null },
  { title: 'Anderer Titel', body: 'Anderer Text' },
  { created_at: during }
])('bietet eigene Issues auch bei Bearbeitung oder in derselben Sekunde zur Wahl an (Fall %#)', async (change) => {
  const read = readShortScans([{ ...issue(12), ...change }])
  expect(await findIssue(post, read, attemptedAt)).toStrictEqual(selection(candidate(12, 'created_at' in change)))
  expect(read.mock.calls).toEqual(pageCalls(1, 2, 1, 2))
})

it('bietet neben dem exakten Treffer ein weiteres Issue desselben Kontos zur Wahl an', async () => {
  const read = readShortScans([issue(13), different(12), { ...issue(11, during), title: 'Andere Idee' }])
  expect(await findIssue(post, read, attemptedAt)).toStrictEqual(selection(candidate(13), candidate(11, false)))
})

it('zählt ein älteres wortgleiches Issue nicht und beendet beide Durchgänge an der Zeitgrenze', async () => {
  const read = vi.fn().mockResolvedValue({ value: [issue(10, before)] })
  expect(await findIssue(post, read, attemptedAt)).toEqual(selection())
  expect(read.mock.calls).toEqual(pageCalls(1, 1))
})

it('liest nach einer kurzen Seite bis zur ersten älteren Erstellung und schlägt nur den neueren Treffer vor', async () => {
  const read = vi.fn()
  for (let pass = 0; pass < 2; pass++)
    read
      .mockResolvedValueOnce({ value: [different(13)] })
      .mockResolvedValueOnce({ value: [issue(12), issue(11, before)] })
  expect(await findIssue(post, read, attemptedAt)).toEqual(selection(candidate(12)))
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
  expect(first).toStrictEqual(selection(candidate(42, false), candidate(41, false)))
  expect(now).toStrictEqual(selection(candidate(42), candidate(41, false)))
  const edited = await findIssue(post, read('Nochmals geändert'), attemptedAt)
  expect(edited).toStrictEqual(selection(candidate(42, false), candidate(41, false)))
  expect(edited).not.toEqual(first)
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

it('ändert den Prüfwert bei einem neuen Login des wortgleichen fremden Autors', async () => {
  const read = (login: string) => readShortScans([{ ...foreignIssue(42), user: { ...foreignAuthor, login } }])
  const first = await findIssue(post, read('Lin'), attemptedAt)
  const renamed = await findIssue(post, read('Leo'), attemptedAt)
  expect(first).toStrictEqual(selection(foreignCandidate(42, 'Lin')))
  expect(renamed).toStrictEqual(selection(foreignCandidate(42, 'Leo')))
  if ('candidates' in first && 'candidates' in renamed) expect(first.fingerprint).not.toBe(renamed.fingerprint)
})
