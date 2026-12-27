import { expect, it, vi } from 'vitest'
import { terminalService } from '@src/main/agent-api/devices/screen'
import { absolutePath } from '@src/shared/brands'
import type { Session } from '@src/shared/session'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { deferred } from '@tests/support/deferred'

function setup() {
  const page = { ...fakePage(1), isClosed: () => false }
  const environment = { name: 'Repo', path: absolutePath('/repo') }
  const session: Session = {
    id: sid('s'),
    cwd: '/repo',
    providerId: 'anderer',
    model: 'm',
    archived: false,
    lastActivity: 1
  }
  const state = {
    revision: 0,
    status: 'running' as 'running' | 'needs-you' | 'ended',
    text: 'alt',
    identity: 'eins',
    live: true
  }
  const frame = () => ({ cursorRow: 0, cursorColumn: 1, rows: [{ text: state.text, solid: state.text }] })
  const screen = vi.fn(async () => frame())
  const write = vi.fn(() => true)
  const permitted = vi.fn(() => true)
  const outputOff = vi.fn()
  const listedOff = vi.fn()
  let output: () => void = () => {}
  let listed: () => void = () => {}
  const service = terminalService(
    {
      registry: { environmentPages: () => [{ page, environment }] },
      list: {
        listedNow: async () => ({ status: state.status }),
        listedAfresh: async () => ({ status: state.status }),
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
          output = changed
          return { dispose: outputOff }
        }
      },
      permitted
    },
    () => ({ session, environment })
  )
  const device = () => service('phone', () => state.live)!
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

it('liest für zwei Geräte nacheinander und wiederholt bei einer Eingabe vor der Antwort des Fensters', async () => {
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
  expect(screen).toHaveBeenCalledTimes(3)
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

it('schreibt nicht über das Ende der Session während der Bildschirmprüfung hinweg', async () => {
  const { device, state, write, hold } = setup()
  const phone = device()
  const {
    value: { sequence }
  } = await phone.screen().snapshot()
  const pause = hold()
  const key = phone.act({ id: 'phone', decision: 'key', key: 'enter', sequence })
  await pause.started
  state.status = 'ended'
  pause.release()
  expect(await key).toEqual({ reason: 'changed' })
  expect(write).not.toHaveBeenCalled()
})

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
