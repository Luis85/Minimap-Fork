/**
 * Die Freigabe von `minimap serve --remote` (remote-control/146, 147) am echten Server mit Dateien: eigener
 * Gerätebestand, Rechte nur über das Terminal, Entzug auch für offene Verbindungen.
 */
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { request } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { serveRemote } from '@src/main/adapters/remote-control'
import type { RemoteControl } from '@src/main/ports/remote-control'
import type { ServedShare } from '@src/main/ports/served-share'
import { remoteShares } from '@src/main/remote-control'
import { nodeCertificateFile } from '@src/main/adapters/app-data/certificate-file'
import { nodeDeviceFile } from '@src/main/adapters/app-data/device-file'
import { fileGrantJournal } from '@src/main/adapters/grant-journal'
import { createStateSource } from '@src/main/page/state-source'
import { createServedPairing, serveShare, shareSources, type ServedPairing } from '@src/main/device-sessions'
import { absolutePath } from '@src/shared/brands'
import { remoteItems, remotePaths } from '@src/shared/remote'
import { nativeComputer } from './native-computer'

const root = absolutePath('/root')
const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

async function folder() {
  const path = await mkdtemp(join(tmpdir(), 'minimap-served-'))
  cleanups.push(() => rm(path, { recursive: true, force: true }))
  await mkdir(join(path, 'assets'))
  await writeFile(join(path, 'index.html'), '<html></html>')
  await writeFile(join(path, 'assets', 'a.js'), '')
  return path
}
const hostIn =
  (at: string, served: boolean): RemoteControl =>
  (chat, devices, certificate, log, invites) =>
    serveRemote({ chat, devices, certificate, log, invites }, () => Buffer.from(''), 'linux', {
      ...{ pageRoot: at, folder: join(at, 'geraete'), addresses: ['127.0.0.1'], port: 0, served }
    })
/** Die Kopplung des Servers über ihren echten Dateien; dieselbe Ablage noch einmal ist ein Neustart. */
const pairingIn = (at: string) =>
  createServedPairing(
    {
      devices: nodeDeviceFile(join(at, 'server', 'devices.json'), join(at, 'server', 'alt.json')),
      journal: fileGrantJournal(join(at, 'server', 'grants')),
      certificate: nodeCertificateFile(join(at, 'server', 'certificate.json'))
    },
    { platform: 'posix', now: Date.now, changes: createStateSource(), log: { warn: vi.fn(), error: vi.fn() } }
  )
/** Was der Zusammenbau der Freigabe am Server gibt. */
const servingIn = (at: string, served: ServedPairing, host = hostIn(at, true)) => ({ host, ...served, offer() {} })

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

async function begin(at: string, pair = true) {
  const served = pairingIn(at)
  const parts = nativeComputer({ served })
  const share = await serveShare(servingIn(at, served), parts.sessions, parts.sources)({ projects: [root], pair })
  if ('reason' in share) throw Error(share.reason)
  cleanups.push(share.dispose)
  const stand = () => share.state()!
  return {
    ...parts,
    share,
    stand,
    get: (path: string, token: string, body?: object) => call(stand().url, path, token, body)
  }
}
const pairWith = async ({ stand, get }: Awaited<ReturnType<typeof begin>>) => (await get('/pair', stand().code!)).data
const deviceOf = (share: ServedShare) => share.state()!.devices[0]!

it('koppelt mit dem Code vom Terminal; das Gerät hat keine Zusatzrechte, bis das Terminal sie gibt', async () => {
  const server = await begin(await folder())
  const changed = vi.fn()
  server.share.watch(changed)
  const token = await pairWith(server)
  expect(changed).toHaveBeenCalled()
  expect(server.stand()).toEqual({
    url: expect.stringContaining('https://127.0.0.1:'),
    fingerprint: expect.stringMatching(/^[0-9A-F:]{95}$/),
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
  // Agenten bleiben zu, auch mit allen Rechten.
  await server.share.order({ do: 'allow', device: id, right: 'answer' })
  await server.share.order({ do: 'allow', device: id, right: 'start' })
  expect((await server.get('/agents', token)).status).toBe(404)
})

it('ein Handy kann weder Geräte noch Rechte ändern', async () => {
  const server = await begin(await folder())
  const token = await pairWith(server)
  const before = server.stand().devices
  for (const path of ['/devices', '/pair', '/rights', '/settings'])
    await server.get(path, token, { do: 'allow', device: before[0]!.id, right: 'start', control: true, start: true })
  expect(server.stand().devices).toEqual(before)
})

it('fünf falsche Codes beenden die Einladung', async () => {
  const server = await begin(await folder())
  const { code } = server.stand()
  const wrong = code === '000000' ? '000001' : '000000'
  for (let at = 0; at < 5; at++) expect((await server.get('/pair', wrong)).status).toBe(401)
  expect(server.stand().code).toBeUndefined()
  expect((await server.get('/pair', code!)).status).toBe(401)
})

it('ohne --pair steht keine Einladung offen; „koppeln“ öffnet eine', async () => {
  const { share, stand } = await begin(await folder(), false)
  expect(stand().code).toBeUndefined()
  await share.order({ do: 'pair' })
  expect(stand().code).toMatch(/^\d{6}$/)
})

it('ein entferntes Gerät verliert sofort auch die offene Verbindung', async () => {
  const server = await begin(await folder())
  const token = await pairWith(server)
  const { url } = server.stand()
  const ended = new Promise<void>((resolve, reject) => {
    const headers = { Origin: url, Authorization: 'Bearer ' + token }
    request(url + '/events/', { headers, rejectUnauthorized: false }, (response) => {
      response.resume()
      response.on('end', resolve)
      response.on('error', () => resolve())
      void server.share.order({ do: 'remove', device: deviceOf(server.share).id })
    })
      .on('error', reject)
      .end()
  })
  await ended
  expect(server.stand().devices).toEqual([])
  expect((await server.get('/sessions', token)).status).toBe(401)
  expect(await server.share.order({ do: 'remove', device: crypto.randomUUID() })).toBe('gone')
})

it('App und Server kennen die Geräte des anderen nicht, auch nach einem Neustart', async () => {
  const [ofServer, ofApp] = [await folder(), await folder()]
  const server = await begin(ofServer)
  const token = await pairWith(server)
  // Beide im selben Kern, vor demselben Tor: Es erkennt die Geräte beider, jede Freigabe nur ihre.
  await server.stock.devices.start()
  const app = remoteShares(shareSources(server.sessions, { ...server.sources, host: hostIn(ofApp, false) }))
  cleanups.push(app.dispose)
  const on = await app.change({ enabled: true }, server.stock.admin)
  if (!('url' in on)) throw Error()
  const appToken = (await call(on.url, '/pair', on.code)).data
  expect((await call(on.url, '/sessions', appToken)).status).toBe(200)
  expect((await call(on.url, '/sessions', token)).status).toBe(401)
  expect((await server.get('/sessions', appToken)).status).toBe(401)
  // „Alle entfernen“ in der App nimmt dem Server keines.
  await server.stock.admin.revokeAll()
  expect((await call(on.url, '/sessions', appToken)).status).toBe(401)
  expect((await server.get('/sessions', token)).status).toBe(200)
  server.share.dispose()
  expect(server.share.state()).toBeUndefined()
  const again = await begin(ofServer, false)
  expect(again.stand().devices).toHaveLength(1)
  expect((await again.get('/sessions', appToken)).status).toBe(401)
})

it('nennt den Code in keinem Protokoll und keiner Datei', async () => {
  const at = await folder()
  const server = await begin(at)
  const lines: unknown[] = []
  for (const level of ['info', 'warn', 'error'] as const)
    vi.spyOn(server.sources.log, level).mockImplementation((...line: unknown[]) => void lines.push(line))
  const { code } = server.stand()
  await server.get('/pair', code === '000000' ? '000001' : '000000')
  await pairWith(server)
  expect(lines).not.toEqual([])
  expect(JSON.stringify(lines)).not.toContain(code)
  for (const file of await readdir(join(at, 'geraete')))
    if (file.endsWith('.json')) expect(await readFile(join(at, 'geraete', file), 'utf8')).not.toContain(code)
  expect(JSON.stringify(server.stand().devices)).not.toContain(code)
})

it('endet die Freigabe, ist niemand mehr verbunden; ist die Adresse belegt, beginnt sie nicht', async () => {
  const server = await begin(await folder())
  const token = await pairWith(server)
  const { url } = server.stand()
  server.share.dispose()
  await expect(call(url, '/sessions', token)).rejects.toThrow()
  const [at, parts] = [await folder(), nativeComputer()]
  const busy: RemoteControl = async () => ({ reason: 'network' })
  expect(
    await serveShare(
      servingIn(at, pairingIn(at), busy),
      parts.sessions,
      parts.sources
    )({ projects: [root], pair: false })
  ).toEqual({
    reason: 'remote-failed'
  })
})

/** Ein Chat, der auf eine Antwort wartet; `/root` hat wie am Server kein Fenster, wenn `windows` leer ist. */
async function asking(parts: ReturnType<typeof nativeComputer>) {
  const opened = await parts.sessions.open(root)
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const found = parts.sessions.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  // Wie jeder Chat vom Handy steht er in einem Gesprächsbaum.
  found.value.entry.branch = { from: [] }
  const options = { profile: 'read-only' as const, effort: null, model: 'm' }
  const started = await found.value.start({ commandId: 'eins', sessionId, prompt: 'Los', references: [], options })
  if ('reason' in started) throw Error(started.reason)
  return () => (found.value.snapshot.phase === 'active' ? found.value.snapshot.pending.length : undefined)
}

it('endet die Freigabe am Server, ist eine offene Rückfrage abgelehnt; in der App bleibt sie offen', async () => {
  const at = await folder()
  const served = pairingIn(at)
  const parts = nativeComputer({ mode: 'question', served })
  // Wie am Server: Das Projekt ist offen, hat aber kein Fenster.
  parts.windows.splice(0)
  parts.sources.ownerOf = () => parts.a
  const share = await serveShare(
    servingIn(at, served),
    parts.sessions,
    parts.sources
  )({ projects: [root], pair: false })
  if ('reason' in share) throw Error(share.reason)
  const open = await asking(parts)
  expect(open()).toBe(1)
  share.dispose()
  await vi.waitFor(() => expect(open()).not.toBe(1))

  // Beim nächsten Verbinden nennt der Chat den Grund.
  const next = await serveShare(servingIn(at, served), parts.sessions, parts.sources)({ projects: [root], pair: true })
  if ('reason' in next) throw Error(next.reason)
  cleanups.push(next.dispose)
  const { url, code } = next.state()!
  const token = (await call(url, '/pair', code!)).data
  const [row] = JSON.parse((await call(url, remotePaths.sessions, token)).data)
  const view = JSON.parse((await call(url, remoteItems.chat + row.id, token)).data)
  expect(view).toMatchObject({ unanswered: true })

  const app = nativeComputer({ mode: 'question' })
  const shares = remoteShares(shareSources(app.sessions, { ...app.sources, host: hostIn(await folder(), false) }))
  cleanups.push(shares.dispose)
  await shares.change({ enabled: true }, app.stock.admin)
  const stays = await asking(app)
  await shares.change({ enabled: false }, app.stock.admin)
  await new Promise((done) => setTimeout(done, 20))
  expect(stays()).toBe(1)
})
