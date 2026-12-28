/** Abschalten des Studios vor, während und nach der Eingabe eines Auftrags (erweiterungen/36). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createHandoffJournal } from '@src/main/adapters/app-data/handoff-journal'
import { createHandoffQueue } from '@src/main/studio'
import { noteText } from '@src/main/studio/note-file'
import { absolutePath } from '@src/shared/brands'
import type { ListedNow } from '@src/shared/sessions/listed-activity'
import { handoffPath } from '@src/shared/studio/handoff'
import { prototypeText } from '@src/shared/studio/prototype-file'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'
import { deferred } from '@tests/support/deferred'
import { documentWords } from '@tests/support/studio-document'

const env = absolutePath('/projekt')
const session = sid('kunde-1')
const id = 'ho-01m9k10000000000aa'
const path = handoffPath(id, '')
const prototype = 'pr-01m9fh5nt0garhjtdh'
const note = 'an-01m9j631vryj1tbam6'
const createdAt = '2026-12-12T10:00:00.000Z'
const free: ListedNow = { status: 'free', location: 'background' }
const recipients = [{ id: session, cwd: env }]
const stopped = { reason: 'failed' }
const prompt = documentWords('de').prompt(path)

function setup() {
  const text = noteText({
    id: note,
    prototype,
    createdAt,
    revision: 1,
    route: '/',
    viewport: { width: 800, height: 600 },
    review: 'open',
    area: { x: 10, y: 10, width: 80, height: 40 },
    comment: 'Mehr Abstand.'
  })!
  const source = prototypeText({ id: prototype, name: 'Liste', createdAt, source: null })!
  const files = memoryFiles({
    [`.minimap/studio/prototypes/${prototype}.json`]: source,
    [`.minimap/studio/notes/${note}.md`]: text
  })
  const items = [{ note, no: '01', version: files.hash.sha256OfText(text) }]
  const journal = createHandoffJournal(memoryAppData().appData)
  const sessionsOf = vi.fn(async () => recipients)
  const listedNow = vi.fn<() => Promise<ListedNow>>(async () => free)
  const listedAfresh = vi.fn(async () => free)
  const beginTyping = vi.fn(() => true)
  const endTyping = vi.fn()
  const changed = vi.fn()
  const pause = vi.fn(async () => {})
  const written: string[] = []
  const terminal = {
    write(data: string) {
      written.push(data)
      return true
    },
    async screen() {
      const line = '─'.repeat(30)
      const input = written.at(-1) ?? ''
      const rows = [line, `❯ ${input}`, line].map((text) => ({ text, solid: text }))
      return { rows, cursorRow: 1, cursorColumn: input.length + 2 }
    }
  }
  const queue = createHandoffQueue({
    files,
    journal,
    sessionsOf,
    listedNow,
    listedAfresh,
    terminalOf: () => terminal,
    beginTyping,
    endTyping,
    isChanging: () => false,
    words: () => documentWords('de'),
    now: () => new Date(createdAt),
    platform: 'posix',
    changed,
    pause,
    log: { error: vi.fn() }
  })
  function held() {
    journal.put(env, {
      id,
      prototype,
      session,
      state: 'held',
      notes: [note],
      path,
      where: 'window',
      updatedAt: createdAt
    })
  }
  const send = () => queue.send(env, { id, prototype, items, instruction: 'Abstand ändern.' }, session)
  const deliver = () => queue.deliver(env, id)
  function inactive() {
    expect(queue.runningKeys()).toEqual([])
    expect(queue.pending(env, prototype, session)).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  }
  return {
    queue,
    files,
    journal,
    sessionsOf,
    listedNow,
    listedAfresh,
    beginTyping,
    endTyping,
    changed,
    pause,
    written,
    held,
    send,
    deliver,
    inactive
  }
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it.each(['send', 'deliver'] as const)(
  '%s zählt schon beim Prüfen der Session und endet mit dem Studio',
  async (action) => {
    const test = setup()
    const { queue, sessionsOf, journal, files, inactive } = test
    if (action === 'deliver') test.held()
    const before = journal.of(env)
    const check = deferred<typeof recipients>()
    sessionsOf.mockReturnValue(check.promise)
    const first = test[action]()
    const keys = queue.runningKeys()
    const second = test[action]()
    expect(sessionsOf).toHaveBeenCalledOnce()
    expect(keys).toHaveLength(1)
    expect(queue.runningKeys()).toEqual(keys)
    expect(queue.running()).toBe(1)
    expect(queue.pending(env, prototype, session)).toBe(true)
    queue.dispose()
    inactive()
    check.resolve(recipients)
    expect(await Promise.all([first, second])).toEqual([stopped, stopped])
    inactive()
    expect(test.changed).not.toHaveBeenCalled()
    expect(test.listedNow).not.toHaveBeenCalled()
    expect(test.beginTyping).not.toHaveBeenCalled()
    expect(test.written).toEqual([])
    expect(journal.of(env)).toEqual(before)
    expect(files.contents().has(path)).toBe(false)
  }
)

it('zählt beim erneuten Prüfen eines wartenden Auftrags dieselbe Kennung nur einmal', async () => {
  const { queue, send, deliver, listedNow, sessionsOf, inactive, written } = setup()
  listedNow.mockResolvedValue({ status: 'running', location: 'background' })
  expect(await send()).toEqual({ ok: true, state: 'waiting' })
  const keys = queue.runningKeys()
  const check = deferred<typeof recipients>()
  sessionsOf.mockReturnValue(check.promise)
  const sending = deliver()
  expect(keys).toHaveLength(1)
  expect(queue.runningKeys()).toEqual(keys)
  queue.dispose()
  check.resolve(recipients)
  expect(await sending).toEqual(stopped)
  expect(written).toEqual([])
  inactive()
})

it('nimmt nach dem Abschalten auch zu einer bekannten Kennung keine Aktion mehr an', async () => {
  const { queue, send, deliver, held, inactive, sessionsOf, journal } = setup()
  held()
  queue.dispose()
  expect(await send()).toEqual(stopped)
  expect(await deliver()).toEqual(stopped)
  expect(queue.hold(env, id)).toEqual(stopped)
  expect(queue.discard(env, id)).toEqual(stopped)
  expect(sessionsOf).not.toHaveBeenCalled()
  expect(journal.of(env)).toMatchObject([{ id, state: 'held' }])
  inactive()
})

it.each(['vor', 'nach'] as const)(
  'Abschalten %s dem exklusiven Anlegen hinterlässt keine verwaiste Datei',
  async (when) => {
    const { files, queue, send, journal, written, changed, inactive } = setup()
    const ready = deferred<void>()
    const resume = deferred<void>()
    const create = files.createExclusive
    files.createExclusive = async (folder, entry, text, canPublish) => {
      const saved = when === 'nach' ? await create(folder, entry, text) : undefined
      ready.resolve()
      await resume.promise
      if (saved) return saved
      return canPublish && !(await canPublish()) ? { reason: 'changed' } : create(folder, entry, text)
    }
    const sending = send()
    expect(await Promise.race([ready.promise, sending])).toBeUndefined()
    expect(queue.running()).toBe(1)
    queue.dispose()
    resume.resolve()
    expect(await sending).toEqual(stopped)
    expect(files.contents().has(path)).toBe(when === 'nach')
    expect(journal.of(env)).toMatchObject(when === 'nach' ? [{ id, path, state: 'held', notes: [note] }] : [])
    expect(changed).not.toHaveBeenCalled()
    expect(written).toEqual([])
    inactive()
  }
)

it.each(['Verweis', 'Enter'] as const)(
  'Abschalten vor dem %s beendet die Eingabe ohne weitere Tasten',
  async (step) => {
    const { queue, held, deliver, written, beginTyping, endTyping, listedAfresh, pause, inactive } = setup()
    held()
    const entered = deferred<void>()
    const resume = deferred<void>()
    const wait = () => {
      entered.resolve()
      return resume.promise
    }
    if (step === 'Verweis') {
      listedAfresh.mockImplementation(async () => {
        await wait()
        return free
      })
    } else pause.mockImplementation(wait)
    const sending = deliver()
    expect(await Promise.race([entered.promise, sending])).toBeUndefined()
    expect(beginTyping).toHaveBeenCalledExactlyOnceWith(session)
    queue.dispose()
    resume.resolve()
    expect(await sending).toEqual(stopped)
    expect(written).toEqual(step === 'Verweis' ? [] : [prompt])
    expect(queue.of(env)).toMatchObject([{ id, state: 'held' }])
    expect(endTyping).toHaveBeenCalledExactlyOnceWith(session)
    inactive()
  }
)

it('nach Enter bleibt die Zustellung verbucht, auch wenn die Freigabe der Eingabe das Studio abbaut', async () => {
  const { queue, send, endTyping, written, journal, inactive } = setup()
  endTyping.mockImplementation(() => queue.dispose())
  expect(await send()).toEqual(stopped)
  expect(written).toEqual([prompt, '\r'])
  expect(endTyping).toHaveBeenCalledExactlyOnceWith(session)
  expect(journal.of(env)).toMatchObject([{ id, state: 'sent' }])
  inactive()
})

it('ohne Abschalten geht ein doppelt angeforderter Auftrag genau einmal hinaus', async () => {
  const { held, deliver, journal, written, endTyping, inactive } = setup()
  held()
  const sent = { ok: true, state: 'sent' }
  expect(await Promise.all([deliver(), deliver()])).toEqual([sent, sent])
  expect(written).toEqual([prompt, '\r'])
  expect(endTyping).toHaveBeenCalledExactlyOnceWith(session)
  expect(journal.of(env)).toMatchObject([{ id, state: 'sent' }])
  inactive()
})

it.each(['hold', 'discard'] as const)(
  '%s beendet auch die laufende Vorprüfung eines wartenden Auftrags',
  async (action) => {
    const { queue, send, deliver, listedNow, sessionsOf, written, beginTyping, inactive } = setup()
    listedNow.mockResolvedValue({ status: 'running', location: 'background' })
    expect(await send()).toEqual({ ok: true, state: 'waiting' })
    const check = deferred<typeof recipients>()
    sessionsOf.mockReturnValue(check.promise)
    const sending = deliver()
    const state = action === 'hold' ? 'held' : 'discarded'
    expect(queue[action](env, id)).toEqual({ ok: true, state })
    inactive()
    listedNow.mockResolvedValue(free)
    check.resolve(recipients)
    expect(await sending).toEqual({ ok: true, state })
    expect(queue.of(env)).toMatchObject([{ id, state }])
    expect(beginTyping).not.toHaveBeenCalled()
    expect(written).toEqual([])
    inactive()
  }
)

it('die alte Vorprüfung entfernt beim Aufräumen nicht den nächsten Klick', async () => {
  const { queue, send, deliver, listedNow, sessionsOf, written, inactive } = setup()
  listedNow.mockResolvedValue({ status: 'running', location: 'background' })
  expect(await send()).toEqual({ ok: true, state: 'waiting' })
  const previous = queue.runningKeys()
  const oldCheck = deferred<typeof recipients>()
  const newCheck = deferred<typeof recipients>()
  sessionsOf.mockReturnValueOnce(oldCheck.promise).mockReturnValueOnce(newCheck.promise)
  const first = deliver()
  expect(queue.hold(env, id)).toEqual({ ok: true, state: 'held' })
  const second = deliver()
  const current = queue.runningKeys()
  expect(current).toHaveLength(1)
  expect(current).not.toEqual(previous)
  listedNow.mockResolvedValue(free)
  oldCheck.resolve(recipients)
  expect(await first).toEqual({ ok: true, state: 'held' })
  expect(queue.runningKeys()).toEqual(current)
  expect(queue.of(env)).toMatchObject([{ id, state: 'held' }])
  expect(written).toEqual([])
  newCheck.resolve(recipients)
  expect(await second).toEqual({ ok: true, state: 'sent' })
  expect(written).toEqual([prompt, '\r'])
  inactive()
})

it.each(['Verweis', 'Enter'] as const)('erneutes Senden vor dem %s wartet auf die vorige Eingabe', async (step) => {
  const { queue, held, deliver, listedNow, listedAfresh, pause, changed, beginTyping, endTyping, written, inactive } =
    setup()
  held()
  const entered = deferred<void>()
  const release = deferred<void>()
  const wait = async () => {
    entered.resolve()
    await release.promise
  }
  if (step === 'Verweis') {
    listedAfresh.mockImplementationOnce(async () => {
      await wait()
      return free
    })
  } else pause.mockImplementationOnce(wait)
  const first = deliver()
  expect(await Promise.race([entered.promise, first])).toBeUndefined()
  const previous = queue.runningKeys()
  expect(queue.hold(env, id)).toEqual({ ok: true, state: 'held' })
  expect(queue.runningKeys()).toEqual([])

  const waiting = deferred<void>()
  changed.mockImplementationOnce(() => waiting.resolve())
  const nextEntered = deferred<void>()
  const nextCheck = deferred<ListedNow>()
  listedAfresh.mockImplementation(() => {
    nextEntered.resolve()
    return nextCheck.promise
  })
  const second = deliver()
  const current = queue.runningKeys()
  expect(current).toHaveLength(1)
  expect(current).not.toEqual(previous)
  expect(await Promise.race([waiting.promise, second])).toBeUndefined()
  expect(queue.of(env)).toMatchObject([{ id, state: 'waiting' }])
  expect(beginTyping).toHaveBeenCalledOnce()
  expect(endTyping).not.toHaveBeenCalled()

  release.resolve()
  expect(await first).toEqual({ ok: true, state: 'held' })
  expect(await Promise.race([nextEntered.promise, second])).toBeUndefined()
  expect(queue.runningKeys()).toEqual(current)
  expect(endTyping).toHaveBeenCalledOnce()
  expect(written).toEqual(step === 'Verweis' ? [] : [prompt])
  // Nach diesem Versuch soll das automatische Nachsehen keine weitere Eingabe beginnen.
  listedNow.mockResolvedValue({ status: 'running', location: 'background' })
  nextCheck.resolve(free)
  if (step === 'Verweis') {
    expect(await second).toEqual({ ok: true, state: 'sent' })
    expect(written).toEqual([prompt, '\r'])
  } else {
    // Der alte Verweis steht noch in der Eingabe. Der neue Versuch sendet ihn nicht ab.
    expect(await second).toEqual({ ok: true, state: 'waiting' })
    expect(queue.runningKeys()).toEqual(current)
    expect(written).toEqual([prompt])
    expect(queue.hold(env, id)).toEqual({ ok: true, state: 'held' })
  }
  expect(beginTyping).toHaveBeenCalledTimes(2)
  expect(endTyping).toHaveBeenCalledTimes(2)
  inactive()
})

it('nach abgeschicktem Enter führt ein erneuter Klick bei der Freigabe zu keiner zweiten Eingabe', async () => {
  const { queue, held, deliver, endTyping, written, journal, inactive } = setup()
  held()
  let retry: ReturnType<typeof deliver> | undefined
  endTyping.mockImplementationOnce(() => {
    queue.hold(env, id)
    retry = deliver()
  })
  expect(await deliver()).toEqual({ ok: true, state: 'sent' })
  expect(await retry).toEqual({ reason: 'gone' })
  expect(written).toEqual([prompt, '\r'])
  expect(journal.of(env)).toMatchObject([{ id, state: 'sent' }])
  inactive()
})

/** Beim Freigeben der alten Eingabe scheitert noch ihre Abfrage vor dem Verweis. */
async function failingCheck() {
  const test = setup()
  test.held()
  const entered = deferred<void>()
  const release = deferred<void>()
  test.listedAfresh.mockImplementationOnce(async () => {
    entered.resolve()
    await release.promise
    throw new Error('Alte Abfrage')
  })
  const first = test.deliver()
  expect(await Promise.race([entered.promise, first])).toBeUndefined()
  return { ...test, first, release }
}

it.each([false, true])('erneutes Senden erbt keinen alten Fehler, eigene Abfrage scheitert = %s', async (fails) => {
  const { queue, first, release, deliver, listedAfresh, changed, endTyping, written, inactive } = await failingCheck()
  expect(queue.hold(env, id)).toEqual({ ok: true, state: 'held' })
  const waiting = deferred<void>()
  changed.mockImplementationOnce(() => waiting.resolve())
  const error = new Error('Neue Abfrage')
  if (fails) listedAfresh.mockRejectedValueOnce(error)
  const second = deliver()
  expect(await Promise.race([waiting.promise, second])).toBeUndefined()
  expect(endTyping).not.toHaveBeenCalled()
  const results = Promise.allSettled([first, second])
  release.resolve()
  const [previous, current] = await results
  expect(previous).toEqual({ status: 'fulfilled', value: { ok: true, state: 'held' } })
  expect(endTyping).toHaveBeenCalledTimes(2)
  if (fails) {
    expect(current).toEqual({ status: 'rejected', reason: error })
    expect(written).toEqual([])
    queue.dispose()
  } else {
    expect(current).toEqual({ status: 'fulfilled', value: { ok: true, state: 'sent' } })
    expect(written).toEqual([prompt, '\r'])
  }
  inactive()
})

it('eine verspätete Ausnahme ändert am Verwerfen nichts', async () => {
  const { queue, first, release, endTyping, written, inactive } = await failingCheck()
  expect(queue.discard(env, id)).toEqual({ ok: true, state: 'discarded' })
  release.resolve()
  expect(await first).toEqual({ ok: true, state: 'discarded' })
  expect(queue.of(env)).toMatchObject([{ id, state: 'discarded' }])
  expect(endTyping).toHaveBeenCalledExactlyOnceWith(session)
  expect(written).toEqual([])
  inactive()
})
