/** Dateinamen für die Suche vom Handy (remote-control/246): ein Index je Projekt, nur solange jemand sucht. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fileFinder } from '@src/main/device-sessions/file-finder'
import type { MentionPlaces } from '@src/main/ports/mention-places'
import { absolutePath } from '@src/shared/brands'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())
const root = absolutePath('/root')
const chunk = (files: string[]) => ({ files, done: false, truncated: false, unreadable: 0 })
const names = ({ hits }: { hits: { path: string }[] }) => hits.map(({ path }) => path)

it('wartet kurz, nennt dann, was es schon gibt, und liest einmal für mehrere Suchen', async () => {
  let more = (): void => {}
  const files = vi.fn<MentionPlaces['files']>(async (_root, report) => {
    report(chunk(['a.ts']))
    await new Promise<void>((resolve) => (more = resolve))
    report(chunk(['b.ts']))
  })
  const { find } = fileFinder(files)
  const [first, second] = [find(root, ''), find(root, 'a')]
  await vi.advanceTimersByTimeAsync(150)
  expect(await first).toMatchObject({ pending: true, hits: [{ path: 'a.ts' }] })
  expect(names(await second)).toEqual(['a.ts'])
  more()
  const third = await find(root, 'b')
  expect([names(third), third.pending]).toEqual([['b.ts'], false])
  expect(files).toHaveBeenCalledTimes(1)
})

it('vergisst den Index nach einer Minute Ruhe, liest dann neu und hört mit der Freigabe auf', async () => {
  const signals: AbortSignal[] = []
  const files = vi.fn<MentionPlaces['files']>(async (_root, report, signal) => {
    signals.push(signal)
    report(chunk([`${signals.length}.ts`]))
  })
  const { find, dispose } = fileFinder(files)
  await find(root, '')
  await vi.advanceTimersByTimeAsync(59_000)
  expect(names(await find(root, ''))).toEqual(['1.ts'])
  await vi.advanceTimersByTimeAsync(60_000)
  expect(signals[0]!.aborted).toBe(true)
  expect(names(await find(root, ''))).toEqual(['2.ts'])
  dispose()
  expect(signals[1]!.aborted).toBe(true)
})

it('versucht es nach einem Fehler neu', async () => {
  const files = vi.fn<MentionPlaces['files']>().mockRejectedValueOnce(Error('weg')).mockResolvedValue()
  const { find } = fileFinder(files)
  expect(await find(root, '')).toMatchObject({ hits: [], pending: false })
  await find(root, '')
  expect(files).toHaveBeenCalledTimes(2)
})
