/** Testinstanz für die Verweisgrenze. Ein Neustart verwendet dieselben Gesprächsdaten und zählt die Anbieterstarts weiter. */
import { expect, vi } from 'vitest'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { WorkContexts } from '@src/main/work-contexts'
import { native } from '@src/shared/contract/native'
import type { NativeStart } from '@src/shared/sessions/native-provider'
import { baseContext, baseDigest } from '@src/shared/work-contexts/base-context'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import type { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { memoryHistory } from '@tests/fakes/native-history'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { routeHarness } from '@tests/support/route-harness'
import { env, goal, user, valueOf } from '../../work-contexts/mcp-seed'
import { page } from './native-harness'

export const referenceGreeting = 'Begrüße mich'
const referenceFiles = Array.from({ length: 49 }, (_, i) => `notiz-${i}.md`)

export async function referenceApp(
  data: ReturnType<typeof nativeAppData>,
  contexts: WorkContexts,
  starts: NativeStart[]
) {
  const provider = fakeNativeProvider('complete', 'codex', ({ prompt }, finish) =>
    finish(prompt === referenceGreeting ? 'Hallo' : 'Geprüft')
  )
  const forward = provider.start.bind(provider)
  vi.spyOn(provider, 'start').mockImplementation((input) => {
    starts.push(structuredClone(input))
    return forward(input)
  })
  const capabilities = valueOf(await provider.capabilities())
  vi.spyOn(provider, 'capabilities').mockResolvedValue({
    value: {
      ...capabilities,
      features: { ...capabilities.features, references: 'confirmed', attachments: 'confirmed' }
    }
  })
  const history = memoryHistory(data)
  const workspace = memoryFiles(Object.fromEntries(referenceFiles.map((name) => [name, 'Text ' + name])))
  const sessions = testNativeSessions(history, provider, fakeNativeFolders(), workspace)
  const registry = { environmentOf: () => ({ name: 'Projekt', path: env }) }
  const scopes = createConnectionScopes(vi.fn())
  const { call, send } = routeHarness((router) =>
    routeNative(
      router,
      sessions,
      registry,
      scopes.scopeOf,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      contexts.gate,
      contexts.sourceGate
    )
  )
  return { call, send, window: page(1), history, sessions }
}

const options = { model: 'm', profile: 'read-only' as const, effort: null }
const targetGoal = { ...goal, text: 'Vergleiche die Fristen in den Notizen.' }

export { options as referenceOptions, targetGoal as referenceGoal }

function createContext(contexts: WorkContexts, title: string, entries: (typeof goal)[]) {
  return contexts.as(user).create(env, {
    operationId: crypto.randomUUID(),
    title,
    entries,
    provenance: { origin: 'user' },
    template: 'feature'
  })
}

type App = Awaited<ReturnType<typeof referenceApp>>

async function greet({ call, window }: App, contexts: WorkContexts, count: 48 | 49, commandId: string) {
  const { snapshot } = valueOf(await call(native.open, 'codex', window))
  const { sessionId } = snapshot
  const origin = valueOf(await createContext(contexts, 'Anfang', []))
  expect(await contexts.attachSession(env, origin.id, snapshot, undefined, true)).toEqual({ value: true })
  const first = { sessionId, commandId, prompt: referenceGreeting, options, references: [] }
  const { history } = valueOf(await call(native.start, first, window))
  const answer = history[0]?.events.find((event) => event.kind === 'text-delta')
  if (answer?.kind !== 'text-delta') throw Error('Antwort zum Zitieren fehlt')
  expect(answer.text).toBe('Hallo')
  const references = referenceFiles.slice(0, count).map((entry) => ({ kind: 'file' as const, entry }))
  const draft = { revision: 'r1', text: 'Prüfe die Notizen', quote: answer.text, references, options, items: [] }
  return { snapshot, origin, draft }
}

async function switchTarget(contexts: WorkContexts, { snapshot, origin }: Awaited<ReturnType<typeof greet>>) {
  const { sessionId } = snapshot
  const { id, projectId, revision, entries } = valueOf(await createContext(contexts, 'Notizen', [targetGoal]))
  const structure = valueOf(await contexts.structure(env, id))
  const rights = valueOf(await contexts.access(env, id))
  const attached = { revision, digest: baseDigest(baseContext(entries, structure, rights.sections)) }
  expect(await contexts.attachSession(env, id, snapshot, attached, false)).toEqual({ value: true })
  const grants = async () => valueOf(await contexts.access(env, id)).grants
  const initialGrants = await grants()
  expect(initialGrants).toEqual([])
  const links = () => contexts.sessionLinks(env)
  const selection = await links()
  expect(selection).toMatchObject({
    value: {
      links: [
        { session: sessionId, contextId: origin.id, role: 'none', origin: true },
        { session: sessionId, contextId: id, role: 'target', attached }
      ],
      uses: []
    }
  })
  return { projectId, workContext: { id, ...attached }, selection, links, initialGrants, grants }
}

/** Öffnet den Chat ohne Grundkontext und wechselt erst nach der Begrüßung das Schreibziel. */
export async function prepareReferenceChat(app: App, contexts: WorkContexts, count: 48 | 49, greetingId: string) {
  const chat = await greet(app, contexts, count, greetingId)
  const target = await switchTarget(contexts, chat)
  return { draft: chat.draft, sessionId: chat.snapshot.sessionId, target }
}
