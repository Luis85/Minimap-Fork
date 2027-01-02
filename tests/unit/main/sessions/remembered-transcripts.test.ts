/**
 * Was die Liste je Session merkt (remote-control/350): Ohne Änderung liest sie keinen Verlauf, eine Änderung liest nur die
 * gemeldete Session und wer mit ihr verbunden ist, und beide Wege ergeben immer dieselbe Liste.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ActivityWatch } from '@src/main/sessions/activity'
import type { LocatedSession, TranscriptIndex, TranscriptSummary } from '@src/main/ports/claude-data'
import { rememberTranscripts } from '@src/main/sessions/remembered-transcripts'
import { sessionsOf } from '@src/main/sessions/session-list'
import { absolutePath, type SessionId } from '@src/shared/brands'
import { fakeDesktopArchive, fakeTranscriptIndex } from '@tests/fakes/claude-data'
import { sid } from '@tests/fakes/session-id'
import { sessionsWithFakes } from '@tests/fakes/sessions'

const ROOT = absolutePath('/projekte/nordlicht')
const ids = Array.from({ length: 12 }, (_, at) => sid(`s${at}`))

interface Transcript extends TranscriptSummary {
  at: number
  clearedFrom?: SessionId | undefined
  subagents: number
}

/** Verläufe im Speicher; `reads` zählt je Session, wie oft einer gelesen wurde. */
function world() {
  const files = new Map<SessionId, Transcript>(ids.map((id, at) => [id, { at, subagents: 0, lastMessage: 'Anfang' }]))
  const reads: SessionId[] = []
  async function read<T>(id: SessionId, value: (file: Transcript) => T): Promise<T | undefined> {
    reads.push(id)
    const file = files.get(id)
    return file && value(file)
  }
  const index: TranscriptIndex = {
    ...fakeTranscriptIndex(),
    modifiedAt: (id) => files.get(id)?.at,
    neighboursOf: () => [...files.keys()],
    summaryOf: async (id) =>
      (await read(id, ({ at: _at, clearedFrom: _from, subagents: _count, ...summary }) => summary)) ?? {},
    clearedFrom: (id) => read(id, (file) => file.clearedFrom),
    subagentsOf: async (list) => {
      const found = await Promise.all(list.map((id) => read(id, (file) => file.subagents)))
      const count = found.reduce<number>((sum, one) => sum + (one ?? 0), 0)
      return Array.from({ length: count }, (_, at) => ({ id: `a${at}`, meta: { name: `Agent ${at}`, ended: true } }))
    }
  }
  const activity = {
    inBackground: () => [],
    // Nur eine Session, die nirgends läuft, geht in ihrer Fortsetzung auf.
    activityOf: () => ({ status: 'ended', location: 'nowhere' }),
    clearedFrom: () => undefined,
    firstStartOf: () => undefined
  } as unknown as ActivityWatch
  const listOf = (from: TranscriptIndex) => {
    const all: LocatedSession[] = [...files].map(([sessionId, { at }]) => ({
      ...{ sessionId, cwd: ROOT, summary: sessionId, lastModified: at, createdAt: ids.indexOf(sessionId) }
    }))
    return sessionsOf({ path: ROOT, roots: [] }, all, from, fakeDesktopArchive(), activity)
  }
  return { files, reads, index, listOf }
}

/** Zufall, der sich mit seinem Anfang wiederholen lässt. */
function numbers(seed: number) {
  let state = seed
  return (below: number): number => {
    state = (state * 48_271) % 2_147_483_647
    return state % below
  }
}

afterEach(() => vi.useRealTimers())

it('liest ohne Änderung keinen Verlauf und nach einer nur den gemeldeten', async () => {
  const { files, reads, index, listOf } = world()
  const remembered = rememberTranscripts(index)
  await listOf(remembered)
  expect(new Set(reads)).toEqual(new Set(ids))
  reads.length = 0
  await listOf(remembered)
  expect(reads).toEqual([])
  files.set(ids[3]!, { at: 99, subagents: 1, lastMessage: 'Neu' })
  remembered.forget({ kind: 'append', sessionId: ids[3]! })
  const rows = await listOf(remembered)
  expect(new Set(reads)).toEqual(new Set([ids[3]]))
  expect(rows.find(({ id }) => id === ids[3])).toMatchObject({ lastMessage: 'Neu', lastActivity: 99 })
})

it('liest mit der gemeldeten Session auch, was sie fortsetzt', async () => {
  const { files, reads, index, listOf } = world()
  files.set(ids[1]!, { ...files.get(ids[1]!)!, clearedFrom: ids[0] })
  const remembered = rememberTranscripts(index)
  await listOf(remembered)
  reads.length = 0
  files.set(ids[0]!, { ...files.get(ids[0]!)!, subagents: 2 })
  remembered.forget({ kind: 'subagents', sessionId: ids[0]! })
  const rows = await listOf(remembered)
  expect(rows.find(({ id }) => id === ids[1])?.subagents).toHaveLength(2)
  expect(new Set(reads)).toEqual(new Set([ids[0], ids[1]]))
})

it.each([undefined, { kind: 'ambiguous', sessionId: ids[0]! } as const])(
  'liest bei einer unbestimmten Meldung alles neu: %j',
  async (change) => {
    const { reads, index, listOf } = world()
    const remembered = rememberTranscripts(index)
    await listOf(remembered)
    reads.length = 0
    remembered.forget(change)
    await listOf(remembered)
    expect(new Set(reads)).toEqual(new Set(ids))
  }
)

it('merkt sich weder einen Fehlschlag noch eine Session ohne Verlauf', async () => {
  const { files, index } = world()
  const summaryOf = vi.fn(index.summaryOf).mockRejectedValueOnce(new Error('gesperrt'))
  const remembered = rememberTranscripts({ ...index, summaryOf })
  await expect(remembered.summaryOf(ids[0]!)).rejects.toThrow()
  expect(await remembered.summaryOf(ids[0]!)).toMatchObject({ lastMessage: 'Anfang' })
  const later = sid('später')
  expect(await remembered.summaryOf(later)).toEqual({})
  files.set(later, { at: 1, subagents: 0, lastMessage: 'Da' })
  expect(await remembered.summaryOf(later)).toMatchObject({ lastMessage: 'Da' })
})

it('`fresh` liest am Gemerkten vorbei, und danach gilt das Neue', async () => {
  const { files, index } = world()
  const remembered = rememberTranscripts(index)
  await remembered.summaryOf(ids[0]!)
  files.set(ids[0]!, { at: 5, subagents: 0, lastMessage: 'Neu' })
  expect(await remembered.summaryOf(ids[0]!)).toMatchObject({ lastMessage: 'Anfang' })
  expect(await remembered.summaryOf(ids[0]!, { fresh: true })).toMatchObject({ lastMessage: 'Neu' })
  expect(await remembered.summaryOf(ids[0]!)).toMatchObject({ lastMessage: 'Neu' })
})

/** Ändert oder entfernt einen Verlauf und nennt die Meldung dazu. */
function changeAtRandom(files: ReturnType<typeof world>['files'], pick: (below: number) => number, step: number) {
  const id = ids[pick(ids.length)]!
  const other = ids[pick(ids.length)]!
  if (files.has(id) && pick(6) === 0) {
    files.delete(id)
    return { kind: 'removed', sessionId: id } as const
  }
  files.set(id, {
    at: step,
    subagents: pick(3),
    lastMessage: `Schritt ${step}`,
    ...(pick(4) === 0 && other < id && { clearedFrom: other }),
    ...(pick(4) === 0 && other > id && { continuedIn: other })
  })
  return { kind: 'metadata', sessionId: id } as const
}

it.each([1, 2, 3, 4])(
  'ergibt nach zufälligen Änderungen dieselbe Liste wie ganz neu gelesen (Lauf %i)',
  async (run) => {
    const { files, index, listOf } = world()
    const pick = numbers(run)
    const remembered = rememberTranscripts(index)
    for (let step = 0; step < 150; step++) {
      remembered.forget(changeAtRandom(files, pick, step))
      // Nicht nach jeder Änderung liest jemand.
      if (pick(3)) expect(await listOf(remembered)).toEqual(await listOf(index))
    }
  }
)

describe('Durchgänge', () => {
  it('wer gleichzeitig fragt, wartet auf denselben; nach einer Änderung beginnt ein neuer', async () => {
    vi.useFakeTimers()
    const { sessions, changed } = sessionsWithFakes(() => [])
    const [first, second] = [sessions.environmentSessions(ROOT), sessions.environmentSessions(ROOT)]
    const [a, b] = await Promise.all([first, second])
    expect(a).toBe(b)
    const third = sessions.environmentSessions(ROOT)
    changed({ kind: 'append', sessionId: ids[0]! })
    const fourth = sessions.environmentSessions(ROOT)
    expect(await third).not.toBe(await fourth)
    sessions.dispose()
  })

  it('liest je Durchgang nur neu, was der Wächter nannte, und nach `invalidateSessionMetadata` alles', async () => {
    vi.useFakeTimers()
    const listed = ids.slice(0, 3).map((sessionId) => ({ sessionId, cwd: ROOT, summary: 'Alt', lastModified: 1 }))
    const { sessions, transcripts, changed } = sessionsWithFakes(
      () => [],
      async () => listed
    )
    vi.spyOn(transcripts, 'modifiedAt').mockReturnValue(1)
    const read = vi.spyOn(transcripts, 'summaryOf')
    const readNow = async () => {
      read.mockClear()
      await sessions.environmentSessions(ROOT)
      return [...new Set(read.mock.calls.map(([id]) => id))].toSorted()
    }
    expect(await readNow()).toEqual(ids.slice(0, 3))
    changed({ kind: 'append', sessionId: ids[1]! })
    expect(await readNow()).toEqual([ids[1]])
    sessions.invalidateSessionMetadata()
    expect(await readNow()).toEqual(ids.slice(0, 3))
    sessions.dispose()
  })
})
