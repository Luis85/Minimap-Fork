/**
 * Eine Verbindung zur Tür (agenten-zugriff/30): ohne `id` nacheinander wie eine ältere CLI es erwartet, mit `id`
 * nebeneinander, `cancel` und Ende der Verbindung brechen ab.
 */
import { describe, expect, it } from 'vitest'
import {
  doorAnswerWithin,
  doorConnection,
  hasCallId,
  STREAMS_PER_CONNECTION
} from '@src/shared/agent-api/door-connection'
import { readDoorRequest } from '@src/shared/agent-api/door-frames'
import { isAsyncIterable } from '@src/shared/util/async-iterable'

/** Eine Tür, deren Aufrufe der Test einzeln beendet; `began` nennt sie in der Folge ihres Beginns. */
function manualDoor() {
  const began: string[] = []
  const signals = new Map<string, AbortSignal>()
  const finish = new Map<string, () => void>()
  const connection = doorConnection((frame, signal) => {
    const { name } = frame as { name: string }
    began.push(name)
    signals.set(name, signal)
    return new Promise((done) => {
      const end = () => done({ name, aborted: signal.aborted })
      finish.set(name, end)
      signal.addEventListener('abort', end, { once: true })
    })
  })
  return { connection, began, signals, finish: (name: string) => finish.get(name)?.() }
}
const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('Verbindung zur lokalen Tür', () => {
  it('ohne id beginnt ein Aufruf erst nach der Antwort auf den vorigen', async () => {
    const { connection, began, finish } = manualDoor()
    const first = connection.receive({ name: 'a' })
    const second = connection.receive({ name: 'b' })
    await settled()
    expect(began).toEqual(['a'])
    finish('a')
    expect(await first).toEqual({ name: 'a', aborted: false })
    await settled()
    finish('b')
    expect(await second).toEqual({ name: 'b', aborted: false })
  })

  it('mit id laufen Aufrufe nebeneinander, und jede Antwort trägt ihre id', async () => {
    const { connection, finish } = manualDoor()
    const long = connection.receive({ id: 1, name: 'warten' })
    const short = connection.receive({ id: 2, name: 'kurz' })
    finish('kurz')
    expect(await short).toEqual({ id: 2, name: 'kurz', aborted: false })
    finish('warten')
    expect(await long).toEqual({ id: 1, name: 'warten', aborted: false })
  })

  it('cancel bricht nur den Aufruf mit seiner id ab und bekommt selbst keine Antwort', async () => {
    const { connection, signals } = manualDoor()
    const long = connection.receive({ id: 1, name: 'warten' })
    void connection.receive({ id: 2, name: 'bleibt' })
    expect(await connection.receive({ cancel: 1 })).toBeUndefined()
    expect(await long).toEqual({ id: 1, name: 'warten', aborted: true })
    expect(signals.get('bleibt')?.aborted).toBe(false)
    expect(await connection.receive({ cancel: 99 })).toBeUndefined()
  })

  it('eine schon laufende id wird abgewiesen, ohne den ersten Aufruf zu beantworten', async () => {
    const { connection, began } = manualDoor()
    void connection.receive({ id: 1, name: 'a' })
    const twice = await connection.receive({ id: 1, name: 'b' })
    expect(twice).toMatchObject({ ok: false, reason: 'invalid-input' })
    expect(twice).not.toHaveProperty('id')
    expect(began).toEqual(['a'])
  })

  it('das Ende der Verbindung bricht jeden offenen Aufruf ab, ein wartender beginnt nicht mehr', async () => {
    const { connection, began, signals } = manualDoor()
    void connection.receive({ name: 'a' })
    const waiting = connection.receive({ name: 'b' })
    void connection.receive({ id: 1, name: 'c' })
    await settled()
    connection.closed()
    expect(await waiting).toBeUndefined()
    expect(began.toSorted()).toEqual(['a', 'c'])
    expect([...signals.values()].map((signal) => signal.aborted)).toEqual([true, true])
  })

  describe('ein Strom (agenten-zugriff/38)', () => {
    /** Eine Tür mit Strömen: je Aufruf zwei Zeilen, dann wartet er bis zum Abbruch und schickt noch eine. */
    function streamingDoor() {
      const signals: AbortSignal[] = []
      const connection = doorConnection(async (frame, signal) => {
        if ('kurz' in (frame as object)) return { kurz: true }
        signals.push(signal)
        return (async function* () {
          yield { n: 1 }
          yield { n: 2 }
          if (!signal.aborted) await new Promise((done) => signal.addEventListener('abort', done, { once: true }))
          yield { letzte: true }
        })()
      })
      /** Beginnt einen Strom und gibt seinen Leser. */
      const start = async (id: number) => {
        const lines = await connection.receive({ id })
        if (!isAsyncIterable<object>(lines)) throw new Error('kein Strom')
        return lines[Symbol.asyncIterator]()
      }
      return { connection, signals, start }
    }

    it('jede Zeile trägt die id, cancel bestellt ihn ab, danach ist die id frei; ein Aufruf läuft daneben', async () => {
      const { connection, signals, start } = streamingDoor()
      const lines = await start(1)
      expect((await lines.next()).value).toEqual({ n: 1, id: 1 })
      expect(await connection.receive({ id: 2, kurz: true })).toEqual({ kurz: true, id: 2 })
      expect((await lines.next()).value).toEqual({ n: 2, id: 1 })
      expect(await connection.receive({ id: 1 })).toMatchObject({ ok: false, reason: 'invalid-input' })
      const last = lines.next()
      expect(await connection.receive({ cancel: 1 })).toBeUndefined()
      expect((await last).value).toEqual({ letzte: true, id: 1 })
      expect((await lines.next()).done).toBe(true)
      expect(signals.map((signal) => signal.aborted)).toEqual([true])
      expect((await (await start(1)).next()).value).toEqual({ n: 1, id: 1 })
    })

    it('das Ende der Verbindung bricht jeden Strom ab, auch einen noch nicht gelesenen', async () => {
      const { connection, signals, start } = streamingDoor()
      await (await start(1)).next()
      await start(2)
      connection.closed()
      expect(signals.map((signal) => signal.aborted)).toEqual([true, true])
    })

    it('über der Obergrenze je Verbindung kommt too-many-streams, und nichts bleibt abonniert (STROM-4)', async () => {
      const { connection, signals, start } = streamingDoor()
      const open = []
      for (let id = 1; id <= STREAMS_PER_CONNECTION; id += 1) open.push(await start(id))
      expect(await connection.receive({ id: 1_000 })).toMatchObject({
        ok: false,
        reason: 'too-many-streams',
        id: 1_000
      })
      expect(signals.map((signal) => signal.aborted)).toEqual([...open.map(() => false), true])
      // Ein Aufruf zählt nicht mit, und die abgelehnte id ist wieder frei.
      expect(await connection.receive({ id: 1_000, kurz: true })).toEqual({ kurz: true, id: 1_000 })
      const first = open[0]!
      await connection.receive({ cancel: 1 })
      while (!(await first.next()).done);
      expect((await (await start(1_000)).next()).value).toEqual({ n: 1, id: 1_000 })
      expect(await connection.receive({ id: 1_001 })).toMatchObject({ reason: 'too-many-streams' })
    })

    it('nur ein Rahmen mit gültiger id kann abonnieren', () => {
      expect([{ id: 1 }, { id: 0 }, { id: '1' }, {}, undefined].map(hasCallId)).toEqual([
        true,
        false,
        false,
        false,
        false
      ])
    })
  })

  it('eine Tür der Fassung 1.1 liest eine Anfrage mit id wie eine ohne', () => {
    const request = { apiVersion: '1.11', operation: 'demo.echo', input: {}, tokens: {} }
    expect(readDoorRequest({ ...request, id: 4 })).toEqual(request)
  })

  it('die Frist des Clients ist immer länger als die längste Wartezeit', () => {
    expect(doorAnswerWithin()).toBeGreaterThan(0)
    expect(doorAnswerWithin(30_000)).toBeGreaterThan(30_000)
  })
})
