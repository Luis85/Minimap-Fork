/** Eine wartende Änderung an einer Datei mit Zugangsdaten auf dem Handy (agenten-zugriff/73): Name ja, Inhalt nein. */
import { resolve } from 'node:path'
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { approvals } from '@src/main/adapters/codex/approvals'
import { createToolStream } from '@src/main/adapters/codex/tool-stream'
import { nativeAccess } from '@src/main/device-sessions/native-chat'
import { CREDENTIAL_FILES, credentialMatcher } from '@src/shared/credential-files'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { nativeStart } from '@src/shared/sessions/native-provider'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { noCredentials } from '@tests/fakes/no-credentials'
import { chat as deviceChat } from '../sessions/device-chat'
import { root, shared, startable } from './computer'

const config = { cwd: 'C:/projekt', model: 'm', effort: null, profile: 'approval' }
const change = { operation: 'write' as const, preview: '+ TOKEN=GEHEIM' }
const request = (requestId: string, subject: string) => ({ requestId, actionId: 'a', kind: 'file' as const, subject, change }) // prettier-ignore

/** Der Chat mit diesen Anfragen, wie ihn ein Gerät sieht, samt den Meldungen des laufenden Auftrags. */
function chatWith(pending: object[], events: object[] = []) {
  const answer = vi.fn(async () => ({ value: true }))
  const item = {
    snapshot: { phase: 'active', sessionId: 's', runId: 'r', sequence: 3, providerId: 'x', config, pending },
    entry: { environment: '/projekt', conversation: { history: [{ prompt: '', events }] } },
    writer: () => 'interactive',
    answer
  }
  const isCredential = credentialMatcher(CREDENTIAL_FILES)
  const chat = nativeAccess(
    new WeakSet(),
    { providerFor: () => undefined } as never,
    item as never,
    () => true,
    catalogueTexts('de'),
    async (path) => isCredential(path)
  )
  const decide = (requestId: string, decision: 'approve' | 'deny') =>
    chat.act({ decision, requestId, actionId: 'a', runId: 'r', sequence: 3 } as never)
  return { chat, answer, decide }
}

/** Was Codex zu einer Änderung wirklich meldet: ihre Werkzeuge und die Anfrage, in seiner eigenen Form. */
function fromCodex(changes: { path: string; diff: string; kind?: object }[], reported = true) {
  const requests: object[] = []
  const events: object[] = []
  const input = v.parse(nativeStart, {
    ...{ sessionId: '9619764f-f1d9-4cd7-b875-572bc7b69a48', runId: 'r', prompt: 'Test', references: [], config }
  })
  const codex = approvals(input, { send: () => true } as never, (body) => {
    if ('request' in body) requests.push(body.request as object)
  })
  const item = { type: 'fileChange', id: 'a', status: 'inProgress', changes }
  codex.proposal(item)
  if (reported) createToolStream((tool) => events.push({ kind: 'tool', tool })).start(item)
  codex.request({ id: 7, method: 'item/fileChange/requestApproval', params: { itemId: 'a' } } as never)
  expect(requests).toHaveLength(1)
  return chatWith(requests, events)
}

it('nennt die Datei ohne ihre Änderung und lässt sie nicht blind freigeben; andere bleiben, wie sie waren', async () => {
  const { chat } = chatWith([request('1', '.env'), request('2', 'src/a.ts')])
  const view = await chat.read()
  expect(view?.requests).toEqual([
    { ...request('1', '.env'), change: undefined, runId: 'r', canApprove: false },
    { ...request('2', 'src/a.ts'), runId: 'r', canApprove: true }
  ])
  expect(JSON.stringify(view?.requests?.[0])).not.toContain('GEHEIM')
})

it.each([
  ['geändert', [{ path: '.env', diff: '@@ -1 +1 @@\n-TOKEN=ALT\n+TOKEN=GEHEIM' }], '.env'],
  // Den Inhalt einer neuen Datei schickt Codex ohne Vorzeichen; `prod.key` darin ist kein Name.
  ['neu, neben einer anderen', [{ path: 'a.ts', diff: 'x' }, { path: 'sub/.env', diff: 'TOKEN=GEHEIM\nprod.key' }], 'a.ts\nsub/.env'], // prettier-ignore
  ['umbenannt, alter Name', [{ path: '.env', diff: 'GEHEIM', kind: { type: 'update', move_path: 'b.txt' } }], '.env → b.txt'], // prettier-ignore
  ['umbenannt, neuer Name', [{ path: 'b.txt', diff: 'GEHEIM', kind: { type: 'update', move_path: '.env' } }], 'b.txt → .env'] // prettier-ignore
])('zeigt von einem Diff aus Codex nur die Namen: %s', async (_case, changes, names) => {
  const { chat, answer, decide } = fromCodex(changes)
  const [seen] = (await chat.read())?.requests ?? []
  expect(seen).toMatchObject({ subject: names, canApprove: false })
  expect(JSON.stringify(seen)).not.toMatch(/GEHEIM|ALT|prod/)
  expect(await decide('7', 'approve')).toEqual({ reason: 'unsuited' })
  expect(answer).not.toHaveBeenCalled()
})

it('lässt einen anderen Diff aus Codex, wie er ist, auch wenn sein Inhalt eine solche Datei nennt', async () => {
  const { chat, answer, decide } = fromCodex([{ path: 'liesmich.md', diff: '+Lege sie an:\n.env\n' }])
  expect((await chat.read())?.requests).toMatchObject([
    { subject: 'liesmich.md\n+Lege sie an:\n.env\n', canApprove: true }
  ])
  expect(await decide('7', 'approve')).toEqual({ value: true })
  expect(answer).toHaveBeenCalledOnce()
})

it('hält einen Diff zurück, dessen Dateien nicht feststehen', async () => {
  const { chat, decide } = fromCodex([{ path: 'a.ts', diff: 'x' }, { path: '.env', diff: 'GEHEIM' }], false) // prettier-ignore
  expect((await chat.read())?.requests).toMatchObject([{ subject: 'a.ts', canApprove: false }])
  expect(await decide('7', 'approve')).toEqual({ reason: 'unsuited' })
})

it('nimmt die Freigabe auch von einem Gerät nicht an, das die Anzeige umgeht; ablehnen darf es', async () => {
  const { answer, decide } = chatWith([request('1', '.env'), request('2', 'src/a.ts')])
  expect(await decide('1', 'approve')).toEqual({ reason: 'unsuited' })
  expect(answer).not.toHaveBeenCalled()
  expect(await decide('1', 'deny')).toEqual({ value: true })
  expect(await decide('2', 'approve')).toEqual({ value: true })
})

it('sperrt am Tor auch im Lauf eines vorgemerkten Auftrags, bei jedem Versuch', async () => {
  const seen: string[] = []
  const isCredential = async (path: string) => (seen.push(path), credentialMatcher(CREDENTIAL_FILES)(path))
  const { connection, phone, provider, item, sessionId, ownership, begin, finish } = await deviceChat({
    isCredential,
    control: true
  })
  await begin('approval')
  const reserve = vi.spyOn(ownership, 'request')
  const queued = { session: 's', sequence: (await phone.read())!.sequence, prompt: 'Trag das Token ein' }
  const sent = connection.call('sessions.send', queued)
  await vi.waitFor(() => expect(reserve).toHaveBeenCalledOnce())
  finish()
  expect(await sent).toHaveProperty('ok', true)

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
  expect(await connection.call('sessions.send', { ...queued, sequence: view.sequence })).toHaveProperty('reason')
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
  const start = { provider: 'fake', model: 'm', profile: 'approval', prompt: 'Test', effort: null, folder: 'main' } as const // prettier-ignore
  const reply = await chat.starts.start({ ...start, project: project!.id, request: crypto.randomUUID() }, () => true)
  if ('reason' in reply) throw Error(reply.reason)
  const { id } = reply.row
  const runId = (await chat.read(id))!.runId!
  const [session] = sessions.overview.list(root).sessions
  provider.report(session!.id, { kind: 'requested', runId, request: request('1', '.env') })
  const { requests, sequence } = (await chat.read(id))!
  expect(requests).toMatchObject([{ subject: '.env', canApprove: false }])
  expect(requests![0]).not.toHaveProperty('change')
  expect(credentials).toHaveBeenCalledWith(resolve(root, '.env'), { kind: 'device' })
  const approve = { id, sequence, runId, requestId: '1', actionId: 'a', decision: 'approve' } as const
  expect(await chat.act(approve, () => true)).toEqual({ reason: 'unsuited' })
})
