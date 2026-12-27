/** Eine wartende Änderung an einer Datei mit Zugangsdaten auf dem Handy (agenten-zugriff/73): Name ja, Inhalt nein. */
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { approvals } from '@src/main/adapters/codex/approvals'
import { createToolStream } from '@src/main/adapters/codex/tool-stream'
import { nativeAccess } from '@src/main/device-sessions/native-chat'
import { CREDENTIAL_FILES, credentialMatcher } from '@src/shared/credential-files'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { nativeStart } from '@src/shared/sessions/native-provider'

const config = { cwd: 'C:/projekt', model: 'm', effort: null, profile: 'approval' }
const change = { operation: 'write' as const, preview: '+ TOKEN=GEHEIM' }
const request = (requestId: string, subject: string) => ({ requestId, actionId: 'a', kind: 'file' as const, subject, change }) // prettier-ignore

/** Der Chat mit diesen Anfragen, wie ihn ein Gerät sieht, samt den Meldungen des laufenden Auftrags. */
function chatWith(pending: object[], events: object[] = []) {
  const answer = vi.fn(async () => ({ value: true }))
  const item = {
    snapshot: { phase: 'active', sessionId: 's', runId: 'r', sequence: 3, providerId: 'x', config, pending },
    entry: { environment: '/projekt', conversation: { history: [{ prompt: '', events }] } },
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
