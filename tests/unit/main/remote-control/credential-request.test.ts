/** Eine wartende Änderung an einer Datei mit Zugangsdaten auf dem Handy (agenten-zugriff/73): Name ja, Inhalt nein. */
import { resolve } from 'node:path'
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { approvals } from '@src/main/adapters/codex/approvals'
import { createToolStream } from '@src/main/adapters/codex/tool-stream'
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { credentialList } from '@src/shared/credential-list'
import { APP_FILES } from '@src/main/ports/app-data'
import { nativeStart } from '@src/shared/sessions/native-provider'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { noCredentials } from '@tests/fakes/no-credentials'
import { chat as deviceChat, deviceAccess } from '../sessions/device-chat'
import { root, shared, startable } from './computer'

const config = { cwd: 'C:/projekt', model: 'm', effort: null, profile: 'approval' }
const change = { operation: 'write' as const, preview: '+ TOKEN=GEHEIM' }
const request = (requestId: string, subject: string) => ({ requestId, actionId: 'a', kind: 'file' as const, subject, change }) // prettier-ignore

const held = (...files: string[]) => ({ reason: 'credential-file', files })

/** Der Chat mit diesen Anfragen, wie ihn ein Gerät sieht. */
function chatWith(pending: object[]) {
  const answer = vi.fn(async () => ({ value: true }))
  const events = pending.map((request) => ({ kind: 'requested', sequence: 3, request }))
  const item = {
    snapshot: { phase: 'active', sessionId: 's', runId: 'r', sequence: 3, providerId: 'x', config, pending },
    entry: { environment: '/projekt', conversation: { history: [{ prompt: '', events }] } },
    writer: () => 'interactive',
    permits: () => true,
    grants: () => [],
    answer
  }
  const isCredential = credentialList(CREDENTIAL_FILES).isListed
  const registry = { providerFor: () => undefined, find: () => ({ reason: 'missing' }) }
  const { open } = deviceAccess(registry as never, item as never, async (path) => isCredential(path))
  const chat = open(() => true)
  const decide = (requestId: string, decision: 'approve' | 'approve-session' | 'deny') =>
    chat.act({ decision, requestId, actionId: 'a', runId: 'r', sequence: 3 } as never)
  return { chat, answer, decide }
}

/**
 * Der echte Chat mit einer Änderung, die Codex meldet: ihre Werkzeuge und die Anfrage in seiner eigenen Form. Der
 * Verlauf behält davon keinen Diff (`display`).
 */
async function fromCodex(changes: { path: string; diff: string; kind?: object }[]) {
  const isCredential = credentialList(CREDENTIAL_FILES).isListed
  const parts = await deviceChat({ isCredential: async (path) => isCredential(path) })
  const { phone, provider, sessionId, begin } = parts
  const runId = await begin('approval')
  const input = v.parse(nativeStart, { sessionId, runId, prompt: 'Test', references: [], config })
  const report = (body: object) => provider.report(sessionId, { ...body, runId })
  const codex = approvals(input, { send: () => true } as never, report)
  const item = { type: 'fileChange', id: 'a', status: 'inProgress', changes }
  codex.proposal(item)
  createToolStream((tool) => report({ kind: 'tool', tool })).start(item)
  codex.request({ id: 7, method: 'item/fileChange/requestApproval', params: { itemId: 'a' } } as never)
  const answer = vi.spyOn(provider, 'answer').mockResolvedValue({ value: true })
  const view = (await phone.read())!
  const approve = () =>
    phone.act({ decision: 'approve', requestId: '7', actionId: 'a', runId, sequence: view.sequence } as never)
  return { ...parts, view, answer, approve }
}

it('nennt die Datei ohne ihre Änderung und lässt sie nicht blind freigeben; andere bleiben, wie sie waren', async () => {
  const { chat } = chatWith([request('1', '.env'), request('2', 'src/a.ts')])
  const view = await chat.read()
  expect(view?.requests).toEqual([
    {
      ...request('1', '.env'),
      change: undefined,
      runId: 'r',
      canApprove: false,
      forSession: false,
      held: held('.env')
    },
    { ...request('2', 'src/a.ts'), runId: 'r', canApprove: true, forSession: true }
  ])
  expect(JSON.stringify(view?.requests?.[0])).not.toContain('GEHEIM')
})

it.each([
  ['geändert', [{ path: '.env', diff: '@@ -1 +1 @@\n-TOKEN=ALT\n+TOKEN=GEHEIM' }], '.env', '.env'],
  // Den Inhalt einer neuen Datei schickt Codex ohne Vorzeichen; `prod.key` darin ist kein Name.
  ['neu, neben einer anderen', [{ path: 'a.ts', diff: 'x' }, { path: 'sub/.env', diff: 'TOKEN=GEHEIM\nprod.key' }], 'a.ts\nsub/.env', 'sub/.env'], // prettier-ignore
  ['umbenannt, alter Name', [{ path: '.env', diff: 'GEHEIM', kind: { type: 'update', move_path: 'b.txt' } }], '.env → b.txt', '.env → b.txt'], // prettier-ignore
  ['umbenannt, neuer Name', [{ path: 'b.txt', diff: 'GEHEIM', kind: { type: 'update', move_path: '.env' } }], 'b.txt → .env', 'b.txt → .env'] // prettier-ignore
])('zeigt von einem Diff aus Codex nur die Namen: %s', async (_case, changes, names, closed) => {
  const { view, answer, approve } = await fromCodex(changes)
  const [seen] = view.requests ?? []
  expect(seen).toMatchObject({ subject: names, canApprove: false, held: held(closed) })
  expect(JSON.stringify(seen)).not.toMatch(/GEHEIM|ALT|prod/)
  expect(await approve()).toEqual({ reason: 'unsuited' })
  expect(answer).not.toHaveBeenCalled()
})

it.each([
  ['eine gewöhnliche Datei', 'src/a.ts', '@@ -1 +1 @@\n-x\n+y'],
  ['ein Diff, dessen Inhalt eine solche Datei nennt', 'liesmich.md', '+Lege sie an:\n.env\n']
])('zeigt einen anderen Diff aus Codex ganz und nimmt die Freigabe an: %s', async (_case, path, diff) => {
  const { view, answer, approve } = await fromCodex([{ path, diff }])
  expect(view.requests).toMatchObject([{ subject: `${path}\n${diff}`, canApprove: true }])
  expect(view.requests![0]).not.toHaveProperty('files')
  expect(await approve()).toEqual({ value: true })
  expect(answer).toHaveBeenCalledOnce()
})

it('speichert die Dateien der Anfrage nicht: eine ältere App hielte sonst alle Chats für kaputt', async () => {
  const { item, data } = await fromCodex([{ path: 'src/a.ts', diff: '+x' }])
  expect(item.snapshot).toMatchObject({ pending: [{ files: [{ path: 'src/a.ts' }] }] })
  // Zwischen zwei vollständigen Sicherungen steht das Neue in der kleinen Datei daneben (remote-control/313).
  const stored = JSON.stringify([APP_FILES.nativeSessions, APP_FILES.nativeSessionsTail].map((one) => data.read(one)))
  expect(stored).toContain('"pending":[{')
  expect(stored).toContain('"kind":"requested"')
  expect(stored).not.toContain('"files"')
})

it('hält einen Diff zurück, dessen Dateien nicht feststehen', async () => {
  const { chat, decide } = chatWith([{ requestId: '7', actionId: 'a', kind: 'file', subject: 'a.ts\nx\n.env\nGEHEIM' }]) // prettier-ignore
  expect((await chat.read())?.requests).toMatchObject([
    { subject: 'a.ts', canApprove: false, held: { reason: 'unclear-files', files: [] } }
  ])
  expect(await decide('7', 'approve')).toEqual({ reason: 'unsuited' })
})

it('nimmt die Freigabe auch von einem Gerät nicht an, das die Anzeige umgeht; ablehnen darf es', async () => {
  const { answer, decide } = chatWith([request('1', '.env'), request('2', 'src/a.ts')])
  expect(await decide('1', 'approve')).toEqual({ reason: 'unsuited' })
  expect(await decide('1', 'approve-session')).toEqual({ reason: 'unsuited' })
  expect(answer).not.toHaveBeenCalled()
  expect(await decide('1', 'deny')).toEqual({ value: true })
  expect(await decide('2', 'approve')).toEqual({ value: true })
})

it('sperrt am Tor auch im Lauf eines vorgemerkten Auftrags, bei jedem Versuch', async () => {
  const seen: string[] = []
  const isCredential = async (path: string) => (seen.push(path), credentialList(CREDENTIAL_FILES).isListed(path))
  const { connection, phone, provider, item, sessionId, begin, finish } = await deviceChat({
    isCredential,
    control: true
  })
  await begin('approval')
  const started = vi.spyOn(provider, 'start')
  const queued = { session: 's', sequence: (await phone.read())!.sequence, prompt: 'Trag das Token ein' }
  expect(await connection.call('sessions.send', queued)).toHaveProperty('ok', true)
  finish()
  await vi.waitFor(() => expect(started).toHaveBeenCalledOnce())
  await vi.waitFor(() => expect(item.snapshot.phase).toBe('active'))

  const answered = vi.spyOn(provider, 'answer')
  if (item.snapshot.phase !== 'active') throw Error('Kein Lauf')
  const { runId } = item.snapshot
  provider.report(sessionId, { kind: 'requested', runId, request: request('1', 'sub/.env') })
  const view = (await phone.read())!
  expect(view.requests).toMatchObject([{ subject: 'sub/.env', canApprove: false }])
  expect(JSON.stringify(view)).not.toContain('GEHEIM')
  expect(seen).toContain('sub/.env')
  const id = crypto.randomUUID()
  const action = { id, sequence: view.sequence, runId, requestId: '1', actionId: 'a' }
  const answer = (decision: string) =>
    connection.call('sessions.answer', { session: id, action: { ...action, decision } })
  expect(await answer('approve')).toEqual({ reason: 'unsupported' })
  expect(await answer('approve')).toEqual({ reason: 'unsupported' })
  expect(answered).not.toHaveBeenCalled()
  // Ein weiterer Auftrag derselben Folge löst die wartende Änderung nicht.
  await connection.call('sessions.send', { ...queued, sequence: view.sequence })
  expect(answered).not.toHaveBeenCalled()
  expect(item.snapshot).toMatchObject({ pending: [{ requestId: '1' }] })
  expect(await answer('deny')).toHaveProperty('ok', true)
})

it('fragt die Liste des Rechners mit dem vollen Pfad der Session und als Gerät', async () => {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const credentials = vi.fn(async (path: string) => path.endsWith('.env'))
  const { chat, sessions } = await shared({
    provider,
    sources: { dataFolder: { ...noCredentials, closed: async () => false, credentials } }
  })
  const [project] = await chat.starts.projects()
  const start = { provider: 'fake', model: 'm', profile: 'ask-first', prompt: 'Test', effort: null, folder: 'main' } as const // prettier-ignore
  const reply = await chat.starts.start({ ...start, project: project!.id, request: crypto.randomUUID() }, () => true)
  if ('reason' in reply) throw Error(reply.reason)
  const { id } = reply.row
  const runId = (await chat.read(id))!.runId!
  const [session] = sessions.overview.list(root).sessions
  provider.report(session!.id, { kind: 'requested', runId, request: request('1', '.env') })
  const { requests, sequence } = (await chat.read(id))!
  expect(requests).toMatchObject([{ subject: '.env', canApprove: false }])
  expect(requests![0]).not.toHaveProperty('change')
  expect(credentials).toHaveBeenCalledWith(resolve(root, '.env'), { kind: 'device' }, { projects: [root, root] })
  const approve = { id, sequence, runId, requestId: '1', actionId: 'a', decision: 'approve' } as const
  expect(await chat.act(approve, () => true)).toEqual({ reason: 'unsuited' })
})
