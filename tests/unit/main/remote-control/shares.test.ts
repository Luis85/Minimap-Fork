/** Die laufende Freigabe: ihr Beginn und Ende, Eingaben an native Chats und die Verwaltung der Geräte. */
import { describe, it, expect, vi } from 'vitest'
import { pairOne } from '@tests/support/device-stock'
import { shared, shareable } from './computer'

/** Eine laufende Freigabe und ein Chat in `/root` mit einem Auftrag. */
async function share(mode: 'complete' | 'question' | 'wait' = 'complete') {
  const parts = await shared({ mode })
  await (await parts.open()).start()
  const rows = await parts.chat.list()
  expect(rows).toHaveLength(1)
  return { ...parts, id: rows[0]!.id }
}

it('trennt Nachrichten auch bei gleichem Stand und nimmt nach dem Ende nichts mehr an', async () => {
  const { chat, id, server, open, shares } = await share()
  const first = await chat.read(id)
  expect(first?.history).toEqual({
    from: 0,
    entries: [
      { kind: 'message', role: 'user', text: 'Test', at: expect.any(Number) },
      { kind: 'message', role: 'assistant', text: 'Hallo', at: expect.any(Number) }
    ],
    turns: [{ at: 2, turn: expect.any(String) }],
    arrived: [expect.any(String)]
  })
  const asked = async (of: string) =>
    (await chat.read(of))?.history?.entries.findLast((entry) => entry.kind === 'message' && entry.role === 'user')
  await (await open('Zwei')).start()
  const rows = await chat.list()
  expect(rows).toHaveLength(2)
  const other = rows.find((row) => row.id !== id)!
  const sequence = first!.sequence
  expect(await Promise.all([chat.send(id, 'Weiter', sequence), chat.send(id, 'Doppelt', sequence)])).toEqual([
    { value: true },
    { value: true }
  ])
  // Der zweite wartet auf das Ende des ersten (remote-control/262).
  const prompts = (await chat.read(id))?.history?.entries.flatMap((entry) =>
    entry.kind === 'message' && entry.role === 'user' ? [entry.text] : []
  )
  expect(prompts).toEqual(['Test', 'Weiter', 'Doppelt'])
  expect(await asked(other.id)).toMatchObject({ text: 'Zwei' })
  expect(await chat.send('fremd', 'Nein', 0)).toEqual({ reason: 'gone' })
  await shares.change({ enabled: false })
  expect(server.dispose).toHaveBeenCalledOnce()
  expect(await chat.read(id)).toBeUndefined()
})

it('sperrt geschlossene Projekte sofort, zeigt sie nur noch lesbar und lässt Rückfragen am Rechner', async () => {
  const { chat, id, windows } = await share('question')
  const state = await chat.read(id)
  expect(state).toMatchObject({ status: 'needs-you', writable: false })
  expect(await chat.send(id, 'Weiter', state!.sequence)).toEqual({ reason: 'unsuited' })
  windows.splice(0, 2)
  expect(await chat.send(id, 'Weiter', state!.sequence)).toEqual({ reason: 'closed' })
  const closed = await chat.read(id)
  expect(closed).toMatchObject({ status: 'needs-you', writable: false, closed: true })
  expect(closed?.requests).toBeUndefined()
  expect(closed?.runId).toBeUndefined()
  expect(await chat.list()).toMatchObject([{ id, closed: true, status: 'needs-you' }])
})

it('nennt im Lauf die Dauer und lädt auch im offenen Chat Älteres', async () => {
  const { chat, id } = await share('wait')
  const view = await chat.read(id)
  expect(view?.runMs).toBeGreaterThanOrEqual(0)
  expect(view?.ending).toBeUndefined()
  expect(await chat.earlier(id, 1)).toMatchObject({ from: 0, entries: [{ role: 'user', text: 'Test' }] })
})

it('reicht eine Nachricht an den laufenden Auftrag weiter, ohne ihn neu zu starten', async () => {
  const { chat, id, provider } = await share('wait')
  const steer = vi.fn(async () => ({ value: true as const }))
  provider.steer = steer
  const state = await chat.read(id)
  expect(state).toMatchObject({ status: 'running', writable: true })
  expect(await chat.send(id, 'Zusatz', state!.sequence)).toEqual({ value: true })
  expect(steer).toHaveBeenCalledWith(expect.objectContaining({ text: 'Zusatz' }))
})

it('bindet Antworten an Gerät, Lauf, Anfrage und Aktion und meldet den Abschluss', async () => {
  const { chat, id } = await share('question')
  const state = await chat.read(id)
  const request = state!.requests![0]!
  const { requestId, actionId, runId } = request
  const answer = { id, requestId, actionId, runId, sequence: state!.sequence, decision: 'reply' as const, text: 'Ja' }
  const changed = vi.fn()
  const watch = chat.watch(id, changed)
  try {
    await vi.waitFor(() => expect(changed).toHaveBeenCalled())
    changed.mockClear()
    expect(await chat.act(answer, () => false)).toEqual({ reason: 'gone' })
    expect(await chat.act({ ...answer, actionId: 'anders' }, () => true)).toEqual({ reason: 'changed' })
    expect(await chat.act({ ...answer, decision: 'approve' }, () => true)).toEqual({ reason: 'failed' })
    expect(await chat.act(answer, () => true)).toEqual({ value: true })
    await vi.waitFor(() => expect(changed).toHaveBeenCalled())
    expect(await chat.act(answer, () => true)).toEqual({ reason: 'changed' })
  } finally {
    watch.dispose()
  }
})

it('liest auch einen neuen Chat ohne bisherigen Auftrag', async () => {
  const { chat, open, id } = await share()
  await open()
  const fresh = (await chat.list()).find((row) => row.id !== id)!
  expect(await chat.read(fresh.id)).toMatchObject({ status: 'free', history: { from: 0, entries: [] } })
})

it('beobachtet die Sessions von der Freigabe bis zu ihrem Ende, auch wenn sie nicht gelingt', async () => {
  const { host, shares, sources } = shareable()
  const ended = vi.fn()
  const keepWatching = vi.fn(() => ({ dispose: ended }))
  sources.list.keepWatching = keepWatching
  await shares.change({ enabled: true, inspect: true })
  expect(keepWatching).not.toHaveBeenCalled()
  await shares.change({ enabled: true })
  await shares.change({ enabled: true })
  expect(keepWatching).toHaveBeenCalledOnce()
  expect(ended).not.toHaveBeenCalled()
  await shares.change({ enabled: false })
  expect(ended).toHaveBeenCalledOnce()
  host.mockResolvedValueOnce({ reason: 'network' })
  await shares.change({ enabled: true })
  expect(keepWatching).toHaveBeenCalledTimes(2)
  expect(ended).toHaveBeenCalledTimes(2)
})

describe('Geräte verwalten', () => {
  /** Eine Freigabe mit einem gekoppelten Gerät. */
  async function withDevice(on = true) {
    const parts = shareable()
    await parts.stock.devices.start()
    const token = await pairOne(parts.stock.devices)
    if (on) await parts.shares.change({ enabled: true })
    return { ...parts, token, device: parts.stock.devices.list()[0]!.id }
  }

  it('geht auch, während Remote Control aus ist: auflisten, Rechte ändern, entfernen', async () => {
    const { shares, host, device, token, stock } = await withDevice(false)
    const off = { enabled: false }
    expect(await shares.change({ enabled: true, inspect: true })).toMatchObject({
      reason: 'off',
      devices: [{ id: device, name: 'iPhone', control: false, start: false }]
    })
    expect(await shares.change({ ...off, device, control: true })).toMatchObject({ devices: [{ control: true }] })
    expect(stock.devices.recognize(token)).toMatchObject({ control: true })
    expect(await shares.change({ ...off, device, control: false })).toMatchObject({ devices: [{ control: false }] })
    expect(stock.devices.recognize(token)).toMatchObject({ control: false })
    expect(await shares.change({ ...off, device })).toEqual({ reason: 'off' })
    expect(stock.devices.recognize(token)).toBeUndefined()
    // Ein zweiter Klick aus einem anderen Fenster ist kein Fehler.
    expect(await shares.change({ ...off, device })).toEqual({ reason: 'off' })
    expect(host).not.toHaveBeenCalled()
  })

  it('entfernt alle auch bei ausgeschalteter Freigabe', async () => {
    const { shares, stock } = await withDevice(false)
    expect(await shares.change({ enabled: false, forget: true })).toEqual({ reason: 'off' })
    expect(stock.file.stored).toEqual([])
  })

  it('beendet beim Entfernen aller zuerst den Server samt offenem Code, dann gelten die Geräte nicht mehr', async () => {
    const { shares, server, stock } = await withDevice()
    server.dispose.mockImplementation(() => expect(stock.devices.any()).toBe(true))
    expect(await shares.change({ enabled: false, forget: true })).toEqual({ reason: 'off' })
    expect(server.dispose).toHaveBeenCalledExactlyOnceWith('forgotten')
    expect(stock.devices.any()).toBe(false)
  })

  it('gleicht bei jedem Einschalten ab, bevor der Server beginnt, und nennt, was nicht gilt', async () => {
    const { shares, host, server, stock, device } = await withDevice()
    await shares.change({ enabled: false })
    const foreign = crypto.randomUUID()
    stock.file.stored = [
      { ...stock.file.stored[0]!, control: true },
      { ...stock.file.stored[0]!, id: foreign }
    ]
    host.mockImplementation(async (_chat, devices) => {
      expect(stock.devices.notices()).toHaveLength(2)
      expect(devices.any()).toBe(true)
      return server
    })
    expect(await shares.change({ enabled: true })).toMatchObject({
      url: expect.any(String),
      devices: [{ id: device, control: false }],
      notices: [
        { kind: 'right', device },
        { kind: 'unpaired', device: foreign }
      ]
    })
    expect(host).toHaveBeenCalledTimes(2)
  })

  it('beginnt keinen Server, wenn der Nutzer während des Abgleichs wieder ausschaltet', async () => {
    const { shares, host } = await withDevice(false)
    const starting = shares.change({ enabled: true })
    expect(await shares.change({ enabled: false })).toMatchObject({ reason: 'off' })
    expect(await starting).toMatchObject({ reason: 'off' })
    expect(host).not.toHaveBeenCalled()
  })

  it('nennt ein Recht, das sich nicht festhalten ließ, nicht gegeben und lässt die Freigabe laufen', async () => {
    const { shares, stock, device } = await withDevice()
    stock.breakDisk()
    expect(await shares.change({ enabled: true, device, control: true })).toMatchObject({
      reason: 'right-not-granted',
      devices: [{ control: false }]
    })
    stock.breakDisk(false)
    stock.file.failWrites = true
    expect(await shares.change({ enabled: true, device, start: true })).toMatchObject({ reason: 'right-not-granted' })
    expect(await shares.change({ enabled: true, inspect: true })).toHaveProperty('url')
  })

  it('lädt auf Klick ein weiteres Gerät ein', async () => {
    const { shares, server } = await withDevice()
    expect(await shares.change({ enabled: true, invite: true })).toMatchObject({ code: 'test', remembered: true })
    expect(server.invite).toHaveBeenCalledOnce()
  })
})
