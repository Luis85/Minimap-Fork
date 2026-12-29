/**
 * Die eine Freigabe des Kerns am Terminal und in der App (remote-control/146, 369), am echten Server mit Dateien: Gründe
 * statt Besitzer, ein Gerätebestand, Rechte nur vom Menschen am Rechner, Entzug auch für offene Verbindungen.
 */
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { request } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { serveRemote } from '@src/main/adapters/remote-control'
import type { RemoteControl } from '@src/main/ports/remote-control'
import type { ServedShare } from '@src/main/ports/served-share'
import { localOwner } from '@src/main/ports/connection'
import { remoteShares } from '@src/main/remote-control'
import { serveShare, shareSources } from '@src/main/device-sessions'
import { absolutePath } from '@src/shared/brands'
import { remoteItems } from '@src/shared/remote'
import { deviceStock } from '@tests/support/device-stock'
import { nativeComputer, type NativeComputer } from './native-computer'

const root = absolutePath('/root')
const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

async function folder() {
  const path = await mkdtemp(join(tmpdir(), 'minimap-share-'))
  cleanups.push(() => rm(path, { recursive: true, force: true }))
  await mkdir(join(path, 'assets'))
  await writeFile(join(path, 'index.html'), '<html></html>')
  await writeFile(join(path, 'assets', 'a.js'), '')
  return path
}

/** Ein Aufruf vom Handy. */
function call(url: string, path: string, bearer: string, body?: object) {
  const text = body && JSON.stringify(body)
  return new Promise<{ status: number | undefined; data: string }>((resolve, reject) => {
    const headers = {
      ...{ Origin: url, Authorization: 'Bearer ' + bearer },
      ...(text && { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text) })
    }
    const method = path === '/pair' || text ? 'POST' : 'GET'
    const sent = request(url + path, { method, headers, rejectUnauthorized: false }, (response) => {
      let data = ''
      response.on('data', (chunk) => (data += chunk))
      response.on('end', () => resolve({ status: response.statusCode, data }))
    })
    sent.on('error', reject)
    sent.end(text)
  })
}

/** Ein Kern mit Geräten aus `stock`; derselbe Bestand und Ordner (`place`) noch einmal ist ein Neustart. */
async function core(options: NativeComputer = {}, place?: string) {
  const at = place ?? (await folder())
  const parts = nativeComputer(options)
  const { sessions, sources, stock } = parts
  await stock.devices.start()
  const host = vi.fn<RemoteControl>((chat, devices, certificate, log, invites) =>
    serveRemote({ chat, devices, certificate, log, invites }, () => Buffer.from(''), 'linux', {
      ...{ pageRoot: at, folder: join(at, 'geraete'), addresses: ['127.0.0.1'], port: 0 }
    })
  )
  const shares = remoteShares(shareSources(sessions, Object.assign(sources, { host })))
  cleanups.push(shares.dispose)
  return {
    ...{ ...parts, at, host, shares },
    /** Der Schalter im Fenster. */
    app: (enabled: boolean) => shares.change({ enabled }, stock.admin),
    /** `serve --remote`; `dispose` ist sein Ende, auch durch einen Absturz: Der Kern sieht nur die Leitung enden. */
    async terminal(pair = false) {
      const share = await serveShare({ shares, sessions, sources, admin: stock.admin })({ pair })
      if ('reason' in share) throw Error(share.reason)
      cleanups.push(share.dispose)
      return share
    }
  }
}
const openIn = (share: ServedShare) => {
  const { open } = share.state()
  if (!open) throw Error('aus')
  return open
}
const deviceOf = (share: ServedShare) => share.state().devices[0]!

async function begin(pair = true, options?: NativeComputer, place?: string) {
  const parts = await core(options, place)
  const share = await parts.terminal(pair)
  const stand = () => openIn(share)
  return {
    ...{ ...parts, share, stand },
    get: (path: string, token: string, body?: object) => call(stand().url, path, token, body)
  }
}
const pairWith = async ({ stand, get }: Awaited<ReturnType<typeof begin>>) => (await get('/pair', stand().code!)).data

/** Hält die Verbindung eines gekoppelten Geräts offen; `ended` sagt, ob der Rechner sie beendet hat. */
async function connect(url: string, token: string) {
  const state = { ended: false }
  await new Promise<void>((resolve, reject) => {
    const headers = { Origin: url, Authorization: 'Bearer ' + token }
    const sent = request(url + remoteItems.events, { headers, rejectUnauthorized: false }, (response) => {
      response.resume()
      response.on('end', () => (state.ended = true))
      response.on('error', () => (state.ended = true))
      resolve()
    })
    cleanups.push(() => sent.destroy())
    sent.on('error', reject)
    sent.end()
  })
  return state
}
const ends = (phone: { ended: boolean }) => vi.waitFor(() => expect(phone.ended).toBe(true))
/** Genug Zeit, dass ein Ende angekommen wäre. */
async function stays(phone: { ended: boolean }) {
  await new Promise((done) => setTimeout(done, 40))
  expect(phone.ended).toBe(false)
}

describe('App und Terminal schalten dieselbe Freigabe', () => {
  /** Ein Gerät ist gekoppelt und verbunden, während beide Gründe gelten. */
  async function both(first: 'app' | 'terminal') {
    const parts = await core()
    if (first === 'app') await parts.app(true)
    const share = await parts.terminal(true)
    const { url, code } = openIn(share)
    const token = (await call(url, '/pair', code!)).data
    const phone = await connect(url, token)
    if (first === 'terminal') await parts.app(true)
    expect(openIn(share)).toMatchObject({ url, by: first === 'app' ? ['app', 'terminal'] : ['terminal', 'app'] })
    expect(parts.shares.inspect()).toMatchObject({ url, by: openIn(share).by })
    // Es beginnt kein zweiter Server.
    expect(parts.host).toHaveBeenCalledOnce()
    return { ...parts, share, phone, url, token }
  }

  it.each(['app', 'terminal'] as const)('zuerst %s: Endet das Terminal, bleibt die App verbunden', async (first) => {
    const { share, phone, shares, app, url, token } = await both(first)
    share.dispose()
    await stays(phone)
    expect(shares.inspect()).toMatchObject({ url, by: ['app'] })
    expect((await call(url, '/sessions', token)).status).toBe(200)
    await app(false)
    await ends(phone)
  })

  it.each(['app', 'terminal'] as const)('zuerst %s: Aus in der App beendet sie auch am Terminal', async (first) => {
    const { share, phone, app } = await both(first)
    const changed = vi.fn()
    share.watch(changed)
    await app(false)
    await ends(phone)
    expect(changed).toHaveBeenCalled()
    expect(share.state()).toEqual({ devices: [expect.objectContaining({ answer: false })] })
  })

  it.each(['app', 'terminal'] as const)('zuerst %s: Aus am Terminal beendet sie auch in der App', async (first) => {
    const { share, phone, shares } = await both(first)
    expect(await share.order({ do: 'off' })).toBeUndefined()
    await ends(phone)
    expect(shares.inspect()).toMatchObject({ reason: 'off' })
  })

  it('das Terminal allein: Sein Ende beendet sie; nach „Aus“ schaltet es sie wieder ein, ohne neue Kopplung', async () => {
    const { share, stand, get, shares, ...parts } = await begin()
    const token = await pairWith({ share, stand, get, shares, ...parts })
    await share.order({ do: 'off' })
    expect(await share.order({ do: 'pair' })).toBe('closed')
    expect(await share.order({ do: 'on' })).toBeUndefined()
    expect(stand()).toMatchObject({ by: ['terminal'] })
    expect((await get('/sessions', token)).status).toBe(200)
    const phone = await connect(stand().url, token)
    share.dispose()
    await ends(phone)
    expect(shares.inspect()).toMatchObject({ reason: 'off' })
  })

  it('beginnt sie gerade für das eine, wartet das andere auf denselben Beginn', async () => {
    const { app, terminal, host, shares } = await core()
    const [, share] = await Promise.all([app(true), terminal()])
    expect(host).toHaveBeenCalledOnce()
    expect(openIn(share).by.toSorted()).toEqual(['app', 'terminal'])
    share.dispose()
    expect(shares.inspect()).toMatchObject({ by: ['app'] })
  })

  it('kennt nach einem Neustart dasselbe Gerät mit denselben Rechten, an beiden Orten', async () => {
    const first = await core()
    await first.app(true)
    const on = first.shares.inspect()
    if ('reason' in on) throw Error(on.reason)
    const token = (await call(on.url, '/pair', on.code!)).data
    const { id } = first.stock.devices.list()[0]!
    await first.shares.change({ enabled: true, device: id, start: true }, first.stock.admin)
    first.shares.dispose()

    const { file, entries, known } = first.stock
    const again = await begin(false, { stock: deviceStock({ file, entries, known }) }, first.at)
    expect(deviceOf(again.share)).toMatchObject({ id, answer: false, start: true })
    expect((await again.get('/sessions', token)).status).toBe(200)
  })
})

it('koppelt mit dem Code vom Terminal; das Gerät hat keine Zusatzrechte, bis das Terminal sie gibt', async () => {
  const server = await begin()
  const changed = vi.fn()
  server.share.watch(changed)
  const token = await pairWith(server)
  expect(changed).toHaveBeenCalled()
  expect(server.share.state()).toEqual({
    open: {
      by: ['terminal'],
      url: expect.stringContaining('https://127.0.0.1:'),
      fingerprint: expect.stringMatching(/^[0-9A-F:]{95}$/)
    },
    devices: [{ id: expect.any(String), name: '', answer: false, start: false }]
  })
  expect((await server.get('/sessions', token)).status).toBe(200)
  const [project] = JSON.parse((await server.get('/projects', token)).data)
  const offer = remoteItems.offer + project.id
  expect((await server.get(offer, token)).status).toBe(403)
  const { id } = deviceOf(server.share)
  expect(await server.share.order({ do: 'allow', device: id, right: 'start' })).toBeUndefined()
  expect(deviceOf(server.share)).toMatchObject({ answer: false, start: true })
  expect((await server.get(offer, token)).status).toBe(200)
  expect(await server.share.order({ do: 'forbid', device: id, right: 'start' })).toBeUndefined()
  expect((await server.get(offer, token)).status).toBe(403)
})

it('ein Handy kann weder Geräte noch Rechte ändern', async () => {
  const server = await begin()
  const token = await pairWith(server)
  const before = server.share.state().devices
  for (const path of ['/devices', '/pair', '/rights', '/settings'])
    await server.get(path, token, { do: 'allow', device: before[0]!.id, right: 'start', control: true, start: true })
  expect(server.share.state().devices).toEqual(before)
})

it('fünf falsche Codes beenden die Einladung', async () => {
  const server = await begin()
  const { code } = server.stand()
  const wrong = code === '000000' ? '000001' : '000000'
  for (let at = 0; at < 5; at++) expect((await server.get('/pair', wrong)).status).toBe(401)
  expect(server.stand().code).toBeUndefined()
  expect((await server.get('/pair', code!)).status).toBe(401)
})

it('ohne --pair steht keine Einladung offen; „koppeln“ öffnet eine', async () => {
  const { share, stand } = await begin(false)
  expect(stand().code).toBeUndefined()
  await share.order({ do: 'pair' })
  expect(stand().code).toMatch(/^\d{6}$/)
})

it('ein entferntes Gerät verliert sofort auch die offene Verbindung, auch bei ausgeschalteter Freigabe', async () => {
  const server = await begin()
  const token = await pairWith(server)
  const phone = await connect(server.stand().url, token)
  const { id } = deviceOf(server.share)
  expect(await server.share.order({ do: 'remove', device: id })).toBeUndefined()
  await ends(phone)
  expect(server.share.state().devices).toEqual([])
  expect((await server.get('/sessions', token)).status).toBe(401)
  expect(await server.share.order({ do: 'remove', device: crypto.randomUUID() })).toBe('gone')

  await server.share.order({ do: 'pair' })
  await pairWith(server)
  await server.share.order({ do: 'off' })
  expect(await server.share.order({ do: 'remove', device: deviceOf(server.share).id })).toBeUndefined()
  expect(server.share.state()).toEqual({ devices: [] })
})

it('nennt den Code in keinem Protokoll und keiner Datei', async () => {
  const server = await begin()
  const lines: unknown[] = []
  for (const level of ['info', 'warn', 'error'] as const)
    vi.spyOn(server.sources.log, level).mockImplementation((...line: unknown[]) => void lines.push(line))
  const { code } = server.stand()
  await server.get('/pair', code === '000000' ? '000001' : '000000')
  await pairWith(server)
  expect(lines).not.toEqual([])
  expect(JSON.stringify(lines)).not.toContain(code)
  for (const file of await readdir(join(server.at, 'geraete')))
    expect(await readFile(join(server.at, 'geraete', file), 'utf8')).not.toContain(code)
  expect(JSON.stringify(server.share.state().devices)).not.toContain(code)
})

it('ist die Adresse belegt, beginnt sie nicht, und das Terminal gilt nicht als Grund', async () => {
  const { shares, host, stock, sessions, sources } = await core()
  host.mockResolvedValueOnce({ reason: 'network' })
  const start = serveShare({ shares, sessions, sources, admin: stock.admin })
  expect(await start({ pair: false })).toEqual({ reason: 'remote-failed' })
  expect(shares.inspect()).toMatchObject({ reason: 'off' })
})

describe('eine offene Rückfrage', () => {
  /** Ein Chat, der auf eine Antwort wartet. */
  async function asking({ sessions }: Awaited<ReturnType<typeof core>>) {
    const opened = await sessions.open(root)
    if ('reason' in opened) throw Error(opened.reason)
    const { sessionId } = opened.value.snapshot
    const found = sessions.find(root, sessionId)
    if ('reason' in found) throw Error(found.reason)
    // Wie jeder Chat vom Handy steht er in einem Gesprächsbaum.
    found.value.entry.branch = { from: [] }
    const options = { profile: 'read-only' as const, effort: null, model: 'm' }
    const started = await found.value.start({ commandId: 'eins', sessionId, prompt: 'Los', references: [], options })
    if ('reason' in started) throw Error(started.reason)
    return () => (found.value.snapshot.phase === 'active' ? found.value.snapshot.pending.length : undefined)
  }

  /** Koppelt ein Gerät an der Freigabe der App; seine Kennung. */
  async function paired({ shares, stock }: Awaited<ReturnType<typeof core>>) {
    await shares.change({ enabled: true, invite: true }, stock.admin)
    const now = shares.inspect()
    if ('reason' in now) throw Error(now.reason)
    await call(now.url, '/pair', now.code!)
    return stock.devices.list()[0]!.id
  }

  it('ist abgelehnt, wenn mit dem Terminal die letzte Stelle geht, die antworten kann', async () => {
    const parts = await core({ mode: 'question' })
    // Wie am Server: Das Projekt ist offen, hat aber kein Fenster.
    parts.windows.splice(0)
    parts.sources.openEnvironments = () => [root]
    parts.sources.ownerOf = () => localOwner(() => true)
    const share = await parts.terminal(true)
    const open = await asking(parts)
    expect(open()).toBe(1)
    share.dispose()
    await vi.waitFor(() => expect(open()).not.toBe(1))

    // Beim nächsten Verbinden nennt der Chat den Grund.
    const { url, code } = openIn(await parts.terminal(true))
    const token = (await call(url, '/pair', code!)).data
    const [row] = JSON.parse((await call(url, '/sessions', token)).data)
    expect(JSON.parse((await call(url, remoteItems.chat + row.id, token)).data)).toMatchObject({ unanswered: true })
  })

  it.each([
    ['ein Fenster das Projekt zeigt', false],
    ['die App sie weiter freigibt', true]
  ])('bleibt offen, solange %s', async (_why, shared) => {
    const parts = await core({ mode: 'question' })
    const share = await parts.terminal()
    if (shared) {
      parts.windows.splice(0)
      parts.sources.openEnvironments = () => [root]
      await parts.app(true)
      await parts.stock.devices.setRights(await paired(parts), { control: true })
    }
    const open = await asking(parts)
    share.dispose()
    await new Promise((done) => setTimeout(done, 20))
    expect(open()).toBe(1)
  })

  it.each(['die App ausschaltet', 'das Handy sein Recht verliert'])('ist abgelehnt, sobald danach %s', async (why) => {
    const parts = await core({ mode: 'question' })
    const share = await parts.terminal()
    parts.windows.splice(0)
    parts.sources.openEnvironments = () => [root]
    await parts.app(true)
    const device = await paired(parts)
    await parts.stock.devices.setRights(device, { control: true })
    const open = await asking(parts)
    share.dispose()
    await new Promise((done) => setTimeout(done, 20))
    expect(open()).toBe(1)
    if (why === 'die App ausschaltet') await parts.app(false)
    else await parts.stock.devices.setRights(device, { control: false })
    await vi.waitFor(() => expect(open()).not.toBe(1))
  })
})
