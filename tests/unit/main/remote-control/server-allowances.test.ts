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
import { phoneNames } from '@src/main/device-sessions/phone-ids'
import { absolutePath } from '@src/shared/brands'
import type { RemoteAction } from '@src/shared/remote'
import { remoteItems, remotePaths } from '@src/shared/remote'
import { identityOf } from '@src/shared/remote/rows'
import type { Session } from '@src/shared/session'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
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
  const folders = fakeNativeFolders()
  const { claim } = folders
  /** Hält das Reservieren des Ordners auf: Eine Freigabe ist dann unterwegs. */
  let held = Promise.resolve()
  const reached = vi.fn()
  folders.claim = async (...asked) => {
    reached()
    await held
    return claim(...asked)
  }
  const { sessions, sources } = nativeComputer({ provider, folders, served: pairing })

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
  /** Ein Chat in einem Projekt, das am Server nicht gewählt ist, unter der Kennung, die das Handy dafür hätte. */
  async function foreign() {
    const other = await sessions.open(absolutePath('/other'), undefined, provider.id)
    if ('reason' in other) throw Error(other.reason)
    const { sessionId: id } = other.value.snapshot
    const { value } = sessions.find(absolutePath('/other'), id) as Extract<ReturnType<typeof sessions.find>, object> & {
      value: typeof item
    }
    return { item: value, id: phoneNames('schluessel')('session', identityOf({ id, kind: 'native' } as Session)) }
  }
  const read = async () => JSON.parse((await call(remoteItems.chat + row.id, token)).data)
  return {
    ...{ item, answer, set, read, running, listed, foreign },
    /** Bis zum Aufruf des Ergebnisses kommt keine Freigabe weiter. */
    hold() {
      let go = () => {}
      held = new Promise((resolve) => (go = resolve))
      reached.mockClear()
      return { go, reached }
    },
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
    /** Wie `act`, für den Stand, den das Handy zuletzt sah. */
    actAt: async (sequence: number, decision: Decision) =>
      (await call(remotePaths.action, token, { id: row.id, sequence, ...decision })).status,
    async act(decision: Decision, id: string = row.id) {
      const { sequence } = await read()
      return (await call(remotePaths.action, token, { id, sequence, ...decision })).status
    },
    /** Schickt eine Nachricht wie das Handy, für den Stand, den es zuletzt sah. */
    async say(prompt: string) {
      const { sequence } = await read()
      const { status, data } = await call(remotePaths.prompt, token, { id: row.id, sequence, prompt })
      return data ? { status, ...JSON.parse(data) } : { status }
    },
    /** Der laufende Auftrag wird fertig. */
    finish: () => provider.report(sessionId, { kind: 'completed', runId: running().runId }),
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

it('in einem Chat mit „Alles erlauben“ beauftragt ein Gerät ohne das Recht für Freigaben nichts', async () => {
  const chat = await served({ rights: ['start'], before: 'allow-all' })
  expect(await chat.read()).toMatchObject({ writable: false, unasked: true })
  expect(await chat.say('Weiter')).toEqual({ status: 409, reason: 'forbidden' })
  chat.finish()
  expect(await chat.say('Weiter')).toEqual({ status: 409, reason: 'forbidden' })
  expect(chat.item.entry.conversation.history).toHaveLength(1)

  await chat.set('answer', true)
  expect(await chat.say('Weiter')).toEqual({ status: 204 })
  expect(chat.item.entry.conversation.history).toHaveLength(2)
})

it('eine wartende Nachricht bleibt sichtbar stehen, wenn ihrem Gerät inzwischen das Recht fehlt', async () => {
  const chat = await served({ rights: ['answer'], before: 'allow-all' })
  expect(await chat.say('Weiter')).toEqual({ status: 204 })
  await chat.set('answer', false)
  chat.finish()
  await vi.waitFor(async () =>
    expect((await chat.read()).waiting).toMatchObject({ why: 'right', messages: [{ text: 'Weiter' }] })
  )
  expect(await chat.act({ decision: 'go-on' })).toBe(409)
  expect(chat.item.entry.conversation.history).toHaveLength(1)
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
})

it('ein Chat in einem nicht gewählten Projekt bleibt unerreichbar', async () => {
  const chat = await served({ rights: ['answer', 'start'] })
  const { item, id } = await chat.foreign()
  expect(await chat.see(1, id)).not.toBe(204)
  expect(await chat.act({ decision: 'allow-all', on: true }, id)).toBe(409)
  expect(item.entry.allowsAll).toBeUndefined()
})

it.each(['approve', 'approve-session'] as const)(
  'wird das Recht entzogen, während „%s“ unterwegs ist, erreicht die Antwort den Agenten nicht',
  async (decision) => {
    const chat = await served({ rights: ['answer'] })
    chat.ask('eins', 'npm test')
    const { go, reached } = chat.hold()
    const sent = chat.act({ ...target(chat, 'eins'), decision })
    await vi.waitFor(() => expect(reached).toHaveBeenCalled())
    await chat.set('answer', false)
    go()
    expect(await sent).not.toBe(204)
    expect(chat.answer).not.toHaveBeenCalled()
  }
)

it('eine Antwort gilt der gesehenen Anfrage, auch wenn daneben eine dazukam; einer später gestellten nie', async () => {
  const chat = await served({ rights: ['answer'] })
  chat.ask('eins', 'npm test')
  const seen = await chat.read()
  chat.ask('zwei', 'npm run lint')
  const answer = (requestId: string, sequence: number) =>
    chat.actAt(sequence, { ...target(chat, requestId), decision: 'approve' })
  expect(await answer('zwei', seen.sequence)).toBe(409)
  expect(await answer('eins', seen.sequence)).toBe(204)
  expect(chat.answer.mock.calls.map(([{ requestId }]) => requestId)).toEqual(['eins'])
})
