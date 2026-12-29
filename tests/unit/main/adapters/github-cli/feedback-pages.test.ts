/** Seitenwechsel und kleinere Seiten müssen auch bei großen Rückmeldungen eine vollständige Suche belegen. */
import { expect, it, vi } from 'vitest'
import { findIssue } from '@src/main/adapters/github-cli/feedback-issues'
import {
  before,
  attemptedAt,
  post,
  candidate,
  selection,
  issue,
  different,
  others,
  empty,
  readShortScans
} from './feedback-issues.testutil'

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
  expect(await findIssue(post, read, attemptedAt)).toEqual(selection(candidate(22)))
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
  [{ value: [issue(2, before)] }, selection()],
  [{ value: [issue(2, before), issue(1, before)] }, { reason: 'unavailable' }],
  [tooLarge, { reason: 'unavailable' }]
])('verkleinert bis auf einen Eintrag und bleibt bei Übergröße gesperrt (Fall %#)', async (last, expected) => {
  const read = vi.fn(async (path: string) => (pageOf(path)[0] === 1 ? last : tooLarge))
  expect(await findIssue(post, read, attemptedAt)).toEqual(expected)
  const sizes = [20, 10, 5, 2, 1]
  if ('candidates' in expected) sizes.push(1)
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
  expect(await findIssue(post, read, attemptedAt)).toEqual(selection())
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

it('beginnt ohne belegte Versuchszeit auch bei vorhandenem Treffer keine Suche', async () => {
  const read = readShortScans([issue(2, before)])
  expect(await findIssue(post, read, Date.parse(''))).toEqual({ reason: 'unavailable' })
  expect(read).not.toHaveBeenCalled()
})

it('lässt die Suche auch bei einer stabilen großen Seite ohne passenden Treffer zu', async () => {
  const rows = others.slice(0, 9).map((row) => ({ ...row, body: '🙂'.repeat(60_000) }))
  const read = vi.fn(async (path: string) => {
    const [size, page] = pageOf(path)
    const value = rows.slice((page - 1) * size, page * size)
    return Buffer.byteLength(JSON.stringify(value)) > 2 * 1024 * 1024 ? tooLarge : { value }
  })
  expect(await findIssue(post, read, attemptedAt)).toEqual(selection())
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
