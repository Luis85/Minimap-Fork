import { createStateSource } from '@src/main/page/state-source'
/** Das Gerät ruft direkt am Tor. Nur die Fenster, die Geräteliste und die PTY sind hier Ersatz. */
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { createAgentApiGate, minimapMcpServer, type AgentApiGate } from '@src/main/agent-api'
import { terminalService } from '@src/main/device-sessions/screen'
import { catalogHandlers } from '@src/main/agent-api/catalog/handlers'
import { remoteTerminalHandlers } from '@src/main/agent-api/devices/remote-terminal-handlers'
import { servedTools } from '@src/shared/agent-api/fixed-tools'
import { catalogDescribe, catalogList } from '@src/shared/agent-api/operations/find-out-what-minimap-can-do'
import { remoteInput, remoteScreen } from '@src/shared/agent-api/operations/remote-terminal'
import { remoteView } from '@src/shared/remote'
import { deferred } from '@tests/support/deferred'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { codex, ownAgent, owner, U } from '@tests/support/agent-api-example'

const operations = [catalogList, catalogDescribe, remoteScreen, remoteInput] as const
const watching = { operation: remoteScreen.id, input: { session: 's' } }
const typing = { operation: remoteInput.id, input: { session: 's', sequence: 1, kind: 'prompt', prompt: 'Test' } }
const listing = { operation: catalogList.id, input: {} }
const ids = [remoteScreen.id, remoteInput.id]
const denied = { reason: 'no-access' }

function setup(status: 'free' | 'running' = 'free') {
  const page = fakePage(1)
  const environment = { name: 'Repo', path: U }
  const session = { id: sid('s'), cwd: U, archived: false, lastActivity: 1 }
  const state = { allowed: true, paired: true, control: true, pathOpen: true, draft: '', output: 'eins' }
  const line = '─'.repeat(30)
  const screen = vi.fn(async () => ({
    rows: [state.output, line, '❯ ' + state.draft, line].map((text) => ({ text, solid: text })),
    cursorRow: 2,
    cursorColumn: 2 + state.draft.length
  }))
  const write = vi.fn((data: string) => {
    state.draft = data.slice(6, -6)
    return true
  })
  const listeners = new Set<() => void>()
  const listed = async () => ({ status, location: 'background' }) as const
  const listedNow = vi.fn(listed)
  const terminal = terminalService(
    {
      screenChanges: createStateSource<[]>,
      list: {
        onListed: () => ({ dispose: () => undefined }),
        listedNow,
        listedAfresh: listedNow,
        sessionInEnvironment: async () => true
      },
      permitted: () => state.allowed,
      registry: { environmentPages: () => [{ page, environment }] },
      terminals: {
        terminalOwner: () => page,
        terminalForInput: () => ({ identity: 'pty', screen, write }),
        beginPrompt: () => true,
        endPrompt: () => {},
        isChanging: () => false,
        currentWriter: () => true,
        inputRevision: () => write.mock.calls.length,
        observeOutput(_id, changed) {
          listeners.add(changed)
          return {
            dispose: () => {
              listeners.delete(changed)
            }
          }
        }
      }
    },
    () => ({ session, environment })
  )
  const granted = () => ({ ok: true, level: 'control' }) as const
  const onChange = () => ({ dispose: () => {} })
  const gate: AgentApiGate = createAgentApiGate({
    operations,
    handlers: {
      ...catalogHandlers({ catalog: { available: (caller) => gate.available(caller) } }),
      ...remoteTerminalHandlers()
    },
    access: { check: granted, peek: granted, onChange },
    devices: {
      recognize: (id) =>
        id === 'unknown' || !state.paired
          ? undefined
          : { id, control: state.control && id === 'control', start: id === 'start' },
      onChange: () => () => {}
    },
    contributed: {
      operations: [],
      callsOf: () => operations.map(({ id }) => id),
      handlerFor: () => undefined,
      instructionsFor: () => [],
      onChange
    },
    isOpen: () => true
  })
  const paths = vi.fn(async () => state.pathOpen)
  const device = (token = 'paired') =>
    gate.forDevice(token, {
      session: (id) => (id === 's' ? U : undefined),
      hasWindow: () => !page.isClosed(),
      project: () => undefined,
      allowed: paths,
      terminal
    })
  return { gate, device, page, screen, write, state, listeners, listedNow, paths }
}

async function openScreen(caller: ReturnType<AgentApiGate['forDevice']>) {
  const source = await caller.subscribe(watching.operation, watching.input)
  if ('reason' in source) throw new Error(source.reason)
  const stream = source[Symbol.asyncIterator]()
  const first = v.parse(remoteView, (await stream.next()).value.snapshot)
  return { stream, first }
}

it('nur der Besitzer sieht die Geräteoperationen im Katalog, auch er darf sie nicht rufen', async () => {
  const { gate, device, screen, write } = setup()
  const catalog = await gate.forWindow.answer({ ...listing, caller: owner })
  expect(catalog).toMatchObject({
    value: { operations: expect.arrayContaining(ids.map((id) => expect.objectContaining({ id }))) }
  })
  expect(await gate.forWindow.answer({ ...typing, caller: owner })).toEqual(denied)
  expect(await gate.forWindow.subscribe({ ...watching, caller: owner })).toEqual(denied)
  const ownRun = { ...ownAgent, run: { provider: 'claude', workdir: U, runId: 'r' } } as const
  const hidden = { value: { operations: [{ id: catalogList.id }, { id: catalogDescribe.id }] } }
  for (const caller of [codex, ownAgent, ownRun]) {
    expect(await gate.answer({ ...listing, caller })).toMatchObject(hidden)
    expect(await gate.answer({ ...typing, caller })).toEqual(denied)
    expect(await gate.subscribe({ ...watching, caller })).toEqual(denied)
    const mcp = minimapMcpServer({ gate, callerOf: () => caller })
    const client = { session: 'test', server: 'minimap', name: undefined, version: undefined } as const
    expect(mcp.tools({ client, folder: U })).toEqual(servedTools([catalogList, catalogDescribe]))
  }
  const plugin = gate.forExtension('plugin')
  const here = { environment: U }
  expect(await plugin.call(listing.operation, listing.input, here)).toMatchObject(hidden)
  expect(await plugin.call(typing.operation, typing.input, here)).toEqual(denied)
  expect(await plugin.subscribe(watching.operation, watching.input, here)).toEqual(denied)
  expect(await device().call(listing.operation, listing.input)).toEqual(denied)
  expect(screen).not.toHaveBeenCalled()
  expect(write).not.toHaveBeenCalled()
})

it('liefert dem gekoppelten Gerät Momentaufnahme und Änderung und bindet die Eingabe an die neue Fassung', async () => {
  const { device, state, listeners, write } = setup()
  const { stream, first } = await openScreen(device())
  expect(first.terminal?.lines[0]).toBe('eins')
  state.output = 'zwei'
  for (const changed of listeners) changed()
  const next = v.parse(remoteView, (await stream.next()).value.change)
  expect(next.terminal?.lines[0]).toBe('zwei')
  expect(next.sequence).toBeGreaterThan(first.sequence)
  const key = (sequence: number) =>
    device('control').call(typing.operation, { session: 's', sequence, kind: 'key', key: 'enter' })
  expect(await key(first.sequence)).toEqual({ reason: 'changed' })
  expect(await key(next.sequence)).toMatchObject({ ok: true })
  expect(write.mock.calls).toEqual([['\r']])
  await stream.return?.()
  expect(listeners.size).toBe(0)
})

it.each(['paired', 'start', 'control'])('prüft jede Eingabe direkt mit den Rechten von %s', async (token) => {
  for (const [input, expected] of [
    [{ kind: 'prompt', prompt: ' \n Weiter  ' }, ['\x1b[200~Weiter\x1b[201~', '\r']],
    [{ kind: 'key', key: 'escape' }, ['\x1b']],
    [{ kind: 'key', key: 'interrupt' }, ['\x03']],
    [{ kind: 'text', text: 'Test' }, ['\x1b[200~Test\x1b[201~']]
  ] as const) {
    const { device, write } = setup(input.kind === 'key' && input.key === 'interrupt' ? 'running' : 'free')
    const caller = device(token)
    const {
      stream,
      first: { sequence }
    } = await openScreen(caller)
    const answer = await caller.call(typing.operation, { session: 's', sequence, ...input })
    const allowed = token === 'control'
    expect(answer).toMatchObject(allowed ? { ok: true } : denied)
    expect(write.mock.calls.map(([text]) => text)).toEqual(allowed ? expected : [])
    await stream.return?.()
  }
})

it('weist ohne Kopplung oder ohne Fenster beide Operationen am Tor ab', async () => {
  const { device, page, screen, write } = setup()
  for (const [token, reason] of [
    ['unknown', 'no-caller'],
    ['control', 'no-window']
  ] as const) {
    if (token === 'control') page.close()
    expect(await device(token).subscribe(watching.operation, watching.input)).toEqual({ reason })
    expect(await device(token).call(typing.operation, typing.input)).toEqual({ reason })
  }
  expect(screen).not.toHaveBeenCalled()
  expect(write).not.toHaveBeenCalled()
})

it('sendet kein Enter mehr, wenn das Recht nach dem Einfügen eines Auftrags entzogen wird', async () => {
  const { device, state, write } = setup()
  const caller = device('control')
  const { stream, first } = await openScreen(caller)
  write.mockImplementationOnce((data) => {
    state.draft = data.slice(6, -6)
    state.control = false
    return true
  })
  try {
    expect(await caller.call(typing.operation, { ...typing.input, sequence: first.sequence })).toHaveProperty('reason')
    expect(write.mock.calls).toEqual([['\x1b[200~Test\x1b[201~']])
  } finally {
    await stream.return?.()
  }
})

it('schreibt nichts ins Terminal, wenn das Recht zwischen Annahme und Zustellung eines Auftrags entzogen wird', async () => {
  const { device, listedNow, state, write } = setup()
  const caller = device('control')
  const { stream, first } = await openScreen(caller)
  await stream.return?.()
  const accepted = deferred<void>()
  const resume = deferred<void>()
  listedNow.mockImplementationOnce(async () => {
    accepted.resolve()
    await resume.promise
    return { status: 'free', location: 'background' } as const
  })
  const waiting = caller.call(typing.operation, { ...typing.input, sequence: first.sequence })
  await accepted.promise
  state.control = false
  resume.resolve()
  expect(await waiting).toHaveProperty('reason')
  expect(write).not.toHaveBeenCalled()
})

it.each([
  { paired: true, written: true },
  { paired: false, written: true },
  { paired: true, written: false }
])(
  'bestätigt nach Entzug der Zusatzrechte nur zugestellte Tasten bei bestehender Kopplung (%j)',
  async ({ paired, written }) => {
    const { device, state, write } = setup()
    const caller = device('control')
    const { stream, first } = await openScreen(caller)
    await stream.return?.()
    write.mockImplementationOnce(() => {
      state.control = false
      state.paired = paired
      return written
    })
    const input = { session: 's', sequence: first.sequence, kind: 'key', key: 'enter' }
    const answer = await caller.call(typing.operation, input)
    expect(answer).toMatchObject(paired && written ? { ok: true } : { reason: 'access-revoked' })
    expect(write.mock.calls).toEqual([['\r']])
  }
)

it('prüft den Auftrag ohne die HTTPS-Route vor dem Schreiben', async () => {
  const { device, write } = setup()
  const caller = device('control')
  const {
    stream,
    first: { sequence }
  } = await openScreen(caller)
  const send = (prompt: string) => caller.call(typing.operation, { ...typing.input, sequence, prompt })
  for (const prompt of ['  \n ', 'x'.repeat(4001)])
    expect(await send(prompt)).toMatchObject({ reason: 'invalid-input' })
  for (const command of ['/', '!', '#']) expect(await send(' \n ' + command + ' test')).toEqual({ reason: 'command' })
  expect(await send('Zeile\x03Ende')).toEqual({ reason: 'unsuited' })
  expect(write).not.toHaveBeenCalled()
  await stream.return?.()
})

it('liefert nach Entzug durch die Richtlinie keinen Bildschirm und nimmt keine Taste mehr an', async () => {
  const { device, state, write } = setup()
  const caller = device('control')
  const {
    stream,
    first: { sequence }
  } = await openScreen(caller)
  state.allowed = false
  expect(await caller.call(typing.operation, { session: 's', sequence, kind: 'key', key: 'enter' })).toHaveProperty(
    'reason'
  )
  expect(write).not.toHaveBeenCalled()
  await stream.return?.()
  const fresh = await caller.subscribe(watching.operation, watching.input)
  if (!('reason' in fresh)) expect((await fresh[Symbol.asyncIterator]().next()).value).toHaveProperty('reason')
})

it.each([
  { kind: 'prompt', prompt: 'Weiter' },
  { kind: 'key', key: 'escape' },
  { kind: 'text', text: 'Antwort' },
  { kind: 'key', key: 'interrupt' }
] as const)('prüft den Arbeitsordner nach der wartenden Statusabfrage erneut (%j)', async (input) => {
  const status = input.kind === 'key' && input.key === 'interrupt' ? 'running' : 'free'
  const { device, listedNow, state, write } = setup(status)
  const caller = device('control')
  const { stream, first } = await openScreen(caller)
  await stream.return?.()
  const reading = deferred<void>()
  const resume = deferred<void>()
  listedNow.mockImplementationOnce(async () => {
    reading.resolve()
    await resume.promise
    return { status, location: 'background' } as const
  })
  const waiting = caller.call(typing.operation, { session: 's', sequence: first.sequence, ...input })
  await reading.promise
  state.pathOpen = false
  resume.resolve()
  expect(await waiting).toHaveProperty('reason')
  expect(write).not.toHaveBeenCalled()
})

it('sendet kein Enter, wenn sich der Arbeitsordner nach dem Einfügen auf den Datenordner richtet', async () => {
  const { device, listedNow, state, write } = setup()
  const caller = device('control')
  const { stream, first } = await openScreen(caller)
  await stream.return?.()
  listedNow.mockImplementation(async () => {
    if (write.mock.calls.length) state.pathOpen = false
    return { status: 'free', location: 'background' } as const
  })
  const result = await caller.call(typing.operation, { ...typing.input, sequence: first.sequence })
  expect(result).toHaveProperty('reason')
  expect(state.pathOpen).toBe(false)
  expect(write.mock.calls).toEqual([['\x1b[200~Test\x1b[201~']])
})

it('sendet trotz gültiger Kopplung kein Enter, wenn nach dem Einfügen die Freigabe des Aufrufs endet', async () => {
  const { device, write } = setup()
  const caller = device('control')
  const { stream, first } = await openScreen(caller)
  await stream.return?.()
  const result = await caller.call(
    typing.operation,
    { ...typing.input, sequence: first.sequence },
    { deviceCurrent: () => write.mock.calls.length === 0 }
  )
  expect(result).toHaveProperty('reason')
  expect(write.mock.calls).toEqual([['\x1b[200~Test\x1b[201~']])
})

it.each([
  { input: { kind: 'key', key: 'enter' }, afterPaste: false },
  { input: { kind: 'text', text: 'Antwort' }, afterPaste: false },
  { input: { kind: 'prompt', prompt: 'Test' }, afterPaste: false },
  { input: { kind: 'prompt', prompt: 'Test' }, afterPaste: true }
] as const)(
  'prüft den Arbeitsordner auch bei einem Verweiswechsel während des letzten Bildes (%j)',
  async ({ input, afterPaste }) => {
    const { device, screen, write, state, listeners } = setup()
    const caller = device('control')
    const { stream, first } = await openScreen(caller)
    await stream.return?.()
    const frame = screen.getMockImplementation()!
    const reading = deferred<void>()
    const resume = deferred<void>()
    // Vor jeder Übergabe kommt zuerst das Ausgangsbild (bzw. das Echo), dann
    // nach der Statusprüfung das letzte Bild unmittelbar vor dem Schreiben.
    let seen = false
    screen.mockImplementation(async () => {
      const result = await frame()
      if (write.mock.calls.length > 0 === afterPaste) {
        if (seen) {
          reading.resolve()
          await resume.promise
        }
        seen = true
      }
      return result
    })
    const waiting = caller.call(typing.operation, { session: 's', sequence: first.sequence, ...input })
    await reading.promise
    state.pathOpen = false
    resume.resolve()
    const reply = await waiting
    expect(write.mock.calls).toEqual(afterPaste ? [['\x1b[200~Test\x1b[201~']] : [])
    expect(reply).toHaveProperty('reason')
    expect(listeners.size).toBe(0)
  }
)

it.each(['Bildübertragung', 'Pfadprüfung'])(
  'verwirft Enter bei neuer Terminalausgabe während der letzten %s',
  async (step) => {
    const { device, paths, write, listeners, screen } = setup()
    const caller = device('control')
    const { stream, first } = await openScreen(caller)
    await stream.return?.()
    const output = vi.fn()
    screen.mockClear()
    const frame = screen.getMockImplementation()!
    function emit() {
      if (screen.mock.calls.length !== 2 || output.mock.calls.length) return
      for (const changed of listeners) {
        output()
        changed()
      }
    }
    screen.mockImplementation(async () => {
      const result = await frame()
      if (step === 'Bildübertragung') emit()
      return result
    })
    paths.mockImplementation(async () => {
      if (step === 'Pfadprüfung') emit()
      return true
    })
    const result = await caller.call(typing.operation, {
      session: 's',
      sequence: first.sequence,
      kind: 'key',
      key: 'enter'
    })
    expect(output).toHaveBeenCalledOnce()
    expect(result).toHaveProperty('reason')
    expect(write).not.toHaveBeenCalled()
    expect(listeners.size).toBe(0)
  }
)
