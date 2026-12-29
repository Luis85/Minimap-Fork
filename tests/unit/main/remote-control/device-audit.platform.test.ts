/** Vom echten Gerätetor bis zur Datei im eigenen Profil (agenten-zugriff/62). */
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { fileDeviceJournal } from '@src/main/adapters/device-journal'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { inTerminal, shared, startable, root } from './computer'

const secret = 'Nur für den Anbieter'
const key = 'escape'

async function profile() {
  const folder = await mkdtemp(join(tmpdir(), 'device-audit-'))
  onTestFinished(() => rm(folder, { recursive: true, force: true }))
  const clock = vi.fn(() => 123)
  const deviceJournal = fileDeviceJournal(folder, clock, { warn: vi.fn() })
  async function entries(id: string, token: string) {
    await deviceJournal.save?.()
    await deviceJournal.read(id)
    const files = await readdir(folder)
    const all = await Promise.all(files.map((file) => readFile(join(folder, file), 'utf8')))
    for (const text of all) for (const hidden of [token, secret, key]) expect(text).not.toContain(hidden)
    const index = files.indexOf('device-actions-0001.jsonl')
    if (index < 0) return []
    return all[index]!.trim()
      .split('\n')
      .map((line) => JSON.parse(line) as unknown)
  }
  return { deviceJournal, entries, clock }
}

async function phone(mode: 'wait' | 'question' = 'wait') {
  const { deviceJournal, entries, clock } = await profile()
  const provider = fakeNativeProvider(mode)
  const parts = await shared({ deviceJournal, provider })
  onTestFinished(() => parts.shares.dispose())
  const token = parts.deviceGate.mock.calls[0]![0]
  const { devices } = parts.stock
  const { id } = devices.recognize(token)!
  const connected = parts.deviceGate.mock.results[0]
  if (connected?.type !== 'return') throw Error('Gerätezugang fehlt')
  return {
    ...parts,
    provider,
    token,
    deviceJournal,
    devices,
    clock,
    id,
    gate: connected.value,
    lines: () => entries(id, token)
  }
}

function row(device: string, operation: string, session: string, result = 'ok') {
  return { v: 1, at: 123, device, operation, session, result }
}

it('hält Start, Auftrag, Lenken und Unterbrechen jeweils einmal mit der dauerhaften Sessionkennung fest', async () => {
  const { id, chat, provider, lines, sessions } = await phone()
  provider.capabilities = async () => ({ value: startable })
  const project = (await chat.starts.projects())[0]!.id
  const started = await chat.starts.start(
    {
      request: crypto.randomUUID(),
      project,
      provider: 'fake',
      model: 'm',
      effort: null,
      profile: 'read-only',
      folder: 'main',
      prompt: secret
    },
    () => true
  )
  if ('reason' in started) throw Error(started.reason)
  const session = started.row.id
  const durable = sessions.overview.list(root).sessions[0]!.id
  expect(session).not.toBe(durable)
  provider.steer = vi.fn(async () => ({ value: true as const }))
  const state = (await chat.read(session))!
  expect(await chat.send(session, secret, state.sequence)).toEqual({ value: true })
  expect(
    await chat.act({ id: session, decision: 'interrupt', sequence: state.sequence, runId: state.runId! }, () => true)
  ).toEqual({ value: true })
  expect(await chat.send(session, secret, (await chat.read(session))!.sequence)).toEqual({ value: true })
  expect(await lines()).toEqual(
    ['sessions.start', 'sessions.steer', 'sessions.interrupt', 'sessions.send'].map((op) => row(id, op, durable))
  )
})

it('protokolliert die Antwort ohne Text, Rückfrage oder Laufkennung', async () => {
  const { id, chat, open, lines } = await phone('question')
  const { sessionId, start } = await open()
  await start()
  const session = (await chat.list())[0]!.id
  const state = (await chat.read(session))!
  const { requestId, actionId, runId } = state.requests![0]!
  expect(
    await chat.act(
      { id: session, decision: 'reply', requestId, actionId, runId, sequence: state.sequence, text: secret },
      () => true
    )
  ).toEqual({ value: true })
  expect(await lines()).toEqual([row(id, 'sessions.answer', sessionId)])
})

it('schreibt bei einer Terminaleingabe nur Kennungen und Ergebnis, auch nach Entzug der Zusatzrechte', async () => {
  const { id, devices, chat, other, sources, lines } = await phone()
  const terminalId = crypto.randomUUID()
  const write = vi.fn(() => true)
  const screen = async () => ({ rows: [{ text: 'Text', solid: 'Text' }], cursorRow: 0, cursorColumn: 0 })
  sources.terminals.terminalOwner = () => other
  sources.terminals.terminalForInput = () => ({ identity: 'pty', screen, write })
  sources.terminals.beginPrompt = () => true
  sources.list.sessionInEnvironment = async () => true
  sources.list.environmentList = async (path) => ({
    revision: 1,
    sessions: path === '/other' ? [inTerminal(terminalId)] : []
  })
  const session = (await chat.list())[0]!.id
  const state = (await chat.read(session))!
  expect(state.terminal).toBeDefined()
  const action = { id: session, sequence: state.sequence, decision: 'key', key } as const
  expect(await chat.act(action, () => true)).toEqual({ value: true })
  await devices.setRights(id, { control: false })
  expect(await chat.act(action, () => true)).toEqual({ reason: 'forbidden' })
  expect(write).toHaveBeenCalledOnce()
  expect(await lines()).toEqual([row(id, 'remote.input', terminalId), row(id, 'remote.input', terminalId, 'no-access')])
})

it.each(['erlaubt', 'abgewiesen'])('aktualisiert beim Lesen nur den Besuch (%s)', async (result) => {
  const { id, devices, deviceJournal, gate, lines, clock } = await phone()
  expect(await deviceJournal.read(id)).toEqual({ seen: 123 })
  clock.mockReturnValue(456)
  await devices.setRights(id, { start: false })
  if (result === 'abgewiesen')
    expect(await gate.call('providers.connection', { project: crypto.randomUUID() })).toEqual({ reason: 'no-access' })
  else expect(await gate.call('sessions.list', {})).toEqual({ ok: true, value: [] })
  expect(await deviceJournal.read(id)).toEqual({ seen: 456 })
  expect(await lines()).toEqual([])
})

it('fasst hundert Überschreitungen der Grenze zu einer einzigen Zeile zusammen', async () => {
  const { id, chat, open, gate, lines } = await phone()
  const { sessionId } = await open()
  const session = (await chat.list())[0]!.id
  // Den angehängten Eintrag gibt es nicht: Die Nachricht kommt nie an, zählt aber zur Grenze.
  const message = { session, prompt: secret, sequence: 999, mentions: [{ kind: 'ticket', id: 'fehlt' }] }
  for (let n = 0; n < 130; n++) {
    const answer = await gate.call('sessions.send', message)
    expect(answer).toMatchObject(n < 30 ? { value: { reason: 'no-item' } } : { reason: 'rate-limited' })
  }
  const saved = await lines()
  expect(saved).toEqual([
    { ...row(id, 'sessions.send', sessionId, 'no-item'), count: 30 },
    { ...row(id, 'sessions.send', sessionId, 'rate-limited'), count: 100 }
  ])
})

it.each(['Gerät entfernt', 'alle Token widerrufen', 'Zusatzrechte entzogen', 'Freigabe ausgeschaltet'])(
  '%s: hält Annahme und Verfall einer vorgemerkten Nachricht je einmal fest',
  async (cause) => {
    const { id, devices, chat, open, provider, shares, lines } = await phone()
    const { sessionId, start } = await open()
    const begun = vi.spyOn(provider, 'start')
    await start()
    const { runId } = begun.mock.calls[0]![0]
    const session = (await chat.list())[0]!.id
    expect(await chat.send(session, secret, (await chat.read(session))!.sequence)).toEqual({ value: true })
    const taken = row(id, 'sessions.send', sessionId)
    expect(await lines()).toEqual([taken])
    if (cause === 'Gerät entfernt') await devices.revoke(id)
    else if (cause === 'alle Token widerrufen') await devices.revokeAll()
    else if (cause === 'Freigabe ausgeschaltet') {
      await shares.change({ enabled: false })
      // Schon jetzt, nicht erst nach dem laufenden Auftrag.
      expect(await lines()).toEqual([taken, { ...taken, result: 'expired' }])
    } else await devices.setRights(id, { control: false })
    provider.report(sessionId, { kind: 'completed', runId })
    if (cause === 'Zusatzrechte entzogen') {
      await vi.waitFor(() => expect(begun).toHaveBeenCalledTimes(2))
      expect(await lines()).toEqual([taken])
      return
    }
    await vi.waitFor(async () => expect(await lines()).toEqual([taken, { ...taken, result: 'expired' }]))
    expect(begun).toHaveBeenCalledOnce()
  }
)

it('behält nach Aus- und Einschalten dieselbe Kennung, am Handy und im Protokoll', async () => {
  const { id, chat, open, shares, host, lines, token } = await phone()
  const { sessionId } = await open()
  const first = (await chat.list())[0]!.id
  expect(await chat.send(first, secret, (await chat.read(first))!.sequence)).toEqual({ value: true })
  await shares.change({ enabled: false })
  await shares.change({ enabled: true })
  const next = host.mock.calls[1]![0].withToken(token)
  const second = (await next.list())[0]!.id
  expect(second).toBe(first)
  const state = (await next.read(second))!
  expect(
    await next.act({ id: second, decision: 'interrupt', sequence: state.sequence, runId: state.runId! }, () => true)
  ).toEqual({ value: true })
  expect(await lines()).toEqual([row(id, 'sessions.send', sessionId), row(id, 'sessions.interrupt', sessionId)])
})
