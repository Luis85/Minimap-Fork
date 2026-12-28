/**
 * Erlaubnisse und der Gelesen-Stand gelten am Server wie in der App (remote-control/368, 369): am echten Server, mit
 * einem Handy, das nur seine Rechte vom Terminal hat.
 */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { request } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { serveRemote } from '@src/main/adapters/remote-control'
import { nodeCertificateFile } from '@src/main/adapters/app-data/certificate-file'
import { nodeDeviceFile } from '@src/main/adapters/app-data/device-file'
import { fileGrantJournal } from '@src/main/adapters/grant-journal'
import { createStateSource } from '@src/main/page/state-source'
import { createServedPairing, serveShare } from '@src/main/device-sessions'
import type { RemoteAction } from '@src/shared/remote'
import { remoteItems, remotePaths } from '@src/shared/remote'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { root, startable } from './computer'
import { nativeComputer } from './native-computer'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

type Right = 'answer' | 'start'
type Decision<Of extends RemoteAction = RemoteAction> = Of extends unknown ? Omit<Of, 'id' | 'sequence'> : never

/** Ein Chat mit laufendem Auftrag am Server; `before`: was der Nutzer vorher in der App wählte. */
async function served({ rights, before }: { rights: Right[]; before?: 'allow-all' }) {
  const at = await mkdtemp(join(tmpdir(), 'minimap-allowances-'))
  cleanups.push(() => rm(at, { recursive: true, force: true }))
  await mkdir(join(at, 'assets'))
  await writeFile(join(at, 'index.html'), '<html></html>')
  await writeFile(join(at, 'assets', 'a.js'), '')
  const pairing = createServedPairing(
    {
      devices: nodeDeviceFile(join(at, 'devices.json'), join(at, 'alt.json')),
      journal: fileGrantJournal(join(at, 'grants')),
      certificate: nodeCertificateFile(join(at, 'certificate.json'))
    },
    { platform: 'posix', now: Date.now, changes: createStateSource(), log: { warn: vi.fn(), error: vi.fn() } }
  )
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const answer = vi.spyOn(provider, 'answer').mockResolvedValue({ value: true })
  const { sessions, sources } = nativeComputer({ provider, served: pairing })

  const opened = await sessions.open(root, undefined, provider.id)
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const found = sessions.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  const item = found.value
  item.entry.branch = { from: [] }
  if (before) expect(item.allowAll(true)).toEqual({ value: true })

  const share = await serveShare(
    {
      ...pairing,
      offer() {},
      host: (chat, devices, certificate, log, invites) =>
        serveRemote({ chat, devices, certificate, log, invites }, () => Buffer.from(''), 'linux', {
          ...{ pageRoot: at, folder: join(at, 'geraete'), addresses: ['127.0.0.1'], port: 0, served: true }
        })
    },
    sessions,
    sources
  )({ projects: [root], pair: true })
  if ('reason' in share) throw Error(share.reason)
  cleanups.push(share.dispose)
  const { url, code } = share.state()!

  function call(path: string, bearer: string, body?: object) {
    const text = body && JSON.stringify(body)
    return new Promise<{ status: number | undefined; data: string }>((resolve, reject) => {
      const headers = {
        ...{ Origin: url, Authorization: 'Bearer ' + bearer },
        ...(text && { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text) })
      }
      const method = path === '/pair' || text ? 'POST' : 'GET'
      request(url + path, { method, headers, rejectUnauthorized: false }, (response) => {
        let data = ''
        response.on('data', (chunk) => (data += chunk))
        response.on('end', () => resolve({ status: response.statusCode, data }))
      })
        .on('error', reject)
        .end(text)
    })
  }
  const token = (await call('/pair', code!)).data
  const { id: device } = share.state()!.devices[0]!
  const set = (right: Right, on: boolean) => share.order({ do: on ? 'allow' : 'forbid', device, right })
  for (const right of rights) await set(right, true)

  const options = { profile: 'approval' as const, shell: true as const, effort: null, model: 'm' }
  const started = await item.start({ commandId: 'eins', sessionId, prompt: 'Los', references: [], options })
  if ('reason' in started) throw Error(started.reason)
  const running = () => {
    const state = item.snapshot
    if (state.phase !== 'active') throw Error('kein Lauf')
    return state
  }
  const listed = async () => JSON.parse((await call(remotePaths.sessions, token)).data)[0]
  const row = await listed()
  const read = async () => JSON.parse((await call(remoteItems.chat + row.id, token)).data)
  return {
    ...{ item, answer, set, read, running, listed },
    /** Meldet, bis wohin der Chat am Handy zu sehen war. */
    see: async (sequence: number, session: string = row.id) =>
      (await call(remotePaths.seen, token, { session, sequence })).status,
    /** Der Agent fragt nach diesem Befehl. */
    ask: (requestId: string, subject: string) =>
      provider.report(sessionId, {
        ...{ kind: 'requested', runId: running().runId },
        request: { requestId, actionId: requestId, kind: 'command', subject }
      }),
    /** Der Anbieter bestätigt die Antwort. */
    settle: (requestId: string, decision: string) =>
      provider.report(sessionId, {
        ...{ kind: 'resolved', runId: running().runId, requestId, actionId: requestId, decision }
      }),
    async act(decision: Decision) {
      const { sequence } = await read()
      return (await call(remotePaths.action, token, { id: row.id, sequence, ...decision })).status
    },
    /** Hält die Verbindung offen; endet, wenn der Server sie beendet. */
    follow() {
      let begun = () => {}
      const open = new Promise<void>((resolve) => (begun = resolve))
      const ended = new Promise<void>((resolve, reject) => {
        const headers = { Origin: url, Authorization: 'Bearer ' + token }
        request(url + remoteItems.events + row.id, { headers, rejectUnauthorized: false }, (response) => {
          begun()
          response.resume()
          response.on('end', resolve)
          response.on('error', () => resolve())
        })
          .on('error', reject)
          .end()
      })
      return { open, ended }
    }
  }
}

const target = ({ running }: Awaited<ReturnType<typeof served>>, requestId: string) => ({
  ...{ requestId, actionId: requestId, runId: running().runId }
})

it('„Für diese Session erlauben“ gilt für genau diesen Befehl und fragt ihn nicht wieder', async () => {
  const chat = await served({ rights: ['answer'] })
  chat.ask('eins', 'npm test')
  expect((await chat.read()).requests[0]).toMatchObject({ subject: 'npm test', forSession: true })
  expect(await chat.act({ ...target(chat, 'eins'), decision: 'approve-session' })).toBe(204)
  chat.settle('eins', 'approve-session')

  chat.ask('zwei', 'npm test')
  await vi.waitFor(() => expect(chat.answer).toHaveBeenCalledTimes(2))
  expect(chat.answer.mock.calls[1]![0]).toMatchObject({ requestId: 'zwei', decision: 'approve' })
  chat.ask('drei', 'npm publish')
  expect((await chat.read()).requests.map(({ subject }: { subject: string }) => subject)).toContain('npm publish')
  expect(chat.answer).toHaveBeenCalledTimes(2)
})

it('ein in der App gewähltes „Alles erlauben“ gilt am Server, bis das Handy wieder fragen lässt', async () => {
  const chat = await served({ rights: ['answer'], before: 'allow-all' })
  expect((await chat.read()).allowsAll).toBe(true)
  chat.ask('eins', 'npm test')
  await vi.waitFor(() => expect(chat.answer).toHaveBeenCalledOnce())
  chat.settle('eins', 'approve')

  expect(await chat.act({ decision: 'allow-all', on: false })).toBe(204)
  chat.ask('zwei', 'npm test')
  expect((await chat.read()).requests).toHaveLength(1)
  expect(chat.answer).toHaveBeenCalledOnce()
  expect(chat.item.entry.allowsAll).toBeUndefined()
})

it.each<[Right[], number]>([
  [[], 403],
  [['answer'], 409],
  [['start'], 403],
  [['answer', 'start'], 204]
])('„Alles erlauben“ mit den Rechten %j: %i', async (rights, status) => {
  const chat = await served({ rights })
  expect(await chat.act({ decision: 'allow-all', on: true })).toBe(status)
  expect(!!chat.item.entry.allowsAll).toBe(status === 204)
})

it('ein entzogenes Recht wirkt sofort, auch bei offener Verbindung', async () => {
  const chat = await served({ rights: ['answer', 'start'] })
  chat.ask('eins', 'npm test')
  expect((await chat.read()).requests).toHaveLength(1)
  const { open, ended } = chat.follow()
  await open
  await chat.set('answer', false)
  await ended
  expect((await chat.read()).requests).toBeUndefined()
  expect(await chat.act({ ...target(chat, 'eins'), decision: 'approve' })).toBe(403)
  expect(await chat.act({ ...target(chat, 'eins'), decision: 'approve-session' })).toBe(403)
  expect(await chat.act({ decision: 'allow-all', on: true })).toBe(403)
  expect(chat.answer).not.toHaveBeenCalled()

  // Ohne das Recht zu starten bleibt die einzelne Antwort, aber nicht „Alles erlauben“.
  await chat.set('answer', true)
  await chat.set('start', false)
  expect(await chat.act({ decision: 'allow-all', on: true })).toBe(409)
  expect(await chat.act({ ...target(chat, 'eins'), decision: 'approve' })).toBe(204)
})

it('ein am Handy gelesener Chat gilt danach als gelesen, bis der Agent wieder etwas will', async () => {
  const chat = await served({ rights: [] })
  const read = async () => chat.see(chat.item.snapshot.sequence)
  chat.ask('eins', 'npm test')
  expect(await read()).toBe(204)
  chat.ask('zwei', 'npm run build')
  expect((await chat.listed()).unread).toBe(true)
  expect(await read()).toBe(204)
  expect((await chat.listed()).unread).toBeUndefined()
  // Einen Chat, den dieses Handy nicht sieht, merkt sich der Server nicht.
  expect(await chat.see(1, crypto.randomUUID())).not.toBe(204)
})
