import { createStateSource } from '@src/main/page/state-source'
import { terminalService } from '@src/main/device-sessions/screen'
import { afterEach, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { Session } from '@src/shared/session'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { deferred } from '@tests/support/deferred'

function setup(providerId = 'anderer') {
  const page = { ...fakePage(1), isClosed: () => false }
  const environment = { name: 'Repo', path: absolutePath('/repo') }
  const session: Session = {
    id: sid('s'),
    cwd: '/repo',
    providerId,
    model: 'm',
    archived: false,
    lastActivity: 1
  }
  const state = {
    revision: 0,
    status: 'running' as 'running' | 'needs-you' | 'ended' | 'free',
    location: 'background' as 'background' | 'terminal',
    text: 'alt',
    identity: 'eins',
    live: true
  }
  const frame = () => {
    if (providerId !== 'claude')
      return { cursorRow: 0, cursorColumn: 1, rows: [{ text: state.text, solid: state.text }] }
    const line = '─'.repeat(30)
    return { cursorRow: 1, cursorColumn: 2, rows: [line, '❯ ', line].map((text) => ({ text, solid: text })) }
  }
  const screen = vi.fn(async () => frame())
  const listedNow = vi.fn(async () => ({ status: state.status, location: state.location }))
  const write = vi.fn(() => true)
  const permitted = vi.fn(() => true)
  const outputOff = vi.fn()
  const listedOff = vi.fn()
  let output: () => void = () => {}
  let listed: () => void = () => {}
  const service = terminalService(
    {
      screenChanges: createStateSource<[]>,
      registry: { environmentPages: () => [{ page, environment }] },
      list: {
        listedNow,
        listedAfresh: async () => ({ status: state.status, location: state.location }),
        sessionInEnvironment: async () => true,
        onListed(listener) {
          listed = () => listener(environment.path)
          return { dispose: listedOff }
        }
      },
      terminals: {
        terminalOwner: () => page,
        terminalForInput: () => ({ identity: state.identity, screen, write }),
        inputRevision: () => state.revision,
        currentWriter: () => true,
        isChanging: () => false,
        beginPrompt: () => true,
        endPrompt: vi.fn(),
        observeOutput(_id, changed) {
          const identity = state.identity
          output = () => {
            if (state.identity === identity) changed()
          }
          return { dispose: outputOff }
        }
      },
      permitted
    },
    () => ({ session, environment })
  )
  const device = (valid = () => state.live) => service('phone', valid, async () => true)!
  function hold() {
    const started = deferred<void>()
    const release = deferred<void>()
    screen.mockImplementationOnce(async () => {
      const result = frame()
      started.resolve()
      await release.promise
      return result
    })
    return { started: started.promise, release: release.resolve }
  }
  return {
    device,
    listedNow,
    state,
    screen,
    write,
    hold,
    permitted,
    output: () => output(),
    listed: () => listed(),
    outputOff,
    listedOff
  }
}

it('teilt eine Abfrage unter zwei Geräten und wiederholt bei einer Eingabe vor der Antwort des Fensters', async () => {
  const { device, screen, hold, state, permitted } = setup()
  const pause = hold()
  const first = device().screen().snapshot()
  await pause.started
  const second = device().screen().snapshot()
  state.revision++
  state.text = 'neu'
  await new Promise((resolve) => setImmediate(resolve))
  expect(screen).toHaveBeenCalledOnce()
  pause.release()
  const [a, b] = await Promise.all([first, second])
  expect(a.value.terminal?.lines).toEqual(['neu'])
  expect(b.value.sequence).toBe(a.value.sequence)
  expect(screen).toHaveBeenCalledTimes(2)
  expect(permitted).toHaveBeenCalledWith('/repo', '/repo', 'm', 'anderer')
})

it('meldet Bild und Status mit neuer Fassung und endet ohne weitere PTY-Ausgabe', async () => {
  const { device, state, output, listed, outputOff, listedOff } = setup()
  const source = device().screen()
  const changes: number[] = []
  const fail = vi.fn()
  const handle = source.subscribe(({ value }) => changes.push(value.sequence), fail)
  const first = await source.snapshot()
  state.text = 'neu'
  output()
  await vi.waitFor(() => expect(changes).toEqual([first.value.sequence + 1]))
  state.status = 'needs-you'
  listed()
  await vi.waitFor(() => expect(changes).toEqual([first.value.sequence + 1, first.value.sequence + 2]))
  state.status = 'ended'
  listed()
  await vi.waitFor(() => expect(fail).toHaveBeenCalledOnce())
  handle.dispose()
  expect(outputOff).toHaveBeenCalledOnce()
  expect(listedOff).toHaveBeenCalledOnce()
})

it.each(['ended', 'needs-you'] as const)(
  'verwirft Enter bei Wechsel auf %s während der Bildschirmprüfung',
  async (status) => {
    const { device, state, write, hold } = setup()
    const phone = device()
    const {
      value: { sequence }
    } = await phone.screen().snapshot()
    const pause = hold()
    const key = phone.act({ id: 'phone', decision: 'key', key: 'enter', sequence })
    await pause.started
    state.status = status
    pause.release()
    expect(await key).toEqual({ reason: 'changed' })
    expect(write).not.toHaveBeenCalled()
  }
)

it('verwirft eine ausstehende Änderung nach der Abmeldung', async () => {
  const { device, hold, output, state } = setup()
  const stream = device().screen()
  const report = vi.fn()
  const fail = vi.fn()
  const handle = stream.subscribe(report, fail)
  await stream.snapshot()
  const pause = hold()
  state.text = 'neu'
  output()
  await pause.started
  handle.dispose()
  state.live = false
  pause.release()
  await new Promise((resolve) => setImmediate(resolve))
  expect(report).not.toHaveBeenCalled()
  expect(fail).not.toHaveBeenCalled()
})

it.each([{ status: 'running' }, { location: 'terminal' }] as const)(
  'verwirft den Auftrag, wenn die Eingabe während der Bildschirmprüfung nicht mehr frei ist (%j)',
  async (change) => {
    const { device, state, write, hold } = setup('claude')
    state.status = 'free'
    const phone = device()
    const { value } = await phone.screen().snapshot()
    expect(value.writable).toBe(true)
    const pause = hold()
    const send = phone.send('Weiter', value.sequence)
    await pause.started
    Object.assign(state, change)
    pause.release()
    expect(await send).toEqual({ reason: 'changed' })
    expect(write).not.toHaveBeenCalled()
  }
)

afterEach(() => {
  vi.useRealTimers()
})

async function eight() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const fixture = setup()
  const phones = Array.from({ length: 8 }, () => {
    const rights = { active: true }
    const stream = fixture.device(() => rights.active).screen()
    const changes: number[] = []
    const fail = vi.fn()
    const listener = stream.subscribe(({ value }) => changes.push(value.sequence), fail)
    return { stream, rights, changes, fail, listener }
  })
  const snapshots = await Promise.all(phones.map((phone) => phone.stream.snapshot()))
  const sequence = snapshots[0]!.value.sequence
  expect(snapshots.every(({ value }) => value.sequence === sequence)).toBe(true)
  expect(fixture.screen).toHaveBeenCalledOnce()
  const key = () => fixture.device().act({ id: 'phone', decision: 'key', key: 'left', sequence })
  const close = () => phones.forEach((phone) => phone.listener.dispose())
  return { ...fixture, phones, key, sequence, close }
}

it('bündelt acht Ströme und einen Schwall Ausgaben pro 120 ms und prüft jedes Gerät einzeln', async () => {
  const { phones, screen, state, hold, output, listed, close, outputOff, listedOff, sequence } = await eight()
  const pause = hold()
  state.text = 'neu'
  for (let n = 0; n < 40; n++) {
    output()
    listed()
  }
  await vi.advanceTimersByTimeAsync(119)
  expect(screen).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(1)
  expect(screen).toHaveBeenCalledTimes(2)
  const revoked = phones[0]!
  revoked.rights.active = false
  pause.release()
  await vi.advanceTimersByTimeAsync(0)
  expect(revoked.fail).toHaveBeenCalledOnce()
  expect(revoked.changes).toEqual([])
  for (const phone of phones.slice(1)) expect(phone.changes).toEqual([sequence + 1])
  output()
  close()
  await vi.advanceTimersByTimeAsync(120)
  expect(outputOff).toHaveBeenCalledOnce()
  expect(listedOff).toHaveBeenCalledOnce()
  expect(screen).toHaveBeenCalledTimes(2)
})

it('prüft eine Taste unabhängig von acht wartenden Strömen und verwirft deren verspätetes Bild', async () => {
  const { phones, screen, state, hold, output, key, write, close, sequence } = await eight()
  const pause = hold()
  state.text = 'veraltet'
  output()
  await vi.advanceTimersByTimeAsync(120)
  expect(screen).toHaveBeenCalledTimes(2)
  state.text = 'alt'
  const result = key()
  await vi.advanceTimersByTimeAsync(0)
  expect(write).toHaveBeenCalledOnce()
  expect(await result).toEqual({ value: true })
  pause.release()
  await vi.advanceTimersByTimeAsync(120)
  for (const phone of phones) expect(phone.changes).toEqual([sequence + 1])
  close()
})

it('erneuert nach einer Taste ohne Echo die Fassung aller acht Ströme', async () => {
  const { phones, key, sequence, close, screen } = await eight()
  expect(await key()).toEqual({ value: true })
  expect(await key()).toEqual({ reason: 'changed' })
  await vi.advanceTimersByTimeAsync(120)
  for (const phone of phones) expect(phone.changes).toEqual([sequence + 1])
  // Ein gemeinsamer Stand, zwei Prüfungen um die Statusabfrage und eine gemeinsame Auffrischung.
  expect(screen).toHaveBeenCalledTimes(4)
  close()
})

it('beobachtet nach einem PTY-Wechsel die neue Ausgabe, obwohl der alte Strom noch angemeldet ist', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const { device, state, output, outputOff, listedOff } = setup()
  const old = device().screen()
  const first = old.subscribe(vi.fn(), vi.fn())
  await old.snapshot()
  state.identity = 'zwei'
  const next = device().screen()
  const report = vi.fn()
  const second = next.subscribe(report)
  await next.snapshot()
  first.dispose()
  state.text = 'Neue Ausgabe'
  output()
  await vi.advanceTimersByTimeAsync(120)
  expect(report).toHaveBeenCalledOnce()
  const { value } = await next.snapshot()
  expect(await device().act({ id: 'phone', decision: 'key', key: 'left', sequence: value.sequence })).toEqual({
    value: true
  })
  await vi.advanceTimersByTimeAsync(120)
  expect(report).toHaveBeenCalledTimes(2)
  second.dispose()
  // Zwei Ströme und die kurze Beobachtung während der letzten Pfadprüfung.
  expect(outputOff).toHaveBeenCalledTimes(3)
  expect(listedOff).toHaveBeenCalledTimes(2)
})

it('liefert sechs Bilder bei einer Taste alle 150 ms und 300 ms Wartezeit auf die CLI', async () => {
  vi.useFakeTimers()
  const { device, listedNow, screen, state } = setup()
  listedNow.mockImplementation(async () => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    return { status: state.status, location: state.location }
  })
  const stream = device().screen()
  const typing = setInterval(() => {
    state.text = String(++state.revision)
  }, 150)
  try {
    // Keine Taste fällt genau auf den Antwortzeitpunkt.
    await vi.advanceTimersByTimeAsync(75)
    for (let n = 1; n <= 6; n++) {
      const picture = stream.snapshot()
      await vi.advanceTimersByTimeAsync(300)
      const { value } = await picture
      expect(value.terminal).toMatchObject({ interactive: true, lines: [String(2 * n)] })
    }
    expect(screen).toHaveBeenCalledTimes(6)
  } finally {
    clearInterval(typing)
  }
})

it('zeigt auch fortlaufend instabile Bilder, gibt ihnen aber nie eine gültige Eingabefassung', async () => {
  vi.useFakeTimers()
  const { device, state, screen, write } = setup()
  const phone = device()
  const stream = phone.screen()
  await stream.snapshot()
  const report = vi.fn()
  const fail = vi.fn()
  const handle = stream.subscribe(report, fail)
  let typing = true
  screen.mockImplementation(async () => {
    if (typing) state.revision++
    const text = String(state.revision)
    return { cursorRow: 0, cursorColumn: 1, rows: [{ text, solid: text }] }
  })
  const { value } = await stream.snapshot()
  expect(value).toMatchObject({ writable: false, terminal: { interactive: false, lines: ['3'] } })
  const press = (key: 'interrupt' | 'enter') =>
    phone.act({ id: 'phone', decision: 'key', key, sequence: value.sequence })
  expect(await press('enter')).toEqual({ reason: 'changed' })
  await vi.advanceTimersByTimeAsync(240)
  expect(report.mock.calls).toMatchObject([
    [{ value: { terminal: { lines: ['6'], interactive: false } } }],
    [{ value: { terminal: { lines: ['9'], interactive: false } } }]
  ])
  typing = false
  await vi.advanceTimersByTimeAsync(360)
  expect(report).toHaveBeenCalledTimes(3)
  expect(report.mock.calls[2]).toMatchObject([{ value: { terminal: { interactive: true } } }])
  expect(await press('interrupt')).toEqual({ reason: 'changed' })
  expect(await press('enter')).toEqual({ reason: 'changed' })
  expect(write).not.toHaveBeenCalled()
  expect(fail).not.toHaveBeenCalled()
  handle.dispose()
})

it.each(['Entzug', 'Terminalwechsel'])('endet bei %s auch bei der letzten instabilen Antwort', async (change) => {
  vi.useFakeTimers()
  const { device, state, screen } = setup()
  const stream = device().screen()
  const report = vi.fn()
  const handle = stream.subscribe(report)
  screen.mockImplementation(async () => {
    if (++state.revision === 3) {
      if (change === 'Entzug') state.live = false
      else state.identity = 'neu'
    }
    return { cursorRow: 0, cursorColumn: 1, rows: [] }
  })
  await expect(stream.snapshot()).rejects.toThrow('gone')
  await vi.advanceTimersByTimeAsync(360)
  expect(report).not.toHaveBeenCalled()
  expect(screen).toHaveBeenCalledTimes(3)
  handle.dispose()
})
